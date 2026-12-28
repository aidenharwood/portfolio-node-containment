import type { AreaId, DistrictId, LevelId } from '../ids.ts';
import { areConditionsMet, type Condition, type ConditionContext } from '../rules/conditions.ts';
import { rectContains } from './geometry.ts';
import type { WorldLocation } from './level.ts';
import type { ResolvedLevel } from './levelLayout.ts';

export type PlaceLockId = string;

export interface LockedPlace {
  readonly districtId: DistrictId;
  readonly areaId: AreaId;
}

export interface PlaceLock {
  readonly id: PlaceLockId;
  readonly places: readonly LockedPlace[];
  readonly conditions: readonly Condition[];
  readonly refusal: string;
}

export interface LockableContent {
  readonly levels: ReadonlyMap<LevelId, ResolvedLevel>;
  readonly placeLocks?: readonly PlaceLock[];
}

export function placeLockAt(content: LockableContent, { levelId, position }: WorldLocation): PlaceLock | undefined {
  const areas = content.levels.get(levelId)?.areas.filter((area) => rectContains(area.rect, position)) ?? [];
  return content.placeLocks?.find((lock) => lock.places.some((place) => areas.some((area) => area.districtId === place.districtId && area.id === place.areaId)));
}

export const closedPlaceLocks = (content: Pick<LockableContent, 'placeLocks'>, context: ConditionContext): PlaceLock[] =>
  (content.placeLocks ?? []).filter((lock) => !areConditionsMet(lock.conditions, context));
