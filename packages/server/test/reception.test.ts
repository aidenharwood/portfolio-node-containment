import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countItem, findPath, GAME_CONTENT as content, innermostArea, RECEPTION, type TilePoint } from '@containment/shared';
import { QuestRunner } from './support/questRunner.ts';

const tutorial = content.quests.get(content.newCharacter.startingQuestId!)!;
const site = content.levels.get(RECEPTION)!;
const boat = site.objects.find(({ objectId }) => objectId === 'reception-boat')!;
const DOORS = site.objects.filter(({ objectId }) => content.worldObjects.get(objectId)?.door);

const OPENED_BY: Readonly<Record<string, string>> = {
  'reception-door-yard': 'wake',
  'reception-door-workshop': 'supper',
  'reception-door-infirmary': 'wear',
  'reception-door-range': 'poultice',
  'reception-door-cashier': 'contain',
  'reception-door-records': 'spend',
  'reception-door-boat': 'records',
};

const canWalkTo = (runner: QuestRunner, to: TilePoint): boolean => {
  const grid = runner.h.gameplay.world.levelOf(runner.player).gridWithDoors(new Set(runner.doorsOpen()));
  return findPath(grid, { from: runner.player.position, to, arriveAdjacent: true, maxSearchNodes: 20000 }) !== null;
};

test('a new operative starts in Reception with nothing, and every door is shut', () => {
  const runner = new QuestRunner();
  assert.equal(runner.player.levelId, RECEPTION);
  assert.equal(innermostArea(site.areas, runner.player.position)?.name, 'Drying Room');
  assert.ok(runner.player.record.inventory.every((stack) => stack === null));
  assert.equal(DOORS.length, Object.keys(OPENED_BY).length);
  assert.deepEqual(DOORS.filter(({ objectId }) => runner.isDoorOpen(objectId)), []);
  assert.equal(canWalkTo(runner, boat.position), false);
});

test('each lesson opens the next door and no other, and the boat can only be reached after the last', () => {
  const runner = new QuestRunner();
  const opened: Record<string, string> = {};
  for (const { id } of tutorial.steps.slice(0, -1)) {
    assert.equal(canWalkTo(runner, boat.position), false, `the boat can be reached during ${id}`);
    assert.equal(runner.progressOf(tutorial.id)?.stepId, id);
    runner.playStep(tutorial);
    for (const { objectId } of DOORS) if (!opened[objectId] && runner.isDoorOpen(objectId)) opened[objectId] = id;
  }
  assert.deepEqual(opened, OPENED_BY);
  assert.ok(canWalkTo(runner, boat.position));
});

test('Reception sends people out by the river with kit, food and money, and never lets them back in', () => {
  const runner = new QuestRunner();
  runner.finish(tutorial);
  const { player } = runner;
  assert.equal(player.levelId, 'floodline');
  assert.equal(innermostArea(content.levels.get('floodline')!.areas, player.position)?.name, 'Riverside');
  for (const itemId of ['scrap-coil-pistol', 'greens-poultice', 'day-old-loaf']) assert.equal(countItem(player.record.inventory, itemId), 1, itemId);
  assert.equal(countItem(player.record.inventory, 'smoked-eel'), 2);
  assert.ok(countItem(player.record.inventory, 'meridian-scrip') >= 50);
  const waysBack = [...content.levels.values()].filter(({ id }) => id !== RECEPTION).flatMap(({ objects }) => objects).flatMap(({ objectId }) => content.worldObjects.get(objectId)?.interactions ?? []).flatMap(({ effects }) => effects);
  assert.ok(waysBack.every((effect) => effect.type !== 'teleport' || effect.districtId !== RECEPTION));
  const free = [...content.quests.values()].filter((quest) => runner.canStart(quest));
  assert.equal(free.length, [...content.quests.values()].filter(({ tier }) => tier === 'novice').length, 'every novice quest is open straight away');
  assert.ok(free.every(({ tier }) => tier === 'novice'));
});

test('somebody who spends all their money in Reception is given the loaf they need to leave', () => {
  const runner = new QuestRunner();
  while (runner.progressOf(tutorial.id)?.stepId !== 'spend') runner.playStep(tutorial);
  runner.player.update({ inventory: runner.player.record.inventory.map((stack) => (stack?.itemId === 'meridian-scrip' ? null : stack)) });
  runner.settle('reception-merrin', 'charity', (effect) => effect.type === 'giveItem' && effect.itemId === 'day-old-loaf');
  assert.equal(countItem(runner.player.record.inventory, 'day-old-loaf'), 1);
  runner.use('storage-locker');
  assert.equal(runner.progressOf(tutorial.id)?.stepId, 'records');
  assert.ok(!site.objects.some(({ objectId }) => objectId === 'vending-machine'));
});
