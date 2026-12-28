export const SKILL_IDS = [
  'engineering',
  'marksmanship',
  'closeQuarters',
  'psionics',
  'fortitude',
  'salvage',
  'refining',
  'biochemistry',
] as const;

export type SkillId = (typeof SKILL_IDS)[number];

export type SkillExperience = Readonly<Record<SkillId, number>>;

export interface SkillInfo {
  readonly name: string;
  readonly shortName: string;
  readonly summary: string;
  readonly trainedBy: string;
}

export const SKILL_INFO: Readonly<Record<SkillId, SkillInfo>> = {
  engineering: {
    name: 'Engineering',
    shortName: 'Engineer',
    summary: 'Building, repairing and overclocking the hardware that keeps the walls standing.',
    trainedBy: 'Assembling gear at a fabricator.',
  },
  marksmanship: {
    name: 'Marksmanship',
    shortName: 'Marksman',
    summary: 'Accuracy with ranged armaments, from sidearms to suppression rigs.',
    trainedBy: 'Damaging and defeating creatures with ranged weapons.',
  },
  closeQuarters: {
    name: 'Close Quarters',
    shortName: 'Close Qtrs',
    summary: 'Batons, blades and the art of not being grabbed.',
    trainedBy: 'Damaging and defeating creatures in melee or unarmed.',
  },
  psionics: {
    name: 'Psionics',
    shortName: 'Psionics',
    summary: 'Projecting will through focus conduits, and enduring what projects back.',
    trainedBy: 'Damaging and defeating creatures with focus conduits, pressing charges and serving notices.',
  },
  fortitude: {
    name: 'Fortitude',
    shortName: 'Fortitude',
    summary: 'Endurance against injury, exposure and long shifts in cold corridors.',
    trainedBy: 'Damaging and defeating creatures in any combat style.',
  },
  salvage: {
    name: 'Salvage',
    shortName: 'Salvage',
    summary: 'Recovering useful material from wreckage, canals and whatever an anomaly left behind.',
    trainedBy: 'Salvaging scrap heaps and wrecks, dredging the canal and collecting trace.',
  },
  refining: {
    name: 'Refining',
    shortName: 'Refining',
    summary: 'Processing raw salvage into bars and raw fibre into cloth at a refinery.',
    trainedBy: 'Refining salvage into bars and fibre into cloth at a refinery.',
  },
  biochemistry: {
    name: 'Biochemistry',
    shortName: 'Biochem',
    summary: 'Growing, trapping and culturing what lives in the Ward, then cooking it into meals or synthesising it into medicine.',
    trainedBy: 'Harvesting, trapping and cutting organics, then cooking and synthesising them.',
  },
};

export const SKILL_LEVEL_CAP = 100;

const FLAT_STEP = 130;

const STEADY_STEP_PER_LEVEL = 10;

const STEEP_STEP_AT_CAP = 39_500;

const LEVELS_PER_STEEP_DOUBLING = 6;

const stepFrom = (level: number): number =>
  Math.floor(FLAT_STEP + STEADY_STEP_PER_LEVEL * level + STEEP_STEP_AT_CAP * 2 ** ((level - (SKILL_LEVEL_CAP - 1)) / LEVELS_PER_STEEP_DOUBLING));

const EXPERIENCE_AT_LEVEL: readonly number[] = Array.from({ length: SKILL_LEVEL_CAP - 1 }, (_, index) => index + 1).reduce<number[]>(
  (totals, level) => [...totals, totals[level]! + stepFrom(level)],
  [0, 0],
);

export const experienceForLevel = (level: number): number => EXPERIENCE_AT_LEVEL[Math.max(1, Math.min(SKILL_LEVEL_CAP, Math.floor(level)))]!;

export const experienceStepAt = (level: number): number => experienceForLevel(level + 1) - experienceForLevel(level);

export const roundExperience = (amount: number): number => Math.round(amount * 10) / 10;

export function levelForExperience(experience: number): number {
  let level = 1;

  while (
    level < SKILL_LEVEL_CAP &&
    experience >= experienceForLevel(level + 1)
  ) {
    level++;
  }

  return level;
}

export function levelProgress(experience: number): number {
  const level = levelForExperience(experience);
  if (level >= SKILL_LEVEL_CAP) return 1;
  const floor = experienceForLevel(level);
  const ceiling = experienceForLevel(level + 1);
  return (experience - floor) / (ceiling - floor);
}

interface RetiredSkills {
  readonly research?: number;
  readonly containment?: number;
}

export const normalizeSkills = (stored: Partial<SkillExperience> & RetiredSkills): SkillExperience => ({
  ...stored,
  ...createStartingSkills(stored),
  salvage: Math.max(stored.salvage ?? 0, stored.research ?? 0),
});

export const createStartingSkills = (bonusExperience: Partial<SkillExperience> = {}): SkillExperience =>
  Object.fromEntries(SKILL_IDS.map((id) => [id, bonusExperience[id] ?? 0])) as SkillExperience;

export const withSkillLevels = (skills: SkillExperience, levels: Partial<Record<SkillId, number>>): SkillExperience =>
  Object.fromEntries(SKILL_IDS.map((id) => [id, levels[id] === undefined ? skills[id] : experienceForLevel(levels[id])])) as SkillExperience;

export function combatLevel(skills: SkillExperience): number {
  const fortitude = levelForExperience(skills.fortitude);
  const [best = 1, second = 1, third = 1] = [skills.closeQuarters, skills.marksmanship, skills.psionics]
    .map((experience) => levelForExperience(experience))
    .sort((a, b) => b - a);
  return Math.max(1, Math.floor(fortitude / 2 + best / 2 + (second + third) / 8));
}
