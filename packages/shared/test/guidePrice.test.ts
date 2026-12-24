import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultMarketPrice, GUIDE_STEP, guidePriceOn, marketDay, middlePrice, settleGuide, tradeOnGuide, type GuideRecord } from '../src/index.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';

const item = { ...FIXTURE_CONTENT.items.get('scrap-alloy')!, value: 100 };
const traded = (trades: readonly (readonly [number, number])[], day = 10): GuideRecord => trades.reduce<GuideRecord | undefined>((guide, trade) => tradeOnGuide(guide, item, trade, day), undefined)!;

test('the middle price is the one half of what was traded went for, so one absurd trade cannot set it', () => {
  assert.equal(middlePrice([]), null);
  assert.equal(middlePrice([[7, 1]]), 7);
  assert.equal(middlePrice([[5, 10], [6, 10], [1_000_000, 1]]), 6);
  assert.equal(middlePrice([[1_000_000, 1], [5, 30]]), 5);
});

test('the guide waits for the day to end, then moves toward what people paid', () => {
  const guide = traded([[104, 3]]);
  assert.equal(guidePriceOn(settleGuide(guide, 10), 10).price, 100);
  assert.deepEqual(guidePriceOn(settleGuide(guide, 11), 11), { itemId: item.id, price: 104, change: 4 });
});

test('it never moves more than a tenth in a day, either way', () => {
  assert.equal(GUIDE_STEP, 0.1);
  assert.deepEqual(guidePriceOn(settleGuide(traded([[900, 3]]), 11), 11), { itemId: item.id, price: 110, change: 10 });
  assert.deepEqual(guidePriceOn(settleGuide(traded([[1, 3]]), 11), 11), { itemId: item.id, price: 90, change: -10 });
});

test('a day without trades changes nothing, and yesterday’s change stops showing', () => {
  const moved = settleGuide(traded([[104, 3]]), 11);
  assert.equal(settleGuide(moved, 12), moved);
  assert.deepEqual(guidePriceOn(moved, 12), { itemId: item.id, price: 104, change: 0 });
  assert.equal(guidePriceOn(settleGuide(traded([[104, 3]]), 40), 40).change, 0, 'the move belongs to the night after the trades');
});

test('trades on a new day settle the day before first', () => {
  const guide = tradeOnGuide(traded([[104, 3]]), item, [120, 1], 11);
  assert.equal(guide.price, 104);
  assert.deepEqual(guide.trades, [[120, 1]]);
  assert.equal(guidePriceOn(settleGuide(guide, 12), 12).price, 114);
});

test('trades at one price are kept together', () => {
  assert.deepEqual(traded([[5, 2], [6, 1], [5, 3]]).trades, [[6, 1], [5, 5]]);
});

test('cheap things move too, a little at a time, and nothing is ever free', () => {
  const cheap = { ...item, value: 4 };
  let guide = tradeOnGuide(undefined, cheap, [9, 1], 0);
  const seen: number[] = [];
  for (let day = 1; day <= 12; day++) {
    guide = settleGuide(guide, day);
    seen.push(guidePriceOn(guide, day).price);
    guide = tradeOnGuide(guide, cheap, [9, 1], day);
  }
  assert.equal(seen.at(-1), 9);
  assert.ok(seen.every((price, index) => index === 0 || price - seen[index - 1]! <= 1), seen.join());
  assert.equal(defaultMarketPrice({ ...item, value: 0 }), 1);
  assert.equal(settleGuide(tradeOnGuide(undefined, { ...item, value: 1 }, [1, 1], 0), 1).price, 1);
});

test('the market day turns over at midnight UTC', () => {
  assert.equal(marketDay(Date.UTC(2026, 11, 24, 23, 59, 59, 999)) + 1, marketDay(Date.UTC(2026, 11, 25)));
});
