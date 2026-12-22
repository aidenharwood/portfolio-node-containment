import type { RegionId, TileKindId, TileLayout, TilePoint, WorldObjectModel } from '@containment/shared';
import type { RegionAt } from './landPalette.ts';
import type { Frontage } from './wayfinding.ts';

export interface Fitting {
  readonly model: WorldObjectModel;
  readonly variant: number;
  readonly tile: TilePoint;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: 0 | 1 | 2 | 3;
}

export interface OwnedLayout extends TileLayout {
  readonly ownerAt?: (point: TilePoint) => string | undefined;
  readonly interiorAt?: (point: TilePoint) => boolean;
  readonly wayfinding?: ReadonlyMap<number, Frontage>;
  readonly regionAt?: (point: TilePoint) => RegionId | undefined;
  readonly paletteRegionAt?: RegionAt;
  readonly stillwater?: boolean;
  readonly clinic?: boolean;
  readonly floodline?: boolean;
  readonly aloft?: boolean;
  readonly storey?: number;
  readonly beneath?: OwnedLayout;
  readonly above?: readonly OwnedLayout[];
  readonly opensAt?: (point: TilePoint) => boolean;
  readonly fittings?: readonly Fitting[];
}

export const besideKind = (layout: OwnedLayout, tx: number, ty: number, x: number, y: number): TileKindId => {
  const kind = layout.tileAt({ x, y });
  const { ownerAt } = layout;
  if (!ownerAt || kind === 'void' || ownerAt({ x, y }) !== undefined || ownerAt({ x: tx, y: ty }) === undefined) return kind;
  return 'void';
};
