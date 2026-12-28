import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countItem, createDefaultDraft, GAME_CONTENT as content, innermostArea, RECEPTION, type CharacterRecord, type QuestLog } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { CharacterRepository } from '../src/characters/characterRepository.ts';
import { openDatabase } from '../src/persistence/database.ts';

const tutorial = content.quests.get(content.newCharacter.startingQuestId!)!;
const FORMER_OPENING = 'the-thirteenth-stroke';
const CITY = { levelId: 'floodline', position: { x: 160, y: 52 } };

function saveAndLoad(change: (record: CharacterRecord) => CharacterRecord): CharacterRecord {
  const db = openDatabase(':memory:');
  try {
    db.exec("INSERT INTO accounts VALUES ('keeper','keeper','x',0)");
    const roster = new CharacterRepository(db, content);
    roster.insert(change(createCharacterRecord({ ...createDefaultDraft(), name: 'Late Return' }, { id: 'late', accountId: 'keeper' }, content)));
    return roster.findOwned('keeper', 'late')!;
  } finally {
    db.close();
  }
}

const former = (questId: string, status: 'active' | 'completed', stepId = 'landing'): QuestLog => ({ [questId]: { questId, status, stepIndex: 5, stepId, objectiveProgress: status === 'active' ? [0] : [] } });

test('somebody who finished the old opening stays where they were, and is not sent to Reception or paid for it', () => {
  const saved = saveAndLoad((record) => ({ ...record, location: CITY, quests: former(FORMER_OPENING, 'completed') }));
  assert.deepEqual(saved.location, CITY);
  assert.equal(saved.quests[tutorial.id]?.status, 'completed');
  assert.equal(saved.quests[FORMER_OPENING]?.status, 'completed');
  assert.equal(countItem(saved.inventory, 'meridian-scrip'), 0);
});

test('somebody who never finished anything starts again in Reception and keeps what they had', () => {
  const saved = saveAndLoad((record) => ({ ...record, location: CITY, quests: former(FORMER_OPENING, 'active'), equipment: { primary: 'scrap-shock-baton' } }));
  assert.deepEqual(saved.location, content.newCharacter.startingLocation);
  assert.equal(saved.quests[tutorial.id]?.stepId, tutorial.steps[0]!.id);
  assert.equal(saved.equipment.primary, 'scrap-shock-baton');
});

test('a veteran saved somewhere that is gone comes ashore at Riverside, not in a room with a locked door', () => {
  const saved = saveAndLoad((record) => ({ ...record, location: { levelId: 'alderwick', position: { x: 4, y: 4 } }, quests: former('commons-rounds', 'completed') }));
  assert.deepEqual(saved.location, content.newCharacter.releaseLocation);
  assert.equal(innermostArea(content.levels.get('floodline')!.areas, saved.location.position)?.id, 'riverside');
});

test('a recruit who logs out half way round Reception comes back to the same room and the same step', () => {
  const stepIndex = tutorial.steps.findIndex(({ id }) => id === 'refine');
  const workshop = content.levels.get(RECEPTION)!.npcs.find(({ npcId }) => npcId === 'reception-bex')!.position;
  const location = { levelId: RECEPTION, position: { x: workshop.x, y: workshop.y + 1 } };
  const progress = { questId: tutorial.id, status: 'active' as const, stepId: 'refine', stepIndex, objectiveProgress: [1] };
  const saved = saveAndLoad((record) => ({ ...record, location, quests: { [tutorial.id]: progress } }));
  assert.deepEqual(saved.location, location);
  assert.deepEqual(saved.quests[tutorial.id], progress);
});
