import { createObjectWalkabilityGrid, type GameContent, type ResolvedLevel } from '@containment/shared';
import type { ActiveZone } from './worldState.ts';

export function zoneOfLevel(content: GameContent, definition: ResolvedLevel): ActiveZone {
  return { definition, layout: definition.layout, grid: createObjectWalkabilityGrid(definition.layout, definition.objects, (objectId) => content.worldObjects.get(objectId)) };
}
