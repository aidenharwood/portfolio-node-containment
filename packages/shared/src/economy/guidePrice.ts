import type { ItemDefinition } from '../gear/items.ts';
import type { ItemId } from '../ids.ts';
import { defaultMarketPrice, MAX_MARKET_PRICE } from './market.ts';

export const GUIDE_STEP = 0.1;

const DAY_MS = 86_400_000;

export type TradedAt = readonly [price: number, quantity: number];

export interface GuideRecord {
  readonly itemId: ItemId;
  readonly price: number;
  readonly previous: number;
  readonly movedOn: number;
  readonly day: number;
  readonly trades: readonly TradedAt[];
}

export interface GuidePrice {
  readonly itemId: ItemId;
  readonly price: number;
  readonly change: number;
}

export const marketDay = (now: number): number => Math.floor(now / DAY_MS);

export function middlePrice(trades: readonly TradedAt[]): number | null {
  const half = trades.reduce((total, [, quantity]) => total + quantity, 0) / 2;
  let passed = 0;
  for (const [price, quantity] of [...trades].sort(([left], [right]) => left - right)) {
    passed += quantity;
    if (passed >= half) return price;
  }
  return null;
}

const newGuide = (item: ItemDefinition, day: number): GuideRecord => {
  const price = defaultMarketPrice(item);
  return { itemId: item.id, price, previous: price, movedOn: day, day, trades: [] };
};

export function settleGuide(guide: GuideRecord, day: number): GuideRecord {
  const middle = guide.day < day ? middlePrice(guide.trades) : null;
  if (middle === null) return guide;
  const moved = Math.min(guide.price * (1 + GUIDE_STEP), Math.max(guide.price * (1 - GUIDE_STEP), middle));
  const price = Math.min(MAX_MARKET_PRICE, Math.max(1, Math.round(moved * 100) / 100));
  return { ...guide, price, previous: guide.price, movedOn: guide.day + 1, day, trades: [] };
}

export function tradeOnGuide(guide: GuideRecord | undefined, item: ItemDefinition, trade: TradedAt, day: number): GuideRecord {
  const settled = settleGuide(guide ?? newGuide(item, day), day);
  const [price, quantity] = trade;
  const before = settled.trades.find(([other]) => other === price)?.[1] ?? 0;
  return { ...settled, day, trades: [...settled.trades.filter(([other]) => other !== price), [price, before + quantity]] };
}

export function guidePriceOn(guide: GuideRecord, day: number): GuidePrice {
  const price = Math.round(guide.price);
  return { itemId: guide.itemId, price, change: guide.movedOn === day ? price - Math.round(guide.previous) : 0 };
}
