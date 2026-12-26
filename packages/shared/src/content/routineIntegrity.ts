import { createObjectWalkabilityGrid, isSafeIn } from '../world/district.ts';
import { objectFootprintTiles } from '../world/footprint.ts';
import { CARDINAL_OFFSETS, FACING_STEP, rectContains, samePoint, tileKey, type TilePoint } from '../world/geometry.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import type { WalkabilityGrid } from '../world/pathfinding.ts';
import { isSeated, SHORTEST_STAY_TICKS, type NpcActivity, type NpcStop } from '../world/routine.ts';
import type { GameContent } from './gameContent.ts';
import { TERMINAL_AREA_ID } from './terminalIntegrity.ts';

const USES_WHAT_IS_AHEAD: ReadonlySet<NpcActivity> = new Set(['browse', 'tend', 'warm']);
const TALKING_DISTANCE = 2;

const ahead = (stop: NpcStop, distance: number): TilePoint => {
  const step = FACING_STEP[stop.facing ?? 'south'];
  return { x: stop.x + step.x * distance, y: stop.y + step.y * distance };
};

const beside = ({ x, y }: TilePoint): TilePoint[] => CARDINAL_OFFSETS.map((step) => ({ x: x + step.x, y: y + step.y }));

function regionsOf(level: ResolvedLevel, grid: WalkabilityGrid): (point: TilePoint) => number {
  const { width, height } = level.layout;
  const regions = new Int32Array(width * height);
  const inside = ({ x, y }: TilePoint): boolean => x >= 0 && y >= 0 && x < width && y < height;
  let count = 0;
  for (let index = 0; index < regions.length; index++) {
    const start = { x: index % width, y: Math.floor(index / width) };
    if (regions[index] !== 0 || !grid.isWalkable(start)) continue;
    regions[index] = ++count;
    for (const open = [start]; open.length > 0; ) {
      for (const next of beside(open.pop()!)) {
        if (!inside(next) || regions[next.y * width + next.x] !== 0 || !grid.isWalkable(next)) continue;
        regions[next.y * width + next.x] = count;
        open.push(next);
      }
    }
  }
  return (point) => (inside(point) ? regions[point.y * width + point.x]! : 0);
}

function levelIssues(content: GameContent, level: ResolvedLevel): string[] {
  const people = level.npcs.flatMap(({ instanceId, position, routine }) => (routine ? [{ instanceId, position, routine }] : []));
  if (people.length === 0) return [];
  const issues: string[] = [];
  const definitionOf = (objectId: string) => content.worldObjects.get(objectId);
  const grid = createObjectWalkabilityGrid(level.layout, level.objects, definitionOf);
  const regionAt = regionsOf(level, grid);
  const objects = new Map(level.objects.flatMap((placement) => objectFootprintTiles(definitionOf(placement.objectId), placement).map((tile) => [tileKey(tile), definitionOf(placement.objectId)] as const)));
  const terminals = level.areas.filter(({ id }) => id === TERMINAL_AREA_ID);
  const standing = new Set([...level.npcs.map(({ position }) => tileKey(position)), ...people.flatMap(({ routine }) => routine.map(tileKey))]);
  const owners = new Map<string, string>();
  for (const { instanceId, routine } of people) if (routine.length === 1) owners.set(tileKey(routine[0]!), instanceId);

  for (const { instanceId, position, routine } of people) {
    if (!samePoint(position, routine[0]!)) issues.push(`level ${level.id}: "${instanceId}" stands at ${tileKey(position)} but starts their round at ${tileKey(routine[0]!)}`);
    const regions = new Set<number>();
    for (const stop of routine) {
      const { doing } = stop;
      const report = (problem: string) => issues.push(`level ${level.id}: "${instanceId}" at ${tileKey(stop)} ${problem}`);
      if (!isSafeIn(level.areas, stop)) report('stops outside a safe area');
      if (stop.waitTicks > 0 && stop.waitTicks < SHORTEST_STAY_TICKS) report(`pauses for ${stop.waitTicks} ticks, but a stop is walked past or lasts at least ${SHORTEST_STAY_TICKS}`);
      if (stop.waitTicks > 0 && terminals.some(({ rect }) => rectContains(rect, stop))) report('waits in a tram terminal, which holds no one but travellers');

      const owner = owners.get(tileKey(stop));
      if (owner !== undefined && owner !== instanceId) report(`stops on the spot that belongs to "${owner}"`);
      if (isSeated(doing)) {
        owners.set(tileKey(stop), instanceId);
        const seat = objects.get(tileKey(stop))?.furnishing;
        if (seat?.mount !== 'seat') report('sits where there is no seat');
        else if ((doing === 'perch') !== (seat.backless === true)) report(`should ${seat.backless ? 'perch' : 'sit'} on this seat`);
        const feet = beside(stop).filter((tile) => grid.isWalkable(tile));
        if (feet.length === 0) report('has no free tile to get up from');
        else if (!feet.some((tile) => regions.size === 0 || regions.has(regionAt(tile)))) report('cannot be reached from the stop before it');
        regions.add(regionAt(feet[0] ?? stop));
        continue;
      }

      if (!grid.isWalkable(stop)) {
        report('is on a tile nobody can walk on');
        continue;
      }
      if (regions.size > 0 && !regions.has(regionAt(stop))) report('cannot be reached from the stop before it');
      regions.add(regionAt(stop));
      if (doing && doing !== 'sweep' && !stop.facing) report(`needs a facing to ${doing}`);
      if (doing && USES_WHAT_IS_AHEAD.has(doing) && !objects.has(tileKey(ahead(stop, 1)))) report(`has nothing in front of them to ${doing}`);
      if (doing === 'lean' && grid.isWalkable(ahead(stop, -1))) report('has nothing behind them to lean on');
      if (doing === 'chat' && !Array.from({ length: TALKING_DISTANCE }, (_, index) => tileKey(ahead(stop, index + 1))).some((tile) => standing.has(tile))) report('has nobody in front of them to chat to');
    }
  }
  return issues;
}

export const findRoutineIssues = (content: GameContent): string[] => [...content.levels.values()].flatMap((level) => levelIssues(content, level));
