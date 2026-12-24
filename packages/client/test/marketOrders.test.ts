import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, createEmptyInventory, CURRENCY_ITEM_ID, GAME_CONTENT, MARKET_ORDER_LIMIT, MAX_MARKET_PRICE, tradableItems, type MarketOrder, type MarketQuote } from '@containment/shared';
import { findsItem, ITEM_GROUPS, loweredPrice, orderOutlook, orderStatus, orderTerms, parseAmount, raisedPrice, steppedQuantity, type ItemGroup } from '../src/state/marketOrders.ts';

const { items } = GAME_CONTENT;
const wire = items.get('copper-wire')!;
const pack = addItem(addItem(createEmptyInventory(), items, CURRENCY_ITEM_ID, 100).inventory, items, wire.id, 25).inventory;
const quote = (lowestSell: number | null, highestBuy: number | null): MarketQuote => ({ itemId: wire.id, lowestSell, sellVolume: lowestSell === null ? 0 : 5, highestBuy, buyVolume: highestBuy === null ? 0 : 5 });
const order = (change: Partial<MarketOrder> = {}): MarketOrder => ({ id: 'a', ownerId: 'p', side: 'buy', itemId: wire.id, price: 5, quantity: 10, filled: 0, traded: 0, sequence: 1, open: true, uncollectedItems: 0, uncollectedScrip: 0, ...change });

test('every item that can be traded can be found, whether or not anybody is selling it', () => {
  const found = (search: string, group: ItemGroup = 'all') => [...items.values()].filter((item) => findsItem(item, search, group)).map(({ id }) => id);
  assert.equal(found('').length, tradableItems(items).length);
  assert.ok(!found('').includes(CURRENCY_ITEM_ID));
  assert.ok(found('WIRE copper').includes(wire.id), 'words match in any order and case');
  assert.deepEqual(found('no such thing'), []);
  assert.equal(ITEM_GROUPS.filter((group) => group !== 'all').reduce((total, group) => total + found('', group).length, 0), found('').length, 'the groups cover everything once');
});

test('amounts can be typed in full, with separators or in thousands and millions', () => {
  for (const [text, amount] of [['250', 250], ['1,500', 1500], ['1.5k', 1500], ['2M', 2_000_000], [' 3 b ', 3_000_000_000], ['7.9', 7]] as const) assert.equal(parseAmount(text), amount, text);
  for (const text of ['', 'k', '-4', '1e9', 'ten', '1.2.3']) assert.ok(Number.isNaN(parseAmount(text)), text);
});

test('the price buttons always move the price by at least one, and never out of range', () => {
  assert.deepEqual([raisedPrice(100), loweredPrice(100), raisedPrice(3), loweredPrice(3), loweredPrice(1)], [105, 95, 4, 2, 1]);
  assert.equal(raisedPrice(MAX_MARKET_PRICE), MAX_MARKET_PRICE);
  assert.equal(raisedPrice(Number.NaN), 1);
  assert.deepEqual([steppedQuantity(8, 1, 8), steppedQuantity(1, -1, 8), steppedQuantity(Number.NaN, 1, 8), steppedQuantity(1, 1, 0)], [8, 1, 1, 1]);
});

test('an order is refused for the first thing that is wrong with it', () => {
  const problem = (side: 'buy' | 'sell', price: string, quantity: string, out = 0) => orderTerms(side, wire, { price, quantity }, pack, out).problem;
  assert.equal(problem('buy', '10', '10'), null);
  assert.equal(problem('sell', '10', '25'), null);
  assert.match(problem('buy', '10', '11')!, /need 110 scrip/);
  assert.match(problem('sell', '10', '26')!, /carry 25/);
  assert.match(problem('buy', '10', '')!, /how many/);
  assert.match(problem('buy', '0', '1')!, /at least 1/);
  assert.match(problem('buy', '2b', '1')!, /highest price/);
  assert.equal(problem('buy', '10', '1', MARKET_ORDER_LIMIT - 1), null);
  assert.match(problem('buy', '10', '1', MARKET_ORDER_LIMIT)!, /10 orders out/);
});

test('the most is what can be afforded, or what is carried', () => {
  assert.equal(orderTerms('buy', wire, { price: '30', quantity: '1' }, pack, 0).most, 3);
  assert.equal(orderTerms('sell', wire, { price: '30', quantity: '1' }, pack, 0).most, 25);
});

test('the form says whether an order trades now or waits', () => {
  assert.match(orderOutlook('buy', 5, 1, quote(5, null)), /^This can be bought now/);
  assert.match(orderOutlook('buy', 4, 1, quote(5, null)), /waits until/);
  assert.match(orderOutlook('buy', 5, 9, quote(5, null)), /^5 can be bought now/);
  assert.match(orderOutlook('buy', 5, 1, undefined), /waits until/);
  assert.match(orderOutlook('sell', 5, 1, quote(null, 5)), /^This can be sold now/);
  assert.match(orderOutlook('sell', 6, 1, quote(null, 5)), /waits until/);
  assert.match(orderOutlook('sell', 5, 9, quote(null, 5)), /^5 can be sold now/);
});

test('an order says how far it has come', () => {
  assert.equal(orderStatus(order()), 'Waiting');
  assert.equal(orderStatus(order({ side: 'sell', filled: 4, traded: 26 })), '4 sold for 26');
  assert.equal(orderStatus(order({ filled: 4, traded: undefined })), '4 bought');
  assert.equal(orderStatus(order({ open: false, filled: 10, traded: 48 })), 'All bought for 48');
  assert.equal(orderStatus(order({ open: false, filled: 4 })), 'Cancelled, 4 bought');
});
