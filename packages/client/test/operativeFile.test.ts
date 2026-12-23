import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { experienceForLevel, GAME_CONTENT, GEAR_MOTIFS, gearLineOf, SKILL_IDS, type CharacterSummary, type SkillExperience } from '@containment/shared';
import { barefacedGear, FITTING_WEAPONS, fittingFor, latestFile, objectiveOf, placeLine, placeOf, sinceLabel, strongestSkills } from '../src/state/operativeFile.ts';
import { steppedIndex } from '../src/ui/choiceGroup.ts';

const skills = (levels: Partial<Record<(typeof SKILL_IDS)[number], number>>): SkillExperience =>
  Object.fromEntries(SKILL_IDS.map((id) => [id, experienceForLevel(levels[id] ?? 1)])) as SkillExperience;

describe('what a personnel file shows', () => {
  test('a place reads from the spot outwards without repeating itself', () => {
    assert.equal(placeLine(placeOf(GAME_CONTENT, GAME_CONTENT.newCharacter.startingLocation)), 'Rinse Row Pier · Floodline · New Meridian');
    assert.equal(placeLine({ spot: 'Reservoir', district: 'Reservoir', city: 'Works' }), 'Reservoir · Works');
    assert.equal(placeLine({ spot: 'Turbine Hall', district: 'Stillwater Works', city: 'W1 · Stillwater Works' }), 'Turbine Hall · W1 · Stillwater Works');
  });

  test('only trained skills are listed, strongest first', () => {
    assert.deepEqual(strongestSkills(skills({}), 4), []);
    assert.deepEqual(strongestSkills(skills({ salvage: 8, psionics: 20, research: 3 }), 2), [{ id: 'psionics', level: 20 }, { id: 'salvage', level: 8 }]);
  });

  test('a new recruit is sent to the opening quest', () => {
    const questId = GAME_CONTENT.newCharacter.startingQuestId!;
    const quest = GAME_CONTENT.quests.get(questId)!;
    const quests = { [questId]: { questId, status: 'active', stepIndex: 0, stepId: quest.steps[0]!.id, objectiveProgress: quest.steps[0]!.objectives.map(() => 0) } } as CharacterSummary['quests'];
    assert.deepEqual(objectiveOf(GAME_CONTENT, { quests }, null), { quest: quest.name, step: quest.steps[0]!.objectives[0]!.label });
  });

  test('the file played last is opened first', () => {
    const file = (id: string, lastPlayedAt: number) => ({ id, lastPlayedAt }) as CharacterSummary;
    assert.equal(latestFile([file('a', 5), file('b', 9), file('c', 7)])?.id, 'b');
    assert.equal(latestFile([]), undefined);
  });

  test('portraits keep the face clear of helmets and visors', () => {
    assert.deepEqual(barefacedGear({ head: 'scrap-helmet', torso: 'scrap-carapace' }), ['scrap-carapace']);
  });

  test('time since play is told in the largest whole unit', () => {
    const now = 1_000_000_000_000;
    assert.equal(sinceLabel(now + 5_000, now), 'just now');
    assert.equal(sinceLabel(now - 3 * 60_000, now), '3 minutes ago');
    assert.equal(sinceLabel(now - 26 * 3_600_000, now), 'yesterday');
  });
});

describe('the fitting room', () => {
  test('every gear line dresses the body, leaves the face bare and carries its weapon', () => {
    for (const line of GEAR_MOTIFS) {
      const outfit = fittingFor(GAME_CONTENT, line);
      const slots = outfit.map(({ equipment }) => equipment!.slot);
      assert.equal(new Set(slots).size, slots.length, line);
      assert.ok(['torso', 'legs', 'feet'].every((slot) => slots.some((worn) => worn === slot)), line);
      assert.ok(!slots.includes('head'), line);
      assert.ok(outfit.every((item) => item.equipment!.weapon || gearLineOf(item) === line), line);
      assert.equal(outfit.filter((item) => item.equipment!.weapon?.kind === FITTING_WEAPONS[line]).length, 1, line);
    }
  });
});

describe('arrow keys in a choice group', () => {
  test('step, wrap and jump to either end', () => {
    assert.equal(steppedIndex('ArrowRight', 0, 3), 1);
    assert.equal(steppedIndex('ArrowUp', 0, 3), 2);
    assert.equal(steppedIndex('End', 0, 3), 2);
    assert.equal(steppedIndex('Home', 2, 3), 0);
    assert.equal(steppedIndex('Enter', 1, 3), null);
  });
});
