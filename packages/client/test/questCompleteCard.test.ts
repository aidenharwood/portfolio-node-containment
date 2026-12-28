import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { QuestLog } from '@containment/shared';
import { justFinished } from '../src/hud/questCompleteCard.ts';

const at = (questId: string, status: 'active' | 'completed'): QuestLog => ({ [questId]: { questId, status, stepIndex: 0, objectiveProgress: [] } });

test('a quest is announced when it goes from under way to finished, and at no other time', () => {
  const names = (before: QuestLog, after: QuestLog) => justFinished(before, after).map(({ id }) => id);
  assert.deepEqual(names(at('delicates', 'active'), at('delicates', 'completed')), ['delicates']);
  assert.deepEqual(names(at('delicates', 'completed'), at('delicates', 'completed')), []);
  assert.deepEqual(names({}, at('delicates', 'completed')), [], 'one found already finished on arrival');
  assert.deepEqual(names({}, at('delicates', 'active')), []);
  assert.deepEqual(names(at('the-long-blink', 'active'), at('the-long-blink', 'completed')), [], 'a retired quest');
});
