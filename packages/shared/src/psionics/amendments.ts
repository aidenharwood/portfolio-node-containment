import type { EquipmentState } from '../gear/equipment.ts';
import type { ClauseKind, GearClause, ItemCatalog, ItemDefinition } from '../gear/items.ts';
import { EQUIPMENT_SLOTS } from '../gear/slots.ts';
import type { ItemId } from '../ids.ts';
import type { AmendmentNotice } from './notices.ts';

export const amendedItemId = (itemId: ItemId): ItemId => `${itemId}-amended`;

export function amend(notice: AmendmentNotice, item: ItemDefinition): ItemDefinition | null {
  const clause = item.equipment && !item.equipment.clause ? notice.clauses[item.equipment.slot] : undefined;
  if (!item.equipment || !clause) return null;
  return {
    ...item,
    id: amendedItemId(item.id),
    name: `${item.name} (Amended)`,
    examine: `${item.examine} Somebody has stapled a clause to it.`,
    amends: item.id,
    equipment: { ...item.equipment, clause },
  };
}

export const amendedItems = (notice: AmendmentNotice, items: Iterable<ItemDefinition>): ItemDefinition[] =>
  [...items].flatMap((item) => amend(notice, item) ?? []);

export function amendmentOf(notice: AmendmentNotice, itemId: ItemId, items: ItemCatalog): ItemDefinition | null {
  const item = items.get(itemId);
  return item && amend(notice, item) ? (items.get(amendedItemId(itemId)) ?? null) : null;
}

export function wornClause<K extends ClauseKind>(equipment: EquipmentState, items: ItemCatalog, kind: K): Extract<GearClause, { kind: K }> | undefined {
  for (const slot of EQUIPMENT_SLOTS) {
    const itemId = equipment[slot];
    const clause = itemId ? items.get(itemId)?.equipment?.clause : undefined;
    if (clause?.kind === kind) return clause as Extract<GearClause, { kind: K }>;
  }
  return undefined;
}

const percent = (share: number): string => `${Math.round(share * 100)}%`;

export const describeClause = (clause: GearClause): string =>
  clause.kind === 'reply'
    ? `${clause.name}: ${percent(clause.share)} of the damage a creature does to you goes back to it.`
    : `${clause.name}: ${percent(clause.chance)} of the notices you serve use no trace.`;
