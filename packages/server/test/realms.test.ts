import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGameContent, createDefaultDraft, GAME_CONTENT } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { returnUnfinishedTrainee } from '../src/characters/traineePlacement.ts';
import { restoreLocation } from '../src/characters/storedLocation.ts';
import { CharacterRepository } from '../src/characters/characterRepository.ts';
import { openDatabase } from '../src/persistence/database.ts';
import { MarketRepository } from '../src/persistence/marketRepository.ts';

test('original Span saves stay in the original roster and New Meridian has a separate market and spawn', () => {
  const db = openDatabase(':memory:');
  try {
    const original = buildGameContent('span');
    assert.equal(original.levels.has('floodline'), false);
    assert.equal(GAME_CONTENT.levels.has('floodline'), true);
    for (const id of ['alderwick','site-09','calder','vault-16','ward-07','kiln-42']) assert.ok(!GAME_CONTENT.levels.has(id));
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
    assert.deepEqual(fresh.listForAccount(accountId).map(record => record.location), [{ levelId: 'floodline', position: { x: 26, y: 44 } }]);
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

test('both saved position formats in retired areas resume in Floodline', () => {
  const position = { x: 41, y: 51 };
  for (const id of ['alderwick','site-09','ember-shoal','calder','glass-mile','kiln-belt','low-rows','calder-central','ward-07','kiln-42','vault-16']) {
    for (const saved of [{ districtId:id, position }, { levelId:id, position }]) {
      assert.deepEqual(restoreLocation(saved, GAME_CONTENT), GAME_CONTENT.newCharacter.startingLocation);
    }
  }
});

test('a returning operative keeps gear and coast progress, starts W1 once and can reconnect below', () => {
  const db = openDatabase(':memory:');
  try {
    db.exec("INSERT INTO accounts VALUES ('old','returning','x',0)");
    const roster = new CharacterRepository(db, GAME_CONTENT, 'breakwater');
    const record = createCharacterRecord({...createDefaultDraft(),name:'Old Bell'}, {id:'bell',accountId:'old'}, GAME_CONTENT);
    const progress = (questId:string) => ({ questId, status:'completed' as const, stepIndex:3, objectiveProgress:[] });
    roster.insert({...record, location:{levelId:'site-09',position:{x:32,y:24}},
      equipment:{primary:'scrap-shock-baton'}, storage:[{itemId:'meridian-scrip',quantity:150}],
      quests:{'report-for-intake':progress('report-for-intake'),'commons-rounds':progress('commons-rounds'),'s09-dead-air':progress('s09-dead-air')}});
    const saved = roster.findOwned('old','bell')!;
    assert.deepEqual(saved.location,GAME_CONTENT.newCharacter.startingLocation);
    assert.equal(saved.equipment.primary,'scrap-shock-baton');
    assert.equal(saved.storage[0]?.quantity,150);
    assert.equal(saved.quests['commons-rounds']?.status,'completed');
    assert.ok(!saved.quests['s09-dead-air']);
    const id = GAME_CONTENT.newCharacter.startingQuestId!;
    assert.equal(saved.quests[id]?.stepId,'landing');
    const location = {levelId:'stillwater',position:GAME_CONTENT.levels.get('stillwater')!.spawn};
    const steps = GAME_CONTENT.quests.get(id)!.steps;
    const partway = {...saved.quests[id]!, stepId:'isolate',stepIndex:steps.findIndex(step=>step.id==='isolate'),objectiveProgress:[1,0]};
    roster.save({...saved, location, quests:{...saved.quests,[id]:partway}});
    const next = returnUnfinishedTrainee(roster.findOwned('old','bell')!, GAME_CONTENT);
    assert.deepEqual(next.quests[id],partway);
    assert.deepEqual(next.location,location);

    // Old surface saves can already have cleared W1 and be on the way back.
    const originalId = 'the-thirteenth-stroke';
    const returning = {...partway, questId:originalId, stepId:'return', stepIndex:steps.findIndex(step=>step.id==='return'), objectiveProgress:[0]};
    roster.save({...saved, location:{levelId:'alderwick',position:{x:29,y:42}},
      quests:{...saved.quests,[originalId]:returning}});
    const migrated = roster.findOwned('old','bell')!;
    assert.deepEqual(migrated.location,GAME_CONTENT.newCharacter.startingLocation);
    assert.deepEqual(migrated.quests[id],returning);
    assert.equal(migrated.equipment.primary,'scrap-shock-baton');
  } finally {
    db.close();
  }
});
