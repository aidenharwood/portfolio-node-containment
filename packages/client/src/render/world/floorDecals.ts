import { decalIndex, type DecalCell, type FloorDecalKind, type ResolvedLevel } from '@containment/shared';
import { HAZARD } from './wallPalette.ts';

export const DECAL_KIND_COLORS: Partial<Record<FloorDecalKind, number>> = {
  inlay: 0xc9b27a,
  mosaic: 0x3f7f9a,
  rug: 0x7a2f3a,
  runner: 0x8a3a2f,
  'lane-paint': 0xa89a52,
  'hazard-paint': HAZARD.yellow,
  moss: 0x3f6a2f,
  'salt-crust': 0xe6e2d6,
  'alien-vein': 0x9a3fd8,
  'lane-line': 0xbab49a,
  stencil: 0xd8d4c4,
};

const SURFACE_KINDS: ReadonlySet<FloorDecalKind> = new Set(['inlay', 'rug', 'runner']);

export const decalBlocksScatter = (cells: readonly DecalCell[] | undefined): boolean =>
  cells !== undefined && cells.some(({ decal }) => SURFACE_KINDS.has(decal.kind));

const LEVEL_INDEX = new WeakMap<ResolvedLevel, ReadonlyMap<string, readonly DecalCell[]>>();

export function decalsForLevel(level: ResolvedLevel): ReadonlyMap<string, readonly DecalCell[]> {
  let index = LEVEL_INDEX.get(level);
  if (!index) {
    index = decalIndex(level.decals);
    LEVEL_INDEX.set(level, index);
  }
  return index;
}
