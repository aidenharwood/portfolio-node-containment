import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, GEAR_FORMS, GEAR_MOTIF_INFO, type CharacterAppearance, type EquipmentSlot, type Uniform } from '@containment/shared';
import { formSwaps, GEAR_COLOUR, mainSwaps, SLOT } from '../src/lowpoly/gearColours.ts';
import { faceCountOf, type ModelData } from '../src/lowpoly/model.ts';
import { library } from '../src/cache/library.ts';
import { attireFor, swapsFor, topSwaps, UNIFORM_ISSUE, wornModelOf } from '../src/lowpoly/wardrobe.ts';
import './support/cache.ts';

const APPEARANCE = { physique: 'male', bodyType: 'average', height: 1, skinTone: '#c48a62', hairStyle: 'crop', hairColor: '#3b2618', eyeColor: '#3d6e9c', faceMark: 'none', augment: 'none' } as CharacterAppearance;

const GEAR_MOTIFS = Object.keys(GEAR_MOTIF_INFO);
const colours = (model: ModelData): Set<number> => new Set(model.colour);
const shapeOf = ({ x, y, z, a }: ModelData): string => [x.length, a.length, [x, y, z].map((lane) => lane.reduce((sum, value, index) => (sum * 31 + value * (index + 1)) % 1e9, 7))].join();
const key = (model: ModelData): string => [model.x.length, ...[...colours(model)].sort((a, b) => a - b)].join(',');
const worn = [...GAME_CONTENT.items.values()].filter((item) => item.equipment && item.equipment.slot !== 'ammo' as EquipmentSlot);

test('every wearable item changes how an operative looks', () => {
  const plain = key(attireFor(APPEARANCE, []).body);
  const unseen: string[] = [];
  for (const { id, equipment } of worn) {
    const { body, weapon } = attireFor(APPEARANCE, [id]);
    const changed = equipment!.slot === 'primary' ? weapon !== null : key(body) !== plain;
    if (!changed) unseen.push(id);
  }
  assert.deepEqual(unseen, []);
});

test('every piece of gear has a shape of its own, whatever its tier', () => {
  const shapes = new Map<string, string>();
  for (const { id, mastery, equipment } of worn) {
    if (mastery || equipment!.slot === 'implant') continue;
    const shape = shapeOf(wornModelOf(id)!.model);
    assert.equal(shapes.get(shape), undefined, `${id} is a recolour of ${shapes.get(shape)}`);
    shapes.set(shape, id);
    const { weapon, weaponKind } = attireFor(APPEARANCE, [id]);
    assert.equal(weaponKind, equipment!.weapon?.kind ?? null, id);
    assert.equal(weapon !== null, equipment!.weapon !== undefined, id);
  }
  assert.ok(shapes.size > 280, `${shapes.size} shapes`);
});

test('every unique drop is built for itself', () => {
  for (const { id, unique, mastery } of worn) if (unique && !mastery) assert.ok(library().ownPiece(id), id);
});

test('eyewear is not drawn inside a sealed helmet, and shows under an open hood', () => {
  const faces = (gear: readonly string[]): number => faceCountOf(attireFor(APPEARANCE, gear).body);
  assert.equal(faces(['ferro-helmet', 'runner-visor']), faces(['ferro-helmet']));
  assert.ok(faces(['static-crown', 'runner-visor']) > faces(['static-crown']));
});

test('no two tiers of a gear piece share their colours', () => {
  const pieces = new Map<string, Map<string, string>>();
  for (const { id, equipment } of worn) {
    const { slot, visual, weapon } = equipment!;
    if (!visual?.form) continue;
    const piece = `${slot} ${visual.motif ?? ''} ${weapon?.kind ?? ''}`;
    const attire = attireFor(APPEARANCE, [id]);
    const looks = pieces.get(piece) ?? new Map<string, string>();
    const look = key(slot === 'primary' ? attire.weapon! : attire.body);
    assert.equal(looks.get(look), undefined, `${id} looks like ${looks.get(look)}`);
    pieces.set(piece, looks.set(look, id));
  }
  assert.ok(pieces.size >= 41);
});

test('every uniform on the street has its own colours', () => {
  const roles = new Set<Uniform>([...GAME_CONTENT.npcs.values()].map(({ appearance }) => appearance.uniform!));
  const looks = new Set([...roles].map((uniform) => key(attireFor({ ...APPEARANCE, uniform }, []).body)));
  assert.equal(looks.size, roles.size);
});

test('equipping a sealed carapace replaces the uniform on the torso', () => {
  const medic = { ...APPEARANCE, uniform: 'clinic' as const };
  const fresh = [...colours(attireFor(medic, []).body)].filter((colour) => !colours(attireFor(medic, ['plasteel-carapace', 'plasteel-legguards', 'plasteel-mag-boots']).body).has(colour));
  assert.ok(fresh.length > 0);
  const sealed = ['plasteel-helmet', 'plasteel-carapace', 'plasteel-gauntlets', 'plasteel-legguards', 'plasteel-mag-boots', 'plasteel-barrier'];
  assert.equal(key(attireFor(medic, sealed).body), key(attireFor({ ...medic, uniform: 'recruit' }, sealed).body));
});

test('nobody shows a placeholder colour, and everyone stays within the character budget', () => {
  const placeholders = new Map([...Object.entries(SLOT), ...Object.entries(GEAR_COLOUR)].map(([name, colour]) => [colour, name]));
  const meant = new Set<string>(['eye', 'sclera', 'sole', 'belt', 'buckle', 'clothLight', 'cloth', 'clothDeep']);
  const dressed = [...GAME_CONTENT.npcs.values()].map(({ id, appearance, gear }) => ({ id, appearance, gear }));
  for (const motif of GEAR_MOTIFS) for (const form of GEAR_FORMS) {
    const gear = worn.filter(({ equipment }) => equipment!.visual?.form === form && (equipment!.visual.motif ?? motif) === motif).map(({ id }) => id);
    assert.ok(gear.length >= 6, `${motif} ${form}`);
    dressed.push({ id: `${form} ${motif}`, appearance: APPEARANCE, gear });
  }
  for (const { id, appearance, gear } of dressed) {
    const { cloth, legs, panel } = UNIFORM_ISSUE[appearance.uniform ?? 'recruit'];
    const looks = gear.flatMap((item) => GAME_CONTENT.items.get(item)?.equipment?.visual ?? []);
    const swaps = [
      ...swapsFor({ skin: appearance.skinTone, hair: appearance.hairColor, eye: appearance.eyeColor, top: cloth, legs, shoes: '#3a414c' }),
      ...mainSwaps(panel),
      ...looks.flatMap(({ primary, secondary, emissive }) => [...formSwaps({ primary, secondary, glow: emissive ?? primary }), ...topSwaps(primary)]),
    ];
    const chosen = new Set(swaps.map(([, colour]) => colour));
    const { body, weapon } = attireFor(appearance, gear);
    for (const colour of colours(body)) {
      const name = placeholders.get(colour);
      assert.ok(!name || meant.has(name) || chosen.has(colour), `${id} still shows the placeholder for ${name}`);
    }
    assert.ok(faceCountOf(body) + (weapon ? faceCountOf(weapon) : 0) <= 5500, `${id} has ${faceCountOf(body)} faces and holds ${weapon ? faceCountOf(weapon) : 0}`);
  }
});
