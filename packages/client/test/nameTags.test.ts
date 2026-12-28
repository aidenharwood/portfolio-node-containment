import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PartyView } from '@containment/shared';
import { Vector3 } from 'three';
import { nameTagOpacity, nameTagTone } from '../src/hud/nameTags.ts';
import { createPlayerRing } from '../src/render/markers.ts';
import { LevelScene } from '../src/render/world/levelScene.ts';

const SELF = 'player:me';
const PARTY = { leaderId: 'me', members: [{ characterId: 'me' }, { characterId: 'mate' }] } as unknown as PartyView;
const person = (id: string, kind: 'player' | 'npc' | 'creature', dyingAt: number | null = null) => ({ id, kind, dyingAt });

test('every other player is named overhead, and nobody else ever is', () => {
  assert.equal(nameTagTone(person('player:stranger', 'player'), SELF, null), 'player');
  assert.equal(nameTagTone(person('npc:clerk', 'npc'), SELF, null), null);
  assert.equal(nameTagTone(person('creature:mimic', 'creature'), SELF, null), null);
  assert.equal(nameTagTone(person(SELF, 'player'), SELF, PARTY), null);
  assert.equal(nameTagTone(person('player:stranger', 'player', 1000), SELF, null), null);
});

test('party mates are told apart from other players', () => {
  assert.equal(nameTagTone(person('player:mate', 'player'), SELF, PARTY), 'party');
  assert.equal(nameTagTone(person('player:stranger', 'player'), SELF, PARTY), 'player');
});

test('a name is faint nearby and gone far off', () => {
  const nearby = nameTagOpacity(0);
  assert.ok(nearby > 0 && nearby < 1);
  assert.equal(nameTagOpacity(24), nearby);
  assert.equal(nameTagOpacity(28), nearby / 2);
  assert.equal(nameTagOpacity(32), 0);
  assert.equal(nameTagOpacity(90), 0);
});

test('player rings share one geometry and material, and never take a click', () => {
  const [first, second] = [createPlayerRing(), createPlayerRing()];
  assert.notEqual(first, second);
  assert.equal(first.geometry, second.geometry);
  assert.equal(first.material, second.material);
  assert.equal(first.raycast({} as never, []), undefined);
});

test('a roof or an upper storey hides a person only while it is drawn solid', () => {
  const camera = new Vector3(0, 10, 10);
  const head = new Vector3(0, 1.5, 0);
  const across = [-2, 3, -2, 2, 4, 4] as const;
  const aside = [6, 3, -2, 9, 4, 4] as const;
  const scene = (view: { roofs?: object[]; shells?: object[] }): LevelScene =>
    Object.assign(Object.create(LevelScene.prototype), { readyViews: () => [{ roofs: [], shells: [], ...view }], retiring: new Map() });
  assert.equal(scene({}).hides(camera, head), false);
  assert.equal(scene({ roofs: [{ box: across, hidden: false, faded: false }] }).hides(camera, head), true);
  assert.equal(scene({ roofs: [{ box: across, hidden: true, faded: false }] }).hides(camera, head), false);
  assert.equal(scene({ roofs: [{ box: across, hidden: false, faded: true }] }).hides(camera, head), false);
  assert.equal(scene({ shells: [{ box: across, hidden: false }] }).hides(camera, head), true);
  assert.equal(scene({ shells: [{ box: across, hidden: true }] }).hides(camera, head), false);
  assert.equal(scene({ roofs: [{ box: aside, hidden: false, faded: false }], shells: [{ box: aside, hidden: false }] }).hides(camera, head), false);
});
