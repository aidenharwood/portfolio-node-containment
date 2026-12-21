import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CARDINAL_OFFSETS, countItem, createDefaultDraft, GAME_CONTENT as content,
  objectFootprintTiles, type ItemId, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness } from './support/testHarness.ts';

const district = content.levels.get('floodline')!;
const stall = (id: string) => district.objects.find(o => o.objectId === id)!;
const wallet = 'meridian-scrip';
function shopper(position: TilePoint = district.spawn) {
  return createHarness({ content, prepare: () => {
    const record = createCharacterRecord({ ...createDefaultDraft(), name:'Shop Tester' }, { id:'shopper', accountId:'test' }, content);
    return { ...record, location:{levelId:district.id, position}, inventory:[
      {itemId:wallet, quantity:120}, {itemId:'scrap-metal', quantity:3}, ...record.inventory.slice(2),
    ] };
  }});
}

test('every Floodline counter opens its own shop from a walkable edge', () => {
  const h = shopper();
  const { grid } = h.gameplay.world.levelOf(h.player);
  const counters: Record<string,string> = {
    'fl-eel':'eel-express', 'fl-bolt':'bolt-exchange', 'fl-cup':'night-cup',
    'fl-vend':'dose-bank', 'fl-clinic':'med-kiosk', 'rig-shop':'rig-lab', 'fl-patch':'patch-counter',
  };
  for (const [objectId, shopId] of Object.entries(counters)) {
    const placements = district.objects.filter(o => o.objectId === objectId);
    assert.ok(placements.length,objectId);
    for(const o of placements) {
      const edge = objectFootprintTiles(content.worldObjects.get(objectId)!,o)
        .flatMap(tile => CARDINAL_OFFSETS.map(d=>({x:tile.x+d.x,y:tile.y+d.y})))
        .find(p => grid.isWalkable(p));
      assert.ok(edge,o.instanceId);
      h.gameplay.teleport(h.player,{levelId:district.id,position:edge});
      h.interactWithObject(o.instanceId);
      assert.deepEqual(h.player.shopSession,{shopId,vendorInstanceId:o.instanceId});
      assert.equal(h.sink.last('shop.opened')?.shopId,shopId);
    }
  }
  assert.equal(content.npcs.get('logistics-uma')?.shopId,counters['fl-eel']);
  assert.equal(content.npcs.get('tech-bo')?.shopId,counters['rig-shop']);
});

test('EEL sells raw fish, rejects inappropriate stock and closes when the buyer walks', () => {
  const h = shopper(district.layout.toLevelPoint('floodline',{x:18,y:48}));
  const count = (id:ItemId) => countItem(h.player.record.inventory,id);
  h.interactWithObject(stall('fl-eel').instanceId);
  h.send({type:'shop.buy',itemId:'smoked-eel',quantity:1});
  h.send({type:'shop.buy',itemId:'scrap-metal',quantity:1});
  h.send({type:'shop.sell',slotIndex:1,quantity:3});
  assert.equal(count(wallet),120);
  assert.equal(count('scrap-metal'),3);
  h.send({type:'shop.buy',itemId:'basin-eel',quantity:2});
  assert.equal(count(wallet),108);
  assert.equal(count('basin-eel'),2);
  h.send({type:'world.walk',target:district.spawn});
  assert.equal(h.player.shopSession,null);
  h.send({type:'shop.buy',itemId:'basin-eel',quantity:1});
  assert.equal(count(wallet),108);
});

test('BOLT pays for materials, rejects distant transactions and cannot sell across stalls', () => {
  const h = shopper(district.layout.toLevelPoint('floodline',{x:6,y:42}));
  h.interactWithObject(stall('fl-bolt').instanceId);
  h.send({type:'shop.sell',slotIndex:1,quantity:2});
  assert.equal(countItem(h.player.record.inventory,wallet),122);
  assert.equal(countItem(h.player.record.inventory,'scrap-metal'),1);
  // Simulate displacement without the normal walk/teleport close event.
  h.player.relocate({levelId:district.id,position:district.layout.toLevelPoint('floodline',{x:38,y:19})});
  h.send({type:'shop.buy',itemId:'copper-wire',quantity:1});
  assert.equal(h.player.shopSession,null);
  assert.equal(countItem(h.player.record.inventory,wallet),122);
});

test('the far end of a six-tile storefront still accepts payment', () => {
  const h = shopper(district.layout.toLevelPoint('floodline',{x:36,y:38}));
  h.interactWithObject(stall('rig-shop').instanceId);
  h.send({type:'shop.buy',itemId:'scrap-shock-baton',quantity:1});
  assert.equal(countItem(h.player.record.inventory,'scrap-shock-baton'),1);
  assert.equal(countItem(h.player.record.inventory,wallet),90);
});
