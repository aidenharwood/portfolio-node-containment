import type { GameEffect } from '../rules/effects.ts';
import { isSafeIn } from '../world/district.ts';
import { districtObjectsOf } from './assemblyIntegrity.ts';
import type { GameContent } from './gameContent.ts';

const NEEDED: readonly { readonly effect: GameEffect['type']; readonly what: string }[] = [
  { effect: 'openStorage', what: 'a storage locker' },
  { effect: 'openMarket', what: 'an exchange terminal' },
];

export function findArrivalIssues(content: GameContent): string[] {
  const { levelId, position } = content.newCharacter.startingLocation;
  const districtId = content.levels.get(levelId)?.layout.districtAt(position);
  const district = districtId === undefined ? undefined : content.districts.get(districtId);
  if (!district) return ['arrival: new characters do not start in a known district'];
  const offered = new Set(
    districtObjectsOf(content, district.id)
      .filter((placement) => isSafeIn(district.areas, placement.position))
      .flatMap((placement) => content.worldObjects.get(placement.objectId)?.interactions ?? [])
      .flatMap((interaction) => interaction.effects.map((effect) => effect.type)),
  );
  const issues = NEEDED.filter(({ effect }) => !offered.has(effect)).map(({ what }) => `district ${district.id}: new characters start here, so it needs ${what} in a safe area`);
  const hasShop = district.npcs.some((placement) => content.npcs.get(placement.npcId)?.shopId !== undefined && isSafeIn(district.areas, placement.position));
  if (!hasShop) issues.push(`district ${district.id}: new characters start here, so it needs a shopkeeper in a safe area`);
  return issues;
}
