import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT as content, questPointsEarned, questPointsOf, type QuestDefinition } from '@containment/shared';
import { QuestRunner } from './support/questRunner.ts';

const tutorial = content.quests.get(content.newCharacter.startingQuestId!)!;

function playEverything(runner: QuestRunner): string[] {
  const order: string[] = [];
  const finish = (quest: QuestDefinition): void => {
    runner.finish(quest);
    order.push(quest.id);
  };
  finish(tutorial);
  assert.equal(runner.player.levelId, content.newCharacter.releaseLocation!.levelId);
  runner.train(70);
  for (let next = [...content.quests.values()].find((quest) => runner.canStart(quest)); next; next = [...content.quests.values()].find((quest) => runner.canStart(quest))) {
    runner.start(next);
    finish(next);
  }
  return order;
}

for (const [name, choose] of [
  ['the first answer', <T>(ways: readonly T[]): T => ways[0]!],
  ['the last answer', <T>(ways: readonly T[]): T => ways.at(-1)!],
] as const) {
  test(`one operative can play every quest from Reception to the roof of the Relay, always giving ${name}`, () => {
    const runner = new QuestRunner(choose);
    const order = playEverything(runner);
    const missed = [...content.quests.keys()].filter((id) => !order.includes(id));
    assert.deepEqual(missed, []);
    assert.equal(questPointsEarned(runner.player.record.quests, content.quests), [...content.quests.values()].reduce((sum, quest) => sum + questPointsOf(quest), 0));
    const left = runner.player.record.inventory.flatMap((stack) => (stack && content.items.get(stack.itemId)?.category === 'quest' ? [stack.itemId] : []));
    assert.deepEqual(left, [], 'finished quests leave nothing behind in the pack');
  });
}
