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
import { OUTWARD, SIDES } from '../src/render/world/wallFaces.ts';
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
  const texts = signed.map(({ sign }) => sign.lines.join(' '));
  for (const text of ['BLOCK 12', 'BO’S RIG LAB', 'FLOODLINE STATION', 'MCORP RELAY', 'THE SPILL']) assert.ok(texts.includes(text), `${text} is not among ${texts.join(', ')}`);
  for (const { sign } of signed) assert.equal(street.tileAt(sign.door), 'door', sign.lines.join(' '));
});

test('each name sign is lit, spelled in letters the signage has, and stays inside the width of its building', () => {
  const { places: _places, ...unnamed } = street;
  const known = new Set(library().font.letters.map(({ char }) => char));
  for (const { building, sign } of signed) {
    const letters = sign.lines.join('');
    const [wide, name] = [Math.max(...sign.lines.map(signWidth)), sign.lines.join(' ')];
    const front = sign.turn % 2 === 0 ? building.bounds.width : building.bounds.height;
    for (const letter of letters.replaceAll(' ', '')) assert.ok(known.has(letter), letter);
    assert.ok(wide <= front - 0.6, `${name} is ${wide.toFixed(2)} wide on ${front} tiles`);
    const [lit, plain] = [litRoof(street, building), litRoof(unnamed, building)];
    assert.ok(lit.length / 3 > plain.length / 3 + letters.replaceAll(' ', '').length * 8, name);
    const [ox, oz] = OUTWARD[SIDES[sign.turn]!];
    let over = 0;
    for (let at = 0; at < lit.length; at += 3) {
      const [dx, dz] = [lit[at]! - sign.x, lit[at + 2]! - sign.z];
      if (Math.abs(dx * oz) + Math.abs(dz * ox) < wide / 2 && lit[at + 1]! > building.eaves && dx * ox + dz * oz > 0) over++;
    }
    assert.ok(over > 8, name);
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
  assert.deepEqual(signIn([{ name: 'Rig', rect }])?.lines, ['RIG']);
  assert.deepEqual(signIn([{ name: 'Dovecote · Market hall', rect }])?.lines, ['DOVECOTE', 'MARKET HALL']);
  assert.equal(signIn([{ name: 'A name far too long for this front', rect }]), null);
  assert.equal(signIn([{ name: 'Street', rect: { x: 0, y: 4, width: 9, height: 1 } }]), null);
});
