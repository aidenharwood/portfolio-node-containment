import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, placedObjectsByLevel, type ObjectPlacement, type SandboxSpawn } from '@containment/shared';
import { catalogueOf, nameOf, searchCatalogue } from '../src/dev/catalogue.ts';
import { clampedInteger } from '../src/dev/numberField.ts';
import { LevelScene } from '../src/render/world/levelScene.ts';
import './support/cache.ts';

const LEVEL = GAME_CONTENT.levels.get('floodline')!;

const lamp = (instanceId: string, x: number): ObjectPlacement => ({ instanceId, objectId: 'street-lamp', position: { x, y: 75 }, facing: 'west' });

const countMeshes = (scene: LevelScene): number => {
  let count = 0;
  scene.root.traverse(() => count++);
  return count;
};

test('objects placed in the sandbox are drawn, lit and pickable, and leave nothing behind', () => {
  const scene = new LevelScene({ definition: LEVEL, layout: LEVEL.layout }, { workers: false });
  const empty = countMeshes(scene);
  scene.showPlaced([]);
  assert.equal(scene.levelId, 'floodline');
  scene.showPlaced([lamp('sandbox-1', 154)]);
  const one = countMeshes(scene);
  assert.ok(one > empty);
  assert.equal(scene.objects.get('sandbox-1')?.definition.id, 'street-lamp');
  assert.equal(scene.lights.length, 1);
  scene.showPlaced([lamp('sandbox-1', 154), lamp('sandbox-2', 156)]);
  assert.equal(scene.lights.length, 2);
  scene.showPlaced([lamp('sandbox-2', 156)]);
  assert.deepEqual([...scene.objects.keys()], ['sandbox-2']);
  assert.equal(countMeshes(scene), one, 'the beam of a removed lamp goes with it');
  scene.showPlaced([]);
  assert.equal(scene.lights.length, 0);
  assert.equal(scene.objects.size, 0);
  scene.dispose();
});

test('only placed objects are drawn from the sandbox, each on its own level', () => {
  const spawn = (instanceId: string, kind: SandboxSpawn['kind'], levelId: string): SandboxSpawn => ({ instanceId, kind, definitionId: 'crate', levelId, position: { x: 1, y: 2 }, facing: 'east' });
  const placed = placedObjectsByLevel([spawn('a', 'object', 'one'), spawn('b', 'npc', 'one'), spawn('c', 'object', 'two')]);
  assert.deepEqual(placed.get('one'), [{ instanceId: 'a', objectId: 'crate', position: { x: 1, y: 2 }, facing: 'east' }]);
  assert.deepEqual(placed.get('two')?.map(({ instanceId }) => instanceId), ['c']);
});

test('the spawner lists all of the content and finds it by name, id or type', () => {
  assert.deepEqual(
    (['item', 'npc', 'creature', 'object'] as const).map((kind) => catalogueOf(kind).length),
    [GAME_CONTENT.items.size, GAME_CONTENT.npcs.size, GAME_CONTENT.creatures.size, GAME_CONTENT.worldObjects.size],
  );
  assert.deepEqual(searchCatalogue(catalogueOf('object'), 'STREET-lamp').map(({ id }) => id), ['street-lamp']);
  assert.ok(searchCatalogue(catalogueOf('creature'), 'boss').length > 0);
  assert.deepEqual(searchCatalogue(catalogueOf('item'), 'nothing is called this'), []);
  assert.equal(nameOf('object', 'street-lamp'), 'Street Lamp');
});

test('a number field keeps what is typed inside its range', () => {
  assert.deepEqual(['999', '-3', '12.9', '', 'abc'].map((text) => clampedInteger(text, 1, 200, 7)), [200, 1, 12, 7, 7]);
});
