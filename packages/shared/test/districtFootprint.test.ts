import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { resolveLevel, type DistrictDefinition } from '../src/index.ts';
import { areaGoal, footprintsOf } from '../src/world/districtFootprint.ts';
import type { TilePoint, TileRect } from '../src/world/geometry.ts';
import type { ResolvedArea } from '../src/world/levelLayout.ts';
import { TILE_KINDS } from '../src/world/tiles.ts';

const district = (id: string, map: readonly string[]): DistrictDefinition => ({
  id,
  name: id,
  subtitle: '',
  map,
  ambience: { darkness: 0.4, tint: '#000000', fog: '#000000' },
  areas: [{ id: 'ground', name: id, safe: true, rect: { x: 0, y: 0, width: map[0]!.length, height: map.length } }],
  npcs: [],
  objects: [],
  lights: [],
});

const WEST = district('west', ['PPPP    ', 'PPPP    ', 'PPP     ', 'PPP     ']);
const EAST = district('east', ['    PPPP', '    PPPP', '   PPPPP', '   PPPPP']);
const WHOLE = district('whole', ['CCCCCC', 'CPPPPC', 'CPPPPC', 'CCCCCC']);

const level = resolveLevel(
  {
    id: 'shared-ground',
    name: 'Shared Ground',
    depth: 0,
    spawn: { districtId: 'west', position: { x: 1, y: 1 } },
    districts: [{ districtId: 'west', origin: { x: 0, y: 0 } }, { districtId: 'east', origin: { x: 0, y: 0 } }, { districtId: 'whole', origin: { x: 0, y: 6 } }],
    connectors: [],
  },
  new Map([WEST, EAST, WHOLE].map((entry) => [entry.id, entry])),
);

const overlaps = (a: TileRect, b: TileRect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const groundOf = (districtId: string): ResolvedArea => {
  const area = level.areas.find((candidate) => candidate.districtId === districtId);
  assert.ok(area);
  return area;
};

const ownedWalkable = (districtId: string, point: TilePoint): boolean => level.layout.districtAt(point) === districtId && TILE_KINDS[level.layout.tileAt(point)].walkable;

describe('district footprints', () => {
  test('two districts drawn over the same rectangle each keep the tiles they own', () => {
    const footprints = footprintsOf(level);
    const rectOf = (id: string) => level.districts.find((placement) => placement.districtId === id)?.rect;
    assert.deepEqual(rectOf('west'), rectOf('east'));
    const west = footprints.get('west');
    const east = footprints.get('east');
    assert.ok(west && east);
    assert.deepEqual([west.tiles, east.tiles], [14, 18]);
    assert.ok(ownedWalkable('west', west.label));
    assert.ok(ownedWalkable('east', east.label));
    assert.ok(!overlaps(west.bounds, footprints.get('whole')!.bounds));
  });

  test('a district that owns its whole rectangle has it as bounds and a walkable tile near its centre as label', () => {
    const footprint = footprintsOf(level).get('whole');
    assert.deepEqual(footprint, { districtId: 'whole', bounds: { x: 0, y: 6, width: 6, height: 4 }, label: { x: 3, y: 8 }, tiles: 24 });
  });

  test('footprints are worked out once per layout', () => {
    assert.equal(footprintsOf(level), footprintsOf(level));
    assert.equal(footprintsOf({ layout: level.layout, districts: level.districts }), footprintsOf(level));
  });
});

describe('area goals', () => {
  test('an area over shared ground aims at a walkable tile its own district owns', () => {
    const east = groundOf('east');
    const west = groundOf('west');
    assert.deepEqual(east.rect, west.rect);
    const [eastGoal, westGoal] = [areaGoal(level, east), areaGoal(level, west)];
    assert.ok(ownedWalkable('east', eastGoal));
    assert.ok(ownedWalkable('west', westGoal));
    assert.notDeepEqual(eastGoal, westGoal);
  });

  test('an area with no walkable tile it owns aims at its centre', () => {
    const area = { ...groundOf('west'), districtId: 'nowhere' };
    assert.deepEqual(areaGoal(level, area), { x: 4, y: 2 });
  });
});
