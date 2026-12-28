import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countItem, createDefaultDraft, GAME_CONTENT as content, givenItems, storedCount } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { released } from './support/released.ts';
import { createHarness } from './support/testHarness.ts';

test('a reward that does not fit in a full pack waits in the locker, and none of it lands on the floor', () => {
  for (const quest of content.quests.values()) {
    const gifts = givenItems(quest.rewards);
    if (quest.category === 'tutorial' || gifts.length === 0) continue;
    const last = quest.steps.length - 1;
    const step = quest.steps[last]!;
    const h = createHarness({ content, prepare: () => {
      const record = released(createCharacterRecord({ ...createDefaultDraft(), name: 'Full Pockets' }, { id: 'full', accountId: 'full' }, content));
      return { ...record, inventory: record.inventory.map(() => ({ itemId: 'smoked-eel', quantity: 1 })), quests: { ...record.quests, [quest.id]: { questId: quest.id, status: 'active', stepId: step.id, stepIndex: last, objectiveProgress: step.objectives.map(() => 0) } } };
    } });
    for (const objective of step.objectives) {
      if (objective.type === 'talkTo') h.gameplay.raiseQuestEvent(h.player, { type: 'talkedTo', npcId: objective.npcId });
      if (objective.type === 'interactWith') h.gameplay.raiseQuestEvent(h.player, { type: 'interactedWith', objectId: objective.objectId });
      if (objective.type === 'signal') h.gameplay.raiseQuestEvent(h.player, { type: 'signal', signal: objective.signal });
    }
    assert.equal(h.player.record.quests[quest.id]?.status, 'completed', quest.id);
    for (const { itemId, count } of gifts) assert.equal(countItem(h.player.record.inventory, itemId) + storedCount(h.player.record.storage, itemId), count, `${quest.id} ${itemId}`);
    assert.equal([...h.gameplay.world.levelOf(h.player).groundItems.values()].length, 0, quest.id);
  }
});
