import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURRENCY_ITEM_ID, GAME_CONTENT, npcIdsForObjective, offeredListings, purchase, type InventoryState } from '../src/index.ts';
import { ONE_PLACE_EXTRA } from '../src/content/meridian/places.ts';

const cup = GAME_CONTENT.shops.get('night-cup')!;
const wallet: InventoryState = [{ itemId: CURRENCY_ITEM_ID, quantity: 500 }, ...Array.from({ length: 27 }, () => null)];
const settled = { [ONE_PLACE_EXTRA]: { questId: ONE_PLACE_EXTRA, status: 'completed' as const, stepIndex: 0, objectiveProgress: [] } };
const HOTPOT = cup.listings.find(({ afterQuest }) => afterQuest === ONE_PLACE_EXTRA)!.itemId;

test('the Night Cup only serves its hotpot once the last passenger is home', () => {
  assert.equal(offeredListings(cup, {}).some((listing) => listing.itemId === HOTPOT), false);
  assert.equal(offeredListings(cup, settled).some((listing) => listing.itemId === HOTPOT), true);
  assert.equal(purchase(wallet, GAME_CONTENT.items, cup, HOTPOT, 1, {}).ok, false);
  assert.equal(purchase(wallet, GAME_CONTENT.items, cup, HOTPOT, 1, settled).ok, true);
});

const keepersOf = (shopId: string): string[] => [...GAME_CONTENT.npcs.values()].filter((npc) => npc.shopId === shopId).map(({ id }) => id);

test('the quest helper points at a shopkeeper who stocks the item', () => {
  const objective = { type: 'obtainItem' as const, itemId: 'scrap-shock-baton', count: 1, label: 'Get a baton' };
  const found = npcIdsForObjective(objective, GAME_CONTENT.npcs, GAME_CONTENT.dialogues, GAME_CONTENT.shops);
  const keepers = keepersOf('rig-lab');
  assert.ok(keepers.length > 0);
  for (const keeper of keepers) assert.ok(found.has(keeper));
});

test('quest guidance skips shops whose listing of the item is still locked', () => {
  const [keeper] = keepersOf('rig-lab');
  assert.ok(keeper);
  const shops = new Map([...GAME_CONTENT.shops, ['rig-lab', { ...cup, id: 'rig-lab' }]]);
  const objective = { type: 'obtainItem', itemId: HOTPOT, count: 1, label: 'Buy a bowl' } as const;
  assert.ok(!npcIdsForObjective(objective, GAME_CONTENT.npcs, GAME_CONTENT.dialogues, shops, {}).has(keeper));
  assert.ok(npcIdsForObjective(objective, GAME_CONTENT.npcs, GAME_CONTENT.dialogues, shops, settled).has(keeper));
});

test('street stalls and vending machines trade', () => {
  for (const [objectId, shopId] of [
    ['street-stall', 'street-supplies'], ['food-stall', 'quick-rations'], ['vending-machine', 'quick-rations'],
  ] as const) {
    const action = GAME_CONTENT.worldObjects.get(objectId)?.interactions[0];
    assert.equal(action?.verb, 'Trade');
    assert.deepEqual(action?.effects, [{ type: 'openShop', shopId }]);
    assert.ok(GAME_CONTENT.shops.get(shopId)?.listings.length);
  }
});
