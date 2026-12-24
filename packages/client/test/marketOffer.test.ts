import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultMarketPrice, GAME_CONTENT, type MarketQuote } from '@containment/shared';
import { offerOutlook, openingPrice } from '../src/state/marketOffer.ts';

const item = GAME_CONTENT.items.get('scrap-plating')!;
const usual = defaultMarketPrice(item);
const quote = (lowestSell: number | null, highestBuy: number | null): MarketQuote => ({ itemId: item.id, lowestSell, sellVolume: lowestSell === null ? 0 : 5, highestBuy, buyVolume: highestBuy === null ? 0 : 5 });

test('a buyer starts at the cheapest price on sale, and at the usual price when there is none', () => {
  assert.equal(openingPrice('buy', item, quote(usual + 7, null)), usual + 7);
  assert.equal(openingPrice('buy', item, undefined), usual);
});

test('a seller is never started below the usual price by a low offer', () => {
  assert.equal(openingPrice('sell', item, quote(null, usual + 7)), usual + 7);
  assert.equal(openingPrice('sell', item, quote(null, 0)), usual);
  assert.equal(openingPrice('sell', item, undefined), usual);
});

test('the form says whether an offer trades at once or waits', () => {
  assert.equal(offerOutlook('buy', 5, 1, quote(5, null)).now, true);
  assert.equal(offerOutlook('buy', 4, 1, quote(5, null)).now, false);
  assert.equal(offerOutlook('buy', 5, 1, undefined).now, false);
  assert.match(offerOutlook('buy', 5, 9, quote(5, null)).text, /Only 5 on sale/);
  assert.equal(offerOutlook('sell', 5, 1, quote(null, 5)).now, true);
  assert.equal(offerOutlook('sell', 6, 1, quote(null, 5)).now, false);
  assert.equal(offerOutlook('sell', 5, 1, undefined).now, false);
});
