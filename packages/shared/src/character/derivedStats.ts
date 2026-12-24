import type { StatId } from '../gear/stats.ts';
import type { BoostedSkill, SkillBoosts } from './boosts.ts';
import { levelForExperience, type SkillExperience } from './skills.ts';

export const PROFILE_STAT_IDS = [
  'integrity',
  'meleeRating',
  'rangedRating',
  'psionicRating',
  'meleeDefence',
  'rangedDefence',
  'psionicDefence',
  'hazardResistance',
] as const;

export type ProfileStatId = (typeof PROFILE_STAT_IDS)[number];

export type CombatProfile = Readonly<Record<ProfileStatId, number>>;

export interface ProfileStatInfo {
  readonly name: string;
  readonly derivation: string;
  readonly gearStat?: StatId;
}

export const PROFILE_STAT_INFO: Readonly<Record<ProfileStatId, ProfileStatInfo>> = {
  integrity: { name: 'Integrity', derivation: 'Maximum health. 20 + 4 per Fortitude level.' },
  meleeRating: { name: 'Melee Rating', derivation: 'Close Quarters level + Power.', gearStat: 'power' },
  rangedRating: { name: 'Ranged Rating', derivation: 'Marksmanship level + Accuracy.', gearStat: 'accuracy' },
  psionicRating: { name: 'Psionic Rating', derivation: 'Psionics level + Focus.', gearStat: 'focus' },
  meleeDefence: { name: 'Melee Defence', derivation: 'Half Fortitude level + Armor.', gearStat: 'armor' },
  rangedDefence: { name: 'Ranged Defence', derivation: 'Half Fortitude level + Deflection.', gearStat: 'deflection' },
  psionicDefence: { name: 'Psionic Defence', derivation: 'Half Fortitude level + Cognitive Ward.', gearStat: 'cognitiveWard' },
  hazardResistance: { name: 'Hazard Resistance', derivation: 'Half Fortitude level + Hazard Shielding.', gearStat: 'hazardShielding' },
};

export const maxIntegrityFor = (skills: SkillExperience, boosts: SkillBoosts = {}): number => 20 + (levelForExperience(skills.fortitude) + (boosts.fortitude ?? 0)) * 4;

export function deriveCombatProfile(skills: SkillExperience, gear: Readonly<Record<StatId, number>>, boosts: SkillBoosts = {}): CombatProfile {
  const level = (skill: BoostedSkill): number => levelForExperience(skills[skill]) + (boosts[skill] ?? 0);
  const guard = Math.floor(level('fortitude') / 2);
  return {
    integrity: maxIntegrityFor(skills, boosts),
    meleeRating: level('closeQuarters') + gear.power,
    rangedRating: level('marksmanship') + gear.accuracy,
    psionicRating: level('psionics') + gear.focus,
    meleeDefence: guard + gear.armor,
    rangedDefence: guard + gear.deflection,
    psionicDefence: guard + gear.cognitiveWard,
    hazardResistance: guard + gear.hazardShielding,
  };
}
