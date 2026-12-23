import { LENSES, RESPIRATORS, VISORS } from './accessories/eyewear.ts';
import { LANTERNS } from './accessories/lanterns.ts';
import { ARM_SHIELDS, RELIQUARIES, TARGETERS } from './accessories/offhands.ts';
import { CLOAKS } from './adept/cloaks.ts';
import { CROWNS } from './adept/crowns.ts';
import { BOOTS, CONDUITS, LEGGINGS } from './adept/limbs.ts';
import { LONGCOATS } from './adept/longcoats.ts';
import { MANTLETS } from './adept/mantlets.ts';
import { ARSENAL, wield, type ArsenalKind } from './arsenal.ts';
import { BARRIERS } from './bulwark/barriers.ts';
import { CARAPACES } from './bulwark/carapaces.ts';
import { HELMETS } from './bulwark/helmets.ts';
import { GAUNTLETS, LEGGUARDS, MAG_BOOTS } from './bulwark/limbs.ts';
import { PAULDRONS } from './bulwark/pauldrons.ts';
import { inEveryForm, perForm, type GearPiece } from './forms.ts';
import { HOODS } from './skirmisher/hoods.ts';
import { JACKETS } from './skirmisher/jackets.ts';
import { FATIGUES, GLOVES, TREADS } from './skirmisher/limbs.ts';
import { PACKS } from './skirmisher/packs.ts';
import { SPAULDERS } from './skirmisher/spaulders.ts';

export const GEAR_PIECES: readonly GearPiece[] = [
  ...inEveryForm({ key: 'bulwark helmet', motif: 'bulwark', slot: 'head', hides: ['head', 'hair', 'jaw'] }, HELMETS),
  ...inEveryForm({ key: 'bulwark pauldrons', motif: 'bulwark', slot: 'shoulders', hides: [] }, PAULDRONS),
  ...inEveryForm({ key: 'bulwark carapace', motif: 'bulwark', slot: 'torso', hides: ['torso', 'arms'] }, CARAPACES),
  ...inEveryForm({ key: 'bulwark gauntlets', motif: 'bulwark', slot: 'hands', hides: ['hands'] }, GAUNTLETS),
  ...inEveryForm({ key: 'bulwark legguards', motif: 'bulwark', slot: 'legs', hides: ['legs'] }, LEGGUARDS),
  ...inEveryForm({ key: 'bulwark mag-boots', motif: 'bulwark', slot: 'feet', hides: ['feet'] }, MAG_BOOTS),
  ...inEveryForm({ key: 'bulwark barrier', motif: 'bulwark', slot: 'back', hides: [] }, BARRIERS),
  ...inEveryForm({ key: 'skirmisher hood', motif: 'skirmisher', slot: 'head', hides: ['hair', 'jaw'] }, HOODS),
  ...inEveryForm({ key: 'skirmisher spaulders', motif: 'skirmisher', slot: 'shoulders', hides: [] }, SPAULDERS),
  ...inEveryForm({ key: 'skirmisher jacket', motif: 'skirmisher', slot: 'torso', hides: ['torso', 'arms'] }, JACKETS),
  ...inEveryForm({ key: 'skirmisher gloves', motif: 'skirmisher', slot: 'hands', hides: ['hands'] }, GLOVES),
  ...inEveryForm({ key: 'skirmisher fatigues', motif: 'skirmisher', slot: 'legs', hides: ['legs'] }, FATIGUES),
  ...inEveryForm({ key: 'skirmisher treads', motif: 'skirmisher', slot: 'feet', hides: ['feet'] }, TREADS),
  ...inEveryForm({ key: 'skirmisher pack', motif: 'skirmisher', slot: 'back', hides: [] }, PACKS),
  ...inEveryForm({ key: 'adept crown', motif: 'warden', slot: 'head', hides: ['hair'] }, CROWNS),
  ...inEveryForm({ key: 'adept mantlets', motif: 'warden', slot: 'shoulders', hides: [] }, MANTLETS),
  ...inEveryForm({ key: 'adept longcoat', motif: 'warden', slot: 'torso', hides: ['torso', 'arms'] }, LONGCOATS),
  ...inEveryForm({ key: 'adept conduits', motif: 'warden', slot: 'hands', hides: ['hands'] }, CONDUITS),
  ...inEveryForm({ key: 'adept leggings', motif: 'warden', slot: 'legs', hides: ['legs'] }, LEGGINGS),
  ...inEveryForm({ key: 'adept boots', motif: 'warden', slot: 'feet', hides: ['feet'] }, BOOTS),
  ...inEveryForm({ key: 'adept cloak', motif: 'warden', slot: 'back', hides: [] }, CLOAKS),
  ...inEveryForm({ key: 'bulwark respirator', motif: 'bulwark', slot: 'eyes', hides: ['jaw'] }, RESPIRATORS),
  ...inEveryForm({ key: 'skirmisher visor', motif: 'skirmisher', slot: 'eyes', hides: [] }, VISORS),
  ...inEveryForm({ key: 'adept lens', motif: 'warden', slot: 'eyes', hides: [] }, LENSES),
  ...inEveryForm({ key: 'bulwark arm shield', motif: 'bulwark', slot: 'secondary', hides: [] }, ARM_SHIELDS),
  ...inEveryForm({ key: 'skirmisher targeter', motif: 'skirmisher', slot: 'secondary', hides: [] }, TARGETERS),
  ...inEveryForm({ key: 'adept reliquary', motif: 'warden', slot: 'secondary', hides: [] }, RELIQUARIES),
  ...inEveryForm({ key: 'belt lantern', slot: 'utility', hides: [] }, LANTERNS),
  ...(Object.keys(ARSENAL) as ArsenalKind[]).flatMap((kind) => inEveryForm({ key: `held ${kind}`, slot: 'primary', weapon: kind, hides: [] }, perForm(wield(kind)))),
];
