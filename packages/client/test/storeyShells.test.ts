import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STOREY_STEPS, type ChunkKey, type ResolvedLevel, type TilePoint, type TileRect } from '@containment/shared';
import { storeyContent } from '@containment/shared/fixtures/storeys';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { ownedLayoutOf, packStructure, planChunkStructure, unpackStructure } from '../src/render/world/chunkStructure.ts';
import type { ShellView } from '../src/render/world/chunkView.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { roofPlanOf } from '../src/render/world/roofs.ts';
import { StoreyCut, STREET_PLANE, type ActivePlane } from '../src/render/world/storeyCut.ts';
import { layShell, planeOf, shellPlanOf } from '../src/render/world/storeyShells.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';
import { Cast, type Vec } from './support/rays.ts';
import './support/cache.ts';

const STOREY = STOREY_STEPS * STEP_HEIGHT;
const content = storeyContent();
const tower = content.levels.get('tower') as ResolvedLevel;
const street = ownedLayoutOf(tower, tower.layout, content);
const [ox, oy] = [4, 3];
const local = (x: number, y: number): TilePoint => ({ x: ox + x, y: oy + y });
const everywhere: TileRect = { x: 0, y: 0, width: street.width, height: street.height };
const building = roofPlanOf(street).buildingAt(local(3, 3));

const shellCast = (storey: number, region = everywhere): Cast => {
  const sheet = new BatchSheet();
  for (const group of shellPlanOf(street).groupsIn(storey, region)) layShell(sheet, street, storey, group, region);
  sheet.close();
  return new Cast(sheet);
};

test('the storeys of a building and the balconies on it hide and show as one', () => {
  assert.ok(building);
  const plan = shellPlanOf(street);
  assert.deepEqual([1, 2].map((storey) => plan.groupsIn(storey, everywhere)), [[building.id], [building.id]]);
  assert.equal(plan.groupAt(1, local(10, 3)), building.id, 'the balcony belongs to the building it leans on');
  assert.equal(plan.groupAt(2, local(10, 3)), null, 'there is nothing over the balcony');
  assert.equal(plan.groupAt(1, local(0, 0)), null);
});

test('a storey seen from the street is closed all the way round', () => {
  const cast = shellCast(1);
  const plane = planeOf(street, 1) as OwnedLayout;
  const sides: readonly (readonly [string, (at: number, rise: number) => readonly [Vec, Vec], readonly number[]])[] = [
    ['north', (x, rise) => [[ox + x, rise, oy - 1], [ox + x, rise, oy + 3.4]], [1, 2, 3, 4, 5, 6, 7, 8]],
    ['south', (x, rise) => [[ox + x, rise, oy + 8], [ox + x, rise, oy + 3.6]], [1, 2, 3, 4, 5, 6, 7, 8]],
    ['west', (y, rise) => [[ox - 1, rise, oy + y], [ox + 4, rise, oy + y]], [1, 2, 3, 4, 5, 6]],
  ];
  for (const [side, ray, spots] of sides) {
    for (const spot of spots) {
      for (const up of [0.2, 1.4, 1.8, 2.8]) assert.ok(cast.blocked(...ray(spot, STOREY + up)).length > 0, `the ${side} side is open at ${spot}, ${up} up`);
    }
  }
  assert.equal(plane.heightAt(local(3, 3)), STOREY_STEPS);
});

test('a balcony has a floor to stand on and an underside for the people below', () => {
  const cast = shellCast(1);
  for (const [x, y] of [[9, 2], [10, 3], [10, 4], [11, 1]] as const) {
    const at = local(x, y);
    const [down] = cast.blocked([at.x + 0.2, STOREY + 0.5, at.y + 0.2], [at.x + 0.2, STOREY - 0.1, at.y + 0.2]);
    const [up] = cast.blocked([at.x + 0.2, 0.5, at.y + 0.2], [at.x + 0.2, STOREY - 0.01, at.y + 0.2]);
    assert.ok(down && Math.abs(down[1] - STOREY) < 0.03, `no floor on the balcony at ${x},${y}`);
    assert.ok(up && up[1] > STOREY - 0.3, `the balcony at ${x},${y} has no underside`);
  }
});

test('a roof you can walk on is drawn from below as an open deck inside its parapet', () => {
  const cast = shellCast(2);
  const at = local(4, 3);
  const [deck] = cast.blocked([at.x, STOREY * 2 + 2, at.y], [at.x, STOREY * 2 - 0.1, at.y]);
  assert.ok(deck && Math.abs(deck[1] - STOREY * 2) < 0.03);
  assert.ok(cast.blocked([at.x, STOREY * 2 + 0.5, oy - 1], [at.x, STOREY * 2 + 0.5, at.y]).length > 0, 'the parapet is missing');
  assert.equal(cast.blocked([at.x, STOREY * 2 + 1.5, oy - 1], [at.x, STOREY * 2 + 1.5, oy + 8]).length, 0, 'something stands over the parapet');
});

test('a chunk of the street carries one piece per building and storey, and they survive the trip from the worker', () => {
  const plan = planChunkStructure(street, new Map(), { x: 0, y: 0, width: 32, height: 32 });
  for (const step of plan.steps) step();
  const { shells } = plan.result();
  assert.ok(shells && building);
  assert.deepEqual(shells.pieces.map(({ group, storey }) => [group, storey]), [[building.id, 1], [building.id, 2]]);
  for (const { storey, box } of shells.pieces) assert.ok(box[1] > storey * STOREY - 0.5 && box[4] < (storey + 1) * STOREY + 1.5, `storey ${storey} spans ${box[1]} to ${box[4]}`);
  const copy = unpackStructure(packStructure(plan.result()).packed).shells;
  assert.deepEqual(copy?.pieces, shells.pieces);
  assert.equal(copy?.parts.count, shells.parts.count);
});

const KEY = '0,0' as ChunkKey;

const shellViews = (): { readonly shells: ShellView[]; readonly hidden: () => number[] } => {
  const plan = planChunkStructure(street, new Map(), { x: 0, y: 0, width: 32, height: 32 });
  for (const step of plan.steps) step();
  const batch = { setHidden: () => {} } as unknown as ShellView['batch'];
  const shells = (plan.result().shells?.pieces ?? []).map((piece, index): ShellView => ({ ...piece, batch, index, hidden: false }));
  return { shells, hidden: () => shells.filter((shell) => shell.hidden).map((shell) => shell.storey) };
};

const FAR_SOUTH = { x: ox + 4, y: 9, z: oy + 25 };

const looking = (plane: ActivePlane, camera: { x: number; y: number; z: number }, self: TilePoint): number[] => {
  const { shells, hidden } = shellViews();
  const feet = plane.storey * STOREY;
  new StoreyCut(street).update([{ key: KEY, shells }], plane, camera, { x: self.x, y: feet + 1, z: self.y }, feet, self);
  return hidden();
};

test('storeys hide only when they stand over the player or between them and the camera', () => {
  const outside = { x: ox + 4, y: oy + 14 };
  assert.deepEqual(looking(STREET_PLANE, FAR_SOUTH, outside), [], 'a player in the street sees the whole tower');
  assert.deepEqual(looking(STREET_PLANE, FAR_SOUTH, local(4, 3)), [1, 2], 'indoors the storeys above lift off');
  assert.deepEqual(looking(STREET_PLANE, { x: ox + 4, y: 9, z: oy + 14 }, local(4, 0)), [1, 2], 'a tower between the player and the camera steps aside');
});

test('hiding roofs takes every storey above the player away, and nothing at or below them', () => {
  const outside = { x: ox + 4, y: oy + 14 };
  const looks = (plane: ActivePlane): number[] => {
    const shells = [1, 2].map((storey): ShellView => ({ group: 1, storey, box: [ox, storey * STOREY, oy, ox + 8, (storey + 1) * STOREY, oy + 8], batch: { setHidden: () => {} } as unknown as ShellView['batch'], index: storey, hidden: false }));
    new StoreyCut(street).update([{ key: KEY, shells }], plane, FAR_SOUTH, { x: outside.x, y: 1, z: outside.y }, 0, outside, false);
    return shells.filter(({ hidden }) => hidden).map(({ storey }) => storey);
  };
  assert.deepEqual(looks(STREET_PLANE), [1, 2]);
  assert.deepEqual(looks({ storey: 1, draws: () => false }), [2]);
});

test('the player’s own storey hands over from its outside to the real thing only once that is drawn', () => {
  const inside = local(4, 3);
  const upstairs = (draws: boolean): ActivePlane => ({ storey: 1, draws: () => draws });
  assert.deepEqual(looking(upstairs(false), FAR_SOUTH, inside), [2]);
  assert.deepEqual(looking(upstairs(true), FAR_SOUTH, inside), [1, 2]);
  assert.deepEqual(looking({ storey: 2, draws: () => true }, FAR_SOUTH, inside), [2], 'from the roof the storey below still stands');
});

test('a sign that hides the player is put away by itself, and goes with its building when that steps aside', () => {
  const batch = { setHidden: () => {} } as unknown as ShellView['batch'];
  const [group, player] = [999, { x: ox + 4, y: oy + 20 }];
  const cut = (wallFrom: number): boolean[] => {
    const shells: ShellView[] = [
      { group, storey: 1, box: [player.x - 5, 3, wallFrom, player.x + 5, 6, wallFrom + 4], batch, index: 0, hidden: false },
      { group, storey: 1, hung: true, box: [player.x - 1, 3, wallFrom - 2, player.x + 1, 6, wallFrom], batch, index: 1, hidden: false },
    ];
    new StoreyCut(street).update([{ key: KEY, shells }], STREET_PLANE, { x: player.x, y: 16, z: player.y + 16 }, { x: player.x, y: 1, z: player.y }, 0, null);
    return shells.map(({ hidden }) => hidden);
  };
  assert.deepEqual(cut(player.y + 9.4), [false, true]);
  assert.deepEqual(cut(player.y + 3), [true, true]);
  assert.deepEqual(cut(player.y + 30), [false, false]);
});

test('one cut keeps up as the camera moves, the player’s storey arrives and the storeys are switched off', () => {
  const { shells, hidden } = shellViews();
  const cut = new StoreyCut(street);
  const outside = { x: ox + 4, y: oy + 14 };
  const look = (plane: ActivePlane, camera: { x: number; y: number; z: number }, self: TilePoint, storeysAbove = true): number[] => {
    const feet = plane.storey * STOREY;
    cut.update([{ key: KEY, shells }], plane, camera, { x: self.x, y: feet + 1, z: self.y }, feet, self, storeysAbove);
    return hidden();
  };
  assert.deepEqual(look(STREET_PLANE, FAR_SOUTH, outside), []);
  assert.deepEqual(look(STREET_PLANE, FAR_SOUTH, local(4, 3)), [1, 2]);
  assert.deepEqual(look(STREET_PLANE, FAR_SOUTH, local(4, 3)), [1, 2]);
  assert.deepEqual(look({ storey: 1, draws: () => false }, FAR_SOUTH, local(4, 3)), [2]);
  assert.deepEqual(look({ storey: 1, draws: () => true }, FAR_SOUTH, local(4, 3)), [1, 2]);
  assert.deepEqual(look(STREET_PLANE, FAR_SOUTH, outside), []);
  assert.deepEqual(look(STREET_PLANE, FAR_SOUTH, outside, false), [1, 2]);
  assert.deepEqual(look(STREET_PLANE, FAR_SOUTH, outside), []);
});
