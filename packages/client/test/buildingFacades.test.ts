import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, isBuildingWall, isOutdoorFloor, type ResolvedLevel, type TileKindId, type TilePoint, type TileRect } from '@containment/shared';
import { styleOf } from '../src/render/world/buildingWalls.ts';
import { interiorMaskOf, ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { roofPlanOf } from '../src/render/world/roofs.ts';
import { exposureAt, OUTWARD, SIDES } from '../src/render/world/wallFaces.ts';

const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
const owned = ownedLayoutOf(city, city.layout);

interface Face {
  readonly wall: TilePoint;
  readonly beside: TilePoint;
}

const within = (rect: TileRect, { x, y }: TilePoint): boolean => x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
const grown = (rect: TileRect): TileRect => ({ x: rect.x - 1, y: rect.y - 1, width: rect.width + 2, height: rect.height + 2 });

function ringOf(rect: TileRect): TilePoint[] {
  const ring: TilePoint[] = [];
  const outer = grown(rect);
  for (let y = outer.y; y < outer.y + outer.height; y++) {
    for (let x = outer.x; x < outer.x + outer.width; x++) if (!within(rect, { x, y })) ring.push({ x, y });
  }
  return ring;
}

const buildings = city.districts.flatMap((placed): TileRect[] =>
  Object.values(GAME_CONTENT.districts.get(placed.districtId)?.rooms ?? {})
    .map((room) => ({ x: placed.rect.x + room.x, y: placed.rect.y + room.y, width: room.width, height: room.height }))
    .filter((rect) => ringOf(rect).filter((point) => isBuildingWall(city.layout.tileAt(point))).length > (rect.width + rect.height) / 2),
);

function facesOf(rect: TileRect): { readonly outer: Face[]; readonly inner: Face[] } {
  const [outer, inner]: [Face[], Face[]] = [[], []];
  for (const wall of ringOf(rect)) {
    if (!isBuildingWall(owned.tileAt(wall))) continue;
    for (const side of SIDES) {
      const beside = { x: wall.x + OUTWARD[side][0], y: wall.y + OUTWARD[side][1] };
      if (['void', 'door', 'glass'].includes(owned.tileAt(beside)) || isBuildingWall(owned.tileAt(beside))) continue;
      if (within(rect, beside)) inner.push({ wall, beside });
      else if (!within(grown(rect), beside) && !roofPlanOf(owned).buildingAt(beside)) outer.push({ wall, beside });
    }
  }
  return { outer, inner };
}

test('every building in the city wears its street finish outside, whatever it stands on, and its room finish inside', () => {
  assert.ok(buildings.length >= 2, String(buildings.length));
  let [outside, inside] = [0, 0];
  for (const rect of buildings) {
    const { outer, inner } = facesOf(rect);
    for (const { wall, beside } of outer) {
      const material = owned.tileAt(wall);
      if (!isBuildingWall(material)) continue;
      assert.equal(exposureAt(owned, beside.x, beside.y), 'air', `${beside.x},${beside.y}`);
      assert.equal(styleOf(owned, material, 'air', owned.tileAt(beside)), material === 'wall' ? 'corporate' : material);
      outside++;
    }
    for (const { wall, beside } of inner) {
      const material = owned.tileAt(wall);
      if (!isBuildingWall(material)) continue;
      assert.equal(exposureAt(owned, beside.x, beside.y), 'room', `${beside.x},${beside.y}`);
      assert.ok(['facility', 'flood', 'clinic', 'home', 'shop'].includes(styleOf(owned, material, 'room', owned.tileAt(beside))));
      inside++;
    }
  }
  assert.ok(outside > 30, String(outside));
  assert.ok(inside > 30, String(inside));
});

test('a wall takes its street finish toward a concrete or plating pad as well as toward open ground', () => {
  const kinds: Readonly<Record<string, TileKindId>> = { C: 'cladding', D: 'door', ',': 'concrete', '.': 'plating', a: 'asphalt', ';': 'terrazzo' };
  const rows = [',,,,,,,,', ',CCCCCC,', ',C;;;;C.', ',C;;;;C.', ',CCDDCC,', 'aaaaaaaa'];
  const base: OwnedLayout = { width: 8, height: 6, tileAt: ({ x, y }) => kinds[rows[y]?.[x] ?? ' '] ?? 'void', heightAt: () => 0 };
  const layout: OwnedLayout = { ...base, interiorAt: interiorMaskOf(base) };
  for (const [x, y] of [[3, 0], [7, 2], [0, 3], [1, 5]] as const) {
    assert.equal(exposureAt(layout, x, y), 'air');
    assert.equal(styleOf(layout, 'cladding', 'air', layout.tileAt({ x, y })), 'cladding');
  }
  assert.equal(isOutdoorFloor(layout.tileAt({ x: 3, y: 0 })), false);
  assert.equal(exposureAt(layout, 3, 3), 'room');
});

const sampleOf = (rows: readonly string[]): OwnedLayout => {
  const kinds: Readonly<Record<string, TileKindId>> = { '#': 'wall', D: 'door', ',': 'concrete', ';': 'terrazzo', T: 'track', '|': 'fence', '*': 'gravel' };
  return {
    width: rows[0]?.length ?? 0,
    height: rows.length,
    tileAt: ({ x, y }) => kinds[rows[y]?.[x] ?? ' '] ?? 'void',
    heightAt: () => 0,
  };
};

test('the interior mask covers building rooms and tram halls but not pads, yards or doors', () => {
  const layout = sampleOf([
    ',,,,,,,,,,,,,,,,,,,',
    ',######,,,,,,,,,,,,',
    ',#;;;;#,|||||||,,,,',
    ',#;;;;#,|*****|,,,,',
    ',##DD##,|*****|,,,,',
    ',,,,,,,,|||D|||,,,,',
    ',,,,,,,,,,,,,,,,,,,',
    ',,,,##########,,,,,',
    ',,,,#;;;;;;;;#,,,,,',
    'TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTT',
    ',,,,##########,,,,,',
    ',,,,,,,,,,,,,,,,,,,',
    ',#######,,,,,,,,,,,',
    'TTTTTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTTTT',
    ',#######,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,',
  ]);
  const inside = interiorMaskOf(layout);
  assert.equal(inside({ x: 3, y: 3 }), true);
  assert.equal(inside({ x: 0, y: 0 }), false);
  assert.equal(inside({ x: 7, y: 3 }), false);
  assert.equal(inside({ x: 3, y: 4 }), false);
  assert.equal(inside({ x: 11, y: 3 }), false);
  assert.equal(inside({ x: 8, y: 8 }), true);
  assert.equal(inside({ x: 8, y: 10 }), true);
  assert.equal(inside({ x: 4, y: 9 }), false);
  assert.equal(inside({ x: 16, y: 9 }), false);
  assert.equal(inside({ x: 4, y: 14 }), false);
});
