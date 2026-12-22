import { GAME_CONTENT, GEAR_MOTIF_INFO, type EquipmentSlot, type GearForm, type GearMotif, type ItemDefinition, type WeaponKind } from '@containment/shared';
import * as adept from './adept.ts';
import { wield, type ArsenalKind } from './arsenal.ts';
import { sculpt } from './body.ts';
import type { ModelBuilder } from './builder.ts';
import * as bulwark from './bulwark.ts';
import { colourOf, hueOf, lightnessOf, packColour, saturationOf, shade } from './colour.ts';
import type { ColourSwaps, GearDefinition, KitSlot } from './config.ts';
import { FRAMES, type Frame, type Physique } from './frame.ts';
import type { ModelData } from './model.ts';
import { GEAR_COLOUR } from './plating.ts';
import * as skirmisher from './skirmisher.ts';

export interface GearPiece {
  readonly key: string;
  readonly motif?: GearMotif;
  readonly slot: EquipmentSlot;
  readonly weapon?: WeaponKind;
  readonly hides: readonly KitSlot[];
  readonly build: (b: ModelBuilder, body: Frame) => void;
}

export const GEAR_PIECES: readonly GearPiece[] = [
  { key: 'bulwark helmet', motif: 'bulwark', slot: 'head', hides: ['head', 'hair', 'jaw'], build: bulwark.helmet },
  { key: 'bulwark carapace', motif: 'bulwark', slot: 'torso', hides: ['torso', 'arms'], build: bulwark.carapace },
  { key: 'bulwark gauntlets', motif: 'bulwark', slot: 'hands', hides: ['hands'], build: bulwark.gauntlets },
  { key: 'bulwark legguards', motif: 'bulwark', slot: 'legs', hides: ['legs'], build: bulwark.legguards },
  { key: 'bulwark mag-boots', motif: 'bulwark', slot: 'feet', hides: ['feet'], build: bulwark.magBoots },
  { key: 'bulwark barrier', motif: 'bulwark', slot: 'back', hides: [], build: bulwark.barrier },
  { key: 'power hammer', motif: 'bulwark', slot: 'primary', weapon: 'maul', hides: [], build: wield('maul') },
  { key: 'skirmisher hood', motif: 'skirmisher', slot: 'head', hides: ['hair', 'jaw'], build: skirmisher.hood },
  { key: 'skirmisher jacket', motif: 'skirmisher', slot: 'torso', hides: ['torso', 'arms'], build: skirmisher.jacket },
  { key: 'skirmisher gloves', motif: 'skirmisher', slot: 'hands', hides: ['hands'], build: skirmisher.gloves },
  { key: 'skirmisher fatigues', motif: 'skirmisher', slot: 'legs', hides: ['legs'], build: skirmisher.fatigues },
  { key: 'skirmisher treads', motif: 'skirmisher', slot: 'feet', hides: ['feet'], build: skirmisher.treads },
  { key: 'skirmisher pack', motif: 'skirmisher', slot: 'back', hides: [], build: skirmisher.pack },
  { key: 'rail rifle', motif: 'skirmisher', slot: 'primary', weapon: 'rifle', hides: [], build: wield('rifle') },
  { key: 'adept crown', motif: 'warden', slot: 'head', hides: ['hair'], build: adept.crown },
  { key: 'adept longcoat', motif: 'warden', slot: 'torso', hides: ['torso', 'arms'], build: adept.longcoat },
  { key: 'adept conduits', motif: 'warden', slot: 'hands', hides: ['hands'], build: adept.conduits },
  { key: 'adept leggings', motif: 'warden', slot: 'legs', hides: ['legs'], build: adept.leggings },
  { key: 'adept boots', motif: 'warden', slot: 'feet', hides: ['feet'], build: adept.boots },
  { key: 'adept cloak', motif: 'warden', slot: 'back', hides: [], build: adept.cloak },
  { key: 'resonator', motif: 'warden', slot: 'primary', weapon: 'resonator', hides: [], build: wield('resonator') },
  { key: 'shock baton', slot: 'primary', weapon: 'baton', hides: [], build: wield('baton') },
  { key: 'monoblade', slot: 'primary', weapon: 'blade', hides: [], build: wield('blade') },
  { key: 'coil pistol', slot: 'primary', weapon: 'pistol', hides: [], build: wield('pistol') },
  { key: 'pulse carbine', slot: 'primary', weapon: 'carbine', hides: [], build: wield('carbine') },
  { key: 'psi focus', slot: 'primary', weapon: 'focus', hides: [], build: wield('focus') },
];

export const GEAR_MODEL_BASE = 200;

export const gearModelId = (piece: number, physique: Physique): number => GEAR_MODEL_BASE + piece * 2 + (physique === 'female' ? 1 : 0);

export interface GearModelSample {
  readonly id: number;
  readonly name: string;
  readonly build: () => ModelData;
}

export const GEAR_MODELS: readonly GearModelSample[] = GEAR_PIECES.flatMap((piece, index) =>
  (['male', 'female'] as const).map((physique) => ({
    id: gearModelId(index, physique),
    name: `${piece.key} (${physique})`,
    build: () => sculpt((b) => piece.build(b, FRAMES[physique])),
  })),
);

export interface FormLook {
  readonly item: string;
  readonly primary: string;
  readonly secondary: string;
  readonly glow: string;
}

function lookOf(match: (item: ItemDefinition) => boolean): FormLook {
  for (const item of GAME_CONTENT.items.values()) {
    const equipment = item.equipment;
    if (!equipment || !match(item)) continue;
    return { item: item.name, primary: equipment.visual.primary, secondary: equipment.visual.secondary, glow: equipment.visual.emissive ?? equipment.visual.primary };
  }
  throw new Error('the item catalogue has no gear for this look');
}

export const weaponLook = (kind: WeaponKind, form: GearForm): FormLook => lookOf(({ equipment }) => equipment?.weapon?.kind === kind && equipment.visual.form === form);

export function pieceLook(piece: GearPiece, form: GearForm): FormLook {
  if (piece.weapon) return weaponLook(piece.weapon, form);
  return lookOf((item) => {
    const equipment = item.equipment!;
    if (equipment.visual.form !== form) return false;
    return equipment.visual.motif === piece.motif && equipment.slot === piece.slot;
  });
}

const strength = (lightness: number): number => 1 - Math.abs(2 * lightness - 1);

function painted(hex: string, floor: number, span: number): number {
  const colour = colourOf(hex);
  const [saturation, lightness] = [saturationOf(colour), lightnessOf(colour)];
  const target = floor + span * lightness;
  return packColour(hueOf(colour), 0.9 * Math.min(saturation, (saturation * strength(lightness)) / strength(target)), target);
}

export function mainSwaps(hex: string): ColourSwaps {
  const main = painted(hex, 0.14, 0.64);
  return [
    [GEAR_COLOUR.edge, shade(main, 0.13)],
    [GEAR_COLOUR.light, shade(main, 0.07)],
    [GEAR_COLOUR.main, main],
    [GEAR_COLOUR.deep, shade(main, -0.1)],
    [GEAR_COLOUR.dark, shade(main, -0.2)],
  ];
}

export function formSwaps(look: Omit<FormLook, 'item'>): ColourSwaps {
  const cloth = painted(look.secondary, 0.09, 0.2);
  return [
    ...mainSwaps(look.primary),
    [GEAR_COLOUR.clothLight, shade(cloth, 0.05)],
    [GEAR_COLOUR.cloth, cloth],
    [GEAR_COLOUR.clothDeep, shade(cloth, -0.05)],
    [GEAR_COLOUR.glow, colourOf(look.glow)],
  ];
}

export const FINISHES = {
  directorate: { primary: '#eef1f2', secondary: '#33424e', glow: '#2fd0ff' },
  neon: { primary: '#5b3f78', secondary: '#20222c', glow: '#ff288f' },
  blacksite: { primary: '#26292e', secondary: '#15171b', glow: '#ff2438' },
} as const satisfies Readonly<Record<string, Omit<FormLook, 'item'>>>;

export type FinishName = keyof typeof FINISHES;

export interface GearSet {
  readonly motif: GearMotif;
  readonly form: GearForm;
  readonly name: string;
  readonly gear: readonly number[];
}

export const SETS: readonly (readonly [GearMotif, GearForm])[] = [
  ['bulwark', 'plasteel'],
  ['bulwark', 'sinter'],
  ['skirmisher', 'ferro'],
  ['skirmisher', 'vaultGlass'],
  ['warden', 'duralloy'],
  ['warden', 'scrap'],
];

export const ISSUED: readonly (readonly [ArsenalKind, GearForm])[] = [
  ['pistol', 'ferro'],
  ['blade', 'sinter'],
  ['baton', 'plasteel'],
  ['focus', 'vaultGlass'],
  ['carbine', 'ferro'],
];

const lineName = (look: FormLook): string => look.item.split(' ').slice(0, -1).join(' ');

function buildGear(): { definitions: GearDefinition[]; sets: GearSet[]; issued: number[] } {
  const definitions: GearDefinition[] = [];
  const sets: GearSet[] = [];
  const define = (index: number, look: FormLook): number => {
    const { slot, hides } = GEAR_PIECES[index]!;
    return definitions.push({ id: definitions.length, name: look.item, slot, model: gearModelId(index, 'male'), femaleModel: gearModelId(index, 'female'), hides, recolour: formSwaps(look) }) - 1;
  };
  for (const [motif, form] of SETS) {
    const gear: number[] = [];
    let line = '';
    GEAR_PIECES.forEach((piece, index) => {
      if (piece.motif !== motif) return;
      const look = pieceLook(piece, form);
      if (piece.slot === 'torso') line = lineName(look);
      gear.push(define(index, look));
    });
    sets.push({ motif, form, name: `${GEAR_MOTIF_INFO[motif].name} · ${line}`, gear });
  }
  const issued = ISSUED.map(([kind, form]) => define(GEAR_PIECES.findIndex((piece) => piece.weapon === kind), weaponLook(kind, form)));
  return { definitions, sets, issued };
}

const BUILT = buildGear();

export const GEAR_DEFINITIONS: readonly GearDefinition[] = BUILT.definitions;
export const GEAR_SETS: readonly GearSet[] = BUILT.sets;

export function gearSet(motif: GearMotif, form: GearForm): GearSet {
  const set = GEAR_SETS.find((entry) => entry.motif === motif && entry.form === form);
  if (!set) throw new Error(`no ${form} ${motif} set`);
  return set;
}

export function issuedWeapon(kind: ArsenalKind): number {
  const id = BUILT.issued[ISSUED.findIndex(([entry]) => entry === kind)];
  if (id === undefined) throw new Error(`no ${kind} is issued`);
  return id;
}
