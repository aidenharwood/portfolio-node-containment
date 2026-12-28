import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTAIN_INTERACTION, GAME_CONTENT, type ClientMessage, type QuestLog, type SelfState } from '@containment/shared';
import { actionsForTarget, type ActionContext } from '../src/input/worldActions.ts';
import type { GameConnection } from '../src/net/gameConnection.ts';
import { captureOf } from '../src/state/capture.ts';
import type { ClientEntity } from '../src/state/worldState.ts';

const TUTORIAL = GAME_CONTENT.quests.get(GAME_CONTENT.newCharacter.startingQuestId!)!;
const onStep = (stepId: string): QuestLog => ({ [TUTORIAL.id]: { questId: TUTORIAL.id, status: 'active', stepId, stepIndex: TUTORIAL.steps.findIndex(({ id }) => id === stepId), objectiveProgress: [0] } });
const mimic = (integrity: number) => ({ id: 'creature:mimic', kind: 'creature', name: 'Pipe Mimic', creatureId: 'well-echo', to: { x: 1, y: 1 }, vitals: { integrity, maxIntegrity: 5 } }) as unknown as ClientEntity;

function offered(quests: QuestLog, entity: ClientEntity) {
  const sent: ClientMessage[] = [];
  const self = { quests } as SelfState;
  const context: ActionContext = {
    connection: { send: (message: ClientMessage) => sent.push(message) } as unknown as GameConnection,
    selfEntityId: null,
    examine: () => {},
    markClick: () => {},
    whisper: () => {},
    captureOf: (target) => captureOf(self, target),
  };
  const actions = actionsForTarget({ kind: 'entity', entity }, context);
  actions[0]?.run();
  return { verbs: actions.map(({ verb }) => verb), sent };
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
