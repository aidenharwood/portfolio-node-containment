import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTAIN_INTERACTION, createStartingSkills, experienceForLevel, GAME_CONTENT, type ClientMessage, type EntityMark, type NoticeId, type QuestLog, type SelfState } from '@containment/shared';
import { actionsForTarget, type ActionContext } from '../src/input/worldActions.ts';
import type { GameConnection } from '../src/net/gameConnection.ts';
import type { PickTarget } from '../src/render/pickTarget.ts';
import { captureOf } from '../src/state/capture.ts';
import { effectOf, isAimed, refusalOf, type AimedNotice } from '../src/state/notices.ts';
import type { ClientEntity } from '../src/state/worldState.ts';

const TUTORIAL = GAME_CONTENT.quests.get(GAME_CONTENT.newCharacter.startingQuestId!)!;
const onStep = (stepId: string): QuestLog => ({ [TUTORIAL.id]: { questId: TUTORIAL.id, status: 'active', stepId, stepIndex: TUTORIAL.steps.findIndex(({ id }) => id === stepId), objectiveProgress: [0] } });
const creature = (creatureId: string, integrity: number, maxIntegrity: number, marks: readonly EntityMark[] = []) =>
  ({ id: 'creature:mimic', kind: 'creature', name: 'Pipe Mimic', creatureId, to: { x: 1, y: 1 }, dyingAt: null, marks: new Set(marks), vitals: { integrity, maxIntegrity } }) as unknown as ClientEntity;
const mimic = (integrity: number) => creature('well-echo', integrity, 5);

const NO_NOTICES = { psionics: 1, traces: [], aimed: null } as const;
const TRACES = ['trace-dust', 'culvert-trace', 'amber-trace', 'hull-trace', 'red-trace', 'vault-trace'];

function offered(quests: QuestLog, entity: ClientEntity, stationery: Stationery = NO_NOTICES) {
  return offeredOn({ kind: 'entity', entity }, quests, stationery);
}

interface Stationery {
  readonly psionics: number;
  readonly traces: readonly string[];
  readonly aimed: NoticeId | null;
}

const STANDING = { x: 1, y: 1 };

const formOf = (id: NoticeId | null): AimedNotice | null => {
  const notice = id === null ? undefined : GAME_CONTENT.notices.get(id);
  return notice && isAimed(notice) ? notice : null;
};

function offeredOn(target: PickTarget, quests: QuestLog, { psionics, traces, aimed }: Stationery) {
  const sent: ClientMessage[] = [];
  const refused: string[] = [];
  const self = { quests, skills: createStartingSkills({ psionics: experienceForLevel(psionics) }), inventory: traces.map((itemId) => ({ itemId, quantity: 5 })) } as unknown as SelfState;
  const context: ActionContext = {
    connection: { send: (message: ClientMessage) => sent.push(message) } as unknown as GameConnection,
    selfEntityId: null,
    examine: () => {},
    markClick: () => {},
    whisper: () => {},
    captureOf: (target) => captureOf(self, target),
    inHand: formOf(aimed),
    refusalOf: (notice, on) => refusalOf(self, STANDING, notice, on),
    refuse: (text) => refused.push(text),
  };
  const actions = actionsForTarget(target, context);
  actions[0]?.run();
  return { verbs: actions.map(({ verb }) => verb), blocked: actions[0]?.blocked ?? null, sent, refused };
}

test('a creature is only for fighting, unless a quest wants it alive', () => {
  assert.deepEqual(offered({}, mimic(5)).verbs, ['Attack', 'Examine']);
  assert.deepEqual(offered({}, mimic(1)).verbs, ['Attack', 'Examine']);
  assert.deepEqual(offered(onStep('contain'), mimic(5)).verbs, ['Attack', 'Contain', 'Examine']);
});

test('a plain click contains a creature once it is weak enough', () => {
  const { verbs, sent } = offered(onStep('contain'), mimic(1));
  assert.deepEqual(verbs, ['Contain', 'Attack', 'Examine']);
  assert.deepEqual(sent, [{ type: 'world.interact', targetKind: 'creature', instanceId: 'mimic', interactionIndex: CONTAIN_INTERACTION }]);
});

const holding = (aimed: NoticeId | null) => ({ psionics: 95, traces: TRACES, aimed });
const BOSS = [...GAME_CONTENT.creatures.values()].find(({ encounter }) => encounter)!;
const dropped = (x: number): PickTarget => ({ kind: 'groundItem', item: { id: 'ground:1', itemId: 'trace-dust', quantity: 1, position: { x, y: 1 }, owned: true } });

test('notices stay out of the menus until one is in hand', () => {
  assert.deepEqual(offered({}, mimic(5), holding(null)).verbs, ['Attack', 'Examine']);
  assert.deepEqual(offeredOn(dropped(4), {}, holding(null)).verbs, ['Take', 'Walk here', 'Examine']);
});

test('a form in hand is served by a plain click', () => {
  const served = offered({}, mimic(5), holding('stay-of-action'));
  assert.deepEqual(served.verbs, ['Serve Stay of Action', 'Attack', 'Examine']);
  assert.deepEqual(served.sent, [{ type: 'psionics.serve', noticeId: 'stay-of-action', on: { kind: 'creature', instanceId: 'mimic' } }]);
  const claimed = offeredOn(dropped(4), {}, holding('repossession'));
  assert.deepEqual(claimed.verbs, ['Serve Repossession', 'Take', 'Walk here', 'Examine']);
  assert.deepEqual(claimed.sent, [{ type: 'psionics.serve', noticeId: 'repossession', on: { kind: 'groundItem', groundItemId: 'ground:1' } }]);
});

test('each form only goes with its own kind of target', () => {
  assert.deepEqual(offered({}, mimic(5), holding('repossession')).verbs, ['Attack', 'Examine']);
  assert.deepEqual(offeredOn(dropped(4), {}, holding('downgrade')).verbs, ['Take', 'Walk here', 'Examine']);
});

test('a form that would do nothing is refused with the reason, and does not start a fight', () => {
  const refusal = (entity: ClientEntity, aimed: NoticeId, quests: QuestLog = {}) => {
    const { blocked, sent, refused } = offered(quests, entity, holding(aimed));
    assert.deepEqual(sent, []);
    assert.equal(refused.length, 1);
    return blocked;
  };
  assert.equal(refusal(creature(BOSS.id, 100, 100), 'stay-of-action'), 'Does not recognise the form');
  assert.equal(refusal(creature('well-echo', 5, 5, ['downgraded']), 'downgrade'), 'Already downgraded');
  assert.equal(refusal(mimic(5), 'final-notice'), 'Only at 1 integrity or less');
  assert.equal(refusal(mimic(1), 'final-notice', onStep('contain')), 'Wanted alive');
  assert.equal(offeredOn(dropped(10), {}, holding('repossession')).blocked, 'Only within 8 tiles');
  assert.equal(offered({}, creature(BOSS.id, 100, 100), holding('downgrade')).blocked, null);
});

test('every notice says what it does, from its own numbers', () => {
  const effect = (id: NoticeId) => effectOf(GAME_CONTENT.notices.get(id)!);
  assert.equal(effect('stay-of-action'), 'The creature cannot move for 6s.');
  assert.equal(effect('no-such-person'), 'Creatures ignore you for 2 min, or until you attack.');
  assert.equal(effect('joint-liability'), 'Up to 3 creatures nearby take 50% of the damage as well, for 12s.');
  for (const notice of GAME_CONTENT.notices.values()) assert.ok(effectOf(notice).endsWith('.'), notice.id);
});
