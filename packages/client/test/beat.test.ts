import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Beat } from '../src/state/beat.ts';

test('a beat is due at once, then again after its rest', () => {
  const beat = new Beat(100);
  assert.deepEqual([0, 50, 99, 100, 150, 260].map((now) => beat.due(now)), [true, false, false, true, false, true]);
});

test('a beat without a rest is always due', () => {
  const beat = new Beat(0);
  assert.deepEqual([0, 0, 16].map((now) => beat.due(now)), [true, true, true]);
});
