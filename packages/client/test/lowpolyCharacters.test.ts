import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT } from '@containment/shared';
import { Matrix4, Vector3 } from 'three';
import { posesByGroup, sampleAnimation } from '../src/lowpoly/animation.ts';
import { GEAR_DEFINITIONS, GEAR_MODELS, GEAR_SETS } from '../src/lowpoly/armour.ts';
import { KIT, KIT_SAMPLES, SLOT } from '../src/lowpoly/body.ts';
import { ModelBuilder, type Point } from '../src/lowpoly/builder.ts';
import { APPEARANCE, APPEARANCES } from '../src/lowpoly/cast.ts';
import { decodeModel, encodeModel } from '../src/lowpoly/codec.ts';
import { composeAppearance, mergeModels, outfitOf } from '../src/lowpoly/compose.ts';
import { loadPack, objectModel, packSamples, type LoadedContent } from '../src/lowpoly/content.ts';
import { FRAMES, JOINT } from '../src/lowpoly/frame.ts';
import { bakeFormShade, formShadeOf, meshModel } from '../src/lowpoly/meshing.ts';
import { faceCountOf, UNITS_PER_TILE, vertexCountOf, type ModelData } from '../src/lowpoly/model.ts';
import { FIXED_COLOUR, GEAR_COLOUR, gripOf } from '../src/lowpoly/plating.ts';
import { HUMANOID, RIFLE_TILT } from '../src/lowpoly/figure.ts';
import { ANIMATION } from '../src/lowpoly/stance.ts';
import { GARMENT_MODELS } from '../src/lowpoly/streetwear.ts';

let loaded: Promise<LoadedContent> | undefined;
const content = (): Promise<LoadedContent> => (loaded ??= packSamples().then(loadPack));

const appearanceOf = (id: number) => {
  const appearance = APPEARANCES.find((entry) => entry.id === id);
  assert.ok(appearance, `appearance ${id}`);
  return appearance;
};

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
  const placeholders = [...Object.entries(SLOT), ...Object.entries(GEAR_COLOUR), ...Object.entries(FIXED_COLOUR)];
  const seen = new Map<number, string>();
  for (const [name, colour] of placeholders) {
    assert.ok(!seen.has(colour), `${name} packs to the same colour as ${seen.get(colour)}`);
    seen.set(colour, name);
  }
});

test('every kit and gear model builds on the humanoid skeleton and survives the codec', () => {
  const joints = HUMANOID.joints.flatMap((joint) => joint.groups);
  for (const sample of [...KIT_SAMPLES, ...GEAR_MODELS, ...GARMENT_MODELS]) {
    const model = sample.build();
    assert.ok(faceCountOf(model) > 0, sample.name);
    assert.ok([...model.group].every((group) => joints.includes(group)), `${sample.name} has a vertex off the skeleton`);
    const back = decodeModel(encodeModel(model));
    assert.deepEqual([...back.x, ...back.y, ...back.z], [...model.x, ...model.y, ...model.z], sample.name);
    assert.deepEqual([...back.colour], [...model.colour], sample.name);
  }
});

test('gear takes its names and slots from the item catalogue', () => {
  const items = [...GAME_CONTENT.items.values()];
  for (const gear of GEAR_DEFINITIONS) {
    const item = items.find((entry) => entry.name === gear.name);
    assert.ok(item?.equipment, `${gear.name} is a catalogue item`);
    assert.equal(item.equipment.slot, gear.slot, gear.name);
  }
  assert.ok(GEAR_SETS.length > 0 && GEAR_SETS.every((set) => set.gear.length === 7), 'every set dresses all seven gear slots');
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
  const kit = (id: number) => KIT_SAMPLES.find((sample) => sample.id === id)!.build();
  const parts = [kit(KIT.teeMale), kit(KIT.shortSleevesMale)];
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

test('no closed shape in a kit or gear model is inside out', () => {
  let closed = 0;
  for (const sample of [...KIT_SAMPLES, ...GEAR_MODELS, ...GARMENT_MODELS]) {
    const volumes = closedVolumes(sample.build());
    closed += volumes.length;
    assert.ok(volumes.every((volume) => volume >= 0), `${sample.name} has a shape that shows its inside`);
  }
  assert.ok(closed >= 40, `${closed} closed shapes were checked`);
  for (const name of ['power hammer (male)', 'rail rifle (male)']) {
    const model = GEAR_MODELS.find((sample) => sample.name === name)!.build();
    assert.ok(closedVolumes(model).some((volume) => volume > 0), `${name} is solid`);
    assert.ok(closedVolumes({ ...model, b: model.c, c: model.b }).some((volume) => volume < 0), `${name} would be caught inside out`);
  }
});

function framesOf(wardrobe: LoadedContent, id: number): (readonly (Matrix4 | null | undefined)[])[] {
  const animation = wardrobe.animations.get(id)!;
  const skeleton = wardrobe.skeletons.get(animation.skeleton)!;
  const length = animation.frames.reduce((sum, frame) => sum + frame.duration, 0);
  return Array.from({ length: 24 }, (_, step) => {
    const joints: Matrix4[] = [];
    sampleAnimation(animation, skeleton, (step / 24) * length, joints);
    return posesByGroup(skeleton, joints);
  });
}

test('both hands stay on a two-handed weapon through every frame', async () => {
  const wardrobe = await content();
  const holds = [
    [APPEARANCE.bulwarkPlasteel, 0, 0],
    [APPEARANCE.bulwarkSinter, 0, 0],
    [APPEARANCE.skirmisherFerro, RIFLE_TILT, 5],
    [APPEARANCE.skirmisherVault, RIFLE_TILT, 5],
  ] as const;
  for (const [id, tilt, lift] of holds) {
    const appearance = appearanceOf(id);
    const [x, y, z] = gripOf(FRAMES[appearance.female ? 'female' : 'male']);
    const start = new Vector3(x, y + Math.cos(tilt) * lift, z + Math.sin(tilt) * lift);
    const end = start.clone().add(new Vector3(0, -Math.sin(tilt), Math.cos(tilt)));
    for (const animation of [appearance.idle, appearance.walk]) {
      for (const poses of framesOf(wardrobe, animation)) {
        const inWorld = (point: Vector3, joint: number): Vector3 => point.clone().divideScalar(UNITS_PER_TILE).applyMatrix4(poses[joint]!).multiplyScalar(UNITS_PER_TILE);
        const from = inWorld(start, JOINT.handR);
        const along = inWorld(end, JOINT.handR).sub(from).normalize();
        const reach = inWorld(new Vector3(-x, y, z), JOINT.handL).sub(from);
        const off = reach.addScaledVector(along, -reach.dot(along)).length();
        assert.ok(off <= 5, `${appearance.name} lets go by ${off.toFixed(1)} units in animation ${animation}`);
      }
    }
  }
});

test('a foot is on the ground in every frame, and none sinks into it', async () => {
  const wardrobe = await content();
  for (const appearance of APPEARANCES) {
    const model = composeAppearance(wardrobe, appearance);
    const feet = [...model.group].flatMap((group, vertex) => (group === JOINT.footL || group === JOINT.footR ? [vertex] : []));
    for (const animation of [appearance.idle, appearance.walk]) {
      for (const poses of framesOf(wardrobe, animation)) {
        const heights = feet.map((vertex) => new Vector3(model.x[vertex], model.y[vertex], model.z[vertex]).divideScalar(UNITS_PER_TILE).applyMatrix4(poses[model.group[vertex]!]!).y * UNITS_PER_TILE);
        const lowest = Math.min(...heights);
        assert.ok(Math.abs(lowest) <= 2.5, `${appearance.name} is ${lowest.toFixed(1)} units off the ground in animation ${animation}`);
      }
    }
  }
  assert.equal(new Set(Object.values(ANIMATION)).size, wardrobe.animations.size);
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

test('worn gear hides the body kits it covers', async () => {
  const wardrobe = await content();
  const slots = (id: number, gear = appearanceOf(id).gear) => outfitOf(wardrobe, { ...appearanceOf(id), gear }).kits.map((kit) => kit.slot);
  assert.deepEqual(slots(APPEARANCE.bulwarkPlasteel), []);
  assert.deepEqual(slots(APPEARANCE.skirmisherFerro), ['head']);
  assert.deepEqual(slots(APPEARANCE.adeptDuralloy), ['head']);
  assert.deepEqual(slots(APPEARANCE.courier), ['head', 'hair', 'jaw', 'hands', 'legs']);
  assert.deepEqual(slots(APPEARANCE.courier, []), ['head', 'hair', 'jaw', 'torso', 'arms', 'hands', 'legs', 'feet']);
});

test('a composed character wears its appearance colours instead of the placeholders', async () => {
  const wardrobe = await content();
  for (const appearance of APPEARANCES) {
    const model = composeAppearance(wardrobe, appearance);
    const colours = new Set(model.colour);
    const gear = outfitOf(wardrobe, appearance).gear;
    const swaps = [...appearance.colours, ...gear.flatMap((piece) => piece.recolour ?? [])];
    const targets = new Set(swaps.map(([, to]) => to));
    for (const [from] of swaps) if (!targets.has(from)) assert.ok(!colours.has(from), `${appearance.name} still shows placeholder ${from}`);
    assert.ok(faceCountOf(model) <= (gear.length > 0 ? 3100 : 1300), `${appearance.name} stays within the character budget`);
  }
});

test('the sample pack loads, and every object and appearance resolves to a model and its animations', async () => {
  const loadedContent = await content();
  for (const object of loadedContent.objects.values()) assert.ok(objectModel(loadedContent, object), object.name);
  for (const appearance of APPEARANCES) {
    for (const id of [appearance.idle, appearance.walk]) {
      const animation = loadedContent.animations.get(id);
      assert.ok(animation, `${appearance.name} animation ${id}`);
      assert.ok(loadedContent.skeletons.get(animation.skeleton), `${appearance.name} skeleton`);
    }
  }
});
