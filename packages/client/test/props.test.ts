import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, objectFootprintSize, type WorldObjectDefinition, type WorldObjectModel } from '@containment/shared';
import { Object3D } from 'three';
import { faceCountOf, UNITS_PER_TILE, type ModelData } from '../src/lowpoly/model.ts';
import { PROPS } from '../src/lowpoly/props/index.ts';
import type { Prop, PropDesign, PropPart } from '../src/lowpoly/props/kit.ts';
import { outlineOf, propGlow, propHeight } from '../src/lowpoly/props/outline.ts';
import { meshObject } from '../src/render/world/objectMeshes.ts';

const CITY = ['floodline', 'c4-sleep', 'stillwater'] as const;
const VARIANTS = 8;
const OVERHANG = 0.4;
const FACES_PER_TILE = 230;
const FACES_AT_LEAST = 1400;

const DESIGNS = Object.entries(PROPS) as [WorldObjectModel, PropDesign][];
const variantsOf = (design: PropDesign): Prop[] => Array.from({ length: VARIANTS }, (_, variant) => design(variant));
const definitionsOf = (model: WorldObjectModel): WorldObjectDefinition[] => [...GAME_CONTENT.worldObjects.values()].filter((object) => object.model === model);
const facesIn = ({ base, parts }: Prop): number => [base, ...parts.map((part) => part.model)].reduce((total, model) => total + faceCountOf(model), 0);
const signature = (model: ModelData): string => [model.x, model.y, model.z, model.colour].map((lane) => lane.join(' ')).join('|');

function modelsIn(levelIds: Iterable<string>): Set<WorldObjectModel> {
  const models = new Set<WorldObjectModel>();
  for (const id of levelIds) for (const { objectId } of GAME_CONTENT.levels.get(id)!.objects) {
    const definition = GAME_CONTENT.worldObjects.get(objectId);
    if (definition) models.add(definition.model);
  }
  return models;
}

function posed({ animate }: PropPart, time: number, used: boolean, part = new Object3D()): Object3D {
  animate(part, time, 0, used);
  return part;
}

test('everything that stands only in New Meridian is low-poly', () => {
  const elsewhere = modelsIn([...GAME_CONTENT.levels.keys()].filter((id) => !(CITY as readonly string[]).includes(id)));
  for (const model of modelsIn(CITY)) assert.ok(PROPS[model] || elsewhere.has(model), `${model} has no low-poly design`);
});

test('every design belongs to an object that can be placed', () => {
  for (const [model] of DESIGNS) assert.ok(definitionsOf(model).length > 0, `${model} is not used`);
});

test('every prop stands on the ground inside its own tiles, in all of its variants', () => {
  for (const [model, design] of DESIGNS) {
    const { width, height } = objectFootprintSize(definitionsOf(model)[0]!, 'south');
    for (let variant = 0; variant < VARIANTS; variant++) {
      const { facts, meshes } = meshObject(model, variant);
      const label = `${model} variant ${variant}`;
      const { footing } = facts;
      assert.ok(footing, `${label} touches the ground`);
      assert.ok(Math.min(...[meshes.base.solid, meshes.base.emissive, meshes.base.glass].map((geometry) => geometry?.boundingBox?.min.y ?? 0)) >= -0.02, `${label} reaches below the ground`);
      assert.ok(Math.max(-footing.min[0], footing.max[0]) <= width / 2 + OVERHANG, `${label} is too wide`);
      assert.ok(Math.max(-footing.min[1], footing.max[1]) <= height / 2 + OVERHANG, `${label} is too deep`);
      assert.ok(facesIn(design(variant)) <= FACES_AT_LEAST + FACES_PER_TILE * width * height, `${label} is over its triangle budget`);
    }
  }
});

test('a variant always builds the same shape, and repeated buildings differ from each other', () => {
  for (const model of ['tenement', 'hotBunks', 'podCourt', 'uplinkTower', 'wardPod'] as const) {
    const design = PROPS[model]!;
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
  const shown = (used: boolean) => PROPS.meridianValve!(0).parts.map((part) => [0.1, 0.5, 0.9, 1.3].some((time) => posed(part, time, used).visible));
  const [open, closed] = [shown(false), shown(true)];
  assert.ok(open.some((visible, part) => visible && !closed[part]), 'nothing goes out when the valve is closed');
});

test('the echo appears in the vault and both halves of the lock meet once it is re-contained', () => {
  const { parts } = PROPS.stillwaterVault!(0);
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
    const outline = outlineOf(built, false);
    assert.ok(outline && outline.max[0] > outline.min[0] && outline.max[1] > 0.1 && outline.max[2] > outline.min[2], `${model} has no outline`);
  }
});

test('lit props cast their own colour and dark ones cast none', () => {
  assert.equal(propGlow(PROPS.dryingRack!(0)), null);
  const red = propGlow(PROPS.rationScanner!(0))!.color;
  assert.ok((red >> 16) > ((red >> 8) & 255) && (red >> 16) > (red & 255), red.toString(16));
});
