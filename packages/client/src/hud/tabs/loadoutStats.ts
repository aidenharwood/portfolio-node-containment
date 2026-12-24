import { PROFILE_STAT_INFO, STAT_INFO, type ProfileStatId, type SelfState } from '@containment/shared';
import { h, replaceChildren } from '../../ui/dom.ts';

type Row = readonly [id: ProfileStatId, label: string];

const ATTACK: readonly Row[] = [['meleeRating', 'Melee'], ['rangedRating', 'Ranged'], ['psionicRating', 'Psionic']];
const DEFENCE: readonly Row[] = [['meleeDefence', 'Melee'], ['rangedDefence', 'Ranged'], ['psionicDefence', 'Psionic'], ['hazardResistance', 'Hazard']];

function statRow(self: SelfState, [id, label]: Row): HTMLElement {
  const { name, derivation, gearStat } = PROFILE_STAT_INFO[id];
  const worn = gearStat ? self.stats[gearStat] : 0;
  const boost = gearStat ? Math.max(0, ...self.boosts.map((active) => active.stats[gearStat] ?? 0)) : 0;
  const added = worn + boost;
  return h('div', { className: 'loadout-stat', title: gearStat ? `${name}: ${derivation}\n${STAT_INFO[gearStat].name}: ${STAT_INFO[gearStat].summary}` : `${name}: ${derivation}` },
    h('dt', {}, label),
    h('dd', { className: `loadout-stat-gear${boost > 0 ? ' boosted' : ''}` }, added > 0 ? `+${added}` : ''),
    h('dd', { className: 'loadout-stat-total' }, String(self.profile[id])),
  );
}

export function createLoadoutStats(): { readonly element: HTMLElement; update(self: SelfState): void } {
  const attack = h('dl', {});
  const defence = h('dl', {});
  const element = h('section', { className: 'loadout-stats', ariaLabel: 'Combat stats' },
    h('div', {}, h('h4', { className: 'loadout-stats-heading' }, 'Attack'), attack),
    h('div', {}, h('h4', { className: 'loadout-stats-heading' }, 'Defence'), defence),
  );
  return {
    element,
    update(self) {
      replaceChildren(attack, ...ATTACK.map((row) => statRow(self, row)), statRow(self, ['integrity', 'Integrity']));
      replaceChildren(defence, ...DEFENCE.map((row) => statRow(self, row)));
    },
  };
}
