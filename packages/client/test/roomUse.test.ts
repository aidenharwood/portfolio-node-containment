import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, isBuildingWall, type ResolvedLevel } from '@containment/shared';
import './support/cache.ts';
import { ALONE, STREET_MATERIALS } from '../src/lowpoly/wallSet.ts';
import { windowAt } from '../src/render/world/buildingWalls.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { roofPlanOf, type RoofBuilding } from '../src/render/world/roofs.ts';
import { useOf, useThrough } from '../src/render/world/roomUse.ts';
import { streetFace } from '../src/render/world/wallChoice.ts';
import { exposureAt, OUTWARD, SIDES, type Side } from '../src/render/world/wallFaces.ts';

const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
const street = ownedLayoutOf(city, city.layout);

const placesIn = ({ bounds }: RoofBuilding): string[] =>
  city.areas.filter(({ rect }) => rect.x >= bounds.x && rect.y >= bounds.y && rect.x + rect.width <= bounds.x + bounds.width && rect.y + rect.height <= bounds.y + bounds.height).map(({ name }) => name);

function shopfronts(layout: OwnedLayout): { readonly side: Side; readonly building: RoofBuilding }[] {
  const found: { side: Side; building: RoofBuilding }[] = [];
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      if (!isBuildingWall(layout.tileAt({ x, y }))) continue;
      for (const side of SIDES) {
        if (!windowAt(layout, x, y, side) || useThrough(layout, x, y, side) !== 'trade') continue;
        assert.equal(useThrough(layout, x, y, SIDES[(SIDES.indexOf(side) + 2) % 4]!), 'trade', `${x},${y} is a shopfront from one side only`);
        const [dx, dy] = OUTWARD[side];
        const building = roofPlanOf(layout).buildingAt({ x, y });
        if (building && exposureAt(layout, x + dx, y + dy) === 'air') found.push({ side, building });
      }
    }
  }
  return found;
}

test('a room trades by its first theme, or by a shopkeeper standing among the wares it also holds', () => {
  assert.equal(useOf({ theme: 'shop', keeper: false }), 'trade');
  assert.equal(useOf({ theme: 'canteen', keeper: false }), 'trade');
  assert.equal(useOf({ theme: 'works', also: ['shop'], keeper: true }), 'trade');
  assert.equal(useOf({ theme: 'freight', also: ['shop'], keeper: false }), 'work');
  assert.equal(useOf({ theme: 'medical', keeper: true }), 'work');
  assert.equal(useOf({ theme: 'home', also: ['civic'], keeper: false }), 'home');
});

test('only a room that trades has a shopfront, and only beside its street door', () => {
  const fronts = shopfronts(street);
  const traders = new Set(fronts.flatMap(({ building }) => placesIn(building)));
  for (const name of ['Perl’s Outfitting', 'The Bright Room', 'Slip House', 'Market House', 'Bolt House']) assert.ok(traders.has(name), `${name} is not among ${[...traders].join(', ')}`);
  for (const name of ['Block 12', 'Court 36', 'Washers’ Row', 'The Long Cut', 'Cold Store', 'MCorp Registry', 'Pillow House', 'Dispatch']) assert.ok(!traders.has(name), `${name} has a shopfront`);
  for (const { side, building } of fronts) {
    const doors = building.walls.filter(({ kind }) => kind === 'door');
    assert.ok(doors.some(({ x, y }) => exposureAt(street, x + OUTWARD[side][0], y + OUTWARD[side][1]) === 'air'), `${placesIn(building).join()} has a shopfront on its ${side}, where it has no door`);
  }
  for (const above of street.above ?? []) assert.deepEqual(shopfronts(above), []);
});

test('no wall material brings goods or an open sign with it', () => {
  const shares = Array.from({ length: 40 }, (_, step) => step / 40);
  for (const material of STREET_MATERIALS) {
    for (const use of ['home', 'work'] as const) {
      for (const pick of shares) {
        const pieces = streetFace(material, { pick, detail: pick, window: ALONE, hollow: false, glow: 0xffffff, neon: null, use }).map(({ piece }) => piece);
        assert.ok(pieces.every((piece) => !piece.startsWith('shop window') && !piece.endsWith('shopfront')), pieces.join(', '));
      }
    }
    const fronts = shares.map((pick) => streetFace(material, { pick, detail: pick, window: ALONE, hollow: false, glow: 0xffffff, neon: null, use: 'trade' })[1]!.piece);
    assert.ok(fronts.every((piece) => piece.startsWith('shop window')));
    assert.ok(fronts.filter((piece) => piece.includes('open')).length <= shares.length * 0.1, 'too many open signs');
  }
});
