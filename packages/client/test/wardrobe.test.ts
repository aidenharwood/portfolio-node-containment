import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, type CharacterAppearance, type EquipmentSlot, type Uniform } from '@containment/shared';
import type { ModelData } from '../src/lowpoly/model.ts';
import { attireFor } from '../src/lowpoly/wardrobe.ts';
import './support/cache.ts';

const APPEARANCE = { physique: 'male', bodyType: 'average', height: 1, skinTone: '#c48a62', hairStyle: 'crop', hairColor: '#3b2618', eyeColor: '#3d6e9c', faceMark: 'none', augment: 'none' } as CharacterAppearance;

const colours = (model: ModelData): Set<number> => new Set(model.colour);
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

test('every weapon in the catalogue has its own low-poly model', () => {
  const byKind = new Map<string, number>();
  for (const { id, equipment } of worn) {
    if (!equipment?.weapon) continue;
    const { weapon, weaponKind } = attireFor(APPEARANCE, [id]);
    assert.ok(weapon, id);
    assert.equal(weaponKind, equipment.weapon.kind);
    byKind.set(equipment.weapon.kind, weapon.x.length);
  }
  assert.equal(new Set(byKind.values()).size, byKind.size);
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
  assert.ok(pieces.size >= 26);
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
