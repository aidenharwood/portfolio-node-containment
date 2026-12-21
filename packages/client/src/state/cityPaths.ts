import { FLOODLINE, rectContains, type ResolvedLevel, type TilePoint, type WalkabilityGrid } from '@containment/shared';

// Prefer a detour around dangerous areas when travelling between safe paths.
// Still route into a requested combat zone and let people walk back out.
export function walkingGrids(level: ResolvedLevel, grid: WalkabilityGrid, from: TilePoint, to: TilePoint): WalkabilityGrid[] {
  if (level.id !== FLOODLINE) return [grid];
  const avoid = level.areas.filter(area => area.safe === false && !rectContains(area.rect, from) && !rectContains(area.rect, to));
  if (!avoid.length) return [grid];
  return [{ isWalkable: p => grid.isWalkable(p) && !avoid.some(area => rectContains(area.rect, p)) }, grid];
}
