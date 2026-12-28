import { formatBoostDuration, GAME_CONTENT, isOutdone, SKILL_INFO, type BoostView } from '@containment/shared';
import { itemIconUrl } from '../render/items/itemSprites.ts';
import type { WorldState } from '../state/worldState.ts';
import { h } from '../ui/dom.ts';
import { attachItemTooltip } from '../ui/itemTooltip.ts';

const WARNING_MS = 20_000;

interface Chip {
  readonly element: HTMLElement;
  readonly timer: HTMLElement;
  readonly sweep: HTMLElement;
  readonly stats: HTMLElement;
}

export class BoostBar {
  readonly element = h('section', { className: 'hud-boosts', hidden: true, ariaLabel: 'Active effects' });
  private readonly relay = h('div', { className: 'boost-chip relay-countdown', role: 'timer' });
  private readonly unlisted = h('div', { className: 'boost-chip relay-countdown unlisted-countdown', role: 'timer' });
  private readonly chips = new Map<string, Chip>();
  private boosts: readonly BoostView[] = [];
  private receivedAt = 0;
  private source: readonly BoostView[] | null = null;

  update(world: WorldState, now: number): void {
    const boosts = world.self?.boosts ?? [];
    if (boosts !== this.source) {
      this.source = boosts;
      this.boosts = boosts;
      this.receivedAt = now;
      this.rebuild();
    }
    const elapsed = now - this.receivedAt;
    const relay = world.self?.relay;
    if (relay) {
      if (!this.relay.parentElement) this.element.prepend(this.relay);
      const remaining = Math.max(0, relay.remainingMs - elapsed);
      const text = relay.label + ' · ' + Math.ceil(remaining/1000) + 's';
      if (this.relay.textContent !== text) this.relay.textContent = text;
      this.relay.dataset.state = remaining <= 10000 ? 'ending' : 'active';
    } else if (this.relay.parentElement) this.relay.remove();
    const unlisted = world.self?.unlisted;
    if (unlisted) {
      if (!this.unlisted.parentElement) this.element.prepend(this.unlisted);
      const remaining = Math.max(0, unlisted.remainingMs - elapsed);
      const text = `${GAME_CONTENT.notices.get(unlisted.noticeId)?.name ?? ''} · ${formatBoostDuration(remaining)}`;
      if (this.unlisted.textContent !== text) this.unlisted.textContent = text;
      this.unlisted.dataset.state = remaining <= WARNING_MS ? 'ending' : 'active';
    } else if (this.unlisted.parentElement) this.unlisted.remove();
    this.element.hidden = !relay && !unlisted && !this.boosts.length;
    for (const boost of this.boosts) {
      const chip = this.chips.get(boost.itemId);
      if (!chip) continue;
      const remaining = Math.max(0, boost.remainingMs - elapsed);
      const text = formatBoostDuration(remaining);
      if (chip.timer.textContent !== text) chip.timer.textContent = text;
      chip.sweep.style.transform = `scaleX(${boost.durationMs > 0 ? remaining / boost.durationMs : 0})`;
      if (chip.element.dataset.state !== 'superseded') chip.element.dataset.state = remaining <= WARNING_MS ? 'ending' : 'active';
    }
  }

  private rebuild(): void {
    const live = new Set(this.boosts.map((boost) => boost.itemId));
    for (const [itemId, chip] of this.chips) {
      if (!live.has(itemId)) {
        chip.element.remove();
        this.chips.delete(itemId);
      }
    }
    for (const boost of this.boosts) {
      const chip = this.chips.get(boost.itemId) ?? this.createChip(boost);
      this.element.append(chip.element);
      const outdone = isOutdone(this.boosts, boost.itemId);
      chip.stats.replaceChildren(h('span', { className: `boost-stat${outdone ? ' superseded' : ''}` }, `+${boost.levels} ${SKILL_INFO[boost.skill].shortName}`));
      chip.element.dataset.state = outdone ? 'superseded' : 'active';
    }
  }

  private createChip(boost: BoostView): Chip {
    const item = GAME_CONTENT.items.get(boost.itemId);
    const timer = h('span', { className: 'boost-timer' });
    const sweep = h('span', { className: 'boost-sweep' });
    const stats = h('span', { className: 'boost-stats' });
    const element = h(
      'div',
      { className: 'boost-chip' },
      item ? h('img', { className: 'boost-icon', src: itemIconUrl(item), alt: item.name }) : null,
      h('span', { className: 'boost-body' }, stats, timer, h('span', { className: 'boost-track' }, sweep)),
    );
    if (item) attachItemTooltip(element, () => item);
    const chip = { element, timer, sweep, stats };
    this.chips.set(boost.itemId, chip);
    return chip;
  }
}
