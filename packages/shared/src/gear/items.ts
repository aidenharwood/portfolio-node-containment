import type { ConsumableBoost } from '../character/boosts.ts';
import type { SkillId } from '../character/skills.ts';
import type { WeaponProfile } from '../combat/weapons.ts';
import type { ItemId } from '../ids.ts';
import type { EquipmentSlot } from './slots.ts';
import type { StatBlock } from './stats.ts';

export const ITEM_RARITIES = ['standard', 'issued', 'restricted', 'classified', 'anomalous'] as const;

export type ItemRarity = (typeof ITEM_RARITIES)[number];

export type ItemCategory = 'equipment' | 'consumable' | 'material' | 'quest' | 'currency';

export type ItemIconShape =
  | 'helmet'
  | 'hood'
  | 'cowl'
  | 'visor'
  | 'jumpsuit'
  | 'vest'
  | 'coat'
  | 'gloves'
  | 'trousers'
  | 'boots'
  | 'pack'
  | 'cape'
  | 'shield'
  | 'baton'
  | 'pistol'
  | 'datapad'
  | 'scanner'
  | 'implant'
  | 'badge'
  | 'keycard'
  | 'vial'
  | 'scrap'
  | 'chip'
  | 'chitin'
  | 'shard'
  | 'maul'
  | 'carbine'
  | 'knife'
  | 'blade'
  | 'polearm'
  | 'cleaver'
  | 'needler'
  | 'rifle'
  | 'scattergun'
  | 'focus'
  | 'resonator'
  | 'antenna'
  | 'buckler'
  | 'spotter'
  | 'plate'
  | 'respirator'
  | 'fibre'
  | 'moss'
  | 'gel'
  | 'coil'
  | 'plating'
  | 'servo'
  | 'sheet'
  | 'cell'
  | 'seal'
  | 'credits'
  | 'loaf'
  | 'pie'
  | 'dish'
  | 'bowl'
  | 'eel'
  | 'cat'
  | 'panel'
  | 'lantern'
  | 'key'
  | 'collar'
  | 'toothbrush'
  | 'boot'
  | 'leaf'
  | 'flower'
  | 'rotor'
  | 'tin';

export const GEAR_MOTIFS = ['bulwark', 'skirmisher', 'warden'] as const;

export type GearMotif = (typeof GEAR_MOTIFS)[number];

export const GEAR_MOTIF_INFO: Readonly<Record<GearMotif, { name: string; summary: string }>> = {
  bulwark: { name: 'Bulwark', summary: 'Powered plate built to stand in the way.' },
  skirmisher: { name: 'Skirmisher', summary: 'Light tactical rigs for marksmen who keep moving.' },
  warden: { name: 'Adept', summary: 'Shielded neural suits for operatives who face the mind-bending.' },
};

export const GEAR_CUTS = ['breacher', 'sharpshooter'] as const;

export type GearCut = (typeof GEAR_CUTS)[number];

export const GEAR_CUT_INFO: Readonly<Record<GearCut, { name: string; summary: string; motif: GearMotif }>> = {
  breacher: { name: 'Breacher', summary: 'Stripped-down plate on servos. It hits harder and stops less.', motif: 'bulwark' },
  sharpshooter: { name: 'Sharpshooter', summary: 'Braced rigs for a steady shot. They aim better and turn less aside.', motif: 'skirmisher' },
};

export type GearLine = GearMotif | GearCut;

export const GEAR_LINES: readonly GearLine[] = GEAR_MOTIFS.flatMap((motif) => [motif, ...GEAR_CUTS.filter((cut) => GEAR_CUT_INFO[cut].motif === motif)]);

export const GEAR_LINE_INFO: Readonly<Record<GearLine, { name: string; summary: string }>> = { ...GEAR_MOTIF_INFO, ...GEAR_CUT_INFO };

export const GEAR_FORMS = ['scrap', 'ferro', 'plasteel', 'duralloy', 'sinter', 'vaultGlass'] as const;

export type GearForm = (typeof GEAR_FORMS)[number];

export interface GearVisual {
  readonly siteIssue?: boolean;
  readonly primary: string;
  readonly secondary: string;
  readonly emissive?: string;
  readonly motif?: GearMotif;
  readonly cut?: GearCut;
  readonly form?: GearForm;
}

export interface EquipRequirements {
  readonly skills?: Readonly<Partial<Record<SkillId, number>>>;
}

export type GearClause =
  | { readonly kind: 'reply'; readonly name: string; readonly share: number }
  | { readonly kind: 'copy'; readonly name: string; readonly chance: number };

export type ClauseKind = GearClause['kind'];

export interface EquipmentProperties {
  readonly slot: EquipmentSlot;
  readonly stats: StatBlock;
  readonly requirements?: EquipRequirements;
  readonly visual: GearVisual;
  readonly weapon?: WeaponProfile;
  readonly clause?: GearClause;
}

export type ConsumableKind = 'food' | 'medicine' | 'kit';

export interface ConsumableProperties {
  readonly kind: ConsumableKind;
  readonly verb: string;
  readonly heal: number;
  readonly boost?: ConsumableBoost;
}

export interface ItemDefinition {
  readonly id: ItemId;
  readonly name: string;
  readonly examine: string;
  readonly category: ItemCategory;
  readonly rarity: ItemRarity;
  readonly icon: ItemIconShape;
  readonly iconColors: readonly [primary: string, secondary: string];
  readonly maxStack: number;
  readonly value: number;
  readonly unique?: boolean;
  readonly mastery?: SkillId;
  readonly amends?: ItemId;
  readonly equipment?: EquipmentProperties;
  readonly consumable?: ConsumableProperties;
}

export type ItemCatalog = ReadonlyMap<ItemId, ItemDefinition>;

export const wornVisualOf = (item: ItemDefinition): { readonly slot: EquipmentSlot; readonly visual: GearVisual } | null =>
  item.equipment ?? null;

export function gearLineOf(item: ItemDefinition): GearMotif | null {
  const equipment = item.equipment;
  if (!equipment || equipment.weapon) return null;
  if (equipment.visual.motif) return equipment.visual.motif;
  const skills = equipment.requirements?.skills;
  if (skills?.psionics) return 'warden';
  return skills?.fortitude ? 'bulwark' : null;
}

export const gearSubLineOf = (item: ItemDefinition): GearLine | null => item.equipment?.visual.cut ?? gearLineOf(item);
