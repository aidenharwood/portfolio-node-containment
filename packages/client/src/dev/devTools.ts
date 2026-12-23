import './devTools.css';
import { GAME_CONTENT, SANDBOX_ITEM_LIMIT, SANDBOX_SPAWN_LIMIT, type Facing, type SandboxSpawn, type SpawnKind, type TilePoint } from '@containment/shared';
import type { MenuAction } from '../hud/contextMenu.ts';
import type { GameConnection } from '../net/gameConnection.ts';
import type { PickTarget } from '../render/pickTarget.ts';
import type { WorldState } from '../state/worldState.ts';
import { h, replaceChildren } from '../ui/dom.ts';
import { catalogueOf, nameOf, searchCatalogue, type CatalogueEntry, type CatalogueKind } from './catalogue.ts';
import { createCharacterEditor } from './characterEditor.ts';
import { numberField } from './numberField.ts';

export interface DevTools {
  readonly element: HTMLElement;
  readonly armed: boolean;
  placeAt(tile: TilePoint): void;
  handleKey(event: KeyboardEvent): boolean;
  actionsFor(targets: readonly PickTarget[]): MenuAction[];
  dispose(): void;
}

type TabId = CatalogueKind | 'character' | 'placed';

interface Blueprint {
  readonly kind: SpawnKind;
  readonly id: string;
  readonly name: string;
}

const TABS: readonly { readonly id: TabId; readonly label: string }[] = [
  { id: 'item', label: 'Items' },
  { id: 'npc', label: 'People' },
  { id: 'creature', label: 'Creatures' },
  { id: 'object', label: 'Objects' },
  { id: 'character', label: 'Character' },
  { id: 'placed', label: 'Placed' },
];

const KIND_LABELS: Readonly<Record<SpawnKind, string>> = { npc: 'Person', creature: 'Creature', object: 'Object' };

const TURNS: readonly Facing[] = ['south', 'west', 'north', 'east'];

const TOGGLE_KEY = '`';

const isCatalogue = (tab: TabId): tab is CatalogueKind => tab !== 'character' && tab !== 'placed';

const instanceOf = (target: PickTarget): string | null => {
  if (target.kind === 'object') return target.instanceId;
  return target.kind === 'entity' ? target.entity.id.replace(/^(npc|creature):/, '') : null;
};

export function createDevTools(connection: GameConnection, world: WorldState): DevTools {
  let tab: TabId = 'item';
  let blueprint: Blueprint | null = null;
  let facing: Facing = 'south';
  let query = '';

  const toggle = h('button', { className: 'dev-toggle', type: 'button', title: 'Developer tools (`)', onclick: () => show(panel.hidden) });
  const search = h('input', { className: 'dev-search', type: 'search', placeholder: 'Search', title: 'Search by name, id or type', ariaLabel: 'Search' });
  const quantity = numberField('Quantity', 1, SANDBOX_ITEM_LIMIT);
  const quantityRow = h('label', { className: 'dev-quantity' }, 'Quantity', quantity.element);
  const list = h('div', { className: 'dev-list' });
  const status = h('p', { className: 'dev-hint', role: 'status' });
  const editor = createCharacterEditor(connection, world);
  const tabs = TABS.map(({ id, label }) => ({ id, label, button: h('button', { className: 'dev-tab', type: 'button', role: 'tab', onclick: () => select(id) }, label) }));
  const body = h('div', { className: 'dev-body' });
  const leave = h('button', { className: 'button small', type: 'button', onclick: () => connection.send({ type: 'sandbox.leave' }) }, 'Leave');
  const panel = h('section', { className: 'dev-window panel', hidden: true, role: 'dialog', ariaLabel: 'Developer tools' },
    h('header', { className: 'shop-header' },
      h('h3', {}, 'Sandbox'),
      leave,
      h('button', { className: 'dialogue-close', type: 'button', ariaLabel: 'Close developer tools', onclick: () => show(false) }, '×'),
    ),
    body,
  );
  const element = h('div', { className: 'dev-tools' }, toggle, panel);

  const icons = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) {
      if (!isIntersecting || !(target instanceof HTMLImageElement)) continue;
      icons.unobserve(target);
      const entry = catalogueOf('item').find(({ id }) => id === target.dataset.item);
      if (entry?.icon) target.src = entry.icon();
    }
  }, { root: list, rootMargin: '120px' });

  const arm = (next: Blueprint | null) => {
    blueprint = next;
    paintStatus();
    for (const row of list.querySelectorAll<HTMLElement>('[data-entry]')) row.classList.toggle('active', next !== null && row.dataset.entry === next.id);
  };

  const use = (entry: CatalogueEntry) => {
    if (entry.kind === 'item') connection.send({ type: 'sandbox.giveItem', itemId: entry.id, quantity: quantity.value });
    else arm(blueprint?.id === entry.id && blueprint.kind === entry.kind ? null : { kind: entry.kind, id: entry.id, name: entry.name });
  };

  const paintStatus = () => {
    if (blueprint) status.textContent = `Click the ground to place ${blueprint.name}, facing ${facing}. R turns it, Esc stops.`;
    else if (tab === 'item') status.textContent = 'Click an item to add it to your pack. What does not fit lands on the floor.';
    else if (isCatalogue(tab)) status.textContent = 'Pick something, then click the ground to place it.';
    else status.textContent = `${world.sandbox.spawns.length} of ${SANDBOX_SPAWN_LIMIT} placed. A server restart clears them all.`;
  };

  const entryRow = (entry: CatalogueEntry): HTMLElement => {
    const icon = entry.icon && h('img', { className: 'dev-icon', alt: '', dataset: { item: entry.id } });
    if (icon) icons.observe(icon);
    return h('button', { className: 'dev-row', type: 'button', dataset: { entry: entry.id }, onclick: () => use(entry) },
      icon,
      h('span', { className: 'dev-row-text' }, h('span', {}, entry.name), h('span', { className: 'dev-detail' }, entry.detail)),
    );
  };

  const placedRow = (spawn: SandboxSpawn): HTMLElement =>
    h('div', { className: 'dev-row' },
      h('span', { className: 'dev-row-text' },
        h('span', {}, nameOf(spawn.kind, spawn.definitionId)),
        h('span', { className: 'dev-detail' }, `${KIND_LABELS[spawn.kind]} · ${GAME_CONTENT.levels.get(spawn.levelId)?.name ?? spawn.levelId} ${spawn.position.x},${spawn.position.y}`),
      ),
      h('button', { className: 'button ghost small', type: 'button', onclick: () => connection.send({ type: 'sandbox.remove', instanceId: spawn.instanceId }) }, 'Remove'),
    );

  const fillList = () => {
    icons.disconnect();
    const rows = isCatalogue(tab) ? searchCatalogue(catalogueOf(tab), query).map(entryRow) : world.sandbox.spawns.map(placedRow);
    replaceChildren(list, ...(rows.length > 0 ? rows : [h('p', { className: 'dev-hint' }, tab === 'placed' ? 'Nothing placed yet.' : 'Nothing matches that search.')]));
  };

  const paintPlaced = () => {
    const placed = tabs.find(({ id }) => id === 'placed');
    if (placed) placed.button.textContent = `${placed.label} (${world.sandbox.spawns.length})`;
    if (tab === 'placed') fillList();
    paintStatus();
  };

  const select = (next: TabId) => {
    tab = next;
    query = search.value = '';
    blueprint = null;
    render();
  };

  const render = () => {
    const { active } = world.sandbox;
    toggle.textContent = active ? 'Sandbox · players can’t see you' : 'Dev';
    toggle.classList.toggle('active', active);
    panel.classList.toggle('active', active);
    leave.hidden = !active;
    if (!active) {
      blueprint = null;
      replaceChildren(body,
        h('p', { className: 'dev-hint' }, 'The sandbox is a separate copy of the city that only developers can enter. Your operative leaves the live world and you play a copy of them, so nothing you spawn, change or trade reaches real players or your saved character.'),
        h('p', { className: 'dev-hint' }, 'The copy and everything you place last until the server restarts. Safe areas are switched off, so creatures can be placed and fought anywhere.'),
        h('button', { className: 'button primary', type: 'button', onclick: () => connection.send({ type: 'sandbox.enter' }) }, 'Enter sandbox'),
      );
      return;
    }
    for (const { id, button } of tabs) {
      button.classList.toggle('active', id === tab);
      button.setAttribute('aria-selected', String(id === tab));
    }
    editor.sync();
    fillList();
    replaceChildren(body,
      h('div', { className: 'dev-tabs', role: 'tablist' }, ...tabs.map(({ button }) => button)),
      isCatalogue(tab) && h('div', { className: 'dev-controls' }, search, tab === 'item' && quantityRow),
      tab === 'character' ? editor.element : list,
      tab !== 'character' && status,
      tab === 'placed' && h('button', { className: 'button ghost small', type: 'button', onclick: () => connection.send({ type: 'sandbox.clear' }) }, 'Remove all'),
    );
    paintPlaced();
  };

  const show = (open: boolean) => {
    panel.hidden = !open;
    if (!open) arm(null);
  };

  let wasActive = world.sandbox.active;
  const unsubscribers = [
    world.on('sandboxChanged', () => {
      if (world.sandbox.active === wasActive) return paintPlaced();
      wasActive = world.sandbox.active;
      render();
    }),
    world.on('selfChanged', () => editor.sync()),
    world.on('vitalsChanged', () => editor.sync()),
  ];
  search.addEventListener('input', () => {
    query = search.value;
    fillList();
  });
  render();

  return {
    element,
    get armed() {
      return blueprint !== null;
    },
    placeAt: (position) => {
      if (blueprint) connection.send({ type: 'sandbox.spawn', kind: blueprint.kind, definitionId: blueprint.id, position, facing });
    },
    handleKey: ({ key, ctrlKey, altKey, metaKey }) => {
      if (ctrlKey || altKey || metaKey) return false;
      if (key === TOGGLE_KEY) {
        show(panel.hidden);
        return true;
      }
      if (blueprint && key.toLowerCase() === 'r') {
        facing = TURNS[(TURNS.indexOf(facing) + 1) % TURNS.length] ?? 'south';
        paintStatus();
        return true;
      }
      if (key !== 'Escape' || panel.hidden) return false;
      if (blueprint) arm(null);
      else show(false);
      return true;
    },
    actionsFor: (targets) =>
      targets.flatMap((target) => {
        const spawn = world.sandbox.spawns.find(({ instanceId }) => instanceId === instanceOf(target));
        return spawn ? [{ verb: 'Remove', subject: nameOf(spawn.kind, spawn.definitionId), subjectTone: spawn.kind, run: () => connection.send({ type: 'sandbox.remove', instanceId: spawn.instanceId }) }] : [];
      }),
    dispose: () => {
      icons.disconnect();
      for (const unsubscribe of unsubscribers) unsubscribe();
    },
  };
}
