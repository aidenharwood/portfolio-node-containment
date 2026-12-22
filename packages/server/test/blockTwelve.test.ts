import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, findPath, frontTileOf, GAME_CONTENT as content, innermostArea, rectContains, samePoint, walkableTilesNear, type TilePoint, type TileRect } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const BLOCK: TileRect = { x: 78, y: 25, width: 14, height: 17 };

const inBlock = <T extends { readonly position: TilePoint }>(placed: readonly T[]): T[] => placed.filter(({ position }) => rectContains(BLOCK, position));

function visitor() {
  const h = createHarness({ content, prepare: () => createCharacterRecord({ ...createDefaultDraft(), name: 'Block Visitor' }, { id: 'visitor', accountId: 'visitor' }, content) });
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
  const talk = (npcId: string): string => {
    const person = content.levels.get(player.levelId)!.npcs.find((placed) => placed.npcId === npcId);
    assert.ok(person, `${npcId} is not on ${player.levelId}`);
    walk(person.position);
    h.talkTo(person.instanceId);
    const { text } = h.sink.last('dialogue.opened')!.view;
    finishDialogue(h, () => false);
    return text;
  };
  const area = (): string | undefined => innermostArea(content.levels.get(player.levelId)!.areas, player.position)?.name;
  return { h, player, walk, climb, use, talk, area };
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
  walk({ x: 80, y: 28 });
  assert.deepEqual(player.position, { x: 80, y: 28 });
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

test('the lived-in floors of Block 12 are safe, and what has moved in keeps to Level 4 and the roof', () => {
  for (const [floor, safe] of [[2, true], [3, true], [4, false], [5, false]] as const) {
    const level = content.levels.get(`floodline-${floor}`)!;
    assert.ok(level.areas.filter(({ id }) => id.startsWith('b12-')).every((each) => each.safe === safe), `Level ${floor}`);
    assert.equal(inBlock(level.creatures).length > 0, !safe, `Level ${floor}`);
    assert.equal(inBlock(level.npcs).length > 0, safe, `Level ${floor}`);
  }
});
