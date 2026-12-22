import type { DistrictId, LevelId } from '../ids.ts';
import { createObjectWalkabilityGrid, parseTileLayout, type ObjectPlacement } from '../world/district.ts';
import { doorTilesOf, withOpenDoors } from '../world/doors.ts';
import type { WorldObjectDefinition } from '../world/entities.ts';
import { objectFootprintTiles } from '../world/footprint.ts';
import { tileKey, type TilePoint } from '../world/geometry.ts';
import type { WorldLocation } from '../world/level.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import type { WalkabilityGrid } from '../world/pathfinding.ts';
import { climbLanding, frontTileOf, stackOf, storeyFrom, streetLevelOf } from '../world/storeys.ts';
import type { GameContent } from './gameContent.ts';
import { locate } from './levelIndex.ts';

const CARDINAL_STEPS: readonly TilePoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

const step = (point: TilePoint, by: TilePoint): TilePoint => ({ x: point.x + by.x, y: point.y + by.y });

export function walkGridOf(content: GameContent, level: ResolvedLevel): WalkabilityGrid {
  const definitionOf = (objectId: string) => content.worldObjects.get(objectId);
  const grid = createObjectWalkabilityGrid(level.layout, level.objects, definitionOf);
  return withOpenDoors(grid, level.layout, doorTilesOf(level.objects, definitionOf), () => true);
}

function teleportsOf(content: GameContent, level: ResolvedLevel): { readonly source: TilePoint; readonly districtId: DistrictId; readonly position: TilePoint }[] {
  return level.objects.flatMap((placement) =>
    (content.worldObjects.get(placement.objectId)?.interactions ?? []).flatMap((interaction) =>
      interaction.effects.flatMap((effect) => (effect.type === 'teleport' ? [{ source: placement.position, districtId: effect.districtId, position: effect.position }] : [])),
    ),
  );
}

export interface Climb {
  readonly placement: ObjectPlacement;
  readonly definition: WorldObjectDefinition;
  readonly storeys: number;
}

export function climbsOf(content: GameContent, level: ResolvedLevel): Climb[] {
  return level.objects.flatMap((placement) => {
    const definition = content.worldObjects.get(placement.objectId);
    return (definition?.interactions ?? []).flatMap(({ effects }) => effects).flatMap((effect) => (definition && effect.type === 'climb' ? [{ placement, definition, storeys: effect.storeys }] : []));
  });
}

function tramLinksOf(content: GameContent, level: ResolvedLevel): Map<string, TilePoint[]> {
  const platforms = [...content.tram.stations.values()].filter((station) => station.levelId === level.id && station.lineIds.length > 0).map((station) => station.platformPoint);
  return new Map(platforms.map((platform) => [tileKey(platform), platforms.filter((other) => other !== platform)]));
}

function findOverlaps(content: GameContent, level: ResolvedLevel, report: (problem: string) => void): void {
  const owners = new Map<string, string>();
  const reported = new Set<string>();
  const stamps = [
    ...level.definition.districts.map((placement) => ({ id: placement.districtId, origin: placement.origin, map: content.districts.get(placement.districtId)?.map ?? [] })),
    ...level.definition.connectors.map((connector) => ({ id: connector.id, origin: connector.origin, map: connector.map })),
  ];
  for (const stamp of stamps) {
    const layout = parseTileLayout(stamp.map);
    for (let y = 0; y < layout.height; y++) {
      for (let x = 0; x < layout.width; x++) {
        if (layout.tileAt({ x, y }) === 'void') continue;
        const key = tileKey(step(stamp.origin, { x, y }));
        const previous = owners.get(key);
        owners.set(key, stamp.id);
        if (!previous || previous === stamp.id || reported.has(`${previous}|${stamp.id}`)) continue;
        reported.add(`${previous}|${stamp.id}`);
        report(`placements "${previous}" and "${stamp.id}" overlap at ${key}`);
      }
    }
  }
}

function sameLevelJumps(content: GameContent, level: ResolvedLevel, ridesTrams: boolean): Map<string, TilePoint[]> {
  const jumps = ridesTrams ? tramLinksOf(content, level) : new Map<string, TilePoint[]>();
  for (const teleport of teleportsOf(content, level)) {
    const destination = locate(content, teleport.districtId, teleport.position);
    if (destination?.levelId !== level.id) continue;
    for (const offset of CARDINAL_STEPS) {
      const key = tileKey(step(teleport.source, offset));
      jumps.set(key, [...(jumps.get(key) ?? []), destination.position]);
    }
  }
  return jumps;
}

function reachableFromSpawn(content: GameContent, street: ResolvedLevel, ridesTrams: boolean): ReadonlyMap<LevelId, Set<string>> {
  const storeys = new Map(
    stackOf(content.levels, street.id).map((level) => [level.id, { grid: walkGridOf(content, level), jumps: sameLevelJumps(content, level, ridesTrams), climbs: new Map<string, WorldLocation[]>(), seen: new Set<string>() }]),
  );
  for (const level of stackOf(content.levels, street.id)) {
    const climbs = storeys.get(level.id)?.climbs;
    for (const { placement, definition, storeys: rise } of climbsOf(content, level)) {
      const landing = storeyFrom(content.levels, level, rise);
      const grid = landing && storeys.get(landing.id)?.grid;
      if (!climbs || !landing || !grid) continue;
      for (const tile of objectFootprintTiles(definition, placement)) {
        for (const offset of CARDINAL_STEPS) {
          const from = step(tile, offset);
          climbs.set(tileKey(from), [...(climbs.get(tileKey(from)) ?? []), { levelId: landing.id, position: climbLanding(grid, from, frontTileOf(definition, placement)) }]);
        }
      }
    }
  }
  const queue: WorldLocation[] = [{ levelId: street.id, position: street.spawn }];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const { levelId, position } = next;
    const storey = storeys.get(levelId);
    const key = tileKey(position);
    if (!storey || storey.seen.has(key) || !storey.grid.isWalkable(position)) continue;
    storey.seen.add(key);
    for (const offset of CARDINAL_STEPS) queue.push({ levelId, position: step(position, offset) });
    for (const jump of storey.jumps.get(key) ?? []) queue.push({ levelId, position: jump });
    queue.push(...(storey.climbs.get(key) ?? []));
  }
  return new Map([...storeys].map(([levelId, { seen }]) => [levelId, seen]));
}

export const tilesReachableOnFoot = (content: GameContent, level: ResolvedLevel): ReadonlySet<string> => {
  const street = content.levels.get(streetLevelOf(level)) ?? level;
  return reachableFromSpawn(content, street, false).get(level.id) ?? new Set();
};

function findUnreachable(level: ResolvedLevel, grid: WalkabilityGrid, seen: ReadonlySet<string>, report: (problem: string) => void): void {
  const unreachable: string[] = [];
  for (let y = 0; y < level.layout.height; y++) {
    for (let x = 0; x < level.layout.width; x++) {
      if (grid.isWalkable({ x, y }) && !seen.has(tileKey({ x, y }))) unreachable.push(tileKey({ x, y }));
    }
  }
  if (unreachable.length > 0) report(`${unreachable.length} walkable tiles are unreachable from the spawn (first at ${unreachable[0]})`);
}

function findDuplicateInstances(level: ResolvedLevel, report: (problem: string) => void): void {
  const seen = new Set<string>();
  const reported = new Set<string>();
  for (const instanceId of [...level.npcs, ...level.objects, ...level.creatures].map((placement) => placement.instanceId)) {
    if (seen.has(instanceId) && !reported.has(instanceId)) {
      reported.add(instanceId);
      report(`instance id "${instanceId}" is used more than once`);
    }
    seen.add(instanceId);
  }
}

function findUnwalkableTargets(content: GameContent, level: ResolvedLevel, report: (problem: string) => void): void {
  const grids = new Map<string, WalkabilityGrid>();
  const walkable = (districtId: DistrictId, position: TilePoint): boolean => {
    const location = locate(content, districtId, position);
    const target = location && content.levels.get(location.levelId);
    if (!location || !target) return false;
    const grid = grids.get(target.id) ?? walkGridOf(content, target);
    grids.set(target.id, grid);
    return grid.isWalkable(location.position);
  };

  if (!walkable(level.definition.spawn.districtId, level.definition.spawn.position)) report('the spawn is not walkable');
  for (const teleport of teleportsOf(content, level)) {
    if (!walkable(teleport.districtId, teleport.position)) {
      report(`teleport to ${teleport.districtId} ${teleport.position.x},${teleport.position.y} does not land on a walkable tile`);
    }
  }
  for (const placement of level.definition.districts) {
    const recovery = content.districts.get(placement.districtId)?.recovery;
    if (recovery && !walkable(recovery.districtId, recovery.position)) report(`recovery for ${placement.districtId} is not walkable`);
  }
}

export function findLevelIssues(content: GameContent): string[] {
  const issues: string[] = [];
  const placedIn = new Map<DistrictId, string[]>();
  const reached = new Map<LevelId, ReadonlyMap<LevelId, ReadonlySet<string>>>();

  for (const level of content.levels.values()) {
    const report = (problem: string) => issues.push(`level ${level.id}: ${problem}`);
    for (const placement of level.definition.districts) {
      if (!content.districts.has(placement.districtId)) report(`unknown district "${placement.districtId}"`);
      placedIn.set(placement.districtId, [...(placedIn.get(placement.districtId) ?? []), level.id]);
    }
    const grid = walkGridOf(content, level);
    findOverlaps(content, level, report);
    const street = streetLevelOf(level);
    if (!reached.has(street)) reached.set(street, reachableFromSpawn(content, content.levels.get(street) ?? level, true));
    findUnreachable(level, grid, reached.get(street)?.get(level.id) ?? new Set(), report);
    findDuplicateInstances(level, report);
    findUnwalkableTargets(content, level, report);
  }

  for (const districtId of content.districts.keys()) {
    const levels = placedIn.get(districtId) ?? [];
    if (levels.length === 0) issues.push(`district ${districtId}: not placed on any level`);
    if (levels.length > 1) issues.push(`district ${districtId}: placed on more than one level (${levels.join(', ')})`);
  }
  return issues;
}
