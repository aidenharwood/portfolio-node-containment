import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, GAME_CONTENT } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { returnUnfinishedTrainee } from '../src/characters/traineePlacement.ts';
import { restoreLocation } from '../src/characters/storedLocation.ts';
import { CharacterRepository } from '../src/characters/characterRepository.ts';
import { openDatabase } from '../src/persistence/database.ts';
import { MarketRepository } from '../src/persistence/marketRepository.ts';

test('operatives and orders saved by the retired Span world stay in the database and out of the roster', () => {
  const db = openDatabase(':memory:');
  try {
    const accountId = 'account-1';
    db.exec("INSERT INTO accounts VALUES ('account-1','one','x',0)");
    db.exec("INSERT INTO characters VALUES ('first','account-1','River Tarn','{}',0,0); INSERT INTO market_orders VALUES ('old-offer','first','{}')");
    const roster = new CharacterRepository(db, GAME_CONTENT);
    const market = new MarketRepository(db);
    assert.equal(roster.countForAccount(accountId), 0);
    assert.equal(roster.isNameTaken('River Tarn'), false);
    assert.equal(roster.delete(accountId, 'first'), false);
    assert.equal(market.load().length, 0);

    const operative = createCharacterRecord({ ...createDefaultDraft(), name: 'River Tarn' }, { id: 'second', accountId }, GAME_CONTENT);
    roster.insert(operative);
    assert.deepEqual(roster.listForAccount(accountId).map((record) => record.location), [GAME_CONTENT.newCharacter.startingLocation]);
    market.save({ id: 'offer', ownerId: operative.id, side: 'sell', itemId: 'scrap-metal', price: 1, quantity: 1,
      filled: 0, open: true, sequence: 1, uncollectedItems: 0, uncollectedScrip: 0 });
    assert.equal(market.load().length, 1);
    assert.ok(roster.delete(accountId, operative.id));
    assert.equal(market.load().length, 0);
    assert.equal((db.prepare('SELECT COUNT(*) AS total FROM characters').get() as { total: number }).total, 1);
    assert.equal((db.prepare('SELECT COUNT(*) AS total FROM market_orders').get() as { total: number }).total, 1);
  } finally {
    db.close();
  }
});

test('the retired city areas are gone from the world', () => {
  for (const id of ['alderwick', 'site-09', 'calder', 'vault-16', 'ward-07', 'kiln-42']) assert.ok(!GAME_CONTENT.levels.has(id), id);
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
    const roster = new CharacterRepository(db, GAME_CONTENT);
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
