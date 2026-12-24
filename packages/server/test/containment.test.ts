import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  createStartingSkills,
  experienceForLevel,
  isWeakened,
  maxIntegrityFor,
  type CharacterRecord,
  type QuestProgress,
} from '@containment/shared';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { createHarness, inRoom, type Harness } from './support/testHarness.ts';

const NEAR_WARDEN = inRoom('fx-arena', 'arena');

const completed = (questId: string): QuestProgress => ({ questId, status: 'completed', stepIndex: 0, objectiveProgress: [] });

function operative() {
  return (record: CharacterRecord): CharacterRecord => {
    const skills = createStartingSkills({
      closeQuarters: experienceForLevel(30),
      fortitude: experienceForLevel(40),
    });
    return {
      ...record,
      location: NEAR_WARDEN,
      quests: { 'live-fire': completed('live-fire') },
      skills,
      vitals: { integrity: maxIntegrityFor(skills) },
      flags: record.flags,
      equipment: { ...record.equipment, primary: 'stun-baton' },
    };
  };
}

function onTheWardenStep(prepare: (record: CharacterRecord) => CharacterRecord) {
  return (record: CharacterRecord): CharacterRecord => {
    const prepared = prepare(record);
    return { ...prepared, quests: { ...prepared.quests, 'vault-run': { questId: 'vault-run', status: 'active', stepIndex: 4, objectiveProgress: [0] } } };
  };
}

function warden(harness: Harness) {
  const creature = harness.gameplay.world.levelOf(harness.player).creatureByInstance('arena-warden');
  assert.ok(creature);
  return creature;
}

const notices = (harness: Harness) => harness.sink.messages.flatMap((message) => (message.type === 'notice' ? [message.text] : []));

describe('containment', () => {
  test('a creature nobody asked for alive is fought to the end, and cannot be contained', () => {
    const harness = createHarness({ prepare: operative() });
    const creature = warden(harness);
    creature.integrity = 1;
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 1 });
    assert.ok(notices(harness).some((text) => text.includes('Nobody has asked you')));
    assert.equal(harness.player.containTargetId, null);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => !creature.isAlive, 2000);
    assert.equal(harness.player.heldFireOn, null);
  });

  test('one a quest wants alive has to be worn down first, and pays like a kill', () => {
    const harness = createHarness({ prepare: onTheWardenStep(operative()) });
    const creature = warden(harness);
    const before = harness.player.record.skills;
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 1 });
    assert.ok(notices(harness).some((text) => text.includes('too strong')));
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 2000);
    assert.ok(creature.isAlive && isWeakened(creature.integrity, creature.definition.integrity));
    assert.ok(notices(harness).some((text) => text.includes('weak enough to take alive')));
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 1 });
    harness.ticksUntil(() => !creature.isAlive, 50);
    const gained = harness.player.record.skills.closeQuarters - before.closeQuarters;
    assert.ok(gained >= creature.definition.experience, `${gained} XP`);
    const scrip = [...harness.gameplay.world.levelOf(harness.player).groundItems.values()].filter((item) => item.itemId === 'meridian-scrip').reduce((total, item) => total + item.quantity, 0);
    assert.equal(scrip, 5);
  });

  test('containing a storyline boss advances its contain objective', () => {
    const harness = createHarness({ prepare: onTheWardenStep(operative()) });
    const creature = warden(harness);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 2000);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 1 });
    harness.ticksUntil(() => !creature.isAlive, 50);
    assert.ok(harness.sink.messages.some((message) => message.type === 'combat.death' && message.containedBy === harness.player.entityId));
    assert.equal(harness.player.record.quests['vault-run']?.stepIndex, 5);
  });

  for (const [how, interactionIndex, flag] of [['contained', 1, 'warden:contained'], ['finished', 0, 'warden:ended']] as const) {
    test(`a boss that may be ended or contained records that it was ${how}`, () => {
      const run = FIXTURE_CONTENT.quests.get('vault-run');
      assert.ok(run);
      const creatureId = 'hollow-warden';
      const steps = run.steps.map((step, index) =>
        index === 4
          ? {
              ...step,
              either: true,
              objectives: [{ type: 'defeat' as const, creatureId, count: 1, label: '' }, { type: 'contain' as const, creatureId, count: 1, label: '' }],
              outcomes: [[{ type: 'setFlag' as const, flag: 'warden:ended' }], [{ type: 'setFlag' as const, flag: 'warden:contained' }]],
            }
          : step,
      );
      const content = { ...FIXTURE_CONTENT, quests: new Map(FIXTURE_CONTENT.quests).set(run.id, { ...run, steps }) };
      const harness = createHarness({ content, prepare: onTheWardenStep(operative()) });
      const creature = warden(harness);
      assert.equal(creature.definition.id, creatureId);
      harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
      harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 2000);
      harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex });
      harness.ticksUntil(() => !creature.isAlive, 200);
      assert.deepEqual(harness.player.record.flags.filter((entry) => entry.startsWith('warden:')), [flag]);
      assert.equal(harness.player.record.quests['vault-run']?.stepIndex, 5);
    });
  }

  test('an operative can choose to finish a weakened specimen instead', () => {
    const harness = createHarness({ prepare: onTheWardenStep(operative()) });
    const creature = warden(harness);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 2000);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => !creature.isAlive, 200);
    assert.ok(!harness.sink.messages.some((message) => message.type === 'combat.death' && message.containedBy !== undefined));
  });

  test('attacking a weakened specimen again after stepping away holds fire before it finishes it', () => {
    const harness = createHarness({ prepare: onTheWardenStep(operative()) });
    const creature = warden(harness);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 2000);
    harness.send({ type: 'world.walk', target: harness.player.position });
    assert.equal(harness.player.heldFireOn, null);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 200);
    assert.ok(creature.isAlive);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 1 });
    harness.ticksUntil(() => !creature.isAlive, 200);
    assert.ok(harness.sink.messages.some((message) => message.type === 'combat.death' && message.containedBy !== undefined));
  });

  test('stepping away from a specimen one meant to finish forgets that intent', () => {
    const harness = createHarness({ prepare: onTheWardenStep(operative()) });
    const creature = warden(harness);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    harness.ticksUntil(() => harness.player.heldFireOn === creature.entityId, 2000);
    harness.send({ type: 'world.interact', targetKind: 'creature', instanceId: 'arena-warden', interactionIndex: 0 });
    assert.equal(harness.player.finishingTargetId, creature.entityId);
    harness.send({ type: 'world.walk', target: harness.player.position });
    assert.equal(harness.player.finishingTargetId, null);
    for (let tick = 0; tick < 60; tick++) harness.gameplay.tick();
    assert.ok(creature.isAlive);
  });
});
