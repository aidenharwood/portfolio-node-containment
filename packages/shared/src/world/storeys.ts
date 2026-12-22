import type { DistrictId, LevelId } from '../ids.ts';
import type { WorldObjectDefinition } from './entities.ts';
import { objectFootprintSize } from './footprint.ts';
import type { Facing, TilePoint } from './geometry.ts';
import type { LevelDefinition } from './level.ts';
import type { ResolvedLevel } from './levelLayout.ts';
import type { WalkabilityGrid } from './pathfinding.ts';

export const STOREY_STEPS = 6;

export type Levels = ReadonlyMap<LevelId, ResolvedLevel>;

type Placed = { readonly position: TilePoint; readonly facing?: Facing };

export const storeyIndexOf = (level: Pick<ResolvedLevel, 'definition'>): number => level.definition.storey?.index ?? 0;

export const streetLevelOf = (level: Pick<ResolvedLevel, 'definition'>): LevelId => level.definition.storey?.above ?? level.definition.id;

export const sharesStack = (a: Pick<ResolvedLevel, 'definition'>, b: Pick<ResolvedLevel, 'definition'>): boolean => streetLevelOf(a) === streetLevelOf(b);

export function stackOf(levels: Levels, levelId: LevelId): readonly ResolvedLevel[] {
  const level = levels.get(levelId);
  if (!level) return [];
  const street = streetLevelOf(level);
  return [...levels.values()].filter((other) => streetLevelOf(other) === street).sort((a, b) => storeyIndexOf(a) - storeyIndexOf(b));
}

export function storeyFrom(levels: Levels, level: ResolvedLevel, storeys: number): ResolvedLevel | undefined {
  const wanted = storeyIndexOf(level) + storeys;
  return stackOf(levels, level.id).find((other) => storeyIndexOf(other) === wanted);
}

export function frontTileOf(definition: WorldObjectDefinition | undefined, { position, facing = 'south' }: Placed): TilePoint {
  const { width, height } = objectFootprintSize(definition, facing);
  const across = Math.floor((width - 1) / 2);
  const along = Math.floor((height - 1) / 2);
  switch (facing) {
    case 'south':
      return { x: position.x + across, y: position.y + height };
    case 'north':
      return { x: position.x + across, y: position.y - 1 };
    case 'east':
      return { x: position.x + width, y: position.y + along };
    case 'west':
      return { x: position.x - 1, y: position.y + along };
  }
}

export const climbLanding = (grid: WalkabilityGrid, from: TilePoint, front: TilePoint): TilePoint => (grid.isWalkable(from) ? from : front);

export interface StoreyPlan {
  readonly index: number;
  readonly districts: Readonly<Record<DistrictId, DistrictId>>;
  readonly spawn: LevelDefinition['spawn'];
}

export const storeyLevelId = (street: LevelId, index: number): LevelId => `${street}-${index + 1}`;

export const storeyName = (index: number): string => `Level ${index + 1}`;

export function storeyOver(street: LevelDefinition, plan: StoreyPlan): LevelDefinition {
  return {
    id: storeyLevelId(street.id, plan.index),
    name: `${street.name} · ${storeyName(plan.index)}`,
    kind: street.kind,
    depth: street.depth,
    storey: { above: street.id, index: plan.index },
    ...(street.capacity === undefined ? {} : { capacity: street.capacity }),
    districts: street.districts.flatMap(({ districtId, origin }) => {
      const over = plan.districts[districtId];
      return over === undefined ? [] : [{ districtId: over, origin }];
    }),
    connectors: [],
    spawn: plan.spawn,
  };
}
