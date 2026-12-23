import type { BuildingSign, TileLayout, TilePoint, TileRect, WorldObjectModel } from '@containment/shared';
import type { RoomUse } from '../../lowpoly/wallSet.ts';

export interface Fitting {
  readonly model: WorldObjectModel;
  readonly variant: number;
  readonly tile: TilePoint;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: 0 | 1 | 2 | 3;
}

export interface Place {
  readonly name: string;
  readonly rect: TileRect;
  readonly sign?: BuildingSign;
}

export interface OwnedLayout extends TileLayout {
  readonly places?: readonly Place[];
  readonly interiorAt?: (point: TilePoint) => boolean;
  readonly useAt?: (point: TilePoint) => RoomUse | null;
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

export function streetUnder(layout: OwnedLayout): OwnedLayout {
  let street = layout;
  while (street.beneath) street = street.beneath;
  return street;
}
