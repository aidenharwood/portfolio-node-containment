import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raise, type BuildingPlan, type FloorPlan, type RoomPlan } from '../../../scripts/meridian/building.ts';
import { drawing } from '../../../scripts/meridian/drawing.ts';
import { buildDistrict, findWorldDesignIssues, GAME_CONTENT, LAYOUT_SOURCES, parseTileLayout, type DistrictDefinition, type DistrictLayout } from '../src/index.ts';

const ROOM: RoomPlan = { id: 'room', floor: 'boards', theme: 'home', name: 'House · Room' };

const floor = (plan: readonly string[], rest: Partial<FloorPlan> = {}): FloorPlan => ({ plan, rooms: { 1: ROOM }, ...rest });

function built(floors: readonly FloorPlan[], index = 0, more: Partial<BuildingPlan> = {}): DistrictLayout {
  const plan = drawing('test', 24, 16, { aloft: index > 0 });
  raise(plan, { id: 'house', at: [3, 2], walls: 'cladding', sign: 'house-key', floors, ...more }, index);
  return plan.finish({ name: 'Test', subtitle: 'Test', ambience: { darkness: 0.5, tint: '#ffffff', fog: '#000000' }, anchors: {} });
}

const facings = ({ objects }: DistrictLayout, object: string) => 
  objects.flatMap(({ object: id, at, facing }) => (id === object && 'x' in at ? [[at.x - 3, at.y - 2, facing] as const] : []));

test('furniture against a wall turns its back to it, a row keeps one line and racks stand back to back', () => {
  const layout = built([floor([
    '##########',
    '#sss....b#',
    '#s.......#',
    '#s.ffff..#',
    '#..ffff..#',
    '#1......v#',
    '##########',
  ])]);
  assert.deepEqual(facings(layout, 'shelving'), [[1, 1, 'south'], [2, 1, 'south'], [3, 1, 'south'], [1, 2, 'east'], [1, 3, 'east']]);
  assert.deepEqual(facings(layout, 'filing-cabinet').map(([, y, facing]) => [y, facing]), [...Array(4).fill([3, 'north']), ...Array(4).fill([4, 'south'])]);
  assert.deepEqual(facings(layout, 'vending-machine'), [[8, 5, 'west']]);
});

test('a chair faces the desk or table beside it', () => {
  const layout = built([floor(['#######', '#dc.ct#', '#1....#', '#c....#', '#t....#', '#######'])]);
  assert.deepEqual(facings(layout, 'chair'), [[2, 1, 'west'], [4, 1, 'east'], [1, 3, 'south']]);
});

test('stairs, ladders and lifts know from the other floors which way they go', () => {
  const plan = ['########', '#SSSH..#', '#SSS.LL#', '#1...LL#', '########'];
  const floors = [floor(plan), floor(plan), floor(plan.map((row) => row.replaceAll('L', '.')))];
  const climbs = floors.map((_, index) => built(floors, index).objects.map(({ object }) => object));
  assert.deepEqual(climbs, [['stairs-up', 'lift-1-of-2', 'ladder-up'], ['stairs', 'lift-2-of-2', 'ladder'], ['stairs-down', 'ladder-down']]);
});

test('a room takes its size from the walls round it, and a whole-floor room from the building', () => {
  const plan = ['########', '#...#..#', '#.1.D2.#', '#...#..#', '########'];
  const rooms = { 1: { ...ROOM, whole: true }, 2: { ...ROOM, id: 'closet', name: 'House · Closet', hostile: true } };
  const { areas, steps, dressing } = built([floor(plan, { rooms })]);
  const rectOf = (id: string) => steps.flatMap((step) => (step.kind === 'room' && step.id === id ? [step.rect] : []))[0];
  assert.deepEqual(rectOf('house-room'), { x: 4, y: 3, width: 6, height: 3 });
  assert.deepEqual(rectOf('house-closet'), { x: 8, y: 3, width: 2, height: 3 });
  assert.deepEqual(areas.map((area) => ['room' in area && area.room, area.safe]), [['house-room', true], ['house-closet', false]]);
  assert.deepEqual(Object.keys(dressing), ['house-room', 'house-closet']);
});

test('a gap between two balconies stays open air', () => {
  const plan = ['#######', '#1....#', '#D###D#', '|.| |.|', '|2| |3|', '||| |||'];
  const rooms = { 1: { ...ROOM, whole: true }, 2: { ...ROOM, id: 'west' }, 3: { ...ROOM, id: 'east' } };
  const house = floor(plan, { rooms });
  const source = built([house, house], 1);
  const layout = parseTileLayout(buildDistrict({ ...source, recovery: undefined }, { ...LAYOUT_SOURCES, [source.id]: source }).map);
  assert.equal(layout.tileAt({ x: 6, y: 5 }), 'void');
  assert.equal(layout.tileAt({ x: 4, y: 5 }), 'boards');
});

test('a plan that does not add up is refused with the place to look', () => {
  const refused = (plan: readonly string[], rest?: Partial<FloorPlan>) => () => built([floor(plan, rest)]);
  assert.throws(refused(['####', '#1#', '####']), /house, floor 1: row 1 is 3 tiles wide, not 4/);
  assert.throws(refused(['#####', '#..1#', '#####', '#...#', '#####']), /the floor at 1,3 belongs to no room/);
  assert.throws(refused(['#####', '#..2#', '#####']), /room 1 is not on the plan/);
  assert.throws(refused(['#####', '#1.?#', '#####']), /nothing is called "\?"/);
});

test('a storey may hold more creatures than the street, up to a limit', () => {
  const holding = (id: string, count: number): string => {
    const district = GAME_CONTENT.districts.get(id) as DistrictDefinition;
    const creatures = Array.from({ length: count }, () => district.creatures![0]!);
    const districts = new Map(GAME_CONTENT.districts).set(id, { ...district, creatures });
    return findWorldDesignIssues({ ...GAME_CONTENT, districts }).filter((issue) => issue.includes('creatures on')).join();
  };
  const hostileTiles = (id: string): number => Number(/on (\d+) hostile tiles/.exec(holding(id, 10_000))![1]);
  for (const [id, most] of [['floodline-4', 50], ['floodline', 14]] as const) {
    const limit = Math.floor((hostileTiles(id) * most) / 1000);
    assert.equal(holding(id, limit), '');
    assert.match(holding(id, limit + 1), new RegExp(`keep it between 3 and ${most}`));
  }
});
