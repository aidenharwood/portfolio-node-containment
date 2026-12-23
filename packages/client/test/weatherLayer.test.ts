import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lightningAt } from '../src/render/world/weatherLayer.ts';

const FRAME = 1 / 60;

test('lightning strikes twice and fades without ever cutting to dark between frames', () => {
  const levels = Array.from({ length: 90 }, (_, frame) => lightningAt(frame * FRAME));
  assert.equal(levels[0], 0);
  assert.ok(Math.max(...levels) > 0.8);
  levels.slice(1).forEach((level, index) => assert.ok(levels[index]! - level < 0.12, `frame ${index + 1} drops from ${levels[index]} to ${level}`));
  assert.equal(levels.at(-1), 0);
  assert.equal(lightningAt(Infinity), 0);
});
