import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findContentIssues, GAME_CONTENT, itemSources } from '../src/index.ts';
import { findInteractionIssues } from '../src/content/interactionIntegrity.ts';
import { GEAR_MOTIFS } from '../src/gear/items.ts';
import { ladderArmourId, ladderWeaponId, MATERIAL_LADDER } from '../src/content/catalog/items.ts';

test('the shipped world passes every content check', () => {
  assert.deepEqual(findContentIssues(GAME_CONTENT), []);
});

test('new characters start in a district of the shipped world', () => {
  const start = GAME_CONTENT.newCharacter.startingLocation;
  assert.ok(GAME_CONTENT.levels.get(start.levelId)?.layout.districtAt(start.position));
});

test('every way down from the street leads to a site below it, and that site leads back up', () => {
  const waysOut = (levelId: string) =>
    (GAME_CONTENT.levels.get(levelId)?.objects ?? []).flatMap((placement) =>
      (GAME_CONTENT.worldObjects.get(placement.objectId)?.interactions ?? []).flatMap(({ effects }) =>
        effects.flatMap((effect) => (effect.type === 'teleport' ? [{ from: placement.objectId, to: GAME_CONTENT.levelOfDistrict.get(effect.districtId) ?? effect.districtId }] : [])),
      ),
    );
  const below = waysOut('floodline').filter(({ to }) => to !== 'floodline');
  assert.deepEqual(new Set(below.map(({ to }) => to)), new Set(['stillwater', 'c4-sleep']));
  for (const { from, to } of below) {
    assert.equal(GAME_CONTENT.levels.get(to)?.definition.depth, -1, from);
    assert.ok(waysOut(to).some((way) => way.to === 'floodline'), `${to} has a way back up`);
  }
});

test('every level belongs to New Meridian', () => {
  assert.deepEqual([...GAME_CONTENT.levels.values()].filter(({ definition }) => !definition.storey).map(({ id }) => id).sort(), ['c4-sleep', 'floodline', 'reception', 'stillwater']);
});

test('the opening quest never leaves Reception, and nothing outside Reception leads into it', () => {
  const opening = GAME_CONTENT.quests.get(GAME_CONTENT.newCharacter.startingQuestId ?? '');
  assert.ok(opening, 'new characters start on a quest');
  const reception = GAME_CONTENT.districts.get('reception')!;
  const creatures = new Set((reception.creatures ?? []).map(({ creatureId }) => creatureId));
  const people = new Set(reception.npcs.map(({ npcId }) => npcId));
  const objects = new Set(reception.objects.map(({ objectId }) => objectId));
  for (const { objectives } of opening.steps) {
    for (const objective of objectives) {
      if (objective.type === 'defeat' || objective.type === 'contain') assert.ok(creatures.has(objective.creatureId), objective.creatureId);
      if (objective.type === 'talkTo') assert.ok(people.has(objective.npcId), objective.npcId);
      if (objective.type === 'interactWith') assert.ok(objects.has(objective.objectId), objective.objectId);
    }
  }
  for (const [id, district] of GAME_CONTENT.districts) if (id !== 'reception') assert.ok(!district.npcs.some(({ npcId }) => people.has(npcId)), id);
});

test('every material in the ladder has a full set of weapons and armour', () => {
  for (const rung of MATERIAL_LADDER) {
    const weapons = (['baton', 'knife', 'blade', 'maul', 'polearm', 'cleaver', 'pistol', 'needler', 'carbine', 'rifle', 'scattergun', 'focus', 'resonator', 'antenna'] as const).map((kind) => ladderWeaponId(rung, kind));
    for (const id of weapons) assert.ok(GAME_CONTENT.items.get(id)?.equipment?.weapon, `${id} is a weapon`);
    // Implants can consume plating too. Check each armour slot and motif,
    // so a spare recipe cannot hide a missing piece of the ladder.
    const armour = new Set<string>();
    for (const motif of GEAR_MOTIFS) for (const slot of ['head','torso','hands','legs','feet','back'] as const) {
      const id = ladderArmourId(rung, motif, slot);
      armour.add(id);
      const item = GAME_CONTENT.items.get(id);
      assert.equal(item?.equipment?.slot, slot, id);
      assert.ok(!item?.unique && !item?.equipment?.weapon, id);
      const recipe = GAME_CONTENT.recipes.get(`fabricator:${id}`);
      assert.ok(recipe?.inputs.some(input => input.itemId === rung.plating || input.itemId === rung.fibre), id);
    }
    assert.equal(armour.size, 18, `${rung.name} has fifteen armour pieces and three back pieces`);
  }
});

test('every quest names people, creatures and objects that stand somewhere in the world', () => {
  const districts = [...GAME_CONTENT.districts.values()];
  const npcs = new Set(districts.flatMap((district) => district.npcs.map((npc) => npc.npcId)));
  const creatures = new Set(districts.flatMap((district) => (district.creatures ?? []).map((creature) => creature.creatureId)));
  const assembled = districts.flatMap((district) => (district.assemblies ?? []).flatMap((placement) => Object.values(GAME_CONTENT.assemblies.get(placement.assemblyId)?.pieces ?? {}).map((piece) => piece.objectId)));
  const objects = new Set([...districts.flatMap((district) => district.objects.map((object) => object.objectId)), ...assembled]);
  for (const quest of GAME_CONTENT.quests.values()) {
    if (quest.offeredBy) assert.ok(npcs.has(quest.offeredBy), `${quest.id} is offered by someone placed`);
    for (const step of quest.steps) {
      for (const objective of step.objectives) {
        const where = `${quest.id}/${step.id}`;
        if (objective.type === 'talkTo') assert.ok(npcs.has(objective.npcId), `${where}: ${objective.npcId}`);
        if (objective.type === 'signal' && objective.npcId) assert.ok(npcs.has(objective.npcId), `${where}: ${objective.npcId}`);
        if (objective.type === 'defeat' || objective.type === 'contain') assert.ok(creatures.has(objective.creatureId), `${where}: ${objective.creatureId}`);
        if (objective.type === 'interactWith') assert.ok(objects.has(objective.objectId), `${where}: ${objective.objectId}`);
      }
    }
  }
});

test('every renamed item points from a retired id to a live one', () => {
  for (const [from, to] of GAME_CONTENT.renamedItems ?? []) {
    assert.equal(GAME_CONTENT.items.has(from), false, `${from} is still live`);
    assert.equal(GAME_CONTENT.items.has(to), true, `${to} does not exist`);
  }
});

test('every person written for the city stands somewhere in it', () => {
  const placed = new Set([...GAME_CONTENT.districts.values()].flatMap(({ npcs }) => npcs.map(({ npcId }) => npcId)));
  assert.deepEqual([...GAME_CONTENT.npcs.keys()].filter((npcId) => !placed.has(npcId)), []);
});

test('an object that only shows a line of text cannot be clicked, unless a quest needs it', () => {
  const reading = { verb: 'Read', effects: [{ type: 'notify', text: 'A line of text.' }] } as const;
  const bench = GAME_CONTENT.worldObjects.get('street-bench')!;
  const issuesWith = (interactions: typeof bench.interactions) => findInteractionIssues({ ...GAME_CONTENT, worldObjects: new Map([[bench.id, { ...bench, interactions }]]) });
  assert.equal(issuesWith([reading]).length, 1);
  assert.equal(issuesWith([{ verb: 'Trade', effects: [{ type: 'openShop', shopId: 'eel-express' }] }, reading]).length, 1);
  assert.deepEqual(issuesWith([]), []);
  assert.deepEqual(issuesWith([{ ...reading, conditions: [{ type: 'questActive', questId: 'two-entries' }] }]), []);
  assert.deepEqual(findInteractionIssues({ ...GAME_CONTENT, worldObjects: new Map([['registry-ledger', { ...bench, id: 'registry-ledger', interactions: [reading] }]]) }), []);
});

test('nothing in the city refuses a player by naming a quest', () => {
  const titles = [...GAME_CONTENT.quests.values()].map(({ name }) => name);
  const refusals = [...GAME_CONTENT.worldObjects.values()].flatMap(({ id, interactions }) => interactions.map(({ failureText = '' }) => ({ id, failureText })));
  assert.deepEqual(refusals.filter(({ failureText }) => titles.some((title) => failureText.includes(title))), []);
});

test('every mastery mantle can be had from the outfitter', () => {
  const mantles = [...GAME_CONTENT.items.values()].filter(({ mastery }) => mastery);
  assert.ok(mantles.length > 0);
  for (const { id } of mantles) assert.ok(itemSources(GAME_CONTENT).get(id)?.some((source) => source.kind === 'npc' && source.npcId === 'outfitter-perl'), id);
});
