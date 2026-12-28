import { levelForExperience, SKILL_INFO, type SkillExperience, type SkillId } from '../character/skills.ts';
import { maxHitFor } from '../combat/combatMath.ts';
import type { CreatureDefinition } from '../combat/creatures.ts';
import { craftableCount, craftingBlocker, type CraftingStation, type RecipeDefinition, type RecipeIngredient } from '../crafting/recipes.ts';
import { countItem, removeItem, type InventoryState } from '../gear/inventory.ts';
import type { GearClause, ItemCatalog } from '../gear/items.ts';
import type { EquipmentSlot } from '../gear/slots.ts';

export const NOTICE_SKILL: SkillId = 'psionics';

export type NoticeId = string;

interface NoticeBase {
  readonly id: NoticeId;
  readonly name: string;
  readonly level: number;
  readonly summary: string;
  readonly cost: readonly RecipeIngredient[];
  readonly experience: number;
}

export interface StayNotice extends NoticeBase {
  readonly kind: 'stay';
  readonly range: number;
  readonly holdTicks: number;
  readonly immuneTicks: number;
}

export interface DowngradeNotice extends NoticeBase {
  readonly kind: 'downgrade';
  readonly range: number;
  readonly holdTicks: number;
  readonly defenceCut: number;
}

export interface LiabilityNotice extends NoticeBase {
  readonly kind: 'liability';
  readonly range: number;
  readonly holdTicks: number;
  readonly radius: number;
  readonly share: number;
  readonly parties: number;
}

export interface FinalNotice extends NoticeBase {
  readonly kind: 'final';
  readonly range: number;
  readonly threshold: number;
  readonly hitScale: number;
}

export interface RepossessionNotice extends NoticeBase {
  readonly kind: 'repossession';
  readonly range: number;
}

export interface AddressNotice extends NoticeBase {
  readonly kind: 'address';
  readonly castTicks: number;
  readonly slotLevels: readonly number[];
}

export interface RushNotice extends NoticeBase {
  readonly kind: 'rush';
  readonly castTicks: number;
  readonly station: CraftingStation;
  readonly batch: number;
}

export interface UnlistedNotice extends NoticeBase {
  readonly kind: 'unlisted';
  readonly castTicks: number;
  readonly holdTicks: number;
}

export interface AmendmentNotice extends NoticeBase {
  readonly kind: 'amendment';
  readonly castTicks: number;
  readonly clauses: Readonly<Partial<Record<EquipmentSlot, GearClause>>>;
}

export type CreatureNotice = StayNotice | DowngradeNotice | LiabilityNotice | FinalNotice;

export type WrittenNotice = AddressNotice | RushNotice | UnlistedNotice | AmendmentNotice;

export type NoticeDefinition = CreatureNotice | WrittenNotice | RepossessionNotice;

export type NoticeKind = NoticeDefinition['kind'];

export type CreatureNoticeKind = CreatureNotice['kind'];

export type NoticeCatalog = ReadonlyMap<NoticeId, NoticeDefinition>;

export const ENTITY_MARKS = ['stayed', 'downgraded', 'liable', 'finalNotice', 'unlisted', 'contempt'] as const;

export type EntityMark = (typeof ENTITY_MARKS)[number];

export const CREATURE_NOTICE_MARKS: Readonly<Record<CreatureNoticeKind, EntityMark>> = {
  stay: 'stayed',
  downgrade: 'downgraded',
  liability: 'liable',
  final: 'finalNotice',
};

export const isCreatureNotice = (notice: NoticeDefinition): notice is CreatureNotice => notice.kind in CREATURE_NOTICE_MARKS;

export const isWrittenNotice = (notice: NoticeDefinition): notice is WrittenNotice => 'castTicks' in notice;

export function noticeOfKind<K extends NoticeKind>(notices: NoticeCatalog, kind: K): Extract<NoticeDefinition, { kind: K }> | undefined {
  return [...notices.values()].find((notice): notice is Extract<NoticeDefinition, { kind: K }> => notice.kind === kind);
}

export const oneNotice = ({ name }: Pick<NoticeDefinition, 'name'>): string => `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;

export function noticeBlocker(notice: NoticeDefinition, skills: SkillExperience, inventory: InventoryState, catalog: ItemCatalog): string | null {
  if (levelForExperience(skills[NOTICE_SKILL]) < notice.level) return `You need ${SKILL_INFO[NOTICE_SKILL].name} level ${notice.level} to serve ${oneNotice(notice)}.`;
  const missing = notice.cost.find((cost) => countItem(inventory, cost.itemId) < cost.count);
  return missing ? `${notice.name}: this form is written in ${missing.count} × ${catalog.get(missing.itemId)?.name ?? missing.itemId}.` : null;
}

export function payForNotice(notice: NoticeDefinition, inventory: InventoryState): InventoryState | null {
  let left = inventory;
  for (const { itemId, count } of notice.cost) {
    const paid = removeItem(left, itemId, count);
    if (!paid.ok) return null;
    left = paid.value;
  }
  return left;
}

export const ignoresForms = (creature: CreatureDefinition): boolean => creature.encounter !== undefined;

export const downgradedDefence = (notice: DowngradeNotice, defence: number): number => Math.floor(defence * (1 - notice.defenceCut));

export const sharedDamage = (notice: LiabilityNotice, damage: number): number => (damage > 0 ? Math.max(1, Math.round(damage * notice.share)) : 0);

export const isOverdue = (notice: FinalNotice, integrity: number, maxIntegrity: number): boolean => integrity > 0 && integrity <= maxIntegrity * notice.threshold;

export const finalDamage = (notice: FinalNotice, level: number, force: number): number => Math.round(maxHitFor(level + force) * notice.hitScale);

export const rushableRecipe = (notice: RushNotice, recipe: RecipeDefinition | undefined): recipe is RecipeDefinition => recipe?.station === notice.station;

export function rushedCount(notice: RushNotice, recipe: RecipeDefinition, skills: SkillExperience, inventory: InventoryState, catalog: ItemCatalog): number {
  const left = payForNotice(notice, inventory) ?? inventory;
  return craftingBlocker(recipe, skills, left, catalog) ? 0 : Math.min(notice.batch, craftableCount(recipe, left));
}
