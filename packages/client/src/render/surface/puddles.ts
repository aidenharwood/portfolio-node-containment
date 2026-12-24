import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils, RepeatWrapping, RGFormat, UnsignedByteType } from 'three';
import type { TileKindId } from '@containment/shared';
import { noise3 } from './tint.ts';

export const PUDDLE_PERIOD = 40;
export const PUDDLE_TEXELS = 512;
const TEXELS_PER_TILE = PUDDLE_TEXELS / PUDDLE_PERIOD;
const SALT = 811;
const BLEND = 0.22;
const WARPS = [{ scale: 1.25, reach: 0.42 }, { scale: 0.4, reach: 0.13 }] as const;
const BROAD = [{ scale: 5, weight: 0.68 }, { scale: 2, weight: 0.32 }] as const;
const AREA_SCALE = 0.31;
const AREA_SHIFT = 0.37;
const AREA_SPREAD = 0.9;
const DRAINED = 0.5;
const LIGHT_RAIN = 0.4;
const GUTTER = { width: 0.72, dry: 0.36, along: 0.17, share: 0.55, fades: 0.6, fall: 1.25 } as const;
const DAMP_MARGIN = 0.5;

const SIZES = [
  { cells: 5, chance: 0.8, radius: [0.95, 2.4], lobes: 3 },
  { cells: 12, chance: 0.6, radius: [0.4, 0.95], lobes: 1 },
  { cells: 26, chance: 0.42, radius: [0.13, 0.36], lobes: 0 },
] as const;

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

interface Blob {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly squash: number;
  readonly turn: number;
}

const roll = (index: number, salt: number, what: number): number => noise3(index, salt, what, SALT);

const eased = (share: number): number => share * share * (3 - 2 * share);

const wrapped = (value: number, period: number): number => ((value % period) + period) % period;

function periodicNoise(scale: number, salt: number): (x: number, z: number) => number {
  const cells = Math.round(PUDDLE_PERIOD / scale);
  const lattice = Float32Array.from({ length: cells * cells }, (_, index) => noise3(index % cells, salt, Math.floor(index / cells), SALT));
  return (x, z) => {
    const px = (x / PUDDLE_PERIOD) * cells;
    const pz = (z / PUDDLE_PERIOD) * cells;
    const gx = Math.floor(px);
    const gz = Math.floor(pz);
    const fx = eased(px - gx);
    const fz = eased(pz - gz);
    const east = (gx + 1) % cells;
    const near = gz * cells;
    const far = ((gz + 1) % cells) * cells;
    const top = lattice[near + gx]! * (1 - fx) + lattice[near + east]! * fx;
    const bottom = lattice[far + gx]! * (1 - fx) + lattice[far + east]! * fx;
    return top * (1 - fz) + bottom * fz;
  };
}

function blobs(): Blob[] {
  return SIZES.flatMap(({ cells, chance, radius: [least, most], lobes }, size) =>
    Array.from({ length: cells * cells }, (_, index): Blob[] => {
      const salt = size * 100;
      if (roll(index, salt, 0) > chance) return [];
      const cell = PUDDLE_PERIOD / cells;
      const radius = least + (most - least) * roll(index, salt, 1) ** 1.8;
      const x = ((index % cells) + roll(index, salt, 2)) * cell;
      const z = (Math.floor(index / cells) + roll(index, salt, 3)) * cell;
      const own: Blob = { x, z, radius, squash: 0.42 + 0.5 * roll(index, salt, 4), turn: roll(index, salt, 5) * Math.PI };
      const around = Array.from({ length: Math.round(lobes * roll(index, salt, 6)) }, (__, lobe): Blob => {
        const angle = roll(index, salt, 10 + lobe) * Math.PI * 2;
        const reach = radius * (0.7 + 0.5 * roll(index, salt, 20 + lobe));
        return { x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach, radius: radius * (0.3 + 0.35 * roll(index, salt, 30 + lobe)), squash: 0.6 + 0.4 * roll(index, salt, 40 + lobe), turn: angle };
      });
      return [own, ...around];
    }).flat(),
  );
}

const joined = (one: number, other: number): number => {
  const share = Math.max(BLEND - Math.abs(one - other), 0) / BLEND;
  return Math.max(one, other) + share * share * BLEND * 0.25;
};

function drawMap(): Uint8Array<ArrayBuffer> {
  const count = PUDDLE_TEXELS * PUDDLE_TEXELS;
  const levels = new Float32Array(count).fill(-1);
  const warpX = new Float32Array(count);
  const warpZ = new Float32Array(count);
  const data = new Uint8Array(count * 2);
  const warps = WARPS.map(({ scale, reach }, index) => ({ reach: reach * 2, x: periodicNoise(scale, 200 + index), z: periodicNoise(scale, 300 + index) }));
  const broad = BROAD.map(({ scale, weight }, index) => ({ weight, noise: periodicNoise(scale, 400 + index) }));
  for (let index = 0; index < count; index++) {
    const x = ((index % PUDDLE_TEXELS) + 0.5) / TEXELS_PER_TILE;
    const z = (Math.floor(index / PUDDLE_TEXELS) + 0.5) / TEXELS_PER_TILE;
    for (const warp of warps) {
      warpX[index]! += (warp.x(x, z) - 0.5) * warp.reach;
      warpZ[index]! += (warp.z(x, z) - 0.5) * warp.reach;
    }
    let wide = 0;
    for (const { noise, weight } of broad) wide += noise(x, z) * weight;
    data[index * 2 + 1] = Math.round(wide * 255);
  }
  for (const { x, z, radius, squash, turn } of blobs()) {
    const span = Math.ceil((radius + 1.6) * TEXELS_PER_TILE);
    const [column, row] = [Math.round(x * TEXELS_PER_TILE), Math.round(z * TEXELS_PER_TILE)];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    for (let dz = -span; dz <= span; dz++) {
      for (let dx = -span; dx <= span; dx++) {
        const index = wrapped(row + dz, PUDDLE_TEXELS) * PUDDLE_TEXELS + wrapped(column + dx, PUDDLE_TEXELS);
        const awayX = (column + dx + 0.5) / TEXELS_PER_TILE - x + warpX[index]!;
        const awayZ = (row + dz + 0.5) / TEXELS_PER_TILE - z + warpZ[index]!;
        const along = awayX * cos + awayZ * sin;
        const across = (awayZ * cos - awayX * sin) / squash;
        const level = Math.max(-1, (radius - Math.sqrt(along * along + across * across)) * (0.5 + 0.5 * squash));
        if (level > -1) levels[index] = joined(levels[index]!, level);
      }
    }
  }
  levels.forEach((level, index) => {
    data[index * 2] = Math.round((MathUtils.clamp(level, -1, 1) * 0.5 + 0.5) * 255);
  });
  return data;
}

let drawn: DataTexture | null = null;

export function puddleMap(): DataTexture {
  if (drawn) return drawn;
  drawn = new DataTexture(drawMap(), PUDDLE_TEXELS, PUDDLE_TEXELS, RGFormat, UnsignedByteType);
  drawn.wrapS = drawn.wrapT = RepeatWrapping;
  drawn.magFilter = LinearFilter;
  drawn.minFilter = LinearMipmapLinearFilter;
  drawn.generateMipmaps = true;
  drawn.needsUpdate = true;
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

export { AREA_SCALE, AREA_SHIFT, AREA_SPREAD, DAMP_MARGIN, DRAINED, GUTTER, LIGHT_RAIN, TEXELS_PER_TILE };
