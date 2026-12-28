import {
  countItem,
  boostViews,
  closedPlaceLocks,
  equipmentStats,
  isEquipped,
  combatLevel,
  levelForExperience,
  PRONOUN_SETS,
  questPointsEarned,
  questStanding,
  type ConditionContext,
  type GameContent,
  type QuestStateProbe,
  type SelfState,
  isStationKnown,
  isDoorOpenFor,
  isPassageOpenFor,
  usedObjectsOf,
  type WorldObjectId,
} from '@containment/shared';
import type { Player } from '../world/player.ts';

export const conditionContextFor = (player: Player, content: GameContent): ConditionContext => ({
  countItem: (itemId) => countItem(player.record.inventory, itemId),
  questStanding: (questId) => questStanding(player.record.quests, content.quests.get(questId), questId),
  hasFlag: (flag) => player.hasFlag(flag),
  questPoints: () => questPointsEarned(player.record.quests, content.quests),
  get skills() {
    return player.record.skills;
  },
});

export const questProbeFor = (player: Player, content: GameContent): QuestStateProbe => ({
  countItem: (itemId) => countItem(player.record.inventory, itemId),
  isEquipped: (itemId) => isEquipped(player.record.equipment, itemId),
  levelOf: (measure) => {
    if (measure === 'combat') return combatLevel(player.record.skills);
    if (measure === 'questPoints') return questPointsEarned(player.record.quests, content.quests);
    return levelForExperience(player.record.skills[measure]);
  },
});

export const dialogueTemplateValuesFor = (player: Player): Record<string, string> => {
  const pronouns = PRONOUN_SETS[player.record.pronouns];
  return {
    name: player.record.name,
    subject: pronouns.subject,
    object: pronouns.object,
    possessive: pronouns.possessive,
  };
};

export const selfStateOf = (player: Player, content: GameContent, clock: { readonly tick: number; readonly tickMs: number }): SelfState => {
  const gearStats = equipmentStats(player.record.equipment, content.items);
  return {
    characterId: player.record.id,
    name: player.record.name,
    pronouns: player.record.pronouns,
    skills: player.record.skills,
    inventory: player.record.inventory,
    storage: player.record.storage,
    equipment: player.record.equipment,
    quests: player.record.quests,
    stats: gearStats,
    profile: player.combatProfile(content.items),
    ...(player.relay ? { relay: {
      signal: player.relay.signal, next: player.relay.next, label: player.relay.label,
      remainingMs: Math.max(0, player.relay.expires - clock.tick) * clock.tickMs,
    }} : {}),
    boosts: boostViews(player.boosts, clock.tick, clock.tickMs),
    addresses: player.record.addresses ?? [],
    charge: player.record.charge ?? null,
    openTrace: player.record.openTrace ?? null,
    ...(player.unlisted ? { unlisted: {
      noticeId: player.unlisted.noticeId,
      remainingMs: Math.max(0, player.unlisted.expiresAtTick - clock.tick) * clock.tickMs,
      durationMs: (player.unlisted.expiresAtTick - player.unlisted.startedAtTick) * clock.tickMs,
    }} : {}),
    combatLevel: combatLevel(player.record.skills),
    vitals: player.vitals(),
    discoveredStations: [...content.tram.stations.keys()].filter((stationId) => isStationKnown(content.tram, stationId, (flag) => player.hasFlag(flag))),
    openDoors: [...openDoorsOf(player, content)],
    openPassages: openPassagesOf(player, content),
    closedPlaces: closedPlaceLocks(content, conditionContextFor(player, content)).map(({ id }) => id),
    usedObjects: usedObjectsOf(player.record.flags),
  };
};

export function openDoorsOf(player: Player, content: GameContent): Set<WorldObjectId> {
  const context = conditionContextFor(player, content);
  const open = new Set<WorldObjectId>();
  for (const definition of content.worldObjects.values()) {
    if (definition.door && !definition.countsAs && isDoorOpenFor(definition.id, definition.door, context)) open.add(definition.id);
  }
  return open;
}

export function openPassagesOf(player: Player, content: GameContent): WorldObjectId[] {
  const context = conditionContextFor(player, content);
  return [...content.worldObjects.values()].filter((definition) => !definition.countsAs && isPassageOpenFor(definition, context)).map((definition) => definition.id);
}
