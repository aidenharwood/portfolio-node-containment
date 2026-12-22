import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLAYER_SCALE } from '@containment/shared';
import { BLOCK_TALL, FENCE_TALL, RAIL_TALL } from '../src/lowpoly/walls/edges.ts';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { layDoorway } from '../src/render/world/doorFrames.ts';
import { isEdge, layEdge } from '../src/render/world/edgePieces.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { OUTWARD, SIDES } from '../src/render/world/wallFaces.ts';
import { Cast, planOf, type Vec } from './support/rays.ts';

const laid = (layout: OwnedLayout): Cast => {
  const sheet = new BatchSheet();
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const kind = layout.tileAt({ x, y });
      if (isEdge(kind)) layEdge(sheet, layout, x, y);
      else if (kind === 'door') layDoorway(sheet, layout, x, y);
    }
  }
  sheet.close();
  return new Cast(sheet);
};

const stops = (cast: Cast, from: Vec, to: Vec): boolean => cast.blocked(from, to).length + cast.glazed(from, to).length > 0;

test('a street fence is closed along its whole run and leaves its gate clear from post to post', () => {
  const rows = ['PPPPPPPPP', 'PfffDDffP', 'PPPPPPPPP'];
  const turned = [...'PPPPPPPPP'].map((_, x) => rows.map((row) => row[x]).join(''));
  for (const [plan, spot] of [[rows, (along: number, rise: number, off: number): Vec => [along, rise, 1 + off]], [turned, (along: number, rise: number, off: number): Vec => [1 + off, rise, along]]] as const) {
    const cast = laid(planOf(plan));
    const crossed = (along: number, rise: number): boolean => stops(cast, spot(along, rise, 0.9), spot(along, rise, -0.9));
    for (const along of [1.2, 2.3, 3.25, 6.3]) {
      for (const rise of [0.3, 1, FENCE_TALL - 0.4]) assert.ok(crossed(along, rise), `the fence has a hole at ${along}, ${rise} up`);
      assert.equal(crossed(along, FENCE_TALL + 0.2), false, `the fence reaches above ${FENCE_TALL} at ${along}`);
    }
    for (const along of [3.8, 4, 4.5, 5, 5.2]) for (const rise of [0.1, 1, PLAYER_SCALE.tallest]) assert.equal(crossed(along, rise), false, `the gate is blocked at ${along}, ${rise} up`);
    for (const along of [3.58, 5.42]) assert.ok(crossed(along, 1), `there is no gate post at ${along}`);
  }
});

test('a way through rock, a cliff or trees is marked by a post at either end of it', () => {
  for (const edge of ['R', 'X', 'Y']) {
    const cast = laid(planOf(['PPPPPP', `P${edge}DD${edge}P`, 'PPPPPP']));
    const crossed = (x: number): boolean => stops(cast, [x, 1, 1.9], [x, 1, 0.1]);
    assert.ok(crossed(1.58) && crossed(3.42), `${edge} has no posts`);
    for (const x of [1.8, 2.5, 3.2]) assert.equal(crossed(x), false, `${edge} is blocked at ${x}`);
  }
});

test('blast blocks close every open side, join without gaps and stay low enough to look over', () => {
  const cast = laid(planOf(['PPPPPP', 'PBBBBP', 'PPPPPP']));
  for (const x of [1, 1.5, 2, 3.5, 4]) {
    for (const [from, to] of [[1.9, 1], [0.1, 1]] as const) assert.ok(stops(cast, [x, 0.7, from], [x, 0.7, to]), `open from z ${from} at ${x}`);
    assert.ok(stops(cast, [x, 3, 1], [x, 0.5, 1]), `no top at ${x}`);
    assert.equal(stops(cast, [x, BLOCK_TALL + 0.1, 1.9], [x, BLOCK_TALL + 0.1, 0.1]), false);
  }
  assert.ok(stops(cast, [0.1, 0.7, 1], [1, 0.7, 1]) && stops(cast, [4.9, 0.7, 1], [4, 0.7, 1]));
  assert.ok(BLOCK_TALL < PLAYER_SCALE.person);
});

for (const [letter, name] of [['f', 'railing'], ['B', 'parapet']] as const) {
  test(`a ${name} guards a floor in the air on every side that drops, and only there`, () => {
    const layout = planOf(['       ', ' fffff ', ' fPPPf ', ' fPPPff', ' fffff ', '       '].map((row) => row.replaceAll('f', letter)), { aloft: true });
    const cast = laid(layout);
    for (let y = 0; y < layout.height; y++) {
      for (let x = 0; x < layout.width; x++) {
        if (!isEdge(layout.tileAt({ x, y }))) continue;
        for (const side of SIDES) {
          const [dx, dy] = OUTWARD[side];
          const drops = layout.tileAt({ x: x + dx, y: y + dy }) === 'void';
          const where = `${side} side of ${x},${y}`;
          for (const slide of [-0.15, 0, 0.15]) {
            const [across, along] = [x + dy * slide, y + dx * slide];
            const crossed = (rise: number): boolean => stops(cast, [across + dx * 0.2, rise, along + dy * 0.2], [across + dx * 0.6, rise, along + dy * 0.6]);
            for (const rise of [0.2, 0.5, RAIL_TALL - 0.04]) assert.equal(crossed(rise), drops, `${where} at ${rise}`);
            assert.equal(crossed(RAIL_TALL + 0.1), false, `${where} is walled above the rail`);
            assert.equal(crossed(-0.12), drops, `the floor edge on the ${where}`);
          }
        }
      }
    }
  });
}
