import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FIXTURE_CONTENT as GAME_CONTENT } from '@containment/shared/fixtures';
import { createObjectWalkabilityGrid, doorTilesOf, levelRegions, withOpenDoors, type GuidanceTarget, type LevelId, type TilePoint } from '@containment/shared';
import { GuidanceRoute, untangle } from '../src/state/guidanceRoute.ts';
import type { WorldState } from '../src/state/worldState.ts';

const level = GAME_CONTENT.levels.get('fx-floor' as LevelId);
assert.ok(level);
const definitionOf = (objectId: string) => GAME_CONTENT.worldObjects.get(objectId);
const baseGrid = withOpenDoors(createObjectWalkabilityGrid(level.layout, level.objects, definitionOf), level.layout, doorTilesOf(level.objects, definitionOf), () => false);
const regions = levelRegions(level, baseGrid);

let lookups = 0;
const grid = { isWalkable: (point: TilePoint) => (lookups++, baseGrid.isWalkable(point)) };

const placement = level.objects.find((candidate) => !definitionOf(candidate.objectId)?.blocksMovement && baseGrid.isWalkable(candidate.position)) ?? level.objects[0];
assert.ok(placement);
const target: GuidanceTarget = { kind: 'resource', objectId: placement.objectId };

const walkable: TilePoint[] = [];
for (let y = 0; y < level.layout.height; y++) for (let x = 0; x < level.layout.width; x++) if (baseGrid.isWalkable({ x, y })) walkable.push({ x, y });
const goalRegion = regions.regionAt(placement.position);
const origin = walkable
  .filter((tile) => goalRegion < 0 || regions.regionAt(tile) === goalRegion)
  .sort((a, b) => Math.hypot(b.x - placement.position.x, b.y - placement.position.y) - Math.hypot(a.x - placement.position.x, a.y - placement.position.y))[0];
assert.ok(origin);

const world = {
  selfEntity: { to: origin },
  self: { quests: {}, discoveredStations: [], openPassages: [] },
  zone: { definition: level, layout: level.layout, grid },
  openDoors: new Set<string>(),
  entities: new Map(),
  depletedObjects: new Set<string>(),
  usedObjects: new Set<string>(),
} as unknown as WorldState;

describe('guidance route', () => {
  test('reuses an intact route instead of searching again when nothing changed', () => {
    const guidance = new GuidanceRoute(world, GAME_CONTENT);
    lookups = 0;
    const first = [...guidance.current(0, target)];
    const firstLookups = lookups;
    assert.ok(first.length > 2);

    guidance.invalidate();
    lookups = 0;
    const second = guidance.current(10, target);
    assert.deepEqual(second, first);
    assert.ok(lookups <= first.length * 2, `replanning looked up ${lookups} tiles, first plan ${firstLookups}`);
  });

  test('searches again once a door opens', () => {
    const guidance = new GuidanceRoute(world, GAME_CONTENT);
    const first = [...guidance.current(0, target)];
    (world.openDoors as Set<string>).add('some-door');
    guidance.invalidate();
    lookups = 0;
    guidance.current(10, target);
    (world.openDoors as Set<string>).clear();
    assert.ok(lookups > first.length * 2, `replanning looked up only ${lookups} tiles`);
  });

  test('spreads a long search over frames and finds the route one search would', () => {
    const whole = [...new GuidanceRoute(world, GAME_CONTENT).current(0, target)];
    const guidance = new GuidanceRoute(world, GAME_CONTENT, 5);
    assert.deepEqual(guidance.current(0, target), []);
    assert.equal(guidance.unreachable, false);
    let route: readonly TilePoint[] = [];
    let frames = 1;
    while (route.length === 0 && frames < 5000) {
      lookups = 0;
      route = guidance.current(frames++, target);
      if (route.length === 0) assert.ok(lookups <= 5 * 8, `one frame looked up ${lookups} tiles`);
    }
    assert.deepEqual([...route], whole);
    assert.ok(frames > 3);
  });

  test('joins the route where the player has walked to during the search', () => {
    const steps = new GuidanceRoute(world, GAME_CONTENT).current(0, target);
    const moved = steps[1];
    assert.ok(moved);
    const walker = { ...world, selfEntity: { to: origin } } as unknown as { selfEntity: { to: TilePoint } } & WorldState;
    const guidance = new GuidanceRoute(walker, GAME_CONTENT, 5);
    guidance.current(0, target);
    walker.selfEntity.to = moved;
    let route: readonly TilePoint[] = [];
    for (let frame = 1; route.length === 0 && frame < 5000; frame++) route = guidance.current(frame / 10, target);
    assert.deepEqual(route[0], moved);
    assert.deepEqual(route.at(-1), steps.at(-1));
  });

  test('does not search again on every step while there is no route', () => {
    const shut = { isWalkable: () => (lookups++, false) };
    const walker = { ...world, selfEntity: { to: origin }, zone: { definition: level, layout: level.layout, grid: shut } } as unknown as { selfEntity: { to: TilePoint } } & WorldState;
    const guidance = new GuidanceRoute(walker, GAME_CONTENT);
    assert.deepEqual(guidance.current(0, target), []);
    assert.equal(guidance.unreachable, true);
    lookups = 0;
    for (let step = 1; step <= 8; step++) {
      walker.selfEntity.to = { x: origin.x + step, y: origin.y };
      guidance.current(step * 100, target);
    }
    assert.equal(lookups, 0);
  });
});

const scanUntangle = (route: readonly TilePoint[], reach = Infinity): TilePoint[] => {
  const result: TilePoint[] = [];
  let index = 0;
  while (index < route.length) {
    const tile = route[index] as TilePoint;
    result.push(tile);
    let next = index + 1;
    for (let ahead = Math.min(route.length - 1, index + reach); ahead > index + 1; ahead--) {
      const later = route[ahead] as TilePoint;
      if (later.x === tile.x && later.y === tile.y) {
        next = ahead + 1;
        break;
      }
      if (Math.abs(later.x - tile.x) + Math.abs(later.y - tile.y) === 1) {
        next = ahead;
        break;
      }
    }
    index = next;
  }
  return result;
};

test('untangling cuts the same loops and doubling back as scanning every later tile', () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let trial = 0; trial < 200; trial++) {
    const route: TilePoint[] = [{ x: 10, y: 10 }];
    const length = 2 + Math.floor(random() * 200);
    for (let step = 1; step < length; step++) {
      const last = route[route.length - 1] as TilePoint;
      route.push({ x: last.x + Math.floor(random() * 3) - 1, y: last.y + Math.floor(random() * 3) - 1 });
    }
    for (const reach of [Infinity, 100, 8, 48, 1, 2]) assert.deepEqual(untangle(route, reach), scanUntangle(route, reach), `trial ${trial} reach ${reach}`);
  }
});
