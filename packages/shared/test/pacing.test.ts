import assert from 'node:assert/strict';
import { test } from 'node:test';
import { experienceForLevel, SKILL_LEVEL_CAP, type SkillId } from '../src/character/skills.ts';
import { STYLE_EXPERIENCE_PER_DAMAGE } from '../src/combat/combatMath.ts';
import { killExperience, standardIntegrity } from '../src/content/catalog/creatureKit.ts';
import { MATERIAL_LADDER } from '../src/content/catalog/items.ts';
import { GAME_CONTENT } from '../src/index.ts';
import { combatHours, lastUnlock, levelStep, questOnlyRun, skillHours, STYLES } from './pacingModel.ts';

const LAST_LEVEL = MATERIAL_LADDER.at(-1)!.level;

const PROFESSIONS: readonly SkillId[] = ['salvage', 'biochemistry', 'refining', 'engineering'];

const TRAINING: readonly (readonly [name: string, hours: (from: number, to: number) => number])[] = [
  ...STYLES.map((style) => [`the ${style} style`, (from: number, to: number) => combatHours(style, from, to)] as const),
  ...PROFESSIONS.map((skill) => [skill, (from: number, to: number) => skillHours(skill, from, to)] as const),
];

test('an on-level kill is worth between a third and two thirds of a level', () => {
  for (let level = 1; level <= LAST_LEVEL; level++) {
    const total = killExperience(level) + STYLE_EXPERIENCE_PER_DAMAGE * standardIntegrity(level);
    assert.ok(total >= levelStep(level) / 3 && total <= (levelStep(level) * 2) / 3, `level ${level}: ${total} XP a kill against a ${levelStep(level)} XP step`);
  }
});

for (const [name, hours] of TRAINING) {
  const minutes = (from: number, to: number) => hours(from, to) * 60;

  test(`${name} takes about a minute for the first level and an hour for the last`, () => {
    const first = minutes(1, 2);
    const last = minutes(SKILL_LEVEL_CAP - 1, SKILL_LEVEL_CAP);
    assert.ok(first >= 0.5 && first <= 1.5, `${first.toFixed(1)} minutes to level 2`);
    assert.ok(last >= 54 && last <= 66, `${last.toFixed(1)} minutes from ${SKILL_LEVEL_CAP - 1} to ${SKILL_LEVEL_CAP}`);
  });

  test(`${name} takes about ten or eleven hours to master in the shipped world, half of it after level 90`, () => {
    const total = hours(1, SKILL_LEVEL_CAP);
    assert.ok(total >= 10 && total <= 12, `${total.toFixed(1)} h to ${SKILL_LEVEL_CAP}`);
    assert.ok(hours(1, 50) <= 1.25, `${hours(1, 50).toFixed(2)} h to level 50`);
    assert.ok(hours(1, 90) <= total / 2, `${hours(1, 90).toFixed(1)} h of ${total.toFixed(1)} h to level 90`);
    const bands = [1, 20, 40, 60, 80].map((from, index, starts) => hours(from, starts[index + 1] ?? SKILL_LEVEL_CAP));
    bands.slice(1).forEach((band, index) => assert.ok(band > bands[index]!, `the band from ${(index + 1) * 20} takes ${band.toFixed(2)} h, and the one before it ${bands[index]!.toFixed(2)} h`));
  });
}

test('no recipe pays more than one level at the level it unlocks', () => {
  for (const recipe of GAME_CONTENT.recipes.values()) assert.ok(recipe.experience <= levelStep(recipe.level), `${recipe.id} pays ${recipe.experience} XP against a ${levelStep(recipe.level)} XP step`);
});

test('every quest together pays at most a third of the way to the last content of each skill', () => {
  const { paid, order } = questOnlyRun();
  assert.equal(order.length, GAME_CONTENT.quests.size, 'every quest can be finished on quest XP plus grinding');
  const ceiling = (skill: string): number => experienceForLevel(PROFESSIONS.includes(skill as SkillId) ? lastUnlock(skill as SkillId) : LAST_LEVEL);
  for (const [skill, amount] of Object.entries(paid)) {
    if (amount === 0 || ['closeQuarters', 'marksmanship', 'psionics'].includes(skill)) continue;
    assert.ok(amount <= ceiling(skill) / 3, `quests pay ${amount} ${skill} XP against ${ceiling(skill)} to its last content`);
  }
  const styleTotal = (paid.style ?? 0) + Math.max(paid.closeQuarters ?? 0, paid.marksmanship ?? 0, paid.psionics ?? 0);
  assert.ok(styleTotal <= ceiling('style') / 3, `quests pay ${styleTotal} combat style XP`);
});

test('no quest or offer level gate is already met by quest experience alone', () => {
  const { gates } = questOnlyRun();
  for (const gate of gates) assert.ok(gate.held < gate.gate, `${gate.questId}/${gate.where} asks ${gate.measure} ${gate.gate}, and quests alone already give ${gate.held}`);
});
