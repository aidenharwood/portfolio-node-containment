import type { ItemId } from '../ids.ts';
import { SKILL_INFO, type SkillId } from './skills.ts';

export const STANDARD_TICK_MS = 300;

export const boostTicksForMinutes = (minutes: number): number => Math.round((minutes * 60_000) / STANDARD_TICK_MS);

export const BOOSTED_SKILLS = ['closeQuarters', 'marksmanship', 'psionics', 'fortitude'] as const satisfies readonly SkillId[];

export type BoostedSkill = (typeof BOOSTED_SKILLS)[number];

export type SkillBoosts = Readonly<Partial<Record<BoostedSkill, number>>>;

export interface SkillBoost {
  readonly skill: BoostedSkill;
  readonly levels: number;
}

export interface ConsumableBoost extends SkillBoost {
  readonly durationTicks: number;
}

export interface ActiveBoost extends SkillBoost {
  readonly itemId: ItemId;
  readonly startedAtTick: number;
  readonly expiresAtTick: number;
}

export interface BoostView extends SkillBoost {
  readonly itemId: ItemId;
  readonly remainingMs: number;
  readonly durationMs: number;
}

export interface StoredBoost {
  readonly itemId: ItemId;
  readonly remainingTicks: number;
}

export function applyBoost(boosts: readonly ActiveBoost[], itemId: ItemId, boost: ConsumableBoost, tick: number): ActiveBoost[] {
  const next: ActiveBoost = { itemId, skill: boost.skill, levels: boost.levels, startedAtTick: tick, expiresAtTick: tick + boost.durationTicks };
  return boosts.some((active) => active.itemId === itemId) ? boosts.map((active) => (active.itemId === itemId ? next : active)) : [...boosts, next];
}

export function isOutdone(boosts: readonly (SkillBoost & { readonly itemId: ItemId })[], itemId: ItemId): boolean {
  const own = boosts.find((boost) => boost.itemId === itemId);
  return own !== undefined && boosts.some(({ skill, levels }) => skill === own.skill && levels > own.levels);
}

export function storeBoosts(boosts: readonly ActiveBoost[], tick: number): StoredBoost[] {
  return boosts.map((boost) => ({ itemId: boost.itemId, remainingTicks: Math.max(0, boost.expiresAtTick - tick) })).filter((boost) => boost.remainingTicks > 0);
}

export function restoreBoosts(stored: readonly StoredBoost[] | undefined, boostOf: (itemId: ItemId) => ConsumableBoost | undefined, tick: number): ActiveBoost[] {
  const restored: ActiveBoost[] = [];
  for (const { itemId, remainingTicks } of stored ?? []) {
    const boost = boostOf(itemId);
    if (!boost || remainingTicks <= 0) continue;
    const remaining = Math.min(remainingTicks, boost.durationTicks);
    restored.push({ itemId, skill: boost.skill, levels: boost.levels, startedAtTick: tick - (boost.durationTicks - remaining), expiresAtTick: tick + remaining });
  }
  return restored;
}

export function expireBoosts(boosts: readonly ActiveBoost[], tick: number): { readonly active: ActiveBoost[]; readonly expired: ActiveBoost[] } {
  const active: ActiveBoost[] = [];
  const expired: ActiveBoost[] = [];
  for (const boost of boosts) (boost.expiresAtTick <= tick ? expired : active).push(boost);
  return { active, expired };
}

export function boostedLevels(boosts: readonly SkillBoost[]): SkillBoosts {
  const strongest: Partial<Record<BoostedSkill, number>> = {};
  for (const { skill, levels } of boosts) strongest[skill] = Math.max(strongest[skill] ?? 0, levels);
  return strongest;
}

export function boostViews(boosts: readonly ActiveBoost[], tick: number, tickMs: number): BoostView[] {
  return boosts.map((boost) => ({
    itemId: boost.itemId,
    skill: boost.skill,
    levels: boost.levels,
    remainingMs: Math.max(0, boost.expiresAtTick - tick) * tickMs,
    durationMs: (boost.expiresAtTick - boost.startedAtTick) * tickMs,
  }));
}

export function formatBoostDuration(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export const describeBoost = ({ skill, levels }: SkillBoost): string => `+${levels} ${SKILL_INFO[skill].name}`;
