import { cameraViewMatrix, float, Fn, If, int, mix, texture, vec2, vec3, vec4 } from 'three/tsl';
import { AREA_SCALE, AREA_SHIFT, AREA_SPREAD, DAMP_MARGIN, DRAINED, GUTTER, GUTTER_SIDES, LIGHT_RAIN, PUDDLE_PERIOD, PUDDLE_TEXELS, puddleMap, TEXELS_PER_TILE } from '../surface/puddles.ts';
import { COARSE, FINE, RING, RING_FADE, RING_TILT } from '../surface/rainRings.ts';
import { BREEZE, DRAG, FIRST, STEP, TURN, WAVE_FADE } from '../surface/waterWaves.ts';
import { field } from './fieldNodes.ts';
import { hash2 } from './noise.ts';
import type { Float, Vec2, Vec3, Vec4 } from './nodes.ts';

const rainRing = Fn(([at, time, amount]: [Vec2, Float, Float]) => {
  const tilt = vec2(0).toVar();
  const cell = at.floor().toVar();
  const seed = hash2(cell).toVar();
  const beat = time.mul(seed.mul(0.9).add(0.55)).add(seed.mul(31)).toVar();
  const rest = beat.fract().oneMinus().toVar();
  const strike = beat.floor().toVar();
  If(hash2(cell.yx.add(strike.mul(3.1).add(5.9))).lessThanEqual(amount.mul(1 - RING.silent)), () => {
    const size = mix(float(RING.least), 1, hash2(cell.add(strike.mul(5.3).add(1.3))).pow(2.2)).toVar();
    const reach = size.mul(RING.reach).toVar();
    const placed = vec2(hash2(cell.add(strike.mul(1.7).add(3.7))), hash2(cell.sub(strike.mul(2.3)).add(9.1)));
    const away = at.fract().sub(mix(vec2(reach), vec2(reach.oneMinus()), placed)).toVar();
    const radius = away.length().toVar();
    If(radius.lessThan(reach), () => {
      const front = radius.sub(rest.mul(rest).oneMinus().mul(reach).mul(0.82)).toVar();
      const width = front.greaterThan(0).select(float(RING.front), float(RING.wake)).toVar();
      const ripple = front.mul(RING.crests).div(mix(float(0.6), 1, size)).sin();
      const wave = ripple.mul(front.mul(front).negate().div(width.mul(width).mul(size)).exp()).mul(radius.smoothstep(reach.mul(0.85), reach).oneMinus());
      tilt.assign(away.div(radius.max(1e-3)).mul(wave).mul(rest).mul(size.mul(0.55).add(0.45)));
    });
  });
  return tilt;
}, { at: 'vec2', time: 'float', amount: 'float', return: 'vec2' });

type RingLayer = (typeof COARSE)[number];

export const rainSlope = Fn(([at, amount, grain]: [Vec2, Float, Float]) => {
  const tilt = vec2(0).toVar();
  const addLayer = ({ scale, rate, turn, strength }: RingLayer): void => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const keep = grain.smoothstep((RING_FADE / scale) * 0.5, RING_FADE / scale).oneMinus().mul(strength).toVar();
    If(keep.greaterThan(0), () => {
      const turned = vec2(at.x.mul(cos).sub(at.y.mul(sin)), at.x.mul(sin).add(at.y.mul(cos))).mul(scale);
      const ring = rainRing(turned, field.time.mul(rate), amount).toVar();
      tilt.addAssign(vec2(ring.x.mul(cos).add(ring.y.mul(sin)), ring.y.mul(cos).sub(ring.x.mul(sin))).mul(keep));
    });
  };
  If(amount.greaterThan(0), () => {
    COARSE.forEach(addLayer);
    If(field.hd.greaterThan(0), () => {
      FINE.forEach(addLayer);
    });
  });
  return tilt.mul(RING_TILT);
}, { at: 'vec2', amount: 'float', grain: 'float', return: 'vec2' });

export const flatToView = (slope: Vec2): Vec3 => cameraViewMatrix.mul(vec4(slope.x, 0, slope.y, 0)).xyz;

const waterHash = Fn(([at]: [Vec2]) => {
  const p = at.mul(vec2(0.1031, 0.1137)).fract().toVar();
  p.addAssign(p.dot(p.yx.add(33.33)));
  return p.x.add(p.y).mul(p.x).mul(7.13).fract();
}, { at: 'vec2', return: 'float' });

const waterNoise = Fn(([at]: [Vec2]) => {
  const cell = at.floor().toVar();
  const inside = at.fract().toVar();
  const ease = inside.mul(inside).mul(inside.mul(-2).add(3)).toVar();
  return mix(mix(waterHash(cell), waterHash(cell.add(vec2(1, 0))), ease.x), mix(waterHash(cell.add(vec2(0, 1))), waterHash(cell.add(vec2(1, 1))), ease.x), ease.y);
}, { at: 'vec2', return: 'float' });

export const waterWaves = (from: number, to: number) => Fn(([start, time, footprint]: [Vec2, Float, Float]) => {
  const at = start.toVar();
  const slope = vec2(0).toVar();
  const height = float(0).toVar();
  const breeze = vec2(waterNoise(at.mul(BREEZE.broad).add(time.mul(0.11))), waterNoise(at.mul(BREEZE.fine).sub(time.mul(0.17)))).toVar();
  const gust = mix(float(BREEZE.lull), BREEZE.gust, waterNoise(at.mul(0.23).sub(time.mul(0.06)))).toVar();
  for (let index = 0; index < to; index++) {
    const frequency = ((Math.PI * 2) / FIRST.length) * STEP.frequency ** index;
    const steep = FIRST.slope * STEP.slope ** index;
    const speed = FIRST.speed * STEP.speed ** index;
    const bearing = 0.6 + TURN * index;
    const along = vec2(Math.cos(bearing), Math.sin(bearing));
    const stray = breeze.dot(vec2(Math.cos(bearing * 1.7), Math.sin(bearing * 2.3))).mul(index * BREEZE.stray);
    const phase = along.dot(at).mul(frequency).add(time.mul(speed)).add(bearing * 3.1).add(stray).toVar();
    const swell = phase.sin().sub(1).exp().toVar();
    const lean = swell.mul(phase.cos()).toVar();
    if (index >= from) {
      const keep = footprint.mul(frequency).smoothstep(WAVE_FADE.from, WAVE_FADE.to).oneMinus().toVar();
      slope.addAssign(along.mul(lean).mul(steep * 2).mul(keep));
      height.addAssign(swell.sub(0.45).mul(steep * 14).mul(keep));
    }
    at.addAssign(along.mul(lean).mul(DRAG / frequency));
  }
  return vec3(slope, height).mul(gust);
}, { start: 'vec2', time: 'float', footprint: 'float', return: 'vec3' });

const puddles = texture(puddleMap());

const poolMap = (at: Vec2, span: Vec4): Vec2 => puddles.sample(at.div(PUDDLE_PERIOD)).grad(span.xy.div(PUDDLE_PERIOD), span.zw.div(PUDDLE_PERIOD)).rg;

const gutterLevel = Fn(([xz, sides, span]: [Vec2, Float, Vec4]) => {
  const level = float(-1).toVar();
  const bits = int(sides.mul(255).add(0.5)).toVar();
  If(bits.notEqual(0), () => {
    const run = poolMap(xz.mul(GUTTER.along), span.mul(GUTTER.along)).y.sub(GUTTER.dry).mul(GUTTER.width * 2);
    const part = xz.add(0.5).fract().sub(0.5).toVar();
    const nearest = float(1).toVar();
    GUTTER_SIDES.forEach(([ox, oz], side) => {
      If(bits.bitAnd(1 << side).notEqual(0), () => {
        nearest.assign(nearest.min(vec2(Math.abs(ox) / 2, Math.abs(oz) / 2).sub(part.mul(vec2(ox, oz))).length()));
      });
    });
    level.assign(run.sub(nearest).mul(GUTTER.share).sub(nearest.sub(GUTTER.fades).max(0).mul(GUTTER.fall)));
  });
  return level;
}, { xz: 'vec2', sides: 'float', span: 'vec4', return: 'float' });

export const poolAt = Fn(([xz, ground, wetness, span]: [Vec2, Vec2, Float, Vec4]) => {
  const pooled = vec2(-1, ground.x.lessThanEqual(-0.5).select(float(1), float(0))).toVar();
  If(ground.x.greaterThan(0), () => {
    const map = poolMap(xz, span).toVar();
    const area = poolMap(xz.mul(AREA_SCALE).add(AREA_SHIFT * PUDDLE_PERIOD), span.mul(AREA_SCALE)).y.sub(0.5).toVar();
    const level = map.x.mul(2).sub(1).add(area.mul(AREA_SPREAD)).max(gutterLevel(xz, ground.y, span)).sub(ground.x.oneMinus().mul(DRAINED)).sub(wetness.min(1).oneMinus().mul(LIGHT_RAIN)).toVar();
    const soaked = level.smoothstep(-DAMP_MARGIN, 0).toVar();
    const patches = map.y.mul(0.55).add(area.add(0.5).mul(0.45)).smoothstep(0.42, 0.72);
    pooled.assign(vec2(level, soaked.mul(soaked).max(patches.mul(0.6))));
  });
  return pooled;
}, { xz: 'vec2', ground: 'vec2', wetness: 'float', span: 'vec4', return: 'vec2' });

export const poolSlope = Fn(([xz]: [Vec2]) => {
  const at = xz.div(PUDDLE_PERIOD).toVar();
  const reach = 1.5 / PUDDLE_TEXELS;
  const level = (dx: number, dz: number): Float => puddles.sample(at.add(vec2(dx, dz))).level(float(0)).r;
  return vec2(level(reach, 0).sub(level(-reach, 0)), level(0, reach).sub(level(0, -reach))).mul(TEXELS_PER_TILE / 1.5);
}, { xz: 'vec2', return: 'vec2' });
