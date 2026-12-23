import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grainFadeOf, MIRROR_LIMIT, mirrorOf, soakedOf, surfaceFinishOf } from '../src/render/surface/hdSurface.ts';

test('bright neutral colours take a gloss while saturated and dark colours stay matte', () => {
  const grey = surfaceFinishOf(0.6, 0.6, 0.6);
  const red = surfaceFinishOf(0.8, 0.08, 0.08);
  const soot = surfaceFinishOf(0.02, 0.02, 0.02);
  assert.equal(grey.gloss, 1);
  assert.ok(red.gloss < 0.05);
  assert.equal(soot.gloss, 0);
  assert.ok(grey.shininess > red.shininess && red.shininess >= soot.shininess);
});

test('surface grain fades out before its cells shrink below a pixel, the finer octave first', () => {
  assert.deepEqual(grainFadeOf(0.05), [1, 1]);
  const [coarse, fine] = grainFadeOf(0.3);
  assert.ok(coarse > 0.5);
  assert.equal(fine, 0);
  assert.deepEqual(grainFadeOf(0.6), [0, 0]);
});

test('only upward faces reflect, wet ground more than dry, and never past the limit', () => {
  const concrete = [0.45, 0.45, 0.47] as const;
  assert.equal(mirrorOf(0, ...concrete, 1), 0);
  assert.equal(mirrorOf(0.5, ...concrete, 1), 0);
  const dry = mirrorOf(1, ...concrete, 0);
  const wet = mirrorOf(1, ...concrete, soakedOf(1, 1, 0, 0));
  const damp = mirrorOf(1, ...concrete, soakedOf(1, 1, 1, 0));
  const puddle = mirrorOf(1, ...concrete, soakedOf(1, 1, 1, 1));
  assert.ok(dry > 0 && dry < wet && wet < damp && damp < puddle && puddle <= MIRROR_LIMIT);
  assert.ok(puddle - dry > (damp - dry) * 2, 'the mirror belongs to the puddles, not to the wet ground between them');
  assert.equal(mirrorOf(1, ...concrete, soakedOf(1, 0, 1, 1)), dry);
  assert.ok(mirrorOf(1, 0.3, 0.05, 0.3, 0) < dry);
});
