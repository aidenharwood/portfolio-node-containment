import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGameContent, createDefaultDraft, GAME_CONTENT } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { restoreLocation } from '../src/characters/storedLocation.ts';
import { CharacterRepository } from '../src/characters/characterRepository.ts';
import { openDatabase } from '../src/persistence/database.ts';
import { MarketRepository } from '../src/persistence/marketRepository.ts';

test('original Span saves stay in the original roster and Breakwater has a separate market and spawn', () => {
  const db = openDatabase(':memory:');
  try {
    const original = buildGameContent('span');
    assert.equal(original.levels.has('site-09'), false);
    assert.equal(GAME_CONTENT.levels.has('site-09'), true);
    for (const id of ['scrap-shock-baton','scrap-coil-pistol','scrap-psi-focus','scrap-carapace','scrap-gauntlets']) {
      const spanKit = original.items.get(id)?.equipment;
      const siteKit = GAME_CONTENT.items.get(id)?.equipment;
      assert.ok(siteKit?.visual.siteIssue, id);
      assert.ok(!spanKit?.visual.siteIssue, id);
      assert.deepEqual(siteKit.stats, spanKit?.stats);
    }
    const accountId = 'account-1';
    db.exec("INSERT INTO accounts VALUES ('account-1','one','x',0)");
    const draft = { ...createDefaultDraft(), name: 'River Tarn' };
    const span = new CharacterRepository(db, original);
    const fresh = new CharacterRepository(db, GAME_CONTENT, 'breakwater');
    const first = createCharacterRecord(draft, { id: 'first', accountId }, original);
    const second = createCharacterRecord(draft, { id: 'second', accountId }, GAME_CONTENT);
    span.insert(first);
    assert.equal(fresh.countForAccount(accountId), 0);
    assert.equal(fresh.isNameTaken(draft.name), false);
    assert.equal(fresh.findOwned(accountId, first.id), null);
    assert.equal(fresh.delete(accountId, first.id), false);
    fresh.insert(second);
    assert.deepEqual(span.listForAccount(accountId).map(record => record.location.position), [{ x: 336, y: 666 }]);
    assert.deepEqual(fresh.listForAccount(accountId).map(record => record.location), [{ levelId: 'site-09', position: { x: 32, y: 24 } }]);
    assert.equal(span.findEntryByName(draft.name)?.characterId, first.id);
    assert.equal(fresh.findEntryByName(draft.name)?.characterId, second.id);
    const market = new MarketRepository(db, 'breakwater');
    market.save({ id: 'offer', ownerId: second.id, side: 'sell', itemId: 'scrap-metal', price: 1, quantity: 1,
      filled: 0, open: true, sequence: 1, uncollectedItems: 0, uncollectedScrip: 0 });
    assert.equal(new MarketRepository(db).load().length, 0);
    assert.equal(market.load().length, 1);
    assert.ok(fresh.delete(accountId, second.id));
    assert.equal(market.load().length, 0);
    assert.equal(span.countForAccount(accountId), 1);
  } finally {
    db.close();
  }
});

test('both saved position formats on the retired island resume at the Site 09 checkpoint', () => {
  const position = { x: 41, y: 51 };
  for (const saved of [{ districtId: 'ember-shoal', position }, { levelId: 'ember-shoal', position }]) {
    assert.deepEqual(restoreLocation(saved, GAME_CONTENT), GAME_CONTENT.newCharacter.startingLocation);
  }
});
