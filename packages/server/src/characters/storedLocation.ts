import { createObjectWalkabilityGrid, locate, type DistrictId, type GameContent, type TilePoint, type WorldLocation } from '@containment/shared';

export interface DistrictLocation {
  readonly districtId: DistrictId;
  readonly position: TilePoint;
}

interface LegacyZoneLocation {
  readonly zoneId: string;
  readonly position: TilePoint;
}

const isLevelLocation = (stored: unknown): stored is WorldLocation => typeof (stored as WorldLocation | null)?.levelId === 'string';
const isDistrictLocation = (stored: unknown): stored is DistrictLocation => typeof (stored as DistrictLocation | null)?.districtId === 'string';
const isLegacyZoneLocation = (stored: unknown): stored is LegacyZoneLocation => typeof (stored as LegacyZoneLocation | null)?.zoneId === 'string';

function isWalkable(location: WorldLocation, content: GameContent): boolean {
  const level = content.levels.get(location.levelId);
  if (!level) return false;
  return createObjectWalkabilityGrid(level.layout, level.objects, (objectId) => content.worldObjects.get(objectId)).isWalkable(location.position);
}

function mainFloorSpawn(content: GameContent): WorldLocation {
  const level = content.levels.values().next().value;
  if (!level) throw new Error('The world has no levels.');
  return { levelId: level.id, position: level.spawn };
}

export function storeLocation(location: WorldLocation, content: GameContent): DistrictLocation | WorldLocation {
  return content.levels.get(location.levelId)?.layout.toLocalPoint(location.position) ?? location;
}

const retired = new Set(['alderwick','ember-shoal','site-09','calder','calder-central','glass-mile','kiln-belt','low-rows','vault-16','kiln-42','ward-07']);

export function restoreLocation(stored: unknown, content: GameContent): WorldLocation {
  const former = isLevelLocation(stored) ? stored.levelId : isDistrictLocation(stored) ? stored.districtId : isLegacyZoneLocation(stored) ? stored.zoneId : undefined;
  if (content.levels.has('floodline') && former && retired.has(former)) return content.newCharacter.startingLocation;
  if (isLevelLocation(stored)) {
    return isWalkable(stored, content) ? stored : mainFloorSpawn(content);
  }
  const local = isDistrictLocation(stored) ? stored : isLegacyZoneLocation(stored) ? { districtId: stored.zoneId, position: stored.position } : undefined;
  const located = local && locate(content, local.districtId, local.position);
  if (located && isWalkable(located, content)) return located;
  const recovery = local && content.districts.get(local.districtId)?.recovery;
  const recovered = recovery && locate(content, recovery.districtId, recovery.position);
  return recovered && isWalkable(recovered, content) ? recovered : mainFloorSpawn(content);
}
