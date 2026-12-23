import { GAME_CONTENT, objectFootprintSize, type SpawnKind } from '@containment/shared';
import { itemIconUrl } from '../render/items/itemSprites.ts';

export type CatalogueKind = 'item' | SpawnKind;

export interface CatalogueEntry {
  readonly kind: CatalogueKind;
  readonly id: string;
  readonly name: string;
  readonly detail: string;
  icon?(): string;
}

const byName = (a: CatalogueEntry, b: CatalogueEntry): number => a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

const joined = (...parts: (string | undefined | false)[]): string => parts.filter(Boolean).join(' · ');

const BUILDERS: Readonly<Record<CatalogueKind, () => CatalogueEntry[]>> = {
  item: () =>
    [...GAME_CONTENT.items.values()]
      .map((item) => ({ kind: 'item' as const, id: item.id, name: item.name, detail: joined(item.category, item.equipment?.slot, item.rarity), icon: () => itemIconUrl(item) }))
      .sort(byName),
  npc: () => [...GAME_CONTENT.npcs.values()].map((npc) => ({ kind: 'npc' as const, id: npc.id, name: npc.name, detail: joined(npc.title, npc.shopId && 'shop') })).sort(byName),
  creature: () =>
    [...GAME_CONTENT.creatures.values()]
      .sort((a, b) => a.level - b.level)
      .map((creature) => ({ kind: 'creature' as const, id: creature.id, name: creature.name, detail: joined(`level ${creature.level}`, creature.designation, creature.encounter && 'boss') })),
  object: () =>
    [...GAME_CONTENT.worldObjects.values()]
      .map((definition) => {
        const { width, height } = objectFootprintSize(definition);
        const verbs = definition.interactions.map(({ verb }) => verb).join(', ');
        return { kind: 'object' as const, id: definition.id, name: definition.name, detail: joined(definition.id, `${width}×${height}`, verbs) };
      })
      .sort(byName),
};

const built = new Map<CatalogueKind, readonly CatalogueEntry[]>();

export function catalogueOf(kind: CatalogueKind): readonly CatalogueEntry[] {
  const known = built.get(kind) ?? BUILDERS[kind]();
  built.set(kind, known);
  return known;
}

export function searchCatalogue(entries: readonly CatalogueEntry[], query: string): readonly CatalogueEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return entries;
  return entries.filter(({ id, name, detail }) => {
    const text = `${name} ${id} ${detail}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export const nameOf = (kind: CatalogueKind, id: string): string => catalogueOf(kind).find((entry) => entry.id === id)?.name ?? id;
