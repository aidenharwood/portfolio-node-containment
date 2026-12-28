import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceQuest, realignedProgress, awaitsContainment, creatureIdsForObjective, GAME_CONTENT, npcIdsForObjective, objectIdsForObjective, objectiveDistricts, startQuest, storyLead, trackedQuest, type QuestDefinition, type QuestLog, type QuestObjective, type QuestStateProbe } from '../src/index.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';

const { quests, npcs } = GAME_CONTENT;
const probe: QuestStateProbe = { countItem: () => 0, isEquipped: () => false, levelOf: () => 0 };
const vault = FIXTURE_CONTENT.quests.get('vault-run')!;
const errand = FIXTURE_CONTENT.quests.get('survey')!;
const sequel: QuestDefinition = { ...vault, id: 'vault-sealed', name: 'Vault Sealed', offerRequires: [vault.id], offeredBy: 'medic' };
const fate: QuestDefinition = {
  ...vault,
  id: 'warden-fate',
  steps: vault.steps.map((step) =>
    step.id === 'warden'
      ? {
          ...step,
          either: true,
          objectives: [{ type: 'defeat', creatureId: 'hollow-warden', count: 1, label: 'End it' }, { type: 'contain', creatureId: 'hollow-warden', count: 1, label: 'Hold it' }],
          outcomes: [[{ type: 'setFlag', flag: 'warden:ended' }], [{ type: 'setFlag', flag: 'warden:contained' }]],
        }
      : step,
  ),
};
const known = new Map([vault, errand, sequel, fate].map((quest) => [quest.id, quest]));
const people = FIXTURE_CONTENT.npcs;
const finished: QuestLog = { [vault.id]: { questId: vault.id, status: 'completed', stepIndex: 0, objectiveProgress: [] } };
const started = (questId: string, stepIndex = 0): QuestLog => ({ [questId]: { questId, status: 'active', stepIndex, objectiveProgress: [0, 0] } });

test('where the story stops between two quests, the tracker names who carries it on', () => {
  assert.equal(storyLead(finished, known, people)?.quest.id, sequel.id);
  assert.equal(trackedQuest(finished, known, vault.id, people)?.quest.id, sequel.id);
  const objective = storyLead(finished, known, people)?.objectives[0]?.objective;
  assert.equal(objective?.type === 'talkTo' && objective.npcId, 'medic');
});

test('a side quest in hand stays tracked while the story waits, and the lead goes quiet once the story is under way', () => {
  const aside = { ...finished, ...started(errand.id) };
  assert.equal(trackedQuest(aside, known, null, people)?.quest.id, errand.id);
  assert.equal(storyLead(aside, known, people)?.quest.id, sequel.id);
  assert.equal(storyLead({ ...finished, ...started(sequel.id) }, known, people), undefined);
  assert.equal(storyLead({}, known, people), undefined);
});

test('a creature the story leaves to the player can be ended or contained, and the story knows which', () => {
  const stepIndex = fate.steps.findIndex(({ id }) => id === 'warden');
  const flagsAfter = (contained: boolean): string[] => {
    const at = { questId: fate.id, status: 'active' as const, stepIndex, stepId: 'warden', objectiveProgress: [0, 0] };
    const { completedSteps, progress } = advanceQuest(fate, at, { type: 'defeated', creatureId: 'hollow-warden', contained }, probe);
    assert.equal(progress.stepId, 'deliver');
    return completedSteps.flatMap(({ onComplete }) => onComplete ?? []).flatMap((effect) => (effect.type === 'setFlag' ? [effect.flag] : []));
  };
  assert.deepEqual(flagsAfter(false), ['warden:ended']);
  assert.deepEqual(flagsAfter(true), ['warden:contained']);
  assert.equal(awaitsContainment(started(fate.id, stepIndex), known, 'hollow-warden'), true);
  assert.equal(awaitsContainment(started(vault.id, stepIndex), known, 'hollow-warden'), true);
});

test('an item that comes off a creature is looked for on that creature', () => {
  const objective: QuestObjective = { type: 'obtainItem', itemId: 'trace-dust', count: 2, from: ['well-echo'], label: '' };
  assert.deepEqual(creatureIdsForObjective(objective), ['well-echo']);
  assert.equal(objectIdsForObjective(objective, GAME_CONTENT.worldObjects, GAME_CONTENT.recipes).size, 0);
  assert.equal(npcIdsForObjective(objective, npcs, GAME_CONTENT.dialogues, GAME_CONTENT.shops).size, 0);
});

test('the map stops pointing at shops once the thing to equip is held', () => {
  const active = [{ objective: { type: 'equipItem', itemId: 'scrap-coil-pistol', label: '' } as const, progress: 0, goal: 1, done: false }];
  assert.ok(objectiveDistricts(active, GAME_CONTENT).size > 0);
  assert.equal(objectiveDistricts(active, GAME_CONTENT, () => true).size, 0);
});

test('a recruit already training resumes at the step they saved', () => {
  const tutorial = quests.get(GAME_CONTENT.newCharacter.startingQuestId!)!;
  const fresh = startQuest(tutorial, probe).progress;
  assert.equal(fresh.stepId, 'wake');
  const old = { ...fresh, stepId: 'ranged', stepIndex: 1, objectiveProgress: [1, 0] };
  const resumed = realignedProgress(tutorial, old);
  assert.equal(tutorial.steps[resumed.stepIndex]?.id, 'ranged');
  assert.deepEqual(resumed.objectiveProgress, [1, 0]);
});

test('a kill cannot substitute for a live capture', () => {
  const quest = quests.get(GAME_CONTENT.newCharacter.startingQuestId!)!;
  const stepIndex = quest.steps.findIndex((step) => step.id === 'contain');
  const current = { ...startQuest(quest, probe).progress, stepId: 'contain', stepIndex, objectiveProgress: [0] };
  const kill = advanceQuest(quest, current, { type: 'defeated', creatureId: 'well-echo' }, probe);
  assert.equal(kill.progress.stepId, 'contain');
  const substitute = advanceQuest(quest, kill.progress, { type: 'contained', creatureId: 'c4-blink' }, probe);
  assert.equal(substitute.progress.stepId, 'contain');
  const caught = advanceQuest(quest, substitute.progress, { type: 'contained', creatureId: 'well-echo' }, probe);
  assert.equal(caught.progress.stepId, 'cashier');
});

test('Reception leaves people free: no story leads until Halden has been helped, and then it is the fourth toothbrush', () => {
  const done = (...ids: string[]): QuestLog => Object.fromEntries(ids.map((questId) => [questId, { questId, status: 'completed' as const, stepIndex: 0, objectiveProgress: [] }]));
  const reception = GAME_CONTENT.newCharacter.startingQuestId!;
  assert.equal(storyLead(done(reception), quests, npcs), undefined);
  assert.equal(trackedQuest(done(reception), quests, null, npcs), undefined);
  assert.equal(storyLead(done(reception, 'the-late-mr-halden'), quests, npcs)?.quest.id, 'the-fourth-toothbrush');
});
