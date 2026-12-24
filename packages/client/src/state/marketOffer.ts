import { defaultMarketPrice, type ItemDefinition, type MarketQuote, type MarketSide } from '@containment/shared';

export const openingPrice = (side: MarketSide, item: ItemDefinition, quote: MarketQuote | undefined): number =>
  side === 'buy' ? quote?.lowestSell ?? defaultMarketPrice(item) : Math.max(defaultMarketPrice(item), quote?.highestBuy ?? 0);

export interface OfferOutlook {
  readonly now: boolean;
  readonly text: string;
}

export function offerOutlook(side: MarketSide, price: number, quantity: number, quote: MarketQuote | undefined): OfferOutlook {
  if (side === 'buy') {
    if (quote?.lowestSell == null) return { now: false, text: 'Nobody is selling this yet. Your offer waits here, with the scrip set aside, until somebody does.' };
    if (price < quote.lowestSell) return { now: false, text: `The cheapest on sale is ${quote.lowestSell.toLocaleString()}. Your offer waits here, with the scrip set aside, until somebody takes it.` };
    if (quantity > quote.sellVolume) return { now: true, text: `Only ${quote.sellVolume.toLocaleString()} on sale. The rest of your offer waits here.` };
    return { now: true, text: 'Bought from the cheapest seller first. Anything left over waits here as an offer.' };
  }
  if (quote?.highestBuy == null) return { now: false, text: 'Nobody wants this yet. It waits here until somebody buys it, even while you are away.' };
  if (price > quote.highestBuy) return { now: false, text: `The best offer is ${quote.highestBuy.toLocaleString()}. Yours waits here until somebody pays more, even while you are away.` };
  if (quantity > quote.buyVolume) return { now: true, text: `Buyers want ${quote.buyVolume.toLocaleString()}. The rest waits here.` };
  return { now: true, text: 'Sold to the best offer first. Anything left over waits here.' };
}
