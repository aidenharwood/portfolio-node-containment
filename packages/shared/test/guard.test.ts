import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStartingSkills, creatureDefence, experienceForLevel, findContentIssues, GUARD_STRONG_FACTOR, GUARD_WEAK_FACTOR, isConditionMet, weaknessOf, type ConditionContext } from '@containment/shared';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';

const contextWith = (salvage: number): ConditionContext => ({
  countItem: () => 0,
  questStanding: () => ({ status: 'notStarted' }),
  questPoints: () => 0,
  hasFlag: () => false,
  skills: createStartingSkills({ salvage: experienceForLevel(salvage) }),
});

test('a skillLevel condition passes at or above the level', () => {
  const condition = { type: 'skillLevel', skill: 'salvage', atLeast: 12 } as const;
  assert.equal(isConditionMet(condition, contextWith(11)), false);
  assert.equal(isConditionMet(condition, contextWith(12)), true);
  assert.equal(isConditionMet(condition, contextWith(40)), true);
});

test('the fixture content stays valid with guarded creatures in it', () => {
  assert.ok([...FIXTURE_CONTENT.creatures.values()].some((creature) => creature.guard !== undefined));
  assert.deepEqual(findContentIssues(FIXTURE_CONTENT), []);
});

test('a guard follows the triangle', () => {
  const byGuard = (id: string) => {
    const creature = FIXTURE_CONTENT.creatures.get(id);
    assert.ok(creature);
    return creature;
  };
  assert.equal(weaknessOf(byGuard('hollow-warden')), 'psionic');
  assert.equal(weaknessOf(byGuard('gloam-mite')), 'melee');
  assert.equal(weaknessOf(byGuard('elder-mite')), 'ranged');
  assert.equal(weaknessOf(byGuard('training-drone')), null);
  const golem = byGuard('hollow-warden');
  assert.equal(creatureDefence(golem, 'melee'), Math.round(golem.defence * GUARD_STRONG_FACTOR));
  assert.equal(creatureDefence(golem, 'psionic'), Math.round(golem.defence * GUARD_WEAK_FACTOR));
  const host = byGuard('elder-mite');
  assert.equal(creatureDefence(host, 'melee'), host.defence);
});
