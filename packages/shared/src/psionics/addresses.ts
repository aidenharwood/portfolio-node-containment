import { levelForExperience, type SkillExperience } from '../character/skills.ts';
import { locate, type LocatableContent } from '../content/levelIndex.ts';
import type { DistrictId } from '../ids.ts';
import { innermostArea, isSafeIn, type DistrictDefinition } from '../world/district.ts';
import type { TilePoint } from '../world/geometry.ts';
import type { WorldLocation } from '../world/level.ts';
import { NOTICE_SKILL, type AddressNotice } from './notices.ts';

export interface RegisteredAddress {
  readonly districtId: DistrictId;
  readonly position: TilePoint;
}

export type AddressBook = readonly (RegisteredAddress | null)[];

export type AddressContent = LocatableContent & { readonly districts: ReadonlyMap<DistrictId, DistrictDefinition> };

const WHOLE_DISTRICT = 'district';

export const addressSlots = (notice: AddressNotice, skills: SkillExperience): number => {
  const level = levelForExperience(skills[NOTICE_SKILL]);
  return notice.slotLevels.filter((atLeast) => level >= atLeast).length;
};

export function addressRefusal(content: AddressContent, { levelId, position }: WorldLocation): string | null {
  const level = content.levels.get(levelId);
  if (!level || level.definition.storey || level.definition.depth !== 0) return 'The register only takes addresses at street level.';
  if (!isSafeIn(level.areas, position)) return 'Nobody lives here on purpose. Register somewhere safe.';
  return null;
}

export function addressAt(content: AddressContent, { levelId, position }: WorldLocation): RegisteredAddress | null {
  return content.levels.get(levelId)?.layout.toLocalPoint(position) ?? null;
}

export const registerAddress = (book: AddressBook, slot: number, address: RegisteredAddress): AddressBook =>
  Array.from({ length: Math.max(book.length, slot + 1) }, (_, index) => (index === slot ? address : (book[index] ?? null)));

export const locateAddress = (content: AddressContent, address: RegisteredAddress): WorldLocation | null => {
  const location = locate(content, address.districtId, address.position);
  return location && addressRefusal(content, location) === null ? location : null;
};

export function addressName(content: AddressContent, address: RegisteredAddress): string {
  const district = content.districts.get(address.districtId);
  if (!district) return 'Struck off';
  const area = innermostArea(district.areas, address.position);
  return area && area.id !== WHOLE_DISTRICT ? `${area.name}, ${district.name}` : district.name;
}
