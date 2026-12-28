import {
  describeBoost,
  formatBoostDuration,
  GAME_CONTENT,
  STANDARD_TICK_MS,
  type ItemDefinition,
} from '@containment/shared';
import { h, replaceChildren } from './dom.ts';
import { gearSummary, kindLine, type GearRow, type GearSummary, type GearWearer } from './gearSummary.ts';
import { placeInViewport, VIEWPORT_MARGIN } from './placement.ts';

const tooltip = h('div', { className: 'item-tooltip panel', hidden: true, role: 'tooltip' });
document.body.append(tooltip);

const CURSOR_OFFSET = 16;
const TOUCH_OFFSET = 28;

let wearer: GearWearer | null = null;
let lastPointerType = '';
const touchSources = new WeakMap<Element, () => ItemDefinition | null>();

window.addEventListener('pointerdown', (event) => {
  lastPointerType = event.pointerType;
  if (event.pointerType === 'touch') hideItemTooltip();
}, true);

const hideAfterTouch = (event: PointerEvent): void => {
  if (event.pointerType === 'touch') hideItemTooltip();
};
window.addEventListener('pointerup', hideAfterTouch);
window.addEventListener('pointercancel', hideAfterTouch);

window.addEventListener('contextmenu', (event) => {
  if (lastPointerType !== 'touch' || !(event.target instanceof Element)) return;
  if (document.querySelector('.context-menu:not([hidden])')) return;
  const definition = touchSourceFor(event.target)?.();
  if (!definition) return;
  replaceChildren(tooltip, ...describeItem(definition));
  tooltip.hidden = false;
  const bounds = tooltip.getBoundingClientRect();
  const above = event.clientY - TOUCH_OFFSET - bounds.height;
  placeInViewport(tooltip, event.clientX - bounds.width / 2, above >= VIEWPORT_MARGIN ? above : event.clientY + TOUCH_OFFSET);
});

export function setTooltipWearer(current: GearWearer): void {
  wearer = current;
}

export function attachItemTooltip(target: HTMLElement, item: () => ItemDefinition | null): void {
  touchSources.set(target, item);
  target.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    const definition = item();
    if (!definition) return;
    replaceChildren(tooltip, ...describeItem(definition));
    tooltip.hidden = false;
    position(event);
  });
  target.addEventListener('pointermove', (event) => {
    if (!tooltip.hidden) position(event);
  });
  target.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') hideItemTooltip();
  });
}

export function itemDetails(item: ItemDefinition): HTMLElement {
  return h('div', { className: 'item-details' }, ...describeItem(item));
}

export function hideItemTooltip(): void {
  tooltip.hidden = true;
}

function position(event: PointerEvent): void {
  const bounds = tooltip.getBoundingClientRect();
  const flipX = event.clientX + CURSOR_OFFSET + bounds.width > window.innerWidth - VIEWPORT_MARGIN;
  const flipY = event.clientY + CURSOR_OFFSET + bounds.height > window.innerHeight - VIEWPORT_MARGIN;
  placeInViewport(
    tooltip,
    flipX ? event.clientX - CURSOR_OFFSET - bounds.width : event.clientX + CURSOR_OFFSET,
    flipY ? event.clientY - CURSOR_OFFSET - bounds.height : event.clientY + CURSOR_OFFSET,
  );
}

function touchSourceFor(start: Element): (() => ItemDefinition | null) | undefined {
  for (let node: Element | null = start; node; node = node.parentElement) {
    const source = touchSources.get(node);
    if (source) return source;
  }
  return undefined;
}

export function consumableEffects({ consumable }: ItemDefinition): HTMLElement[] {
  if (!consumable) return [];
  const { heal, boost } = consumable;
  return [
    ...(heal > 0 ? [h('p', { className: 'tooltip-meta' }, `Restores ${heal} integrity`)] : []),
    ...(boost ? [h('p', { className: 'tooltip-boost' }, `${describeBoost(boost)} for ${formatBoostDuration(boost.durationTicks * STANDARD_TICK_MS)}`)] : []),
  ];
}

function describeItem(item: ItemDefinition): (HTMLElement | null | false)[] {
  const gear = gearSummary(item, wearer, GAME_CONTENT.items);
  return [
    h('p', { className: `tooltip-name rarity-${item.rarity}` }, item.name),
    h('p', { className: 'tooltip-kind' }, kindLine(item)),
    ...(gear ? describeGear(gear) : [...consumableEffects(item), h('p', { className: 'tooltip-examine' }, item.examine)]),
  ];
}

function describeGear({ rows, power, requirement, unmet, equipped }: GearSummary): (HTMLElement | false)[] {
  return [
    h('ul', { className: 'tooltip-stats' }, ...rows.map(describeRow)),
    power !== null && h('p', { className: 'tooltip-boost' }, power),
    (requirement !== null || equipped) && h('p', { className: 'tooltip-footer' },
      requirement !== null && h('span', { className: unmet ? 'unmet' : '' }, requirement),
      equipped && h('span', { className: 'tooltip-equipped' }, 'Equipped'),
    ),
  ];
}

function describeRow({ label, value, change, counted }: GearRow): HTMLElement {
  const amount = counted ? Math.abs(change) : '';
  return h('li', {},
    h('span', {}, label),
    h('strong', {}, value),
    h('em', { className: change > 0 ? 'stat-better' : change < 0 ? 'stat-worse' : '' }, change > 0 ? `▲${amount}` : change < 0 ? `▼${amount}` : ''),
  );
}
