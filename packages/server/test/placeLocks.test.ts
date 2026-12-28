import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closedPlaceLocks, createDefaultDraft, frontTileOf, GAME_CONTENT as content, planTransit, levelRegions, locate, transitHops, type PlaceLock } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { conditionContextFor, openPassagesOf } from '../src/gameplay/playerContext.ts';
import { createHarness, type Harness } from './support/testHarness.ts';
import { released } from './support/released.ts';

const locks = content.placeLocks!;

const visitor = (flags: readonly string[] = []): Harness =>
  createHarness({ content, prepare: () => ({ ...released(createCharacterRecord({ ...createDefaultDraft(), name: 'Try The Door' }, { id: 'door', accountId: 'door' }, content)), flags: [...flags] }) });

function climbInto(h: Harness, lock: PlaceLock): string | null {
  const [place] = lock.places;
  const target = content.levels.get(content.levelOfDistrict.get(place!.districtId)!)!;
  const area = target.areas.find(({ districtId, id }) => districtId === place!.districtId && id === place!.areaId)!;
  for (const level of content.levels.values()) {
    for (const placed of level.objects) {
      const definition = content.worldObjects.get(placed.objectId)!;
      const front = frontTileOf(definition, placed);
      const lands = front.x >= area.rect.x && front.y >= area.rect.y && front.x < area.rect.x + area.rect.width && front.y < area.rect.y + area.rect.height;
      const index = definition.interactions.findIndex(({ effects }) => effects.some((effect) =>
        (effect.type === 'climb' && lands && (level.definition.storey?.index ?? 0) + effect.storeys === (target.definition.storey?.index ?? 0) && target.id.startsWith('floodline'))
        || (effect.type === 'teleport' && locate(content, effect.districtId, effect.position)?.levelId === target.id && target.definition.depth < 0)));
      if (index < 0) continue;
      h.gameplay.teleport(h.player, { levelId: level.id, position: front });
      h.send({ type: 'world.interact', targetKind: 'object', instanceId: placed.instanceId, interactionIndex: index });
      h.ticksUntil(() => h.player.pendingInteraction === null);
      return target.id;
    }
  }
  return null;
}

for (const lock of locks) {
  test(`${lock.id} turns people away and says who to see, until its story opens it`, () => {
    const shut = visitor();
    const levelId = climbInto(shut, lock);
    assert.ok(levelId, 'there is a way to try it');
    assert.notEqual(shut.player.levelId, levelId);
    assert.equal(shut.sink.last('notice')?.text, lock.refusal);
    const open = visitor(lock.conditions.flatMap((condition) => (condition.type === 'hasFlag' ? [condition.flag] : [])));
    climbInto(open, lock);
    assert.equal(open.player.levelId, levelId);
  });
}

test('the route planner keeps out of locked places, and takes people there once they are open', () => {
  const routeTo = (h: Harness, districtId: string) => {
    const level = content.levels.get(content.levelOfDistrict.get(districtId)!)!;
    const [area] = level.areas.filter((each) => each.id === 'relay-51');
    const closed = new Set(closedPlaceLocks(content, conditionContextFor(h.player, content)).map(({ id }) => id));
    const passages = new Set(openPassagesOf(h.player, content));
    const hops = transitHops(content, { knowsStation: () => false, canUsePassage: (id) => passages.has(id), isClosed: (id) => closed.has(id) });
    const point = { x: area!.rect.x + 3, y: area!.rect.y + 5 };
    return planTransit(h.player.record.location, [{ levelId: level.id, goal: { point, arriveAdjacent: false } }], hops, (id) => levelRegions(content.levels.get(id)!, h.gameplay.world.layersOf(id)[0]!.grid));
  };
  assert.equal(routeTo(visitor(), 'floodline-5'), null);
  assert.ok(routeTo(visitor(locks.flatMap(({ conditions }) => conditions.flatMap((condition) => (condition.type === 'hasFlag' ? [condition.flag] : [])))), 'floodline-5'));
});

test('somebody caught behind a lock can climb down to the street from every storey, by the stairs alone', () => {
  for (const { places } of locks) {
    for (const { districtId, areaId } of places) {
      const levelId = content.levelOfDistrict.get(districtId)!;
      if (content.levels.get(levelId)!.definition.storey === undefined) continue;
      const area = content.levels.get(levelId)!.areas.find((each) => each.districtId === districtId && each.id === areaId)!;
      const h = visitor();
      const within = ({ x, y }: { readonly x: number; readonly y: number }) => x >= area.rect.x && y >= area.rect.y && x < area.rect.x + area.rect.width && y < area.rect.y + area.rect.height;
      const stairsHere = () => content.levels.get(h.player.levelId)!.objects.find(({ objectId, position }) => ['stairs', 'stairs-down', 'ladder', 'ladder-down'].includes(objectId) && within(position))!;
      const first = content.levels.get(levelId)!.objects.find(({ objectId, position }) => ['stairs', 'stairs-down'].includes(objectId) && within(position))!;
      h.gameplay.teleport(h.player, { levelId, position: frontTileOf(content.worldObjects.get(first.objectId), first) });
      for (let floor = 0; floor < 8 && h.player.levelId !== 'floodline'; floor++) {
        const stairs = stairsHere();
        const before = h.player.levelId;
        h.send({ type: 'world.interact', targetKind: 'object', instanceId: stairs.instanceId, interactionIndex: content.worldObjects.get(stairs.objectId)!.interactions.findIndex(({ verb }) => verb === 'Climb down') });
        h.ticksUntil(() => h.player.pendingInteraction === null);
        assert.notEqual(h.player.levelId, before, `the stairs down from ${areaId} are refused on ${before}`);
      }
      assert.equal(h.player.levelId, 'floodline', areaId);
    }
  }
});
