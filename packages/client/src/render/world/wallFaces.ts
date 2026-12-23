import { BEAT, seedAt } from '../../lowpoly/neonBeat.ts';
import { isBuildingWall, isOutdoorFloor, type WallMaterialId } from '@containment/shared';
import { noise3 } from '../surface/tint.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { ROOFLINE_GLOWS, WALL_FACE, WINDOW_GLOWS } from './wallPalette.ts';

export type Side = 'north' | 'south' | 'east' | 'west';

export const SIDES: readonly [Side, Side, Side, Side] = ['south', 'east', 'north', 'west'];
export const SIDE_SALT: Readonly<Record<Side, number>> = { north: 1, south: 2, east: 3, west: 4 };
export const OUTWARD: Readonly<Record<Side, readonly [number, number]>> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

export type Exposure = 'air' | 'room' | 'jamb' | 'blind' | 'shut';

export function exposureAt(layout: OwnedLayout, x: number, y: number): Exposure {
  const kind = layout.tileAt({ x, y });
  if (kind === 'void' && !layout.aloft) return 'blind';
  if (isBuildingWall(kind)) return 'shut';
  if (kind === 'door' || kind === 'glass') return 'jamb';
  if (!layout.interiorAt) return isOutdoorFloor(kind) ? 'air' : 'room';
  return layout.interiorAt({ x, y }) ? 'room' : 'air';
}

export const alongOf = (side: Side, tx: number, ty: number): number => (side === 'south' ? tx : side === 'north' ? -tx : side === 'east' ? -ty : ty);

export const NEON_RUN = 6;
const NEON_SHARE = 0.35;
const [TIRED_SHARE, FAULTY_SHARE] = [0.3, 0.22] as const;
const DARK_WINDOWS = 0.4;
const STOREY_SALT = 8;
const RIBBON = { pitch: 6, open: 3 } as const;

const pickOf = (options: readonly number[], share: number, other: number): number => options[Math.floor(share * options.length)] ?? other;

export function rooflineNeonGlow(material: WallMaterialId, tx: number, ty: number, side: Side): number | null {
  if (material !== 'cladding' && material !== 'blockwork') return null;
  const runX = Math.floor(tx / NEON_RUN);
  const runY = Math.floor(ty / NEON_RUN);
  if (noise3(runX, runY, SIDE_SALT[side], 311) < 1 - NEON_SHARE) return null;
  return pickOf(ROOFLINE_GLOWS, noise3(runX, runY, SIDE_SALT[side], 313), ROOFLINE_GLOWS[0]);
}

export function rooflineBeat(tx: number, ty: number, side: Side): number {
  const [runX, runY] = [Math.floor(tx / NEON_RUN), Math.floor(ty / NEON_RUN)];
  const luck = noise3(runX, runY, SIDE_SALT[side], 317);
  return (luck < FAULTY_SHARE ? BEAT.faulty : luck < TIRED_SHARE ? BEAT.tired : BEAT.hum) + seedAt(runX * 5, runY * 3);
}

export const inRibbon = (along: number): boolean => ((along % RIBBON.pitch) + RIBBON.pitch) % RIBBON.pitch < RIBBON.open;

export const isWindowed = (material: WallMaterialId, tx: number, ty: number): boolean => material !== 'wall' && (tx + ty) % 2 === 0;

export function litWindowGlow(material: WallMaterialId, tx: number, ty: number, side: Side, storey = 0): number | null {
  const salt = SIDE_SALT[side] + storey * STOREY_SALT;
  if (!isWindowed(material, tx, ty) || noise3(tx, ty, salt, 211) <= DARK_WINDOWS) return null;
  return pickOf(WINDOW_GLOWS, noise3(tx, ty, salt, 307), WALL_FACE.litWindow);
}
