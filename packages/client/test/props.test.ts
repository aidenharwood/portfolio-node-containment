import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, MEGASTRUCTURE_DROP, objectFootprintSize, STOREY_STEPS, type WorldObjectDefinition, type WorldObjectModel } from '@containment/shared';
import { Object3D } from 'three';
import { faceCountOf, UNITS_PER_TILE, type ModelData } from '../src/lowpoly/model.ts';
import { PROPS } from '../src/lowpoly/props/index.ts';
import type { Prop, PropDesign, PropPart } from '../src/lowpoly/props/kit.ts';
import { outlineOf, propGlow, propHeight } from '../src/lowpoly/props/outline.ts';
import { GROWTH } from '../src/lowpoly/props/growth.ts';
import { farPropKindOf } from '../src/render/far/farProps.ts';
import { meshObject, propMeshes } from '../src/render/world/objectMeshes.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';
import { hitsBetween } from './support/rays.ts';

const VARIANTS = 8;
const OVERHANG = 0.4;
const FACES_PER_TILE = 230;
const FACES_AT_LEAST = 1400;

const DESIGNS = Object.entries(PROPS) as [WorldObjectModel, PropDesign][];
const variantsOf = (design: PropDesign): Prop[] => Array.from({ length: VARIANTS }, (_, variant) => design(variant));
const definitionsOf = (model: WorldObjectModel): WorldObjectDefinition[] => [...GAME_CONTENT.worldObjects.values()].filter((object) => object.model === model);
const facesIn = ({ base, parts }: Prop): number => [base, ...parts.map((part) => part.model)].reduce((total, model) => total + faceCountOf(model), 0);
const signature = (model: ModelData): string => [model.x, model.y, model.z, model.colour].map((lane) => lane.join(' ')).join('|');

function posed({ animate }: PropPart, time: number, used: boolean, part = new Object3D()): Object3D {
  animate(part, time, 0, used);
  return part;
}

const OVERHEAD: ReadonlySet<WorldObjectModel> = new Set<WorldObjectModel>(['maglevSpan', 'maglevSpanEnd', 'siphonPipe', 'ribArch', 'ringArch', 'uplinkCable']);
const FOUNDATIONS: ReadonlySet<WorldObjectModel> = new Set<WorldObjectModel>(['maglevPylon', 'siphonTrestle', 'ribFoot', 'ribArch', 'ringFoot', 'ringArch', 'uplinkDish']);
const DECK_DEPTH = 1.5;
const SINK = 0.04;
const FENCE_LINE = [-1.26, -0.7] as const;

function depthAllowed({ model, deck, opensFloor }: WorldObjectDefinition): number {
  if (opensFloor) return STOREY_STEPS * STEP_HEIGHT + SINK;
  if (FOUNDATIONS.has(model)) return MEGASTRUCTURE_DROP * STEP_HEIGHT + SINK;
  return deck ? DECK_DEPTH + SINK : SINK;
}

const lowest = ({ base }: ReturnType<typeof meshObject>['meshes']): number => Math.min(...[base.solid, base.emissive, base.glass].map((geometry) => geometry?.boundingBox?.min.y ?? 0));

test('every design belongs to an object that can be placed', () => {
  for (const [model] of DESIGNS) assert.ok(model === 'placeholder' || definitionsOf(model).length > 0, `${model} is not used`);
});

test('every prop stands on the ground inside its own tiles, in all of its variants', () => {
  for (const [model, design] of DESIGNS) {
    const definitions = definitionsOf(model);
    for (let variant = 0; variant < VARIANTS; variant++) {
      const { facts, meshes } = meshObject(model, variant);
      const label = `${model} variant ${variant}`;
      for (const definition of definitions) {
        const [scale, { width, height }] = [definition.modelScale ?? 1, objectFootprintSize(definition, 'south')];
        assert.ok(lowest(meshes) * scale >= -depthAllowed(definition), `${label} reaches ${lowest(meshes) * scale} below the ground as ${definition.id}`);
        assert.ok(facesIn(design(variant)) <= FACES_AT_LEAST + FACES_PER_TILE * width * height, `${label} is over its triangle budget`);
        if (definition.furnishing?.mount === 'wall' || OVERHEAD.has(model)) continue;
        const { footing } = facts;
        assert.ok(footing || !meshes.base.solid, `${label} floats above the ground`);
        if (!footing) continue;
        assert.ok(Math.max(-footing.min[0], footing.max[0]) * scale <= width / 2 + OVERHANG, `${label} is too wide for ${definition.id}`);
        assert.ok(Math.max(-footing.min[1], footing.max[1]) * scale <= height / 2 + OVERHANG, `${label} is too deep for ${definition.id}`);
      }
    }
  }
});

test('whatever hangs on a wall reaches the wall behind its tile and no further', () => {
  for (const [model] of DESIGNS) {
    const hung = definitionsOf(model).filter(({ furnishing }) => furnishing?.mount === 'wall');
    if (hung.length === 0) continue;
    for (let variant = 0; variant < VARIANTS; variant++) {
      const { facts, meshes: { base } } = meshObject(model, variant);
      if (facts.footing) continue;
      const back = Math.min(...[base.solid, base.emissive, base.glass].map((geometry) => geometry?.boundingBox?.min.z ?? 0));
      for (const definition of hung) {
        const wall = -objectFootprintSize(definition, 'south').height / 2;
        const [furthest, nearest] = model === 'razorWire' ? FENCE_LINE : [wall - SINK, wall + SINK];
        assert.ok(back >= furthest && back <= nearest, `${model} variant ${variant} stops at ${back} as ${definition.id}`);
      }
    }
  }
});

test('trees, rocks and scrap differ from one placement to the next, and flowers stay low enough to walk through', () => {
  for (const [model, design] of Object.entries(GROWTH) as [WorldObjectModel, PropDesign][]) {
    const built = variantsOf(design);
    assert.ok(new Set(built.map(({ base }) => signature(base))).size >= 4, `${model} looks the same everywhere`);
    for (const prop of built) {
      if (!definitionsOf(model).every((definition) => definition.blocksMovement)) assert.ok(propHeight(prop) <= 0.9, `${model} is ${propHeight(prop)} tall`);
      if (['broadleafTree', 'birchTree', 'windbentPine', 'deadTree', 'orchardTree'].includes(model)) assert.ok(propHeight(prop) >= 1.75, `${model} is only ${propHeight(prop)} tall`);
    }
  }
});

test('a variant always builds the same shape, and the pieces placed most often differ from each other', () => {
  for (const model of ['tenement', 'hotBunks', 'podCourt', 'uplinkTower', 'wardPod', 'barricade', 'scrapPile', 'scrapHeap', 'trashBags', 'magnetCrane', 'windpump', 'headframe', 'gantryCrane'] as const) {
    const design = PROPS[model];
    assert.equal(signature(design(3).base), signature(design(3).base), model);
    assert.ok(new Set(variantsOf(design).map(({ base }) => signature(base))).size >= 3, `${model} looks the same everywhere`);
  }
});

test('every moving part stays near its prop, before and after it is used', () => {
  for (const [model, design] of DESIGNS) {
    const { base, parts } = design(1);
    const reach = Math.max(...[base.x, base.y, base.z].flatMap((lane) => lane.reduce((most, value) => Math.max(most, Math.abs(value)), 0))) / UNITS_PER_TILE + 1.5;
    for (const part of parts) {
      const shape = new Object3D();
      for (const used of [false, true]) for (const time of [0, 0.4, 1.7, 9.3, 61]) {
        posed(part, used ? 100 + time : time, used, shape);
        const lanes = [...shape.position.toArray(), ...shape.quaternion.toArray(), ...shape.scale.toArray()];
        assert.ok(lanes.every(Number.isFinite), `${model} moves to nowhere`);
        assert.ok(shape.position.length() <= reach * Math.SQRT2, `${model} loses a part`);
      }
    }
  }
});

test('a W1 valve burns red until it is closed', () => {
  const shown = (used: boolean) => PROPS.meridianValve(0).parts.map((part) => [0.1, 0.5, 0.9, 1.3].some((time) => posed(part, time, used).visible));
  const [open, closed] = [shown(false), shown(true)];
  assert.ok(open.some((visible, part) => visible && !closed[part]), 'nothing goes out when the valve is closed');
});

test('the echo appears in the vault and both halves of the lock meet once it is re-contained', () => {
  const { parts } = PROPS.stillwaterVault(0);
  const hidden = parts.filter((part) => !posed(part, 1, false).visible && posed(part, 1, true).visible);
  assert.equal(hidden.length, 3);
  const locks = hidden.filter((part) => {
    const shape = posed(part, 1, false);
    return Math.abs(posed(part, 1.1, true, shape).position.x) > 0.01;
  });
  assert.equal(locks.length, 2);
  for (const lock of locks) {
    const shape = posed(lock, 1, false);
    assert.equal(posed(lock, 6, true, shape).position.x, 0);
    assert.equal(posed(lock, 0, true).position.x, 0, 'a returning recruit finds the vault already locked');
  }
});

test('a prop is measured by what is drawn of it, so the far view matches the near one', () => {
  for (const [model, design] of DESIGNS) {
    const built = design(0);
    const { solid, emissive, glass } = meshObject(model, 0).meshes.base;
    const tops = [solid, emissive, glass].map((geometry) => geometry?.boundingBox?.max.y ?? 0);
    assert.ok(Math.abs(propHeight(built) - Math.max(...tops)) < 0.02, `${model} is drawn ${Math.max(...tops)} tall and measured ${propHeight(built)}`);
    if (!farPropKindOf(definitionsOf(model)[0])) continue;
    const outline = outlineOf(built, false);
    assert.ok(outline && outline.max[0] > outline.min[0] && outline.max[1] > 0.1 && outline.max[2] > outline.min[2], `${model} has no outline`);
  }
});

test('lit props cast their own colour and dark ones cast none', () => {
  assert.equal(propGlow(PROPS.dryingRack(0)), null);
  const red = propGlow(PROPS.rationScanner(0))!.color;
  assert.ok((red >> 16) > ((red >> 8) & 255) && (red >> 16) > (red & 255), red.toString(16));
});

test('nothing that should hang on a wall hangs in the air', () => {
  const standing = new Set(['storageLocker', 'contractBoard', 'liftDoor']);
  const hung = new Set([...GAME_CONTENT.worldObjects.values()].flatMap(({ furnishing, model }) => (furnishing?.mount === 'wall' && !standing.has(model) ? [model] : [])));
  for (const level of GAME_CONTENT.levels.values()) {
    for (const { objectId, instanceId, position } of level.objects) {
      const object = GAME_CONTENT.worldObjects.get(objectId);
      if (!object || object.furnishing?.mount !== 'free' || !hung.has(object.model)) continue;
      const beside = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => level.layout.tileAt({ x: position.x + dx!, y: position.y + dy! }) === 'wall');
      assert.ok(beside, instanceId + ' hangs in the air');
    }
  }
});

test('a flight of stairs is one and the same on the storey it leaves and the storey it reaches', () => {
  const storey = STOREY_STEPS * STEP_HEIGHT;
  const solidOf = (model: WorldObjectModel) => propMeshes(PROPS[model](0).base).solid;
  const surface = (model: WorldObjectModel, from: number, x: number, z: number): number | undefined => hitsBetween(solidOf(model), [x, from, z], [x, from - storey - 0.5, z])[0]?.[1];
  for (const [above, open] of [['stairs', [0.5]], ['stairsDown', [-0.5, 0.5]]] as const) {
    for (const x of open) {
      for (const z of [-1.2, -0.3, 0.2, 0.7, 1.2]) {
        const [leaving, arriving] = [surface('stairsUp', storey + 0.05, x, z), surface(above, 0.05, x, z)];
        assert.ok(leaving !== undefined && arriving !== undefined && Math.abs(leaving - storey - arriving) < 0.02, `${above} meets the flight below at ${x},${z}: ${leaving} and ${arriving}`);
      }
    }
  }
});
