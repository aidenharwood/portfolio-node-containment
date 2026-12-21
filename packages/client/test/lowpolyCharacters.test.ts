import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT } from '@containment/shared';
import { FIXED_COLOUR, GEAR_COLOUR, GEAR_DEFINITIONS, GEAR_MODELS, GEAR_SETS } from '../src/lowpoly/armour.ts';
import { HUMANOID, KIT_SAMPLES, SLOT } from '../src/lowpoly/body.ts';
import { ModelBuilder } from '../src/lowpoly/builder.ts';
import { APPEARANCE, APPEARANCES } from '../src/lowpoly/cast.ts';
import { decodeModel, encodeModel } from '../src/lowpoly/codec.ts';
import { composeAppearance, mergeModels, outfitOf } from '../src/lowpoly/compose.ts';
import { loadPack, objectModel, packSamples, type LoadedContent } from '../src/lowpoly/content.ts';
import { faceCountOf, vertexCountOf, type ModelData } from '../src/lowpoly/model.ts';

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
  for (const sample of [...KIT_SAMPLES, ...GEAR_MODELS]) {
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

test('worn gear hides the body kits it covers', async () => {
  const wardrobe = await content();
  const slots = (id: number) => outfitOf(wardrobe, appearanceOf(id)).kits.map((kit) => kit.slot);
  assert.deepEqual(slots(APPEARANCE.bulwarkPlasteel), []);
  assert.deepEqual(slots(APPEARANCE.skirmisherFerro), ['jaw', 'head']);
  assert.deepEqual(slots(APPEARANCE.adeptDuralloy), ['head']);
  assert.deepEqual(slots(APPEARANCE.courier), ['head', 'hair', 'jaw', 'torso', 'arms', 'hands', 'legs', 'feet']);
  assert.equal(outfitOf(wardrobe, appearanceOf(APPEARANCE.courier)).gear.length, 0);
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
    assert.ok(faceCountOf(model) <= 4000, `${appearance.name} stays within the character budget`);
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
