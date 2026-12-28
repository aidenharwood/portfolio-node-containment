import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, GAME_CONTENT, isPasserBy, samePoint, tileKey } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import type { Npc } from '../src/world/npc.ts';
import { released } from './support/released.ts';
import { createHarness } from './support/testHarness.ts';

const ROUND_TICKS = 3000;
const LEAST_MOVING = 60;

test('everyone in the shipped city finishes their round, and nobody stands inside anybody else', () => {
  const harness = createHarness({ content: GAME_CONTENT, prepare: () => released(createCharacterRecord({ ...createDefaultDraft(), name: 'Onlooker' }, { id: 'onlooker', accountId: 'onlooker' }, GAME_CONTENT)) });
  const people = [...harness.gameplay.world.levelOf(harness.player).npcs.values()];
  const rounds = new Map<Npc, Set<number>>(people.filter(({ routine }) => routine.length > 1).map((npc) => [npc, new Set()]));
  let moving = 0;
  for (let tick = 0; tick < ROUND_TICKS; tick++) {
    harness.gameplay.tick();
    const resting = people.filter((npc) => npc.resting).map(({ position }) => tileKey(position));
    assert.equal(new Set(resting).size, resting.length, `two people rest on one tile at tick ${tick}`);
    moving += people.filter(({ path }) => path.length > 0).length;
    for (const [npc, seen] of rounds) npc.routine.forEach((stop, index) => samePoint(stop, npc.position) && seen.add(index));
  }
  for (const [npc, seen] of rounds) {
    const missed = npc.routine.filter((_, index) => !seen.has(index)).map(tileKey);
    assert.deepEqual(missed, [], `${npc.entityId} never got to ${missed.join(' ')}`);
  }
  assert.ok(moving / ROUND_TICKS >= LEAST_MOVING, `only ${(moving / ROUND_TICKS).toFixed(0)} people are walking at a time`);
});

test('the three street districts each have a crowd of their own, and every kind of activity is on show', () => {
  const city = GAME_CONTENT.levels.get('floodline')!;
  const crowd = city.npcs.filter(({ npcId }) => isPasserBy(GAME_CONTENT.npcs.get(npcId)));
  for (const { districtId } of city.districts) assert.ok(crowd.filter(({ position }) => city.layout.districtAt(position) === districtId).length >= 40, districtId);
  const shown = new Set(city.npcs.flatMap(({ routine = [] }) => routine.flatMap(({ doing }) => doing ?? [])));
  assert.deepEqual([...shown].sort(), ['browse', 'chat', 'lean', 'perch', 'sit', 'sweep', 'tend', 'warm']);
});
