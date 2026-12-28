import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hudColumns, type HudBlock, type HudShape } from '../src/hud/hudColumns.ts';

const SHAPES: Readonly<Record<string, HudShape>> = {
  desktop: { compact: false, landscape: false, leftWidth: 290 },
  'portrait phone': { compact: true, landscape: false, leftWidth: 175 },
  'portrait phone with large text': { compact: true, landscape: false, leftWidth: 120 },
  'landscape phone': { compact: true, landscape: true, leftWidth: 260 },
};

const COMES_AND_GOES: readonly HudBlock[] = ['party'];

test('nothing that comes and goes sits above the objectives, so they never get pushed down', () => {
  for (const [name, shape] of Object.entries(SHAPES)) {
    const { left, right } = hudColumns(shape);
    const column = left.includes('objectives') ? left : right;
    const above = column.slice(0, column.indexOf('objectives'));
    assert.ok(column.includes('objectives'), name);
    assert.deepEqual(above.filter((block) => COMES_AND_GOES.includes(block)), [], name);
  }
});

test('every block has exactly one home, and vitals leave the columns only on a phone', () => {
  for (const [name, shape] of Object.entries(SHAPES)) {
    const { left, right } = hudColumns(shape);
    const expected: HudBlock[] = ['minimap', 'objectives', 'party', ...(shape.compact ? [] : (['vitals'] as const))];
    assert.deepEqual([...left, ...right].sort(), expected.sort(), name);
  }
});
