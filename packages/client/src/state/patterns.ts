import {
  COMBAT_STYLE_INFO,
  COMBAT_STYLES,
  craftingBlocker,
  gearLineOf,
  levelForExperience,
  objectiveGoal,
  WEAPON_KIND_INFO,
  type CombatStyle,
  type ItemCatalog,
  type ItemId,
  type QuestDefinition,
  type QuestId,
  type RecipeDefinition,
  type SelfState,
} from '@containment/shared';

export interface PatternSections {
  readonly wanted: readonly RecipeDefinition[];
  readonly ready: readonly RecipeDefinition[];
  readonly short: readonly RecipeDefinition[];
  readonly next: readonly RecipeDefinition[];
  readonly later: readonly RecipeDefinition[];
}

type Maker = Pick<SelfState, 'skills' | 'inventory' | 'quests' | 'equipment'>;

export const FOR_YOU_LIMIT = 8;
const READY_LIMIT = 5;
export const NEXT_LIMIT = 3;

export function itemsQuestsWant(self: Pick<SelfState, 'quests'>, quests: ReadonlyMap<QuestId, QuestDefinition>): ReadonlySet<ItemId> {
  const wanted = new Set<ItemId>();
  for (const progress of Object.values(self.quests)) {
    if (progress.status !== 'active') continue;
    quests.get(progress.questId)?.steps[progress.stepIndex]?.objectives.forEach((objective, index) => {
      if (objective.type !== 'craft' && objective.type !== 'obtainItem') return;
      if ((progress.objectiveProgress[index] ?? 0) < objectiveGoal(objective)) wanted.add(objective.itemId);
    });
  }
  return wanted;
}

export function patternSections(recipes: readonly RecipeDefinition[], self: Maker, catalog: ItemCatalog, quests: ReadonlyMap<QuestId, QuestDefinition>): PatternSections {
  const wantedItems = itemsQuestsWant(self, quests);
  const known = (recipe: RecipeDefinition): boolean => levelForExperience(self.skills[recipe.skill]) >= recipe.level;
  const unlocked = recipes.filter(known).sort((a, b) => b.level - a.level);
  const locked = recipes.filter((recipe) => !known(recipe)).sort((a, b) => a.level - b.level);
  const wanted = unlocked.filter((recipe) => wantedItems.has(recipe.output.itemId));
  const rest = unlocked.filter((recipe) => !wanted.includes(recipe));
  const makeable = (recipe: RecipeDefinition): boolean => craftingBlocker(recipe, self.skills, self.inventory, catalog) === null;
  const nextLevel = locked[0]?.level;
  return {
    wanted,
    ready: rest.filter(makeable),
    short: rest.filter((recipe) => !makeable(recipe)),
    next: locked.filter((recipe) => recipe.level === nextLevel),
    later: locked.filter((recipe) => recipe.level !== nextLevel),
  };
}

export function favouredStyle(self: Pick<SelfState, 'skills' | 'equipment'>, catalog: ItemCatalog): CombatStyle | null {
  const experience = (style: CombatStyle): number => self.skills[COMBAT_STYLE_INFO[style].skill];
  const most = Math.max(...COMBAT_STYLES.map(experience));
  const best = COMBAT_STYLES.filter((style) => experience(style) === most);
  if (best.length === 1) return best[0]!;
  const weapon = self.equipment.primary ? catalog.get(self.equipment.primary)?.equipment?.weapon : undefined;
  const worn = weapon ? WEAPON_KIND_INFO[weapon.kind].style : null;
  return worn && best.includes(worn) ? worn : null;
}

function suits(recipe: RecipeDefinition, style: CombatStyle | null, catalog: ItemCatalog): boolean {
  if (!style) return false;
  const item = catalog.get(recipe.output.itemId);
  const weapon = item?.equipment?.weapon;
  if (weapon) return WEAPON_KIND_INFO[weapon.kind].style === style;
  const boost = item?.consumable?.boost;
  if (boost) return boost.skill === COMBAT_STYLE_INFO[style].skill;
  return item ? gearLineOf(item) === COMBAT_STYLE_INFO[style].line : false;
}

export function patternsForYou(sections: PatternSections, self: Maker, catalog: ItemCatalog): PatternSections {
  const style = favouredStyle(self, catalog);
  const pick = (recipes: readonly RecipeDefinition[], limit: number): RecipeDefinition[] =>
    [...recipes].sort((a, b) => b.level - a.level || Number(suits(b, style, catalog)) - Number(suits(a, style, catalog))).slice(0, limit);
  const ready = pick(sections.ready, READY_LIMIT);
  return {
    wanted: sections.wanted,
    ready,
    short: pick(sections.short, FOR_YOU_LIMIT - ready.length),
    next: pick(sections.next, NEXT_LIMIT),
    later: [],
  };
}
