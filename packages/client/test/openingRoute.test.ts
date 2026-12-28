import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chebyshevDistance, createObjectWalkabilityGrid, doorTilesOf, GAME_CONTENT, innermostArea, RECEPTION, withOpenDoors, type GuidanceTarget, type QuestLog, type TilePoint } from '@containment/shared';
import { GuidanceRoute } from '../src/state/guidanceRoute.ts';
import type { WorldState } from '../src/state/worldState.ts';

const site = GAME_CONTENT.levels.get(RECEPTION)!;
const definitionOf = (id: string) => GAME_CONTENT.worldObjects.get(id);
const shut = createObjectWalkabilityGrid(site.layout, site.objects, definitionOf);
const questId = GAME_CONTENT.newCharacter.startingQuestId!;
const opening = GAME_CONTENT.quests.get(questId)!;
const target: GuidanceTarget = { kind: 'quest', questId };

const doorsAfter = (stepIndex: number): ReadonlySet<string> => {
  const flags = new Set(opening.steps.slice(0, stepIndex).flatMap(({ onComplete = [] }) => onComplete).flatMap((effect) => (effect.type === 'setFlag' ? [effect.flag] : [])));
  return new Set(site.objects.flatMap(({ objectId }) => (definitionOf(objectId)?.door?.conditions.every((condition) => condition.type === 'hasFlag' && flags.has(condition.flag)) ? [objectId] : [])));
};

function trailFrom(origin: TilePoint, stepIndex: number): { readonly trail: readonly TilePoint[]; readonly walkable: (point: TilePoint) => boolean } {
  const openDoors = doorsAfter(stepIndex);
  const grid = withOpenDoors(shut, site.layout, doorTilesOf(site.objects, definitionOf), (id) => openDoors.has(id));
  const step = opening.steps[stepIndex]!;
  const quests: QuestLog = { [questId]: { questId, status: 'active', stepId: step.id, stepIndex, objectiveProgress: step.objectives.map(() => 0) } };
  const world = {
    selfEntity: { to: origin }, self: { quests, discoveredStations: [], openPassages: [], closedPlaces: [] }, zone: { definition: site, layout: site.layout, grid },
    openDoors, entities: new Map(), depletedObjects: new Set<string>(), usedObjects: new Set<string>(),
  } as unknown as WorldState;
  const guidance = new GuidanceRoute(world, GAME_CONTENT);
  let trail: readonly TilePoint[] = [];
  for (let turn = 0; turn < 200 && trail.length === 0; turn++) trail = [...guidance.current(turn * 1000, target)];
  return { trail, walkable: (point) => grid.isWalkable(point) };
}

test('the trail on the ground leads a recruit round Reception, room by room, to the boat', () => {
  const ROOMS = [['wake', 'Drying Room'], ['garden', 'Winter Garden'], ['forage', 'Winter Garden'], ['workshop', 'Workshop'], ['salvage', 'Workshop'], ['infirmary', 'Infirmary'], ['range', 'Firing Line'], ['cashier', 'Cash Office'], ['records', 'Records'], ['leave', 'Boathouse']] as const;
  let at = GAME_CONTENT.newCharacter.startingLocation.position;
  for (const [stepId, room] of ROOMS) {
    const { trail, walkable } = trailFrom(at, opening.steps.findIndex(({ id }) => id === stepId));
    assert.ok(trail.length > 1, `${stepId} has no trail from ${at.x},${at.y}`);
    assert.ok(trail.every((point, index) => index === 0 || (walkable(point) && chebyshevDistance(point, trail[index - 1]!) === 1)), `${stepId} has a broken trail`);
    at = trail.at(-1)!;
    assert.equal(innermostArea(site.areas, at)?.name, room, stepId);
  }
});
