import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMicroAsset, buildMicroSet, FILL_STEPS, grainShape } from '../src/grainholm/microAssets.ts';
import { isSolidAt, traceRay, type PointWorld } from '../src/grainholm/octreeTracer.ts';
import { blankPaint, buildShape, solidShape, sphere, type Solid } from '../src/grainholm/shapes.ts';
import { EMPTY, INTERIOR, packColour, packNormal, RELATIVE, unpackNormal, UP_NORMAL, VoxelDag } from '../src/grainholm/voxelDag.ts';

const ball: Solid = {
  lipschitz: 1,
  distance: (x, y, z) => sphere(x, y, z, 2, 2, 2, 1.5),
  paint(_x, _y, _z, out) {
    out.r = 200;
    out.g = 80;
    out.b = 40;
    out.material = 'stone';
  },
};

function worldOf(dag: VoxelDag, root: number, rootSize: number, maxDepth: number): PointWorld {
  return { words: dag.words, root, rootSize, maxDepth };
}

test('normals survive packing to sixteen bits a component', () => {
  const out = [0, 0, 0];
  for (const normal of [[0, 1, 0], [0.6, -0.8, 0], [-0.3, 0.2, -0.93], [0, 0, -1]] as const) {
    const length = Math.hypot(...normal);
    unpackNormal(packNormal(normal[0], normal[1], normal[2]), out);
    for (let axis = 0; axis < 3; axis++) assert.ok(Math.abs(out[axis]! - normal[axis]! / length) < 1e-3);
  }
});

test('identical subtrees are stored once and empty children cost nothing', () => {
  const dag = new VoxelDag();
  const leaf = dag.portal(0, 0, packColour(10, 20, 30, 255), UP_NORMAL);
  assert.equal(dag.portal(0, 0, packColour(10, 20, 30, 255), UP_NORMAL), leaf);
  const a = dag.node([leaf, EMPTY, EMPTY, leaf, EMPTY, EMPTY, EMPTY, EMPTY]);
  const b = dag.node([leaf, EMPTY, EMPTY, leaf, EMPTY, EMPTY, EMPTY, EMPTY]);
  assert.equal(a, b);
  assert.equal(dag.node(new Array(8).fill(EMPTY)), EMPTY);
  assert.equal(dag.maskOf(a), 0b1001);
  assert.equal(dag.childOf(a, 3), leaf);
  assert.equal(dag.childOf(a, 1), EMPTY);
});

test('eight identical hidden interior cells fold into one bigger interior cell', () => {
  const dag = new VoxelDag();
  const inside = dag.portal(0, INTERIOR, packColour(90, 60, 40, 128), UP_NORMAL);
  assert.equal(dag.node(new Array(8).fill(inside)), inside);
});

test('interior cells do not tint the level of detail colour of a surface', () => {
  const dag = new VoxelDag();
  const grass = dag.portal(0, 0, packColour(60, 160, 40, 255), UP_NORMAL);
  const inside = dag.portal(0, INTERIOR, packColour(90, 60, 40, 128), UP_NORMAL);
  const mixed = dag.node([inside, inside, inside, inside, grass, grass, EMPTY, EMPTY]);
  assert.equal(dag.colourOf(mixed) & 0xffffff, packColour(60, 160, 40, 0) & 0xffffff);
  assert.equal(dag.flagsOf(mixed) & INTERIOR, 0);
});

test('a union keeps both shapes and remembers merged pairs', () => {
  const dag = new VoxelDag();
  const leaf = dag.portal(0, 0, packColour(10, 20, 30, 255), UP_NORMAL);
  const left = dag.node([leaf, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY]);
  const right = dag.node([EMPTY, leaf, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY]);
  const both = dag.union(left, right);
  assert.equal(dag.maskOf(both), 0b11);
  const before = dag.texels;
  assert.equal(dag.union(left, right), both);
  assert.equal(dag.texels, before);
  assert.equal(dag.union(left, EMPTY), left);
});

test('a micro asset refers back to itself, so its detail never runs out', () => {
  const dag = new VoxelDag();
  const variant = buildMicroAsset(dag, grainShape(11));
  assert.equal(variant.length, FILL_STEPS);
  const grains = variant[FILL_STEPS - 1]!;
  assert.ok(dag.maskOf(grains) !== 0);
  const sixteen = dag.countPoints(grains, 4);
  const twoFiftySix = dag.countPoints(grains, 8);
  assert.ok(sixteen > 1000 && sixteen < 4096, `${sixteen} solid cells at 16³`);
  assert.ok(Math.abs(twoFiftySix / sixteen - sixteen) < 1e-6 * twoFiftySix, 'each solid cell holds the whole grain pattern again');
  let node = grains;
  for (let level = 0; level < 12; level++) {
    let next = EMPTY;
    for (let octant = 0; octant < 8 && next === EMPTY; octant++) next = dag.childOf(node, octant);
    assert.notEqual(next, EMPTY, `still detail at level ${level}`);
    if (level >= 4) assert.ok(dag.flagsOf(next) & RELATIVE, 'micro detail is tinted by the voxel it fills');
    node = next;
  }
});

test('a shape built into the DAG is found again by a ray and by a point probe', () => {
  const dag = new VoxelDag();
  const micro = buildMicroSet(dag);
  const root = buildShape(dag, solidShape(ball), 4, 5, micro);
  const world = worldOf(dag, root, 4, 16);
  const hit = traceRay(world, 2, 2, -3, 0, 0, 1, { maxDistance: 100, lodPerDistance: 0, minCell: 4 / 32, maxSteps: 512 });
  assert.ok(hit, 'the ray reaches the ball');
  assert.ok(Math.abs(hit.z - 0.5) < 0.2, `front of the ball near z 0.5, got ${hit.z}`);
  assert.ok(hit.r > 150 && hit.g < 120, 'it is painted the ball colour');
  assert.equal(isSolidAt(world, 2, 2, 2, 0.125), true);
  assert.equal(isSolidAt(world, 0.1, 0.1, 0.1, 0.125), false);
  const miss = traceRay(world, 0.2, 3.9, -3, 0, 0, 1);
  assert.equal(miss, null);
});

test('descending past the voxel level shows tinted grains instead of a flat cube', () => {
  const dag = new VoxelDag();
  const micro = buildMicroSet(dag);
  const root = buildShape(dag, solidShape(ball), 4, 5, micro);
  const world = worldOf(dag, root, 4, 16);
  const colours = new Set<number>();
  for (let i = 0; i < 40; i++) {
    const hit = traceRay(world, 1.7 + i * 0.013, 2.1, -3, 0, 0, 1, { maxDistance: 100, lodPerDistance: 0, minCell: 0, maxSteps: 4096 });
    assert.ok(hit);
    assert.ok(hit.depth > 5, 'the ray goes below the asset voxels');
    colours.add(Math.round(hit.r / 8));
  }
  assert.ok(colours.size > 3, 'grains vary in tone');
  const paint = blankPaint();
  assert.equal(solidShape(ball).surface(2, 2, 0.6, 0.125, paint), true);
});

test('partly filled grain cells keep only their lower layers and still recurse into whole grains', () => {
  const dag = new VoxelDag();
  const variant = buildMicroAsset(dag, grainShape(11));
  const counts = variant.map((node) => dag.countPoints(node, 4));
  for (let step = 1; step < FILL_STEPS; step++) assert.ok(counts[step - 1]! < counts[step]!, `fill ${step} holds fewer cells than fill ${step + 1}`);
  const full = variant[FILL_STEPS - 1]!;
  const quarter = variant[0]!;
  assert.equal(dag.maskOf(quarter) & 0b1100_1100, 0, 'a quarter fill has nothing in the upper octants');
  assert.ok(Math.abs(dag.countPoints(quarter, 8) / counts[0]! - counts[FILL_STEPS - 1]!) < 1e-6 * counts[0]! * counts[FILL_STEPS - 1]!, 'each kept cell recurses into the full grain pattern');
  assert.notEqual(quarter, full);
});
