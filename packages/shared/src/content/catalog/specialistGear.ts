import type { SkillId } from '../../character/skills.ts';
import type { RecipeDefinition } from '../../crafting/recipes.ts';
import { GEAR_CUT_INFO, GEAR_CUTS, type GearCut, type GearMotif, type ItemDefinition, type ItemIconShape } from '../../gear/items.ts';
import type { EquipmentSlot } from '../../gear/slots.ts';
import type { StatBlock, StatId } from '../../gear/stats.ts';
import { gear } from '../gearItem.ts';
import { ARMOUR_COUNTS, ARMOUR_SLOTS, HEAVY, inputCount, lineNameOf, MATERIAL_LADDER, prune, recipe, requirement, slugOf, type ArmourPiece, type ArmourSlot, type Material } from './items.ts';

interface Pattern {
  readonly item: ItemDefinition;
  readonly recipe: RecipeDefinition;
}

type Inputs = Readonly<Record<string, number>>;

const r = Math.round;

const CUT_DEFENCE = 0.6;
const CUT_OFF_DEFENCE = 0.2;

const FULLY_FITTED_FROM = MATERIAL_LADDER[1]!.level;

const fromFerro = (share: number) => (level: number): number => (level < FULLY_FITTED_FROM ? 0 : Math.max(1, r(level * share)));

const CUT_OFFENCE: Readonly<Record<ArmourSlot, (level: number) => number>> = {
  head: (l) => Math.max(1, r(l * 0.04)),
  torso: (l) => Math.max(1, r(l * 0.08)),
  hands: (l) => 1 + r(l * 0.14),
  legs: fromFerro(0.05),
  feet: fromFerro(0.03),
  back: fromFerro(0.05),
};

interface CutLine {
  readonly skill: SkillId;
  readonly guards: StatId;
  readonly spares: StatId;
  readonly sharpens: StatId;
  readonly pieces: Readonly<Record<ArmourSlot, ArmourPiece>>;
}

const CUT_LINES: Readonly<Record<GearCut, CutLine>> = {
  breacher: {
    skill: 'closeQuarters',
    guards: 'armor',
    spares: 'deflection',
    sharpens: 'power',
    pieces: {
      head: { noun: 'Faceplate', icon: 'helmet', description: 'A welded faceplate with one slit to see through. You will not need to look sideways.' },
      torso: { noun: 'Harness', icon: 'plate', description: 'An open lifting frame with a drive core on the breastbone. Most of the armour is the look on your face.' },
      hands: { noun: 'Strikers', icon: 'gloves', description: 'Ram blocks over the knuckles, on short pistons. Doors have started opening by themselves.' },
      legs: { noun: 'Pistons', icon: 'trousers', description: 'Hydraulic struts from hip to knee. Every step wants to be a charge.' },
      feet: { noun: 'Stompers', icon: 'boots', description: 'Steel toes and a spiked heel, for planting and for the other thing.' },
      back: { noun: 'Ram Pack', icon: 'pack', description: 'Two short thrusters that fire when you swing. The fuel gauge only shows yes.' },
    },
  },
  sharpshooter: {
    skill: 'marksmanship',
    guards: 'deflection',
    spares: 'armor',
    sharpens: 'accuracy',
    pieces: {
      head: { noun: 'Scope Mask', icon: 'hood', description: 'A close-fitting mask with a long scope over one eye. The other eye is for paperwork.' },
      torso: { noun: 'Rig', icon: 'vest', description: 'A chest rig hung with spare magazines, and a pad where the stock goes.' },
      hands: { noun: 'Grips', icon: 'gloves', description: 'Long bracers that lock at the wrist. Your hands stop shaking when you ask them to.' },
      legs: { noun: 'Braces', icon: 'trousers', description: 'Fatigues with one hard knee, for kneeling on things that were not meant to be knelt on.' },
      feet: { noun: 'Striders', icon: 'boots', description: 'Sprung soles that take up the recoil. They make no sound worth reporting.' },
      back: { noun: 'Feeder', icon: 'pack', description: 'A drum of ammunition with a belt over the shoulder. It ticks while it counts.' },
    },
  },
};

const pattern = (item: ItemDefinition, level: number, inputs: Inputs, experience: number): Pattern => ({ item, recipe: recipe('fabricator', 'engineering', item.id, level, inputs, experience) });

function cutStats({ guards, spares, sharpens }: CutLine, slot: ArmourSlot, level: number): StatBlock {
  const base = HEAVY[slot](level);
  return prune({ [guards]: Math.max(1, r(base * CUT_DEFENCE)), [spares]: r(base * CUT_OFF_DEFENCE), [sharpens]: CUT_OFFENCE[slot](level) });
}

function cutInputs(tier: Material, cut: GearCut, slot: ArmourSlot): Inputs {
  const most = Math.max(1, ARMOUR_COUNTS[slot] - 1);
  return cut === 'breacher' ? { [tier.plating]: most, [tier.fibre]: 1 } : { [tier.fibre]: most, [tier.plating]: 1 };
}

const visualOf = (tier: Material, motif: GearMotif) => ({ primary: motif === 'bulwark' ? tier.metal[0] : tier.cloth[0], secondary: tier.metal[1], emissive: tier.glow, motif, form: tier.form });

function cutPattern(tier: Material, cut: GearCut, slot: ArmourSlot): Pattern {
  const line = CUT_LINES[cut];
  const { motif } = GEAR_CUT_INFO[cut];
  const { noun, icon, description } = line.pieces[slot];
  const inputs = cutInputs(tier, cut, slot);
  const item = gear({
    id: cutArmourId(tier, cut, slot),
    name: `${lineNameOf(tier, motif)} ${noun}`,
    examine: `${description} ${motif === 'bulwark' ? tier.origin : tier.clothOrigin}`,
    rarity: tier.rarity,
    icon,
    slot,
    stats: cutStats(line, slot, tier.level),
    requires: requirement(line.skill, tier.level),
    visual: { ...visualOf(tier, motif), cut },
    value: tier.value * inputCount(inputs),
  });
  return pattern(item, tier.level, inputs, tier.experience * inputCount(inputs));
}

export const cutArmourId = (tier: Material, cut: GearCut, slot: ArmourSlot): string => `${slugOf(lineNameOf(tier, GEAR_CUT_INFO[cut].motif))}-${slugOf(CUT_LINES[cut].pieces[slot].noun)}`;

interface OffHand {
  readonly motif: GearMotif;
  readonly noun: string;
  readonly icon: ItemIconShape;
  readonly skill: SkillId;
  readonly stats: (level: number) => StatBlock;
  readonly inputs: (tier: Material) => Inputs;
  readonly description: string;
}

const OFF_HANDS: readonly OffHand[] = [
  { motif: 'bulwark', noun: 'Buckler', icon: 'buckler', skill: 'closeQuarters', stats: (l) => prune({ armor: 2 + r(l * 0.35), deflection: r(l * 0.16) }), inputs: (t) => ({ [t.plating]: 2 }), description: 'A small hard-light shield clamped to the forearm. It leaves one hand free, and that hand should be holding something.' },
  { motif: 'skirmisher', noun: 'Spotter Drone', icon: 'spotter', skill: 'marksmanship', stats: (l) => prune({ accuracy: 1 + r(l * 0.2), deflection: r(l * 0.08) }), inputs: (t) => ({ [t.plating]: 1, [t.fibre]: 1 }), description: 'It sits on your shoulder and calls the range. You steer it with your free hand, and it sulks if you put it away.' },
];

function offHandPattern(tier: Material, { motif, noun, icon, skill, stats, inputs, description }: OffHand): Pattern {
  const needs = inputs(tier);
  const item = gear({
    id: `${tier.key}-${slugOf(noun)}`,
    name: `${tier.name} ${noun}`,
    examine: `${description} ${tier.origin}`,
    rarity: tier.rarity,
    icon,
    slot: 'secondary',
    stats: stats(tier.level),
    requires: requirement(skill, tier.level),
    visual: { ...visualOf(tier, motif), primary: tier.metal[0] },
    value: tier.value * inputCount(needs),
  });
  return pattern(item, tier.level, needs, tier.experience * inputCount(needs));
}

interface Fitted {
  readonly id: string;
  readonly name: string;
  readonly examine: string;
  readonly tier: string;
  readonly slot: Extract<EquipmentSlot, 'eyes' | 'implant'>;
  readonly icon: ItemIconShape;
  readonly motif: GearMotif;
  readonly stats: StatBlock;
  readonly inputs: Inputs;
}

const FITTED: readonly Fitted[] = [
  { id: 'grit-respirator', name: 'Grit Respirator', examine: 'A dust mask with a stimulant cartridge where the filter goes. Breathe in before you swing.', tier: 'ferro', slot: 'eyes', icon: 'respirator', motif: 'bulwark', stats: { power: 2, armor: 1 }, inputs: { 'ferro-plating': 1, 'ballistic-cloth': 1 } },
  { id: 'dockside-respirator', name: 'Dockside Respirator', examine: 'Issued to the crews who cut up the barges. It smells of salt, and of somebody else shouting.', tier: 'duralloy', slot: 'eyes', icon: 'respirator', motif: 'bulwark', stats: { power: 4, armor: 3 }, inputs: { 'duralloy-plating': 1, 'tide-polymer': 1 } },
  { id: 'vault-respirator', name: 'Vault Respirator', examine: 'The air down there is old and very angry. This keeps the second part.', tier: 'vault-glass', slot: 'eyes', icon: 'respirator', motif: 'bulwark', stats: { power: 6, armor: 5 }, inputs: { 'vault-glass-plating': 1, 'bloom-silk': 1 } },
  { id: 'threat-visor', name: 'Threat Visor', examine: 'It draws a red box round anything that means you harm. Some days it draws one round the mirror.', tier: 'duralloy', slot: 'eyes', icon: 'visor', motif: 'skirmisher', stats: { accuracy: 4, deflection: 3 }, inputs: { 'duralloy-plating': 1, 'hull-trace': 2 } },
  { id: 'gloam-visor', name: 'Gloam Visor', examine: 'It shows you where things are about to be. Try not to look for yourself.', tier: 'vault-glass', slot: 'eyes', icon: 'visor', motif: 'skirmisher', stats: { accuracy: 6, deflection: 5 }, inputs: { 'vault-glass-plating': 1, 'vault-trace': 2 } },
  { id: 'adrenal-shunt', name: 'Adrenal Shunt', examine: 'A valve behind the ear with one setting. The setting is more.', tier: 'ferro', slot: 'implant', icon: 'implant', motif: 'bulwark', stats: { power: 3 }, inputs: { 'ferro-plating': 1, 'induction-coil': 1 } },
  { id: 'reflex-governor', name: 'Reflex Governor', examine: 'It takes the decision for you, a tenth of a second early. So far you have agreed with it.', tier: 'duralloy', slot: 'implant', icon: 'implant', motif: 'bulwark', stats: { power: 4, armor: 1 }, inputs: { 'duralloy-plating': 1, servo: 2 } },
  { id: 'second-heart', name: 'Second Heart', examine: 'It only beats when you are angry. Report it to MCorp, says the leaflet, and then the leaflet stops.', tier: 'vault-glass', slot: 'implant', icon: 'implant', motif: 'bulwark', stats: { power: 6, armor: 2 }, inputs: { 'vault-glass-plating': 1, 'gyro-stabiliser': 2 } },
  { id: 'trigger-splice', name: 'Trigger Splice', examine: 'A wire from the eye to the finger that leaves you out of it.', tier: 'ferro', slot: 'implant', icon: 'implant', motif: 'skirmisher', stats: { accuracy: 3 }, inputs: { 'ferro-plating': 1, 'induction-coil': 1 } },
  { id: 'drift-corrector', name: 'Drift Corrector', examine: 'It allows for wind, distance and regret.', tier: 'duralloy', slot: 'implant', icon: 'implant', motif: 'skirmisher', stats: { accuracy: 4, deflection: 1 }, inputs: { 'duralloy-plating': 1, servo: 2 } },
  { id: 'still-point', name: 'Still Point', examine: 'Everything stops for a moment before you fire. One day it may not start again.', tier: 'vault-glass', slot: 'implant', icon: 'implant', motif: 'skirmisher', stats: { accuracy: 6, deflection: 2 }, inputs: { 'vault-glass-plating': 1, 'gyro-stabiliser': 2 } },
];

const tierNamed = (key: string): Material => {
  const tier = MATERIAL_LADDER.find((candidate) => candidate.key === key);
  if (!tier) throw new Error(`The material ladder has no ${key}.`);
  return tier;
};

function fittedPattern({ id, name, examine, tier: key, slot, icon, motif, stats, inputs }: Fitted): Pattern {
  const tier = tierNamed(key);
  const { form: _form, ...visual } = visualOf(tier, motif);
  const item = gear({ id, name, examine, rarity: tier.rarity, icon, slot, stats, requires: requirement(motif === 'bulwark' ? 'closeQuarters' : 'marksmanship', tier.level), visual: { ...visual, primary: tier.metal[0] }, value: tier.value * inputCount(inputs) });
  return pattern(item, tier.level, inputs, tier.experience * inputCount(inputs));
}

const PATTERNS: readonly Pattern[] = [
  ...MATERIAL_LADDER.flatMap((tier) => [...GEAR_CUTS.flatMap((cut) => ARMOUR_SLOTS.map((slot) => cutPattern(tier, cut, slot))), ...OFF_HANDS.map((offHand) => offHandPattern(tier, offHand))]),
  ...FITTED.map(fittedPattern),
];

export const SPECIALIST_GEAR: readonly ItemDefinition[] = PATTERNS.map(({ item }) => item);

export const SPECIALIST_RECIPES: readonly RecipeDefinition[] = PATTERNS.map(({ recipe: made }) => made);

export const SPECIALIST_UNIQUES: readonly ItemDefinition[] = [
  gear({ id: 'cable-tooth', name: 'Cable Tooth', examine: 'Something in the ducts filed this down over years, on live wire. It still tastes of the main.', rarity: 'restricted', icon: 'knife', slot: 'primary', stats: { power: 10 }, requires: {}, visual: { primary: '#c8743a', secondary: '#2a2018', emissive: '#58c8ff' }, value: 90, weapon: { kind: 'knife', range: 1, speedTicks: 3 }, unique: true }),
  gear({ id: 'final-demand', name: 'Final Demand', examine: 'It prints a receipt for every needle. The total never goes down.', rarity: 'restricted', icon: 'needler', slot: 'primary', stats: { accuracy: 11 }, requires: { marksmanship: 7 }, visual: { primary: '#d8d6cc', secondary: '#23282f', emissive: '#ff4a4a' }, value: 160, weapon: { kind: 'needler', range: 4, speedTicks: 3 }, unique: true }),
  gear({ id: 'card-declined', name: 'Card Declined', examine: 'The front of an arrears frame, terminal and all. Whatever hits it is told to try another method.', rarity: 'restricted', icon: 'buckler', slot: 'secondary', stats: { armor: 9, deflection: 3 }, requires: { closeQuarters: 14 }, visual: { primary: '#3f6f8a', secondary: '#1c222b', emissive: '#ff2f45', motif: 'bulwark' }, value: 280, unique: true }),
  gear({ id: 'repossession-order', name: 'Repossession Order', examine: 'Both barrels are signed and countersigned. It takes back whatever you were standing on.', rarity: 'restricted', icon: 'scattergun', slot: 'primary', stats: { accuracy: 30 }, requires: { marksmanship: 23 }, visual: { primary: '#8a5a2e', secondary: '#1f1a18', emissive: '#ffb02e' }, value: 620, weapon: { kind: 'scattergun', range: 3, speedTicks: 5 }, unique: true }),
  gear({ id: 'load-bearing', name: 'Load-Bearing', examine: 'The rod that held up Block 7. The motion to remove it was carried.', rarity: 'classified', icon: 'polearm', slot: 'primary', stats: { power: 45 }, requires: { closeQuarters: 29 }, visual: { primary: '#8c7a68', secondary: '#2b2320', emissive: '#ff8a3a' }, value: 1000, weapon: { kind: 'polearm', range: 2, speedTicks: 5 }, unique: true }),
  gear({ id: 'door-policy', name: 'Door Policy', examine: 'It was built for doors. The frame that carried it had a very broad idea of a door.', rarity: 'classified', icon: 'cleaver', slot: 'primary', stats: { power: 71 }, requires: { closeQuarters: 42 }, visual: { primary: '#d9b23a', secondary: '#20252e', emissive: '#ff186d' }, value: 2200, weapon: { kind: 'cleaver', range: 1, speedTicks: 7 }, unique: true }),
];
