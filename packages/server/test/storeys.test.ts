import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createDefaultDraft, type CharacterRecord, type WorldLocation } from '@containment/shared';
import { storeyContent } from '../../shared/test/fixtures/storeys.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { restoreLocation, storeLocation } from '../src/characters/storedLocation.ts';
import { createHarness, RecordingSink, type Harness } from './support/testHarness.ts';

const CONTENT = storeyContent();
const FOOT_OF_STAIRS: WorldLocation = { levelId: 'tower', position: { x: 7, y: 7 } };

const standingAt = (location: WorldLocation) => (record: CharacterRecord): CharacterRecord => ({ ...record, location });

const inTower = (location: WorldLocation = FOOT_OF_STAIRS): Harness => createHarness({ content: CONTENT, prepare: standingAt(location) });

const climb = (harness: Harness, instanceId: string, interactionIndex = 0): void => {
  harness.send({ type: 'world.interact', targetKind: 'object', instanceId, interactionIndex });
  harness.ticksUntil(() => harness.player.pendingInteraction === null);
};

describe('climbing', () => {
  test('stairs lift a player one storey at a time and stay under the same spot', () => {
    const harness = inTower();
    climb(harness, 'tower-street-stairs');
    assert.deepEqual([harness.player.levelId, harness.player.position], ['tower-2', { x: 7, y: 7 }]);
    climb(harness, 'tower-upper-stairs');
    assert.deepEqual([harness.player.levelId, harness.player.position], ['tower-3', { x: 7, y: 7 }]);
    climb(harness, 'tower-roof-stairs');
    climb(harness, 'tower-upper-stairs', 1);
    assert.deepEqual([harness.player.levelId, harness.player.position], ['tower', { x: 7, y: 7 }]);
    assert.deepEqual(harness.sink.messages.filter((message) => message.type === 'world.entered').map((message) => message.levelId), ['tower', 'tower-2', 'tower-3', 'tower-2', 'tower']);
  });

  test('stairs cannot be used from another storey', () => {
    const harness = inTower();
    harness.send({ type: 'world.interact', targetKind: 'object', instanceId: 'tower-upper-stairs', interactionIndex: 0 });
    assert.equal(harness.player.levelId, 'tower');
    assert.equal(harness.player.pendingInteraction, null);
  });

  test('a player walks about on a storey and cannot step off it', () => {
    const harness = inTower({ levelId: 'tower-2', position: { x: 7, y: 7 } });
    harness.send({ type: 'world.walk', target: { x: 14, y: 6 } });
    harness.ticksUntil(() => harness.player.path.length === 0);
    assert.deepEqual(harness.player.position, { x: 14, y: 6 });
    harness.send({ type: 'world.walk', target: { x: 14, y: 10 } });
    harness.ticksUntil(() => harness.player.path.length === 0);
    assert.equal(harness.player.levelId, 'tower-2');
    assert.notEqual(harness.gameplay.world.levelOf(harness.player).layout.tileAt(harness.player.position), 'void');
  });

  test('people on another storey are out of sight, and come into sight by climbing', () => {
    const harness = inTower();
    const sink = new RecordingSink();
    const record = createCharacterRecord({ ...createDefaultDraft(), name: 'Upstairs' }, { id: 'character-2', accountId: 'account-2' }, CONTENT);
    const upstairs = harness.gameplay.enterWorld({ ...record, location: { levelId: 'tower-2', position: { x: 9, y: 7 } } }, sink);
    assert.equal(sink.last('world.entered')?.entities.some((entity) => entity.id === harness.player.entityId), false);
    climb(harness, 'tower-street-stairs');
    assert.ok(sink.messages.some((message) => message.type === 'world.entitySpawned' && message.entity.id === harness.player.entityId));
    assert.ok(harness.sink.last('world.entered')?.entities.some((entity) => entity.id === upstairs.entityId));
    climb(harness, 'tower-upper-stairs', 1);
    assert.ok(sink.messages.some((message) => message.type === 'world.entityDespawned' && message.entityId === harness.player.entityId));
  });

  test('climbing keeps a player in the layer they came from', () => {
    const harness = inTower();
    const world = harness.gameplay.world;
    const capacity = CONTENT.levels.get('tower')?.capacity ?? 50;
    const crowd = Array.from({ length: capacity }, (_, index) => {
      const record = createCharacterRecord({ ...createDefaultDraft(), name: `Neighbour ${index}` }, { id: `neighbour-${index}`, accountId: `account-${index + 10}` }, CONTENT);
      return harness.gameplay.enterWorld({ ...record, location: { levelId: 'tower', position: { x: 4, y: 10 } } }, new RecordingSink());
    });
    const crowdedOut = crowd.at(-1);
    assert.ok(crowdedOut);
    assert.equal(world.levelOf(crowdedOut).layer, 2);
    harness.gameplay.teleport(crowdedOut, FOOT_OF_STAIRS);
    harness.gameplay.handle(crowdedOut, { type: 'world.interact', targetKind: 'object', instanceId: 'tower-street-stairs', interactionIndex: 0 });
    harness.ticksUntil(() => crowdedOut.levelId === 'tower-2');
    assert.equal(world.levelOf(crowdedOut).layer, 2);
    climb(harness, 'tower-street-stairs');
    assert.equal(world.levelOf(harness.player).layer, 1);
  });

  test('a player saved upstairs returns upstairs', () => {
    const upstairs: WorldLocation = { levelId: 'tower-3', position: { x: 9, y: 8 } };
    const stored = storeLocation(upstairs, CONTENT);
    assert.deepEqual(stored, { districtId: 'tower-roof', position: { x: 5, y: 5 } });
    assert.deepEqual(restoreLocation(stored, CONTENT), upstairs);
  });
});
