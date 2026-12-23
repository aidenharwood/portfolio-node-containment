import { CRAFTING_STATIONS } from '../crafting/recipes.ts';
import type { GameEffect } from '../rules/effects.ts';
import { createObjectWalkabilityGrid, isSafeIn, type DistrictDefinition, type ObjectPlacement } from '../world/district.ts';
import { chebyshevDistance, rectContains, type TilePoint } from '../world/geometry.ts';
import { districtObjectsOf } from './assemblyIntegrity.ts';
import type { GameContent } from './gameContent.ts';

export const QUIET_REACH = 10;
export const MIN_CENTRE_LOCKERS = 6;
export const MIN_CENTRE_EXCHANGES = 4;
export const MIN_CENTRE_CONTRACTS = 2;
export const MIN_CENTRE_OPEN_TILES = 500;

type Service = Extract<GameEffect['type'], 'openStorage' | 'openMarket' | 'openContracts'>;

const SERVICES: Readonly<Record<Service, string>> = { openStorage: 'a storage locker', openMarket: 'an exchange terminal', openContracts: 'a contract terminal' };
const NEEDED: readonly (readonly [Service, number])[] = [['openStorage', MIN_CENTRE_LOCKERS], ['openMarket', MIN_CENTRE_EXCHANGES], ['openContracts', MIN_CENTRE_CONTRACTS]];

const effectsOf = (content: GameContent, placement: ObjectPlacement): readonly GameEffect[] => (content.worldObjects.get(placement.objectId)?.interactions ?? []).flatMap((interaction) => interaction.effects);
const offers = (content: GameContent, placement: ObjectPlacement, service: Service): boolean => effectsOf(content, placement).some((effect) => effect.type === service);
const hasShopkeeper = (content: GameContent, district: DistrictDefinition): boolean => district.npcs.some(({ npcId, position }) => content.npcs.get(npcId)?.shopId !== undefined && isSafeIn(district.areas, position));

function findLoneArrivalIssues(content: GameContent, district: DistrictDefinition): string[] {
  const safe = districtObjectsOf(content, district.id).filter(({ position }) => isSafeIn(district.areas, position));
  const wanted: readonly Service[] = ['openStorage', 'openMarket'];
  const issues = wanted.filter((service) => !safe.some((placement) => offers(content, placement, service))).map((service) => `district ${district.id}: new characters start here, so it needs ${SERVICES[service]} in a safe area`);
  if (!hasShopkeeper(content, district)) issues.push(`district ${district.id}: new characters start here, so it needs a shopkeeper in a safe area`);
  return issues;
}

function findQuietStartIssues(content: GameContent, district: DistrictDefinition, start: TilePoint, centreId: string): string[] {
  const issues: string[] = [];
  const near = ({ position }: { readonly position: TilePoint }): boolean => chebyshevDistance(position, start) <= QUIET_REACH;
  if (district.id === centreId) issues.push(`district ${district.id}: new characters start in the centre; start them somewhere quiet and let them walk to it`);
  if (!isSafeIn(district.areas, start)) issues.push(`district ${district.id}: new characters start on hostile ground`);
  if (!district.npcs.some(near)) issues.push(`district ${district.id}: nobody stands within ${QUIET_REACH} tiles of where new characters start`);
  for (const service of Object.keys(SERVICES) as Service[]) {
    const busy = districtObjectsOf(content, district.id).find((placement) => near(placement) && offers(content, placement, service));
    if (busy) issues.push(`district ${district.id}: "${busy.instanceId}" offers ${SERVICES[service]} within ${QUIET_REACH} tiles of where new characters start; services gather people, so keep them in the centre`);
  }
  return issues;
}

function openTilesIn(content: GameContent, district: DistrictDefinition, area: DistrictDefinition['areas'][number]): number {
  const level = content.levels.get(content.levelOfDistrict.get(district.id) ?? '');
  if (!level) return 0;
  const grid = createObjectWalkabilityGrid(level.layout, level.objects, (objectId) => content.worldObjects.get(objectId));
  let open = 0;
  for (let y = area.rect.y; y < area.rect.y + area.rect.height; y++) for (let x = area.rect.x; x < area.rect.x + area.rect.width; x++) if (grid.isWalkable(level.layout.toLevelPoint(district.id, { x, y }))) open++;
  return open;
}

function findCentreIssues(content: GameContent, { districtId, areaId }: NonNullable<GameContent['centre']>): string[] {
  const district = content.districts.get(districtId);
  const area = district?.areas.find(({ id }) => id === areaId);
  if (!district || !area) return [`centre: there is no area "${areaId}" in district "${districtId}"`];
  const issues: string[] = [];
  const report = (problem: string) => issues.push(`centre "${area.name}": ${problem}`);
  if (area.safe === false) report('is not safe ground');
  const inside = districtObjectsOf(content, districtId).filter(({ position }) => rectContains(area.rect, position));
  for (const [service, least] of NEEDED) {
    const count = inside.filter((placement) => offers(content, placement, service)).length;
    if (count < least) report(`has ${count} object(s) that offer ${SERVICES[service]}; people queue here, so it needs ${least}`);
  }
  const open = openTilesIn(content, district, area);
  if (open < MIN_CENTRE_OPEN_TILES) report(`has ${open} open tiles; keep ${MIN_CENTRE_OPEN_TILES} free for a crowd`);
  const benches = new Set(districtObjectsOf(content, districtId).flatMap((placement) => effectsOf(content, placement)).flatMap((effect) => (effect.type === 'openCrafting' ? [effect.station] : [])));
  for (const station of CRAFTING_STATIONS) if (!benches.has(station)) report(`its district has no ${station}`);
  if (!hasShopkeeper(content, district)) report('its district has no shopkeeper');
  if (![...content.tram.stations.values()].some((station) => station.districtId === districtId)) report('no tram stops in its district');
  for (const other of content.districts.values()) {
    if (other.id === districtId) continue;
    const stray = districtObjectsOf(content, other.id).find((placement) => offers(content, placement, 'openMarket'));
    if (stray) report(`"${stray.instanceId}" trades on the exchange from ${other.id}; the exchange has one floor, so that traders meet on it`);
  }
  return issues;
}

export function findArrivalIssues(content: GameContent): string[] {
  const { levelId, position } = content.newCharacter.startingLocation;
  const local = content.levels.get(levelId)?.layout.toLocalPoint(position);
  const district = local && content.districts.get(local.districtId);
  if (!district) return ['arrival: new characters do not start in a known district'];
  const { centre } = content;
  if (!centre) return findLoneArrivalIssues(content, district);
  return [...findQuietStartIssues(content, district, local.position, centre.districtId), ...findCentreIssues(content, centre)];
}
