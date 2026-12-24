import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, experienceForLevel, findPath, FLOODLINE_X, frontTileOf, GAME_CONTENT as content, innermostArea, rectContains, samePoint, walkableTilesNear, type EquipmentState, type TilePoint, type TileRect } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const BLOCK: TileRect = { x: FLOODLINE_X + 14, y: 25, width: 14, height: 17 };
const BEHIND_THE_STAIRS: TilePoint = { x: FLOODLINE_X + 16, y: 28 };

const inBlock = <T extends { readonly position: TilePoint }>(placed: readonly T[]): T[] => placed.filter(({ position }) => rectContains(BLOCK, position));

const UNIT_THIRTEEN = content.newCharacter.startingQuestId!;

interface Visitor {
  readonly level?: number;
  readonly equipment?: EquipmentState;
  readonly finished?: readonly string[];
}

function visitor({ level = 1, equipment = {}, finished }: Visitor = {}) {
  const h = createHarness({ content, prepare: () => {
    const record = createCharacterRecord({ ...createDefaultDraft(), name: 'Block Visitor' }, { id: 'visitor', accountId: 'visitor' }, content);
    const trained = experienceForLevel(level);
    return {
      ...record,
      equipment,
      skills: { ...record.skills, closeQuarters: trained, fortitude: trained },
      ...(finished ? { quests: Object.fromEntries(finished.map((questId) => [questId, { questId, status: 'completed' as const, stepIndex: 0, objectiveProgress: [] }])) } : {}),
    };
  } });
  const { player, gameplay } = h;
  const walk = (point: TilePoint): void => {
    const { grid } = gameplay.world.levelOf(player);
    const to = walkableTilesNear(grid, point, player.position)[0]!;
    const path = findPath(grid, { from: player.position, to, maxSearchNodes: 20000 });
    assert.ok(path, `there is no way to ${point.x},${point.y} on ${player.levelId}`);
    for (let at = 0; at < path.length; at += 10) {
      const target = path[Math.min(at + 9, path.length - 1)]!;
      h.send({ type: 'world.walk', target });
      h.ticksUntil(() => samePoint(player.position, target));
    }
  };
  const use = (objectId: string, interaction = 0): string => {
    const object = content.levels.get(player.levelId)!.objects.find((placed) => placed.objectId === objectId);
    assert.ok(object, `${objectId} is not on ${player.levelId}`);
    walk(frontTileOf(content.worldObjects.get(objectId), object));
    h.interactWithObject(object.instanceId, interaction);
    return h.sink.last('notice')?.text ?? '';
  };
  const climb = (objectId: string, interaction: number, to: string): void => {
    use(objectId, interaction);
    h.ticksUntil(() => player.levelId === to);
  };
  const talk = (npcId: string, choice?: string): string => {
    const person = content.levels.get(player.levelId)!.npcs.find((placed) => placed.npcId === npcId);
    assert.ok(person, `${npcId} is not on ${player.levelId}`);
    walk(person.position);
    h.talkTo(person.instanceId);
    const { text } = h.sink.last('dialogue.opened')!.view;
    finishDialogue(h, (option) => choice !== undefined && option.includes(choice));
    return text;
  };
  const fight = (creatureId: string): void => {
    const target = inBlock([...gameplay.world.levelOf(player).creatures.values()]).find((creature) => creature.definition.id === creatureId && creature.isAlive);
    assert.ok(target, `no ${creatureId} is left on ${player.levelId}`);
    walk(target.position);
    h.send({ type: 'world.interact', targetKind: 'creature', instanceId: target.placement.instanceId, interactionIndex: 0 });
    h.fightUntil(() => !target.isAlive, 900);
  };
  const quest = (questId: string): string | undefined => {
    const progress = player.record.quests[questId];
    return progress?.status === 'completed' ? 'completed' : progress?.stepId;
  };
  const area = (): string | undefined => innermostArea(content.levels.get(player.levelId)!.areas, player.position)?.name;
  return { h, player, walk, climb, use, talk, fight, quest, area };
}

test('a new arrival can walk into Block 12 and climb every floor to the roof by the stairs', () => {
  const { player, climb, use, talk, area } = visitor();
  assert.match(talk('keeper-odile'), /stairs don’t stop/);
  assert.equal(area(), 'Block 12');
  climb('stairs-up', 0, 'floodline-2');
  assert.equal(area(), 'Block 12 · Level 2');
  assert.match(talk('grower-tam'), /roof/);
  climb('stairs', 0, 'floodline-3');
  assert.match(talk('cook-ren'), /thirteen/);
  climb('stairs', 0, 'floodline-4');
  assert.equal(area(), 'Block 12 · Level 4');
  climb('stairs', 0, 'floodline-5');
  assert.equal(area(), 'Block 12 · Roof');
  assert.match(use('b12-weld'), /presses the button/);
  assert.match(use('b12-lease'), /Thirteen leases/);
  assert.equal(area(), 'Unit 13');
  climb('stairs-down', 0, 'floodline-4');
  assert.equal(player.levelId, 'floodline-4');
});

test('stairs clicked from the flat behind them are walked round to, not refused', () => {
  const { h, player, walk, climb } = visitor();
  climb('stairs-up', 0, 'floodline-2');
  walk(BEHIND_THE_STAIRS);
  assert.deepEqual(player.position, BEHIND_THE_STAIRS);
  const stairs = content.levels.get('floodline-2')!.objects.find(({ objectId }) => objectId === 'stairs')!;
  h.interactWithObject(stairs.instanceId, 1);
  h.ticksUntil(() => player.levelId === 'floodline');
  assert.equal(player.levelId, 'floodline');
});

test('the lift runs between the lobby and Level 4, and the weld keeps it from the roof', () => {
  const { player, climb } = visitor();
  const rides = (stop: number) => content.worldObjects.get(`lift-${stop}-of-4`)!.interactions.map(({ verb }) => verb);
  assert.deepEqual(rides(4), ['Go down', 'Ride to level 1', 'Ride to level 2']);
  climb('lift-1-of-4', rides(1).indexOf('Ride to level 4'), 'floodline-4');
  climb('lift-4-of-4', rides(4).indexOf('Ride to level 1'), 'floodline');
  assert.equal(player.levelId, 'floodline');
  assert.equal(inBlock(content.levels.get('floodline-5')!.objects).some(({ objectId }) => objectId.startsWith('lift-')), false);
});

test('the lived-in floors of Block 12 are safe, and what has moved in keeps to Level 4 and the roof outside Unit 13', () => {
  for (const [floor, safe] of [[2, true], [3, true], [4, false], [5, false]] as const) {
    const level = content.levels.get(`floodline-${floor}`)!;
    const [home, others] = [level.areas.find(({ id }) => id === 'b12-unit-13'), level.areas.filter(({ id }) => id.startsWith('b12-') && id !== 'b12-unit-13')];
    assert.ok(others.length > 0 && others.every((each) => each.safe === safe), `Level ${floor}`);
    assert.equal(home?.safe, floor === 5 ? true : undefined, `Level ${floor}`);
    assert.equal(inBlock(level.creatures).length > 0, !safe, `Level ${floor}`);
    assert.ok(!home || inBlock(level.creatures).every(({ position }) => !rectContains(home.rect, position)));
    assert.equal(inBlock(level.npcs).length > 0, safe, `Level ${floor}`);
  }
});

test('a recruit follows the thirteenth lease from the rats on Level 4 to the rent ledger, past a lift that never notices', () => {
  const { h, player, walk, climb, use, talk, fight, quest, area } = visitor({ level: 4, equipment: { primary: 'scrap-shock-baton', torso: 'scrap-carapace' }, finished: [UNIT_THIRTEEN] });
  assert.match(talk('dr-nia', 'I’ll go up'), /washes their hands/);
  assert.equal(quest('above-the-weld'), 'climb');
  climb('stairs-up', 0, 'floodline-2');
  climb('stairs', 0, 'floodline-3');
  climb('stairs', 0, 'floodline-4');
  h.ticksUntil(() => quest('above-the-weld') === 'ducts');
  for (let rat = 0; rat < 4; rat++) fight('duct-rat');
  assert.equal(quest('above-the-weld'), 'hook');
  climb('lift-4-of-4', 1, 'floodline');
  assert.match(talk('keeper-odile'), /one empty hook/);
  climb('stairs-up', 0, 'floodline-2');
  climb('stairs', 0, 'floodline-3');
  climb('stairs', 0, 'floodline-4');
  player.setIntegrity(player.maxIntegrity);
  climb('stairs', 0, 'floodline-5');
  const knocker = [...h.gameplay.world.levelOf(player).creatures.values()].find((creature) => creature.definition.id === 'lift-knocker')!;
  for (const x of [20, 23]) walk({ x: FLOODLINE_X + x, y: 29 });
  use('b12-lease');
  assert.equal(area(), 'Unit 13');
  assert.equal(knocker.targetId, null);
  assert.equal(player.integrity, player.maxIntegrity);
  assert.equal(quest('above-the-weld'), 'ledger');
  climb('stairs-down', 0, 'floodline-4');
  climb('lift-4-of-4', 1, 'floodline');
  climb('lift-1-of-6', 0, 'floodline-2');
  assert.match(use('relay-ledger'), /Twelve payments/);
  assert.equal(quest('above-the-weld'), 'report');
  climb('lift-2-of-6', content.worldObjects.get('lift-2-of-6')!.interactions.findIndex(({ verb }) => verb === 'Go down'), 'floodline');
  assert.match(talk('dr-nia'), /signature/);
  assert.equal(quest('above-the-weld'), 'completed');
  assert.match(talk('dr-nia'), /two this morning/);
});

test('Odile has a tenant reach combat level 12 before the Knocker, and its defeat gives Unit 13 its bed and its lift', () => {
  const early = visitor({ level: 6, finished: [UNIT_THIRTEEN, 'above-the-weld'] });
  assert.match(early.talk('keeper-odile', 'I’ll put it back'), /before it learns the stairs/);
  assert.equal(early.quest('going-down'), 'ready');
  assert.match(early.talk('keeper-odile'), /Toughen up/);
  early.talk('keeper-odile', 'Send me up');
  early.h.ticksUntil(() => early.player.levelId === 'floodline-5');
  assert.equal(early.area(), 'Unit 13');
  assert.match(early.use('b12-bed'), /knocks on the wall/);
  assert.match(early.use('b12-weld', 1), /no car behind them/);

  const { player, climb, use, talk, fight, quest, area } = visitor({ level: 20, equipment: { primary: 'plasteel-monoblade', torso: 'plasteel-carapace' }, finished: [UNIT_THIRTEEN, 'above-the-weld'] });
  assert.match(talk('keeper-odile', 'I’ll put it back'), /before it learns the stairs/);
  assert.equal(quest('going-down'), 'knocker');
  climb('lift-1-of-4', content.worldObjects.get('lift-1-of-4')!.interactions.findIndex(({ verb }) => verb === 'Ride to level 4'), 'floodline-4');
  climb('stairs', 0, 'floodline-5');
  fight('lift-knocker');
  assert.equal(quest('going-down'), 'shaft');
  assert.match(use('b12-weld'), /holds the doors/);
  climb('stairs-down', 0, 'floodline-4');
  climb('lift-4-of-4', 1, 'floodline');
  assert.match(talk('keeper-odile'), /already there/);
  assert.equal(quest('going-down'), 'completed');
  talk('keeper-odile', 'Send me up');
  player.setIntegrity(5);
  assert.match(use('b12-bed'), /eleven minutes/);
  assert.equal(player.integrity, player.maxIntegrity);
  climb('b12-weld', 1, 'floodline');
  assert.equal(area(), 'Block 12');
});
