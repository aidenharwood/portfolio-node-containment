import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_MODELS, drawBlueprint, findPlayerScaleIssues, GAME_CONTENT, PLAYER_SCALE, type WorldObjectDefinition, type WorldObjectModel } from '../src/index.ts';

const drawn = (over: Partial<WorldObjectDefinition>): string[] => {
  const model = Object.keys(BUILDING_MODELS)[0] as WorldObjectModel;
  const definition: WorldObjectDefinition = { id: 'test-building', name: 'Test', examine: 'Test.', model, footprint: { width: 3, height: 2 }, blocksMovement: true, interactions: [], ...over };
  return findPlayerScaleIssues({ worldObjects: new Map([[definition.id, definition]]) });
};

test('every size follows from the player: the doorway clears the tallest, the storey clears the doorway', () => {
  assert.ok(PLAYER_SCALE.person < PLAYER_SCALE.tallest);
  assert.ok(PLAYER_SCALE.tallest < PLAYER_SCALE.doorway);
  assert.ok(PLAYER_SCALE.doorway + 0.25 <= PLAYER_SCALE.storey);
  assert.ok(PLAYER_SCALE.storey >= PLAYER_SCALE.person * 1.5);
});

test('every building in the game is at player scale', () => {
  assert.deepEqual(findPlayerScaleIssues(GAME_CONTENT), []);
  const used = new Set([...GAME_CONTENT.worldObjects.values()].map(({ model }) => model));
  for (const model of Object.keys(BUILDING_MODELS)) assert.ok(used.has(model as WorldObjectModel), `nothing in the game uses the building model ${model}`);
});

test('a building is never scaled down or squeezed onto a single row of tiles', () => {
  assert.deepEqual(drawn({}), []);
  assert.deepEqual(drawn({ modelScale: 1.5 }), []);
  assert.match(drawn({ modelScale: 0.7 }).join(), /never scaled down/);
  assert.match(drawn({ footprint: { width: 3, height: 1 } }).join(), /less than 2 tiles/);
  assert.equal(drawn({ model: 'streetBench', modelScale: 0.7, footprint: { width: 1, height: 1 } }).length, 0);
});

test('a building too small to walk about in is refused when its map is drawn', () => {
  const house = (width: number) => () => drawBlueprint({ width: 24, height: 24 }, [
    { kind: 'room', id: 'ground', rect: { x: 1, y: 1, width: 22, height: 22 }, floor: 'paving', shape: 'rect' },
    { kind: 'building', id: 'house', rect: { x: 6, y: 6, width, height: 6 }, floor: 'boards', wall: 'brick', doors: [{ side: 'south', width: 1 }] },
  ]);
  assert.throws(house(PLAYER_SCALE.room - 1), /at least 4 tiles across/);
  assert.doesNotThrow(house(PLAYER_SCALE.room));
});
