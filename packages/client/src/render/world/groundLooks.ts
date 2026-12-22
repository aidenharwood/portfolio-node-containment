import { TILE_KINDS, type TileKindId, type TilePoint } from '@containment/shared';
import { TEXTURE } from '../../lowpoly/surfaces.ts';
import { darken, jitter, lighten, mix, noise3 } from '../voxel/palette.ts';
import { doorGround, doorwayAt } from './doorways.ts';
import { blendLand, dominantLand, landSpotOf, type LandPalette, type LandSpot } from './landPalette.ts';
import { ramp, smoothNoise } from './noise.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';

export type NaturalKind = 'grass' | 'dirt' | 'gravel' | 'soil' | 'trees';

export const GROUND_LAYERS = [TEXTURE.grass, TEXTURE.earth, TEXTURE.gravel, TEXTURE.furrows] as const;
export const NATURAL_SLOT: Readonly<Record<NaturalKind, 0 | 1 | 2 | 3>> = { grass: 0, dirt: 1, trees: 1, gravel: 2, soil: 3 };

export interface GroundLook {
  readonly layer: number;
  readonly hex: number;
  readonly turned?: boolean;
}

export const FLOOR = {
  plating: 0x33415a,
  terrazzo: 0x4a5060,
  ceramic: 0x7e929f,
  carpet: 0x3f3d58,
  boards: 0x4d4541,
  grate: 0x3f505c,
  oxide: 0x66493c,
  threshold: 0x59606a,
  barrier: 0x3a3d40,
  under: 0x1c2332,
  ballast: 0x2f3437,
  needles: 0x3a3022,
  waterBed: 0x16262a,
  coolantBed: 0x0a2733,
  silt: 0x6e6450,
  wetSilt: 0x3c3a30,
  kerb: 0x8b9098,
  kerbSide: 0x565b64,
  retaining: 0x5a5d5e,
  lit: 0x1bbedb,
  repairs: 0.06,
} as const;

const LAND_WIDE = 192;
const LAND_MID = 56;
const LAND_HUE = 320;
const WIDE_SHADE = 0.18;
const MID_SHADE = 0.4;
const MACRO_SCALE = 32;
const MACRO_SWING = 0.14;
const STREET_SCALE = 160;
const STREET_SWING = 0.14;
const REPAIR_CELL = 5;

const isOutdoors = (kind: TileKindId): boolean => TILE_KINDS[kind].structure === 'floor' && kind !== 'door' && kind !== 'track';

export function groundKindAt(layout: OwnedLayout, x: number, y: number): TileKindId {
  const kind = layout.tileAt({ x, y });
  if (kind === 'fence' || (kind === 'barrier' && layout.aloft)) {
    const beside = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const;
    for (const [dx, dy] of beside) {
      const other = besideKind(layout, x, y, x + dx, y + dy);
      if (isOutdoors(other)) return other;
    }
    return 'gravel';
  }
  if (kind === 'door') return doorGround(doorwayAt((tx, ty) => besideKind(layout, x, y, tx, ty), x, y));
  return kind;
}

export const landAt = (layout: OwnedLayout, x: number, y: number): LandSpot => landSpotOf(layout.paletteRegionAt ?? layout.regionAt, x, y);

export function naturalOf(kind: TileKindId, land: LandPalette): NaturalKind | null {
  switch (kind) {
    case 'grass':
    case 'dirt':
    case 'gravel':
    case 'trees':
      return kind;
    case 'soil':
      return land.soilStyle === 'basalt' ? null : 'soil';
    default:
      return null;
  }
}

function plainNatural(kind: NaturalKind, land: LandPalette, vx: number, vz: number): number {
  switch (kind) {
    case 'grass':
      return mix(land.grass, land.grassDry, ramp(0.5 - 0.12 * land.dryness, 0.95 - 0.12 * land.dryness, smoothNoise(vx, vz, 40, 61)) * 0.75 * land.dryness);
    case 'dirt':
      return mix(land.dirt, land.dirtDark, ramp(0.45, 0.75, smoothNoise(vx, vz, 12, 71)) * 0.8);
    case 'gravel':
      return mix(land.gravel, land.gravelDark, ramp(0.55, 0.1, smoothNoise(vx, vz, 11, 79)) * 0.6);
    case 'soil':
      return mix(land.soil, land.soilRow, 0.35);
    case 'trees':
      return mix(FLOOR.needles, land.dirtDark, 0.3);
  }
}

function weatheredNatural(kind: NaturalKind, land: LandPalette, vx: number, vz: number): number {
  let colour = plainNatural(kind, land, vx, vz);
  if (kind === 'grass') {
    const hue = smoothNoise(vx, vz, LAND_HUE, 281);
    colour = hue > 0.5 ? mix(colour, land.grassDry, (hue - 0.5) * land.drift) : mix(colour, land.grassLush, (0.5 - hue) * land.drift * 1.4);
  }
  const shade = (smoothNoise(vx, vz, LAND_WIDE, 271) - 0.5) * WIDE_SHADE + (smoothNoise(vx, vz, LAND_MID, 277) - 0.5) * MID_SHADE;
  return shade < 0 ? darken(colour, -shade) : lighten(colour, shade * 0.6);
}

export function naturalColour(kind: NaturalKind, land: LandSpot, tx: number, ty: number, dx: number, dy: number): number {
  const u = (dx + 1) / 2;
  const v = (dy + 1) / 2;
  return blendLand(land, u, v, (palette) => weatheredNatural(kind, palette, (tx + u) * R, (ty + v) * R));
}

function repairOf(tx: number, ty: number): number {
  const cx = Math.floor(tx / REPAIR_CELL);
  const cy = Math.floor(ty / REPAIR_CELL);
  if (noise3(cx, cy, 0, 331) > 0.3) return 0;
  const width = 2 + Math.floor(noise3(cx, cy, 1, 331) * 3);
  const height = 2 + Math.floor(noise3(cx, cy, 2, 331) * 3);
  const x = cx * REPAIR_CELL + Math.floor(noise3(cx, cy, 3, 331) * (REPAIR_CELL - width + 1));
  const y = cy * REPAIR_CELL + Math.floor(noise3(cx, cy, 4, 331) * (REPAIR_CELL - height + 1));
  if (tx < x || ty < y || tx >= x + width || ty >= y + height) return 0;
  return noise3(cx, cy, 5, 331) > 0.5 ? 1 : -1;
}

export const glassSheet = (vx: number, vz: number): number => ramp(0.48, 0.72, smoothNoise(vx, vz, 72, 409));

export function hardLook(kind: TileKindId, land: LandPalette, tx: number, ty: number): GroundLook {
  switch (kind) {
    case 'plating':
      return { layer: TEXTURE.deck, hex: jitter(FLOOR.plating, 0.012, noise3(tx, ty, 0, 11)) };
    case 'concrete':
      return { layer: TEXTURE.slabs, hex: jitter(land.concrete, 0.02, noise3(Math.floor(tx / 2), Math.floor(ty / 2), 0, 13)) };
    case 'rust':
      return { layer: TEXTURE.corrosion, hex: jitter(mix(land.rust, FLOOR.oxide, 0.6), 0.02, noise3(Math.floor(tx / 2), Math.floor(ty / 2), 0, 31)) };
    case 'soil':
      return { layer: TEXTURE.basalt, hex: mix(land.soil, land.glass, glassSheet(tx * R, ty * R) * 0.85) };
    case 'carpet':
      return { layer: TEXTURE.weave, hex: FLOOR.carpet };
    case 'terrazzo':
      return { layer: TEXTURE.terrazzo, hex: jitter(FLOOR.terrazzo, 0.02, noise3(Math.floor(tx / 4), Math.floor(ty / 4), 0, 29)) };
    case 'ceramic':
      return { layer: TEXTURE.glaze, hex: jitter(FLOOR.ceramic, 0.02, noise3(tx, ty, 0, 37)) };
    case 'boards':
      return { layer: TEXTURE.planks, hex: FLOOR.boards };
    case 'grate':
      return { layer: TEXTURE.mesh, hex: FLOOR.grate };
    case 'hazard':
      return { layer: TEXTURE.stripes, hex: 0xffffff };
    case 'asphalt': {
      const repair = repairOf(tx, ty);
      return { layer: TEXTURE.road, hex: repair === 0 ? land.asphalt : repair > 0 ? lighten(land.asphalt, FLOOR.repairs) : darken(land.asphalt, FLOOR.repairs) };
    }
    case 'paving':
      return { layer: TEXTURE.flags, hex: land.paving };
    case 'track':
      return { layer: TEXTURE.gravel, hex: FLOOR.ballast };
    case 'rock':
    case 'cliff':
      return { layer: TEXTURE.rock, hex: land.rockDark };
    case 'barrier':
      return { layer: TEXTURE.slabs, hex: FLOOR.barrier };
    case 'glass':
      return { layer: TEXTURE.deck, hex: FLOOR.plating };
    default:
      return { layer: TEXTURE.plaster, hex: FLOOR.under };
  }
}

const WEATHERED: ReadonlySet<TileKindId> = new Set<TileKindId>(['plating', 'concrete', 'rust', 'carpet', 'terrazzo', 'ceramic', 'boards', 'paving', 'asphalt']);
const STREETS: ReadonlySet<TileKindId> = new Set<TileKindId>(['paving', 'asphalt']);

export function wearAt(kind: TileKindId, x: number, z: number): number {
  if (!WEATHERED.has(kind)) return 1;
  const vx = (x + 0.5) * R;
  const vz = (z + 0.5) * R;
  const swing = (smoothNoise(vx, vz, MACRO_SCALE, 97) - 0.5) * MACRO_SWING + (STREETS.has(kind) ? (smoothNoise(vx, vz, STREET_SCALE, 99) - 0.5) * STREET_SWING : 0);
  return 1 + swing * 2;
}

export function earthLook(kind: TileKindId, land: LandPalette): { readonly layer: number; readonly top: number; readonly bottom: number } {
  if (kind === 'rock' || kind === 'cliff') return { layer: TEXTURE.rock, top: land.rock, bottom: land.rockDark };
  if (kind === 'grass') return { layer: TEXTURE.rock, top: mix(darken(land.grass, 0.2), land.earth, 0.35), bottom: land.earthDark };
  if (kind === 'dirt' || kind === 'gravel' || kind === 'soil' || kind === 'trees' || kind === 'track' || kind === 'water') return { layer: TEXTURE.rock, top: mix(land.earth, land.dirt, 0.5), bottom: land.earthDark };
  if (kind === 'coolant') return { layer: TEXTURE.deck, top: FLOOR.plating, bottom: FLOOR.coolantBed };
  return { layer: TEXTURE.blocks, top: FLOOR.retaining, bottom: darken(FLOOR.retaining, 0.45) };
}

export const groundTint = (kind: TileKindId, land: LandPalette, at: TilePoint = { x: 0, y: 0 }): number => {
  if (kind === 'water') return FLOOR.waterBed;
  if (kind === 'coolant') return FLOOR.coolantBed;
  const natural = naturalOf(kind, land);
  if (natural) return plainNatural(natural, land, at.x * R, at.y * R);
  return kind === 'hazard' ? 0x8a6a2a : hardLook(kind, land, at.x, at.y).hex;
};

export const dominantAt = (layout: OwnedLayout, x: number, y: number): LandPalette => dominantLand(landAt(layout, x, y));
