import { levelForExperience, PROFILE_STAT_IDS, PROFILE_STAT_INFO, SKILL_IDS, SKILL_INFO, SKILL_LEVEL_CAP, type SkillId } from '@containment/shared';
import { confirmButton } from '../hud/settingsWindow.ts';
import type { GameConnection } from '../net/gameConnection.ts';
import type { WorldState } from '../state/worldState.ts';
import { h } from '../ui/dom.ts';
import { numberField } from './numberField.ts';

export interface CharacterEditor {
  readonly element: HTMLElement;
  sync(): void;
}

export function createCharacterEditor(connection: GameConnection, world: WorldState): CharacterEditor {
  const setSkills = (levels: Partial<Record<SkillId, number>>) => connection.send({ type: 'sandbox.setSkills', levels });
  const skills = SKILL_IDS.map((id) => ({ id, field: numberField(`${SKILL_INFO[id].name} level`, 1, SKILL_LEVEL_CAP, (level) => setSkills({ [id]: level })) }));
  const everySkill = numberField('Level for every skill', 1, SKILL_LEVEL_CAP);
  const integrity = numberField('Integrity', 1, 1_000_000, (value) => connection.send({ type: 'sandbox.setIntegrity', integrity: value }));
  const maximum = h('span', { className: 'dev-detail' });
  const stats = PROFILE_STAT_IDS.filter((id) => id !== 'integrity').map((id) => ({ id, value: h('dd', {}) }));
  const combat = h('dd', {});
  everySkill.show(1);

  const element = h('div', { className: 'dev-character' },
    h('p', { className: 'eyebrow' }, 'Skills'),
    ...skills.map(({ id, field }) => h('label', { className: 'dev-field' }, h('span', {}, SKILL_INFO[id].name), field.element)),
    h('div', { className: 'dev-field' },
      h('span', {}, 'Every skill'),
      everySkill.element,
      h('button', { className: 'button small', type: 'button', onclick: () => setSkills(Object.fromEntries(SKILL_IDS.map((id) => [id, everySkill.value]))) }, 'Set all'),
    ),
    h('p', { className: 'eyebrow' }, 'Health'),
    h('div', { className: 'dev-field' },
      h('span', {}, 'Integrity ', maximum),
      integrity.element,
      h('button', { className: 'button small', type: 'button', onclick: () => connection.send({ type: 'sandbox.setIntegrity', integrity: world.self?.vitals.maxIntegrity ?? 1 }) }, 'Fill'),
    ),
    h('p', { className: 'eyebrow' }, 'Resulting stats'),
    h('p', { className: 'dev-hint' }, 'Stats come from skills and worn gear. Change a skill above, or equip an item from the Items tab.'),
    h('dl', { className: 'dev-stats' },
      h('dt', {}, 'Combat level'), combat,
      ...stats.flatMap(({ id, value }) => [h('dt', { title: PROFILE_STAT_INFO[id].derivation }, PROFILE_STAT_INFO[id].name), value]),
    ),
    confirmButton('Reset to live character', 'Press again to reset', () => connection.send({ type: 'sandbox.resetCharacter' })),
  );

  return {
    element,
    sync: () => {
      const { self } = world;
      if (!self) return;
      for (const { id, field } of skills) field.show(levelForExperience(self.skills[id]));
      const vitals = world.selfVitals ?? self.vitals;
      integrity.show(vitals.integrity);
      maximum.textContent = `of ${vitals.maxIntegrity}`;
      combat.textContent = String(self.combatLevel);
      for (const { id, value } of stats) value.textContent = String(self.profile[id]);
    },
  };
}
