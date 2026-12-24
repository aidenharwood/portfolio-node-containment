import { experienceForLevel, experienceStepAt, SKILL_LEVEL_CAP } from './skills.ts';

export const SKILL_CURVE = 2;

export const retiredExperienceForLevel = (level: number): number => 12 * (level - 1) ** 2 + 18 * (level - 1);

function retiredLevelFor(experience: number): number {
  let level = 1;
  while (level < SKILL_LEVEL_CAP && experience >= retiredExperienceForLevel(level + 1)) level++;
  return level;
}

export function fromRetiredCurve(experience: number): number {
  const level = retiredLevelFor(experience);
  if (level >= SKILL_LEVEL_CAP) return experienceForLevel(SKILL_LEVEL_CAP);
  const floor = retiredExperienceForLevel(level);
  const progress = (experience - floor) / (retiredExperienceForLevel(level + 1) - floor);
  return experienceForLevel(level) + Math.floor(progress * experienceStepAt(level) * 10) / 10;
}

export const skillsOnCurrentCurve = <Skills extends object>(skills: Skills, curve: number | undefined): Skills =>
  curve === SKILL_CURVE ? skills : (Object.fromEntries(Object.entries(skills).map(([skill, experience]) => [skill, fromRetiredCurve(experience as number)])) as Skills);
