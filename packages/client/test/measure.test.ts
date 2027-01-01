import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BufferAttribute, BufferGeometry, TorusKnotGeometry } from 'three';
import { measure } from '../src/lowpoly/measure.ts';

test('one pass over the vertices finds the same box and sphere as three does', () => {
  const ours = new TorusKnotGeometry(3, 0.7, 40, 7).translate(4, -2, 9);
  const theirs = ours.clone();
  measure(ours);
  theirs.computeBoundingBox();
  theirs.computeBoundingSphere();
  assert.deepEqual(ours.boundingBox, theirs.boundingBox);
  assert.deepEqual(ours.boundingSphere!.center, theirs.boundingSphere!.center);
  assert.ok(Math.abs(ours.boundingSphere!.radius - theirs.boundingSphere!.radius) < 1e-9);
});

test('a geometry with nothing in it measures as empty', () => {
  const nothing = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(), 3));
  measure(nothing);
  assert.ok(nothing.boundingBox!.isEmpty());
  assert.equal(nothing.boundingSphere!.radius, 0);
});
