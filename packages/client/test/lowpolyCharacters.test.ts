import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHYSIQUES } from '@containment/shared';
import { Matrix4, Vector3 } from 'three';
import { builtPiece, HUMAN_CLIPS, PIECES } from '../models/bake/people.ts';
import { ModelBuilder } from '../models/kit/builder.ts';
import { decodeModel, encodeModel } from '../src/lowpoly/codec.ts';
import { mergeModels } from '../src/lowpoly/compose.ts';
import { HUMANOID, RIFLE_TILT } from '../models/body/figure.ts';
import { FRAMES } from '../models/body/frame.ts';
import { FIXED_COLOUR, GEAR_COLOUR, SLOT } from '../src/lowpoly/gearColours.ts';
import { GRIPS } from '../src/lowpoly/handling.ts';
import { ITEM_SLOTS } from '../src/lowpoly/itemTint.ts';
import { JOINT } from '../src/lowpoly/joints.ts';
import { bakeFormShade, formShadeOf, meshModel } from '../src/lowpoly/meshing.ts';
import { faceCountOf, UNITS_PER_TILE, vertexCountOf, type ModelData, type Point } from '../src/lowpoly/model.ts';
import { gripOf } from '../models/body/plating.ts';
import { clipOf, jointMatrices, Pose, sampleClip } from '../src/lowpoly/pose.ts';

function emptyModel(vertices: number): ModelData {
  return {
    x: new Int16Array(vertices),
    y: new Int16Array(vertices),
    z: new Int16Array(vertices),
    group: new Uint8Array(vertices),
    a: new Uint16Array(0),
    b: new Uint16Array(0),
    c: new Uint16Array(0),
    colour: new Uint16Array(0),
    flags: new Uint8Array(0),
    priority: new Uint8Array(0),
    opacity: new Uint8Array(0),
    texture: new Int16Array(0),
    mapping: new Int16Array(0),
    mapP: new Uint16Array(0),
    mapM: new Uint16Array(0),
    mapN: new Uint16Array(0),
  };
}

test('every placeholder colour is distinct, so a recolour only ever touches its own part', () => {
  const items = Object.entries(ITEM_SLOTS).flatMap(([part, slots]) => Object.entries(slots).map(([name, colour]) => [`${part} ${name}`, colour] as const));
  const placeholders = [...Object.entries(SLOT), ...Object.entries(GEAR_COLOUR), ...Object.entries(FIXED_COLOUR), ...items];
  const seen = new Map<number, string>();
  for (const [name, colour] of placeholders) {
    assert.ok(!seen.has(colour), `${name} packs to the same colour as ${seen.get(colour)}`);
    seen.set(colour, name);
  }
});

const worn = PIECES.flatMap((piece) => PHYSIQUES.map((physique) => ({ name: `${piece.key} (${physique})`, model: builtPiece(piece, physique) })));

test('everything people wear is built on the humanoid skeleton and survives the codec', () => {
  for (const { name, model } of worn) {
    assert.ok(faceCountOf(model) > 0, name);
    assert.ok(model.group.every((group) => group < HUMANOID.joints.length), `${name} has a vertex off the skeleton`);
    assert.deepEqual(decodeModel(encodeModel(model)), model, name);
  }
});

test('merging models offsets every index and refuses more vertices than a face can address', () => {
  const first = new ModelBuilder().box([0, 0, 0], [0.5, 0.5, 0.5], { colour: 1 }).build();
  const second = new ModelBuilder().box([1, 0, 0], [1.5, 0.5, 0.5], { colour: 2 }).build();
  const merged = mergeModels([first, second]);
  assert.equal(vertexCountOf(merged), vertexCountOf(first) + vertexCountOf(second));
  assert.equal(faceCountOf(merged), faceCountOf(first) + faceCountOf(second));
  const offset = vertexCountOf(first);
  for (let face = 0; face < faceCountOf(second); face++) {
    assert.equal(merged.a[faceCountOf(first) + face], second.a[face]! + offset);
    assert.equal(merged.colour[faceCountOf(first) + face], 2);
  }
  assert.throws(() => mergeModels([emptyModel(40000), emptyModel(40000)]), RangeError);
});

const CARD: Point[][] = [[[0, 0, 0], [0.5, 0, 0]], [[0, 1, 0], [0.5, 1, 0]]];
const NEXT_CARD: Point[][] = [[[0.5, 0, 0], [0.5, 0, -0.5]], [[0.5, 1, 0], [0.5, 1, -0.5]]];

test('parts that meet edge to edge are welded, so shading runs across the seam', () => {
  const card = (rows: Point[][], group: number) => new ModelBuilder().part(group, () => {}).sheet({ rows, groups: [group, group], paint: { colour: 1 } }).build();
  const merged = mergeModels([card(CARD, 1), card(NEXT_CARD, 3)]);
  assert.equal(vertexCountOf(merged), 6);
  assert.deepEqual([...merged.group].sort(), [1, 1, 1, 1, 3, 3]);
  const parts = ['bare torso', 'bare arms'].map((key) => builtPiece(PIECES.find((piece) => piece.key === key)!, 'male'));
  assert.ok(vertexCountOf(mergeModels(parts)) <= parts.reduce((sum, part) => sum + vertexCountOf(part), 0) - 12, 'both armholes are shared');
});

function closedVolumes(model: ModelData): number[] {
  const place = (vertex: number): string => `${model.x[vertex]},${model.y[vertex]},${model.z[vertex]}`;
  const parent = new Map<string, string>();
  const root = (at: string): string => {
    const above = parent.get(at) ?? at;
    if (above === at) return at;
    const top = root(above);
    parent.set(at, top);
    return top;
  };
  const faces = Array.from({ length: faceCountOf(model) }, (_, face) => [model.a[face]!, model.b[face]!, model.c[face]!] as const);
  for (const [a, b, c] of faces) {
    parent.set(root(place(a)), root(place(b)));
    parent.set(root(place(b)), root(place(c)));
  }
  const shapes = new Map<string, { volume: number; readonly edges: Map<string, number> }>();
  for (const corners of faces) {
    const key = root(place(corners[0]));
    const shape = shapes.get(key) ?? { volume: 0, edges: new Map<string, number>() };
    shapes.set(key, shape);
    const [a, b, c] = corners.map((vertex) => new Vector3(model.x[vertex], model.y[vertex], model.z[vertex])) as [Vector3, Vector3, Vector3];
    shape.volume += a.dot(b.cross(c));
    corners.forEach((from, index) => {
      const [start, end] = [place(from), place(corners[(index + 1) % 3]!)];
      const [edge, way] = start < end ? [`${start}|${end}`, 1] : [`${end}|${start}`, -1];
      shape.edges.set(edge, (shape.edges.get(edge) ?? 0) + way);
    });
  }
  return [...shapes.values()].filter((shape) => [...shape.edges.values()].every((balance) => balance === 0)).map((shape) => shape.volume);
}

test('no closed shape in anything people wear is inside out', () => {
  let closed = 0;
  for (const { name, model } of worn) {
    const volumes = closedVolumes(model);
    closed += volumes.length;
    assert.ok(volumes.every((volume) => volume >= 0), `${name} has a shape that shows its inside`);
  }
  assert.ok(closed >= 40, `${closed} closed shapes were checked`);
  for (const name of ['held maul plasteel (male)', 'held rifle plasteel (male)']) {
    const { model } = worn.find((sample) => sample.name === name)!;
    assert.ok(closedVolumes(model).some((volume) => volume > 0), `${name} is solid`);
    assert.ok(closedVolumes({ ...model, b: model.c, c: model.b }).some((volume) => volume < 0), `${name} would be caught inside out`);
  }
});

function framesOf(name: string): (readonly Matrix4[])[] {
  const clip = clipOf(HUMAN_CLIPS[name]!(), HUMANOID);
  return Array.from({ length: 24 }, (_, step) => jointMatrices(HUMANOID, sampleClip(clip, (step / 24) * clip.length, new Pose(HUMANOID.joints.length)), []));
}

test('both hands stay on a two-handed weapon through every frame', () => {
  for (const [grip, tilt, lift] of [['heavy', 0, 0], ['rifle', RIFLE_TILT, 5]] as const) {
    for (const physique of PHYSIQUES) {
      const [x, y, z] = gripOf(FRAMES[physique]);
      const start = new Vector3(x, y + Math.cos(tilt) * lift, z + Math.sin(tilt) * lift);
      const end = start.clone().add(new Vector3(0, -Math.sin(tilt), Math.cos(tilt)));
      for (const name of [`idle ${grip}`, `walk ${grip}`]) {
        for (const joints of framesOf(name)) {
          const inWorld = (point: Vector3, joint: number): Vector3 => point.clone().divideScalar(UNITS_PER_TILE).applyMatrix4(joints[joint]!).multiplyScalar(UNITS_PER_TILE);
          const from = inWorld(start, JOINT.handR);
          const along = inWorld(end, JOINT.handR).sub(from).normalize();
          const reach = inWorld(new Vector3(-x, y, z), JOINT.handL).sub(from);
          const off = reach.addScaledVector(along, -reach.dot(along)).length();
          assert.ok(off <= 5, `the ${physique} body lets go by ${off.toFixed(1)} units in ${name}`);
        }
      }
    }
  }
});

test('a foot is on the ground in every frame, and none sinks into it', () => {
  const shoes = worn.filter(({ name }) => /^(bare feet|runners|bulwark mag-boots|skirmisher treads|adept boots|linemans-treads|luggage-wheels) /.test(name));
  assert.equal(shoes.length, 44);
  for (const { name, model } of shoes) {
    for (const grip of GRIPS) for (const clip of [`idle ${grip}`, `walk ${grip}`]) {
      for (const joints of framesOf(clip)) {
        const lowest = model.x.reduce((low, x, vertex) => Math.min(low, new Vector3(x, model.y[vertex], model.z[vertex]).divideScalar(UNITS_PER_TILE).applyMatrix4(joints[model.group[vertex]!]!).y * UNITS_PER_TILE), Infinity);
        assert.ok(Math.abs(lowest) <= 2.5, `${name} is ${lowest.toFixed(1)} units off the ground in ${clip}`);
      }
    }
  }
});

test('form shading lights the top of a part in the pose it stands in', () => {
  const model = new ModelBuilder().box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5], { colour: SLOT.skin }).build();
  const topOf = (poses: readonly Matrix4[]): number => {
    const mesh = meshModel(model);
    bakeFormShade(mesh, model, poses);
    const { geometry, restNormal } = mesh.solid!;
    const corner = restNormal.findIndex((value, index) => index % 3 === 1 && value > 0.9);
    return geometry.getAttribute('color').getX((corner - 1) / 3);
  };
  assert.ok(formShadeOf(0, 1, 0) > formShadeOf(0, 0, -1) && formShadeOf(0, 0, -1) >= formShadeOf(0, -1, 0));
  assert.ok(topOf([]) > topOf([new Matrix4().makeRotationX(Math.PI)]));
});
