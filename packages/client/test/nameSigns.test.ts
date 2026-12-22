import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, rectContains, type ResolvedLevel } from '@containment/shared';
import './support/cache.ts';
import { library } from '../src/cache/library.ts';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { layRoof } from '../src/render/world/roofMesh.ts';
import { roofPlanOf, type RoofBuilding } from '../src/render/world/roofs.ts';
import { signOf, signWidth } from '../src/render/world/signs.ts';
import { planOf } from './support/rays.ts';

const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
const street = ownedLayoutOf(city, city.layout);
const everywhere = (layout: OwnedLayout) => ({ x: 0, y: 0, width: layout.width, height: layout.height });
const signed = roofPlanOf(street).buildingsIn(everywhere(street)).flatMap((building) => {
  const sign = signOf(street, building);
  return sign ? [{ building, sign }] : [];
});

const litRoof = (layout: OwnedLayout, building: RoofBuilding): ArrayLike<number> => {
  const sheet = new BatchSheet();
  layRoof(sheet, layout, building, { region: everywhere(layout) });
  sheet.close();
  return sheet.parts().layers.emissive?.geometry.getAttribute('position').array ?? [];
};

test('every building with a name carries it over its street door', () => {
  const buildings = roofPlanOf(street).buildingsIn(everywhere(street));
  const named = buildings.filter(({ bounds }) => city.areas.some(({ rect }) => rectContains(bounds, rect) && rectContains(bounds, { x: rect.x + rect.width - 1, y: rect.y + rect.height - 1 })));
  assert.deepEqual(signed.map(({ building }) => building.id), named.map(({ id }) => id));
  const texts = signed.map(({ sign }) => sign.text);
  for (const text of ['BLOCK 12', 'BO’S RIG LAB', 'FLOODLINE STATION', 'MCORP RELAY', 'THE SPILL']) assert.ok(texts.includes(text), `${text} is not among ${texts.join(', ')}`);
  for (const { sign } of signed) assert.equal(street.tileAt(sign.door), 'door', sign.text);
});

test('each name sign is lit, spelled in letters the signage has, and stays inside the width of its building', () => {
  const { places: _places, ...unnamed } = street;
  const known = new Set(library().font.letters.map(({ char }) => char));
  for (const { building, sign } of signed) {
    for (const letter of sign.text.replaceAll(' ', '')) assert.ok(known.has(letter), letter);
    assert.ok(signWidth(sign.text) <= building.bounds.width - 0.6, `${sign.text} is ${signWidth(sign.text).toFixed(2)} wide on ${building.bounds.width} tiles`);
    const [lit, plain] = [litRoof(street, building), litRoof(unnamed, building)];
    assert.ok(lit.length / 3 > plain.length / 3 + sign.text.replaceAll(' ', '').length * 8, sign.text);
    let over = 0;
    for (let at = 0; at < lit.length; at += 3) {
      if (Math.abs(lit[at]! - sign.x) < signWidth(sign.text) / 2 && lit[at + 1]! > building.eaves && lit[at + 2]! > sign.door.y) over++;
    }
    assert.ok(over > 8, sign.text);
  }
});

test('a building without a named place inside it, or too narrow for the name, stays unsigned', () => {
  const rows = ['PPPPPPPPP', 'PCCCCCCCP', 'PC;;;;;CP', 'PCCDDCCCP', 'PPPPPPPPP'];
  const signIn = (places: OwnedLayout['places']) => {
    const layout = planOf(rows, { places });
    return signOf(layout, roofPlanOf(layout).buildingsIn(everywhere(layout))[0]!);
  };
  const rect = { x: 2, y: 2, width: 5, height: 1 };
  assert.equal(signIn(undefined), null);
  assert.equal(signIn([{ name: 'Rig', rect }])?.text, 'RIG');
  assert.equal(signIn([{ name: 'A name far too long for this front', rect }]), null);
  assert.equal(signIn([{ name: 'Street', rect: { x: 0, y: 4, width: 9, height: 1 } }]), null);
});
