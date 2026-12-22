import { isBuildingWall, isOutdoorFloor, TILE_KINDS, type WallMaterialId } from '@containment/shared';
import { noise3 } from '../voxel/palette.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import { ROOFLINE_GLOWS, WALL_FACE, WINDOW_GLOWS } from './wallPalette.ts';

export type Side = 'north' | 'south' | 'east' | 'west';

export const SIDES: readonly [Side, Side, Side, Side] = ['south', 'east', 'north', 'west'];
export const SIDE_SALT: Readonly<Record<Side, number>> = { north: 1, south: 2, east: 3, west: 4 };
export const OUTWARD: Readonly<Record<Side, readonly [number, number]>> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

export type Exposure = 'air' | 'room' | 'jamb' | 'blind' | 'shut';

export function exposureAt(layout: OwnedLayout, tx: number, ty: number, x: number, y: number): Exposure {
  const kind = besideKind(layout, tx, ty, x, y);
  if (kind === 'void' && !layout.aloft) return 'blind';
  if (isBuildingWall(kind)) return 'shut';
  if (kind === 'door') return 'jamb';
  if (!layout.interiorAt) return isOutdoorFloor(kind) ? 'air' : 'room';
  return layout.interiorAt({ x, y }) ? 'room' : 'air';
}

export function facesOutdoors(layout: OwnedLayout, tx: number, ty: number, side: Side): boolean {
  const [dx, dy] = OUTWARD[side];
  const beside = { x: tx + dx, y: ty + dy };
  const kind = besideKind(layout, tx, ty, beside.x, beside.y);
  if (!layout.interiorAt) return isOutdoorFloor(kind);
  return kind !== 'void' && kind !== 'door' && TILE_KINDS[kind].structure !== 'wall' && !layout.interiorAt(beside);
}

export const alongOf = (side: Side, tx: number, ty: number): number => (side === 'south' ? tx : side === 'north' ? -tx : side === 'east' ? -ty : ty);

export const NEON_RUN = 6;
export const NEON_SHARE = 0.35;
export const DARK_WINDOWS = 0.4;
export const STOREY_SALT = 8;
export const RIBBON = { pitch: 6, open: 3 } as const;

const pickOf = (options: readonly number[], share: number, other: number): number => options[Math.floor(share * options.length)] ?? other;

export function rooflineNeonGlow(material: WallMaterialId, tx: number, ty: number, side: Side): number | null {
  if (material !== 'cladding' && material !== 'blockwork') return null;
  const runX = Math.floor(tx / NEON_RUN);
  const runY = Math.floor(ty / NEON_RUN);
  if (noise3(runX, runY, SIDE_SALT[side], 311) < 1 - NEON_SHARE) return null;
  return pickOf(ROOFLINE_GLOWS, noise3(runX, runY, SIDE_SALT[side], 313), ROOFLINE_GLOWS[0]);
}

export const inRibbon = (along: number): boolean => ((along % RIBBON.pitch) + RIBBON.pitch) % RIBBON.pitch < RIBBON.open;

export const isWindowed = (material: WallMaterialId, tx: number, ty: number): boolean => material !== 'wall' && (tx + ty) % 2 === 0;

export function litWindowGlow(material: WallMaterialId, tx: number, ty: number, side: Side, storey = 0): number | null {
  const salt = SIDE_SALT[side] + storey * STOREY_SALT;
  if (!isWindowed(material, tx, ty) || noise3(tx, ty, salt, 211) <= DARK_WINDOWS) return null;
  return pickOf(WINDOW_GLOWS, noise3(tx, ty, salt, 307), WALL_FACE.litWindow);
}
