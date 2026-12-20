import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group } from 'three';
import { STILLWATER_BUILDERS } from '../src/render/models/stillwaterModels.ts';

test('the echo is visible inside the vessel only after personal re-containment', () => {
  const [echo] = STILLWATER_BUILDERS.stillwaterVault().animated;
  const part = new Group();
  echo!.animate(part, 0, 0, false);
  assert.equal(part.visible, false);
  echo!.animate(part, 1, 0, true);
  assert.equal(part.visible, true);
});

test('the two maglocks slide together and are already closed when a recruit returns', () => {
  const [, left, right] = STILLWATER_BUILDERS.stillwaterVault().animated;
  const a = new Group(), b = new Group();
  const frame = (time: number, used: boolean) => {
    left!.animate(a, time, 0, used);
    right!.animate(b, time, 0, used);
  };
  frame(1, false);
  assert.ok(!a.visible && !b.visible);
  frame(1.1, true);
  assert.ok(a.visible && b.visible);
  assert.ok(a.position.x < 0 && b.position.x > 0);
  frame(2, true);
  assert.ok(a.position.x === 0 && b.position.x === 0);
  const returning = new Group();
  right!.animate(returning, 0, 0, true);
  assert.ok(returning.visible && returning.position.x === 0);
});

test('all facility fixtures including animated signs build and animate on both sides of a lockdown', () => {
  for (const [name, build] of Object.entries(STILLWATER_BUILDERS)) {
    const model = build(1);
    assert.ok(model.base.bounds, name);
    for (const {animate} of model.animated) {
      const part = new Group();
      animate(part, 0, 1, false);
      animate(part, 1, 1, true);
      assert.ok(part.position.toArray().every(Number.isFinite), name);
    }
  }
});
