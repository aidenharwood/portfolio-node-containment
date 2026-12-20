import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group } from 'three';
import { SITE_09_BUILDERS } from '../src/render/models/site09Models.ts';

test('the scanner displays the two matches only after check-in', () => {
  const [profiles] = SITE_09_BUILDERS.site09Reader().animated;
  const display = new Group();
  profiles!.animate(display, 0, 0, false);
  assert.equal(display.visible, false);
  profiles!.animate(display, 1, 0, true);
  assert.equal(display.visible, true);
});

test('the two maglocks slide together and are already closed when a recruit returns', () => {
  const [, left, right] = SITE_09_BUILDERS.site09Vault().animated;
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
  for (const [name, build] of Object.entries(SITE_09_BUILDERS)) {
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

test('cutting the feed turns off the broadcast screens and the tracking eyes for that character', () => {
  const { animated } = SITE_09_BUILDERS.site09Array();
  const visibility = (used:boolean) => animated.map(({animate}) => {
    const part = new Group();
    animate(part,1,0,used);
    return part.visible;
  });
  assert.deepEqual(visibility(false),[true,false,true]);
  assert.deepEqual(visibility(true),[false,true,false]);
});
