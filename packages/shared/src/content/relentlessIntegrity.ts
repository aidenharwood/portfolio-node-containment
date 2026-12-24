import type { GameContent } from './gameContent.ts';

export const RELENTLESS_MAX_HIT = 2;

export const findRelentlessIssues = (content: GameContent): string[] =>
  [...content.creatures.values()]
    .filter(({ relentless }) => relentless)
    .flatMap(({ id, loot, aggressive, attack }) => [
      ...(loot.length > 0 ? [`creature ${id}: relentless training creatures drop no loot`] : []),
      ...(aggressive ? [] : [`creature ${id}: relentless creatures must be aggressive`]),
      ...(attack.maxHit > RELENTLESS_MAX_HIT ? [`creature ${id}: relentless creatures hit for at most ${RELENTLESS_MAX_HIT}`] : []),
    ]);
