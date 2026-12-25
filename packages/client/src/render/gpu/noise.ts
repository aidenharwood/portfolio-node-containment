import type { Node } from 'three/webgpu';
import { float, floatBitsToUint, Fn, If, mix, texture3D, uint, vec2, vec3 } from 'three/tsl';
import { FOG_FALLOFF, FOG_SCALE_XZ, FOG_SCALE_Y, FOG_WIND_X, FOG_WIND_Z, LIT_CEILING, LIT_KNEE } from '../surface/fieldLights.ts';
import { NOISE_CELLS, noiseVolume } from '../surface/noiseVolume.ts';
import { MOOD_CAP, WINDOW_FROM, WINDOW_LENGTH } from '../sky/air.ts';
import { air, field } from './fieldNodes.ts';
import type { Bool, Float, Vec2, Vec3 } from './nodes.ts';

const INFINITE_EXPONENT = 0x7f800000;

export const hash2 = Fn(([at]: [Vec2]) => at.dot(vec2(127.1, 311.7)).sin().mul(43758.5453).fract(), { at: 'vec2', return: 'float' });

export const noise2 = Fn(([at]: [Vec2]) => {
  const cell = at.floor().toVar();
  const inside = at.fract().toVar();
  const ease = inside.mul(inside).mul(inside.mul(-2).add(3)).toVar();
  return mix(mix(hash2(cell), hash2(cell.add(vec2(1, 0))), ease.x), mix(hash2(cell.add(vec2(0, 1))), hash2(cell.add(vec2(1, 1))), ease.x), ease.y);
}, { at: 'vec2', return: 'float' });

const hash3 = Fn(([at]: [Vec3]) => {
  const p = at.mul(0.1031).fract().toVar();
  p.addAssign(p.dot(p.zyx.add(31.32)));
  return p.x.add(p.y).mul(p.z).fract();
}, { at: 'vec3', return: 'float' });

export const noise3 = Fn(([at]: [Vec3]) => {
  const cell = at.floor().toVar();
  const inside = at.fract().toVar();
  const ease = inside.mul(inside).mul(inside.mul(-2).add(3)).toVar();
  const layer = (z: number): Float =>
    mix(mix(hash3(cell.add(vec3(0, 0, z))), hash3(cell.add(vec3(1, 0, z))), ease.x), mix(hash3(cell.add(vec3(0, 1, z))), hash3(cell.add(vec3(1, 1, z))), ease.x), ease.y);
  return mix(layer(0), layer(1), ease.z);
}, { at: 'vec3', return: 'float' });

const cloud3 = Fn(([at]: [Vec3]) => {
  const inside = at.fract().toVar();
  const ease = inside.mul(inside).mul(inside.mul(-2).add(3));
  return texture3D(noiseVolume, at.floor().add(ease).add(0.5).div(NOISE_CELLS), 0).r;
}, { at: 'vec3', return: 'float' });

export const fogDensityAt = Fn(([at, detail]: [Vec3, Float]) => {
  const time = field.time;
  const q = at.mul(vec3(FOG_SCALE_XZ, FOG_SCALE_Y, FOG_SCALE_XZ)).toVar();
  const swirl = vec2(q.z.mul(1.3).add(time.mul(0.21)).sin(), q.x.mul(1.1).add(time.mul(0.17)).cos()).mul(0.45).toVar();
  q.addAssign(vec3(swirl.x, 0, swirl.y).add(vec3(FOG_WIND_X, -0.05, FOG_WIND_Z).mul(time)));
  const body = cloud3(q);
  const curl = mix(0.5, cloud3(q.mul(2.7).add(vec3(-0.31, 0.12, 0.23).mul(time))), detail);
  const billow = body.mul(0.68).add(curl.mul(0.32)).smoothstep(0.4, 0.78).toVar();
  return at.y.max(0).mul(-FOG_FALLOFF).exp().mul(billow.mul(billow).mul(1.6).add(0.04));
}, { at: 'vec3', detail: 'float', return: 'float' });

export const shoulder = Fn(([radiance]: [Vec3]) => {
  const peak = radiance.r.max(radiance.g).max(radiance.b).toVar();
  const range = LIT_CEILING - LIT_KNEE;
  const kept = float(1).toVar();
  If(peak.greaterThan(LIT_KNEE), () => {
    kept.assign(peak.sub(LIT_KNEE).div(-range).exp().oneMinus().mul(range).add(LIT_KNEE).div(peak));
  });
  return kept;
}, { radiance: 'vec3', return: 'float' });

const exponentIsFull = (channel: Float): Bool => (floatBitsToUint(channel) as unknown as Node<'uint'>).bitAnd(uint(INFINITE_EXPONENT)).equal(uint(INFINITE_EXPONENT));

export const isBroken = Fn(([value]: [Vec3]) => exponentIsFull(value.x).or(exponentIsFull(value.y)).or(exponentIsFull(value.z)), { value: 'vec3', return: 'bool' });

export const airAmounts = Fn(([depth]: [Float]) => {
  const past = depth.sub(air.near.x).max(0).toVar();
  const mood = air.near.y.mul(air.near.y).mul(past).mul(past).negate().exp().oneMinus().mul(MOOD_CAP);
  const window = past.sub(WINDOW_FROM).max(0).div(WINDOW_LENGTH).toVar();
  return vec2(mood, window.mul(window).negate().exp().oneMinus()).mul(air.near.z);
}, { depth: 'float', return: 'vec2' });

export const throughAir = (color: Vec3, depth: Float, share: number): Vec3 => {
  const amounts = airAmounts(depth).mul(share).toVar();
  return mix(mix(color, air.haze, amounts.x), air.horizon, amounts.y);
};
