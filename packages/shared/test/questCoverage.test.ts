import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStartingSkills, GAME_CONTENT, questOfferConditions, questRequirements } from '../src/index.ts';

const QUESTS = [...GAME_CONTENT.quests.values()];

const gatherLevel = (itemId: string): { readonly skill: string; readonly level: number } | undefined => {
  let best: { skill: string; level: number } | undefined;
  for (const object of GAME_CONTENT.worldObjects.values()) {
    for (const interaction of object.interactions) {
      const gather = interaction.gather;
      if (gather?.itemId === itemId && (!best || gather.level < best.level)) best = { skill: gather.skill, level: gather.level };
    }
  }
  return best;
};

test('every gather step is gated on the skill its nodes need, by an offer condition or an earlier reach step', () => {
  for (const quest of QUESTS) {
    const offered = questOfferConditions(quest, GAME_CONTENT);
    const gates = new Map<string, number>();
    for (const condition of offered) if (condition.type === 'skillLevel') gates.set(condition.skill, Math.max(gates.get(condition.skill) ?? 0, condition.atLeast));
    for (const step of quest.steps) {
      for (const objective of step.objectives) {
        if (objective.type !== 'gather') continue;
        const need = gatherLevel(objective.itemId);
        assert.ok(need, `${quest.id}/${step.id}: nothing gathers ${objective.itemId}`);
        if (need.level <= 1) continue;
        assert.ok((gates.get(need.skill) ?? 0) >= need.level, `${quest.id}/${step.id} gathers ${objective.itemId} (${need.skill} ${need.level}) with no gate`);
      }
      for (const objective of step.objectives) if (objective.type === 'reach') gates.set(objective.measure, Math.max(gates.get(objective.measure) ?? 0, objective.level));
    }
  }
});

test('novice quests wait on nothing, and every other quest shows in its offer exactly the quests it waits on', () => {
  for (const quest of QUESTS) {
    if (!quest.offeredBy) continue;
    const conditions = questOfferConditions(quest, GAME_CONTENT);
    if (quest.tier === 'novice') assert.deepEqual(conditions, [], `${quest.id} is for anybody`);
    else assert.ok(conditions.length > 0, `${quest.id} can be taken by anybody`);
    const waits = conditions.flatMap((condition) => (condition.type === 'questCompleted' ? [condition.questId] : [])).sort();
    assert.deepEqual(waits, [...(quest.offerRequires ?? [])].sort(), quest.id);
  }
});

test('somebody who does not meet the requirements of a quest is told what they are', () => {
  for (const quest of QUESTS) {
    const gates = quest.offeredBy ? questOfferConditions(quest, GAME_CONTENT).filter(({ type }) => type === 'skillLevel' || type === 'combatLevel' || type === 'questPoints') : [];
    if (gates.length === 0) continue;
    const dialogue = GAME_CONTENT.dialogues.get(GAME_CONTENT.npcs.get(quest.offeredBy!)!.dialogueId!)!;
    const told = dialogue.entries.filter(({ conditions = [] }) => conditions.some((condition) => condition.type === 'questNotStarted' && condition.questId === quest.id)).map(({ node }) => dialogue.nodes[node]!.text);
    assert.ok(told.length >= 2, `${quest.id} has nothing to say to somebody who is not ready`);
  }
});

test('the journal says when a quest is harder than its own entry requirement', () => {
  const labels = (questId: string) => questRequirements(GAME_CONTENT.quests.get(questId)!, {}, createStartingSkills(), GAME_CONTENT).map(({ label }) => label);
  assert.ok(labels('block-seven').includes('Combat level 22') && labels('block-seven').includes('Combat level 29 (recommended)'));
  assert.ok(!labels('one-more-go').some((label) => label.includes('recommended')));
});

test('a hand-in says how many of what it wants', () => {
  const vague: string[] = [];
  for (const quest of QUESTS) {
    for (const step of quest.steps) {
      for (const objective of step.objectives) {
        if (objective.type !== 'signal' || !objective.npcId) continue;
        const dialogue = GAME_CONTENT.dialogues.get(GAME_CONTENT.npcs.get(objective.npcId)!.dialogueId!)!;
        const goods = Object.values(dialogue.nodes).flatMap(({ options = [] }) => options).filter(({ effects = [] }) => effects.some((effect) => effect.type === 'emitSignal' && effect.signal === objective.signal)).flatMap(({ conditions = [] }) => conditions).filter(({ type }) => type === 'hasItem');
        for (const condition of goods) if (condition.type === 'hasItem' && (condition.count ?? 1) > 1 && !/\d|two|three|four|five/.test(objective.label)) vague.push(`${quest.id}/${step.id}`);
      }
    }
  }
  assert.deepEqual([...new Set(vague)], []);
});
