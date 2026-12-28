import type { EquipmentSlot, GearMotif, WeaponKind } from '@containment/shared';
import * as adept from './adept.ts';
import { wield } from './arsenal.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import * as bulwark from './bulwark.ts';
import type { Covered } from '../../src/lowpoly/wearing.ts';
import type { Frame } from './frame.ts';
import * as skirmisher from './skirmisher.ts';

export interface GearPiece {
  readonly key: string;
  readonly motif?: GearMotif;
  readonly slot: EquipmentSlot;
  readonly weapon?: WeaponKind;
  readonly hides: readonly Covered[];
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
  { key: 'antenna', motif: 'warden', slot: 'primary', weapon: 'antenna', hides: [], build: wield('antenna') },
  { key: 'shock baton', slot: 'primary', weapon: 'baton', hides: [], build: wield('baton') },
  { key: 'monoblade', slot: 'primary', weapon: 'blade', hides: [], build: wield('blade') },
  { key: 'coil pistol', slot: 'primary', weapon: 'pistol', hides: [], build: wield('pistol') },
  { key: 'pulse carbine', slot: 'primary', weapon: 'carbine', hides: [], build: wield('carbine') },
  { key: 'psi focus', slot: 'primary', weapon: 'focus', hides: [], build: wield('focus') },
];
