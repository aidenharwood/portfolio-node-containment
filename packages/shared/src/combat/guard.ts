import type { CreatureDefinition } from './creatures.ts';
import { COMBAT_STYLE_INFO, styleBeating, type CombatStyle } from './weapons.ts';

export const GUARD_STRONG_FACTOR = 1.15;

export const GUARD_WEAK_FACTOR = 0.8;

export function weaknessOf(creature: CreatureDefinition): CombatStyle | null {
  if (!creature.guard) return null;
  const own = (Object.keys(COMBAT_STYLE_INFO) as CombatStyle[]).find((style) => COMBAT_STYLE_INFO[style].line === creature.guard);
  return own ? styleBeating(own) : null;
}

export function guardFactor(creature: CreatureDefinition, style: CombatStyle): number {
  if (!creature.guard) return 1;
  if (weaknessOf(creature) === style) return GUARD_WEAK_FACTOR;
  if (creature.guard === 'warden' && style === 'melee') return 1;
  return GUARD_STRONG_FACTOR;
}

export const creatureDefence = (creature: CreatureDefinition, style: CombatStyle): number => Math.round(creature.defence * guardFactor(creature, style));
