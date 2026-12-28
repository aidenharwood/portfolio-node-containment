import {
  attacksLeft,
  fire,
  GAME_CONTENT,
  levelForExperience,
  NOTICE_SKILL,
  psionicMaxHit,
  STANDARD_TICK_MS,
  weaponOf,
  WEAPON_KIND_INFO,
  type BuiltInCharge,
  type ChargeDefinition,
  type ChargeEffect,
  type FiredCharge,
  type LoadedCharge,
  type SelfState,
  type TraceGrade,
  type WeaponKind,
  type WeaponProfile,
} from '@containment/shared';

const percent = (share: number): string => `${Math.round(share * 100)}%`;

export function psionicWeapon(self: SelfState): WeaponProfile | null {
  const weapon = weaponOf(self.equipment, GAME_CONTENT.items);
  return WEAPON_KIND_INFO[weapon.kind].style === 'psionic' ? weapon : null;
}

export const takesCharges = (weapon: WeaponProfile | null): boolean => weapon?.charge?.takesCharges ?? false;

export function pressedCharge(self: SelfState): LoadedCharge | null {
  const charge = self.charge ? GAME_CONTENT.charges.get(self.charge.chargeId) : undefined;
  const grade = self.charge ? GAME_CONTENT.traceGrades.find(({ itemId }) => itemId === self.charge?.itemId) : undefined;
  return charge && grade ? { charge, grade } : null;
}

export const chargedAttacksLeft = (self: SelfState, grade: TraceGrade): number =>
  attacksLeft(self.openTrace, grade.itemId, psionicWeapon(self)?.kind ?? 'resonator', self.inventory);

export function firing(self: SelfState): FiredCharge | null {
  const weapon = psionicWeapon(self);
  if (!weapon) return null;
  const pressed = pressedCharge(self);
  return pressed && takesCharges(weapon) && chargedAttacksLeft(self, pressed.grade) > 0 ? fire(pressed) : (weapon.charge ?? null);
}

export function effectText(effect: ChargeEffect | null): string | null {
  switch (effect?.kind) {
    case undefined:
      return null;
    case 'fees':
      return `${percent(effect.share)} of each hit lands again over time`;
    case 'garnishment':
      return `${percent(effect.share)} of what it loses heals you`;
    case 'contempt':
      return `hits make the creature ${percent(effect.cut)} less accurate for ${Math.round((effect.holdTicks * STANDARD_TICK_MS) / 1000)}s`;
  }
}

export function hardestHit(self: SelfState, charge: FiredCharge, kind: WeaponKind = psionicWeapon(self)?.kind ?? 'focus'): number {
  const boost = Math.max(0, ...self.boosts.filter(({ skill }) => skill === NOTICE_SKILL).map(({ levels }) => levels));
  return psionicMaxHit(levelForExperience(self.skills[NOTICE_SKILL]) + boost, charge.force, kind);
}

export function chargeText(self: SelfState, charge: FiredCharge): string {
  const effect = effectText(charge.effect);
  return `Hits up to ${hardestHit(self, charge)}${effect ? `, and ${effect}` : ''}.`;
}

export function builtInText({ name, effect, takesCharges: open }: BuiltInCharge): string {
  const extra = effectText(effect);
  return `${name}, free to fire${extra ? `: ${extra}` : ''}.${open ? '' : ' Takes no other charge.'}`;
}

export const counterpartOf = ({ effect }: FiredCharge): ChargeDefinition | undefined => [...GAME_CONTENT.charges.values()].find(({ kind }) => kind === (effect?.kind ?? 'citation'));
