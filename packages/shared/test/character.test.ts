import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  characterDraftErrors,
  characterNameError,
  createDefaultDraft,
  experienceForLevel,
  experienceStepAt,
  fromRetiredCurve,
  levelForExperience,
  levelProgress,
  retiredExperienceForLevel,
  SKILL_CURVE,
  skillsOnCurrentCurve,
  SKILL_LEVEL_CAP,
} from '../src/index.ts';

describe('character names', () => {
  test('accepts ordinary names', () => {
    for (const name of ['Mara Voss', "D'Arcy", 'Ilse-Marie']) assert.equal(characterNameError(name), null);
  });

  test('rejects malformed and reserved names', () => {
    for (const name of ['Al', '-Hyphen', 'Mara--Voss','Name42', 'MCorp Officer', "Two''Marks"]) {
      assert.notEqual(characterNameError(name), null, name);
    }
  });
});

describe('character drafts', () => {
  const valid = { ...createDefaultDraft(), name: 'Mara Voss' };

  test('a default draft with a name is valid', () => {
    assert.deepEqual(characterDraftErrors(valid), []);
  });

  test('rejects palette values outside the allowed set', () => {
    const tampered = { ...valid, appearance: { ...valid.appearance, skinTone: '#00ff00' } };
    const errors = characterDraftErrors(tampered);
    assert.ok(errors.includes('Unknown skin tone.'));
  });
});

describe('skill curve', () => {
  test('level and experience round-trip across the whole range', () => {
    for (let level = 1; level <= SKILL_LEVEL_CAP; level++) {
      assert.equal(levelForExperience(experienceForLevel(level)), level);
    }
  });

  test('is strictly increasing', () => {
    for (let level = 2; level <= SKILL_LEVEL_CAP; level++) {
      assert.ok(experienceForLevel(level) > experienceForLevel(level - 1));
    }
  });

  test('starts at nothing, stops at the cap and asks more for every level', () => {
    assert.equal(experienceForLevel(1), 0);
    assert.equal(experienceForLevel(SKILL_LEVEL_CAP + 1), experienceForLevel(SKILL_LEVEL_CAP));
    for (let level = 2; level < SKILL_LEVEL_CAP; level++) assert.ok(experienceStepAt(level) > experienceStepAt(level - 1), `level ${level}`);
  });

  test('is back-loaded: half of all experience lies in the last quarter of the levels', () => {
    assert.ok(experienceForLevel(SKILL_LEVEL_CAP * 0.75) < experienceForLevel(SKILL_LEVEL_CAP) / 2);
  });
});

describe('experience saved on the retired curve', () => {
  test('keeps every level and the way to the next one', () => {
    for (let level = 1; level < SKILL_LEVEL_CAP; level++) {
      const floor = retiredExperienceForLevel(level);
      const step = retiredExperienceForLevel(level + 1) - floor;
      assert.equal(fromRetiredCurve(floor), experienceForLevel(level));
      assert.equal(levelForExperience(fromRetiredCurve(floor + step - 0.1)), level);
      assert.ok(Math.abs(levelProgress(fromRetiredCurve(floor + step / 2)) - 0.5) < 0.01, `level ${level}`);
    }
    assert.equal(fromRetiredCurve(retiredExperienceForLevel(SKILL_LEVEL_CAP) + 5000), experienceForLevel(SKILL_LEVEL_CAP));
  });

  test('is converted once', () => {
    const converted = skillsOnCurrentCurve({ salvage: retiredExperienceForLevel(40) }, undefined);
    assert.equal(levelForExperience(converted.salvage), 40);
    assert.equal(skillsOnCurrentCurve(converted, SKILL_CURVE), converted);
  });
});
