import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, BufferAttribute, Mesh, type Object3D } from 'three';
import { FadeBatch } from '../src/render/world/fadeBatch.ts';
import { SURFACE_MATERIALS } from '../src/render/surface/materials.ts';
import type { MeshLayers } from '../src/render/surface/meshLayers.ts';

const block = (x: number): MeshLayers => {
  const solid = new BoxGeometry(2, 2, 2).translate(x + 1, 1, 1);
  solid.deleteAttribute('uv');
  solid.setAttribute('color', new BufferAttribute(new Float32Array(solid.getAttribute('position').count * 3).fill(0.5), 3));
  return { solid, emissive: null, glass: null };
};

const meshes = (root: Object3D): Mesh[] => {
  const found: Mesh[] = [];
  root.traverse((child) => {
    if (child instanceof Mesh) found.push(child);
  });
  return found;
};

const drawnTriangles = (batch: FadeBatch): number[][] => {
  const merged = meshes(batch.root).find((mesh) => mesh.material === SURFACE_MATERIALS.solid)!;
  const index = merged.geometry.index!;
  const triangles: number[][] = [];
  for (let offset = merged.geometry.drawRange.start; offset < Math.min(index.count, merged.geometry.drawRange.count); offset += 3) {
    triangles.push([index.getX(offset), index.getX(offset + 1), index.getX(offset + 2)]);
  }
  return triangles;
};

test('fading a piece removes only its triangles from the merged mesh and shows a faded copy', () => {
  const pieces = [block(0), block(4), block(8)];
  const batch = FadeBatch.of(pieces);
  const perPiece = pieces[0]!.solid!.index!.count / 3;
  const all = drawnTriangles(batch);
  assert.equal(all.length, perPiece * 3);
  assert.equal(meshes(batch.root).length, 1);

  batch.setFaded(1, true);
  batch.flush();
  const remaining = drawnTriangles(batch);
  assert.deepEqual(remaining, [...all.slice(0, perPiece), ...all.slice(perPiece * 2)]);
  const faded = meshes(batch.root).filter((mesh) => mesh.material === SURFACE_MATERIALS.fadedSolid);
  assert.equal(faded.length, 1);
  assert.equal(faded[0]!.visible && faded[0]!.parent!.visible, true);
  assert.equal(faded[0]!.castShadow, false);
  assert.deepEqual([...faded[0]!.geometry.index!.array], all.slice(perPiece, perPiece * 2).flat());

  batch.setFaded(1, false);
  batch.flush();
  assert.deepEqual(drawnTriangles(batch), all);
  assert.equal(faded[0]!.parent!.visible, false);
});

test('batch options carry over to the merged and faded meshes', () => {
  const batch = FadeBatch.of([block(0), block(2)], { castShadow: false, receiveShadow: false });
  batch.setFaded(0, true);
  batch.flush();
  for (const mesh of meshes(batch.root)) {
    assert.equal(mesh.castShadow, false);
    assert.equal(mesh.receiveShadow, false);
  }
});

test('hiding a piece drops its triangles and keeps its faded copy out of sight', () => {
  const pieces = [block(0), block(4), block(8)];
  const batch = FadeBatch.of(pieces);
  const all = drawnTriangles(batch);
  const perPiece = all.length / 3;
  batch.setFaded(2, true);
  batch.setHidden(2, true);
  batch.setHidden(0, true);
  batch.flush();
  assert.deepEqual(drawnTriangles(batch), all.slice(perPiece, perPiece * 2));
  const faded = meshes(batch.root).filter((mesh) => mesh.material === SURFACE_MATERIALS.fadedSolid);
  assert.equal(faded.length, 1);
  assert.equal(faded[0]!.parent!.visible, false);
  batch.setHidden(2, false);
  batch.setHidden(0, false);
  batch.flush();
  assert.equal(faded[0]!.parent!.visible, true);
  assert.deepEqual(drawnTriangles(batch), all.slice(0, perPiece * 2));
});
