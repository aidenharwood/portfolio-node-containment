import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, RepeatWrapping, RGFormat, UnsignedByteType } from 'three';
import type { TileKindId } from '@containment/shared';
import { PUDDLE_PERIOD, PUDDLE_TEXELS, stampPuddles, TEXELS_PER_TILE } from './puddleStamps.ts';

const AREA_SCALE = 0.31;
const AREA_SHIFT = 0.37;
const AREA_SPREAD = 0.9;
const DRAINED = 0.5;
const LIGHT_RAIN = 0.4;
const GUTTER = { width: 0.72, dry: 0.36, along: 0.17, share: 0.55, fades: 0.6, fall: 1.25 } as const;
const DAMP_MARGIN = 0.5;

const HOLDS: Partial<Record<TileKindId, number>> = { asphalt: 1, dirt: 0.95, soil: 0.8, rust: 0.8, concrete: 0.85, plating: 0.85, paving: 0.82, gravel: 0.35, grass: 0.3, track: 0, grate: 0 };
const ELSEWHERE = 0.6;
export const HOLD_LEVELS = 250;
export const LIQUID_HOLD = 255;

export const GUTTER_SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const;

export const holdsWater = (kind: TileKindId): number => HOLDS[kind] ?? ELSEWHERE;

export interface GroundWater {
  readonly holds: number;
  readonly gutters: number;
}

export interface Landing {
  readonly on: 'ground' | 'puddle' | 'water';
  readonly room: number;
}

export const DRY_LANDING: Landing = { on: 'ground', room: 1 };
export const WATER_LANDING: Landing = { on: 'water', room: 1 };

const wrapped = (value: number, period: number): number => ((value % period) + period) % period;

let drawn: DataTexture | null = null;

function lay(stamped: Uint8Array): void {
  (drawn!.image.data as Uint8Array).set(stamped);
  drawn!.needsUpdate = true;
}

function stampAside(): boolean {
  if (typeof Worker === 'undefined') return false;
  const worker = new Worker(new URL('./puddleWorker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<Uint8Array>) => {
    worker.terminate();
    lay(data);
  };
  worker.onerror = (event) => {
    event.preventDefault();
    worker.terminate();
    lay(stampPuddles());
  };
  return true;
}

export function puddleMap(): DataTexture {
  if (drawn) return drawn;
  drawn = new DataTexture(new Uint8Array(PUDDLE_TEXELS * PUDDLE_TEXELS * 2), PUDDLE_TEXELS, PUDDLE_TEXELS, RGFormat, UnsignedByteType);
  drawn.wrapS = drawn.wrapT = RepeatWrapping;
  drawn.magFilter = LinearFilter;
  drawn.minFilter = LinearMipmapLinearFilter;
  drawn.generateMipmaps = true;
  drawn.needsUpdate = true;
  if (!stampAside()) lay(stampPuddles());
  return drawn;
}

function mapAt(x: number, z: number, channel: 0 | 1): number {
  const data = puddleMap().image.data as Uint8Array;
  const [px, pz] = [x * TEXELS_PER_TILE - 0.5, z * TEXELS_PER_TILE - 0.5];
  const [gx, gz] = [Math.floor(px), Math.floor(pz)];
  const at = (cx: number, cz: number): number => data[(wrapped(cz, PUDDLE_TEXELS) * PUDDLE_TEXELS + wrapped(cx, PUDDLE_TEXELS)) * 2 + channel]! / 255;
  return MathUtils.lerp(MathUtils.lerp(at(gx, gz), at(gx + 1, gz), px - gx), MathUtils.lerp(at(gx, gz + 1), at(gx + 1, gz + 1), px - gx), pz - gz);
}

const tilePart = (value: number): number => value + 0.5 - Math.floor(value + 0.5) - 0.5;

export function puddleLevelAt(x: number, z: number, { holds, gutters }: GroundWater, wetness: number): number {
  if (holds <= 0 || wetness <= 0) return -1;
  const area = mapAt(x * AREA_SCALE + AREA_SHIFT * PUDDLE_PERIOD, z * AREA_SCALE + AREA_SHIFT * PUDDLE_PERIOD, 1) - 0.5;
  let level = Math.max(-1, mapAt(x, z, 0) * 2 - 1 + area * AREA_SPREAD);
  if (gutters > 0) {
    const run = (mapAt(x * GUTTER.along, z * GUTTER.along, 1) - GUTTER.dry) * GUTTER.width * 2;
    const nearest = Math.min(...GUTTER_SIDES.map(([ox, oz], side) => ((gutters >> side) & 1 ? Math.hypot(Math.abs(ox) / 2 - tilePart(x) * ox, Math.abs(oz) / 2 - tilePart(z) * oz) : 1)));
    level = Math.max(level, (run - nearest) * GUTTER.share - Math.max(0, nearest - GUTTER.fades) * GUTTER.fall);
  }
  return level - (1 - holds) * DRAINED - (1 - Math.min(1, wetness)) * LIGHT_RAIN;
}

export const PUDDLE_FIELD = `uniform sampler2D fieldPuddleMap;
vec2 fieldPoolMap( vec2 at, vec4 span ) {
	return textureGrad( fieldPuddleMap, at * ${(1 / PUDDLE_PERIOD).toFixed(6)}, span.xy * ${(1 / PUDDLE_PERIOD).toFixed(6)}, span.zw * ${(1 / PUDDLE_PERIOD).toFixed(6)} ).rg;
}
float fieldGutter( vec2 xz, float sides, vec4 span ) {
	int bits = int( sides * 255.0 + 0.5 );
	if ( bits == 0 ) return - 1.0;
	float run = ( fieldPoolMap( xz * ${GUTTER.along.toFixed(3)}, span * ${GUTTER.along.toFixed(3)} ).g - ${GUTTER.dry.toFixed(3)} ) * ${(GUTTER.width * 2).toFixed(3)};
	vec2 part = fract( xz + 0.5 ) - 0.5;
	float nearest = 1.0;
${GUTTER_SIDES.map(([ox, oz], side) => `	if ( ( bits & ${1 << side} ) != 0 ) nearest = min( nearest, length( vec2( ${(Math.abs(ox) / 2).toFixed(1)}, ${(Math.abs(oz) / 2).toFixed(1)} ) - part * vec2( ${ox.toFixed(1)}, ${oz.toFixed(1)} ) ) );`).join('\n')}
	return ( run - nearest ) * ${GUTTER.share.toFixed(3)} - max( nearest - ${GUTTER.fades.toFixed(2)}, 0.0 ) * ${GUTTER.fall.toFixed(2)};
}
vec2 fieldPool( vec2 xz, vec2 ground, float wetness, vec4 span ) {
	if ( ground.x <= 0.0 ) return vec2( - 1.0, step( ground.x, - 0.5 ) );
	vec2 map = fieldPoolMap( xz, span );
	float area = fieldPoolMap( xz * ${AREA_SCALE.toFixed(3)} + ${(AREA_SHIFT * PUDDLE_PERIOD).toFixed(2)}, span * ${AREA_SCALE.toFixed(3)} ).g - 0.5;
	float level = max( map.r * 2.0 - 1.0 + area * ${AREA_SPREAD.toFixed(3)}, fieldGutter( xz, ground.y, span ) ) - ( 1.0 - ground.x ) * ${DRAINED.toFixed(3)} - ( 1.0 - min( wetness, 1.0 ) ) * ${LIGHT_RAIN.toFixed(3)};
	float soaked = smoothstep( - ${DAMP_MARGIN.toFixed(3)}, 0.0, level );
	float patches = smoothstep( 0.42, 0.72, map.g * 0.55 + ( area + 0.5 ) * 0.45 );
	return vec2( level, max( soaked * soaked, patches * 0.6 ) );
}
vec2 fieldPoolSlope( vec2 xz ) {
	vec2 at = xz * ${(1 / PUDDLE_PERIOD).toFixed(6)};
	float reach = ${(1.5 / PUDDLE_TEXELS).toFixed(6)};
	return vec2(
		textureLod( fieldPuddleMap, at + vec2( reach, 0.0 ), 0.0 ).r - textureLod( fieldPuddleMap, at - vec2( reach, 0.0 ), 0.0 ).r,
		textureLod( fieldPuddleMap, at + vec2( 0.0, reach ), 0.0 ).r - textureLod( fieldPuddleMap, at - vec2( 0.0, reach ), 0.0 ).r ) * ${(TEXELS_PER_TILE / 1.5).toFixed(3)};
}`;

export { AREA_SCALE, AREA_SHIFT, AREA_SPREAD, DAMP_MARGIN, DRAINED, GUTTER, LIGHT_RAIN, PUDDLE_PERIOD, PUDDLE_TEXELS, TEXELS_PER_TILE };
