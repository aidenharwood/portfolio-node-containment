import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { addItem, countItem, createDefaultDraft, CURRENCY_ITEM_ID, defaultMarketPrice, type CharacterRecord, type MarketOrder } from '@containment/shared';
import { AccountRepository } from '../src/auth/accountRepository.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { CharacterRepository } from '../src/characters/characterRepository.ts';
import { createMemoryMarketStore } from '../src/gameplay/marketController.ts';
import { openDatabase } from '../src/persistence/database.ts';
import { MarketRepository } from '../src/persistence/marketRepository.ts';
import { inRoom, createHarness, levelPoint, RecordingSink, localInRoom, CONTENT } from './support/testHarness.ts';

const atExchange = (record: CharacterRecord): CharacterRecord => ({
  ...record,
  location: inRoom('fx-hub', 'plaza'),
  inventory: addItem(addItem(record.inventory, CONTENT.items, 'scrap-alloy', 20).inventory, CONTENT.items, CURRENCY_ITEM_ID, 500).inventory,
});

describe('market', () => {
  test('is only reachable at the hub exchange, and matches buyers with the cheapest sellers', () => {
    const harness = createHarness({ prepare: atExchange });
    const seller = harness.player;
    harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 5, quantity: 10 });
    assert.equal(countItem(seller.record.inventory, 'scrap-alloy'), 20, 'the market must be opened at the exchange');

    harness.interactWithObject('hub-exchange');
    assert.equal(harness.sink.last('market.opened')?.type, 'market.opened');
    harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 5, quantity: 10 });
    harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 3, quantity: 4 });
    assert.equal(countItem(seller.record.inventory, 'scrap-alloy'), 6);
    assert.deepEqual(harness.sink.last('market.state')?.quotes, [], 'nobody can buy from themselves, so their own stock is not on sale to them');

    const buyerRecord = atExchange(createCharacterRecord({ ...createDefaultDraft(), name: 'Second Operative' }, { id: 'character-2', accountId: 'account-2' }, CONTENT));
    const placedBuyer = { ...buyerRecord, quests: {} };
    const buyerSink = new RecordingSink();
    const buyer = harness.gameplay.enterWorld(placedBuyer, buyerSink);
    const send = (message: Parameters<typeof harness.gameplay.handle>[1]) => harness.gameplay.handle(buyer, message);
    send({ type: 'world.interact', targetKind: 'object', instanceId: 'hub-exchange', interactionIndex: 0 });
    harness.ticksUntil(() => buyer.pendingInteraction === null);
    assert.deepEqual(buyerSink.last('market.state')?.quotes, [{ itemId: 'scrap-alloy', lowestSell: 3, sellVolume: 14, highestBuy: null, buyVolume: 0 }]);
    const scripBefore = countItem(buyer.record.inventory, CURRENCY_ITEM_ID);
    const scrapBefore = countItem(buyer.record.inventory, 'scrap-alloy');

    send({ type: 'market.place', side: 'buy', itemId: 'scrap-alloy', price: 6, quantity: 6 });
    assert.equal(countItem(buyer.record.inventory, CURRENCY_ITEM_ID), scripBefore - 36);
    const buyOrder = buyerSink.last('market.state')!.orders[0]!;
    assert.equal(buyOrder.filled, 6);
    assert.equal(buyOrder.uncollectedItems, 6);
    assert.equal(buyOrder.uncollectedScrip, 4 * 3 + 2 * 1);
    assert.ok(harness.sink.messages.some((message) => message.type === 'notice' && message.text.includes('has traded')));

    send({ type: 'market.collect', orderId: null });
    assert.equal(countItem(buyer.record.inventory, 'scrap-alloy'), scrapBefore + 6);
    assert.equal(countItem(buyer.record.inventory, CURRENCY_ITEM_ID), scripBefore - 4 * 3 - 2 * 5);
    assert.deepEqual(buyerSink.last('market.state')?.orders, []);

    const sellerScrip = countItem(seller.record.inventory, CURRENCY_ITEM_ID);
    harness.send({ type: 'market.collect', orderId: null });
    assert.equal(countItem(seller.record.inventory, CURRENCY_ITEM_ID), sellerScrip + 22);
    const remaining = harness.sink.last('market.state')!.orders;
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0]!.filled, 2);

    harness.send({ type: 'market.cancel', orderId: remaining[0]!.id });
    assert.equal(countItem(seller.record.inventory, 'scrap-alloy'), 14);
    assert.deepEqual(harness.sink.last('market.state')?.orders, []);

    harness.send({ type: 'world.walk', target: levelPoint('fx-hub', localInRoom('fx-hub', 'hall')) });
    assert.equal(harness.sink.last('market.closed')?.type, 'market.closed');
  });

  test('offers stay in the slots they were made in while others come and go', () => {
    const harness = createHarness({ prepare: atExchange });
    harness.interactWithObject('hub-exchange');
    const offer = (slot: number, price: number) => harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price, quantity: 1, slot });
    const slots = () => harness.sink.last('market.state')!.orders.map(({ slot, price }) => [slot, price]);
    offer(4, 11);
    offer(1, 12);
    assert.deepEqual(slots(), [[1, 12], [4, 11]]);
    harness.send({ type: 'market.cancel', orderId: harness.sink.last('market.state')!.orders[0]!.id });
    assert.deepEqual(slots(), [[4, 11]]);
    offer(4, 13);
    assert.deepEqual(slots(), [[0, 13], [4, 11]], 'a slot in use is never overwritten');
  });

  test('an offer saved before there were slots is given one and saved with it', () => {
    const old = { id: 'old', ownerId: 'character-1', side: 'sell', itemId: 'scrap-alloy', price: 4, quantity: 6, filled: 0, open: true, sequence: 1, uncollectedItems: 0, uncollectedScrip: 0 } as unknown as MarketOrder;
    const saved: MarketOrder[] = [];
    const harness = createHarness({ market: { ...createMemoryMarketStore(), load: () => [old], save: (order) => void saved.push(order), remove: () => {} }, prepare: (record) => ({ ...atExchange(record), id: 'character-1' }) });
    harness.interactWithObject('hub-exchange');
    assert.deepEqual(harness.sink.last('market.state')?.orders.map(({ id, slot }) => [id, slot]), [['old', 0]]);
    assert.deepEqual(saved.map(({ id, slot }) => [id, slot]), [['old', 0]]);
  });

  test('refuses quest items and players cannot cancel orders they do not own', () => {
    const harness = createHarness({ prepare: (record) => ({ ...atExchange(record), inventory: addItem(atExchange(record).inventory, CONTENT.items, 'vault-keycard', 1).inventory }) });
    harness.interactWithObject('hub-exchange');
    harness.send({ type: 'market.place', side: 'sell', itemId: 'vault-keycard', price: 5, quantity: 1 });
    assert.equal(countItem(harness.player.record.inventory, 'vault-keycard'), 1);
    harness.send({ type: 'market.cancel', orderId: 'not-mine' });
    assert.deepEqual(harness.sink.last('market.state')?.orders, []);
  });

  test('a collection window collects and withdraws orders but cannot post them', () => {
    const harness = createHarness({ prepare: atExchange });
    harness.interactWithObject('hub-exchange');
    harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 5, quantity: 10 });
    const order = harness.sink.last('market.state')!.orders[0]!;
    harness.send({ type: 'market.close' });

    harness.gameplay.openMarket(harness.player, 'collect');
    assert.deepEqual(harness.sink.last('market.opened'), { type: 'market.opened', access: 'collect', guides: [] });
    harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 5, quantity: 10 });
    assert.equal(countItem(harness.player.record.inventory, 'scrap-alloy'), 10);
    assert.equal(harness.sink.last('market.state')?.orders.length, 1);

    harness.send({ type: 'market.cancel', orderId: order.id });
    assert.equal(countItem(harness.player.record.inventory, 'scrap-alloy'), 20);
    assert.deepEqual(harness.sink.last('market.state')?.orders, []);
  });

  test('goods the game no longer knows are set aside when their order is collected, and the scrip is paid', () => {
    const waiting = { id: 'old-order', ownerId: 'character-1', side: 'buy' as const, itemId: 'harbour-token', price: 4, quantity: 6, filled: 6, open: false, sequence: 1, uncollectedItems: 6, uncollectedScrip: 9 };
    const saved = new Map([[waiting.id, waiting as MarketOrder]]);
    const market = { ...createMemoryMarketStore(), load: () => [...saved.values()], save: (order: MarketOrder) => void saved.set(order.id, order), remove: (orderId: string) => void saved.delete(orderId) };
    const harness = createHarness({ market, prepare: (record) => ({ ...atExchange(record), id: 'character-1' }) });
    const before = countItem(harness.player.record.inventory, CURRENCY_ITEM_ID);
    harness.interactWithObject('hub-exchange');
    harness.send({ type: 'market.collect', orderId: null });
    assert.equal(countItem(harness.player.record.inventory, CURRENCY_ITEM_ID), before + 9);
    assert.deepEqual(harness.player.record.setAside, [{ itemId: 'harbour-token', quantity: 6 }]);
    assert.equal(saved.size, 0);
  });
});

describe('guide prices', () => {
  const DAY = 86_400_000;
  const usual = defaultMarketPrice(CONTENT.items.get('scrap-alloy')!);

  function traders(sameAccount: boolean) {
    const database = openDatabase(':memory:');
    const accounts = new AccountRepository(database);
    for (const id of ['account-1', 'account-2']) accounts.insert({ id, username: id.replace('-', '_'), passwordHash: 'x', createdAt: 0 });
    const characters = new CharacterRepository(database, CONTENT);
    const market = new MarketRepository(database);
    const clock = { now: 100 * DAY + 5 };
    const operative = (id: string, name: string, accountId: string) => ({ ...atExchange(createCharacterRecord({ ...createDefaultDraft(), name }, { id, accountId }, CONTENT)), quests: {} });
    const seller = operative('character-1', 'First Trader', 'account-1');
    const buyer = operative('character-2', 'Second Trader', sameAccount ? 'account-1' : 'account-2');
    characters.insert(seller);
    characters.insert(buyer);
    const start = () => createHarness({ market, now: () => clock.now, prepare: () => seller });
    const guides = (harness: ReturnType<typeof createHarness>) => {
      harness.gameplay.openMarket(harness.player, 'trade');
      return harness.sink.last('market.opened')!.guides;
    };
    const trade = (harness: ReturnType<typeof createHarness>, price: number) => {
      const sink = new RecordingSink();
      const other = harness.gameplay.enterWorld(buyer, sink);
      harness.gameplay.openMarket(harness.player, 'trade');
      harness.gameplay.openMarket(other, 'trade');
      harness.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price, quantity: 2 });
      harness.gameplay.handle(other, { type: 'market.place', side: 'buy', itemId: 'scrap-alloy', price, quantity: 2 });
      assert.equal(sink.last('market.state')!.orders[0]!.filled, 2);
    };
    return { clock, start, guides, trade };
  }

  test('what people pay today moves the guide tomorrow, and it survives a restart', () => {
    const { clock, start, guides, trade } = traders(false);
    let expected = usual;
    for (let day = 0; day < 6; day++) {
      const harness = start();
      const before = guides(harness);
      trade(harness, 50);
      assert.deepEqual(guides(harness), before, 'nothing moves until the day is over');
      clock.now += DAY;
      expected = Math.round(expected * 1.1 * 100) / 100;
    }
    const last = Math.round(expected);
    assert.ok(last > usual);
    assert.equal(guides(start())[0]?.price, last);
    clock.now += DAY;
    assert.deepEqual(guides(start()), [{ itemId: 'scrap-alloy', price: last, change: 0 }], 'a day without trades leaves the price where it is');
  });

  test('trading with your own other operative does not move the guide', () => {
    const { clock, start, guides, trade } = traders(true);
    trade(start(), 50);
    clock.now += DAY;
    assert.deepEqual(guides(start()), []);
  });
});
