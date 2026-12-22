import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { GAME_CONTENT, pendingQuest, questRequirements, SKILL_IDS, trackedQuest, type DialogueDefinition, type QuestLog, type SkillExperience } from '../src/index.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';

const done = (...ids: string[]): QuestLog =>
  Object.fromEntries(ids.map((questId) => [questId, { questId, status: 'completed' as const, stepIndex: 0, objectiveProgress: [] }]));

const fresh = Object.fromEntries(SKILL_IDS.map((id) => [id, 0])) as SkillExperience;

const OFFERED = 'the-last-passenger';

describe('quest requirements', () => {
  test('lists prerequisite quests and dialogue gates', () => {
    const quest = FIXTURE_CONTENT.quests.get('survey');
    assert.ok(quest);
    const gated = { ...quest, offeredBy: 'registrar', offerRequires: ['vault-run'] };
    const dialogue: DialogueDefinition = {
      id: 'registrar',
      entries: [{ node: 'offer', conditions: [{ type: 'skillLevel', skill: 'engineering', atLeast: 8 }] }],
      nodes: { offer: { speaker: 'npc', text: 'Work?', effects: [{ type: 'startQuest', questId: 'survey' }], next: null } },
    };
    const content = { ...FIXTURE_CONTENT, quests: new Map([...FIXTURE_CONTENT.quests, ['survey', gated]]), dialogues: new Map([...FIXTURE_CONTENT.dialogues, ['registrar', dialogue]]) };
    const requirements = questRequirements(gated, {}, fresh, content);
    const labels = requirements.map((requirement) => requirement.label);
    assert.ok(labels.includes(`Complete ${FIXTURE_CONTENT.quests.get('vault-run')?.name}`), labels.join());
    assert.ok(labels.includes('Engineering level 8'), labels.join());
    assert.ok(requirements.every((requirement) => !requirement.met || requirement.recommended));
  });

  test('a completed prerequisite is met', () => {
    const quest = GAME_CONTENT.quests.get(OFFERED);
    assert.ok(quest?.offerRequires?.length);
    const before = questRequirements(quest, {}, fresh, GAME_CONTENT).filter((requirement) => requirement.label.startsWith('Complete'));
    assert.ok(before.length > 0 && before.every((requirement) => !requirement.met));
    const after = questRequirements(quest, done(...quest.offerRequires), fresh, GAME_CONTENT).filter((requirement) => requirement.label.startsWith('Complete'));
    assert.ok(after.every((requirement) => requirement.met));
  });
});

describe('tracking an unstarted quest', () => {
  test('routes to the quest giver', () => {
    const tracked = trackedQuest({}, GAME_CONTENT.quests, OFFERED, GAME_CONTENT.npcs);
    assert.equal(tracked?.quest.id, OFFERED);
    const objective = tracked?.objectives[0]?.objective;
    assert.equal(objective?.type, 'talkTo');
    assert.equal(objective?.type === 'talkTo' && objective.npcId, GAME_CONTENT.quests.get(OFFERED)?.offeredBy);
  });

  test('a started quest is not pending', () => {
    const log: QuestLog = { [OFFERED]: { questId: OFFERED, status: 'active', stepIndex: 0, objectiveProgress: [0] } };
    assert.equal(pendingQuest(log, GAME_CONTENT.quests, OFFERED), undefined);
    assert.equal(pendingQuest(done(OFFERED), GAME_CONTENT.quests, OFFERED), undefined);
  });
});
