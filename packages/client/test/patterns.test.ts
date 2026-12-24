import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, COMBAT_STYLE_INFO, createEmptyInventory, createStartingSkills, experienceForLevel, GAME_CONTENT, gearLineOf, WEAPON_KIND_INFO, type CraftingStation, type SelfState } from '@containment/shared';
import { favouredStyle, FOR_YOU_LIMIT, NEXT_LIMIT, patternsForYou, patternSections } from '../src/state/patterns.ts';

const { items, quests } = GAME_CONTENT;
const at = (station: CraftingStation) => [...GAME_CONTENT.recipes.values()].filter((recipe) => recipe.station === station);
const maker = (change: Partial<SelfState> = {}): SelfState => ({ skills: createStartingSkills({}), inventory: createEmptyInventory(), equipment: {}, quests: {}, ...change }) as SelfState;
const forYou = (self: SelfState, station: CraftingStation = 'fabricator') => patternsForYou(patternSections(at(station), self, items, quests), self, items);
const carrying = (itemId: string, count: number) => addItem(createEmptyInventory(), items, itemId, count).inventory;

test('the sections hold every pattern of a station once, whatever the maker can do', () => {
  for (const station of ['fabricator', 'refinery', 'synthesiser', 'cooker'] as const) for (const level of [1, 10, 26, 60]) {
    const experience = experienceForLevel(level);
    const { wanted, ready, short, next, later } = patternSections(at(station), maker({ skills: createStartingSkills({ engineering: experience, refining: experience, biochemistry: experience }) }), items, quests);
    const ids = [wanted, ready, short, next, later].flat().map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length, `${station} at ${level}`);
    assert.equal(ids.length, at(station).length, `${station} at ${level}`);
  }
});

test('a newcomer sees a dozen patterns at the fabricator, not all of them', () => {
  const { wanted, ready, short, next, later } = forYou(maker());
  assert.equal(wanted.length + ready.length, 0);
  assert.equal(short.length, FOR_YOU_LIMIT);
  assert.ok(short.every(({ level }) => level === 1));
  assert.ok(next.length > 0 && next.length <= NEXT_LIMIT);
  assert.ok(next.every(({ level }) => level > 1));
  assert.deepEqual(later, []);
});

test('what a quest asks for comes first, then what can be made now, best first', () => {
  const tutorial = quests.get(GAME_CONTENT.newCharacter.startingQuestId!)!;
  const stepIndex = tutorial.steps.findIndex(({ id }) => id === 'fabricate');
  const active = { [tutorial.id]: { questId: tutorial.id, status: 'active', stepId: 'fabricate', stepIndex, objectiveProgress: [0] } } as const;
  const sections = forYou(maker({ quests: active, inventory: carrying('scrap-plating', 5) }));
  assert.deepEqual(sections.wanted.map(({ output }) => output.itemId), ['scrap-gauntlets']);
  assert.ok(sections.ready.length > 0);
  assert.ok(sections.ready.every(({ output }) => output.itemId !== 'scrap-gauntlets'));
  const levels = forYou(maker({ skills: createStartingSkills({ engineering: experienceForLevel(20) }), inventory: carrying('scrap-plating', 5) })).short.map(({ level }) => level);
  assert.equal(levels[0], 20);
});

test('patterns lean to the style the maker fights in', () => {
  for (const style of ['melee', 'ranged', 'psionic'] as const) {
    const self = maker({ skills: createStartingSkills({ [COMBAT_STYLE_INFO[style].skill]: 500 }) });
    assert.equal(favouredStyle(self, items), style);
    for (const { output } of forYou(self).short) {
      const item = items.get(output.itemId)!;
      const weapon = item.equipment?.weapon;
      assert.ok(weapon ? WEAPON_KIND_INFO[weapon.kind].style === style : gearLineOf(item) === COMBAT_STYLE_INFO[style].line, `${item.name} for ${style}`);
    }
  }
  assert.equal(favouredStyle(maker(), items), null);
  assert.equal(favouredStyle(maker({ equipment: { primary: 'scrap-coil-pistol' } }), items), 'ranged');
});

test('every station opens on a short list, and the synthesiser and cooker are no exception', () => {
  for (const station of ['fabricator', 'refinery', 'synthesiser', 'cooker'] as const) for (const level of [1, 12, 30, 60]) {
    const experience = experienceForLevel(level);
    const { wanted, ready, short, next } = forYou(maker({ skills: createStartingSkills({ engineering: experience, refining: experience, biochemistry: experience }) }), station);
    const shown = [wanted, ready, short, next].flat();
    assert.ok(shown.length > 0 && shown.length <= FOR_YOU_LIMIT + NEXT_LIMIT, `${station} at ${level} shows ${shown.length}`);
  }
});

test('of the kits at one level, the one for the maker’s own weapon comes first', () => {
  for (const style of ['melee', 'ranged', 'psionic'] as const) {
    const { skill } = COMBAT_STYLE_INFO[style];
    const self = maker({ skills: createStartingSkills({ [skill]: 500, refining: experienceForLevel(8) }) });
    assert.equal(items.get(forYou(self, 'refinery').short[0]!.output.itemId)?.consumable?.boost?.skill, skill);
  }
});
