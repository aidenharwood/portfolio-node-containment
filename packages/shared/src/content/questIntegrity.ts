import { dialogueEffects } from '../dialogue/dialogue.ts';
import type { ItemId } from '../ids.ts';
import type { QuestDefinition } from '../quests/questDefinition.ts';
import { questOfferConditions } from '../quests/questRequirements.ts';
import { questPointsOf } from '../quests/questProgress.ts';
import { givenItems, type GameEffect } from '../rules/effects.ts';
import { tileKey, type TilePoint } from '../world/geometry.ts';
import type { ResolvedLevel } from '../world/levelLayout.ts';
import { placeLockAt } from '../world/placeLocks.ts';
import type { GameContent } from './gameContent.ts';
import { frontTileOf } from '../world/storeys.ts';
import { locate } from './levelIndex.ts';
import { climbsOf, walkGridOf } from './levelIntegrity.ts';

const stepEffects = (quest: QuestDefinition): GameEffect[] => quest.steps.flatMap((step) => [...(step.onComplete ?? []), ...(step.outcomes ?? []).flat()]);

export const questEffects = (quest: QuestDefinition): GameEffect[] => [...quest.rewards, ...stepEffects(quest)];

export const questsRewarding = (content: Pick<GameContent, 'quests'>, itemId: ItemId): QuestDefinition[] =>
  [...content.quests.values()].filter((quest) => givenItems(quest.rewards).some((grant) => grant.itemId === itemId));

function flagsSetBy(content: GameContent): Set<string> {
  const effects = [
    ...[...content.quests.values()].flatMap(questEffects),
    ...[...content.dialogues.values()].flatMap(dialogueEffects),
    ...[...content.worldObjects.values()].flatMap(({ interactions }) => interactions.flatMap((interaction) => interaction.effects)),
  ];
  return new Set(effects.flatMap((effect) => (effect.type === 'setFlag' ? [effect.flag] : [])));
}

function walkFrom(content: GameContent, level: ResolvedLevel, starts: readonly TilePoint[]): TilePoint[] {
  const grid = walkGridOf(content, level);
  const seen = new Set(starts.map(tileKey));
  const queue = [...starts];
  for (let index = 0; index < queue.length; index++) {
    const { x, y } = queue[index]!;
    for (const next of [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }]) {
      if (seen.has(tileKey(next)) || !grid.isWalkable(next)) continue;
      seen.add(tileKey(next));
      queue.push(next);
    }
  }
  return queue;
}

function landingsOn(content: GameContent, level: ResolvedLevel): TilePoint[] {
  const climbs = climbsOf(content, level).map(({ definition, placement }) => frontTileOf(definition, placement));
  const rides = [...content.worldObjects.values()]
    .flatMap(({ interactions }) => interactions.flatMap(({ effects }) => effects))
    .flatMap((effect) => (effect.type === 'teleport' ? [locate(content, effect.districtId, effect.position)] : []))
    .flatMap((arrival) => (arrival?.levelId === level.id ? [arrival.position] : []));
  return [...climbs, ...rides];
}

function findLockIssues(content: GameContent): string[] {
  const issues: string[] = [];
  const settable = flagsSetBy(content);
  const ids = new Set<string>();
  for (const lock of content.placeLocks ?? []) {
    const report = (problem: string) => issues.push(`lock ${lock.id}: ${problem}`);
    if (ids.has(lock.id)) report('is listed twice');
    ids.add(lock.id);
    if (lock.conditions.length === 0) report('has no conditions, so it locks nothing');
    for (const condition of lock.conditions) if (condition.type === 'hasFlag' && !settable.has(condition.flag)) report(`waits on the flag "${condition.flag}", which nothing sets`);
    for (const { districtId, areaId } of lock.places) {
      const level = content.levels.get(content.levelOfDistrict.get(districtId) ?? '');
      const area = level?.areas.find((each) => each.districtId === districtId && each.id === areaId);
      if (!level || !area) {
        report(`there is no area "${areaId}" in "${districtId}"`);
        continue;
      }
      const inside: TilePoint[] = [];
      const grid = walkGridOf(content, level);
      for (let y = area.rect.y; y < area.rect.y + area.rect.height; y++) for (let x = area.rect.x; x < area.rect.x + area.rect.width; x++) if (grid.isWalkable({ x, y })) inside.push({ x, y });
      const joined = new Set(walkFrom(content, level, inside).map(tileKey));
      const wayRound = landingsOn(content, level).find((point) => joined.has(tileKey(point)) && placeLockAt(content, { levelId: level.id, position: point })?.id !== lock.id);
      if (wayRound) report(`people can arrive at ${wayRound.x},${wayRound.y} on ${level.id} and walk into "${areaId}" without passing the lock`);
    }
  }
  return issues;
}

function findTierIssues(content: GameContent): string[] {
  const issues: string[] = [];
  const available = [...content.quests.values()].reduce((total, quest) => total + questPointsOf(quest), 0);
  for (const quest of content.quests.values()) {
    const report = (problem: string) => issues.push(`quest ${quest.id}: ${problem}`);
    if (quest.category !== 'tutorial' && !quest.tier) report('has no tier');
    for (const { itemId, count } of quest.needs ?? []) if (!content.items.has(itemId) || count < 1) report(`asks people to bring ${count} "${itemId}"`);
    const conditions = quest.offeredBy ? questOfferConditions(quest, content) : [];
    if (quest.tier === 'novice' && conditions.length > 0) report('is a novice quest, so anybody fresh from Reception can start it; drop its requirements');
    for (const condition of conditions) {
      if (condition.type === 'questPoints' && condition.atLeast > available - questPointsOf(quest)) report(`asks for ${condition.atLeast} quest points, and there are only ${available - questPointsOf(quest)} to be had without it`);
    }
    for (const step of quest.steps) {
      for (const objective of step.objectives) {
        if (objective.type !== 'interactWith' || (objective.count ?? 1) > 1) continue;
        const spent = content.worldObjects.get(objective.objectId)?.interactions.find((interaction) => interaction.oncePerCharacter);
        if (spent) report(`${step.id} uses "${objective.objectId}", where "${spent.verb}" works only once; gate it with questActive instead`);
      }
    }
  }
  return issues;
}

export const findQuestIssues = (content: GameContent): string[] => [...findLockIssues(content), ...findTierIssues(content)];
