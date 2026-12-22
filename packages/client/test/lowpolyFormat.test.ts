import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Vector3 } from 'three';
import { HUMAN_CLIPS } from '../models/bake/people.ts';
import { decode, encode } from '../src/cache/schema.ts';
import { ANIMATION, SKELETON, turnsToSteps, type Animation, type Skeleton } from '../src/lowpoly/animation.ts';
import { ModelBuilder } from '../models/kit/builder.ts';
import { decodeModel, encodeModel } from '../src/lowpoly/codec.ts';
import { colourOf, hueOf, lightnessOf, packColour, saturationOf, shade } from '../src/lowpoly/colour.ts';
import { HUMANOID } from '../models/body/figure.ts';
import { meshModel, PRIORITY_LIFT } from '../src/lowpoly/meshing.ts';
import { FACE_FLAT, FACE_GLOW, faceCountOf, UNITS_PER_TILE, vertexCountOf, type ModelData, type Point } from '../src/lowpoly/model.ts';
import { clipOf, jointMatrices, Pose, sampleClip } from '../src/lowpoly/pose.ts';

const plain = (model: ModelData) => Object.fromEntries(Object.entries(model).map(([key, values]) => [key, [...(values as ArrayLike<number>)]]));

function normalOf(model: ModelData, face: number): { readonly normal: Vector3; readonly centre: Vector3 } {
  const corner = (vertex: number) => new Vector3(model.x[vertex], model.y[vertex], model.z[vertex]);
  const a = corner(model.a[face]!);
  const b = corner(model.b[face]!);
  const c = corner(model.c[face]!);
  return { normal: b.clone().sub(a).cross(c.clone().sub(a)), centre: a.add(b).add(c).divideScalar(3) };
}

test('a colour packs hue, saturation and lightness into sixteen bits', () => {
  const colour = packColour(0.25, 0.5, 0.75);
  assert.ok(colour >= 0 && colour < 1 << 16);
  assert.equal(hueOf(colour), 0.25);
  assert.ok(Math.abs(saturationOf(colour) - 0.5) <= 1 / 30 + 1e-9);
  assert.ok(Math.abs(lightnessOf(colour) - 0.75) <= 1 / 126 + 1e-9);
  const red = colourOf('#ff0000');
  assert.equal(hueOf(red), 0);
  assert.equal(saturationOf(red), 1);
  assert.equal(lightnessOf(shade(red, 1)), 1);
  assert.equal(lightnessOf(shade(red, -1)), 0);
  assert.equal(hueOf(shade(red, -0.2)), hueOf(red));
});

test('a model comes back from its bytes unchanged', () => {
  const b = new ModelBuilder();
  b.box([-0.2, 0, -0.2], [0.2, 0.5, 0.2], { colour: colourOf('#806040'), priority: 2 });
  b.part(3, () => b.lathe({ profile: [[0.1, 0.5], [0.08, 0.7], [0, 0.8]], sides: 6, paint: { colour: colourOf('#40c0ff'), glow: true } }));
  b.part(5, () => b.box([0.3, 0, 0], [0.5, 0.1, 0.2], { colour: colourOf('#a0a0a0'), texture: 2, opacity: 0.5 }));
  const model = b.build();
  assert.ok(faceCountOf(model) > 20);
  assert.ok(model.flags.some((flags) => (flags & FACE_GLOW) !== 0));
  assert.ok(model.flags.some((flags) => (flags & FACE_FLAT) !== 0));
  assert.deepEqual(plain(decodeModel(encodeModel(model))), plain(model));
});

test('a facet faces the way it is told', () => {
  const triangle: Point[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]];
  for (const outward of [[0, 0, 1], [0, 0, -1]] as const) {
    const model = new ModelBuilder().facet(triangle, outward, { colour: 1 }).build();
    assert.equal(Math.sign(normalOf(model, 0).normal.z), outward[2]);
  }
});

function facesOutward(model: ModelData, middle: Vector3): void {
  for (let face = 0; face < faceCountOf(model); face++) {
    const { normal, centre } = normalOf(model, face);
    assert.ok(normal.dot(centre.sub(middle)) > 0, `face ${face} faces inward`);
  }
}

test('extrusions face outward whichever way their profile winds', () => {
  const square: readonly (readonly [number, number])[] = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]];
  facesOutward(new ModelBuilder().extrude({ profile: square, from: -0.3, to: 0.3, paint: { colour: 1 }, caps: { colour: 1 } }).build(), new Vector3());
  facesOutward(new ModelBuilder().extrude({ profile: [...square].reverse(), from: 0.3, to: -0.3, paint: { colour: 1 }, caps: { colour: 1 } }).build(), new Vector3());
});

const RING: readonly (readonly [number, number])[] = [[0, 0.3], [0.3, 0], [0, -0.3], [-0.3, 0]];
const ring = (height: number, scale = 1): Point[] => RING.map(([x, z]): Point => [x * scale, height, z * scale]);

test('a closed sheet faces outward, takes its paint and joint per row, and can leave a gap', () => {
  const model = new ModelBuilder()
    .sheet({ rows: [ring(0), ring(0.5, 1.2), ring(1)], closed: true, groups: [2, 3, [4, 4, 5, 5]], paint: (band, column) => (band === 1 && column === 0 ? null : { colour: 10 + band }) })
    .build();
  assert.equal(faceCountOf(model), 14);
  facesOutward(model, new Vector3(0, 64, 0));
  assert.deepEqual([...new Set(model.colour)].sort(), [10, 11]);
  assert.deepEqual([...model.group].sort(), [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 5, 5]);
  assert.throws(() => new ModelBuilder().sheet({ rows: [ring(0), ring(1).slice(1)], paint: { colour: 1 } }), /same number of points/);
});

test('a lined sheet carries its own reversed inside', () => {
  const rows: Point[][] = [[[-0.3, 0, 0.2], [0, 0, 0.3], [0.3, 0, 0.2]], [[-0.3, 1, 0.2], [0, 1, 0.3], [0.3, 1, 0.2]]];
  const model = new ModelBuilder().sheet({ rows, paint: { colour: 1 }, lining: { colour: 2 } }).build();
  const facing = (colour: number) => [...model.colour].flatMap((entry, face) => (entry === colour ? [Math.sign(normalOf(model, face).normal.z)] : []));
  assert.deepEqual(facing(1), [1, 1, 1, 1]);
  assert.deepEqual(facing(2), [-1, -1, -1, -1]);
});

test('mirrored halves share their middle seam and both face outward', () => {
  const half: Point[][] = [0, 1].map((y) => [[0, y, 0.3], [0.3, y, 0], [0, y, -0.3]]);
  const builder = new ModelBuilder();
  builder.mirror(() => builder.sheet({ rows: half, paint: { colour: 1 } }));
  const model = builder.build();
  assert.equal(vertexCountOf(model), 8);
  facesOutward(model, new Vector3(0, 64, 0));
});

test('raised faces that meet at an angle rise together, each by its full step', () => {
  const builder = new ModelBuilder();
  builder.mirror(() => builder.facet([[0, 0, 4], [8, 0, 0], [8, 8, 0], [0, 8, 4]], [0, 0, 1], { colour: 1, priority: 2 }));
  const model = builder.build();
  const { solid } = meshModel(model);
  assert.ok(solid);
  const places = new Map<string, Set<string>>();
  solid.source.forEach((vertex, corner) => {
    const rest = new Vector3(model.x[vertex], model.y[vertex], model.z[vertex]).divideScalar(UNITS_PER_TILE);
    const placed = new Vector3().fromArray(solid.restPosition, corner * 3);
    const outward = normalOf(model, Math.floor(corner / 3)).normal.normalize();
    assert.ok(Math.abs(placed.clone().sub(rest).dot(outward) - 2 * PRIORITY_LIFT) < 1e-6, `corner ${corner} stands off its own plane`);
    const key = rest.toArray().join();
    places.set(key, (places.get(key) ?? new Set()).add(placed.toArray().join()));
  });
  assert.equal(places.size, 6);
  assert.ok([...places.values()].every((found) => found.size === 1), 'a shared corner is lifted to one place');
});

test('skeletons and animations come back from their bytes', () => {
  assert.deepEqual(decode(SKELETON, encode(SKELETON, HUMANOID)), HUMANOID);
  for (const [name, build] of Object.entries(HUMAN_CLIPS)) {
    const animation = build();
    const back = decode(ANIMATION, encode(ANIMATION, animation));
    assert.equal(back.loop, animation.loop, name);
    assert.deepEqual(back.frames.map(({ duration }) => duration), animation.frames.map(({ duration }) => duration), name);
    animation.frames.forEach(({ joints }, index) => {
      for (const [joint, pose] of joints) assert.deepEqual(back.frames[index]!.joints.get(joint) ?? [0, 0, 0, 0, 0, 0], pose.map((value) => value + 0), `${name} frame ${index}`);
    });
  }
});

test('a pose turns each joint about its pivot after its parent', () => {
  const skeleton: Skeleton = { joints: [{ parent: -1, pivot: [0, 0, 0] }, { parent: 0, pivot: [128, 0, 0] }] };
  const animation: Animation = {
    loop: true,
    frames: [
      { duration: 100, joints: new Map([[1, [0, turnsToSteps(0.25), 0, 0, 0, 0] as const]]) },
      { duration: 100, joints: new Map([[0, [0, 0, 0, 0, 128, 0] as const], [1, [0, turnsToSteps(0.25), 0, 0, 0, 0] as const]]) },
    ],
  };
  const clip = clipOf(animation, skeleton);
  const at = (milliseconds: number): Matrix4[] => jointMatrices(skeleton, sampleClip(clip, milliseconds, new Pose(2)), []);
  const tip = new Vector3(2, 0, 0).applyMatrix4(at(100)[1]!);
  assert.ok(tip.distanceTo(new Vector3(1, 1, -1)) < 1e-6, `${tip.toArray()}`);
  assert.ok(Math.abs(new Vector3().applyMatrix4(at(50)[0]!).y - 0.5) < 1e-6);
});
