import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WALL_TOP } from '../src/lowpoly/wallSet.ts';
import { FLOODLINE_X, GAME_CONTENT, rectContains, type ResolvedLevel, type WallMaterialId } from '@containment/shared';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { ownedLayoutOf, packStructure, planChunkStructure, unpackStructure } from '../src/render/world/chunkStructure.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { layRoof, type RoofScope } from '../src/render/world/roofMesh.ts';
import { blockAt, roofPlanOf, grownBox, segmentHitsBox, storeysOver, type RoofBuilding } from '../src/render/world/roofs.ts';
import { signOf } from '../src/render/world/signs.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';
import { Cast, planOf } from './support/rays.ts';
import './support/cache.ts';

const LETTER: Readonly<Record<WallMaterialId, string>> = { wall: '#', cladding: 'C', blockwork: 'Q', brick: 'K' };
const PLAN = ['gggggggggggggggg', 'gWWWWWWWWWWgfffg', 'gW--------Wgf:fg', 'gW--------Wgf:fg', 'gW--------Wgf:fg', 'gW--------WgfDfg', 'gWWWWDDWWWWggggg', 'gggggggggggggggg'];

const layoutOf = (wall: WallMaterialId, heightAt: OwnedLayout['heightAt'] = () => 2): OwnedLayout => planOf(PLAN.map((row) => row.replaceAll('W', LETTER[wall])), { heightAt });

const houseIn = (layout: OwnedLayout): RoofBuilding => {
  const building = roofPlanOf(layout).buildingAt({ x: 4, y: 3 });
  assert.ok(building);
  return building;
};

const roofed = (layout: OwnedLayout, building: RoofBuilding, scope: Partial<RoofScope> = {}): Cast => {
  const sheet = new BatchSheet();
  layRoof(sheet, layout, building, { region: { x: 0, y: 0, width: layout.width, height: layout.height }, ...scope });
  sheet.close();
  return new Cast(sheet);
};

const above = (cast: Cast, x: number, z: number, from: number): number[] => {
  const [top, bottom] = [[x, 40, z], [x, from, z]] as const;
  return [...cast.blocked(top, bottom), ...cast.glazed(top, bottom)].map((hit) => hit[1]).sort((a, b) => b - a);
};

test('a walled room becomes one roofed building and a fenced yard gets no roof', () => {
  const layout = layoutOf('brick');
  const plan = roofPlanOf(layout);
  const building = houseIn(layout);
  assert.deepEqual(building.bounds, { x: 1, y: 1, width: 10, height: 6 });
  assert.equal(building.material, 'brick');
  assert.equal(building.tiles.size, 60);
  assert.equal(building.eaves, 2 * STEP_HEIGHT + WALL_TOP);
  for (const tile of [{ x: 1, y: 1 }, { x: 10, y: 6 }, { x: 5, y: 6 }]) assert.equal(plan.buildingAt(tile)?.id, building.id);
  for (const tile of [{ x: 13, y: 3 }, { x: 13, y: 5 }, { x: 12, y: 1 }, { x: 0, y: 0 }]) assert.equal(plan.buildingAt(tile), null);
  assert.deepEqual(plan.buildingsIn({ x: 0, y: 0, width: 16, height: 8 }).map((each) => each.id), [building.id]);
});

test('a level without rooms has no roofs', () => {
  const { interiorAt: _, ...open } = layoutOf('wall');
  assert.equal(roofPlanOf(open).buildingAt({ x: 4, y: 3 }), null);
});

for (const material of ['wall', 'brick', 'blockwork', 'cladding'] as const) {
  test(`a ${material} roof covers every tile of its building, with only glass over a skylight`, () => {
    const layout = layoutOf(material);
    const building = houseIn(layout);
    const cast = roofed(layout, building);
    for (const at of building.tiles) {
      const [x, y] = [at % layout.width, Math.floor(at / layout.width)];
      for (const [dx, dy] of [[0.03, 0.05], [0.31, -0.27], [-0.29, 0.33]] as const) assert.ok(above(cast, x + dx, y + dy, building.eaves - 0.02).length > 0, `${x},${y}`);
    }
    assert.equal(above(cast, 13, 3, 0).length, 0, 'the yard stays open');
  });

  test(`a ${material} roof makes way for the storey standing on it`, () => {
    const layout = layoutOf(material);
    const building = houseIn(layout);
    const cast = roofed(layout, building, { covered: (x) => x < 6 });
    for (const at of building.tiles) {
      const [x, y] = [at % layout.width, Math.floor(at / layout.width)];
      if (x !== 6) assert.equal(above(cast, x + 0.03, y + 0.05, building.eaves - 0.02).length > 0, x > 6, `${x},${y}`);
    }
  });
}

test('a brick roof is pitched toward a ridge along its long side', () => {
  const layout = layoutOf('brick');
  const building = houseIn(layout);
  const cast = roofed(layout, building);
  const topAt = (z: number): number => above(cast, 3.05, z, building.eaves - 0.5)[0] ?? 0;
  assert.ok(topAt(3.45) > topAt(1.2) + 0.6);
  assert.ok(Math.abs(topAt(1.2) - topAt(5.8)) < 0.35);
});

test('a roof over walls at two heights skirts the lower walls up to the eaves', () => {
  const layout = layoutOf('blockwork', ({ x }) => (x < 6 ? 2 : 3));
  const building = houseIn(layout);
  assert.equal(building.eaves, 3 * STEP_HEIGHT + WALL_TOP);
  const cast = roofed(layout, building);
  for (let rise = 2 * STEP_HEIGHT + WALL_TOP + 0.02; rise < building.eaves; rise += 0.1) assert.ok(cast.blocked([0, rise, 3], [3, rise, 3]).length > 0, String(rise));
});

test('a building knows how many storeys stand over each of its tiles', () => {
  const storey = (reach: number): OwnedLayout => ({ width: 16, height: 8, tileAt: ({ x }) => (x < reach ? 'boards' : 'void'), heightAt: () => 0 });
  const street = { ...layoutOf('cladding'), above: [storey(9), storey(5)] };
  assert.deepEqual([3, 7, 10].map((x) => storeysOver(street, { x, y: 3 })), [2, 1, 0]);
  assert.deepEqual(blockAt(street, { x: 3, y: 3 }), { material: 'cladding', eaves: 2 * STEP_HEIGHT + WALL_TOP, storeys: 2 });
  assert.equal(blockAt(street, { x: 0, y: 0 }), null);
});

test('a box grows evenly on every side, so a faded roof lingers past its own edge', () => {
  const box = [0, 0, 0, 2, 1, 2] as const;
  const [from, to] = [{ x: -1, y: 1.2, z: 1 }, { x: 3, y: 1.2, z: 1 }];
  assert.equal(segmentHitsBox(from, to, grownBox(box, 0)), false);
  assert.equal(segmentHitsBox(from, to, grownBox(box, 0.35)), true);
});

test('a segment meets a box only between its ends', () => {
  const box = [0, 0, 0, 1, 1, 1] as const;
  assert.ok(segmentHitsBox({ x: -1, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }, box));
  assert.ok(!segmentHitsBox({ x: -2, y: 0.5, z: 0.5 }, { x: -1, y: 0.5, z: 0.5 }, box));
  assert.ok(!segmentHitsBox({ x: -1, y: 2, z: 0.5 }, { x: 2, y: 2, z: 0.5 }, box));
  assert.ok(segmentHitsBox({ x: 0.5, y: 3, z: 0.5 }, { x: 0.5, y: 0.5, z: 0.5 }, box));
});

test('a chunk of the city carries one roof piece per building that has open sky or a name sign over it, through packing', () => {
  const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
  const layout = ownedLayoutOf(city, city.layout);
  const region = { x: FLOODLINE_X, y: 0, width: 32, height: 32 };
  const plan = planChunkStructure(layout, decalsForLevel(city), region);
  for (const step of plan.steps) step();
  const structure = plan.result();
  const standing = roofPlanOf(layout).buildingsIn(region);
  const isSigned = (building: RoofBuilding): boolean => {
    const door = signOf(layout, building)?.door;
    return door !== undefined && rectContains(region, door);
  };
  const buildings = standing.filter((building) => isSigned(building) || [...building.tiles].some((at) => storeysOver(layout, { x: at % layout.width, y: Math.floor(at / layout.width) }) === 0));
  assert.ok(buildings.length >= 1 && buildings.length < standing.length, `${buildings.length} of ${standing.length}`);
  assert.ok(structure.roofs);
  assert.equal(structure.roofs.pieces.length, buildings.length);
  for (const piece of structure.roofs.pieces) {
    const building = buildings.find((each) => each.id === piece.building)!;
    assert.ok(piece.box[4] > building.eaves, piece.box.join(','));
    assert.ok(piece.box[1] > building.eaves - 1.5, piece.box.join(','));
  }
  const copy = unpackStructure(structuredClone(packStructure(structure).packed));
  assert.deepEqual(copy.roofs?.pieces, structure.roofs.pieces);
  assert.equal(copy.roofs?.parts.count, structure.roofs.parts.count);
  assert.deepEqual(copy.buildings.map((band) => band.parts.count), structure.buildings.map((band) => band.parts.count));
});
