import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_MODELS, GAME_CONTENT, HAIR_STYLES, HEIGHT_RANGE, PHYSIQUES, PLAYER_SCALE, randomAppearance, type ItemId, type WorldObjectModel } from '@containment/shared';
import { ModelBuilder } from '../models/kit/builder.ts';
import { UNITS_PER_TILE, type ModelData } from '../src/lowpoly/model.ts';
import { PROPS } from '../models/props/index.ts';
import { propHeight } from '../models/props/outline.ts';
import { doorway, storeys } from '../models/props/scale.ts';
import { attireFor, wornModelOf } from '../src/lowpoly/wardrobe.ts';
import './support/cache.ts';

const VARIANTS = [0, 1, 2, 3, 4, 5, 6, 7];
const BUILDINGS = Object.entries(BUILDING_MODELS) as [WorldObjectModel, string][];

const heightOf = (model: ModelData): number => model.y.reduce((top, y) => Math.max(top, y), 0) / UNITS_PER_TILE;

test('PLAYER_SCALE measures the characters the game draws', () => {
  const plain = randomAppearance(() => 0.5);
  const worn = [...GAME_CONTENT.items.values()].filter(({ equipment }) => equipment && !equipment.weapon);
  const hats: readonly (readonly ItemId[])[] = [[], ...worn.filter(({ equipment }) => equipment!.slot === 'head').map(({ id }) => [id])];
  assert.ok(hats.length > 18);
  let tallest = 0;
  for (const physique of PHYSIQUES) {
    const standing = heightOf(attireFor({ ...plain, physique, hairStyle: 'crop', uniform: 'recruit' }, []).body);
    assert.ok(Math.abs(standing - PLAYER_SCALE.person) < 0.05, `${physique} stands ${standing}`);
    for (const { id } of worn) tallest = Math.max(tallest, heightOf(wornModelOf(id, physique)!.model));
    for (const hairStyle of HAIR_STYLES) for (const gear of hats) tallest = Math.max(tallest, heightOf(attireFor({ ...plain, physique, hairStyle, uniform: 'recruit' }, gear).body));
  }
  assert.ok(tallest * HEIGHT_RANGE.maximum <= PLAYER_SCALE.tallest, `the tallest character stands ${tallest * HEIGHT_RANGE.maximum}`);
});

test('a person fits through every door and stands up on every floor of every building', () => {
  for (const [model, entrance] of BUILDINGS) for (const variant of VARIANTS) {
    const design = PROPS[model](variant);
    const { doorways, storeys: floors } = design.measures;
    const height = propHeight(design);
    assert.ok(height >= PLAYER_SCALE.storey, `${model} ${variant} is only ${height} tall`);
    if (entrance === 'door') assert.ok(doorways.length > 0, `${model} ${variant} has no measured door`);
    if (entrance === 'ladder') assert.ok(floors.length > 0 || doorways.length > 0, `${model} ${variant} has no measured floor`);
    assert.ok(floors.reduce((sum, rise) => sum + rise, 0) <= height + 0.5, `${model} ${variant} claims more floors than it draws`);
  }
});

test('a door or a storey too small for a person cannot be drawn', () => {
  const b = new ModelBuilder();
  assert.throws(() => doorway(b, 1, PLAYER_SCALE.tallest), /too small for a person/);
  assert.throws(() => doorway(b, 0.5, 2.4), /too small for a person/);
  assert.throws(() => storeys(b, 0, 1.2, 5), /too low for a person/);
  assert.deepEqual(storeys(b, 1, 3, 3), [1, 4, 7]);
  assert.deepEqual(doorway(b, 1.2, 2.3), [1.2, 2.3]);
});
