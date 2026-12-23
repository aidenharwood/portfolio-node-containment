import type { SkillId } from '../../character/skills.ts';
import type { WeaponKind } from '../../combat/weapons.ts';
import type { CraftingStation, RecipeDefinition } from '../../crafting/recipes.ts';
import type { ConsumableKind, GearForm, GearMotif, ItemDefinition, ItemIconShape, ItemRarity } from '../../gear/items.ts';
import type { EquipmentSlot } from '../../gear/slots.ts';
import type { StatBlock, StatId } from '../../gear/stats.ts';
import { boostTicksForMinutes } from '../../character/boosts.ts';
import { experienceForLevel, roundExperience } from '../../character/skills.ts';
import { gear } from '../gearItem.ts';

const material = (id: string, name: string, examine: string, icon: ItemIconShape, colors: readonly [string, string], value: number): ItemDefinition => ({
  id,
  name,
  examine,
  category: 'material',
  rarity: 'standard',
  icon,
  iconColors: colors,
  maxStack: 100,
  value,
});

const consumable = (kind: ConsumableKind) => (id: string, name: string, examine: string, icon: ItemIconShape, colors: readonly [string, string], value: number, heal: number, verb = kind === 'food' ? 'Eat' : 'Drink'): ItemDefinition => ({
  id,
  name,
  examine,
  category: 'consumable',
  rarity: 'standard',
  icon,
  iconColors: colors,
  maxStack: 1,
  value,
  consumable: { kind, verb, heal },
});

const food = consumable('food');
const medicine = consumable('medicine');

const boosted = (item: ItemDefinition, stats: StatBlock, minutes: number): ItemDefinition =>
  item.consumable ? { ...item, consumable: { ...item.consumable, boost: { stats, durationTicks: boostTicksForMinutes(minutes) } } } : item;

export const KIT_BOOST_MINUTES = 10;

const kit = (id: string, name: string, examine: string, icon: ItemIconShape, colors: readonly [string, string], value: number, stats: StatBlock): ItemDefinition =>
  boosted(consumable('kit')(id, name, examine, icon, colors, value, 0, 'Apply'), stats, KIT_BOOST_MINUTES);

export const MATERIALS: readonly ItemDefinition[] = [
  material('hand-leaf-cutting', 'Hand-leaf Cutting', 'A cutting from a clinic plant that learned to grip. It holds on to the pot.', 'leaf', ['#7aa84a', '#b8683a'], 4),
  material('scrap-metal', 'Scrap Metal', 'Bent panel, stripped bolts and half a dead circuit board. Worth something pressed flat.', 'scrap', ['#8a7a6a', '#4a3a30'], 2),
  material('scrap-plating', 'Scrap Plating', 'Scrap pressed flat and spot-welded into rough armour plate. Ugly, but it stops things.', 'plating', ['#8a7a6a', '#5a4a3a'], 6),
  material('silt-iron', 'Silt Iron', 'Iron dredged from the canal, still black with silt.', 'scrap', ['#4c555e', '#7a8896'], 6),
  material('ferro-plating', 'Ferro Plating', 'Canal iron rolled and laminated into ferro-composite plate. Half of Floodline stands on it.', 'plating', ['#5a5650', '#2e2a26'], 16),
  material('rag-bundle', 'Rag Bundle', 'Rags, cable ties and the odd sock. Every nest on Scrap Row is made of this.', 'fibre', ['#a89a7a', '#5a4a3a'], 2),
  material('reed-bundle', 'Reed Bundle', 'Tough canal reeds, cut green.', 'fibre', ['#8a9a4a', '#4a5a2a'], 5),
  material('ballistic-cloth', 'Ballistic Cloth', 'Reed fibre woven dense and set in resin. It stops shrapnel, mostly.', 'sheet', ['#b08a2a', '#6a5418'], 14),
  material('trace-dust', 'Trace Dust', 'Faintly glowing dust scraped from where an anomaly passed.', 'shard', ['#b6ff4f', '#3a5a1a'], 3),
  material('culvert-trace', 'Drain Trace', 'Brighter residue from the storm drains. It hums if you hold it close.', 'shard', ['#3fe0b0', '#14503c'], 9),
  material('allotment-greens', 'Tray Greens', 'Chard, cress and something leafy the label swears is spinach.', 'moss', ['#5a8a3a', '#2a4a1a'], 2),
  material('basin-eel', 'Canal Eel', 'A slick black eel from the canal. It is still annoyed.', 'eel', ['#4a6464', '#5a7a6a'], 4),
  material('heavy-scrap', 'Heavy Scrap', 'Engine blocks, lift counterweights and tram axles. The good stuff.', 'scrap', ['#9a5a3a', '#3a2018'], 12),
  material('plasteel-plating', 'Plasteel Plating', 'Ferro and heavy scrap, pressed hot with a polymer binder. It rings when you drop it.', 'plating', ['#757c86', '#3a4048'], 52),
  material('lab-culture', 'Lab Culture', 'A tray of pale fibrous growth from a clinic culture bench. It grows back overnight.', 'moss', ['#d8d0b8', '#8a9a7a'], 10),
  material('synth-weave', 'Synth-weave', 'Cultured fibre spun into a tough blue-grey cloth.', 'sheet', ['#5f7f86', '#22363a'], 28),
  material('amber-trace', 'Amber Trace', 'Residue off a sleep ward floor. It is warm, and it remembers being somebody.', 'shard', ['#e8a21c', '#5a3a10'], 18),
  material('hull-plate', 'Hull Plate', 'Plate cut from the barge that went down at the outfall. Thick, pitted and very good.', 'panel', ['#4a5a6a', '#2a3038'], 20),
  material('duralloy-plating', 'Duralloy Plating', 'Hull plate re-rolled into a light, hard duralloy. Shipwrights would weep.', 'plating', ['#a8b8c8', '#5a6878'], 60),
  material('tide-weed', 'Tide Weed', 'Dark, rubbery weed from the outfall. It moves against the current.', 'moss', ['#2a4a3a', '#6a8a4a'], 16),
  material('tide-polymer', 'Tide Polymer', 'Tide weed fibre cured into a black, rubbery sheet. It sheds water and, somehow, dread.', 'sheet', ['#5c5a44', '#26261a'], 44),
  material('hull-trace', 'Hull Trace', 'Bright residue scraped from the inside of a barge hull. It knocks, faintly.', 'shard', ['#c79bff', '#3a1a5a'], 30),
  material('directorate-salvage', 'Breach Salvage', 'Pale panel and cell fittings stripped from a breached ward. Nobody is going to miss them, officially.', 'panel', ['#d8d6cc', '#e86a1c'], 40),
  material('sinter-plating', 'Sinter Plating', 'Breach salvage fused under pressure into pale ceramic tiles. Lighter than plasteel and colder than it should be.', 'plating', ['#e8e6dc', '#9a988e'], 110),
  material('red-moss', 'Red Moss', 'Moss from a quarantined ward. It grows towards the beds.', 'moss', ['#8a2a22', '#3a0e0a'], 30),
  material('red-mesh', 'Red Mesh', 'Red moss fibre, synthesised into a fine, slightly warm mesh.', 'sheet', ['#8a3a32', '#3a1410'], 80),
  material('red-trace', 'Red Trace', 'Residue from behind twin red bars. It is cold, and it is listening.', 'shard', ['#d8322a', '#3a0a08'], 60),
  material('vault-residue', 'Vault Residue', 'Black glassy crust from the floor of the W1 vault. It reflects rooms that are not there.', 'shard', ['#1a2a3a', '#4fe3ff'], 70),
  material('vault-glass-plating', 'Vault Glass Plating', 'Residue refined into dark glass panes. They are harder than sinter, and they hum.', 'plating', ['#2a3a4a', '#7fd8ff'], 200),
  material('vault-bloom', 'Vault Bloom', 'A pale flower that grows in the dark of the W1 vault. It turns to follow you.', 'flower', ['#c8d8e8', '#4a6a8a'], 60),
  material('bloom-silk', 'Bloom Silk', 'Silk spun from vault bloom. It shimmers when nobody is looking at it.', 'sheet', ['#c8d8e8', '#7fd8ff'], 150),
  material('vault-trace', 'Vault Trace', 'Residue from under the W1 pressure vessel. It feels like being looked at from below.', 'shard', ['#7fd8ff', '#0a1a2a'], 110),
  material('copper-wire', 'Copper Wire', 'Copper stripped off an old signal drum. Half of Block 12 is wired with it, and most of that half is not supposed to be.', 'coil', ['#c8743a', '#5a2e14'], 4),
  material('brass-fittings', 'Brass Fittings', 'Gears, pins and bushings knocked off an old sluice motor. Green with age and still true.', 'cell', ['#c8a23a', '#4a6a3a'], 10),
  material('bearing-steel', 'Bearing Steel', 'Races and balls from a crusher housing. They roll downhill, and occasionally up it.', 'rotor', ['#9aa4ae', '#3a4048'], 22),
  material('hull-rivets', 'Hull Rivets', 'Fist-sized rivets cut from a seam. Each one held back the sea for eighty years, more or less.', 'scrap', ['#6a5a4a', '#c79bff'], 34),
  material('induction-coil', 'Induction Coil', 'Stripped wire wound tight round a ferrite core. It hums whenever you walk past a socket.', 'coil', ['#c8743a', '#7a3e1a'], 12),
  material('servo', 'Servo', 'Sluice-motor fittings rebuilt into a small servo. It twitches when you hold it.', 'servo', ['#c8a23a', '#6a5a2a'], 26),
  material('gyro-stabiliser', 'Gyro Stabiliser', 'Bearing races ground true and spun up in a sealed housing. It refuses to fall over.', 'rotor', ['#9aa4ae', '#5a6068'], 52),
  material('cell-mesh', 'Cell Mesh', 'MCorp containment mesh from a sprung cell door. Whatever was behind it pushed outwards.', 'panel', ['#d8d6cc', '#d8322a'], 50),
  material('day-old-loaf', 'Day-old Loaf', "Too hard to eat on its own. Good for soaking up broth.", 'loaf', ['#c8a060', '#7a5a2a'], 2),
];

export const PROVISIONS: readonly ItemDefinition[] = [
  food('smoked-eel', 'Smoked Eel', 'Brined, smoked and chewy. Uma’s best seller.', 'eel', ['#6a4a2a', '#2a1a10'], 9, 8),
  boosted(medicine('greens-poultice', 'Greens Poultice', 'Mashed greens bound with trace dust. It stings, then it helps.', 'gel', ['#7cf29a', '#1f5f35'], 10, 3, 'Apply'), { armor: 2, hazardShielding: 2 }, 3),
  food('noodle-bowl', 'Bowl of Noodles', 'Broth, noodles and whatever came in on the last tram.', 'bowl', ['#e8c070', '#8a5a2a'], 15, 10),
  food('eel-pie', 'Eel Pie', 'A vat-yeast crust with a canal eel inside. A head pokes through the top. Tradition, apparently.', 'pie', ['#c8904a', '#4a3020'], 24, 16),
  boosted(medicine('culture-salve', 'Culture Salve', 'A cool grey paste that knits skin while you watch.', 'tin', ['#d8d0b8', '#e8a21c'], 70, 8, 'Apply'), { armor: 8, deflection: 8 }, 4),
  food('culture-cutlet', 'Culture Cutlet', 'Lab culture, breaded and fried. Officially it is not food. Unofficially it is the Thursday special.', 'dish', ['#c8923c', '#8a9a7a'], 60, 22),
  food('tide-broth', 'Tide Broth', 'Eel and tide weed. It tastes of the sea and of something underneath the sea.', 'bowl', ['#2a4a3a', '#c79bff'], 70, 26, 'Drink'),
  boosted(medicine('tide-tincture', 'Tide Tincture', 'Tide weed steeped over hull trace. It sloshes the wrong way in the bottle, and so do you, harder.', 'vial', ['#6a8a4a', '#c79bff'], 100, 12), { power: 5, accuracy: 5, focus: 5 }, 4),
  food('moss-pasty', 'Red Moss Pasty', "Red moss baked into yesterday's loaf. It is warm in the middle. It is warm in the middle for a long time.", 'pie', ['#c8a060', '#8a2a22'], 90, 32),
  food('bloom-chowder', 'Bloom Chowder', 'Vault bloom and canal eel in a pale broth. The petals all face the spoon.', 'bowl', ['#c8d8e8', '#2a3a3a'], 150, 40, 'Drink'),
  boosted(medicine('red-salve', 'Red Salve', 'An MCorp field salve, made from what grows by the beds. It works. Do not ask how.', 'tin', ['#d8322a', '#3a0a08'], 160, 13, 'Apply'), { power: 8, accuracy: 8, focus: 8 }, 4),
  boosted(medicine('bloom-elixir', 'Bloom Distillate', 'Distilled vault bloom. You feel very well, and very watched.', 'vial', ['#c8d8e8', '#7fd8ff'], 260, 16), { armor: 16, deflection: 16, cognitiveWard: 16, hazardShielding: 6 }, 5),
  boosted(medicine('grip-tincture', 'Grip Tincture', 'A tincture of hand-leaf. Your fingers close a moment before you tell them to.', 'vial', ['#b6ff4f', '#3a5a2a'], 26, 5), { power: 2, accuracy: 2, focus: 2 }, 3),
  boosted(medicine('amber-tincture', 'Amber Tincture', 'Culture and amber residue, cooked clear. It is warm going down and it keeps you warm after. Do not ask what remembers.', 'vial', ['#e8a21c', '#3a2a10'], 60, 6), { power: 4, accuracy: 4, focus: 4 }, 4),
  boosted(medicine('reed-tonic', 'Reed Tonic', 'Bitter green tonic with a bright sediment that never settles. Do not shake.', 'vial', ['#3fe0b0', '#1a4a3a'], 40, 5), { cognitiveWard: 5, insight: 2 }, 3),
];

export interface Material {
  readonly key: string;
  readonly form: GearForm;
  readonly name: string;
  readonly level: number;
  readonly rarity: ItemRarity;
  readonly plating: string;
  readonly fibre: string;
  readonly trace: string;
  readonly metal: readonly [string, string];
  readonly cloth: readonly [string, string];
  readonly glow: string;
  readonly skirmisher: string;
  readonly warden: string;
  readonly origin: string;
  readonly clothOrigin: string;
  readonly value: number;
  readonly experience: number;
}

export const MATERIAL_LADDER: readonly Material[] = [
  {
    key: 'scrap',
    form: 'scrap',
    name: 'Scrap',
    level: 1,
    rarity: 'standard',
    plating: 'scrap-plating',
    fibre: 'rag-bundle',
    trace: 'trace-dust',
    metal: ['#ad6249', '#302633'],
    cloth: ['#8d735c', '#493444'],
    glow: '#87fb25',
    skirmisher: 'Scav',
    warden: 'Static',
    origin: 'Bolted together from whatever the heaps gave up.',
    clothOrigin: 'Stitched from rags and cable ties the heaps gave up.',
    value: 12,
    experience: 0.5,
  },
  {
    key: 'ferro',
    form: 'ferro',
    name: 'Ferro',
    level: 10,
    rarity: 'issued',
    plating: 'ferro-plating',
    fibre: 'ballistic-cloth',
    trace: 'culvert-trace',
    metal: ['#537794', '#192538'],
    cloth: ['#d99f37', '#285058'],
    glow: '#20da99',
    skirmisher: 'Runner',
    warden: 'Null',
    origin: 'Laminated canal iron. Heavy, honest and slightly damp.',
    clothOrigin: 'Ballistic cloth, resin-set against the canal damp. It mostly works.',
    value: 60,
    experience: 1.6,
  },
  {
    key: 'plasteel',
    form: 'plasteel',
    name: 'Plasteel',
    level: 20,
    rarity: 'restricted',
    plating: 'plasteel-plating',
    fibre: 'synth-weave',
    trace: 'amber-trace',
    metal: ['#a7c3ce', '#25344f'],
    cloth: ['#427b90', '#183254'],
    glow: '#ff811b',
    skirmisher: 'Rigger',
    warden: 'Vigil',
    origin: 'Scrap Row plasteel, pressed hot on a servo press.',
    clothOrigin: 'Woven from lab culture. It is warmer than it should be.',
    value: 140,
    experience: 3.5,
  },
  {
    key: 'duralloy',
    form: 'duralloy',
    name: 'Duralloy',
    level: 30,
    rarity: 'classified',
    plating: 'duralloy-plating',
    fibre: 'tide-polymer',
    trace: 'hull-trace',
    metal: ['#908ec6', '#31264d'],
    cloth: ['#53496e', '#c5b5dd'],
    glow: '#8535ff',
    skirmisher: 'Slipway',
    warden: 'Tidewarden',
    origin: 'Cut from barges that never left the outfall.',
    clothOrigin: 'Tide polymer, cured on the drying rails at Rinse Row.',
    value: 260,
    experience: 5.8,
  },
  {
    key: 'sinter',
    form: 'sinter',
    name: 'Sinter',
    level: 40,
    rarity: 'classified',
    plating: 'sinter-plating',
    fibre: 'red-mesh',
    trace: 'red-trace',
    metal: ['#e4dfcf', '#302633'],
    cloth: ['#af304e', '#261730'],
    glow: '#ff186d',
    skirmisher: 'Cordon',
    warden: 'Redline',
    origin: 'MCorp issue, once. The serial numbers are filed off.',
    clothOrigin: 'Red mesh out of a quarantine ward. It hums near the beds.',
    value: 460,
    experience: 8,
  },
  {
    key: 'vault-glass',
    form: 'vaultGlass',
    name: 'Vault Glass',
    level: 50,
    rarity: 'anomalous',
    plating: 'vault-glass-plating',
    fibre: 'bloom-silk',
    trace: 'vault-trace',
    metal: ['#3659ad', '#151935'],
    cloth: ['#b6dcf8', '#27438d'],
    glow: '#25bcff',
    skirmisher: 'Gloam',
    warden: 'Hollow',
    origin: 'Not made so much as persuaded. It hums when you are alone.',
    clothOrigin: 'Bloom silk. It turns to face you when you take it off.',
    value: 800,
    experience: 10.5,
  },
];

const slugOf = (name: string): string => name.toLowerCase().replace(/[^a-z]+/g, '-');

interface WeaponShape {
  readonly kind: WeaponKind;
  readonly later?: number;
  readonly noun: string;
  readonly icon: ItemIconShape;
  readonly skill: SkillId;
  readonly range: number;
  readonly speedTicks: number;
  readonly stats: (level: number) => StatBlock;
  readonly inputs: (tier: Material) => Readonly<Record<string, number>>;
  readonly examine: string;
}

const r = Math.round;

const WEAPONS: readonly WeaponShape[] = [
  { kind: 'baton', noun: 'Shock Baton', icon: 'baton', skill: 'closeQuarters', range: 1, speedTicks: 4, stats: (l) => ({ power: 4 + r(l * 0.7) }), inputs: (t) => ({ [t.plating]: 1 }), examine: 'A short shock baton with a side grip. The prongs spit when it lands.' },
  { kind: 'blade', noun: 'Monoblade', icon: 'blade', skill: 'closeQuarters', range: 1, speedTicks: 4, stats: (l) => ({ power: 6 + r(l * 0.8) }), inputs: (t) => ({ [t.plating]: 2 }), examine: 'A long single-edged blade, honed down to a few molecules along the edge. Mind your thumbs.' },
  { kind: 'maul', noun: 'Power Hammer', icon: 'maul', skill: 'closeQuarters', range: 1, speedTicks: 5, stats: (l) => ({ power: 10 + r(l * 1.3) }), inputs: (t) => ({ [t.plating]: 3 }), examine: 'A two-handed breaching hammer with a piston in the head. Slow, and very persuasive.' },
  { kind: 'knife', later: 2, noun: 'Mono-knife', icon: 'knife', skill: 'closeQuarters', range: 1, speedTicks: 3, stats: (l) => ({ power: 4 + r(l * 0.72) }), inputs: (t) => ({ [t.plating]: 1, [t.fibre]: 1 }), examine: 'A short blade for people who like to stand very close. It is in and out before anyone can object.' },
  { kind: 'polearm', later: 5, noun: 'Shock Lance', icon: 'polearm', skill: 'closeQuarters', range: 2, speedTicks: 5, stats: (l) => ({ power: 8 + r(l * 1.15) }), inputs: (t) => ({ [t.plating]: 2, [t.fibre]: 1 }), examine: 'A charged pole with a long reach. Keep it between you and the thing with the teeth.' },
  { kind: 'greatblade', later: 8, noun: 'Greatblade', icon: 'greatblade', skill: 'closeQuarters', range: 1, speedTicks: 6, stats: (l) => ({ power: 9 + r(l * 1.15) }), inputs: (t) => ({ [t.plating]: 4 }), examine: 'As tall as you are, and less willing to compromise. It takes both hands and most of the corridor.' },
  { kind: 'pistol', noun: 'Coil Pistol', icon: 'pistol', skill: 'marksmanship', range: 5, speedTicks: 5, stats: (l) => ({ accuracy: 4 + r(l * 0.7) }), inputs: (t) => ({ [t.plating]: 2 }), examine: 'A magnetic sidearm that spits flechettes down a wound barrel. Hand-built and hand-tuned.' },
  { kind: 'carbine', noun: 'Pulse Carbine', icon: 'carbine', skill: 'marksmanship', range: 7, speedTicks: 5, stats: (l) => ({ accuracy: 6 + r(l * 0.9) }), inputs: (t) => ({ [t.plating]: 2, [t.fibre]: 1 }), examine: 'A two-handed carbine that fires charged bolts in short pulses. It comes with a strap.' },
  { kind: 'rifle', noun: 'Rail Rifle', icon: 'rifle', skill: 'marksmanship', range: 9, speedTicks: 7, stats: (l) => ({ accuracy: 7 + r(l * 1.0) }), inputs: (t) => ({ [t.plating]: 3, [t.fibre]: 1 }), examine: 'A long rail rifle. It outreaches anything that wants to bite you.' },
  { kind: 'scattergun', later: 3, noun: 'Scattergun', icon: 'scattergun', skill: 'marksmanship', range: 3, speedTicks: 5, stats: (l) => ({ accuracy: 6 + r(l * 0.88) }), inputs: (t) => ({ [t.plating]: 3 }), examine: 'A wide-bore gun that empties a room from the doorway. Aiming is a courtesy.' },
  { kind: 'focus', noun: 'Psi Focus', icon: 'focus', skill: 'psionics', range: 4, speedTicks: 5, stats: (l) => ({ focus: 4 + r(l * 0.7) }), inputs: (t) => ({ [t.trace]: 2, [t.plating]: 1 }), examine: 'A hand emitter clamped round a splinter of trace that will not sit still. It wants to point at things.' },
  { kind: 'orb', later: 4, noun: 'Orbit Core', icon: 'orb', skill: 'psionics', range: 3, speedTicks: 4, stats: (l) => ({ focus: 4 + r(l * 0.7) }), inputs: (t) => ({ [t.trace]: 2, [t.fibre]: 1 }), examine: 'A knot of trace that floats a hand above your palm. It is quicker than a focus, and it likes you.' },
  { kind: 'resonator', noun: 'Resonator', icon: 'resonator', skill: 'psionics', range: 4, speedTicks: 6, stats: (l) => ({ focus: 6 + r(l * 0.95) }), inputs: (t) => ({ [t.trace]: 3, [t.plating]: 2 }), examine: 'A two-handed pylon. The rings touch nothing, and it hums a note only you can hear.' },
];

type BodySlot = Extract<EquipmentSlot, 'head' | 'torso' | 'hands' | 'legs' | 'feet'>;

type AccessorySlot = Extract<EquipmentSlot, 'shoulders' | 'eyes' | 'secondary'>;

type ArmourSlot = BodySlot | 'back' | AccessorySlot;

type LongServingSlot = Exclude<ArmourSlot, AccessorySlot>;

const BODY_SLOTS: readonly BodySlot[] = ['head', 'torso', 'hands', 'legs', 'feet'];

const LONG_SERVING_SLOTS: readonly LongServingSlot[] = [...BODY_SLOTS, 'back'];

const ARMOUR_SLOTS: readonly ArmourSlot[] = [...LONG_SERVING_SLOTS, 'shoulders', 'eyes', 'secondary'];

const UNLOCKS_LATER: Readonly<Record<AccessorySlot, number>> = { shoulders: 4, eyes: 6, secondary: 7 };

const unlockAt = (tier: Material, slot: ArmourSlot): number => tier.level + (slot in UNLOCKS_LATER ? UNLOCKS_LATER[slot as AccessorySlot] : 0);

const HEAVY: Readonly<Record<Exclude<ArmourSlot, 'eyes' | 'secondary'>, (l: number) => number>> = {
  back: (l) => 1 + r(l * 0.3),
  head: (l) => 2 + r(l * 0.4),
  torso: (l) => 4 + r(l * 0.9),
  hands: (l) => 1 + r(l * 0.25),
  legs: (l) => 2 + r(l * 0.5),
  feet: (l) => 1 + r(l * 0.25),
  shoulders: (l) => 1 + r(l * 0.2),
};

interface ArmourPiece {
  readonly noun: string;
  readonly icon: ItemIconShape;
  readonly description: string;
}

const LINES: Readonly<Record<GearMotif, { readonly skill: SkillId; readonly shapes: Readonly<Record<ArmourSlot, ArmourPiece>> }>> = {
  bulwark: {
    skill: 'closeQuarters',
    shapes: {
      head: { noun: 'Helmet', icon: 'helmet', description: 'A sealed helmet with a wide visor and a comm bead in the left ear.' },
      torso: { noun: 'Carapace', icon: 'plate', description: 'A segmented chest shell with a power spine down the back.' },
      hands: { noun: 'Gauntlets', icon: 'gloves', description: 'Armoured gauntlets with servo-driven knuckles.' },
      legs: { noun: 'Legguards', icon: 'trousers', description: 'Thigh and shin plates over a padded undersuit.' },
      feet: { noun: 'Mag-boots', icon: 'boots', description: 'Heavy boots with magnetic soles. They hold the deck when something shoves.' },
      shoulders: { noun: 'Pauldrons', icon: 'pauldrons', description: 'Shoulder armour on its own servos. Doorways become a negotiation.' },
      eyes: { noun: 'Respirator', icon: 'respirator', description: 'A filter mask with its own air. It makes everything you say sound like an order.' },
      secondary: { noun: 'Arm Shield', icon: 'buckler', description: 'A forearm shield with a grip behind it. Leaves the other hand free for the argument.' },
      back: { noun: 'Barrier', icon: 'shield', description: 'A back-mounted barrier generator. It throws a hard-light screen over your shoulders when something swings.' },
    },
  },
  skirmisher: {
    skill: 'marksmanship',
    shapes: {
      head: { noun: 'Hood', icon: 'hood', description: 'A recon hood with a flip-down lens.' },
      torso: { noun: 'Jacket', icon: 'vest', description: 'A cut-down flak jacket with magazine pouches.' },
      hands: { noun: 'Gloves', icon: 'gloves', description: 'Fingerless shooting gloves with a trigger pad.' },
      legs: { noun: 'Fatigues', icon: 'trousers', description: 'Cargo fatigues with a holster loop on the thigh.' },
      feet: { noun: 'Treads', icon: 'boots', description: 'Light treads with grip soles.' },
      shoulders: { noun: 'Spaulders', icon: 'pauldrons', description: 'Light shoulder guards on a quick-release harness.' },
      eyes: { noun: 'Visor', icon: 'visor', description: 'A targeting visor. It draws a small, polite box round whatever you should be shooting.' },
      secondary: { noun: 'Targeter', icon: 'targeter', description: 'A wrist-mounted rangefinder that does the sums you do not have time for.' },
      back: { noun: 'Pack', icon: 'pack', description: 'A recon pack with a whip antenna and spare cells.' },
    },
  },
  warden: {
    skill: 'psionics',
    shapes: {
      head: { noun: 'Crown', icon: 'cowl', description: 'A hood with a neural crown sewn into the band. The nodes stay warm.' },
      torso: { noun: 'Longcoat', icon: 'coat', description: 'A long coat with a Faraday lining. The static stays outside.' },
      hands: { noun: 'Conduits', icon: 'gloves', description: 'Gloves threaded with conductive filament, to bleed off whatever comes through you.' },
      legs: { noun: 'Leggings', icon: 'trousers', description: 'Close leggings with a grounding strip down each side.' },
      feet: { noun: 'Boots', icon: 'boots', description: 'Soft-soled boots with a ground wire to the heel.' },
      shoulders: { noun: 'Mantlets', icon: 'pauldrons', description: 'Shoulder dampers that soak up a stray thought before it reaches your neck.' },
      eyes: { noun: 'Lens', icon: 'lens', description: 'A lens ground for looking at things that would rather you did not.' },
      secondary: { noun: 'Reliquary', icon: 'reliquary', description: 'A cage with a splinter of trace inside, carried in the off hand. It leans towards trouble.' },
      back: { noun: 'Cloak', icon: 'cape', description: 'A shoulder cloak that drinks stray signal.' },
    },
  },
};

const prune = (stats: Record<string, number>): StatBlock => Object.fromEntries(Object.entries(stats).filter(([, value]) => value > 0)) as StatBlock;

function eyeStats(motif: GearMotif, level: number): StatBlock {
  switch (motif) {
    case 'bulwark':
      return prune({ hazardShielding: 2 + r(level * 0.12), armor: r(level * 0.06) });
    case 'skirmisher':
      return prune({ accuracy: 1 + r(level * 0.06), deflection: r(level * 0.06) });
    case 'warden':
      return prune({ focus: 1 + r(level * 0.05), insight: 1 + r(level / 20), cognitiveWard: r(level * 0.05) });
  }
}

function offhandStats(motif: GearMotif, level: number): StatBlock {
  switch (motif) {
    case 'bulwark':
      return prune({ armor: 2 + r(level * 0.25), deflection: 1 + r(level * 0.15) });
    case 'skirmisher':
      return prune({ accuracy: 1 + r(level * 0.1), deflection: 1 + r(level * 0.12) });
    case 'warden':
      return prune({ focus: 1 + r(level * 0.1), cognitiveWard: 1 + r(level * 0.12) });
  }
}

function armourStats(motif: GearMotif, slot: ArmourSlot, level: number): StatBlock {
  if (slot === 'eyes') return eyeStats(motif, level);
  if (slot === 'secondary') return offhandStats(motif, level);
  const base = HEAVY[slot](level);
  const hazard = slot === 'torso' || slot === 'head' || slot === 'back' ? 1 : 0;
  switch (motif) {
    case 'bulwark':
      return prune({ armor: base, deflection: r(base * 0.4), hazardShielding: hazard, power: slot === 'hands' ? 1 + r(level * 0.1) : 0 });
    case 'skirmisher':
      return prune({ deflection: Math.max(1, base), armor: r(base * 0.45), hazardShielding: hazard, accuracy: slot === 'hands' ? 1 + r(level * 0.12) : 0 });
    case 'warden':
      return prune({ cognitiveWard: Math.max(1, base), armor: r(base * 0.3), insight: slot === 'head' ? 1 + r(level / 10) : 0, focus: slot === 'hands' ? 1 + r(level * 0.12) : 0 });
  }
}

const ARMOUR_COUNTS: Readonly<Record<ArmourSlot, number>> = { head: 2, torso: 4, hands: 1, legs: 3, feet: 1, back: 2, shoulders: 2, eyes: 1, secondary: 2 };

function armourInputs(tier: Material, motif: GearMotif, slot: ArmourSlot): Readonly<Record<string, number>> {
  const count = ARMOUR_COUNTS[slot];
  if (motif === 'bulwark') return { [tier.plating]: count };
  if (motif === 'skirmisher') return count > 1 ? { [tier.fibre]: count, [tier.plating]: 1 } : { [tier.fibre]: 1 };
  return count > 1 ? { [tier.fibre]: count, [tier.trace]: 1 } : { [tier.fibre]: 1, [tier.trace]: 1 };
}

const requirement = (skill: SkillId, level: number): Readonly<Partial<Record<SkillId, number>>> => (level > 1 ? { [skill]: level } : {});

const recipe = (station: CraftingStation, skill: SkillId, output: string, level: number, inputs: Readonly<Record<string, number>>, experience: number, count = 1): RecipeDefinition => ({
  id: `${station}:${output}`,
  station,
  skill,
  level,
  inputs: Object.entries(inputs).map(([itemId, amount]) => ({ itemId, count: amount })),
  output: { itemId: output, count },
  experience: Math.min(roundExperience(experience), Math.floor((experienceForLevel(level + 1) - experienceForLevel(level)) / 2)),
  ticks: level < 10 ? 4 : 6,
});

const inputCount = (inputs: Readonly<Record<string, number>>): number => Object.values(inputs).reduce((sum, amount) => sum + amount, 0);

const lineNameOf = (tier: Material, motif: GearMotif): string => (motif === 'bulwark' ? tier.name : motif === 'skirmisher' ? tier.skirmisher : tier.warden);

const weaponIdOf = (tier: Material, weapon: WeaponShape): string => `${tier.key}-${slugOf(weapon.noun)}`;

const armourIdOf = (tier: Material, motif: GearMotif, slot: ArmourSlot): string => `${slugOf(lineNameOf(tier, motif))}-${slugOf(LINES[motif].shapes[slot].noun)}`;

const LANTERN_UNLOCKS_LATER = 6;

const lanternIdOf = (tier: Material): string => `${tier.key}-lantern`;

function ladderLantern(tier: Material): { readonly item: ItemDefinition; readonly recipe: RecipeDefinition } {
  const level = tier.level + LANTERN_UNLOCKS_LATER;
  const inputs = { [tier.plating]: 1, [tier.trace]: 1 };
  return {
    item: gear({
      id: lanternIdOf(tier),
      name: `${tier.name} Lantern`,
      examine: `A belt lantern lit by a pinch of trace. The light keeps bad air off you, and shows you what the dark was hiding. ${tier.origin}`,
      rarity: tier.rarity,
      icon: 'lantern',
      slot: 'utility',
      stats: { hazardShielding: 1 + r(level * 0.08), insight: 1 + r(level / 25) },
      requires: requirement('research', level),
      visual: { primary: tier.metal[0], secondary: tier.metal[1], emissive: tier.glow, form: tier.form },
      value: tier.value * 2,
    }),
    recipe: recipe('fabricator', 'engineering', lanternIdOf(tier), level, inputs, tier.experience * 2),
  };
}

function ladderGear(tier: Material): { readonly items: ItemDefinition[]; readonly recipes: RecipeDefinition[] } {
  const items: ItemDefinition[] = [];
  const recipes: RecipeDefinition[] = [];
  for (const weapon of WEAPONS) {
    const id = weaponIdOf(tier, weapon);
    const inputs = weapon.inputs(tier);
    const level = tier.level + (weapon.later ?? 0);
    items.push(
      gear({
        id,
        name: `${tier.name} ${weapon.noun}`,
        examine: `${weapon.examine} ${tier.origin}`,
        rarity: tier.rarity,
        icon: weapon.icon,
        slot: 'primary',
        stats: weapon.stats(level),
        requires: requirement(weapon.skill, level),
        visual: { primary: tier.metal[0], secondary: tier.metal[1], emissive: tier.glow, form: tier.form },
        value: tier.value * inputCount(inputs),
        weapon: { kind: weapon.kind, range: weapon.range, speedTicks: weapon.speedTicks },
      }),
    );
    recipes.push(recipe('fabricator', 'engineering', id, level, inputs, tier.experience * inputCount(inputs)));
  }
  for (const motif of ['bulwark', 'skirmisher', 'warden'] as const) {
    const line = LINES[motif];
    const palette = motif === 'bulwark' ? tier.metal : tier.cloth;
    for (const slot of ARMOUR_SLOTS) {
      const shape = line.shapes[slot];
      const id = armourIdOf(tier, motif, slot);
      const inputs = armourInputs(tier, motif, slot);
      const level = unlockAt(tier, slot);
      items.push(
        gear({
          id,
          name: `${lineNameOf(tier, motif)} ${shape.noun}`,
          examine: `${shape.description} ${motif === 'bulwark' ? tier.origin : tier.clothOrigin}`,
          rarity: tier.rarity,
          icon: shape.icon,
          slot,
          stats: armourStats(motif, slot, level),
          requires: requirement(line.skill, level),
          visual: motif === 'skirmisher' ? { primary: tier.cloth[0], secondary: tier.metal[1], emissive: tier.glow, motif, form: tier.form } : { primary: palette[0], secondary: palette[1], emissive: tier.glow, motif, form: tier.form },
          value: tier.value * inputCount(inputs),
        }),
      );
      recipes.push(recipe('fabricator', 'engineering', id, level, inputs, tier.experience * inputCount(inputs)));
    }
  }
  const lantern = ladderLantern(tier);
  return { items: [...items, lantern.item], recipes: [...recipes, lantern.recipe] };
}

export function ladderWeaponId(tier: Material, kind: WeaponKind): string {
  const weapon = WEAPONS.find((candidate) => candidate.kind === kind);
  if (!weapon) throw new Error(`The material ladder has no ${kind}.`);
  return weaponIdOf(tier, weapon);
}

export const ladderArmourId = (tier: Material, motif: GearMotif, slot: ArmourSlot): string => armourIdOf(tier, motif, slot);

const SITE_ISSUE: Readonly<Record<string, string>> = {
  'scrap-shock-baton': 'An MCorp stun rod, written off twice and rewound by hand. It still knows its job.',
  'scrap-coil-pistol': 'An MCorp sidearm rebuilt round a length of water pipe. Three induction rings do the rest.',
  'scrap-psi-focus': 'An MCorp neural loop with the housing missing. The fragment inside is held down with wire.',
  'scrap-carapace': 'MCorp trauma plate, decommissioned, cut up and bolted back together. The gauge on the ribs still finds a pulse if you hit it.',
  'scrap-gauntlets': 'MCorp gloves with new plates strapped over the old holes. The neural bus is disconnected, mostly.',
};

const SITE_COLORS: readonly [string, string] = ['#394764', '#131c30'];

function siteIssued(item: ItemDefinition): ItemDefinition {
  const examine = SITE_ISSUE[item.id];
  if (!examine || !item.equipment) return item;
  const [primary, secondary] = SITE_COLORS;
  return { ...item, examine, iconColors: SITE_COLORS, equipment: { ...item.equipment, visual: { ...item.equipment.visual, primary, secondary, emissive: '#46e7ff', siteIssue: true } } };
}

const LADDERS = MATERIAL_LADDER.map(ladderGear);

export const LADDER_GEAR: readonly ItemDefinition[] = LADDERS.flatMap((ladder) => ladder.items.map(siteIssued));

interface KitTier {
  readonly numeral: string;
  readonly level: number;
  readonly fittings: Readonly<Record<string, number>>;
  readonly overdrive: string;
  readonly optics: string;
  readonly tuning: string;
  readonly boost: number;
  readonly experience: number;
  readonly value: number;
  readonly note: string;
}

interface KitLine {
  readonly key: string;
  readonly name: string;
  readonly stat: StatId;
  readonly icon: ItemIconShape;
  readonly colors: readonly [string, string];
  readonly examine: string;
  readonly inputs: (tier: KitTier) => Readonly<Record<string, number>>;
}

export const KIT_TIERS: readonly KitTier[] = [
  { numeral: 'I', level: 8, fittings: { 'copper-wire': 1 }, overdrive: 'scrap-plating', optics: 'rag-bundle', tuning: 'trace-dust', boost: 2, experience: 1.2, value: 12, note: 'Held together with copper wire and optimism.' },
  { numeral: 'II', level: 20, fittings: { 'induction-coil': 1 }, overdrive: 'ferro-plating', optics: 'ballistic-cloth', tuning: 'culvert-trace', boost: 3, experience: 6, value: 30, note: 'Wound round an induction coil, with a ferro clamp that will outlive you.' },
  { numeral: 'III', level: 30, fittings: { servo: 1 }, overdrive: 'plasteel-plating', optics: 'synth-weave', tuning: 'amber-trace', boost: 4, experience: 10, value: 60, note: 'Driven by a rebuilt sluice-motor servo, still green at the edges. It holds true.' },
  { numeral: 'IV', level: 40, fittings: { 'gyro-stabiliser': 1 }, overdrive: 'duralloy-plating', optics: 'tide-polymer', tuning: 'hull-trace', boost: 5, experience: 14, value: 100, note: 'Seated on a gyro stabiliser ground from crusher steel. It never wobbles.' },
  { numeral: 'V', level: 45, fittings: { 'cell-mesh': 1, 'hull-rivets': 1 }, overdrive: 'sinter-plating', optics: 'red-mesh', tuning: 'red-trace', boost: 8, experience: 16, value: 150, note: 'Wrapped in cell mesh and pinned with hull rivets, each of which held back the sea once. Nobody signed it out.' },
];

const KIT_LINES: readonly KitLine[] = [
  { key: 'overdrive', name: 'Overdrive', stat: 'power', icon: 'tin', colors: ['#8a7a6a', '#c8743a'], examine: 'A servo patch, a tub of actuator grease and a bypassed limiter. Whatever you hit next, you hit harder.', inputs: (tier) => ({ [tier.overdrive]: 1 }) },
  { key: 'optics', name: 'Optics', stat: 'accuracy', icon: 'scanner', colors: ['#5f7f86', '#e8c070'], examine: 'A lens wipe, a boresight laser and a firmware patch for your sights. Everything lines up, for a while.', inputs: (tier) => ({ [tier.optics]: 1 }) },
  { key: 'tuning', name: 'Tuning', stat: 'focus', icon: 'vial', colors: ['#3fe0b0', '#5a3a6a'], examine: 'A neural damper and a pinch of trace in a sealed ampoule. It hums the note your head was missing.', inputs: (tier) => ({ [tier.tuning]: 2 }) },
];

const kitId = (line: KitLine, tierIndex: number): string => `${line.key}-kit-${tierIndex + 1}`;

export const FIELD_KITS: readonly ItemDefinition[] = KIT_LINES.flatMap((line) =>
  KIT_TIERS.map((tier, index) => kit(kitId(line, index), `${line.name} Kit ${tier.numeral}`, `${line.examine} ${tier.note} It does not stack with tinctures.`, line.icon, line.colors, tier.value, { [line.stat]: tier.boost })),
);

const KIT_RECIPES: readonly RecipeDefinition[] = KIT_LINES.flatMap((line) =>
  KIT_TIERS.map((tier, index) => recipe('refinery', 'refining', kitId(line, index), tier.level, { ...tier.fittings, ...line.inputs(tier) }, tier.experience)),
);

const RETIRED_TIER_NAMES: Readonly<Record<string, { readonly keys: readonly string[]; readonly skirmisher: string; readonly warden: string }>> = {
  scrap: { keys: ['scrap'], skirmisher: 'patchwork', warden: 'sackcloth' },
  ferro: { keys: ['iron'], skirmisher: 'oilskin', warden: 'felt' },
  plasteel: { keys: ['steel'], skirmisher: 'rigger', warden: 'vigil' },
  duralloy: { keys: ['alloy'], skirmisher: 'slipway', warden: 'tidewarden' },
  sinter: { keys: ['sinter', 'ceramite'], skirmisher: 'cordon', warden: 'redline' },
  'vault-glass': { keys: ['vault-glass'], skirmisher: 'gloam', warden: 'hollow' },
};

const RETIRED_PIECE_NAMES: Readonly<Record<GearMotif, Readonly<Record<LongServingSlot, string>>>> = {
  bulwark: { head: 'helm', torso: 'plate', hands: 'gauntlets', legs: 'greaves', feet: 'boots', back: 'pavise' },
  skirmisher: { head: 'hood', torso: 'jacket', hands: 'gloves', legs: 'trousers', feet: 'treads', back: 'pack' },
  warden: { head: 'cowl', torso: 'robe', hands: 'wraps', legs: 'breeches', feet: 'footwraps', back: 'mantle' },
};

const RETIRED_COMPONENTS: readonly (readonly [string, string])[] = [
  ['scrap-bar', 'scrap-plating'],
  ['iron-bar', 'ferro-plating'],
  ['steel-bar', 'plasteel-plating'],
  ['alloy-bar', 'duralloy-plating'],
  ['sinter-ingot', 'sinter-plating'],
  ['ceramite-ingot', 'sinter-plating'],
  ['vault-glass', 'vault-glass-plating'],
  ['waxed-canvas', 'ballistic-cloth'],
  ['tarred-canvas', 'tide-polymer'],
  ['copper-coil', 'induction-coil'],
  ['brass-strip', 'servo'],
  ['bearing-ring', 'gyro-stabiliser'],
  ...KIT_TIERS.flatMap((_tier, index): [string, string][] => [[`edge-kit-${index + 1}`, `overdrive-kit-${index + 1}`], [`sight-kit-${index + 1}`, `optics-kit-${index + 1}`]]),
];

function retiredLadderIds(tier: Material): [string, string][] {
  const retired = RETIRED_TIER_NAMES[tier.key];
  if (!retired) return [];
  const prefixesOf = (motif: GearMotif): readonly string[] => (motif === 'bulwark' ? retired.keys : [retired[motif]]);
  const weapons = WEAPONS.filter(({ later }) => later === undefined).flatMap((weapon) => retired.keys.map((key): [string, string] => [`${key}-${weapon.kind}`, weaponIdOf(tier, weapon)]));
  const armour = (['bulwark', 'skirmisher', 'warden'] as const).flatMap((motif) =>
    LONG_SERVING_SLOTS.flatMap((slot) => prefixesOf(motif).map((prefix): [string, string] => [`${prefix}-${RETIRED_PIECE_NAMES[motif][slot]}`, armourIdOf(tier, motif, slot)])),
  );
  return [...weapons, ...armour];
}

export const RENAMED_ITEMS: ReadonlyMap<string, string> = new Map([...RETIRED_COMPONENTS, ...MATERIAL_LADDER.flatMap(retiredLadderIds)].filter(([from, to]) => from !== to));

export const WORKSHOP_RECIPES: readonly RecipeDefinition[] = [
  recipe('refinery', 'refining', 'scrap-plating', 1, { 'scrap-metal': 2 }, 0.9),
  recipe('refinery', 'refining', 'ferro-plating', 10, { 'silt-iron': 2 }, 1.4),
  recipe('refinery', 'refining', 'ballistic-cloth', 10, { 'reed-bundle': 2 }, 1.4),
  recipe('cooker', 'biochemistry', 'smoked-eel', 1, { 'basin-eel': 1 }, 0.9),
  recipe('synthesiser', 'biochemistry', 'greens-poultice', 1, { 'allotment-greens': 2, 'trace-dust': 1 }, 0.9),
  recipe('cooker', 'biochemistry', 'noodle-bowl', 5, { 'basin-eel': 1, 'allotment-greens': 1, 'day-old-loaf': 1 }, 1.1),
  recipe('synthesiser', 'biochemistry', 'grip-tincture', 8, { 'hand-leaf-cutting': 1, 'trace-dust': 1 }, 1.3),
  recipe('synthesiser', 'biochemistry', 'reed-tonic', 12, { 'reed-bundle': 2, 'culvert-trace': 1 }, 2.3),
  recipe('cooker', 'biochemistry', 'eel-pie', 14, { 'basin-eel': 2, 'day-old-loaf': 1 }, 2),
  recipe('synthesiser', 'biochemistry', 'amber-tincture', 20, { 'lab-culture': 2, 'amber-trace': 1 }, 4.5),
  recipe('refinery', 'refining', 'induction-coil', 15, { 'copper-wire': 3 }, 2.8),
  recipe('refinery', 'refining', 'plasteel-plating', 20, { 'ferro-plating': 1, 'heavy-scrap': 2 }, 6.2),
  recipe('refinery', 'refining', 'synth-weave', 20, { 'lab-culture': 2 }, 3.2),
  recipe('synthesiser', 'biochemistry', 'culture-salve', 22, { 'lab-culture': 2, 'amber-trace': 1 }, 4.9),
  recipe('cooker', 'biochemistry', 'culture-cutlet', 24, { 'lab-culture': 2, 'day-old-loaf': 1 }, 4),
  recipe('refinery', 'refining', 'servo', 25, { 'brass-fittings': 2 }, 3.6),
  recipe('refinery', 'refining', 'duralloy-plating', 30, { 'hull-plate': 2 }, 5.2),
  recipe('refinery', 'refining', 'tide-polymer', 30, { 'tide-weed': 2 }, 5.2),
  recipe('cooker', 'biochemistry', 'tide-broth', 32, { 'tide-weed': 2, 'basin-eel': 1 }, 6.9),
  recipe('refinery', 'refining', 'gyro-stabiliser', 35, { 'bearing-steel': 2 }, 5.8),
  recipe('refinery', 'refining', 'sinter-plating', 40, { 'directorate-salvage': 2 }, 7.3),
  recipe('refinery', 'refining', 'red-mesh', 40, { 'red-moss': 2 }, 7.3),
  recipe('synthesiser', 'biochemistry', 'tide-tincture', 32, { 'tide-weed': 2, 'hull-trace': 1 }, 7.8),
  recipe('cooker', 'biochemistry', 'moss-pasty', 44, { 'red-moss': 2, 'day-old-loaf': 1 }, 8.2),
  recipe('synthesiser', 'biochemistry', 'red-salve', 42, { 'red-moss': 2, 'red-trace': 1 }, 11),
  recipe('refinery', 'refining', 'vault-glass-plating', 50, { 'vault-residue': 2 }, 9.7),
  recipe('refinery', 'refining', 'bloom-silk', 50, { 'vault-bloom': 2 }, 9.7),
  recipe('cooker', 'biochemistry', 'bloom-chowder', 54, { 'vault-bloom': 2, 'basin-eel': 1 }, 12.9),
  recipe('synthesiser', 'biochemistry', 'bloom-elixir', 52, { 'vault-bloom': 2, 'vault-trace': 1 }, 14.6),
  ...KIT_RECIPES,
  ...LADDERS.flatMap((ladder) => ladder.recipes),
];
