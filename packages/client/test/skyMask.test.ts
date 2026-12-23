import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, STOREY_STEPS, type ResolvedLevel, type TilePoint } from '@containment/shared';
import { storeyContent } from '@containment/shared/fixtures/storeys';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { roofPlanOf } from '../src/render/world/roofs.ts';
import { SkyMask } from '../src/render/world/skyMask.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';

const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;

test('the sky mask opens the streets and keeps station halls and their doorways covered', () => {
  const mask = new SkyMask();
  const [street, hall, doorway, wall, near] = [[24, 20], [24, 13], [25, 15], [15, 9], [26, 22]].map(([x, y]) => city.layout.toLevelPoint('floodline', { x: x!, y: y! })) as [TilePoint, TilePoint, TilePoint, TilePoint, TilePoint];
  assert.ok(mask.follow(city, street.x, street.y));
  assert.ok(mask.isOpen(street.x, street.y));
  assert.equal(mask.surfaceAt(street.x, street.y), city.layout.heightAt(street) * STEP_HEIGHT);
  assert.equal(city.layout.tileAt(doorway), 'door');
  for (const [{ x, y }, what] of [[hall, 'the hall'], [doorway, 'the doorway'], [wall, 'the wall']] as const) assert.equal(mask.isOpen(x, y), false, what);
  assert.equal(mask.follow(city, near.x, near.y), false);
});

test('open concrete outside any building counts as open ground', () => {
  const plan = roofPlanOf(ownedLayoutOf(city, city.layout));
  const { width, height } = city.layout;
  const point = Array.from({ length: width * height }, (_, at) => ({ x: at % width, y: Math.floor(at / width) })).find((tile) => city.layout.tileAt(tile) === 'concrete' && !plan.buildingAt(tile));
  assert.ok(point);
  const mask = new SkyMask();
  mask.follow(city, point.x, point.y);
  assert.ok(mask.isOpen(point.x, point.y));
});

test('rain falls past the edge of a storey to whatever really lies below, and stays off everything a storey covers', () => {
  const content = storeyContent();
  const planes = ['tower', 'tower-2', 'tower-3'].map((id) => content.levels.get(id) as ResolvedLevel);
  for (const plane of planes) ownedLayoutOf(plane, plane.layout, content);
  const [street, , roof] = planes as [ResolvedLevel, ResolvedLevel, ResolvedLevel];
  const storey = STOREY_STEPS * STEP_HEIGHT;
  const at = (x: number, y: number): [number, number] => [4 + x, 3 + y];
  const masks = [street, roof].map((level) => {
    const mask = new SkyMask();
    mask.follow(level, ...at(3, 3));
    return mask;
  }) as [SkyMask, SkyMask];
  for (const [index, mask] of masks.entries()) assert.ok(mask.isOpen(...at(0, 7)) && mask.surfaceAt(...at(0, 7)) === 0, `the open street, seen from ${index === 0 ? 'the street' : 'the roof'}`);
  assert.equal(masks[0].isOpen(...at(10, 3)), false, 'the balcony keeps the pavement below it dry');
  assert.ok(masks[1].isOpen(...at(10, 3)) && masks[1].surfaceAt(...at(10, 3)) === storey, 'the balcony itself gets wet');
  assert.ok(masks[1].isOpen(...at(3, 3)) && masks[1].surfaceAt(...at(3, 3)) === storey * 2, 'so does the roof');
});

test('raindrops know whether they land on dry ground, in a puddle or on open water', () => {
  const { width, height } = city.layout;
  const tiles = Array.from({ length: width * height }, (_, at) => ({ x: at % width, y: Math.floor(at / width) }));
  const first = (kind: string): TilePoint => tiles.find((tile) => city.layout.tileAt(tile) === kind && tile.x > 8) as TilePoint;
  const landings = (kind: string, wetness = 1): Set<string> => {
    const centre = first(kind);
    const mask = new SkyMask();
    mask.follow(city, centre.x, centre.y);
    const near = tiles.filter((tile) => city.layout.tileAt(tile) === kind && Math.abs(tile.x - centre.x) < 40 && Math.abs(tile.y - centre.y) < 40 && mask.isOpen(tile.x, tile.y));
    return new Set(near.map(({ x, y }) => mask.landingAt(x, y, wetness).on));
  };
  assert.deepEqual(landings('water'), new Set(['water']));
  assert.deepEqual(landings('grate'), new Set(['ground']));
  assert.deepEqual(landings('asphalt'), new Set(['ground', 'puddle']));
  assert.deepEqual(landings('asphalt', 0), new Set(['ground']));
});
