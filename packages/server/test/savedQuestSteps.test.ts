import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, GAME_CONTENT as content, type CharacterRecord } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness } from './support/testHarness.ts';

const tutorial = content.quests.get(content.newCharacter.startingQuestId!)!;

const FORMER_STEPS = [
  'wake', 'coat', 'square', 'count', 'bearings', 'landing', 'vale', 'kit', 'equip', 'gather', 'refine', 'fabricate', 'synthesise', 'provisions',
  'cook', 'supper', 'watch', 'descend', 'drone', 'brandt', 'pistol', 'study', 'focus', 'isolate', 'wisp', 'seal', 'return', 'debrief',
];

function stepAfterLogin(stepId: string, objectiveProgress: readonly number[]): string | undefined {
  const { player } = createHarness({
    content,
    prepare: (): CharacterRecord => ({
      ...createCharacterRecord({ ...createDefaultDraft(), name: 'Late Return' }, { id: 'late', accountId: 'keeper' }, content),
      quests: { [tutorial.id]: { questId: tutorial.id, status: 'active', stepId, stepIndex: FORMER_STEPS.indexOf(stepId), objectiveProgress } },
    }),
  });
  return player.record.quests[tutorial.id]?.stepId;
}

test('logging back in keeps the step a recruit was on, though steps before it were taken out', () => {
  for (const stepId of FORMER_STEPS) assert.equal(stepAfterLogin(stepId, [0, 0]), tutorial.retiredSteps?.[stepId] ?? stepId);
});

test('a recruit who had opened a locker but not seen the exchange moves on, and one who had only seen the exchange still needs a locker', () => {
  assert.equal(stepAfterLogin('bearings', [1, 0]), 'landing');
  assert.equal(stepAfterLogin('bearings', [0, 1]), 'bearings');
});
