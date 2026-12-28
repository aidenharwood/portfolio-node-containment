import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, type ItemDefinition } from '@containment/shared';
import { library } from '../src/cache/library.ts';
import { itemModel } from '../src/lowpoly/items.ts';
import { FACE_GLOW, faceCountOf, type ModelData } from '../src/lowpoly/model.ts';
import './support/cache.ts';

const FACES_AT_MOST = 1700;
const LINES: Readonly<Record<string, readonly string[]>> = {
  bulwark: ['scrap', 'ferro', 'plasteel', 'duralloy', 'sinter', 'vault-glass'],
  skirmisher: ['scav', 'runner', 'rigger', 'slipway', 'cordon', 'gloam'],
  warden: ['static', 'null', 'vigil', 'tidewarden', 'redline', 'hollow'],
};
const PIECES: Readonly<Record<string, readonly string[]>> = {
  bulwark: ['helmet', 'carapace', 'gauntlets', 'legguards', 'mag-boots', 'barrier', 'faceplate', 'harness', 'strikers', 'pistons', 'stompers', 'ram-pack', 'buckler', 'spotter-drone', 'shock-baton', 'vibroknife', 'monoblade', 'power-hammer', 'shock-lance', 'arc-cleaver', 'coil-pistol', 'needler', 'pulse-carbine', 'rail-rifle', 'scattergun', 'psi-focus', 'resonator', 'antenna'],
  skirmisher: ['hood', 'jacket', 'gloves', 'fatigues', 'treads', 'pack', 'scope-mask', 'rig', 'grips', 'braces', 'striders', 'feeder'],
  warden: ['crown', 'longcoat', 'conduits', 'leggings', 'boots', 'cloak'],
};

const items = [...GAME_CONTENT.items.values()];
const modelOf = (item: ItemDefinition): ModelData => {
  const built = itemModel(item);
  assert.ok(built, `${item.id} has nothing to show`);
  return built.model;
};
const coloursOf = (model: ModelData): string => [...new Set(model.colour)].sort().join(',');
const spreadOf = (lane: ArrayLike<number>): number => {
  let [low, high] = [Infinity, -Infinity];
  for (let at = 0; at < lane.length; at++) [low, high] = [Math.min(low, lane[at]!), Math.max(high, lane[at]!)];
  return high - low;
};

test('every item has a model with some body to it, within its triangle budget', () => {
  for (const item of items) {
    const model = modelOf(item);
    const faces = faceCountOf(model);
    assert.ok(faces >= 24 && faces <= FACES_AT_MOST, `${item.id} has ${faces} faces`);
    assert.ok([model.x, model.y, model.z].filter((lane) => spreadOf(lane) >= 6).length >= 2, `${item.id} is a sliver`);
  }
});

test('everything that is not worn has a shape of its own', () => {
  for (const item of items) if (!item.equipment) assert.ok(library().named(`item/${item.icon}`), `${item.id} uses the ${item.icon} icon`);
});

test('items that share a shape are told apart by colour', () => {
  const loose = items.filter((item) => !item.equipment && item.consumable?.kind !== 'kit');
  const seen = new Map<string, string>();
  for (const item of loose) {
    const look = `${item.icon} ${coloursOf(modelOf(item))}`;
    assert.equal(seen.get(look), undefined, `${item.id} looks like ${seen.get(look)}`);
    seen.set(look, item.id);
  }
});

for (const [line, tiers] of Object.entries(LINES)) {
  test(`every ${line} piece wears the colours of its tier`, () => {
    for (const piece of PIECES[line]!) {
      const looks = tiers.map((tier) => {
        const item = GAME_CONTENT.items.get(`${tier}-${piece}`);
        assert.ok(item, `${tier}-${piece}`);
        return coloursOf(modelOf(item));
      });
      assert.equal(new Set(looks).size, tiers.length, `${piece}: two tiers look the same`);
    }
  });
}

test('gloves and boots are shown as a pair, side by side', () => {
  for (const id of ['ferro-gauntlets', 'runner-treads']) {
    const { x } = modelOf(GAME_CONTENT.items.get(id)!);
    const [left, right] = [x.filter((value) => value < 0), x.filter((value) => value > 0)];
    assert.ok(left.length > 0 && right.length > 0, id);
    assert.ok(Math.min(...right) - Math.max(...left) <= 8, `${id} has ${Math.min(...right) - Math.max(...left)} units between the two`);
  }
});

test('what glows in the hand glows in the picture', () => {
  for (const id of ['trace-dust', 'vault-glass-monoblade', 'scrap-shock-baton']) {
    const { flags } = modelOf(GAME_CONTENT.items.get(id)!);
    assert.ok(flags.some((flag) => (flag & FACE_GLOW) !== 0), id);
  }
});
