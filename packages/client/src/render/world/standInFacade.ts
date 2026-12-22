import type { WallMaterialId } from '@containment/shared';
import { darken } from '../voxel/palette.ts';
import { inRibbon, isWindowed, litWindowGlow, rooflineNeonGlow, type Side } from './wallFaces.ts';
import { WALL_FACE, WALL_PALETTE } from './wallPalette.ts';

export interface FacadeVoxel {
  readonly color: number;
  readonly emissive: boolean;
}

export interface FacadeSpot {
  readonly material: WallMaterialId;
  readonly tx: number;
  readonly ty: number;
  readonly side: Side;
  readonly storey: number;
  readonly topmost: boolean;
}

export const FACADE_ROWS = 24;
const STRIP = { low: 10, high: 18 } as const;
const BAYS: Readonly<Record<Exclude<WallMaterialId, 'wall'>, readonly [low: number, high: number]>> = { cladding: [7, 17], blockwork: [8, 16], brick: [8, 16] };
const BAND = [8, 9] as const;
const NEON = [20, 21] as const;
const PANE_DIM = 0.5;

const VOXELS = new Map<number, FacadeVoxel>();
const DIMMED = new Map<number, number>();

function voxelOf(color: number, emissive: boolean): FacadeVoxel {
  const key = emissive ? -1 - color : color;
  const known = VOXELS.get(key);
  if (known) return known;
  const voxel = { color, emissive };
  VOXELS.set(key, voxel);
  return voxel;
}

function dim(color: number): number {
  const known = DIMMED.get(color);
  if (known !== undefined) return known;
  const dimmed = darken(color, PANE_DIM);
  DIMMED.set(color, dimmed);
  return dimmed;
}

const solid = (color: number): FacadeVoxel => voxelOf(color, false);
const glowing = (color: number): FacadeVoxel => voxelOf(color, true);

export function wallFacade({ material, tx, ty, side, storey, topmost }: FacadeSpot, row: number, u: number): FacadeVoxel | null {
  if (row <= 1) return solid(WALL_PALETTE[material].plinth);
  if (row >= FACADE_ROWS - 1) return solid(WALL_PALETTE[material].cap);
  if (material === 'wall') {
    const along = side === 'north' || side === 'south' ? tx : ty;
    if (row >= STRIP.low && row <= STRIP.high && inRibbon(along)) {
      if (row === STRIP.low || row === STRIP.high) return solid(WALL_FACE.mullion);
      return row === STRIP.high - 1 ? glowing(WALL_FACE.slit) : solid(WALL_FACE.glass);
    }
    return row >= BAND[0] && row <= BAND[1] ? solid(WALL_FACE.band) : null;
  }
  const [low, high] = BAYS[material];
  if (isWindowed(material, tx, ty) && row >= low && row <= high && u >= 1 && u <= 6) {
    if (row === low || row === high || u === 1 || u === 6) return solid(WALL_FACE.mullion);
    const glow = litWindowGlow(material, tx, ty, side, storey);
    if (glow === null) return solid(WALL_FACE.glass);
    return glowing(row === high - 1 ? glow : dim(glow));
  }
  const neon = topmost && row >= NEON[0] && row <= NEON[1] ? rooflineNeonGlow(material, tx, ty, side) : null;
  return neon === null ? null : glowing(neon);
}
