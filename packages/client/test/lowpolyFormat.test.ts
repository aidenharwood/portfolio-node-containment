import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Vector3 } from 'three';
import { decodeAnimation, decodeSkeleton, encodeAnimation, encodeSkeleton, posesByGroup, sampleAnimation, turnsToSteps, type Animation, type Skeleton } from '../src/lowpoly/animation.ts';
import { GEAR_DEFINITIONS } from '../src/lowpoly/armour.ts';
import { ANIMATION_SAMPLES, HUMANOID, KIT_DEFINITIONS } from '../src/lowpoly/body.ts';
import { ModelBuilder, type Point } from '../src/lowpoly/builder.ts';
import { APPEARANCES } from '../src/lowpoly/cast.ts';
import { decodeModel, encodeModel } from '../src/lowpoly/codec.ts';
import { colourOf, hueOf, lightnessOf, packColour, saturationOf, shade } from '../src/lowpoly/colour.ts';
import { decodeAppearances, decodeGear, decodeKits, decodeObjects, decodeSurfaces, encodeAppearances, encodeGear, encodeKits, encodeObjects, encodeSurfaces } from '../src/lowpoly/config.ts';
import { faceCountOf, FACE_FLAT, FACE_GLOW, type ModelData } from '../src/lowpoly/model.ts';
import { changedGroups, Pack, PackWriter } from '../src/lowpoly/pack.ts';
import { SAMPLE_GROUNDS, SAMPLE_OBJECTS, SAMPLE_TEXTURES, sampleTerrain } from '../src/lowpoly/samples.ts';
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

test('lofts and extrusions face outward whichever way their profile winds', () => {
  const loft = new ModelBuilder().loft({ sides: 8, rings: [{ at: 0, across: 0.2, deep: 0.3 }, { at: 0.5, across: 0.25, deep: 0.2 }, { at: 1, across: 0.1, deep: 0.1 }], paint: { colour: 1 }, start: { colour: 1 }, end: { colour: 1 } }).build();
  const square: readonly (readonly [number, number])[] = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]];
  const forward = new ModelBuilder().extrude({ profile: square, from: -0.3, to: 0.3, paint: { colour: 1 }, caps: { colour: 1 } }).build();
  const backward = new ModelBuilder().extrude({ profile: [...square].reverse(), from: 0.3, to: -0.3, paint: { colour: 1 }, caps: { colour: 1 } }).build();
  for (const [model, middle] of [[loft, new Vector3(0, 64, 0)], [forward, new Vector3()], [backward, new Vector3()]] as const) {
    for (let face = 0; face < faceCountOf(model); face++) {
      const { normal, centre } = normalOf(model, face);
      assert.ok(normal.dot(centre.sub(middle)) > 0, `face ${face} faces inward`);
    }
  }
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
  const square = sampleTerrain();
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
  for (const texture of SAMPLE_TEXTURES) {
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
