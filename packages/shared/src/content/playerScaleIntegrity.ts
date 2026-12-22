import { BUILDING_MODELS, PLAYER_SCALE } from '../world/playerScale.ts';
import type { GameContent } from './gameContent.ts';

export function findPlayerScaleIssues(content: Pick<GameContent, 'worldObjects'>): string[] {
  const issues: string[] = [];
  for (const { id, model, modelScale = 1, footprint } of content.worldObjects.values()) {
    if (!BUILDING_MODELS[model]) continue;
    if (modelScale < 1) issues.push(`object ${id}: draws a building at ${modelScale} of player scale; a building is never scaled down`);
    if (Math.min(footprint?.width ?? 1, footprint?.height ?? 1) < PLAYER_SCALE.footprint) issues.push(`object ${id}: draws a building on less than ${PLAYER_SCALE.footprint} tiles each way`);
  }
  return issues;
}
