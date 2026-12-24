import { dFdx, dFdy, diffuseColor, faceDirection, float, Fn, If, mix, normalViewGeometry, positionGeometry, positionView, positionViewDirection, property, vec2, vec3, vec4 } from 'three/tsl';
import {
  CAVITY, DIELECTRIC, FLAT, FLOOR_MIRROR, COLOURED_FLOOR_MIRROR, GLOSS_DARK, GLOSS_GRAIN, GLOSS_LIGHT, GLOSS_MIRROR, GRAIN_FADE, GRAIN_FREQUENCY, GRAIN_OCTAVE, GRAIN_OCTAVE_WEIGHT, GRAIN_RELIEF, GRAIN_TINT, METAL_TINT, MIRROR_LIMIT, ROUGH, SHEEN, SHINE_LIMIT, SMOOTH,
  SOAK_SHARE, STEEPEST, TURN_LIMIT, TURN_SHARE, WET_MIRROR,
} from '../surface/hdSurface.ts';
import { CAVITY_SHADE, RELIEF_DEPTH } from '../../lowpoly/materials.ts';
import { field } from './fieldNodes.ts';
import { noise3 } from './noise.ts';
import type { Float, Vec2, Vec3 } from './nodes.ts';

export interface SurfaceState {
  readonly normal: Vec3;
  readonly gloss: Float;
  readonly neutral: Float;
  readonly cavity: Float;
  readonly shininess: Float;
  readonly specular: Vec3;
  readonly reflectivity: Float;
  readonly scatter: Vec3;
}

export const createSurfaceState = (): SurfaceState => ({
  normal: property('vec3', 'fieldNormal') as Vec3,
  gloss: property('float', 'fieldGloss') as Float,
  neutral: property('float', 'fieldNeutral') as Float,
  cavity: property('float', 'fieldCavity') as Float,
  shininess: property('float', 'fieldShininess') as Float,
  specular: property('vec3', 'fieldSpecular') as Vec3,
  reflectivity: property('float', 'fieldReflectivity') as Float,
  scatter: property('vec3', 'fieldScatter') as Vec3,
});

export function beginSurface(state: SurfaceState): void {
  state.normal.assign(normalViewGeometry.mul(faceDirection));
  state.gloss.assign(0);
  state.neutral.assign(0);
  state.cavity.assign(0);
  state.shininess.assign(2);
  state.specular.assign(vec3(DIELECTRIC));
  state.reflectivity.assign(0);
  state.scatter.assign(vec3(0));
}

export function tintSurface(tint: Vec3 | Float): void {
  diffuseColor.assign(diffuseColor.mul(vec4(vec3(tint as Vec3), 1)));
}

const steepness = Fn(([tilted, resting]: [Vec3, Vec3]) => {
  const level = tilted.dot(resting).max(1e-3).toVar();
  return level.mul(level).oneMinus().max(0).sqrt().div(level).smoothstep(CAVITY.from, CAVITY.to);
}, { tilted: 'vec3', resting: 'vec3', return: 'float' });

const relief = Fn(([across, up, normal, rise, facing]: [Vec3, Vec3, Vec3, Vec2, Float]) => {
  const alongY = up.cross(normal).toVar();
  const alongX = normal.cross(across).toVar();
  const determinant = across.dot(alongY).mul(facing).toVar();
  const gradient = alongY.mul(rise.x).add(alongX.mul(rise.y)).mul(determinant.sign()).toVar();
  const steepest = determinant.abs().mul(STEEPEST).toVar();
  const slope = gradient.length().toVar();
  If(slope.greaterThan(steepest), () => {
    gradient.mulAssign(steepest.div(slope));
  });
  const tilted = normal.mul(determinant.abs()).sub(gradient).toVar();
  const span = tilted.dot(tilted).toVar();
  return span.greaterThan(1e-30).and(span.lessThan(1e30)).select(tilted.mul(span.max(1e-30).inverseSqrt()), normal);
}, { across: 'vec3', up: 'vec3', normal: 'vec3', rise: 'vec2', facing: 'float', return: 'vec3' });

export function raiseTexture(state: SurfaceState, rise: Vec2): void {
  const across = dFdx(positionView).toVar();
  const up = dFdy(positionView).toVar();
  If(field.hd.greaterThan(0).and(rise.dot(rise).greaterThan(0)), () => {
    const resting = state.normal.toVar();
    state.normal.assign(relief(across, up, resting, rise.mul(RELIEF_DEPTH), faceDirection));
    state.cavity.assign(steepness(state.normal, resting));
    tintSurface(state.cavity.mul(CAVITY_SHADE).oneMinus());
  });
}

function finishSurface(state: SurfaceState): void {
  const albedo = diffuseColor.rgb;
  const peak = albedo.r.max(albedo.g).max(albedo.b).toVar();
  const chroma = peak.greaterThan(1e-4).select(albedo.r.min(albedo.g).min(albedo.b).div(peak.max(1e-4)).oneMinus(), float(0));
  state.neutral.assign(chroma.oneMinus());
  state.gloss.assign(state.neutral.mul(state.neutral).mul(peak.smoothstep(GLOSS_DARK, GLOSS_LIGHT)).mul(state.cavity.oneMinus()));
  const roughness = mix(float(ROUGH), SMOOTH, state.gloss).toVar();
  const alpha = roughness.mul(roughness).toVar();
  state.shininess.assign(float(2).div(alpha.mul(alpha)).sub(2));
  state.specular.assign(mix(vec3(DIELECTRIC), albedo, state.gloss.mul(METAL_TINT)));
}

function calmShine(state: SurfaceState): void {
  const [across, up] = [dFdx(state.normal).toVar(), dFdy(state.normal).toVar()];
  If(field.hd.greaterThan(0), () => {
    const turn = across.dot(across).add(up.dot(up)).mul(TURN_SHARE).min(TURN_LIMIT);
    state.shininess.assign(float(2).div(float(2).div(state.shininess.add(2)).add(turn).min(1)).sub(2));
  });
}

const grainAt = Fn(([at, keep]: [Vec3, Vec2]) =>
  noise3(at).sub(0.5).mul(keep.x).add(noise3(at.mul(GRAIN_OCTAVE).add(vec3(17, 31, 7))).sub(0.5).mul(keep.y).mul(GRAIN_OCTAVE_WEIGHT)), { at: 'vec3', keep: 'vec2', return: 'float' });

export function detailSurface(state: SurfaceState, grained: boolean): void {
  if (!grained) {
    If(field.hd.greaterThan(0), () => finishSurface(state));
    calmShine(state);
    return;
  }
  const at = positionGeometry.mul(GRAIN_FREQUENCY).toVar();
  const across = dFdx(at).toVar();
  const up = dFdy(at).toVar();
  const surfaceAcross = dFdx(positionView).toVar();
  const surfaceUp = dFdy(positionView).toVar();
  If(field.hd.greaterThan(0), () => {
    finishSurface(state);
    const step = across.abs().add(up.abs()).toVar();
    const pixel = step.x.max(step.y).max(step.z).toVar();
    const keep = vec2(pixel.smoothstep(GRAIN_FADE.from, GRAIN_FADE.to).oneMinus(), pixel.smoothstep(GRAIN_FADE.from / GRAIN_OCTAVE, GRAIN_FADE.to / GRAIN_OCTAVE).oneMinus()).mul(mix(float(1), GLOSS_GRAIN, state.gloss)).toVar();
    If(keep.x.greaterThan(0), () => {
      const here = grainAt(at, keep).toVar();
      const rise = vec2(grainAt(at.add(across), keep), grainAt(at.add(up), keep)).sub(here);
      state.normal.assign(relief(surfaceAcross, surfaceUp, state.normal, rise.mul(GRAIN_RELIEF), faceDirection));
      tintSurface(here.mul(GRAIN_TINT).add(1));
    });
  });
  calmShine(state);
}

const blinnPhong = Fn(([toward, eye, normal, specular, shininess]: [Vec3, Vec3, Vec3, Vec3, Float]) => {
  const half = toward.add(eye).normalize().toVar();
  const facing = normal.dot(half).clamp();
  const grazing = eye.dot(half).clamp().toVar();
  const fresnel = grazing.mul(-5.55473).sub(6.98316).mul(grazing).exp2().toVar();
  return specular.mul(fresnel.oneMinus()).add(fresnel).mul(0.25 / Math.PI).mul(shininess.mul(0.5).add(1)).mul(facing.pow(shininess));
}, { toward: 'vec3', eye: 'vec3', normal: 'vec3', specular: 'vec3', shininess: 'float', return: 'vec3' });

export const glint = (state: SurfaceState, toward: Vec3, irradiance: Vec3): Vec3 =>
  irradiance.mul(state.gloss).mul(blinnPhong(toward, positionViewDirection, state.normal, state.specular, state.shininess));

export function shineSurface(state: SurfaceState, specular: Vec3, diffuse: Vec3, upward: Float, reflectedUp: Float, exposed: Float, damp: Float, puddle: Float): void {
  If(field.hd.greaterThan(0), () => {
    const grazing = state.normal.dot(positionViewDirection).clamp().oneMinus().pow(5).toVar();
    const sky = mix(field.skylight.ground, field.skylight.sky, reflectedUp.mul(0.5).add(0.5));
    const sheen = sky.div(Math.PI).mul(mix(state.specular, vec3(1), grazing)).mul(state.gloss).mul(SHEEN);
    diffuse.addAssign(specular.add(sheen).min(SHINE_LIMIT));
    specular.assign(vec3(0));
    const floor = upward.smoothstep(FLAT.from, FLAT.to);
    const soaked = field.wetness.mul(exposed).mul(mix(mix(float(SOAK_SHARE.least), SOAK_SHARE.damp, damp), 1, puddle));
    const dry = mix(float(COLOURED_FLOOR_MIRROR), 1, state.neutral).mul(FLOOR_MIRROR);
    state.reflectivity.assign(floor.mul(dry.add(state.gloss.mul(GLOSS_MIRROR)).add(soaked.mul(WET_MIRROR))).min(MIRROR_LIMIT));
  });
}
