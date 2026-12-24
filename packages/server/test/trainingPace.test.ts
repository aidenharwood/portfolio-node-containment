import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chebyshevDistance, createDefaultDraft, experienceForLevel, GAME_CONTENT as content, type EquipmentState, type InstanceId, type SkillId, type TilePoint } from '@containment/shared';
import { fightAt, gatherMethods, lineGear, TICK_SECONDS, typicalFortitude } from '../../shared/test/pacingModel.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, type Harness } from './support/testHarness.ts';

const MINUTES = 15;
const TICKS = (MINUTES * 60) / TICK_SECONDS;
const STEADY_SHARE = 0.8;
const TOLERANCE = 0.25;
const REACH = 24;
const RETREAT_SHARE = 0.4;
const READY_SHARE = 0.9;

interface Spot {
  readonly instanceId: InstanceId;
  readonly position: TilePoint;
}

const seeded = (seed: number) => (): number => {
  seed = (seed * 1664525 + 1013904223) % 2 ** 32;
  return seed / 2 ** 32;
};

function trainee(levelId: string, spots: readonly Spot[], skill: SkillId, level: number, equipment: EquipmentState = {}): Harness {
  const harness = createHarness({ content, combatRandom: seeded(7), gatheringRandom: seeded(11), prepare: () => {
    const record = createCharacterRecord({ ...createDefaultDraft(), name: 'Tireless' }, { id: 'tireless', accountId: 'tireless' }, content);
    return { ...record, equipment, quests: {}, skills: { ...record.skills, [skill]: experienceForLevel(level), fortitude: experienceForLevel(typicalFortitude(level)) } };
  } });
  const crowd = (spot: Spot) => spots.filter((other) => chebyshevDistance(other.position, spot.position) <= REACH / 2).length;
  const start = spots.reduce((busiest, spot) => (crowd(spot) > crowd(busiest) ? spot : busiest));
  harness.gameplay.teleport(harness.player, { levelId, position: start.position });
  const { grid } = harness.gameplay.world.levelOf(harness.player);
  const beside = [1, 2, 3, 4].flatMap((step) => [{ x: step, y: 0 }, { x: -step, y: 0 }, { x: 0, y: step }, { x: 0, y: -step }]).map((offset) => ({ x: start.position.x + offset.x, y: start.position.y + offset.y })).find((point) => grid.isWalkable(point));
  assert.ok(beside, `there is nowhere to stand beside ${start.instanceId}`);
  harness.gameplay.teleport(harness.player, { levelId, position: beside });
  return harness;
}

const nearest = <T extends Spot>(from: TilePoint, spots: readonly T[]): T | undefined =>
  spots.filter(({ position }) => chebyshevDistance(position, from) <= REACH).sort((a, b) => chebyshevDistance(a.position, from) - chebyshevDistance(b.position, from))[0];

function hourly(harness: Harness, skill: SkillId, act: () => void): number {
  const before = harness.player.record.skills[skill];
  for (let tick = 0; tick < TICKS; tick++) {
    harness.gameplay.tick();
    act();
  }
  return ((harness.player.record.skills[skill] - before) * 60) / MINUTES;
}

function agrees(earned: number, modelled: number): void {
  const share = modelled / earned;
  assert.ok(Math.abs(share - STEADY_SHARE) <= TOLERANCE, `the model expects ${Math.round(modelled)} XP an hour and a tireless operative earns ${Math.round(earned)}, ${share.toFixed(2)} of it`);
}

test('the pacing model expects about four fifths of what a tireless gatherer earns in the shipped world', () => {
  const objectId = 'vault-residue';
  const level = [...content.levels.values()].find((candidate) => candidate.objects.some((object) => object.objectId === objectId))!;
  const spots = level.objects.filter((object) => object.objectId === objectId);
  const harness = trainee(level.id, spots, 'salvage', 100);
  const { player, gameplay } = harness;
  const earned = hourly(harness, 'salvage', () => {
    if (player.activity || player.pendingInteraction) return;
    const { depletedUntil } = gameplay.world.levelOf(player);
    const next = nearest(player.position, spots.filter(({ instanceId }) => !depletedUntil.has(instanceId)));
    if (next) harness.send({ type: 'world.interact', targetKind: 'object', instanceId: next.instanceId, interactionIndex: 0 });
  });
  agrees(earned, gatherMethods('salvage').find(({ name }) => name === objectId)!.perTick(100) * (3600 / TICK_SECONDS));
});

test('the pacing model expects about four fifths of what a tireless fighter earns in the shipped world', () => {
  const creatureId = 'repo-hound';
  const trained = 45;
  const level = [...content.levels.values()].find((candidate) => candidate.creatures.some((creature) => creature.creatureId === creatureId))!;
  const harness = trainee(level.id, level.creatures.filter((creature) => creature.creatureId === creatureId), 'closeQuarters', trained, lineGear('melee', trained));
  const { player, gameplay } = harness;
  let resting = false;
  const earned = hourly(harness, 'closeQuarters', () => {
    if (player.integrity < player.maxIntegrity * RETREAT_SHARE) resting = true;
    if (player.integrity >= player.maxIntegrity * READY_SHARE) resting = false;
    if (player.combatTargetId || resting) return;
    const alive = [...gameplay.world.levelOf(player).creatures.values()].filter((creature) => creature.definition.id === creatureId && creature.isAlive);
    const next = nearest(player.position, alive.map((creature) => ({ instanceId: creature.placement.instanceId, position: creature.position })));
    if (next) harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: next.instanceId, interactionIndex: 0 });
  });
  const fight = fightAt('melee', trained, content.creatures.get(creatureId)!);
  agrees(earned, (fight.experience / fight.ticks) * (3600 / TICK_SECONDS));
});
