import { buildLevelIndex, type DistrictDefinition, type DistrictId, type GameContent } from '@containment/shared';

export function contentWith(base: GameContent, edited: ReadonlyMap<DistrictId, DistrictDefinition>): GameContent {
  if (edited.size === 0) return base;
  const districts = new Map([...base.districts, ...edited]);
  const index = buildLevelIndex([...base.levels.values()].map((level) => level.definition), districts, base.assemblies);
  return { ...base, districts, levels: index.levels, levelOfDistrict: index.levelOfDistrict };
}
