import type { WorldState } from './worldState.ts';
import { GAME_CONTENT, resourceRouteGoals, routeGoals, trackedQuest, type ActiveQuest, type GameContent, type GuidanceTarget, type LiveCreature, type NpcId, type QuestLog, type ResolvedLevel, type ResourceGoals, type RouteScene, type TilePoint } from '@containment/shared';

export function guidedQuest(target: GuidanceTarget | null, log: QuestLog, content: GameContent = GAME_CONTENT): ActiveQuest | null {
  if (target?.kind === 'resource') return null;
  return trackedQuest(log, content.quests, target?.questId ?? null, content.npcs) ?? null;
}

export function guidanceGoals(target: GuidanceTarget | null, log: QuestLog, scene: RouteScene, content: GameContent = GAME_CONTENT): ResourceGoals {
  if (target?.kind === 'resource') return resourceRouteGoals(target.objectId, scene);
  const tracked = guidedQuest(target, log, content);
  return { goals: tracked ? routeGoals(tracked, scene, content, log) : [], allDepleted: false };
}

export function guidanceScene(world: WorldState, level: ResolvedLevel): RouteScene {
  const npcPositions = new Map<NpcId, TilePoint>();
  const creatures: LiveCreature[] = [];
  for (const entity of world.entities.values()) {
    if (entity.npcId) npcPositions.set(entity.npcId, entity.to);
    if (entity.creatureId && entity.dyingAt === null) creatures.push({ creatureId: entity.creatureId, position: entity.to });
  }
  const { depletedObjects, usedObjects } = world;
  return {
    level,
    npcPositions,
    creatures,
    depletedInstances: usedObjects.size > 0 ? new Set([...depletedObjects, ...usedObjects]) : depletedObjects,
    ...(world.self?.relay ? { relay:world.self.relay } : {}),
    studiedCreatures: new Set(world.self?.studiedCreatures ?? []),
  };
}
