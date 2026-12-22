import type { AssemblyId, DistrictId, LevelId } from '../ids.ts';
import type { AssemblyDefinition } from '../world/assemblies.ts';
import type { DistrictDefinition } from '../world/district.ts';
import type { TilePoint } from '../world/geometry.ts';
import type { LevelDefinition, WorldLocation } from '../world/level.ts';
import { resolveLevel, type ResolvedLevel } from '../world/levelLayout.ts';

export interface LevelIndex {
  readonly levels: ReadonlyMap<LevelId, ResolvedLevel>;
  readonly levelOfDistrict: ReadonlyMap<DistrictId, LevelId>;
}

export interface LocatableContent {
  readonly levels: ReadonlyMap<LevelId, ResolvedLevel>;
  readonly levelOfDistrict: ReadonlyMap<DistrictId, LevelId>;
}

export function buildLevelIndex(
  levels: readonly LevelDefinition[],
  districts: ReadonlyMap<DistrictId, DistrictDefinition>,
  assemblies: ReadonlyMap<AssemblyId, AssemblyDefinition> = new Map(),
): LevelIndex {
  const levelOfDistrict = new Map<DistrictId, LevelId>();
  for (const level of levels) {
    for (const placement of level.districts) {
      if (!levelOfDistrict.has(placement.districtId)) levelOfDistrict.set(placement.districtId, level.id);
    }
  }
  const streets = new Map(levels.filter((level) => !level.storey).map((level) => [level.id, resolveLevel(level, districts, assemblies)]));
  const resolved = levels.map((level): [LevelId, ResolvedLevel] => {
    const street = level.storey ? streets.get(level.storey.above) : streets.get(level.id);
    if (!street) throw new Error(`Level "${level.id}" is a storey over "${level.storey?.above}", which is not a street level.`);
    return [level.id, level.storey ? resolveLevel(level, districts, assemblies, street.layout) : street];
  });
  return { levels: new Map(resolved), levelOfDistrict };
}

export function locate(content: LocatableContent, districtId: DistrictId, local: TilePoint): WorldLocation | undefined {
  const levelId = content.levelOfDistrict.get(districtId);
  const level = levelId === undefined ? undefined : content.levels.get(levelId);
  if (!level) return undefined;
  return { levelId: level.id, position: level.layout.toLevelPoint(districtId, local) };
}
