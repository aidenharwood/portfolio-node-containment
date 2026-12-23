import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CENTRAL, chebyshevDistance, createObjectWalkabilityGrid, FLOODLINE, GAME_CONTENT, innermostArea, type GuidanceTarget, type QuestLog, type TilePoint } from '@containment/shared';
import { GuidanceRoute } from '../src/state/guidanceRoute.ts';
import type { WorldState } from '../src/state/worldState.ts';

const city = GAME_CONTENT.levels.get(FLOODLINE)!;
const grid = createObjectWalkabilityGrid(city.layout, city.objects, (id) => GAME_CONTENT.worldObjects.get(id));
const questId = GAME_CONTENT.newCharacter.startingQuestId!;
const opening = GAME_CONTENT.quests.get(questId)!;
const target: GuidanceTarget = { kind: 'quest', questId };

function trailFrom(origin: TilePoint, stepId: string): readonly TilePoint[] {
  const stepIndex = opening.steps.findIndex(({ id }) => id === stepId);
  const quests: QuestLog = { [questId]: { questId, status: 'active', stepId, stepIndex, objectiveProgress: opening.steps[stepIndex]!.objectives.map(() => 0) } };
  const world = {
    selfEntity: { to: origin }, self: { quests, discoveredStations: [], openPassages: [], studiedCreatures: [] }, zone: { definition: city, layout: city.layout, grid },
    openDoors: new Set<string>(), entities: new Map(), depletedObjects: new Set<string>(), usedObjects: new Set<string>(),
  } as unknown as WorldState;
  const guidance = new GuidanceRoute(world, GAME_CONTENT);
  let trail: readonly TilePoint[] = [];
  for (let turn = 0; turn < 200 && trail.length === 0; turn++) trail = [...guidance.current(turn * 1000, target)];
  return trail;
}

test('the trail on the ground leads a recruit from the pier to the laundry, up to Exchange Square and across to the scanner', () => {
  const areaAt = (point: TilePoint) => innermostArea(city.areas, point)?.id;
  let at = GAME_CONTENT.newCharacter.startingLocation.position;
  assert.equal(areaAt(at), 'pier');
  for (const [stepId, area] of [['wake', 'pier'], ['coat', 'wash-laundry'], ['square', 'exchange-square'], ['count', 'exchange-square'], ['bearings', 'exchange-square'], ['landing', 'plaza'], ['vale', 'plaza']] as const) {
    const trail = trailFrom(at, stepId);
    assert.ok(trail.length > 1, `${stepId} has no trail from ${at.x},${at.y}`);
    assert.ok(trail.every((point, index) => index === 0 || (grid.isWalkable(point) && chebyshevDistance(point, trail[index - 1]!) === 1)), `${stepId} has a broken trail`);
    at = trail.at(-1)!;
    assert.equal(areaAt(at), area, stepId);
  }
});

test('the walk to Exchange Square goes over the bridge and in at its edge, and the scanner is a short walk from it', () => {
  const laundry = city.npcs.find(({ npcId }) => npcId === 'washer-mina')!.position;
  const trail = trailFrom(city.layout.toLevelPoint(FLOODLINE, { x: 6, y: 64 }), 'square');
  assert.ok(chebyshevDistance(laundry, trail[0]!) < 8);
  assert.equal(city.layout.districtAt(trail.at(-1)!), CENTRAL);
  assert.ok(trail.length < 110, `${trail.length} steps`);
});
