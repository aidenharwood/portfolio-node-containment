import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { GAME_CONTENT, GEAR_MOTIFS, gearLineOf, type CharacterSummary } from '@containment/shared';
import { barefacedGear, FITTING_WEAPONS, fittingFor, latestFile, placeLine, placeOf, sinceLabel } from '../src/state/operativeFile.ts';
import { steppedIndex } from '../src/ui/choiceGroup.ts';

describe('what a personnel file shows', () => {
  test('a place reads from the spot outwards without repeating itself', () => {
    assert.equal(placeLine(placeOf(GAME_CONTENT, GAME_CONTENT.newCharacter.startingLocation)), 'Drying Room · MCorp Reception');
    assert.equal(placeLine({ spot: 'Reservoir', district: 'Reservoir', city: 'Works' }), 'Reservoir · Works');
    assert.equal(placeLine({ spot: 'Turbine Hall', district: 'Stillwater Works', city: 'W1 · Stillwater Works' }), 'Turbine Hall · W1 · Stillwater Works');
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
