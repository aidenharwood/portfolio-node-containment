import {
  countItem,
  CURRENCY_ITEM_ID,
  defaultMarketPrice,
  GAME_CONTENT,
  isTradable,
  MARKET_ORDER_LIMIT,
  type GuidePrice,
  type ItemDefinition,
  type MarketAccess,
  type MarketOrder,
  type MarketQuote,
  type MarketSide,
  type SelfState,
} from '@containment/shared';
import type { GameConnection } from '../net/gameConnection.ts';
import { itemIconUrl } from '../render/items/itemSprites.ts';
import { isCollectable, loweredPrice, orderOutlook, orderStatus, orderTerms, raisedPrice, steppedQuantity } from '../state/marketOrders.ts';
import type { WorldState } from '../state/worldState.ts';
import { h, replaceChildren } from '../ui/dom.ts';
import { attachItemTooltip, hideItemTooltip } from '../ui/itemTooltip.ts';
import { isCoarsePointer, primaryGesture } from '../ui/viewport.ts';
import type { MenuAction } from './contextMenu.ts';
import type { InventoryMode, InventoryModeSlot } from './inventoryMode.ts';
import { ItemFinder } from './itemFinder.ts';
import { preserveScroll } from './quantityActions.ts';

interface Ticket {
  readonly view: 'ticket';
  readonly item: ItemDefinition;
  readonly side: MarketSide;
  price: string;
  quantity: string;
}

type View = { readonly view: 'orders' } | { readonly view: 'find'; readonly side: MarketSide } | Ticket;

const ORDERS: View = { view: 'orders' };

const SIDE_LABELS: Readonly<Record<MarketSide, string>> = { buy: 'Buy', sell: 'Sell' };

const price = (value: number): HTMLElement => h('span', { className: 'shop-price' }, value.toLocaleString());

export class MarketWindow implements InventoryMode {
  readonly element = h('section', { className: 'market-window panel', hidden: true, role: 'dialog', ariaLabel: 'The Exchange' });
  private readonly connection: GameConnection;
  private readonly world: WorldState;
  private readonly modes: InventoryModeSlot;
  private readonly finder: ItemFinder;
  private readonly scrip = h('strong', { className: 'scrip-amount' });
  private readonly title = h('h3');
  private readonly backButton = h('button', { className: 'button ghost small', type: 'button', onclick: () => this.back() }, 'Back');
  private readonly desk = h('div', { className: 'market-desk' });
  private open = false;
  private access: MarketAccess = 'trade';
  private view: View = ORDERS;
  private orders: readonly MarketOrder[] = [];
  private quotes = new Map<string, MarketQuote>();
  private guides = new Map<string, GuidePrice>();
  private packSeen = '';
  private readonly unsubscribers: (() => void)[];

  constructor(connection: GameConnection, world: WorldState, modes: InventoryModeSlot) {
    this.connection = connection;
    this.world = world;
    this.modes = modes;
    this.finder = new ItemFinder((item) => this.write(item, this.view.view === 'find' ? this.view.side : 'buy'), () => this.back());
    this.element.append(
      h('header', { className: 'shop-header market-header' },
        this.backButton,
        this.title,
        h('span', { className: 'market-purse' }, 'Scrip ', this.scrip),
        h('button', { className: 'dialogue-close', type: 'button', ariaLabel: 'Close exchange', onclick: () => this.requestClose() }, '×'),
      ),
      this.finder.element,
      this.desk,
    );
    this.unsubscribers = [
      connection.on('market.opened', ({ access, guides }) => {
        this.guides = new Map(guides.map((guide) => [guide.itemId, guide]));
        this.show(access);
      }),
      connection.on('market.closed', () => this.hide()),
      connection.on('market.state', ({ orders, quotes }) => {
        this.orders = [...orders].reverse();
        this.quotes = new Map(quotes.map((quote) => [quote.itemId, quote]));
        this.render();
      }),
      world.on('selfChanged', () => {
        if (this.open && JSON.stringify(this.world.self?.inventory) !== this.packSeen) this.renderAll();
      }),
    ];
  }

  get isOpen(): boolean {
    return this.open;
  }

  get hint(): string {
    return `${primaryGesture()} an item to sell it`;
  }

  requestClose(): void {
    if (this.open) this.connection.send({ type: 'market.close' });
    this.hide();
  }

  back(): void {
    if (this.view.view === 'orders') this.requestClose();
    else this.turnTo(ORDERS);
  }

  dispose(): void {
    this.finder.dispose();
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
  }

  accepts(item: ItemDefinition): boolean {
    return isTradable(item);
  }

  primary(_slotIndex: number, item: ItemDefinition): void {
    this.write(item, 'sell');
  }

  actions(_slotIndex: number, item: ItemDefinition): MenuAction[] {
    return isTradable(item) ? [{ verb: 'Sell', subject: item.name, subjectTone: 'item', run: () => this.write(item, 'sell') }] : [];
  }

  private show(access: MarketAccess): void {
    this.open = true;
    this.access = access;
    this.element.hidden = false;
    if (access === 'trade') this.modes.enter(this);
    this.turnTo(ORDERS);
  }

  private hide(): void {
    this.open = false;
    this.element.hidden = true;
    this.modes.leave(this);
  }

  private write(item: ItemDefinition, side: MarketSide): void {
    if (!this.open || this.access !== 'trade' || !isTradable(item)) return;
    hideItemTooltip();
    const quantity = side === 'sell' && this.world.self ? Math.max(1, countItem(this.world.self.inventory, item.id)) : 1;
    this.turnTo({ view: 'ticket', item, side, price: String(this.guideOf(item)), quantity: String(quantity) });
  }

  private turnTo(view: View): void {
    this.view = view;
    hideItemTooltip();
    if (view.view === 'find') this.finder.open(view.side);
    this.renderAll();
    if (view.view === 'find' && !isCoarsePointer()) this.finder.focus();
  }

  private guideOf(item: ItemDefinition): number {
    return this.guides.get(item.id)?.price ?? defaultMarketPrice(item);
  }

  private goingRate(item: ItemDefinition): HTMLElement {
    const change = this.guides.get(item.id)?.change ?? 0;
    const words = `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change).toLocaleString()} since yesterday`;
    return h('span', {},
      change !== 0 && h('span', { className: `market-change-${change > 0 ? 'up' : 'down'}`, title: words, ariaLabel: words, role: 'img' }, `${change > 0 ? '▲' : '▼'}${Math.abs(change).toLocaleString()} `),
      price(this.guideOf(item)),
    );
  }

  private renderAll(): void {
    const self = this.world.self;
    if (!this.open || !self) return;
    this.packSeen = JSON.stringify(self.inventory);
    if (this.view.view === 'find') this.finder.update({ inventory: self.inventory, rate: (item) => this.goingRate(item) });
    this.render();
  }

  private render(): void {
    const self = this.world.self;
    if (!this.open || !self) return;
    this.scrip.textContent = countItem(self.inventory, CURRENCY_ITEM_ID).toLocaleString();
    const { view } = this;
    this.title.textContent = view.view === 'orders' ? 'The Exchange' : view.side === 'buy' ? 'Buy order' : 'Sell order';
    this.backButton.hidden = view.view === 'orders';
    this.finder.element.hidden = view.view !== 'find';
    this.desk.hidden = view.view === 'find';
    if (view.view === 'find') return;
    const active = document.activeElement;
    const typing = active instanceof HTMLInputElement && this.desk.contains(active) ? { key: active.dataset.focusKey, start: active.selectionStart, end: active.selectionEnd } : null;
    preserveScroll(this.desk, ['.market-orders'], () => replaceChildren(this.desk, ...(view.view === 'ticket' ? this.renderTicket(view, self) : this.renderOrders())));
    if (!typing?.key) return;
    const input = this.desk.querySelector<HTMLInputElement>(`[data-focus-key="${typing.key}"]`);
    input?.focus();
    input?.setSelectionRange(typing.start, typing.end);
  }

  private picture(item: ItemDefinition | undefined): HTMLElement {
    const picture = h('span', { className: 'finder-picture' }, item && h('img', { src: itemIconUrl(item), alt: '' }));
    if (item) attachItemTooltip(picture, () => item);
    return picture;
  }

  private renderOrders(): HTMLElement[] {
    const full = this.orders.length >= MARKET_ORDER_LIMIT;
    const start = (side: MarketSide) =>
      h('button', { className: `button market-start ${side}`, type: 'button', disabled: full, title: full ? 'Collect or cancel an order first' : '', onclick: () => this.turnTo({ view: 'find', side }) }, SIDE_LABELS[side]);
    return [
      ...(this.access === 'trade' ? [h('div', { className: 'market-starts' }, start('buy'), start('sell'))] : []),
      h('header', { className: 'market-desk-head' },
        h('h4', {}, 'My orders'),
        h('span', { className: 'tab-hint' }, `${this.orders.length} of ${MARKET_ORDER_LIMIT}${full ? ' · full' : ''}`),
        h('button', { className: 'button small', type: 'button', disabled: !this.orders.some(isCollectable), onclick: () => this.connection.send({ type: 'market.collect', orderId: null }) }, 'Collect all'),
      ),
      this.orders.length > 0
        ? h('ul', { className: 'market-orders' }, ...this.orders.map((order) => this.renderOrder(order)))
        : h('p', { className: 'tab-hint market-none' }, this.access === 'collect'
          ? 'You have no orders. Place one at an exchange desk.'
          : 'You have no orders. Buy or sell anything at a price you choose. The order waits here until somebody takes it, even while you are away.'),
    ];
  }

  private renderOrder(order: MarketOrder): HTMLElement {
    const item = GAME_CONTENT.items.get(order.itemId);
    const name = item?.name ?? 'Discontinued stock';
    const waiting = [
      order.uncollectedItems > 0 && `${order.uncollectedItems.toLocaleString()} × ${name}`,
      order.uncollectedScrip > 0 && `${order.uncollectedScrip.toLocaleString()} scrip`,
    ].filter(Boolean).join(' and ');
    return h('li', { className: `market-order ${order.side}` },
      this.picture(item),
      h('div', { className: 'market-order-text' },
        h('strong', {}, h('span', { className: 'market-side-name' }, SIDE_LABELS[order.side]), ` ${order.quantity.toLocaleString()} × ${name}`),
        h('span', { className: 'tab-hint' }, price(order.price), ` each · ${orderStatus(order)}`),
      ),
      h('div', { className: 'market-order-actions' },
        waiting && h('button', { className: 'button small', type: 'button', title: waiting, ariaLabel: `Collect ${waiting}`, onclick: () => this.connection.send({ type: 'market.collect', orderId: order.id }) }, 'Collect'),
        order.open && h('button', { className: 'button ghost small', type: 'button', onclick: () => this.connection.send({ type: 'market.cancel', orderId: order.id }) }, 'Cancel'),
      ),
      h('span', { className: 'market-progress', role: 'progressbar', ariaLabel: `${order.filled} of ${order.quantity} done`, ariaValueNow: String(order.filled), ariaValueMin: '0', ariaValueMax: String(order.quantity) },
        h('span', { style: { width: `${(order.filled / order.quantity) * 100}%` } }),
      ),
    );
  }

  private place(ticket: Ticket, self: SelfState): void {
    const { each, quantity, problem } = orderTerms(ticket.side, ticket.item, ticket, self.inventory, this.orders.length);
    if (problem) return;
    this.connection.send({ type: 'market.place', side: ticket.side, itemId: ticket.item.id, price: each, quantity });
    this.turnTo(ORDERS);
  }

  private renderTicket(ticket: Ticket, self: SelfState): HTMLElement[] {
    const { item, side } = ticket;
    const { each, quantity, most, total, problem } = orderTerms(side, item, ticket, self.inventory, this.orders.length);
    const change = (next: Partial<Pick<Ticket, 'price' | 'quantity'>>) => () => {
      Object.assign(ticket, next);
      this.render();
    };
    const nudge = (label: string, name: string, next: Partial<Pick<Ticket, 'price' | 'quantity'>>) => h('button', { className: 'button ghost small', type: 'button', ariaLabel: name, title: name, onclick: change(next) }, label);
    const field = (key: 'price' | 'quantity', label: string, reset: HTMLElement, less: number, more: number) => {
      const input = h('input', {
        className: 'field-input',
        type: 'text',
        autocomplete: 'off',
        value: ticket[key],
        ariaLabel: label,
        dataset: { focusKey: key },
        oninput: () => change({ [key]: input.value })(),
        onkeydown: (event: KeyboardEvent) => {
          event.stopPropagation();
          if (event.key === 'Escape') this.back();
          if (event.key === 'Enter') this.place(ticket, self);
        },
      });
      return h('div', { className: 'market-field' },
        h('span', { className: 'market-field-head' }, h('span', { className: 'field-label' }, label), reset),
        h('div', { className: 'market-amount' }, nudge('−', `Lower the ${key}`, { [key]: String(less) }), input, nudge('+', `Raise the ${key}`, { [key]: String(more) })),
      );
    };
    const link = (label: string, name: string, next: Partial<Pick<Ticket, 'price' | 'quantity'>>) => h('button', { className: 'market-link', type: 'button', ariaLabel: name, title: name, onclick: change(next) }, label);
    return [
      h('div', { className: 'market-subject' },
        this.picture(item),
        h('div', {}, h('strong', {}, item.name), h('p', { className: 'tab-hint' }, item.examine)),
        h('button', { className: 'market-link', type: 'button', onclick: () => this.turnTo({ view: 'find', side }) }, 'Change'),
      ),
      h('div', { className: 'market-fields' },
        field('quantity', 'Quantity', link('Max', side === 'sell' ? 'Everything you carry' : 'As many as you can afford', { quantity: String(Math.max(1, most)) }), steppedQuantity(quantity, -1, Number.MAX_SAFE_INTEGER), steppedQuantity(quantity, 1, side === 'sell' ? most : Number.MAX_SAFE_INTEGER)),
        field('price', 'Price each', link(`Going rate ${this.guideOf(item).toLocaleString()}`, 'Use the going rate', { price: String(this.guideOf(item)) }), loweredPrice(each), raisedPrice(each)),
      ),
      h('p', { className: problem ? 'market-problem' : 'tab-hint' }, problem ?? orderOutlook(side, each, quantity, this.quotes.get(item.id))),
      h('footer', { className: 'market-place' },
        h('span', {}, 'Total ', price(Number.isFinite(total) ? total : 0)),
        h('button', { className: 'button primary', type: 'button', disabled: problem !== null, onclick: () => this.place(ticket, self) }, `Place ${side} order`),
      ),
    ];
  }
}
