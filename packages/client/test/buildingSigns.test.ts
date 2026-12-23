import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDING_SIGNS, GAME_CONTENT, PLAYER_SCALE, TILE_KINDS, type ResolvedLevel } from '@containment/shared';
import { SIGNS } from '../models/signs/index.ts';
import './support/cache.ts';
import { library } from '../src/cache/library.ts';
import { SIGN_FACTS } from '../src/lowpoly/signSet.ts';
import { PIECE, WALL_TOP } from '../src/lowpoly/wallSet.ts';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { roofPlanOf } from '../src/render/world/roofs.ts';
import { behindSign, frontOf, lampsOf, layHung, signOf, signsIn, signsOver, underSign, type HungSign } from '../src/render/world/signs.ts';
import { exposureAt, OUTWARD, SIDES } from '../src/render/world/wallFaces.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';
import { planOf } from './support/rays.ts';

const TRIANGLES = 3200;
const OVERHEAD = 2.2;
const REACH = { out: 4.4 } as const;

const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
const street = ownedLayoutOf(city, city.layout);
const everywhere = { x: 0, y: 0, width: street.width, height: street.height };
const planes: readonly OwnedLayout[] = [street, ...(street.above ?? [])];

function pointsOf(hung: HungSign, storey: number): readonly (readonly [number, number, number])[] {
  const sheet = new BatchSheet();
  layHung(sheet, hung, storey);
  sheet.close();
  return Object.values(sheet.parts().layers).flatMap((layer) => {
    const at = layer?.geometry.getAttribute('position');
    return at ? Array.from({ length: at.count }, (_, index) => [at.getX(index), at.getY(index), at.getZ(index)] as const) : [];
  });
}

test('every building with a street door has a sign of its own', () => {
  const buildings = roofPlanOf(street).buildingsIn(everywhere).filter((building) => frontOf(street, building));
  const hung = signsOver(street);
  assert.deepEqual(hung.map(({ building }) => building.id), buildings.map(({ id }) => id));
  assert.deepEqual(hung.map(({ sign }) => sign).sort(), [...BUILDING_SIGNS].sort());
  for (const { sign, door, turn } of hung) {
    const [dx, dy] = OUTWARD[SIDES[turn]!];
    assert.equal(street.tileAt(door), 'door', sign);
    assert.equal(exposureAt(street, door.x + dx, door.y + dy), 'air', sign);
  }
});

test('each sign hangs on the storeys it was drawn for, within its budget', () => {
  for (const sign of BUILDING_SIGNS) {
    const { storeys, lamps } = SIGN_FACTS[sign];
    assert.deepEqual(Object.keys(SIGNS[sign]).map(Number), storeys, sign);
    assert.ok(lamps.length > 0, sign);
    const faces = storeys.reduce((sum, storey) => sum + library().piece(PIECE.sign(sign, storey)).a.length, 0);
    assert.ok(faces <= TRIANGLES, `${sign} has ${faces} triangles`);
  }
});

test('no sign gets in the way of somebody walking under it, or on a balcony or a roof beside it', () => {
  for (const hung of signsOver(street)) {
    const { bounds } = hung.building;
    for (const storey of SIGN_FACTS[hung.sign].storeys) {
      assert.ok(planes[storey], `${hung.sign} hangs on storey ${storey}, which the city does not have`);
      for (const [x, y, z] of pointsOf(hung, storey)) {
        const where = `${hung.sign} at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`;
        const tile = { x: Math.round(x), y: Math.round(z) };
        assert.ok(x > bounds.x - 0.5 - REACH.out && x < bounds.x + bounds.width - 0.5 + REACH.out && z > bounds.y - 0.5 - REACH.out && z < bounds.y + bounds.height - 0.5 + REACH.out, `${where} is off its building`);
        planes.forEach((plane, level) => {
          if (!TILE_KINDS[plane.tileAt(tile)].walkable) return;
          const floor = plane.heightAt(tile) * STEP_HEIGHT;
          const head = level === 0 ? OVERHEAD : PLAYER_SCALE.tallest;
          assert.ok(y <= floor + 0.12 || y >= floor + head, `${where} is where somebody walks on storey ${level}`);
        });
      }
    }
  }
});

test('a sign belongs to one chunk, lights the street at its own height, and clears the wall behind it', () => {
  for (const hung of signsOver(street)) {
    const { sign, door } = hung;
    for (const storey of SIGN_FACTS[sign].storeys) {
      assert.ok(signsIn(street, { x: door.x, y: door.y, width: 1, height: 1 }, storey).includes(hung), sign);
      assert.ok(!signsIn(street, { x: door.x + 1, y: door.y, width: 1, height: 1 }, storey).includes(hung), sign);
    }
    for (const { height } of lampsOf(hung)) assert.ok(height > OVERHEAD, sign);
  }
  const bells = signsOver(street).find(({ sign }) => sign === 'doorbells')!;
  const [left, right] = [bells.building.bounds.x, bells.building.bounds.x + bells.building.bounds.width - 1];
  const second = planes[2]!;
  assert.equal(behindSign(second, left + 1, bells.door.y, 'south'), true);
  assert.equal(behindSign(second, right, bells.door.y, 'south'), false);
  assert.equal(behindSign(second, left + 1, bells.door.y, 'north'), false);
});

test('roof plant keeps clear of a sign that stands on the roof', () => {
  const drum = signsOver(street).find(({ sign }) => sign === 'wash-drum')!;
  const { bounds } = drum.building;
  assert.equal(underSign(planes[1]!, 2 * WALL_TOP, bounds.x + 4, bounds.y + bounds.height - 2), true);
  const bolt = signsOver(street).find(({ sign }) => sign === 'great-bolt')!;
  assert.equal(underSign(planes[2]!, 3 * WALL_TOP, bolt.building.bounds.x + 4, bolt.building.bounds.y + 4), false);
});

test('a building without a sign in it, or without a way in, has none', () => {
  const rows = ['PPPPPPPPP', 'PCCCCCCCP', 'PC;;;;;CP', 'PCCDDCCCP', 'PPPPPPPPP'];
  const rect = { x: 2, y: 2, width: 5, height: 1 };
  const signIn = (plan: readonly string[], places: OwnedLayout['places']) => {
    const layout = planOf(plan, { places });
    return signOf(layout, roofPlanOf(layout).buildingsIn({ x: 0, y: 0, width: layout.width, height: layout.height })[0]!);
  };
  assert.equal(signIn(rows, [{ name: 'Rig', rect }]), null);
  const hung = signIn(rows, [{ name: 'Rig', rect, sign: 'spanner' }]);
  assert.deepEqual([hung?.sign, hung?.turn, hung?.x, hung?.z], ['spanner', 0, 4, 3]);
  assert.equal(signIn(rows.map((row) => row.replaceAll('D', 'C')), [{ name: 'Rig', rect, sign: 'spanner' }]), null);
  assert.equal(signIn(rows, [{ name: 'Street', rect: { x: 0, y: 4, width: 9, height: 1 }, sign: 'spanner' }]), null);
});
