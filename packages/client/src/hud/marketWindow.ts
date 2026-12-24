import {
  countItem,
  CURRENCY_ITEM_ID,
  defaultMarketPrice,
  GAME_CONTENT,
  isTradable,
  MARKET_ORDER_LIMIT,
  MAX_MARKET_PRICE,
  MAX_MARKET_QUANTITY,
  openSlot,
  tradableItems,
  type GuidePrice,
  type ItemDefinition,
  type MarketAccess,
  type MarketOrder,
  type MarketOrderId,
  type MarketQuote,
  type MarketSide,
  type SelfState,
} from '@containment/shared';
import type { GameConnection } from '../net/gameConnection.ts';
import { itemIconUrl } from '../render/items/itemSprites.ts';
import { isCollectable, loweredPrice, offerOutlook, offerProgress, offerSlots, offerState, parseAmount, raisedPrice, steppedPrice, steppedQuantity } from '../state/marketOffer.ts';
import type { WorldState } from '../state/worldState.ts';
import { h, replaceChildren } from '../ui/dom.ts';
import { attachItemTooltip, hideItemTooltip } from '../ui/itemTooltip.ts';
import { primaryGesture } from '../ui/viewport.ts';
import type { MenuAction } from './contextMenu.ts';
import type { InventoryMode, InventoryModeSlot } from './inventoryMode.ts';
import { preserveScroll } from './quantityActions.ts';

interface Draft {
  readonly view: 'offer';
  readonly slot: number;
  readonly side: MarketSide;
  item: ItemDefinition | null;
  price: string;
  quantity: string;
}

interface Terms {
  readonly each: number;
  readonly quantity: number;
  readonly most: number;
  readonly total: number;
  readonly problem: string | null;
}

type View = { readonly view: 'slots' } | Draft | { readonly view: 'status'; readonly orderId: MarketOrderId };

const SLOTS_VIEW: View = { view: 'slots' };
const SCROLLING = ['.market-results', '.market-body'] as const;
const TRADABLE = tradableItems(GAME_CONTENT.items).sort((left, right) => left.name.localeCompare(right.name));
const RESULT_LIMIT = 40;
const SIDE_LABELS: Readonly<Record<MarketSide, string>> = { buy: 'Buy', sell: 'Sell' };
const SCRIP = GAME_CONTENT.items.get(CURRENCY_ITEM_ID);

const compact = (count: number): string => (count >= 10_000_000 ? `${Math.floor(count / 1_000_000)}M` : count >= 100_000 ? `${Math.floor(count / 1_000)}K` : count.toLocaleString());

const price = (value: number): HTMLElement => h('span', { className: 'shop-price' }, value.toLocaleString());

export class MarketWindow implements InventoryMode {
  readonly element = h('section', { className: 'market-window panel', hidden: true, role: 'dialog', ariaLabel: 'The Exchange' });
  private readonly connection: GameConnection;
  private readonly world: WorldState;
  private readonly modes: InventoryModeSlot;
  private open = false;
  private access: MarketAccess = 'trade';
  private view: View = SLOTS_VIEW;
  private orders: readonly MarketOrder[] = [];
  private quotes = new Map<string, MarketQuote>();
  private guides = new Map<string, GuidePrice>();
  private search = '';
  private message = '';
  private packSeen = '';
  private readonly unsubscribers: (() => void)[];

  constructor(connection: GameConnection, world: WorldState, modes: InventoryModeSlot) {
    this.connection = connection;
    this.world = world;
    this.modes = modes;
    this.unsubscribers = [
      connection.on('market.opened', ({ access, guides }) => {
        this.guides = new Map(guides.map((guide) => [guide.itemId, guide]));
        this.show(access);
      }),
      connection.on('market.closed', () => this.hide()),
      connection.on('market.state', ({ orders, quotes }) => {
        this.orders = orders;
        this.quotes = new Map(quotes.map((quote) => [quote.itemId, quote]));
        this.render();
      }),
      world.on('selfChanged', () => {
        if (JSON.stringify(this.world.self?.inventory) !== this.packSeen) this.render();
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
    if (this.view.view === 'slots') this.requestClose();
    else this.turnTo(SLOTS_VIEW);
  }

  dispose(): void {
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
  }

  accepts(item: ItemDefinition): boolean {
    return isTradable(item);
  }

  primary(_slotIndex: number, item: ItemDefinition): void {
    this.offerToSell(item);
  }

  actions(_slotIndex: number, item: ItemDefinition): MenuAction[] {
    return isTradable(item) ? [{ verb: 'Offer', subject: item.name, subjectTone: 'item', run: () => this.offerToSell(item) }] : [];
  }

  private show(access: MarketAccess): void {
    this.open = true;
    this.access = access;
    this.element.hidden = false;
    if (access === 'trade') this.modes.enter(this);
    this.turnTo(SLOTS_VIEW);
  }

  private hide(): void {
    this.open = false;
    this.element.hidden = true;
    this.modes.leave(this);
  }

  private turnTo(view: View, message = ''): void {
    this.view = view;
    this.message = message;
    this.search = '';
    hideItemTooltip();
    this.render();
    if (view.view === 'offer' && view.side === 'buy' && !view.item) this.element.querySelector<HTMLInputElement>('[data-focus-key="search"]')?.focus();
  }

  private startOffer(side: MarketSide, slot: number): void {
    this.turnTo({ view: 'offer', side, slot, item: null, price: '', quantity: '1' });
  }

  private offerToSell(item: ItemDefinition): void {
    if (!this.open || this.access !== 'trade' || !isTradable(item)) return;
    const slot = this.view.view === 'offer' ? this.view.slot : openSlot(this.orders);
    if (slot === undefined) {
      this.turnTo(SLOTS_VIEW, 'All your slots are in use. Collect or abort an offer first.');
      return;
    }
    this.turnTo({ view: 'offer', side: 'sell', slot, item: null, price: '', quantity: '1' });
    if (this.view.view === 'offer') this.choose(this.view, item);
  }

  private choose(draft: Draft, item: ItemDefinition): void {
    draft.item = item;
    draft.price = String(this.guideOf(item));
    draft.quantity = draft.side === 'sell' && this.world.self ? String(Math.min(MAX_MARKET_QUANTITY, Math.max(1, countItem(this.world.self.inventory, item.id)))) : '1';
    hideItemTooltip();
    this.render();
  }

  private render(): void {
    const self = this.world.self;
    if (!this.open || !self) return;
    this.packSeen = JSON.stringify(self.inventory);
    const active = document.activeElement;
    const focused = active instanceof HTMLInputElement && this.element.contains(active) ? { key: active.dataset.focusKey, start: active.selectionStart, end: active.selectionEnd } : null;
    const { view } = this;
    const order = view.view === 'status' ? this.orders.find(({ id }) => id === view.orderId) : undefined;
    if (view.view === 'status' && !order) this.view = SLOTS_VIEW;
    const [title, body] = order ? [`${SIDE_LABELS[order.side]} offer`, this.renderStatus(order)]
      : view.view === 'offer' ? [`${SIDE_LABELS[view.side]} offer`, this.renderDraft(view, self)]
      : [this.access === 'collect' ? 'Exchange collection' : 'The Exchange', this.renderSlots()];
    preserveScroll(this.element, SCROLLING, () =>
      replaceChildren(
        this.element,
        h('header', { className: 'shop-header market-header' },
          this.view.view !== 'slots' && h('button', { className: 'button ghost small market-back', type: 'button', onclick: () => this.turnTo(SLOTS_VIEW) }, '‹ Back'),
          h('h3', {}, title),
          h('button', { className: 'dialogue-close', type: 'button', ariaLabel: 'Close exchange', onclick: () => this.requestClose() }, '×'),
        ),
        body,
        this.renderFooter(self),
      ),
    );
    if (focused?.key) {
      const input = this.element.querySelector<HTMLInputElement>(`[data-focus-key="${focused.key}"]`);
      input?.focus();
      input?.setSelectionRange(focused.start, focused.end);
    }
  }

  private renderFooter(self: SelfState): HTMLElement {
    const { view } = this;
    if (view.view === 'offer' && view.item) {
      const { total, problem } = this.termsOf(view, view.item, self);
      return h('footer', { className: 'shop-footer' },
        h('span', { className: 'market-total' }, 'Total ', price(Number.isFinite(total) ? total : 0)),
        h('button', { className: 'button primary', type: 'button', disabled: problem !== null, onclick: () => this.confirm() }, 'Confirm offer'),
      );
    }
    return h('footer', { className: 'shop-footer' },
      h('span', {}, 'Scrip ', h('strong', { className: 'scrip-amount' }, countItem(self.inventory, CURRENCY_ITEM_ID).toLocaleString())),
      view.view === 'slots' && h('button', {
        className: 'button small',
        type: 'button',
        disabled: !this.orders.some(isCollectable),
        onclick: () => this.connection.send({ type: 'market.collect', orderId: null }),
      }, 'Collect all'),
    );
  }

  private termsOf(draft: Draft, item: ItemDefinition, self: SelfState): Terms {
    const { side } = draft;
    const each = parseAmount(draft.price);
    const quantity = parseAmount(draft.quantity);
    const carried = countItem(self.inventory, item.id);
    const most = side === 'sell' ? Math.min(carried, MAX_MARKET_QUANTITY) : MAX_MARKET_QUANTITY;
    const total = each * quantity;
    const problem =
      side === 'sell' && carried < 1 ? 'You are not carrying any.'
      : !(quantity >= 1) ? 'Enter how many.'
      : quantity > most ? (side === 'sell' ? `You carry ${carried.toLocaleString()}.` : `You can offer for ${MAX_MARKET_QUANTITY.toLocaleString()} at once.`)
      : !(each >= 1) ? 'Enter a price of at least 1.'
      : each > MAX_MARKET_PRICE ? `The highest price is ${MAX_MARKET_PRICE.toLocaleString()}.`
      : side === 'buy' && total > countItem(self.inventory, CURRENCY_ITEM_ID) ? `You need ${total.toLocaleString()} scrip.`
      : null;
    return { each, quantity, most, total, problem };
  }

  private confirm(): void {
    const { view } = this;
    const self = this.world.self;
    if (view.view !== 'offer' || !view.item || !self) return;
    const { each, quantity, problem } = this.termsOf(view, view.item, self);
    if (problem) return;
    this.connection.send({ type: 'market.place', side: view.side, itemId: view.item.id, price: each, quantity, slot: view.slot });
    this.turnTo(SLOTS_VIEW);
  }

  private input(key: 'search' | 'price' | 'quantity', value: string, label: string, change: (text: string) => void): HTMLInputElement {
    const input = h('input', {
      className: 'field-input',
      type: 'text',
      inputMode: key === 'search' ? 'search' : 'text',
      autocomplete: 'off',
      value,
      ariaLabel: label,
      placeholder: key === 'search' ? label : '',
      dataset: { focusKey: key },
      oninput: () => {
        change(input.value);
        this.render();
      },
      onkeydown: (event: KeyboardEvent) => {
        event.stopPropagation();
        if (event.key === 'Escape') this.back();
        if (event.key === 'Enter') this.confirm();
      },
    });
    return input;
  }

  private itemIcon(item: ItemDefinition | undefined, count: number): HTMLElement {
    const icon = h('span', { className: `market-icon inventory-slot filled rarity-${item?.rarity ?? 'standard'}` },
      item && h('img', { src: itemIconUrl(item), alt: '' }),
      count > 1 && h('span', { className: 'stack-count' }, compact(count)),
    );
    if (item) attachItemTooltip(icon, () => item);
    return icon;
  }

  private progress(order: MarketOrder): HTMLElement {
    return h('span', { className: `market-progress ${offerState(order)}`, role: 'progressbar', ariaValueNow: String(order.filled), ariaValueMin: '0', ariaValueMax: String(order.quantity) },
      h('span', { style: { width: `${order.open ? (order.filled / order.quantity) * 100 : 100}%` } }),
    );
  }

  private renderSlots(): HTMLElement {
    return h('div', { className: 'market-body' },
      h('p', { className: this.message ? 'market-problem' : 'tab-hint' }, this.message || (this.access === 'collect'
        ? 'Collect from your offers here. New ones start at a desk.'
        : `Pick an empty slot to buy or sell, or ${primaryGesture().toLowerCase()} something in your pack to sell it.`)),
      h('div', { className: 'market-slots' }, ...offerSlots(this.orders).map((order, slot) => (order ? this.renderOrder(order) : this.renderEmpty(slot)))),
    );
  }

  private renderEmpty(slot: number): HTMLElement {
    const start = (side: MarketSide) =>
      h('button', { className: `button small market-start ${side}`, type: 'button', ariaLabel: `${SIDE_LABELS[side]} in slot ${slot + 1}`, onclick: () => this.startOffer(side, slot) }, SIDE_LABELS[side]);
    return h('div', { className: 'market-slot empty' },
      h('span', { className: 'market-slot-title' }, 'Empty'),
      this.access === 'trade' && h('span', { className: 'market-starts' }, start('buy'), start('sell')),
    );
  }

  private renderOrder(order: MarketOrder): HTMLElement {
    const item = GAME_CONTENT.items.get(order.itemId);
    const name = item?.name ?? 'Discontinued stock';
    const ready = isCollectable(order);
    return h('button', {
      className: `market-slot ${order.side}${ready ? ' ready' : ''}`,
      type: 'button',
      ariaLabel: `${SIDE_LABELS[order.side]} ${order.quantity} ${name}, ${order.filled} done${ready ? ', ready to collect' : ''}`,
      onclick: () => this.turnTo({ view: 'status', orderId: order.id }),
    },
      h('span', { className: 'market-slot-title' }, SIDE_LABELS[order.side], ready && h('span', { className: 'market-ready' }, 'Collect')),
      h('span', { className: 'market-slot-item' }, this.itemIcon(item, order.quantity), h('span', { className: 'market-slot-name' }, name)),
      this.progress(order),
      h('span', { className: 'market-slot-price' }, price(order.price)),
    );
  }

  private guideOf(item: ItemDefinition): number {
    return this.guides.get(item.id)?.price ?? defaultMarketPrice(item);
  }

  private renderGuide(item: ItemDefinition): HTMLElement {
    const change = this.guides.get(item.id)?.change ?? 0;
    const words = `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change).toLocaleString()} since yesterday`;
    return h('span', {}, 'Guide price ', price(this.guideOf(item)),
      change !== 0 && h('span', { className: `market-change-${change > 0 ? 'up' : 'down'}`, title: words, ariaLabel: words, role: 'img' }, ` ${change > 0 ? '▲' : '▼'} ${Math.abs(change).toLocaleString()}`),
    );
  }

  private renderItem(item: ItemDefinition | undefined, count: number, ...facts: (HTMLElement | false)[]): HTMLElement {
    return h('div', { className: 'market-item' },
      this.itemIcon(item, count),
      h('div', {},
        h('h4', {}, item?.name ?? 'Discontinued stock'),
        h('p', { className: 'tab-hint' }, item?.examine ?? ''),
        h('p', { className: 'market-facts' }, ...facts),
      ),
    );
  }

  private renderStatus(order: MarketOrder): HTMLElement {
    const item = GAME_CONTENT.items.get(order.itemId);
    const collect = () => this.connection.send({ type: 'market.collect', orderId: order.id });
    const box = (held: ItemDefinition | undefined, count: number, name: string) =>
      h('button', { className: `market-box${count > 0 ? ' ready' : ''}`, type: 'button', disabled: count < 1, ariaLabel: count > 0 ? `Collect ${count} ${name}` : `No ${name} to collect`, onclick: collect },
        count > 0 && this.itemIcon(held, count),
      );
    const state = offerState(order);
    return h('div', { className: 'market-body market-status' },
      this.renderItem(item, order.quantity,
        h('span', {}, price(order.price), ' each'),
        h('span', {}, price(order.price * order.quantity), ' in total'),
        item !== undefined && this.renderGuide(item),
      ),
      h('div', { className: 'market-bar' },
        this.progress(order),
        order.open && h('button', { className: 'button ghost small', type: 'button', onclick: () => this.connection.send({ type: 'market.cancel', orderId: order.id }) }, 'Abort'),
      ),
      h('p', {}, offerProgress(order), state === 'done' ? ' The offer is complete.' : state === 'aborted' ? ' The offer was aborted.' : ''),
      h('div', { className: 'market-boxes' },
        h('p', { className: 'tab-hint' }, isCollectable(order) ? `${primaryGesture()} a box to collect.` : 'What you are owed appears here.'),
        box(item, order.uncollectedItems, item?.name ?? 'items'),
        box(SCRIP, order.uncollectedScrip, 'scrip'),
      ),
    );
  }

  private renderDraft(draft: Draft, self: SelfState): HTMLElement {
    if (!draft.item) return draft.side === 'buy' ? this.renderSearch(draft) : this.renderPack(draft, self);
    return this.renderTerms(draft, draft.item, self);
  }

  private renderSearch(draft: Draft): HTMLElement {
    const term = this.search.trim().toLowerCase();
    const onSale = (item: ItemDefinition): boolean => this.quotes.get(item.id)?.lowestSell != null;
    const matches = TRADABLE.filter((item) => (term ? item.name.toLowerCase().includes(term) : onSale(item)));
    const heading = term ? (matches.length === 0 ? 'Nothing has that name.' : matches.length > RESULT_LIMIT ? `Showing ${RESULT_LIMIT} of ${matches.length}. Keep typing.` : '')
      : matches.length > 0 ? 'On sale right now' : 'Type the name of anything you want to buy.';
    return h('div', { className: 'market-body market-choose' },
      this.input('search', this.search, 'What would you like to buy?', (text) => {
        this.search = text;
      }),
      heading && h('p', { className: 'tab-hint' }, heading),
      h('div', { className: 'market-results' },
        ...matches.slice(0, RESULT_LIMIT).map((item) => {
          const cheapest = this.quotes.get(item.id)?.lowestSell;
          const result = h('button', { className: `market-result rarity-${item.rarity}`, type: 'button', onclick: () => this.choose(draft, item) },
            h('img', { src: itemIconUrl(item), alt: '' }),
            h('span', {}, item.name),
            cheapest != null && price(cheapest),
          );
          attachItemTooltip(result, () => item);
          return result;
        }),
      ),
    );
  }

  private renderPack(draft: Draft, self: SelfState): HTMLElement {
    const carried = new Set(self.inventory.flatMap((stack) => {
      const item = stack ? GAME_CONTENT.items.get(stack.itemId) : undefined;
      return item && isTradable(item) ? [item] : [];
    }));
    return h('div', { className: 'market-body market-choose' },
      h('p', { className: 'tab-hint' }, carried.size > 0 ? 'What would you like to sell?' : 'Nothing in your pack can be sold here.'),
      h('div', { className: 'market-results' },
        ...[...carried].map((item) => {
          const count = countItem(self.inventory, item.id);
          const result = h('button', { className: `market-result rarity-${item.rarity}`, type: 'button', onclick: () => this.choose(draft, item) },
            h('img', { src: itemIconUrl(item), alt: '' }),
            h('span', {}, item.name),
            count > 1 && h('span', { className: 'tab-hint' }, `× ${compact(count)}`),
          );
          attachItemTooltip(result, () => item);
          return result;
        }),
      ),
    );
  }

  private renderTerms(draft: Draft, item: ItemDefinition, self: SelfState): HTMLElement {
    const { side } = draft;
    const quote = this.quotes.get(item.id);
    const guide = this.guideOf(item);
    const best = side === 'buy' ? quote?.lowestSell : quote?.highestBuy;
    const { each, quantity, most, problem } = this.termsOf(draft, item, self);
    const set = (key: 'price' | 'quantity', value: number) => () => {
      draft[key] = String(value);
      this.render();
    };
    const step = (label: string, run: () => void, name = label) => h('button', { className: 'button ghost small', type: 'button', ariaLabel: name, title: name, onclick: run }, label);
    const amounts = [1, 10, 100, 1000];
    const field = (key: 'price' | 'quantity', label: string, less: number, more: number, ...presets: HTMLElement[]) =>
      h('div', { className: 'market-term' },
        h('span', { className: 'field-label' }, label),
        h('div', { className: 'market-amount' },
          step('−', set(key, less), `Lower the ${key}`),
          this.input(key, draft[key], label, (text) => {
            draft[key] = text;
          }),
          step('+', set(key, more), `Raise the ${key}`),
        ),
        h('div', { className: 'market-presets' }, ...presets),
      );
    return h('div', { className: 'market-body market-terms' },
      this.renderItem(item, 1,
        this.renderGuide(item),
        best != null && h('span', {}, side === 'buy' ? 'Cheapest on sale ' : 'Best offer ', price(best)),
        h('button', { className: 'market-change', type: 'button', onclick: () => this.startOffer(side, draft.slot) }, 'Change item'),
      ),
      h('div', { className: 'market-pair' },
        field('quantity', 'Quantity', steppedQuantity(quantity, -1, most), steppedQuantity(quantity, 1, most),
          ...(side === 'buy'
            ? amounts.map((amount) => step(`+${compact(amount).replace(/,?000$/, 'K')}`, set('quantity', steppedQuantity(quantity === 1 && amount > 1 ? 0 : quantity, amount, most))))
            : [...amounts.slice(0, 3).map((amount) => step(String(amount), set('quantity', Math.max(1, Math.min(amount, most))))), step('All', set('quantity', Math.max(1, most)))]),
        ),
        field('price', 'Price each', steppedPrice(each, -1), steppedPrice(each, 1),
          step('−5%', set('price', loweredPrice(each)), 'Lower the price by 5%'),
          step('Guide', set('price', guide), 'Use the guide price'),
          ...(best != null && best !== guide ? [step(side === 'buy' ? 'Cheapest' : 'Best', set('price', best), side === 'buy' ? 'Match the cheapest on sale' : 'Match the best offer')] : []),
          step('+5%', set('price', raisedPrice(each)), 'Raise the price by 5%'),
        ),
      ),
      h('p', { className: problem ? 'market-problem' : 'tab-hint' }, problem ?? offerOutlook(side, each, quantity, quote)),
    );
  }
}
