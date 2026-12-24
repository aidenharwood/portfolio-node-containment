import { MARKET_ORDER_LIMIT, MAX_MARKET_PRICE, MAX_MARKET_QUANTITY, remainingQuantity, type MarketOrder, type MarketQuote, type MarketSide } from '@containment/shared';

const SHORTHAND: Readonly<Record<string, number>> = { k: 1_000, m: 1_000_000, b: 1_000_000_000 };
const PRICE_STEP = 0.05;

export function parseAmount(text: string): number {
  const match = /^([\d.,\s]+)([kmb])?$/i.exec(text.trim());
  const digits = match?.[1]?.replaceAll(/[,\s]/g, '');
  if (!digits) return Number.NaN;
  return Math.floor(Number(digits) * (SHORTHAND[match?.[2]?.toLowerCase() ?? ''] ?? 1));
}

const within = (value: number, most: number): number => Math.min(most, Math.max(1, Number.isFinite(value) ? value : 1));

export const steppedQuantity = (quantity: number, by: number, most = MAX_MARKET_QUANTITY): number =>
  within((Number.isFinite(quantity) ? quantity : 0) + by, Math.max(1, most));

export const steppedPrice = (price: number, by: number): number => within((Number.isFinite(price) ? price : 0) + by, MAX_MARKET_PRICE);

export const raisedPrice = (price: number): number => within(Math.max(price + 1, Math.ceil(price * (1 + PRICE_STEP))), MAX_MARKET_PRICE);

export const loweredPrice = (price: number): number => within(Math.min(price - 1, Math.floor(price * (1 - PRICE_STEP))), MAX_MARKET_PRICE);

export const offerSlots = (orders: readonly MarketOrder[]): (MarketOrder | null)[] =>
  Array.from({ length: MARKET_ORDER_LIMIT }, (_, slot) => orders.find((order) => order.slot === slot) ?? null);

export const isCollectable = (order: MarketOrder): boolean => order.uncollectedItems > 0 || order.uncollectedScrip > 0;

export type OfferState = 'trading' | 'done' | 'aborted';

export const offerState = (order: MarketOrder): OfferState => (order.open ? 'trading' : remainingQuantity(order) === 0 ? 'done' : 'aborted');

export function offerProgress(order: MarketOrder): string {
  const verb = order.side === 'buy' ? 'bought' : 'sold';
  if (order.filled === 0) return `You have not ${verb} any yet.`;
  const total = order.traded === undefined ? '' : ` for ${order.traded.toLocaleString()} scrip`;
  return `You have ${verb} ${order.filled.toLocaleString()} of ${order.quantity.toLocaleString()} so far${total}.`;
}

export function offerOutlook(side: MarketSide, price: number, quantity: number, quote: MarketQuote | undefined): string {
  if (side === 'buy') {
    if (quote?.lowestSell == null) return 'Nobody is selling this right now. Your offer waits until somebody does.';
    if (price < quote.lowestSell) return `The cheapest on sale is ${quote.lowestSell.toLocaleString()} each. Your offer waits until somebody takes it.`;
    if (quantity > quote.sellVolume) return `${quote.sellVolume.toLocaleString()} on sale right now. The rest of your offer waits.`;
    return 'On sale right now. If it costs less than you offer, you get the difference back.';
  }
  if (quote?.highestBuy == null) return 'Nobody wants this right now. Your offer waits until somebody does.';
  if (price > quote.highestBuy) return `The most anybody offers is ${quote.highestBuy.toLocaleString()} each. Your offer waits until somebody takes it.`;
  if (quantity > quote.buyVolume) return `${quote.buyVolume.toLocaleString()} wanted right now. The rest of your offer waits.`;
  return 'Wanted right now. If somebody offers more than you ask, you get it.';
}
