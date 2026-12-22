import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TileKindId } from '@containment/shared';
import { doorwayAt, pickDoorwayStyle, type Doorway, type TileReader } from '../src/render/world/doorways.ts';

const readerOf =
  (rows: readonly (readonly TileKindId[])[]): TileReader =>
  (x, y) =>
    rows[y]?.[x] ?? 'void';

const transpose = (rows: readonly (readonly TileKindId[])[]): TileKindId[][] => rows[0]!.map((_, x) => rows.map((row) => row[x]!));

const doorIn = (wall: TileKindId, outside: TileKindId = 'paving', inside: TileKindId = 'boards'): TileKindId[][] => [
  [outside, outside, outside, outside],
  [wall, 'door', 'door', wall],
  [inside, inside, inside, inside],
];

test('a doorway takes its style from the wall it is cut through', () => {
  const expected: Partial<Record<TileKindId, Doorway['style']>> = { brick: 'brick', blockwork: 'blockwork', cladding: 'cladding', wall: 'bulkhead', glass: 'bulkhead', fence: 'fence', barrier: 'barrier' };
  for (const [wall, style] of Object.entries(expected) as [TileKindId, Doorway['style']][]) {
    assert.equal(doorwayAt(readerOf(doorIn(wall)), 1, 1).style, style, wall);
  }
});

test('a doorway between two materials takes the building wall over the edge, and void falls back to a bulkhead', () => {
  assert.equal(pickDoorwayStyle(['fence', 'brick']), 'brick');
  assert.equal(pickDoorwayStyle(['brick', 'wall']), 'bulkhead');
  assert.equal(pickDoorwayStyle(['fence', 'barrier']), 'barrier');
  assert.equal(pickDoorwayStyle(['void', 'void']), 'bulkhead');
});

test('a doorway knows its run, its depth and what lies on either side', () => {
  const rows = doorIn('brick');
  const west = doorwayAt(readerOf(rows), 1, 1);
  const east = doorwayAt(readerOf(rows), 2, 1);
  assert.deepEqual(
    { alongX: west.alongX, along: west.along, width: west.width, across: west.across, depth: west.depth, before: west.before, after: west.after },
    { alongX: true, along: 0, width: 2, across: 0, depth: 1, before: 'paving', after: 'boards' },
  );
  assert.equal(east.along, 1);
  const turned = doorwayAt(readerOf(transpose(rows)), 1, 2);
  assert.equal(turned.alongX, false);
  assert.equal(turned.along, 1);
  assert.equal(turned.before, 'paving');
});

test('a doorway through a thick wall counts its depth across both rows', () => {
  const rows: TileKindId[][] = [
    ['paving', 'paving', 'paving', 'paving'],
    ['cladding', 'door', 'door', 'cladding'],
    ['cladding', 'door', 'door', 'cladding'],
    ['paving', 'paving', 'paving', 'paving'],
  ];
  const back = doorwayAt(readerOf(rows), 2, 2);
  assert.equal(back.style, 'cladding');
  assert.equal(back.depth, 2);
  assert.equal(back.across, 1);
  assert.equal(back.along, 1);
});

test('a doorway of any width is one run, with no limit on how far it reaches', () => {
  const width = 40;
  const rows: TileKindId[][] = [
    Array.from({ length: width + 2 }, () => 'paving' as TileKindId),
    ['wall', ...Array.from({ length: width }, () => 'door' as TileKindId), 'wall'],
    Array.from({ length: width + 2 }, () => 'plating' as TileKindId),
  ];
  const last = doorwayAt(readerOf(rows), width, 1);
  assert.equal(last.width, width);
  assert.equal(last.along, width - 1);
  assert.equal(last.style, 'bulkhead');
});
