import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BufferGeometry } from 'three';
import { cylinder } from '../src/render/models/cityModels.ts';
import { facetted, retro, setRenderStyle, shaped } from '../src/render/voxel/meshStyle.ts';
import { lumpAt, shapeBounds, shapeDistance, type ModelShape } from '../src/render/voxel/modelShapes.ts';
import { meshShapes } from '../src/render/voxel/shapeMesher.ts';
import { VOXEL_EMISSIVE } from '../src/render/voxel/voxelKinds.ts';
import { VoxelModel } from '../src/render/voxel/voxelModel.ts';

const STONE = 0x808080;

function vertices(geometry: BufferGeometry | null): [number, number, number][] {
  assert.ok(geometry);
  const position = geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, index) => [position.getX(index), position.getY(index), position.getZ(index)]);
}

const triangles = (geometry: BufferGeometry | null): number => (geometry ? (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3 : 0);

test('shape distances are negative inside, positive outside and near zero on the surface', () => {
  const box: ModelShape = { type: 'box', min: [0, 0, 0], max: [4, 4, 4] };
  assert.ok(shapeDistance(box, 2, 2, 2) < -1.5);
  assert.ok(shapeDistance(box, 6, 2, 2) > 1.5);
  assert.ok(Math.abs(shapeDistance(box, 4, 2, 2)) < 0.01);
  const column: ModelShape = { type: 'cylinder', x: 0, z: 0, radius: 3, bottom: 0, top: 10 };
  for (const angle of [0, 0.4, 0.8, 1.2]) assert.ok(Math.abs(shapeDistance(column, Math.cos(angle) * 3, 5, Math.sin(angle) * 3)) < 0.01);
  assert.ok(shapeDistance(column, 0, 11, 0) > 0.9);
  const rod: ModelShape = { type: 'capsule', from: [0, 0, 0], to: [10, 0, 0], radius: 1 };
  assert.ok(Math.abs(shapeDistance(rod, 5, 1, 0)) < 0.01);
  assert.ok(Math.abs(shapeDistance(rod, 11, 0, 0)) < 0.01);
  const dome: ModelShape = { type: 'ellipsoid', centre: [0, 0, 0], radii: [4, 4, 4], floor: 0 };
  assert.ok(shapeDistance(dome, 0, 2, 0) < 0);
  assert.ok(shapeDistance(dome, 0, -1, 0) > 0);
});

test('lumps are smooth, bounded and stay inside the shape bounds', () => {
  let largestStep = 0;
  for (let step = 0; step < 200; step++) {
    const x = step * 0.05;
    const here = lumpAt(x, 3.3, 1.7, 9);
    assert.ok(here >= -0.5 && here <= 0.5);
    largestStep = Math.max(largestStep, Math.abs(lumpAt(x + 0.05, 3.3, 1.7, 9) - here));
  }
  assert.ok(largestStep < 0.1);
  const crown: ModelShape = { type: 'ellipsoid', centre: [0, 8, 0], radii: [5, 4, 5], floor: 4, lumps: { salt: 3, amount: 0.9 } };
  const { min, max } = shapeBounds(crown);
  for (let x = min[0] - 3; x <= max[0] + 3; x += 0.5) {
    for (let y = min[1] - 3; y <= max[1] + 3; y += 0.5) {
      for (let z = min[2] - 3; z <= max[2] + 3; z += 0.5) {
        const outside = x < min[0] || y < min[1] || z < min[2] || x > max[0] || y > max[1] || z > max[2];
        if (outside) assert.ok(shapeDistance(crown, x, y, z) > 0, `${x},${y},${z}`);
      }
    }
  }
});

test('builders record their shapes and quiet fills record nothing more', () => {
  const model = new VoxelModel();
  model.fill(0, 0, 0, 3, 1, 3, STONE);
  cylinder(model, 10, 10, 3, 0, 8, STONE);
  assert.deepEqual(model.shapes.map((shape) => shape.type), ['box', 'cylinder']);
  assert.deepEqual(model.shapes[0], { type: 'box', min: [0, 0, 0], max: [4, 2, 4] });
  const merged = new VoxelModel().merge(model);
  assert.equal(merged.shapes.length, 2);
  assert.equal(new VoxelModel().soften(1).rounding, 1);
});

test('a recorded cylinder meshes round where its voxels are square', () => {
  const model = cylinder(new VoxelModel(), 0, 0, 4, 0, 12, STONE);
  const spread = (points: [number, number, number][]): number => {
    const radii = points.filter(([, y]) => y > 4 && y < 8).map(([x, , z]) => Math.hypot(x, z)).filter((radius) => radius > 2);
    return Math.max(...radii) - Math.min(...radii);
  };
  setRenderStyle('voxel');
  const boxy = spread(vertices(model.mesh(1).solid));
  const round = spread(vertices(meshShapes(model, 1).solid));
  assert.ok(boxy > 0.5, `voxel spread ${boxy}`);
  assert.ok(round < 0.3, `hd spread ${round}`);
});

test('removed voxels are carved out and unrecorded voxels are still drawn', () => {
  const model = new VoxelModel().fill(0, 0, 0, 5, 5, 5, STONE);
  for (let y = 0; y <= 5; y++) for (const [x, z] of [[2, 2], [3, 2], [2, 3], [3, 3]] as const) model.remove(x, y, z);
  model.set(0, 9, 0, STONE);
  const points = vertices(meshShapes(model, 1).solid);
  assert.ok(points.some(([x, y, z]) => y > 2 && y < 4 && Math.abs(x - 3) < 1.2 && Math.abs(z - 3) < 1.2));
  assert.ok(points.every(([x, y, z]) => !(y > 2 && y < 4 && Math.abs(x - 3) < 0.4 && Math.abs(z - 3) < 0.4)));
  assert.ok(points.some(([x, y, z]) => y > 9.5 && x < 1 && z < 1));
});

test('glowing voxels go to the emissive mesh and grounded models skip their underside', () => {
  const model = new VoxelModel().fill(0, 0, 0, 5, 3, 5, STONE).fill(1, 4, 1, 2, 5, 2, 0xffaa00, VOXEL_EMISSIVE);
  const meshes = meshShapes(model, 1);
  assert.ok(triangles(meshes.emissive) > 0);
  assert.ok(vertices(meshes.emissive).every(([, y]) => y > 3.5));
  const underside = (geometry: BufferGeometry | null): number => vertices(geometry).filter(([x, y, z]) => y < 0.05 && x > 1 && x < 5 && z > 1 && z < 5).length;
  assert.ok(underside(meshes.solid) > 0);
  assert.equal(underside(meshShapes(model, 1, [0, 0, 0], true).solid), 0);
});

test('the HD style meshes models from their shapes and keeps the low-poly world', () => {
  const model = cylinder(new VoxelModel(), 0, 0, 3, 0, 6, STONE);
  setRenderStyle('voxel');
  const voxelTriangles = triangles(model.mesh(1).solid);
  setRenderStyle('hd');
  try {
    assert.ok(shaped() && facetted() && !retro());
    const hdTriangles = triangles(model.mesh(1).solid);
    assert.ok(hdTriangles > voxelTriangles);
    assert.equal(hdTriangles, triangles(meshShapes(model, 1).solid));
  } finally {
    setRenderStyle('voxel');
  }
  assert.ok(!shaped());
});
