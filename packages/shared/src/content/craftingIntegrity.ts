import type { CreatureDefinition } from '../combat/creatures.ts';
import type { GatheringSource } from '../crafting/gathering.ts';
import type { ItemDefinition } from '../gear/items.ts';
import type { ItemId } from '../ids.ts';
import type { GameContent } from './gameContent.ts';
import { questsRewarding } from './questIntegrity.ts';

export const gatheringSourcesOf = (content: GameContent, objectId: string): GatheringSource[] =>
  (content.worldObjects.get(objectId)?.interactions ?? []).flatMap((interaction) => (interaction.gather ? [interaction.gather] : []));

const shopsOpenedBy = (content: GameContent, objectId: string): string[] =>
  (content.worldObjects.get(objectId)?.interactions ?? []).flatMap(({ effects }) => effects.flatMap((effect) => (effect.type === 'openShop' ? [effect.shopId] : [])));

export function rawSourcesOf(content: GameContent): ReadonlySet<ItemId> {
  const sources = new Set<ItemId>();
  const sell = (shopId: string | undefined): void => {
    for (const listing of (shopId === undefined ? undefined : content.shops.get(shopId)?.listings) ?? []) sources.add(listing.itemId);
  };
  for (const district of content.districts.values()) {
    for (const placement of district.objects) {
      for (const source of gatheringSourcesOf(content, placement.objectId)) sources.add(source.itemId);
      shopsOpenedBy(content, placement.objectId).forEach(sell);
    }
    for (const placement of district.creatures ?? []) for (const entry of content.creatures.get(placement.creatureId)?.loot ?? []) sources.add(entry.itemId);
    for (const placement of district.npcs) sell(content.npcs.get(placement.npcId)?.shopId);
  }
  return sources;
}

export function obtainableItemsOf(content: GameContent): ReadonlySet<ItemId> {
  const obtainable = new Set(rawSourcesOf(content));
  for (let before = -1; before !== obtainable.size; ) {
    before = obtainable.size;
    for (const recipe of content.recipes.values()) if (recipe.inputs.every((input) => obtainable.has(input.itemId))) obtainable.add(recipe.output.itemId);
  }
  return obtainable;
}

function placedDroppers(content: GameContent): Map<ItemId, CreatureDefinition[]> {
  const droppers = new Map<ItemId, CreatureDefinition[]>();
  const placed = new Set([...content.districts.values()].flatMap((zone) => (zone.creatures ?? []).map((placement) => placement.creatureId)));
  for (const creatureId of placed) {
    const creature = content.creatures.get(creatureId);
    for (const entry of creature?.loot ?? []) {
      if (creature) droppers.set(entry.itemId, [...(droppers.get(entry.itemId) ?? []), creature]);
    }
  }
  return droppers;
}

const highestRequirement = (item: ItemDefinition | undefined): number =>
  Math.max(1, ...Object.values(item?.equipment?.requirements?.skills ?? {}).map((level) => level ?? 1));

function consumedByEffects(root: unknown, found: Set<ItemId> = new Set()): Set<ItemId> {
  if (Array.isArray(root)) for (const entry of root) consumedByEffects(entry, found);
  else if (root && typeof root === 'object') {
    const record = root as Record<string, unknown>;
    if ((record.type === 'takeItem' || record.type === 'useItem') && typeof record.itemId === 'string') found.add(record.itemId);
    for (const value of Object.values(record)) consumedByEffects(value, found);
  }
  return found;
}

export function findMaterialSinkIssues(content: GameContent): string[] {
  const consumed = new Set<ItemId>([...content.recipes.values()].flatMap((recipe) => recipe.inputs.map((input) => input.itemId)));
  for (const itemId of consumedByEffects([...content.dialogues.values(), ...content.quests.values(), ...content.worldObjects.values()])) consumed.add(itemId);
  const produced = new Set<ItemId>([...content.recipes.values()].map((recipe) => recipe.output.itemId));
  for (const object of content.worldObjects.values()) {
    for (const source of gatheringSourcesOf(content, object.id)) produced.add(source.itemId);
  }
  const issues: string[] = [];
  for (const item of content.items.values()) {
    if (item.category !== 'material' || !produced.has(item.id) || consumed.has(item.id)) continue;
    issues.push(`item ${item.id}: a material that is crafted or gathered needs a recipe, quest or shop that consumes it`);
  }
  return issues;
}

export function findCraftingIssues(content: GameContent): string[] {
  const issues: string[] = [];
  const report = (where: string, problem: string) => issues.push(`${where}: ${problem}`);
  const outputs = new Set([...content.recipes.values()].map((recipe) => recipe.output.itemId));

  for (const recipe of content.recipes.values()) {
    const where = `recipe ${recipe.id}`;
    if (recipe.level < 1) report(where, 'level must be at least 1');
    if (recipe.ticks < 1) report(where, 'ticks must be at least 1');
    if (recipe.inputs.length === 0) report(where, 'needs at least one input');
    for (const ingredient of [...recipe.inputs, recipe.output]) {
      if (!content.items.has(ingredient.itemId)) report(where, `unknown item "${ingredient.itemId}"`);
      if (ingredient.count < 1) report(where, `count for "${ingredient.itemId}" must be positive`);
    }
    const output = content.items.get(recipe.output.itemId);
    if (output?.equipment && recipe.station !== 'fabricator') report(where, 'equipment is assembled at a fabricator');
    if (output?.consumable?.kind === 'medicine' && recipe.station !== 'synthesiser') report(where, 'medicine is synthesised at a bio-synthesiser');
    if (output?.consumable?.kind === 'food' && recipe.station !== 'cooker') report(where, 'food is cooked at a cooker');
    if (output?.consumable?.kind === 'kit' && recipe.station !== 'refinery') report(where, 'a kit is refined at a refinery');
    if (output?.equipment && recipe.level < highestRequirement(output)) {
      report(where, `crafting level ${recipe.level} is below the item's equip requirement ${highestRequirement(output)}`);
    }
  }

  const droppers = placedDroppers(content);
  for (const item of content.items.values()) {
    if (item.mastery || item.amends) continue;
    if (item.unique) {
      const where = `item ${item.id}`;
      if (!item.equipment) report(where, 'only gear can be a unique drop');
      if (outputs.has(item.id)) report(where, 'a unique drop has no crafting recipe');
      const sources = droppers.get(item.id) ?? [];
      const prizes = questsRewarding(content, item.id);
      if (sources.length === 0 && prizes.length === 0) report(where, 'a unique piece must be in the loot of a placed creature or the rewards of a quest');
      for (const quest of prizes) {
        const level = quest.recommendedLevel ?? 1;
        if (highestRequirement(item) > level) report(where, `equip requirement ${highestRequirement(item)} is above the level ${level} of ${quest.id}, which gives it`);
      }
      const strongest = Math.max(0, ...sources.map((source) => source.level));
      if (sources.length > 0 && highestRequirement(item) > strongest) {
        report(where, `equip requirement ${highestRequirement(item)} is above the level ${strongest} of any creature that drops it`);
      }
      for (const source of sources) {
        const chance = source.loot.find((entry) => entry.itemId === item.id)?.chance ?? 0;
        if (chance >= 1) report(where, `${source.id} always drops it, so it is not a rare drop`);
      }
    } else if ((item.equipment || item.consumable) && !outputs.has(item.id)) {
      report(`item ${item.id}`, 'every piece of gear and consumable needs a crafting recipe');
    }
  }

  for (const object of content.worldObjects.values()) {
    for (const source of gatheringSourcesOf(content, object.id)) {
      if (!content.items.has(source.itemId)) report(`object ${object.id}`, `gathers unknown item "${source.itemId}"`);
      if (source.level < 1 || source.attemptTicks < 1 || source.charges < 1) report(`object ${object.id}`, 'gathering level, ticks and charges must be positive');
    }
  }

  const obtainable = obtainableItemsOf(content);
  for (const recipe of content.recipes.values()) {
    const output = content.items.get(recipe.output.itemId);
    if (!output?.equipment && !output?.consumable) continue;
    for (const input of recipe.inputs) if (!obtainable.has(input.itemId)) report(`recipe ${recipe.id}`, `"${input.itemId}" has no source in any district`);
  }

  issues.push(...findMaterialSinkIssues(content));

  return issues;
}
