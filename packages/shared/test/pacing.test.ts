import assert from 'node:assert/strict';
import { test } from 'node:test';
import { experienceForLevel, type SkillId } from '../src/character/skills.ts';
import { STYLE_EXPERIENCE_PER_DAMAGE } from '../src/combat/combatMath.ts';
import { containmentExperience } from '../src/combat/containment.ts';
import type { CreatureDefinition } from '../src/combat/creatures.ts';
import { beast, killExperience, standardIntegrity } from '../src/content/catalog/creatureKit.ts';
import { MATERIAL_LADDER } from '../src/content/catalog/items.ts';
import { GAME_CONTENT } from '../src/index.ts';
import { bestMethod, combatHours, containMethods, gatherMethods, lastUnlock, levelStep, questOnlyRun, skillHours, studyMethods, STYLES, type Style } from './pacingModel.ts';

const LAST_LEVEL = MATERIAL_LADDER.at(-1)!.level;
const CREATURE_STEP = 3;

const fightersOf = (style: Style, containable = false): CreatureDefinition[] =>
  Array.from({ length: Math.ceil(LAST_LEVEL / CREATURE_STEP) }, (_, index) => 1 + index * CREATURE_STEP).map((level) =>
    beast({
      id: `standard-${level}`, name: `Standard ${level}`, examine: 'Made by the creature kit alone.', model: 'monitor', level, style, loot: [],
      ...(containable ? { containment: { containmentClass: 'safe' as const, requiredLevel: level, procedures: '', loot: [] } } : {}),
    }),
  );

test('an on-level kill is worth between a fortieth and a thirtieth of a level', () => {
  for (let level = 1; level <= LAST_LEVEL; level++) {
    const total = killExperience(level) + STYLE_EXPERIENCE_PER_DAMAGE * standardIntegrity(level);
    assert.ok(total >= levelStep(level) / 40 - 0.1 && total <= levelStep(level) / 30, `level ${level}: ${total} XP a kill against a ${levelStep(level)} XP step`);
  }
});

for (const style of STYLES) {
  test(`one ${style} style takes 20 to 30 hours of fighting creatures from the kit to reach level ${LAST_LEVEL}, and keeps climbing more slowly after`, () => {
    const creatures = fightersOf(style);
    const hours = combatHours(style, 1, LAST_LEVEL, creatures);
    assert.ok(hours >= 20 && hours <= 30, `${style}: ${hours.toFixed(1)} h to ${LAST_LEVEL}`);
    const beyond = combatHours(style, LAST_LEVEL, 99, creatures);
    assert.ok(Number.isFinite(beyond) && beyond / (99 - LAST_LEVEL) > hours / (LAST_LEVEL - 1), `${style}: ${beyond.toFixed(1)} h from ${LAST_LEVEL} to 99`);
  });
}

const PROFESSIONS: readonly SkillId[] = ['salvage', 'research', 'biochemistry', 'refining', 'engineering'];

for (const skill of PROFESSIONS) {
  test(`${skill} reaches its last unlock in 14 to 26 hours of its best training`, () => {
    const last = lastUnlock(skill);
    const hours = skillHours(skill, 1, last);
    assert.ok(hours >= 14 && hours <= 26, `${skill}: ${hours.toFixed(1)} h to ${last}`);
  });
}

test(`containing creatures from the kit reaches level ${LAST_LEVEL} in 14 to 26 hours, and a harder one always pays more a catch and keeps its hourly pace`, () => {
  const creatures = fightersOf('melee', true);
  const methods = containMethods(creatures);
  const hours = skillHours('containment', 1, LAST_LEVEL, methods);
  assert.ok(hours >= 14 && hours <= 26, `${hours.toFixed(1)} h to ${LAST_LEVEL}`);
  for (const [index, method] of methods.entries()) {
    if (index > 0) assert.ok(containmentExperience(creatures[index]!) > containmentExperience(creatures[index - 1]!), method.name);
    const earlier = methods[index - 2];
    if (earlier) assert.ok(method.perTick(method.level + 5) > earlier.perTick(method.level + 5) * 0.8, `${method.name} against ${earlier.name}`);
  }
});

test('repeat study is a real Research method, close to the best trace', () => {
  for (const level of [20, 30, 40, 50]) {
    const study = bestMethod(studyMethods(fightersOf('melee')), level);
    const trace = bestMethod(gatherMethods('research'), level);
    assert.ok(study && trace, `research methods at ${level}`);
    assert.ok(study.perTick >= trace.perTick * 0.6 && study.perTick <= trace.perTick * 1.6, `at ${level} ${study.method.name} pays ${(study.perTick * 12000).toFixed(0)}/h against ${trace.method.name}'s ${(trace.perTick * 12000).toFixed(0)}/h`);
  }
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
