import { CITY_ID, rectContains, type ResolvedLevel, type TilePoint, type WalkabilityGrid } from '@containment/shared';

// Prefer a detour around quarantines when travelling between safe streets.
// Still route into a requested combat zone and let people walk back out.
export function walkingGrids(level: ResolvedLevel, grid: WalkabilityGrid, from: TilePoint, to: TilePoint): WalkabilityGrid[] {
  if (level.id !== CITY_ID) return [grid];
  const avoid = level.areas.filter(area => area.safe === false && !rectContains(area.rect, from) && !rectContains(area.rect, to));
  if (!avoid.length) return [grid];
  return [{ isWalkable: p => grid.isWalkable(p) && !avoid.some(area => rectContains(area.rect, p)) }, grid];
}
