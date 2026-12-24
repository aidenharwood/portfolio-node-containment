import { countItem, GAME_CONTENT, tradableItems, type InventoryState, type ItemDefinition, type MarketSide } from '@containment/shared';
import { itemIconUrl } from '../render/items/itemSprites.ts';
import { findsItem, ITEM_GROUP_LABELS, ITEM_GROUPS, type ItemGroup } from '../state/marketOrders.ts';
import { h, replaceChildren } from '../ui/dom.ts';
import { attachItemTooltip } from '../ui/itemTooltip.ts';

interface Row {
  readonly item: ItemDefinition;
  readonly element: HTMLButtonElement;
  readonly held: HTMLElement;
  readonly rate: HTMLElement;
}

export interface FinderView {
  readonly inventory: InventoryState;
  readonly rate: (item: ItemDefinition) => HTMLElement;
}

export class ItemFinder {
  private readonly search: HTMLInputElement;
  private readonly nothing = h('p', { className: 'tab-hint', hidden: true });
  private readonly list = h('div', { className: 'finder-list' });
  private readonly chips = new Map<ItemGroup, HTMLButtonElement>();
  private readonly pictures: IntersectionObserver;
  private readonly rows: readonly Row[];
  private readonly groups: HTMLElement;
  private readonly pick: (item: ItemDefinition) => void;
  private side: MarketSide = 'buy';
  private group: ItemGroup = 'all';
  private inventory: InventoryState = [];
  readonly element: HTMLElement;

  constructor(pick: (item: ItemDefinition) => void, leave: () => void) {
    this.pick = pick;
    this.search = h('input', {
      className: 'field-input',
      type: 'text',
      autocomplete: 'off',
      oninput: () => this.filter(true),
      onkeydown: (event: KeyboardEvent) => {
        event.stopPropagation();
        if (event.key === 'Enter') this.rows.find(({ element }) => !element.hidden)?.element.click();
        if (event.key !== 'Escape') return;
        if (this.search.value) {
          this.search.value = '';
          this.filter(true);
        } else leave();
      },
    });
    for (const group of ITEM_GROUPS) {
      this.chips.set(group, h('button', { className: 'crafting-chip', type: 'button', onclick: () => this.show(group) }, ITEM_GROUP_LABELS[group]));
    }
    this.pictures = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) this.draw(target as HTMLElement);
    }, { root: this.list, rootMargin: '80px' });
    this.rows = tradableItems(GAME_CONTENT.items).sort((left, right) => left.name.localeCompare(right.name)).map((item) => this.row(item));
    this.list.append(...this.rows.map(({ element }) => element));
    this.groups = h('div', { className: 'finder-groups' }, ...this.chips.values());
    this.element = h('div', { className: 'item-finder' }, this.search, this.groups, this.nothing, this.list);
  }

  focus(): void {
    this.search.focus();
  }

  open(side: MarketSide): void {
    this.side = side;
    this.search.value = '';
    this.search.placeholder = side === 'buy' ? 'Search all items' : 'Search your pack';
    this.search.ariaLabel = this.search.placeholder;
    this.groups.hidden = side === 'sell';
    this.show('all');
  }

  dispose(): void {
    this.pictures.disconnect();
  }

  update({ inventory, rate }: FinderView): void {
    this.inventory = inventory;
    for (const row of this.rows) {
      const count = countItem(inventory, row.item.id);
      row.held.textContent = count > 0 ? `${count.toLocaleString()} in pack` : '';
      replaceChildren(row.rate, rate(row.item));
    }
    this.filter(false);
  }

  private show(group: ItemGroup): void {
    this.group = group;
    this.filter(true);
  }

  private filter(fromTop: boolean): void {
    let found = 0;
    for (const { item, element } of this.rows) {
      element.hidden = (this.side === 'sell' && countItem(this.inventory, item.id) < 1) || !findsItem(item, this.search.value.trim(), this.group);
      if (!element.hidden) found++;
    }
    for (const [group, chip] of this.chips) {
      chip.classList.toggle('active', group === this.group);
      chip.ariaPressed = String(group === this.group);
    }
    this.nothing.hidden = found > 0;
    this.nothing.textContent = this.search.value.trim() ? 'No item has that name here.' : 'Nothing in your pack can be sold here.';
    if (fromTop) this.list.scrollTop = 0;
  }

  private row(item: ItemDefinition): Row {
    const held = h('span', { className: 'finder-held' });
    const rate = h('span', { className: 'finder-rate' });
    const element = h('button', { className: 'finder-row', type: 'button', dataset: { itemId: item.id }, onclick: () => this.pick(item) },
      h('span', { className: 'finder-picture' }),
      h('span', { className: 'finder-name' }, item.name, held),
      rate,
    );
    attachItemTooltip(element, () => item);
    this.pictures.observe(element);
    return { item, element, held, rate };
  }

  private draw(element: HTMLElement): void {
    this.pictures.unobserve(element);
    const item = GAME_CONTENT.items.get(element.dataset.itemId ?? '');
    const frame = element.querySelector('.finder-picture');
    if (item && frame) replaceChildren(frame, h('img', { src: itemIconUrl(item), alt: '' }));
  }
}
