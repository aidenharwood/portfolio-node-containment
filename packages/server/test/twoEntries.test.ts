import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CENTRAL_X, CONTAIN_INTERACTION, countItem, createDefaultDraft, experienceForLevel, findPath, FLOODLINE_X, frontTileOf, GAME_CONTENT as content,
  manhattanDistance, samePoint, storyLead, walkableTilesNear, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const QUEST = 'two-entries';
const FINISHED = ['the-thirteenth-stroke', 'above-the-weld'];
const REGISTRY: TilePoint = { x: CENTRAL_X + 11, y: 14 };
const CUSTOMS: TilePoint = { x: FLOODLINE_X + 58, y: 13 };

function tenant() {
  const h = createHarness({ content, prepare: () => {
    const record = createCharacterRecord({ ...createDefaultDraft(), name: 'Both Tenants' }, { id: 'both', accountId: 'both' }, content);
    const trained = experienceForLevel(20);
    return {
      ...record,
      equipment: { primary: 'plasteel-monoblade', torso: 'plasteel-carapace' },
      skills: { ...record.skills, closeQuarters: trained, fortitude: trained, containment: trained },
      quests: Object.fromEntries(FINISHED.map((questId) => [questId, { questId, status: 'completed' as const, stepIndex: 0, objectiveProgress: [] }])),
    };
  } });
  const { player, gameplay } = h;
  const walk = (point: TilePoint): void => {
    const { grid } = gameplay.world.levelOf(player);
    const to = walkableTilesNear(grid, point, player.position)[0]!;
    const path = findPath(grid, { from: player.position, to, maxSearchNodes: 40000 });
    assert.ok(path, `there is no way to ${point.x},${point.y} on ${player.levelId}`);
    for (let at = 0; at < path.length; at += 10) {
      const target = path[Math.min(at + 9, path.length - 1)]!;
      h.send({ type: 'world.walk', target });
      h.ticksUntil(() => samePoint(player.position, target));
    }
  };
  const use = (objectId: string, near: TilePoint = player.position, interaction = 0): string => {
    const [object] = content.levels.get(player.levelId)!.objects.filter((placed) => placed.objectId === objectId).sort((a, b) => manhattanDistance(a.position, near) - manhattanDistance(b.position, near));
    assert.ok(object, `${objectId} is not on ${player.levelId}`);
    walk(frontTileOf(content.worldObjects.get(objectId), object));
    const heard = h.sink.messages.length;
    h.interactWithObject(object.instanceId, interaction);
    return h.sink.messages.slice(heard).flatMap((message) => (message.type === 'notice' ? [message.text] : [])).join(' | ');
  };
  const climb = (objectId: string, near: TilePoint, to: string, interaction = 0): void => {
    use(objectId, near, interaction);
    h.ticksUntil(() => player.levelId === to);
  };
  const talk = (npcId: string, choice?: string): string => {
    const person = [...gameplay.world.levelOf(player).npcs.values()].find(({ definition }) => definition.id === npcId);
    assert.ok(person, `${npcId} is not on ${player.levelId}`);
    walk(person.position);
    h.talkTo(person.placement.instanceId);
    const { text } = h.sink.last('dialogue.opened')!.view;
    finishDialogue(h, (option) => choice !== undefined && option.includes(choice));
    return text;
  };
  const openParcel = (alive: boolean): void => {
    const target = [...gameplay.world.levelOf(player).creatures.values()].find(({ definition }) => definition.id === 'parcel-wisp')!;
    walk(target.position);
    const act = (interactionIndex: number) => h.send({ type: 'world.interact', targetKind: 'creature', instanceId: target.placement.instanceId, interactionIndex });
    act(0);
    if (alive) {
      h.fightUntil(() => player.heldFireOn === target.entityId, 900);
      act(CONTAIN_INTERACTION);
    }
    h.fightUntil(() => {
      if (!alive && player.heldFireOn === target.entityId) act(0);
      return !target.isAlive;
    }, 900);
  };
  const step = (): string | undefined => {
    const progress = player.record.quests[QUEST];
    return progress?.status === 'completed' ? 'completed' : progress?.stepId;
  };
  return { h, player, walk, use, climb, talk, openParcel, step };
}

const ENDINGS = [
  { strike: 'Strike out HOME', alive: true, struck: /buy a glass of water/, noll: /Only the H/, fenn: /under the board at two/, ren: /Still thirteen bowls/, ivo: /back on the shelf/ },
  { strike: 'Strike out ARRIVED', alive: false, struck: /Nobody came ashore/, noll: /tell them they never arrived/, fenn: /always twelve/, ren: /first time in a month/, ivo: /One coat, delivered/ },
] as const;

for (const ending of ENDINGS) {
  test(`${ending.strike}: the Registry keeps one of you, and the city goes along with it`, () => {
    const { h, player, use, climb, talk, openParcel, step } = tenant();
    const upToTheCount = () => {
      climb('stairs-up', REGISTRY, 'floodline-2');
      climb('stairs', REGISTRY, 'floodline-3');
    };
    const downToTheStreet = (from: TilePoint) => {
      if (player.levelId === 'floodline-3') climb('stairs-down', from, 'floodline-2');
      climb('stairs', from, 'floodline', 1);
    };
    assert.equal(storyLead(player.record.quests, content.quests, content.npcs)?.quest.id, QUEST);
    upToTheCount();
    assert.match(talk('archivist-noll', 'I’ll find out'), /strikes out both/);
    assert.equal(step(), 'register');
    assert.match(use('registry-ledger'), /marked HOME.*reporting yourself/);
    assert.equal(step(), 'post');
    downToTheStreet(REGISTRY);
    assert.match(talk('dispatch-ivo'), /two in the morning/);
    assert.equal(step(), 'parcel');
    climb('stairs-up', CUSTOMS, 'floodline-2');
    openParcel(ending.alive);
    assert.equal(step(), 'witnesses');
    assert.ok(h.sink.messages.some((message) => message.type === 'notice' && message.text.includes('Mina’s stitching')));
    downToTheStreet(CUSTOMS);
    assert.match(talk('gate-vale'), /soaked through/);
    assert.equal(step(), 'witnesses');
    assert.match(talk('dispatch-ivo'), ending.ivo);
    assert.match(talk('sweeper-jo'), /Two sets, same boots/);
    assert.equal(step(), 'verdict');
    upToTheCount();
    const scrip = countItem(player.record.inventory, 'meridian-scrip');
    assert.match(talk('archivist-noll', ending.strike), /Which line goes/);
    assert.ok(h.sink.messages.some((message) => message.type === 'dialogue.opened' && ending.struck.test(message.view.text)));
    assert.equal(step(), 'completed');
    assert.equal(countItem(player.record.inventory, 'meridian-scrip') - scrip, 77);
    assert.match(talk('archivist-noll'), ending.noll);
    assert.match(use('registry-ledger'), /One entry/);
    downToTheStreet(REGISTRY);
    assert.match(talk('counter-fenn'), ending.fenn);
    assert.equal(storyLead(player.record.quests, content.quests, content.npcs)?.quest.id, 'going-down');
    climb('stairs-up', { x: FLOODLINE_X + 15, y: 31 }, 'floodline-2');
    climb('stairs', { x: FLOODLINE_X + 15, y: 31 }, 'floodline-3');
    assert.match(talk('cook-ren'), ending.ren);
  });
}
