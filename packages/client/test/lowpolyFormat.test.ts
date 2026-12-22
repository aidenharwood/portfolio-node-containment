import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Vector3 } from 'three';
import { decodeAnimation, decodeSkeleton, encodeAnimation, encodeSkeleton, posesByGroup, sampleAnimation, turnsToSteps, type Animation, type Skeleton } from '../src/lowpoly/animation.ts';
import { GEAR_DEFINITIONS } from '../src/lowpoly/armour.ts';
import { KIT_DEFINITIONS } from '../src/lowpoly/body.ts';
import { ModelBuilder, type Point } from '../src/lowpoly/builder.ts';
import { APPEARANCES } from '../src/lowpoly/cast.ts';
import { decodeModel, encodeModel } from '../src/lowpoly/codec.ts';
import { colourOf, hueOf, lightnessOf, packColour, saturationOf, shade } from '../src/lowpoly/colour.ts';
import { decodeAppearances, decodeGear, decodeKits, decodeObjects, decodeSurfaces, encodeAppearances, encodeGear, encodeKits, encodeObjects, encodeSurfaces } from '../src/lowpoly/config.ts';
import { meshModel, PRIORITY_LIFT } from '../src/lowpoly/meshing.ts';
import { faceCountOf, FACE_FLAT, FACE_GLOW, UNITS_PER_TILE, vertexCountOf, type ModelData } from '../src/lowpoly/model.ts';
import { changedGroups, Pack, PackWriter } from '../src/lowpoly/pack.ts';
import { streetTerrain } from '../src/lowpoly/places.ts';
import { SAMPLE_GROUNDS, SAMPLE_OBJECTS } from '../src/lowpoly/samples.ts';
import { SURFACES } from '../src/lowpoly/surfaces.ts';
import { HUMANOID } from '../src/lowpoly/figure.ts';
import { ANIMATION_SAMPLES } from '../src/lowpoly/stance.ts';
import { decodeTerrain, encodeTerrain, shapeForCorners } from '../src/lowpoly/terrain.ts';
import { decodeTexture, encodeTexture } from '../src/lowpoly/textures.ts';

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

test('a pack serves each group, refuses a corrupted one and names what changed', async () => {
  const bytes = await new PackWriter().add(0, 1, 'one', new Uint8Array([1, 2, 3])).add(0, 5, 'five', new Uint8Array(200).fill(7)).add(3, 0, 'tail', new Uint8Array([9])).build();
  const pack = new Pack(bytes);
  assert.deepEqual([...(await pack.read(0, 5))], new Array(200).fill(7));
  assert.equal(pack.entryNamed(0, 'five')?.id, 5);
  await assert.rejects(pack.read(0, 2), /no group 2/);
  const broken = bytes.slice();
  broken[broken.length - 1] ^= 0xff;
  await assert.rejects(new Pack(broken).read(3, 0), /CRC/);
  const next = new Pack(await new PackWriter().add(0, 1, 'one', new Uint8Array([1, 2, 3])).add(0, 5, 'five', new Uint8Array(200).fill(8)).add(0, 9, 'nine', new Uint8Array([4])).build());
  assert.deepEqual(changedGroups(pack.indices.get(0), next.indices.get(0)!), [5, 9]);
  assert.deepEqual(changedGroups(undefined, next.indices.get(0)!), [1, 5, 9]);
});

test('a terrain square comes back from its bytes with its objects in reading order', () => {
  const square = streetTerrain();
  const back = decodeTerrain(encodeTerrain(square));
  assert.equal(back.size, square.size);
  assert.deepEqual([...back.heights], [...square.heights]);
  assert.deepEqual([...back.ground], [...square.ground]);
  assert.deepEqual([...back.overlay], [...square.overlay]);
  assert.deepEqual([...back.shape], [...square.shape]);
  assert.deepEqual(back.objects, [...square.objects].sort((left, right) => left.z - right.z || left.x - right.x));
});

test('the corners a surface covers pick the tile shape that edges it', () => {
  assert.equal(shapeForCorners(0), null);
  assert.deepEqual(shapeForCorners(0b1111), { shape: 'full', rotation: 0 });
  assert.deepEqual(shapeForCorners(0b0100), { shape: 'corner', rotation: 2 });
  assert.deepEqual(shapeForCorners(0b1110), { shape: 'chamfer', rotation: 2 });
  assert.deepEqual(shapeForCorners(0b1110, 'diagonal'), { shape: 'diagonal', rotation: 2 });
  assert.deepEqual(shapeForCorners(0b0011), { shape: 'half', rotation: 0 });
  assert.deepEqual(shapeForCorners(0b0110), { shape: 'half', rotation: 1 });
  assert.deepEqual(shapeForCorners(0b1001), { shape: 'half', rotation: 3 });
  assert.deepEqual(shapeForCorners(0b0101), { shape: 'full', rotation: 0 });
});

test('config records come back from their bytes', () => {
  assert.deepEqual(decodeKits(encodeKits(KIT_DEFINITIONS)), KIT_DEFINITIONS);
  assert.deepEqual(decodeGear(encodeGear(GEAR_DEFINITIONS)), GEAR_DEFINITIONS);
  assert.deepEqual(decodeAppearances(encodeAppearances(APPEARANCES)), APPEARANCES);
  const surfaces = encodeSurfaces(SAMPLE_GROUNDS);
  assert.deepEqual(encodeSurfaces(decodeSurfaces(surfaces)), surfaces);
  const objects = encodeObjects(SAMPLE_OBJECTS);
  assert.deepEqual(encodeObjects(decodeObjects(objects)), objects);
  assert.deepEqual(decodeObjects(objects).map((object) => object.name), SAMPLE_OBJECTS.map((object) => object.name));
  for (const texture of SURFACES) {
    const bytes = encodeTexture(texture);
    assert.deepEqual(encodeTexture(decodeTexture(bytes)), bytes, texture.name);
  }
});

test('skeletons and animations come back from their bytes', () => {
  assert.deepEqual(decodeSkeleton(encodeSkeleton(HUMANOID)), HUMANOID);
  for (const sample of ANIMATION_SAMPLES) {
    const animation = sample.build();
    const bytes = encodeAnimation(animation);
    const back = decodeAnimation(bytes);
    assert.deepEqual(encodeAnimation(back), bytes, sample.name);
    assert.deepEqual(back.frames.map((frame) => frame.duration), animation.frames.map((frame) => frame.duration));
  }
});

test('a pose turns each joint about its pivot after its parent', () => {
  const skeleton: Skeleton = {
    joints: [
      { parent: -1, pivot: [0, 0, 0], groups: [0] },
      { parent: 0, pivot: [128, 0, 0], groups: [1, 2] },
    ],
  };
  const animation: Animation = {
    skeleton: 0,
    loop: true,
    frames: [
      { duration: 100, joints: new Map([[1, [0, turnsToSteps(0.25), 0, 0, 0, 0] as const]]) },
      { duration: 100, joints: new Map([[0, [0, 0, 0, 0, 128, 0] as const], [1, [0, turnsToSteps(0.25), 0, 0, 0, 0] as const]]) },
    ],
  };
  const joints: Matrix4[] = [];
  sampleAnimation(animation, skeleton, 100, joints);
  const tip = new Vector3(2, 0, 0).applyMatrix4(joints[1]!);
  assert.ok(tip.distanceTo(new Vector3(1, 1, -1)) < 1e-6, `${tip.toArray()}`);
  sampleAnimation(animation, skeleton, 50, joints);
  assert.ok(Math.abs(new Vector3().applyMatrix4(joints[0]!).y - 0.5) < 1e-6);
  const poses = posesByGroup(skeleton, joints);
  assert.equal(poses[2], joints[1]);
  assert.equal(poses[0], joints[0]);
});
