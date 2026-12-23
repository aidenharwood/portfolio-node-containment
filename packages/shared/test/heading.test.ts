import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACING_STEP, facingOf, headingBetween, type Facing } from '../src/index.ts';

const HERE = { x: 5, y: 5 };

test('a heading keeps the exact direction between two points', () => {
  assert.deepEqual(headingBetween(HERE, { x: 8, y: 4 }, FACING_STEP.south), { x: 3, y: -1 });
  assert.deepEqual(headingBetween(HERE, { x: 4, y: 6 }, FACING_STEP.south), { x: -1, y: 1 });
});

test('a heading to the same point keeps the old one', () => {
  assert.deepEqual(headingBetween(HERE, HERE, FACING_STEP.west), FACING_STEP.west);
});

test('a heading rounds to the side it leans towards, and diagonals to east or west', () => {
  for (const facing of ['north', 'east', 'south', 'west'] as Facing[]) assert.equal(facingOf(FACING_STEP[facing]), facing);
  assert.equal(facingOf({ x: 1, y: -3 }), 'north');
  assert.equal(facingOf({ x: 1, y: 1 }), 'east');
  assert.equal(facingOf({ x: -1, y: -1 }), 'west');
});
