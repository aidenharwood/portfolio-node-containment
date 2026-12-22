import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, questOfferConditions } from '../src/index.ts';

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

test('every side quest offered in dialogue waits on a story quest', () => {
  for (const quest of QUESTS) {
    if (quest.category !== 'side' || !quest.offeredBy) continue;
    assert.ok((quest.offerRequires ?? []).length > 0, `${quest.id} can be taken before any story`);
    const conditions = questOfferConditions(quest, GAME_CONTENT);
    for (const required of quest.offerRequires ?? []) assert.ok(conditions.some((condition) => condition.type === 'questCompleted' && condition.questId === required), `${quest.id} offers before ${required} is done`);
  }
});
