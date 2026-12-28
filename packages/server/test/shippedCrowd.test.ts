import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, GAME_CONTENT, isPasserBy, samePoint, STROLL_TICKS_PER_TILE, tileKey, type TilePoint } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import type { Npc } from '../src/world/npc.ts';
import { released } from './support/released.ts';
import { createHarness } from './support/testHarness.ts';

const ROUND_TICKS = 3000;
const WALKING_AT_ONCE = { least: 15, most: 40 };
const CROWD_IN_A_DISTRICT = { least: 25, most: 50 };
const LEAST_PACE_KEPT = 0.98;
const LEAST_STRAIGHT = 0.9;

const cityPeople = () => {
  const harness = createHarness({ content: GAME_CONTENT, prepare: () => released(createCharacterRecord({ ...createDefaultDraft(), name: 'Onlooker' }, { id: 'onlooker', accountId: 'onlooker' }, GAME_CONTENT)) });
  return { harness, people: [...harness.gameplay.world.levelOf(harness.player).npcs.values()] };
};

test('everyone in the shipped city finishes their round, and nobody stands inside anybody else', () => {
  const { harness, people } = cityPeople();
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
  const walking = moving / ROUND_TICKS;
  assert.ok(walking >= WALKING_AT_ONCE.least && walking <= WALKING_AT_ONCE.most, `${walking.toFixed(0)} people are walking at a time`);
});

test('people out walking never stop, and hold a straight line', () => {
  const { harness, people } = cityPeople();
  const walkers = people
    .filter(({ routine }) => routine.length > 1 && routine.every(({ waitTicks }) => waitTicks === 0))
    .map((npc) => ({ npc, at: npc.position, heading: npc.heading as TilePoint, steps: 0, turns: 0 }));
  assert.ok(walkers.length >= WALKING_AT_ONCE.least);
  for (let tick = 0; tick < ROUND_TICKS; tick++) {
    harness.gameplay.tick();
    for (const walker of walkers) {
      const { position, heading } = walker.npc;
      if (samePoint(position, walker.at)) continue;
      walker.steps++;
      if (!samePoint(heading, walker.heading)) walker.turns++;
      walker.at = position;
      walker.heading = heading;
    }
  }
  for (const { npc, steps, turns } of walkers) {
    const paceKept = (steps * STROLL_TICKS_PER_TILE) / ROUND_TICKS;
    assert.ok(paceKept >= LEAST_PACE_KEPT, `${npc.entityId} is walking only ${(paceKept * 100).toFixed(0)}% of the time`);
    assert.ok(1 - turns / steps >= LEAST_STRAIGHT, `${npc.entityId} turns ${turns} times in ${steps} steps`);
  }
});

test('the three street districts each have a crowd of their own, and every kind of activity is on show', () => {
  const city = GAME_CONTENT.levels.get('floodline')!;
  const crowd = city.npcs.filter(({ npcId }) => isPasserBy(GAME_CONTENT.npcs.get(npcId)));
  for (const { districtId } of city.districts) {
    const { length } = crowd.filter(({ position }) => city.layout.districtAt(position) === districtId);
    assert.ok(length >= CROWD_IN_A_DISTRICT.least && length <= CROWD_IN_A_DISTRICT.most, `${districtId} has a crowd of ${length}`);
  }
  const shown = new Set(city.npcs.flatMap(({ routine = [] }) => routine.flatMap(({ doing }) => doing ?? [])));
  assert.deepEqual([...shown].sort(), ['browse', 'chat', 'lean', 'perch', 'sit', 'sweep', 'tend', 'warm']);
});
