import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { HdPass, MIRROR_DRY_REACH, MIRROR_REACH, mirrorRangeOf, pixelsPerUnitAt } from '../src/render/hdPass.ts';
import { mirrorOf, soakedOf } from '../src/render/surface/hdSurface.ts';

test('pixels per unit match what the camera projects at a distance', () => {
  const camera = new PerspectiveCamera(40, 16 / 9, 0.3, 500);
  const height = 760;
  const distance = 12;
  const top = new Vector3(0, 0.5, -distance).applyMatrix4(camera.projectionMatrix);
  const bottom = new Vector3(0, -0.5, -distance).applyMatrix4(camera.projectionMatrix);
  const projected = ((top.y - bottom.y) * height) / 2;
  assert.ok(Math.abs(pixelsPerUnitAt(camera.projectionMatrix.elements[5]!, height) / distance - projected) < 1e-6);
});

test('dry floors mirror only what stands close by while wet ground reaches across the street', () => {
  const wood = [0.15, 0.08, 0.04] as const;
  assert.equal(mirrorRangeOf(mirrorOf(1, ...wood, 0)), MIRROR_DRY_REACH);
  assert.equal(mirrorRangeOf(mirrorOf(1, ...wood, soakedOf(1, 1, 1))), MIRROR_REACH);
  assert.ok(mirrorRangeOf(mirrorOf(1, 0.6, 0.6, 0.6, 0)) > MIRROR_DRY_REACH);
});

test('the HD pass stays off until HD mode turns it on', () => {
  const pass = new HdPass();
  assert.equal(pass.enabled, false);
  pass.dispose();
});
