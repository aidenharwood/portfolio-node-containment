import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chunkRegion } from '../src/render/world/chunkView.ts';
import { openField } from './support/fields.ts';

const { zone } = openField(70, 40);

test('chunks cover the whole level and are cut off at its edges', () => {
  assert.deepEqual(chunkRegion({ cx: 0, cy: 0 }, zone), { x: 0, y: 0, width: 32, height: 32 });
  assert.deepEqual(chunkRegion({ cx: 2, cy: 1 }, zone), { x: 64, y: 32, width: 6, height: 8 });
  for (const outside of [{ cx: -1, cy: 0 }, { cx: 0, cy: -1 }, { cx: 3, cy: 0 }, { cx: 0, cy: 2 }]) assert.equal(chunkRegion(outside, zone), null);
});
