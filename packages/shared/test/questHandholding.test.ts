import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  trackedQuest,
  npcQuestMarker,
  objectiveAreas,
  routeGoals,
  objectiveDistricts,
  activeQuests,
  objectUseFlag,
  usedObjectsOf,
  objectiveCreatureIds,
  areaGoal,
  CARDINAL_OFFSETS,
  walkGridOf,
  GAME_CONTENT,
  type ActiveQuest,
  type QuestLog,
  type RouteScene,
} from '../src/index.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';

const activeAt = (questId: string, stepIndex: number): QuestLog => ({
  [questId]: { questId, status: 'active', stepIndex, objectiveProgress: [0] },
});

const level = (id: string) => {
  const resolved = FIXTURE_CONTENT.levels.get(id);
  assert.ok(resolved);
  return resolved;
};

const sceneOf = (levelId: string): RouteScene => ({ level: level(levelId), npcPositions: new Map(), creatures: [], depletedInstances: new Set() });

const stepOf = (questId: string, stepId: string): number => FIXTURE_CONTENT.quests.get(questId)?.steps.findIndex((step) => step.id === stepId) ?? -1;

describe('quest handholding', () => {
  test('any tracked quest raises objective markers in the world', () => {
    const log = activeAt('survey', 0);
    assert.equal(npcQuestMarker('registrar', log, FIXTURE_CONTENT.quests, 'survey'), 'objective');
    assert.equal(npcQuestMarker('registrar', log, FIXTURE_CONTENT.quests, null), 'objective');
  });

  test('only the tracked quest is guided when several are active', () => {
    const log = { ...activeAt('survey', 0), ...activeAt('vault-run', stepOf('vault-run', 'enter')) };
    assert.equal(activeQuests(log, FIXTURE_CONTENT.quests).length, 2);
    assert.equal(trackedQuest(log, FIXTURE_CONTENT.quests, 'missing')?.quest.id, 'vault-run');
    assert.equal(trackedQuest(log, FIXTURE_CONTENT.quests, 'survey')?.quest.id, 'survey');
    assert.deepEqual(objectiveAreas(log, FIXTURE_CONTENT.quests, 'survey'), []);
    assert.notEqual(npcQuestMarker('registrar', log, FIXTURE_CONTENT.quests, 'vault-run'), 'objective');
    assert.deepEqual(objectiveAreas(log, FIXTURE_CONTENT.quests, 'vault-run'), [{ districtId: 'fx-field', areaId: 'vault' }]);
  });

  test('with nothing tracked the first active main quest is guided', () => {
    const log = { ...activeAt('survey', 0), ...activeAt('vault-run', 0) };
    assert.equal(trackedQuest(log, FIXTURE_CONTENT.quests, null)?.quest.id, 'vault-run');
    assert.equal(trackedQuest({}, FIXTURE_CONTENT.quests, null), undefined);
  });

  test('a talk step routes to the NPC, preferring their live position', () => {
    const tracked = trackedQuest(activeAt('survey', 0), FIXTURE_CONTENT.quests, null);
    assert.ok(tracked);
    const placed = routeGoals(tracked, sceneOf('fx-floor'), FIXTURE_CONTENT);
    assert.equal(placed.length, 1);
    assert.equal(placed[0]?.arriveAdjacent, true);
    const live = routeGoals(tracked, { ...sceneOf('fx-floor'), npcPositions: new Map([['registrar', { x: 3, y: 4 }]]) }, FIXTURE_CONTENT);
    assert.deepEqual(live, [{ point: { x: 3, y: 4 }, arriveAdjacent: true }]);
  });

  test('a fetch step routes to the object that hands out the item', () => {
    const tracked = trackedQuest(activeAt('vault-run', stepOf('vault-run', 'log')), FIXTURE_CONTENT.quests, null);
    assert.ok(tracked);
    const terminals = level('fx-floor').objects.filter((object) => object.objectId === 'vault-terminal').map((object) => object.position);
    const goals = routeGoals(tracked, sceneOf('fx-floor'), FIXTURE_CONTENT);
    assert.ok(goals.length > 0);
    assert.ok(goals.every((goal) => terminals.some((point) => point.x === goal.point.x && point.y === goal.point.y)));
  });

  test('a fetch step routes to the NPC whose dialogue hands the item over', () => {
    const tracked = trackedQuest(activeAt('vault-run', stepOf('vault-run', 'brief')), FIXTURE_CONTENT.quests, 'vault-run');
    assert.ok(tracked);
    const live = routeGoals(tracked, { ...sceneOf('fx-floor'), npcPositions: new Map([['handler', { x: 7, y: 9 }]]) }, FIXTURE_CONTENT);
    assert.deepEqual(live, [{ point: { x: 7, y: 9 }, arriveAdjacent: true }]);
    assert.ok(objectiveDistricts(tracked.objectives, FIXTURE_CONTENT).size > 0);
  });

  test('a multi-object step stops routing to the objects this character already used', () => {
    const tracked = trackedQuest(activeAt('survey', stepOf('survey', 'mark')), FIXTURE_CONTENT.quests, null);
    assert.ok(tracked);
    const marker = (instanceId: string) => level('fx-floor').objects.find((object) => object.instanceId === instanceId)?.position;
    const flags = [objectUseFlag('fx-field', 'survey-a', 0), objectUseFlag('fx-field', 'survey-c', 0), 'visited:fx-floor'];
    assert.deepEqual(usedObjectsOf(flags), ['survey-a', 'survey-c']);
    const goals = routeGoals(tracked, { ...sceneOf('fx-floor'), depletedInstances: new Set(usedObjectsOf(flags)) }, FIXTURE_CONTENT);
    const routed = (instanceId: string) => goals.some(({ point }) => point.x === marker(instanceId)?.x && point.y === marker(instanceId)?.y);
    assert.ok(routed('survey-b'));
    assert.ok(!routed('survey-a') && !routed('survey-c'));
  });

  test('a reach step routes toward its hinted objects and creatures', () => {
    const quest = FIXTURE_CONTENT.quests.get('survey');
    assert.ok(quest?.steps[0]);
    const objective = { type: 'reach', measure: 'combat', level: 25, label: 'Reach combat level 25', toward: { objects: ['survey-marker'], creatures: ['training-drone'] } } as const;
    const tracked: ActiveQuest = { quest, step: quest.steps[0], objectives: [{ objective, progress: 10, goal: 25, done: false }] };
    const creatures = [{ creatureId: 'training-drone', position: { x: 1, y: 1 } }, { creatureId: 'gloam-mite', position: { x: 2, y: 1 } }];
    const markers = level('fx-floor').objects.filter((object) => object.objectId === 'survey-marker').length;
    assert.ok(markers > 0);
    const goals = routeGoals(tracked, { ...sceneOf('fx-floor'), creatures }, FIXTURE_CONTENT);
    assert.equal(goals.length, markers + 1);
    assert.deepEqual(goals.at(-1)?.point, { x: 1, y: 1 });
    const log: QuestLog = { 'probe': { questId: 'probe', status: 'active', stepIndex: 0, objectiveProgress: [10] } };
    const quests = new Map([['probe', { ...quest, id: 'probe', steps: [{ id: 'ready', journal: 'Ready.', objectives: [objective] }] }]]);
    assert.deepEqual([...objectiveCreatureIds(log, quests, 'probe')], ['training-drone']);
  });

  test('an area step routes to the middle of the area', () => {
    const log = activeAt('vault-run', stepOf('vault-run', 'enter'));
    const tracked = trackedQuest(log, FIXTURE_CONTENT.quests, null);
    assert.ok(tracked);
    const goals = routeGoals(tracked, sceneOf('fx-floor'), FIXTURE_CONTENT);
    assert.equal(goals.length, 1);
    assert.equal(goals[0]?.arriveAdjacent, false);
  });

  test('an area step routes to a walkable tile of the area its district owns, in every shipped area', () => {
    const quest = GAME_CONTENT.quests.get('one-place-extra');
    assert.ok(quest?.steps[0]);
    for (const shipped of GAME_CONTENT.levels.values()) {
      const scene: RouteScene = { level: shipped, npcPositions: new Map(), creatures: [], depletedInstances: new Set() };
      for (const area of shipped.areas) {
        const objective = { type: 'enterArea', districtId: area.districtId, areaId: area.id, label: 'Go there' } as const;
        const goals = routeGoals({ quest, step: quest.steps[0], objectives: [{ objective, progress: 0, goal: 1, done: false }] }, scene, GAME_CONTENT);
        assert.deepEqual(goals, [{ point: areaGoal(shipped, area), arriveAdjacent: false }]);
        assert.equal(shipped.layout.districtAt(goals[0]!.point), area.districtId, area.id);
      }
    }
  });

  test('contain, craft, use and equip steps light up districts on the world map', () => {
    const open = (objective: ActiveQuest['objectives'][number]['objective']) => [{ objective, progress: 0, goal: 1, done: false }];
    assert.ok(objectiveDistricts(open({ type: 'contain', creatureId: 'well-echo', count: 1, label: 'Contain a mimic' }), GAME_CONTENT).has('reception'));
    const recipe = [...GAME_CONTENT.recipes.values()][0];
    assert.ok(recipe);
    assert.ok(objectiveDistricts(open({ type: 'craft', itemId: recipe.output.itemId, count: 1, label: 'Make one' }), GAME_CONTENT).size > 0);
    assert.ok(objectiveDistricts(open({ type: 'equipItem', itemId: 'scrap-shock-baton', label: 'Equip a baton' }), GAME_CONTENT).size > 0);
    assert.ok(objectiveDistricts(open({ type: 'useItem', itemId: 'greens-poultice', label: 'Use a poultice' }), GAME_CONTENT).size > 0);
  });

  test('every objective of every shipped quest leads the trail to somewhere people can stand', () => {
    const lost: string[] = [];
    const grids = new Map([...GAME_CONTENT.levels.values()].map((shipped) => [shipped.id, walkGridOf(GAME_CONTENT, shipped)]));
    for (const quest of GAME_CONTENT.quests.values()) {
      for (const step of quest.steps) {
        for (const objective of step.objectives) {
          if (objective.type === 'equipItem' || objective.type === 'useItem') continue;
          const tracked: ActiveQuest = { quest, step, objectives: [{ objective, progress: 0, goal: 1, done: false }] };
          const reachable = [...GAME_CONTENT.levels.values()].some((shipped) => {
            const grid = grids.get(shipped.id)!;
            return routeGoals(tracked, { level: shipped, npcPositions: new Map(), creatures: [], depletedInstances: new Set() }, GAME_CONTENT)
              .some(({ point, arriveAdjacent }) => (arriveAdjacent ? CARDINAL_OFFSETS.some(({ x, y }) => grid.isWalkable({ x: point.x + x, y: point.y + y })) : grid.isWalkable(point)));
          });
          if (!reachable) lost.push(`${quest.id}/${step.id} ${objective.label}`);
        }
      }
    }
    assert.deepEqual(lost, []);
  });

  test('every open objective of every shipped quest points the world map somewhere', () => {
    const blind = [...GAME_CONTENT.quests.values()].flatMap((quest) =>
      quest.steps.flatMap((step) =>
        step.objectives
          .filter((objective) => objective.type !== 'reach')
          .filter((objective) => objectiveDistricts([{ objective, progress: 0, goal: 1, done: false }], GAME_CONTENT).size === 0)
          .map((objective) => quest.id + '/' + step.id + ' ' + objective.type),
      ),
    );
    assert.deepEqual(blind, []);
  });
});
