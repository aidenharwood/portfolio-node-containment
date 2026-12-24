import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyBoost, boostedLevels, boostViews, describeBoost, expireBoosts, formatBoostDuration, isOutdone, restoreBoosts, storeBoosts, type ConsumableBoost } from '../src/character/boosts.ts';
import { shieldedHazardDamage } from '../src/combat/combatMath.ts';
import { COMBAT_STYLE_INFO, COMBAT_STYLES, createStartingSkills, deriveCombatProfile, equipmentStats, experienceForLevel, GAME_CONTENT, PROFILE_STAT_IDS, type SkillBoosts } from '../src/index.ts';

const salve: ConsumableBoost = { skill: 'fortitude', levels: 8, durationTicks: 100 };
const tonic: ConsumableBoost = { skill: 'psionics', levels: 2, durationTicks: 10 };

test('the same medicine refreshes its boost instead of stacking', () => {
  const again = applyBoost(applyBoost([], 'salve', salve, 0), 'salve', salve, 50);
  assert.equal(again.length, 1);
  assert.equal(again[0]?.expiresAtTick, 150);
});

test('two boosts to one skill count as the stronger, and boosts to different skills both count', () => {
  const boosts = applyBoost(applyBoost(applyBoost([], 'salve', salve, 0), 'bloom', { ...salve, levels: 12 }, 0), 'tonic', tonic, 0);
  assert.deepEqual(boostedLevels(boosts), { fortitude: 12, psionics: 2 });
  assert.equal(isOutdone(boosts, 'salve'), true);
  assert.equal(isOutdone(boosts, 'bloom'), false);
  assert.equal(isOutdone(boosts, 'tonic'), false);
  assert.equal(isOutdone(boosts, 'never taken'), false);
});

test('a boost does exactly what that many levels in its one skill would, and nothing else', () => {
  const noGear = equipmentStats({}, GAME_CONTENT.items);
  const at = (levels: Partial<Record<'closeQuarters' | 'marksmanship' | 'psionics' | 'fortitude', number>>, boosts: SkillBoosts = {}) =>
    deriveCombatProfile(createStartingSkills(Object.fromEntries(Object.entries(levels).map(([skill, level]) => [skill, experienceForLevel(level)]))), noGear, boosts);
  for (const style of COMBAT_STYLES) {
    const { skill } = COMBAT_STYLE_INFO[style];
    const boosted = at({}, { [skill]: 5 });
    assert.deepEqual(boosted, at({ [skill]: 6 }), skill);
    assert.deepEqual(PROFILE_STAT_IDS.filter((id) => boosted[id] !== at({})[id]), [`${style}Rating`], skill);
  }
  const tough = at({}, { fortitude: 5 });
  assert.deepEqual(tough, at({ fortitude: 6 }));
  assert.deepEqual(PROFILE_STAT_IDS.filter((id) => tough[id] !== at({})[id]), ['integrity', 'meleeDefence', 'rangedDefence', 'psionicDefence', 'hazardResistance']);
});

test('boosts expire on their tick and report what is left', () => {
  const boosts = applyBoost([], 'tonic', tonic, 0);
  assert.equal(boostViews(boosts, 4, 300)[0]?.remainingMs, 1800);
  assert.equal(expireBoosts(boosts, 9).expired.length, 0);
  assert.equal(expireBoosts(boosts, 10).expired.length, 1);
});

test('boosts read as a skill and a clock', () => {
  assert.equal(describeBoost({ skill: 'marksmanship', levels: 8 }), '+8 Marksmanship');
  assert.equal(formatBoostDuration(240_000), '4:00');
  assert.equal(formatBoostDuration(61_500), '1:02');
});

test('a refreshed boost keeps its place in the bar', () => {
  const boosts = applyBoost(applyBoost(applyBoost([], 'salve', salve, 0), 'tonic', tonic, 0), 'salve', salve, 40);
  assert.deepEqual(boosts.map((boost) => boost.itemId), ['salve', 'tonic']);
});

test('boosts survive logout with the time they had left', () => {
  const stored = storeBoosts(applyBoost([], 'salve', salve, 0), 30);
  assert.deepEqual(stored, [{ itemId: 'salve', remainingTicks: 70 }]);
  const restored = restoreBoosts(stored, (itemId) => (itemId === 'salve' ? salve : undefined), 500);
  assert.equal(restored[0]?.expiresAtTick, 570);
  assert.deepEqual(boostedLevels(restored), { fortitude: 8 });
  assert.equal(boostViews(restored, 500, 300)[0]?.durationMs, 30_000);
  assert.deepEqual(restoreBoosts([{ itemId: 'gone', remainingTicks: 5 }], () => undefined, 0), []);
});

test('hazard shielding softens hazard damage but never to nothing', () => {
  assert.equal(shieldedHazardDamage(10, 0), 10);
  assert.equal(shieldedHazardDamage(10, 40), 5);
  assert.equal(shieldedHazardDamage(1, 400), 1);
  assert.equal(shieldedHazardDamage(0, 10), 0);
});
