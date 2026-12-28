import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, GAME_CONTENT as content, type QuestLog, type QuestObjective } from '@containment/shared';
import { PASS } from '../../shared/src/content/meridian/flags.ts';
import { COMPLAINTS_GO_TO_SIX, GOOD_DOG } from '../../shared/src/content/meridian/places.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { released } from './support/released.ts';
import { createHarness, type Harness } from './support/testHarness.ts';

const onStep = (questId: string, stepId: string): QuestLog => {
  const quest = content.quests.get(questId)!;
  const stepIndex = quest.steps.findIndex(({ id }) => id === stepId);
  return { [questId]: { questId, status: 'active', stepId, stepIndex, objectiveProgress: quest.steps[stepIndex]!.objectives.map(() => 0) } };
};

function meeting(npcId: string, quests: QuestLog): Harness {
  const h = createHarness({ content, prepare: () => {
    const record = released(createCharacterRecord({ ...createDefaultDraft(), name: 'Busy Friend' }, { id: 'busy', accountId: 'busy' }, content));
    return { ...record, quests: { ...record.quests, ...quests } };
  } });
  const level = [...content.levels.values()].find(({ npcs }) => npcs.some((npc) => npc.npcId === npcId))!;
  const placed = level.npcs.find((npc) => npc.npcId === npcId)!;
  const layer = h.gameplay.world.layersOf(level.id)[0]!;
  const { x, y } = layer.npcs.get(placed.instanceId)!.position;
  h.gameplay.teleport(h.player, { levelId: level.id, position: [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }].find((point) => layer.grid.isWalkable(point))! });
  h.send({ type: 'world.interact', targetKind: 'npc', instanceId: placed.instanceId, interactionIndex: 0 });
  h.ticksUntil(() => h.player.dialogue !== null);
  return h;
}

const heard = (h: Harness): string => h.sink.last('dialogue.opened')!.view.text;

function readOn(h: Harness): void {
  while (h.player.dialogue && !h.sink.last('dialogue.opened')!.view.options) h.send({ type: 'dialogue.continue' });
}

test('somebody two quests need speaks about one at a time, and each counts only when it has been heard', () => {
  const h = meeting('tenant-roan', { ...onStep(GOOD_DOG, 'small-one'), ...onStep(COMPLAINTS_GO_TO_SIX, 'key') });
  const step = (questId: string) => h.player.record.quests[questId]?.stepId;
  assert.match(heard(h), /Biscuit/);
  assert.equal(step(GOOD_DOG), 'plates');
  assert.equal(step(COMPLAINTS_GO_TO_SIX), 'key');
  assert.equal(h.player.hasFlag(PASS.evictions), false);
  readOn(h);
  const about = h.sink.last('dialogue.opened')!.view.options!.find(({ text }) => text.includes('Complaints Go to Six'));
  assert.ok(about, 'the other matter can be raised in the same breath');
  h.send({ type: 'dialogue.choose', optionIndex: about.index });
  assert.match(heard(h), /bailiffs/);
  assert.equal(step(COMPLAINTS_GO_TO_SIX), 'lease');
  assert.ok(h.player.hasFlag(PASS.evictions));
});

test('or walk away and come back, and hear the second matter then', () => {
  const h = meeting('tenant-roan', { ...onStep(GOOD_DOG, 'small-one'), ...onStep(COMPLAINTS_GO_TO_SIX, 'key') });
  h.send({ type: 'dialogue.close' });
  const placed = content.levels.get(h.player.levelId)!.npcs.find(({ npcId }) => npcId === 'tenant-roan')!;
  h.talkTo(placed.instanceId);
  assert.match(heard(h), /bailiffs/);
  assert.ok(h.player.hasFlag(PASS.evictions));
});

test('every step that asks for a talk has words of its own for it', () => {
  const talks = (objective: QuestObjective): objective is Extract<QuestObjective, { type: 'talkTo' }> => objective.type === 'talkTo';
  const silent = [...content.quests.values()].flatMap((quest) => quest.steps.flatMap((step) => step.objectives.filter(talks).flatMap(({ npcId }) => {
    const dialogue = content.dialogues.get(content.npcs.get(npcId)!.dialogueId!)!;
    const spoken = dialogue.entries.some(({ conditions = [] }) => conditions.some((condition) => condition.type === 'questActive' && condition.questId === quest.id && condition.stepId === step.id));
    return spoken ? [] : [`${quest.id}/${step.id} ${npcId}`];
  })));
  assert.deepEqual(silent, []);
});
