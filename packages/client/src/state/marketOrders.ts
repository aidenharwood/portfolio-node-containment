import {
  countItem,
  CURRENCY_ITEM_ID,
  isTradable,
  MARKET_ORDER_LIMIT,
  MAX_MARKET_PRICE,
  MAX_MARKET_QUANTITY,
  remainingQuantity,
  type InventoryState,
  type ItemDefinition,
  type MarketOrder,
  type MarketQuote,
  type MarketSide,
} from '@containment/shared';

const SHORTHAND: Readonly<Record<string, number>> = { k: 1_000, m: 1_000_000, b: 1_000_000_000 };
const PRICE_STEP = 0.05;

export const ITEM_GROUPS = ['all', 'gear', 'materials', 'supplies'] as const;

export type ItemGroup = (typeof ITEM_GROUPS)[number];

export const ITEM_GROUP_LABELS: Readonly<Record<ItemGroup, string>> = { all: 'All', gear: 'Gear', materials: 'Materials', supplies: 'Supplies' };

const GROUP_CATEGORIES: Partial<Record<ItemGroup, ItemDefinition['category']>> = { gear: 'equipment', materials: 'material', supplies: 'consumable' };

export function findsItem(item: ItemDefinition, search: string, group: ItemGroup): boolean {
  if (!isTradable(item) || (group !== 'all' && item.category !== GROUP_CATEGORIES[group])) return false;
  const name = item.name.toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => name.includes(word));
}

export function parseAmount(text: string): number {
  const match = /^([\d.,\s]+)([kmb])?$/i.exec(text.trim());
  const digits = match?.[1]?.replaceAll(/[,\s]/g, '');
  if (!digits) return Number.NaN;
  return Math.floor(Number(digits) * (SHORTHAND[match?.[2]?.toLowerCase() ?? ''] ?? 1));
}

const within = (value: number, most: number): number => Math.min(most, Math.max(1, Number.isFinite(value) ? value : 1));

export const steppedQuantity = (quantity: number, by: number, most: number): number => within((Number.isFinite(quantity) ? quantity : 0) + by, Math.max(1, most));

export const raisedPrice = (price: number): number => within(Math.max(price + 1, Math.ceil(price * (1 + PRICE_STEP))), MAX_MARKET_PRICE);

export const loweredPrice = (price: number): number => within(Math.min(price - 1, Math.floor(price * (1 - PRICE_STEP))), MAX_MARKET_PRICE);

export interface OrderTerms {
  readonly each: number;
  readonly quantity: number;
  readonly most: number;
  readonly total: number;
  readonly problem: string | null;
}

export function orderTerms(side: MarketSide, item: ItemDefinition, typed: { readonly price: string; readonly quantity: string }, inventory: InventoryState, ordersOut: number): OrderTerms {
  const each = parseAmount(typed.price);
  const quantity = parseAmount(typed.quantity);
  const scrip = countItem(inventory, CURRENCY_ITEM_ID);
  const held = countItem(inventory, item.id);
  const most = Math.min(MAX_MARKET_QUANTITY, side === 'sell' ? held : each >= 1 ? Math.floor(scrip / each) : 0);
  const total = each * quantity;
  const problem =
    ordersOut >= MARKET_ORDER_LIMIT ? `You have ${MARKET_ORDER_LIMIT} orders out, the most you can. Collect or cancel one first.`
    : side === 'sell' && held < 1 ? 'You are not carrying any.'
    : !(quantity >= 1) ? 'Enter how many.'
    : !(each >= 1) ? 'Enter a price of at least 1.'
    : each > MAX_MARKET_PRICE ? `The highest price is ${MAX_MARKET_PRICE.toLocaleString()}.`
    : quantity > MAX_MARKET_QUANTITY ? `One order can be for up to ${MAX_MARKET_QUANTITY.toLocaleString()}.`
    : side === 'sell' && quantity > held ? `You carry ${held.toLocaleString()}.`
    : side === 'buy' && total > scrip ? `You need ${total.toLocaleString()} scrip.`
    : null;
  return { each, quantity, most, total, problem };
}

export function orderOutlook(side: MarketSide, price: number, quantity: number, quote: MarketQuote | undefined): string {
  if (side === 'buy') {
    if (quote?.lowestSell == null || price < quote.lowestSell) return 'Nobody is selling at that price yet. Your order waits until somebody does.';
    return quantity > quote.sellVolume ? `${quote.sellVolume.toLocaleString()} can be bought now. The rest of your order waits.` : 'This can be bought now. If it costs less, you get the difference back.';
  }
  if (quote?.highestBuy == null || price > quote.highestBuy) return 'Nobody is buying at that price yet. Your order waits until somebody does.';
  return quantity > quote.buyVolume ? `${quote.buyVolume.toLocaleString()} can be sold now. The rest of your order waits.` : 'This can be sold now. If somebody pays more, you get it.';
}

export const isCollectable = (order: MarketOrder): boolean => order.uncollectedItems > 0 || order.uncollectedScrip > 0;

export function orderStatus(order: MarketOrder): string {
  const verb = order.side === 'buy' ? 'bought' : 'sold';
  const total = order.traded ? ` for ${order.traded.toLocaleString()}` : '';
  if (!order.open) return remainingQuantity(order) === 0 ? `All ${verb}${total}` : `Cancelled, ${order.filled.toLocaleString()} ${verb}`;
  return order.filled === 0 ? 'Waiting' : `${order.filled.toLocaleString()} ${verb}${total}`;
}
