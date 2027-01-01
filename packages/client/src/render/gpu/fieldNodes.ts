import { Color, DataTexture, NearestFilter, Vector2, Vector3, Vector4, type Material, type ShaderMaterial } from 'three';
import type { WebGPURenderer } from 'three/webgpu';
import { float, Fn, If, int, ivec2, renderGroup, texture, uniform, uniformArray, vec3, vec4 } from 'three/tsl';
import { airUniforms } from '../sky/air.ts';
import {
  CELL_TEXELS, FIELD_LIGHT_LIMIT, FIELD_LIGHTS_PER_CELL, fieldLampVectors, fieldSkylight, fieldUniforms, GRID_CELL, GRID_CELLS, SKY_MASK_FADE, SKY_MASK_TEXELS,
} from '../surface/fieldLights.ts';
import { HOLD_LEVELS, LIQUID_HOLD } from '../surface/puddles.ts';
import { NEON_UNIFORMS } from '../../lowpoly/neonBeat.ts';
import { STEP_HEIGHT } from '../world/worldScale.ts';
import type { Live } from './materialSpecs.ts';
import { each, stopIf, type Bool, type Float, type Int, type IVec2, type Vec2, type Vec3, type Vec4 } from './nodes.ts';

export const liveFloat = (source: Live<number>): Float => uniform(source.value).setGroup(renderGroup).onRenderUpdate(() => source.value);
export const liveVec2 = (source: Live<Vector2>): Vec2 => uniform(source.value).setGroup(renderGroup);
export const liveVec3 = (source: Live<Vector3>): Vec3 => uniform(source.value).setGroup(renderGroup);
export const liveColor = (source: Live<Color>): Vec3 => uniform(source.value).setGroup(renderGroup) as unknown as Vec3;

const given = <Value>(material: Material | null, name: string): Value => (material as ShaderMaterial).uniforms[name]!.value as Value;

export const ownFloat = (read: (material: Material) => number): Float => uniform(0).onObjectUpdate(({ material }) => read(material!));
export const ownVec4 = (read: (material: Material) => Vector4): Vec4 => uniform(new Vector4()).onObjectUpdate(({ material }) => read(material!));
export const ownColor = (read: (material: Material) => Color): Vec3 => uniform(new Color()).onObjectUpdate(({ material }) => read(material!)) as unknown as Vec3;
export const givenFloat = (name: string): Float => ownFloat((material) => given(material, name));
export const givenColor = (name: string): Vec3 => ownColor((material) => given(material, name));
export const givenVec2 = (name: string): Vec2 => uniform(new Vector2()).onObjectUpdate(({ material }) => given(material, name));
export const givenVec3 = (name: string): Vec3 => uniform(new Vector3()).onObjectUpdate(({ material }) => given(material, name));

export const field = {
  time: liveFloat(fieldUniforms.fieldTime),
  hd: liveFloat(fieldUniforms.fieldHd),
  mirrorMask: liveFloat(fieldUniforms.fieldMirrorMask),
  wetness: liveFloat(fieldUniforms.fieldWetness),
  groundFog: liveFloat(fieldUniforms.fieldGroundFog),
  mist: liveColor(fieldUniforms.fieldMistColor),
  ambientGlow: liveColor(fieldUniforms.fieldAmbientGlow),
  skylight: { sky: liveColor(fieldSkylight.sky), ground: liveColor(fieldSkylight.ground) },
  neonTime: liveFloat(NEON_UNIFORMS.neonTime),
  neonMoves: liveFloat(NEON_UNIFORMS.neonMoves),
} as const;

export const air = { haze: liveColor(airUniforms.airHaze), horizon: liveColor(airUniforms.airHorizon), near: liveVec3(airUniforms.airNear) } as const;

const lightsOn = liveFloat(fieldUniforms.fieldLightGridEnabled);
const gridOrigin = liveVec2(fieldUniforms.fieldLightGridOrigin);
const skyOrigin = liveVec2(fieldUniforms.fieldSkyOrigin);
const lamps = fieldLampVectors();
const lightPositions = uniformArray<'vec4'>(lamps.positions, 'vec4').setGroup(renderGroup);
const lightColors = uniformArray<'vec3'>(lamps.colors, 'vec3').setGroup(renderGroup);

const skyMask = new DataTexture(new Uint8Array(SKY_MASK_TEXELS * SKY_MASK_TEXELS * 4), SKY_MASK_TEXELS, SKY_MASK_TEXELS);
skyMask.magFilter = skyMask.minFilter = NearestFilter;
skyMask.needsUpdate = true;
const grid = texture(fieldUniforms.fieldLightGrid.value);
const sky = texture(skyMask);
let shownMask: { readonly texture: unknown; readonly version: number } | null = null;

export function uploadFieldTextures(renderer: WebGPURenderer): void {
  const source = fieldUniforms.fieldSkyMask.value;
  if (source && (shownMask?.texture !== source || shownMask.version !== source.version)) {
    shownMask = { texture: source, version: source.version };
    skyMask.image.data = (source.image as { data: Uint8Array<ArrayBuffer> }).data;
    skyMask.needsUpdate = true;
  }
  renderer.initTexture(skyMask);
  renderer.initTexture(fieldUniforms.fieldLightGrid.value);
}

export const cellOf = (at: Vec2): IVec2 => ivec2(at.sub(gridOrigin).div(GRID_CELL).floor());

export const lightsCover = (cell: IVec2): Bool =>
  lightsOn.greaterThan(0).and(cell.x.greaterThanEqual(0)).and(cell.y.greaterThanEqual(0)).and(cell.x.lessThan(GRID_CELLS)).and(cell.y.lessThan(GRID_CELLS));

const channelOf = (texel: Vec4, channel: Int): Float => (texel as unknown as { element(index: Int): Float }).element(channel);

const lightIn = (cell: IVec2, slot: Int): Int =>
  int(channelOf(grid.load(ivec2(cell.x.mul(CELL_TEXELS).add(slot.shiftRight(2)), cell.y)), slot.bitAnd(3)).mul(255).add(0.5));

export function eachLight(cell: IVec2, body: (position: Vec4, color: Vec3) => void): void {
  each(FIELD_LIGHTS_PER_CELL, 'slot', (slot) => {
    const index = lightIn(cell, slot).toVar();
    stopIf(index.greaterThanEqual(FIELD_LIGHT_LIMIT));
    body((lightPositions.element(index) as Vec4).toVar(), lightColors.element(index) as Vec3);
  });
}

export const glowAt = Fn(([world, view]: [Vec3, Vec3]) => {
  const sum = vec3(0).toVar();
  const cell = cellOf(world.xz).toVar();
  If(lightsCover(cell), () => {
    eachLight(cell, (light, color) => {
      const ratio = light.xyz.distance(view).div(light.w.max(1e-3)).min(1).toVar();
      const falloff = ratio.mul(ratio).oneMinus();
      sum.addAssign(color.mul(falloff).mul(falloff));
    });
  });
  return sum;
}, { world: 'vec3', view: 'vec3', return: 'vec3' });

export const groundAt = Fn(([xz]: [Vec2]) => {
  const at = xz.add(0.5).sub(skyOrigin).toVar();
  const rim = at.x.min(at.y).min(float(SKY_MASK_TEXELS).sub(at.x.max(at.y))).toVar();
  const ground = vec4(0, -1e4, 0, 0).toVar();
  If(rim.greaterThan(0), () => {
    const here = sky.load(ivec2(at)).toVar();
    const holds = here.b.greaterThan((HOLD_LEVELS + LIQUID_HOLD) / 2 / 255).select(-1, here.b.mul(255 / HOLD_LEVELS));
    ground.assign(vec4(here.r.mul(rim.smoothstep(0, SKY_MASK_FADE)), here.g.mul(255 * STEP_HEIGHT), holds, here.a));
  });
  return ground;
}, { xz: 'vec2', return: 'vec4' });
