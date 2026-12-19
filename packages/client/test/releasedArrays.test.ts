import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type BufferAttribute, type BufferGeometry } from 'three';
import { releaseArraysOnUpload } from '../src/render/world/releasedArrays.ts';

const material = new MeshBasicMaterial();
const upload = (geometry: BufferGeometry): void => {
  for (const attribute of Object.values(geometry.attributes)) (attribute as BufferAttribute).onUploadCallback();
  geometry.index?.onUploadCallback();
};

test('a released mesh drops its vertex arrays once uploaded but keeps its index, counts and bounds', () => {
  const geometry = new BoxGeometry(1, 2, 3);
  const root = new Group().add(new Mesh(geometry, material));
  const counts = Object.fromEntries(Object.entries(geometry.attributes).map(([name, attribute]) => [name, attribute.count]));
  const index = geometry.index!.array;
  releaseArraysOnUpload(root, { keepsSubtree: () => false, keepsGeometry: () => false });
  assert.ok(geometry.boundingSphere && geometry.boundingBox);
  assert.equal(geometry.boundingBox.max.y, 1);
  assert.ok(geometry.attributes.position!.array.length > 0);
  upload(geometry);
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    assert.equal(attribute.array.length, 0, name);
    assert.equal(attribute.count, counts[name], name);
    assert.ok(attribute.array instanceof Float32Array, name);
  }
  assert.equal(geometry.index!.array, index);
  upload(geometry);
  assert.equal(geometry.attributes.position!.array.length, 0);
});

test('kept subtrees and kept geometry hold on to their arrays', () => {
  const picked = new BoxGeometry();
  const shared = new BoxGeometry();
  const owned = new BoxGeometry();
  const objectGroup = new Group().add(new Mesh(picked, material));
  const root = new Group().add(objectGroup, new Mesh(shared, material), new Mesh(owned, material));
  releaseArraysOnUpload(root, { keepsSubtree: (object) => object === objectGroup, keepsGeometry: (geometry) => geometry === shared });
  for (const geometry of [picked, shared, owned]) upload(geometry);
  assert.ok(picked.attributes.position!.array.length > 0);
  assert.ok(shared.attributes.position!.array.length > 0);
  assert.equal(owned.attributes.position!.array.length, 0);
});
