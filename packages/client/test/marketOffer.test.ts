import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MARKET_ORDER_LIMIT, MAX_MARKET_PRICE, type MarketOrder, type MarketQuote } from '@containment/shared';
import { loweredPrice, offerOutlook, offerProgress, offerSlots, offerState, parseAmount, raisedPrice, steppedPrice, steppedQuantity } from '../src/state/marketOffer.ts';

const quote = (lowestSell: number | null, highestBuy: number | null): MarketQuote => ({ itemId: 'x', lowestSell, sellVolume: lowestSell === null ? 0 : 5, highestBuy, buyVolume: highestBuy === null ? 0 : 5 });
const order = (change: Partial<MarketOrder> = {}): MarketOrder => ({ id: 'a', ownerId: 'p', slot: 0, side: 'buy', itemId: 'x', price: 5, quantity: 10, filled: 0, traded: 0, sequence: 1, open: true, uncollectedItems: 0, uncollectedScrip: 0, ...change });

test('amounts can be typed in full, with separators or in thousands and millions', () => {
  for (const [text, amount] of [['250', 250], ['1,500', 1500], ['1.5k', 1500], ['2M', 2_000_000], [' 3 b ', 3_000_000_000], ['7.9', 7]] as const) assert.equal(parseAmount(text), amount, text);
  for (const text of ['', 'k', '-4', '1e9', 'ten', '1.2.3']) assert.ok(Number.isNaN(parseAmount(text)), text);
});

test('price buttons always move the price by at least one, and never out of range', () => {
  assert.equal(raisedPrice(100), 105);
  assert.equal(loweredPrice(100), 95);
  assert.equal(raisedPrice(3), 4);
  assert.equal(loweredPrice(3), 2);
  assert.equal(loweredPrice(1), 1);
  assert.equal(raisedPrice(MAX_MARKET_PRICE), MAX_MARKET_PRICE);
  assert.equal(steppedPrice(1, -1), 1);
  assert.equal(steppedPrice(Number.NaN, 1), 1);
  assert.equal(raisedPrice(Number.NaN), 1);
});

test('quantity buttons stop at what can be offered', () => {
  assert.equal(steppedQuantity(1, 10, 1000), 11);
  assert.equal(steppedQuantity(8, 10, 12), 12);
  assert.equal(steppedQuantity(1, -1, 12), 1);
  assert.equal(steppedQuantity(1, 1, 0), 1);
});

test('every offer is drawn in its own slot, whatever order they arrive in', () => {
  const slots = offerSlots([order({ id: 'late', slot: 6 }), order({ id: 'early', slot: 2 })]);
  assert.equal(slots.length, MARKET_ORDER_LIMIT);
  assert.deepEqual(slots.map((entry) => entry?.id ?? null), [null, null, 'early', null, null, null, 'late', null]);
});

test('an offer says how far it has come and what has changed hands', () => {
  assert.equal(offerState(order()), 'trading');
  assert.equal(offerState(order({ open: false, filled: 10 })), 'done');
  assert.equal(offerState(order({ open: false, filled: 4 })), 'aborted');
  assert.equal(offerProgress(order()), 'You have not bought any yet.');
  assert.equal(offerProgress(order({ side: 'sell', filled: 4, traded: 26 })), 'You have sold 4 of 10 so far for 26 scrip.');
  assert.equal(offerProgress(order({ filled: 4, traded: undefined })), 'You have bought 4 of 10 so far.');
});

test('the offer screen says whether an offer will trade now or wait', () => {
  assert.match(offerOutlook('buy', 5, 1, quote(5, null)), /^On sale right now/);
  assert.match(offerOutlook('buy', 4, 1, quote(5, null)), /cheapest on sale is 5/);
  assert.match(offerOutlook('buy', 5, 9, quote(5, null)), /^5 on sale/);
  assert.match(offerOutlook('buy', 5, 1, undefined), /^Nobody is selling/);
  assert.match(offerOutlook('sell', 5, 1, quote(null, 5)), /^Wanted right now/);
  assert.match(offerOutlook('sell', 6, 1, quote(null, 5)), /most anybody offers is 5/);
  assert.match(offerOutlook('sell', 5, 9, quote(null, 5)), /^5 wanted/);
  assert.match(offerOutlook('sell', 5, 1, undefined), /^Nobody wants/);
});
