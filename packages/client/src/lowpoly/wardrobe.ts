import { GAME_CONTENT, wornVisualOf, type CharacterAppearance, type EquipmentSlot, type GearVisual, type HairStyle, type ItemId, type Physique, type Uniform, type WeaponKind } from '@containment/shared';
import { library } from '../cache/library.ts';
import type { Wearable } from '../cache/records.ts';
import { colourOf, hueOf, lightnessOf, packColour, saturationOf, shade } from './colour.ts';
import { mergeModels } from './compose.ts';
import { formSwaps, GEAR_COLOUR, mainSwaps, SLOT, type ColourSwaps } from './gearColours.ts';
import { recolour, type ModelData } from './model.ts';
import { BARE_PARTS } from './wearing.ts';

export interface Palette {
  readonly skin: string;
  readonly hair: string;
  readonly eye: string;
  readonly top?: string;
  readonly under?: string;
  readonly legs?: string;
  readonly shoes?: string;
}

export function topSwaps(hex: string): ColourSwaps {
  const top = colourOf(hex);
  return [
    [SLOT.top, top],
    [SLOT.topLight, shade(top, 0.07)],
    [SLOT.topDeep, shade(top, -0.07)],
    [SLOT.topTrim, shade(top, -0.13)],
  ];
}

export function swapsFor(palette: Palette): ColourSwaps {
  const tone = colourOf(palette.skin);
  const skin = packColour(hueOf(tone), saturationOf(tone) * 0.82, lightnessOf(tone) * 0.92);
  const hair = colourOf(palette.hair);
  const legs = colourOf(palette.legs ?? '#343a46');
  const shoes = colourOf(palette.shoes ?? '#3c2c20');
  return [
    [SLOT.skin, skin],
    [SLOT.skinDeep, shade(skin, -0.07)],
    [SLOT.lips, shade(skin, -0.13)],
    [SLOT.eye, shade(colourOf(palette.eye), -0.12)],
    [SLOT.hair, hair],
    [SLOT.hairLight, shade(hair, 0.07)],
    [SLOT.hairDeep, shade(hair, -0.06)],
    ...topSwaps(palette.top ?? '#40586a'),
    [SLOT.under, colourOf(palette.under ?? '#8a8478')],
    [SLOT.legs, legs],
    [SLOT.legsLight, shade(legs, 0.07)],
    [SLOT.legsDeep, shade(legs, -0.06)],
    [SLOT.shoes, shoes],
    [SLOT.shoesLight, shade(shoes, 0.09)],
    [SLOT.shoesDeep, shade(shoes, -0.06)],
  ];
}

interface Issue {
  readonly cloth: string;
  readonly panel: string;
  readonly light: string;
  readonly legs: string;
  readonly torso: string;
  readonly head?: string;
  readonly hands?: string;
  readonly back?: string;
}

const CYAN = '#09cbe1';
const MAGENTA = '#f72386';
const AMBER = '#ff981b';
const ENAMEL = '#d9d9cf';
const GRAPHITE = '#232c3c';
const SLATE = '#2c3444';
const NAVY = '#1c2738';

export const UNIFORM_ISSUE: Readonly<Record<Uniform, Issue>> = {
  siteLead: { cloth: '#d4d9e4', panel: '#1e2940', light: CYAN, legs: NAVY, torso: 'serviceCoat', head: 'headset' },
  siteEngineer: { cloth: '#28314a', panel: '#d9581f', light: AMBER, legs: GRAPHITE, torso: 'guardVest', head: 'helmet' },
  siteSupply: { cloth: '#2b2740', panel: '#ad2556', light: MAGENTA, legs: '#1e1b2c', torso: 'workJacket', head: 'headset' },
  siteTactical: { cloth: '#1a2030', panel: '#475578', light: '#fe2454', legs: '#161b28', torso: 'guardVest', head: 'breacherHelmet' },
  recruit: { cloth: '#354866', panel: ENAMEL, light: CYAN, legs: GRAPHITE, torso: 'workJacket' },
  command: { cloth: '#293449', panel: ENAMEL, light: AMBER, legs: NAVY, torso: 'guardVest', head: 'cap' },
  security: { cloth: '#134960', panel: '#799aa8', light: CYAN, legs: NAVY, torso: 'guardVest', head: 'headset' },
  records: { cloth: '#253657', panel: ENAMEL, light: CYAN, legs: GRAPHITE, torso: 'serviceCoat' },
  clinic: { cloth: ENAMEL, panel: '#008e93', light: '#24e7ac', legs: '#1f4650', torso: 'medicCoat' },
  workshop: { cloth: '#5a4a3c', panel: '#e8891a', light: CYAN, legs: SLATE, torso: 'apron', head: 'goggles' },
  market: { cloth: '#8c3a28', panel: '#d9bb8a', light: AMBER, legs: '#3a2f33', torso: 'apron' },
  field: { cloth: '#47705b', panel: '#d1a95f', light: '#adf143', legs: '#39423a', torso: 'workJacket', back: 'slingBag' },
  street: { cloth: '#512e88', panel: '#f73c9e', light: CYAN, legs: '#231f38', torso: 'cutJacket', head: 'visor', hands: 'chromeArm' },
  arcade: { cloth: '#224568', panel: '#a5d532', light: MAGENTA, legs: '#262b3a', torso: 'workJacket', head: 'visor' },
  courier: { cloth: '#076f85', panel: '#1fdadd', light: MAGENTA, legs: GRAPHITE, torso: 'shell', head: 'visor', back: 'slingBag' },
  choir: { cloth: '#7460ac', panel: '#f0c274', light: '#c579ff', legs: '#352d50', torso: 'serviceCoat' },
  salvage: { cloth: '#87352c', panel: '#f0931d', light: '#fbb522', legs: '#33302f', torso: 'cutJacket', head: 'goggles', hands: 'chromeArm', back: 'slingBag' },
  civic: { cloth: '#346480', panel: '#d5c2ae', light: AMBER, legs: '#2c3742', torso: 'serviceCoat' },
};

const TALL_HAIR: ReadonlySet<HairStyle> = new Set(['mohawk', 'undercut', 'swept']);

const AUGMENT_LIGHT = '#46e7ff';

const ONE_OFFS: Readonly<Record<string, string>> = {
  'biochemistry-mastery-mantle': 'mantleTrefoil',
  'close-quarters-mastery-mantle': 'mantleWedges',
  'containment-mastery-mantle': 'mantleRing',
  'engineering-mastery-mantle': 'mantleBolt',
  'fortitude-mastery-mantle': 'mantleHeart',
  'marksmanship-mastery-mantle': 'mantleEye',
  'psionics-mastery-mantle': 'mantleEye',
  'refining-mastery-mantle': 'mantleBolt',
  'research-mastery-mantle': 'mantleStar',
  'salvage-mastery-mantle': 'mantleWedges',
  'cohort-colours': 'standard',
  'moth-wing-cloak': 'mothCloak',
  'thornhide-mantle': 'hideMantle',
  'wraith-shroud': 'shroud',
  'brightly-grin': 'grinMask',
  'twin-mask': 'twinMask',
  'prism-lens': 'visor',
  'feather-cap': 'cap',
  'drill-masters-cap': 'cap',
  'ratcatchers-gloves': 'skirmisher gloves',
  'thornback-hide': 'skirmisher fatigues',
};

const SHAPES: Readonly<Record<string, string>> = { cape: 'shroud', visor: 'loupe', datapad: 'wristPad', lantern: 'lantern', collar: 'collar', key: 'keyring', badge: 'badge' };

const PLAIN_MOTIF = 'skirmisher';

const pieceFor = (slot: EquipmentSlot, visual: GearVisual): Wearable | undefined =>
  library().wearables.find((piece) => piece.motif === (visual.motif ?? PLAIN_MOTIF) && piece.slot === slot);

export interface WornItem {
  readonly slot: EquipmentSlot;
  readonly id: ItemId;
  readonly visual: GearVisual;
  readonly weapon: WeaponKind | null;
  readonly part: Wearable;
  readonly trim?: string;
}

const TRIMS: Readonly<Record<ItemId, string>> = { 'feather-cap': 'feather' };

function wornItem(id: ItemId): WornItem | null {
  const item = GAME_CONTENT.items.get(id);
  const worn = item ? wornVisualOf(item) : null;
  if (!item || !worn) return null;
  const { slot, visual } = worn;
  const weapon = item.equipment?.weapon?.kind ?? null;
  if (slot === 'implant') return { slot, id, visual, weapon, part: library().wearable('neuralPort') };
  const named = ONE_OFFS[id] ?? (visual.form ? undefined : SHAPES[item.icon]);
  const part = weapon && slot === 'primary' ? library().wearables.find((piece) => piece.weapon === weapon) : named ? library().wearable(named) : pieceFor(slot, visual);
  const trim = TRIMS[id];
  return part ? { slot, id, visual, weapon, part, ...(trim ? { trim } : {}) } : null;
}

const modelOf = ({ models }: Wearable, physique: Physique): ModelData => library().model(models[physique]);

const lookSwaps = ({ primary, secondary, emissive }: GearVisual): ColourSwaps => [...formSwaps({ primary, secondary, glow: emissive ?? primary }), ...topSwaps(primary)];

export interface Attire {
  readonly body: ModelData;
  readonly weapon: ModelData | null;
  readonly weaponKind: WeaponKind | null;
}

export function attireFor(appearance: CharacterAppearance, gear: readonly ItemId[]): Attire {
  const { physique, hairStyle } = appearance;
  const issue = UNIFORM_ISSUE[appearance.uniform ?? 'recruit'];
  const worn = new Map<EquipmentSlot, WornItem>();
  for (const id of gear) {
    const item = wornItem(id);
    if (item) worn.set(item.slot, item);
  }
  const palette = new Map(swapsFor({ skin: appearance.skinTone, hair: appearance.hairColor, eye: appearance.eyeColor, top: issue.cloth, legs: issue.legs, shoes: '#3a414c' }));
  const issued: ColourSwaps = [...mainSwaps(issue.panel), [GEAR_COLOUR.glow, colourOf(issue.light)]];
  const uniform = ([['torso', issue.torso], ['head', issue.head], ['hands', issue.hands], ['back', issue.back], ['feet', 'runners']] as const).filter(([slot, name]) => name !== undefined && !worn.has(slot)).map(([, name]) => library().wearable(name!));
  const pieces = [...worn.values()].filter((item) => item.slot !== 'primary');
  const hidden = new Set([...uniform, ...pieces.map((item) => item.part)].flatMap((part) => part.hides));
  if (pieces.some((item) => item.slot === 'legs')) hidden.add('legs');

  const parts: ModelData[] = [];
  const wear = (model: ModelData, swaps: ColourSwaps = []): void => {
    parts.push(recolour(model, new Map([...palette, ...swaps])));
  };
  const put = (key: string, swaps?: ColourSwaps): void => wear(modelOf(library().wearable(key), physique), swaps);
  for (const part of BARE_PARTS) if (!hidden.has(part)) put(`bare ${part}`);
  const capped = worn.has('head') || issue.head === 'cap' || issue.head === 'goggles';
  if (hairStyle !== 'shaved' && !hidden.has('hair')) put(`hair ${capped && TALL_HAIR.has(hairStyle) ? 'buzz' : hairStyle}`);
  if (!hidden.has('head')) {
    const { faceMark, augment } = appearance;
    if (faceMark !== 'none') put(faceMark);
    if (augment !== 'none' && !(augment === 'respirator' && hidden.has('jaw'))) put(augment, [[GEAR_COLOUR.glow, colourOf(AUGMENT_LIGHT)]]);
  }
  for (const part of uniform) wear(modelOf(part, physique), issued);
  for (const { part, visual, trim } of pieces) {
    wear(modelOf(part, physique), lookSwaps(visual));
    if (trim) put(trim, lookSwaps(visual));
  }
  const held = worn.get('primary');
  return {
    body: mergeModels(parts),
    weapon: held ? recolour(modelOf(held.part, physique), new Map(lookSwaps(held.visual))) : null,
    weaponKind: held?.weapon ?? null,
  };
}

export function wornModelOf(id: ItemId, physique: Physique = 'male'): { readonly slot: EquipmentSlot; readonly model: ModelData } | null {
  const item = wornItem(id);
  if (!item) return null;
  const shape = modelOf(item.part, physique);
  const whole = item.trim ? mergeModels([shape, modelOf(library().wearable(item.trim), physique)]) : shape;
  return { slot: item.slot, model: recolour(whole, new Map(lookSwaps(item.visual))) };
}

export const serviceToolModel = (physique: Physique): ModelData => recolour(modelOf(library().wearable('service tool'), physique), new Map([[GEAR_COLOUR.glow, colourOf(AUGMENT_LIGHT)]]));
