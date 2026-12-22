import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, isBuildingWall, PLAYER_SCALE, type ResolvedLevel, type WallMaterialId } from '@containment/shared';
import { WALL_TOP } from '../src/lowpoly/walls/face.ts';
import { DOOR_HEAD } from '../src/lowpoly/walls/doorway.ts';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { layWall, windowAt, type WallOptions } from '../src/render/world/buildingWalls.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { layDoorway } from '../src/render/world/doorFrames.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { OUTWARD, SIDES, type Side } from '../src/render/world/wallFaces.ts';
import { Cast, planOf, type Vec } from './support/rays.ts';

const LETTER: Readonly<Record<WallMaterialId, string>> = { wall: '#', cladding: 'C', blockwork: 'Q', brick: 'K' };
const MATERIALS = Object.keys(LETTER) as WallMaterialId[];
const EYE = 1.72;

const houseOf = (material: WallMaterialId, floor = '-'): OwnedLayout => {
  const wall = LETTER[material];
  const room = floor.repeat(12);
  return planOf(['P'.repeat(16), `P${wall.repeat(14)}P`, ...Array.from({ length: 5 }, () => `P${wall}${room}${wall}P`), `P${wall.repeat(5)}DD${wall.repeat(7)}P`, 'P'.repeat(16)]);
};

const built = (layout: OwnedLayout, options?: WallOptions): Cast => {
  const sheet = new BatchSheet();
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      if (isBuildingWall(layout.tileAt({ x, y }))) layWall(sheet, layout, x, y, options);
      else if (layout.tileAt({ x, y }) === 'door') layDoorway(sheet, layout, x, y, options);
    }
  }
  sheet.close();
  return new Cast(sheet);
};

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly side: Side;
  readonly glazed: boolean;
}

const outerSpots = (layout: OwnedLayout): Spot[] => {
  const spots: Spot[] = [];
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      if (!isBuildingWall(layout.tileAt({ x, y }))) continue;
      for (const side of SIDES) {
        const [dx, dy] = OUTWARD[side];
        if (layout.tileAt({ x: x + dx, y: y + dy }) !== 'paving' || !layout.interiorAt?.({ x: x - dx, y: y - dy })) continue;
        spots.push({ x, y, side, glazed: windowAt(layout, x, y, side) !== null });
      }
    }
  }
  return spots;
};

const through = ({ x, y, side }: Spot, rise: number, reach = 0.9): readonly [Vec, Vec] => {
  const [dx, dy] = OUTWARD[side];
  return [[x + dx * 0.95, rise, y + dy * 0.95], [x - dx * reach, rise, y - dy * reach]];
};

for (const material of MATERIALS) {
  test(`every window in a ${material} wall is a hole filled with glass, and the wall between windows is solid`, () => {
    const layout = houseOf(material);
    const cast = built(layout);
    const spots = outerSpots(layout);
    const windows = spots.filter(({ glazed }) => glazed);
    assert.ok(windows.length >= 6 && windows.length < spots.length, String(windows.length));
    for (const spot of spots) {
      const [from, to] = through(spot, EYE);
      const where = `${spot.x},${spot.y} ${spot.side}`;
      if (spot.glazed) {
        assert.ok(cast.glazed(from, to).length > 0, `${where} has a pane`);
        assert.equal(cast.blocked([from[0] * 0.55 + to[0] * 0.45, EYE + 0.06, from[2] * 0.55 + to[2] * 0.45], [to[0], EYE + 0.06, to[2]]).length, 0, `${where} is open to the room behind`);
      } else assert.ok(cast.blocked(from, to).length > 0, `${where} is solid`);
    }
  });

  test(`a ${material} wall seen from the street alone closes its windows with a modelled room, not a painted pane`, () => {
    const layout = houseOf(material);
    const cast = built(layout, { outsideOnly: true });
    for (const spot of outerSpots(layout).filter(({ glazed }) => glazed)) {
      const [from, to] = through(spot, EYE, 1.5);
      const pane = cast.glazed(from, to)[0];
      const back = cast.blocked(from, to).find((hit) => Math.hypot(hit[0] - from[0], hit[2] - from[2]) > 0.75);
      assert.ok(pane, `${spot.x},${spot.y} ${spot.side} has a pane`);
      assert.ok(back, `${spot.x},${spot.y} ${spot.side} shows a back wall`);
      assert.ok(Math.hypot(back[0] - pane[0], back[2] - pane[2]) > 0.3, `${spot.x},${spot.y} ${spot.side} has depth behind the pane`);
    }
  });

  test(`a ${material} building meets the player scale: tall walls and a doorway a person walks through upright`, () => {
    const layout = houseOf(material, material === 'wall' ? '.' : ';');
    const cast = built(layout);
    assert.ok(WALL_TOP >= PLAYER_SCALE.storey);
    assert.ok(DOOR_HEAD >= PLAYER_SCALE.doorway);
    const doors = [6, 7];
    for (const x of doors) {
      for (const rise of [0.2, 1, PLAYER_SCALE.person, PLAYER_SCALE.tallest]) {
        for (const aside of [-PLAYER_SCALE.doorWidth / 2, 0, PLAYER_SCALE.doorWidth / 2]) {
          assert.equal(cast.blocked([x + aside * 0.8, rise, 8.4], [x + aside * 0.8, rise, 5.6]).length, 0, `${x} at ${rise}`);
        }
      }
      assert.ok(cast.blocked([x, DOOR_HEAD + 0.25, 8.4], [x, DOOR_HEAD + 0.25, 5.6]).length > 0, `${x} has a header`);
    }
  });
}

test('a doorway in the shell of an upper storey is shut with a leaf', () => {
  const cast = built(houseOf('cladding'), { outsideOnly: true });
  for (const x of [6, 7]) assert.ok(cast.blocked([x + 0.2, 1.2, 8.4], [x + 0.2, 1.2, 5.6]).length > 0);
});

test('both sides of a wall agree on every window, through every building on the coast and in the city', () => {
  for (const id of ['overworld', 'floodline', 'kestrel-b1']) {
    const level = GAME_CONTENT.levels.get(id) as ResolvedLevel;
    const layout = ownedLayoutOf(level, level.scene);
    let windows = 0;
    for (let y = 0; y < layout.height; y++) {
      for (let x = 0; x < layout.width; x++) {
        if (!isBuildingWall(layout.tileAt({ x, y }))) continue;
        for (const [near, far] of [['south', 'north'], ['east', 'west']] as const) {
          const [a, b] = [windowAt(layout, x, y, near), windowAt(layout, x, y, far)];
          assert.equal(a === null, b === null, `${id} ${x},${y}`);
          if (!a || !b) continue;
          assert.deepEqual([a.left, a.right], [b.right, b.left], `${id} ${x},${y}`);
          windows++;
        }
      }
    }
    assert.ok(windows > (id === 'overworld' ? 1000 : 5), `${id} ${windows}`);
  }
});
