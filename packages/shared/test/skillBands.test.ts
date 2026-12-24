import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { BOOSTED_SKILLS, GAME_CONTENT, skillGuide, type ItemDefinition, type SkillId } from '../src/index.ts';

const BANDS: readonly (readonly [number, number])[] = [
  [1, 4],
  [5, 9],
  [10, 14],
  [15, 19],
  [20, 24],
  [25, 29],
  [30, 34],
  [35, 39],
  [40, 44],
  [45, 50],
];

const NEW_MATERIALS = ['copper-wire', 'brass-fittings', 'bearing-steel', 'hull-rivets', 'cell-mesh'];

const FITTINGS = ['copper-wire', 'induction-coil', 'servo', 'gyro-stabiliser', 'cell-mesh'];

const recipeLevelOf = (itemId: string): number | undefined => [...GAME_CONTENT.recipes.values()].find((recipe) => recipe.output.itemId === itemId)?.level;

const kits = [...GAME_CONTENT.items.values()].filter((item) => item.consumable?.kind === 'kit');

const boosters = [...GAME_CONTENT.items.values()].filter((item) => item.consumable?.boost);

const boostOf = (item: ItemDefinition): number => item.consumable?.boost?.levels ?? 0;

describe('skill bands', () => {
  for (const skill of ['salvage', 'refining'] as const satisfies readonly SkillId[]) {
    test(`${skill} unlocks a gather or recipe in every five-level band`, () => {
      const levels = skillGuide(GAME_CONTENT, skill)
        .filter((entry) => entry.kind === 'gather' || entry.kind === 'recipe')
        .map((entry) => entry.level);
      for (const [from, to] of BANDS) {
        assert.ok(levels.some((level) => level >= from && level <= to), `${skill} has nothing to unlock between ${from} and ${to}`);
      }
    });
  }

  test('every new salvage material feeds a recipe', () => {
    const inputs = new Set([...GAME_CONTENT.recipes.values()].flatMap((recipe) => recipe.inputs.map((input) => input.itemId)));
    for (const itemId of NEW_MATERIALS) {
      assert.ok(GAME_CONTENT.items.has(itemId), `${itemId} is not an item`);
      assert.ok(inputs.has(itemId), `${itemId} is not an input to any recipe`);
    }
  });

  test('there are fifteen field kits, each refined at a refinery', () => {
    assert.equal(kits.length, 15);
    for (const kit of kits) {
      const recipe = [...GAME_CONTENT.recipes.values()].find((candidate) => candidate.output.itemId === kit.id);
      assert.equal(recipe?.station, 'refinery', kit.id);
      assert.equal(recipe?.output.count, 1, kit.id);
      assert.equal(kit.consumable?.heal, 0, kit.id);
    }
  });

  test('every fighting skill has a medicine and Fortitude has only medicine, since kits are for weapons', () => {
    const skillsOf = (kind: 'kit' | 'medicine') => new Set(boosters.filter((item) => item.consumable?.kind === kind).map((item) => item.consumable!.boost!.skill));
    assert.deepEqual([...skillsOf('medicine')].sort(), [...BOOSTED_SKILLS].sort());
    assert.deepEqual([...skillsOf('kit')].sort(), BOOSTED_SKILLS.filter((skill) => skill !== 'fortitude').sort());
  });

  test('a medicine wears off sooner than a kit, so it is never weaker than the kit of its level', () => {
    for (const medicine of boosters.filter((item) => item.consumable?.kind === 'medicine')) {
      const { skill, durationTicks } = medicine.consumable!.boost!;
      const level = recipeLevelOf(medicine.id) ?? 0;
      for (const kit of kits.filter((item) => item.consumable?.boost?.skill === skill)) {
        assert.ok(durationTicks < kit.consumable!.boost!.durationTicks, `${medicine.id} outlasts ${kit.id}`);
        if ((recipeLevelOf(kit.id) ?? Infinity) <= level) assert.ok(boostOf(medicine) >= boostOf(kit), `${medicine.id} at ${level} is weaker than ${kit.id}`);
      }
    }
  });

  test('a later medicine for a skill is always stronger than an earlier one', () => {
    for (const skill of BOOSTED_SKILLS) {
      const line = boosters.filter((item) => item.consumable?.kind === 'medicine' && item.consumable.boost?.skill === skill).sort((a, b) => (recipeLevelOf(a.id) ?? 0) - (recipeLevelOf(b.id) ?? 0));
      line.slice(1).forEach((item, index) => assert.ok(boostOf(item) > boostOf(line[index]!), `${item.id} is no stronger than ${line[index]!.id}`));
    }
  });

  test('kit boosts strictly increase by tier and each tier has its own fitting', () => {
    const fittingOf = (item: ItemDefinition): string => {
      const recipe = [...GAME_CONTENT.recipes.values()].find((candidate) => candidate.output.itemId === item.id);
      return recipe?.inputs.map((input) => input.itemId).find((itemId) => FITTINGS.includes(itemId)) ?? '';
    };
    for (const line of ['overdrive', 'optics', 'tuning']) {
      const tiers = [1, 2, 3, 4, 5].map((tier) => GAME_CONTENT.items.get(`${line}-kit-${tier}`)).filter((item): item is ItemDefinition => item !== undefined);
      assert.equal(tiers.length, 5, line);
      tiers.slice(1).forEach((item, index) => {
        const previous = tiers[index];
        assert.ok(previous && boostOf(item) > boostOf(previous), `${item.id} is no stronger than the kit before it`);
      });
      const fittings = tiers.map(fittingOf);
      assert.ok(fittings.every((fitting) => fitting !== ''), `${line} kit missing a fitting`);
      assert.equal(new Set(fittings).size, 5, `${line} kits share a fitting`);
    }
  });
});
