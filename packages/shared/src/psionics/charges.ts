import { levelForExperience, type SkillExperience } from '../character/skills.ts';
import { WEAPON_KIND_INFO, type WeaponKind } from '../combat/weapons.ts';
import { countItem, removeItem, type InventoryState } from '../gear/inventory.ts';
import type { ItemId } from '../ids.ts';
import { NOTICE_SKILL } from './notices.ts';

export type ChargeId = string;

interface ChargeBase {
  readonly id: ChargeId;
  readonly name: string;
  readonly level: number;
  readonly summary: string;
  readonly damageScale: number;
}

export interface CitationCharge extends ChargeBase {
  readonly kind: 'citation';
}

export interface FeesCharge extends ChargeBase {
  readonly kind: 'fees';
  readonly feeScale: number;
  readonly everyTicks: number;
}

export interface GarnishmentCharge extends ChargeBase {
  readonly kind: 'garnishment';
  readonly healScale: number;
}

export interface ContemptCharge extends ChargeBase {
  readonly kind: 'contempt';
  readonly cutScale: number;
  readonly holdTicks: number;
}

export type ChargeDefinition = CitationCharge | FeesCharge | GarnishmentCharge | ContemptCharge;

export type ChargeKind = ChargeDefinition['kind'];

export type ChargeCatalog = ReadonlyMap<ChargeId, ChargeDefinition>;

export type ChargeEffect =
  | { readonly kind: 'fees'; readonly share: number; readonly everyTicks: number }
  | { readonly kind: 'garnishment'; readonly share: number }
  | { readonly kind: 'contempt'; readonly cut: number; readonly holdTicks: number };

export interface FiredCharge {
  readonly name: string;
  readonly force: number;
  readonly effect: ChargeEffect | null;
}

export interface BuiltInCharge extends FiredCharge {
  readonly takesCharges: boolean;
}

export interface ChargeMark {
  readonly kind: ChargeKind;
  readonly itemId: ItemId;
}

export interface TraceGrade {
  readonly itemId: ItemId;
  readonly level: number;
  readonly force: number;
  readonly power: number;
}

export interface PressedCharge {
  readonly chargeId: ChargeId;
  readonly itemId: ItemId;
}

export interface OpenTrace {
  readonly itemId: ItemId;
  readonly units: number;
}

export interface LoadedCharge {
  readonly charge: ChargeDefinition;
  readonly grade: TraceGrade;
}

export interface BurntTrace {
  readonly open: OpenTrace;
  readonly inventory: InventoryState;
}

export const TRACE_UNITS = 20;

const FEE_INSTALMENT = 0.34;

export const unitsPerAttack = (weapon: WeaponKind): number => (WEAPON_KIND_INFO[weapon].grip === 'twoHanded' ? 2 : 1);

export const attacksPerTrace = (weapon: WeaponKind): number => TRACE_UNITS / unitsPerAttack(weapon);

function effectOfCharge(charge: ChargeDefinition, power: number): ChargeEffect | null {
  switch (charge.kind) {
    case 'citation':
      return null;
    case 'fees':
      return { kind: 'fees', share: power * charge.feeScale, everyTicks: charge.everyTicks };
    case 'garnishment':
      return { kind: 'garnishment', share: power * charge.healScale };
    case 'contempt':
      return { kind: 'contempt', cut: Math.min(1, power * charge.cutScale), holdTicks: charge.holdTicks };
  }
}

export const fire = ({ charge, grade }: LoadedCharge): FiredCharge => ({
  name: charge.name,
  force: Math.round(grade.force * charge.damageScale),
  effect: effectOfCharge(charge, grade.power),
});

export const markOf = ({ charge, grade }: LoadedCharge): ChargeMark => ({ kind: charge.kind, itemId: grade.itemId });

export const healedBy = (effect: ChargeEffect | null, damage: number): number =>
  effect?.kind === 'garnishment' && damage > 0 ? Math.max(1, Math.round(damage * effect.share)) : 0;

export const forceOf = (grades: readonly TraceGrade[], itemId: ItemId | undefined): number => grades.find((grade) => grade.itemId === itemId)?.force ?? 0;

export const feeDue = (owed: number): number => (owed >= 1 ? Math.max(1, Math.floor(owed * FEE_INSTALMENT)) : 0);

export function burnTrace(open: OpenTrace | null | undefined, itemId: ItemId, units: number, inventory: InventoryState): BurntTrace | null {
  const left = open?.itemId === itemId ? open.units : 0;
  if (left >= units) return { open: { itemId, units: left - units }, inventory };
  const paid = removeItem(inventory, itemId, 1);
  return paid.ok ? { open: { itemId, units: left + TRACE_UNITS - units }, inventory: paid.value } : null;
}

export function attacksLeft(open: OpenTrace | null | undefined, itemId: ItemId, weapon: WeaponKind, inventory: InventoryState): number {
  const units = countItem(inventory, itemId) * TRACE_UNITS + (open?.itemId === itemId ? open.units : 0);
  return Math.floor(units / unitsPerAttack(weapon));
}

const isWithin = (skills: SkillExperience, level: number): boolean => levelForExperience(skills[NOTICE_SKILL]) >= level;

export const canPress = (charge: ChargeDefinition, skills: SkillExperience): boolean => isWithin(skills, charge.level);

export const canLoad = (grade: TraceGrade, skills: SkillExperience): boolean => isWithin(skills, grade.level);

export function bestTrace(grades: readonly TraceGrade[], skills: SkillExperience, inventory: InventoryState): TraceGrade | undefined {
  const open = grades.filter((grade) => canLoad(grade, skills));
  return open.filter(({ itemId }) => countItem(inventory, itemId) > 0).at(-1) ?? open.at(-1);
}
