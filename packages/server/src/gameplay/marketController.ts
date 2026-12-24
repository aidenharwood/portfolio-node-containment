import { randomUUID } from 'node:crypto';
import {
  cancelOrder,
  collectOrder,
  defaultMarketPrice,
  guidePriceOn,
  isSettled,
  marketDay,
  marketQuotes,
  matchOrder,
  mergeStacks,
  placeOrder,
  settleGuide,
  tradeOnGuide,
  withCurrentItem,
  withSlots,
  type CharacterId,
  type GameContent,
  type GuidePrice,
  type GuideRecord,
  type ItemId,
  type MarketAccess,
  type MarketFill,
  type MarketMatch,
  type MarketOrder,
  type MarketOrderId,
  type MarketOrderRequest,
} from '@containment/shared';
import type { Player } from '../world/player.ts';
import type { EffectHost } from './effectRunner.ts';

export interface MarketStore {
  load(): MarketOrder[];
  save(order: MarketOrder): void;
  remove(orderId: MarketOrderId): void;
  loadGuides(): GuideRecord[];
  saveGuide(guide: GuideRecord): void;
  sharesAccount(left: CharacterId, right: CharacterId): boolean;
}

export const createMemoryMarketStore = (): MarketStore => ({ load: () => [], save: () => {}, remove: () => {}, loadGuides: () => [], saveGuide: () => {}, sharesAccount: () => false });

export class MarketController {
  private readonly content: GameContent;
  private readonly host: EffectHost;
  private readonly store: MarketStore;
  private readonly onlinePlayer: (characterId: CharacterId) => Player | undefined;
  private readonly now: () => number;
  private readonly guides = new Map<ItemId, GuideRecord>();
  private readonly orders = new Map<MarketOrderId, MarketOrder>();
  private readonly browsing = new Map<Player, MarketAccess>();
  private nextSequence: number;

  constructor(
    content: GameContent,
    host: EffectHost,
    store: MarketStore,
    onlinePlayer: (characterId: CharacterId) => Player | undefined,
    now: () => number,
  ) {
    this.content = content;
    this.host = host;
    this.store = store;
    this.onlinePlayer = onlinePlayer;
    this.now = now;
    for (const guide of store.loadGuides()) {
      const itemId = content.renamedItems?.get(guide.itemId) ?? guide.itemId;
      if (content.items.has(itemId)) this.guides.set(itemId, { ...guide, itemId });
    }
    const saved = store.load();
    for (const slotted of withSlots(saved)) {
      const order = withCurrentItem(slotted, content.renamedItems);
      this.orders.set(order.id, order);
      if (!saved.includes(order)) store.save(order);
    }
    this.nextSequence = Math.max(0, ...[...this.orders.values()].map((order) => order.sequence)) + 1;
  }

  open(player: Player, access: MarketAccess): void {
    this.browsing.set(player, access);
    player.send({ type: 'market.opened', access, guides: this.guidePrices() });
    this.sendState(player);
  }

  close(player: Player): void {
    if (!this.browsing.delete(player)) return;
    player.send({ type: 'market.closed' });
  }

  forget(player: Player): void {
    this.browsing.delete(player);
  }

  isOpen(player: Player): boolean {
    return this.browsing.has(player);
  }

  ordersOf(characterId: CharacterId): MarketOrder[] {
    return [...this.orders.values()].filter((order) => order.ownerId === characterId).sort((left, right) => left.slot - right.slot);
  }

  removeOwner(characterId: CharacterId): void {
    for (const order of this.ordersOf(characterId)) this.delete(order.id);
    this.broadcastState();
  }

  place(player: Player, request: MarketOrderRequest): void {
    if (this.browsing.get(player) !== 'trade') return;
    const placed = placeOrder(player.record.inventory, this.content.items, this.ordersOf(player.record.id), request, {
      id: randomUUID(),
      ownerId: player.record.id,
      sequence: this.nextSequence,
    });
    if (!placed.ok) {
      this.host.notify(player, 'warning', placed.error);
      return;
    }
    this.nextSequence++;
    player.update({ inventory: placed.value.inventory });
    this.host.raiseQuestEvent(player, { type: 'loadoutChanged' });

    const match = matchOrder([...this.orders.values()], placed.value.order);
    for (const order of match.changed) this.put(order);
    this.followTrades(match);
    const item = this.content.items.get(request.itemId)?.name ?? request.itemId;
    const filledNow = match.fills.reduce((total, fill) => total + fill.quantity, 0);
    player.send({
      type: 'chat.message',
      channel: 'system',
      text: `Offered to ${request.side} ${request.quantity} × ${item} at ${request.price.toLocaleString()} scrip each${filledNow > 0 ? `. ${filledNow} traded straight away.` : '.'}`,
    });
    this.announceFills(player, match.fills);
    this.broadcastState();
  }

  cancel(player: Player, orderId: MarketOrderId): void {
    const order = this.ownedOrder(player, orderId);
    if (!order) return;
    const cancelled = cancelOrder(order);
    if (!cancelled.ok) {
      this.host.notify(player, 'warning', cancelled.error);
      return;
    }
    this.put(cancelled.value);
    this.collectInto(player, cancelled.value);
    this.broadcastState();
  }

  collect(player: Player, orderId: MarketOrderId | null): void {
    if (!this.browsing.has(player)) return;
    const targets = orderId === null ? this.ordersOf(player.record.id) : [this.ownedOrder(player, orderId)].filter((order) => order !== null);
    const collectable = targets.filter((order) => order.uncollectedItems > 0 || order.uncollectedScrip > 0);
    if (collectable.length === 0) {
      this.host.notify(player, 'info', 'There is nothing waiting to be collected.');
      return;
    }
    for (const order of collectable) this.collectInto(player, order);
    this.sendState(player);
  }

  private guidePrices(): GuidePrice[] {
    const today = marketDay(this.now());
    const prices: GuidePrice[] = [];
    for (const guide of this.guides.values()) {
      const settled = settleGuide(guide, today);
      if (settled !== guide) this.keepGuide(settled);
      const shown = guidePriceOn(settled, today);
      const item = this.content.items.get(guide.itemId);
      if (item && (shown.price !== defaultMarketPrice(item) || shown.change !== 0)) prices.push(shown);
    }
    return prices;
  }

  private followTrades({ fills, changed }: MarketMatch): void {
    const owners = new Map(changed.map(({ id, ownerId }) => [id, ownerId]));
    for (const { itemId, price, quantity, buyOrderId, sellOrderId } of fills) {
      const item = this.content.items.get(itemId);
      const buyer = owners.get(buyOrderId);
      const seller = owners.get(sellOrderId);
      if (!item || !buyer || !seller || this.store.sharesAccount(buyer, seller)) continue;
      this.keepGuide(tradeOnGuide(this.guides.get(itemId), item, [price, quantity], marketDay(this.now())));
    }
  }

  private keepGuide(guide: GuideRecord): void {
    this.guides.set(guide.itemId, guide);
    this.store.saveGuide(guide);
  }

  private withoutUnknownItems(player: Player, order: MarketOrder): MarketOrder {
    if (order.uncollectedItems === 0 || this.content.items.has(order.itemId)) return order;
    player.update({ setAside: mergeStacks([...(player.record.setAside ?? []), { itemId: order.itemId, quantity: order.uncollectedItems }]) });
    return { ...order, uncollectedItems: 0 };
  }

  private collectInto(player: Player, waiting: MarketOrder): void {
    const order = this.withoutUnknownItems(player, waiting);
    if (order !== waiting) this.put(order);
    const collected = collectOrder(player.record.inventory, this.content.items, order);
    if (!collected.ok) {
      if (order.uncollectedItems > 0 || order.uncollectedScrip > 0) this.host.notify(player, 'warning', collected.error);
      this.sendState(player);
      return;
    }
    player.update({ inventory: collected.value.inventory });
    this.put(collected.value.order);
    this.host.raiseQuestEvent(player, { type: 'loadoutChanged' });
    if (collected.value.order.uncollectedItems > 0 || collected.value.order.uncollectedScrip > 0) {
      this.host.notify(player, 'warning', 'Your pack is full. The rest is waiting at the exchange.');
    }
  }

  private ownedOrder(player: Player, orderId: MarketOrderId): MarketOrder | null {
    if (!this.browsing.has(player)) return null;
    const order = this.orders.get(orderId);
    return order && order.ownerId === player.record.id ? order : null;
  }

  private put(order: MarketOrder): void {
    if (isSettled(order)) {
      this.delete(order.id);
      return;
    }
    this.orders.set(order.id, order);
    this.store.save(order);
  }

  private delete(orderId: MarketOrderId): void {
    this.orders.delete(orderId);
    this.store.remove(orderId);
  }

  private announceFills(taker: Player, fills: readonly MarketFill[]): void {
    const notified = new Set<CharacterId>([taker.record.id]);
    for (const fill of fills) {
      for (const orderId of [fill.buyOrderId, fill.sellOrderId]) {
        const order = this.orders.get(orderId);
        if (!order || notified.has(order.ownerId)) continue;
        const owner = this.onlinePlayer(order.ownerId);
        if (!owner) continue;
        notified.add(order.ownerId);
        const item = this.content.items.get(order.itemId)?.name ?? order.itemId;
        this.host.notify(owner, 'info', `Your offer to ${order.side} ${item} has traded: ${order.filled.toLocaleString()} of ${order.quantity.toLocaleString()}. Collect at the exchange.`);
      }
    }
  }

  private broadcastState(): void {
    for (const player of this.browsing.keys()) this.sendState(player);
  }

  private sendState(player: Player): void {
    if (!this.browsing.has(player)) return;
    player.send({ type: 'market.state', orders: this.ordersOf(player.record.id), quotes: marketQuotes([...this.orders.values()].filter((order) => order.ownerId !== player.record.id)) });
  }
}
