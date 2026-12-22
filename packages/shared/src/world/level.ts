import type { ConnectorId, DistrictId, LevelId } from '../ids.ts';
import type { DistrictDefinition, ZoneAmbience, ZoneLight } from './district.ts';
import type { TilePoint } from './geometry.ts';
import type { LandMap } from './landPlan.ts';
import type { MegastructurePlacement } from './megastructure.ts';

export interface LevelContext {
  districtOf(id: DistrictId): DistrictDefinition;
  hollowOf(id: DistrictId): TilePoint;
  landOf(id: string): LandMap;
}

export type LevelRecipe = (context: LevelContext) => LevelDefinition;

export function anchorOf(context: LevelContext, districtId: DistrictId, name: string): TilePoint {
  const point = context.districtOf(districtId).anchors?.[name];
  if (!point) throw new Error(`District "${districtId}" has no anchor "${name}".`);
  return point;
}

export interface DistrictPlacement {
  readonly districtId: DistrictId;
  readonly origin: TilePoint;
}

export interface ConnectorDefinition {
  readonly id: ConnectorId;
  readonly name: string;
  readonly origin: TilePoint;
  readonly map: readonly string[];
  readonly ambience: ZoneAmbience;
  readonly lights: readonly ZoneLight[];
}

export interface StoreyPlacement {
  readonly above: LevelId;
  readonly index: number;
}

export interface LevelDefinition {
  readonly id: LevelId;
  readonly name: string;
  readonly kind: 'floor' | 'pocket';
  readonly depth: number;
  readonly storey?: StoreyPlacement;
  readonly districts: readonly DistrictPlacement[];
  readonly connectors: readonly ConnectorDefinition[];
  readonly spawn: { readonly districtId: DistrictId; readonly position: TilePoint };
  readonly capacity?: number;
  readonly land?: LandMap;
  readonly megastructures?: readonly MegastructurePlacement[];
}

export const visitedLevelFlag = (levelId: LevelId): string => `visited:${levelId}`;

export interface WorldLocation {
  readonly levelId: LevelId;
  readonly position: TilePoint;
}
