import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { containmentThreshold, findContentIssues, isWeakened, isWithinContainmentReach, normalizeSkills, SKILL_IDS, type CreatureDefinition } from '../src/index.ts';
import { FIXTURE_CONTENT } from './fixtures/world/index.ts';

const creature = (id: string): CreatureDefinition => {
  const definition = FIXTURE_CONTENT.creatures.get(id);
  assert.ok(definition, `missing creature ${id}`);
  return definition;
};

describe('taking a creature alive', () => {
  test('it is weak enough at a quarter of its integrity, never at zero', () => {
    assert.equal(containmentThreshold(102), 25);
    assert.equal(containmentThreshold(3), 1);
    assert.ok(isWeakened(25, 102));
    assert.ok(!isWeakened(26, 102));
    assert.ok(!isWeakened(0, 102));
  });

  test('reach is measured to the nearest tile of a large specimen', () => {
    const always = () => true;
    assert.equal(isWithinContainmentReach({ x: 6, y: 4 }, { position: { x: 3, y: 4 }, size: 2 }, always), true);
    assert.equal(isWithinContainmentReach({ x: 6, y: 4 }, { position: { x: 3, y: 4 }, size: 1 }, always), false);
  });
});

test('a save from before Research was removed keeps its levels as Salvage, and its old experience stays on file', () => {
  const skills = normalizeSkills({ salvage: 40, research: 900, containment: 70, psionics: 12 });
  assert.equal(skills.salvage, 900);
  assert.equal(skills.psionics, 12);
  assert.deepEqual(normalizeSkills(skills), skills);
  assert.equal(normalizeSkills({ salvage: 2000, research: 900 }).salvage, 2000);
  assert.ok(!(SKILL_IDS as readonly string[]).includes('research'));
});

describe('relentless training creatures', () => {
  const relentless = [...FIXTURE_CONTENT.creatures.values()].filter((definition) => definition.relentless);

  test('they hit softly and drop nothing', () => {
    for (const definition of relentless) {
      assert.ok(definition.aggressive);
      assert.ok(definition.attack.maxHit <= 2);
      assert.equal(definition.loot.length, 0);
    }
  });

  test('integrity flags a relentless creature that drops loot', () => {
    const mite = creature('lint-mite');
    const creatures = new Map(FIXTURE_CONTENT.creatures);
    creatures.set(mite.id, { ...mite, loot: [{ itemId: 'medgel', count: 1, chance: 0.5 }] });
    const issues = findContentIssues({ ...FIXTURE_CONTENT, creatures });
    assert.ok(issues.some((issue) => issue.startsWith('creature lint-mite') && issue.includes('no loot')));
  });
});
