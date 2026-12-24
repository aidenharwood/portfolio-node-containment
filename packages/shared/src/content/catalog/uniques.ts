import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import { gear } from '../gearItem.ts';

export const CREATURE_UNIQUES: readonly ItemDefinition[] = [
  gear({ id: 'ratcatchers-gloves', name: "Wirecatcher's Gloves", examine: 'Thick old gloves with a lot of tooth marks. A wire crawler was wearing them.', rarity: 'restricted', icon: 'gloves', slot: 'hands', stats: { armor: 2, accuracy: 1 }, requires: {}, visual: { primary: '#5a4a3a', secondary: '#2a2018' }, value: 40, unique: true }),
  gear({ id: 'feather-cap', name: 'Feather Cap', examine: 'A cap a patch jay somehow built a nest in. It suits you.', rarity: 'restricted', icon: 'hood', slot: 'head', stats: { deflection: 2 }, requires: {}, visual: { primary: '#7a7f8a', secondary: '#4a8a6a', motif: 'skirmisher' }, value: 40, unique: true }),
  gear({ id: 'strays-collar', name: "Sleeper's Collar", examine: 'A red clinic collar with a brass tag that just says GOOD. Night orderlies hand them out for lying still.', rarity: 'restricted', icon: 'collar', slot: 'utility', stats: { cognitiveWard: 2, armor: 1 }, requires: {}, visual: { primary: '#c84a4a', secondary: '#d8a03a' }, value: 60, unique: true }),
  gear({ id: 'linemans-treads', name: 'Lineman’s Treads', examine: 'Rubber soles, copper laces. They stick to anything that carries a current, and you are always a little warm.', rarity: 'issued', icon: 'boots', slot: 'feet', stats: { deflection: 5, armor: 3 }, requires: { marksmanship: 10 }, visual: { primary: '#d4581f', secondary: '#1f232b', emissive: '#58c8ff', motif: 'skirmisher' }, value: 160, unique: true }),
  gear({ id: 'moth-wing-cloak', name: 'Moth-Wing Cloak', examine: 'Two wings from a lamp moth, sewn at the spine. The neon still flutters when you stand under a sign.', rarity: 'restricted', icon: 'cape', slot: 'back', stats: { cognitiveWard: 7, armor: 2 }, requires: { psionics: 15 }, visual: { primary: '#7b3fd0', secondary: '#261d38', emissive: '#ff5fd2', motif: 'warden' }, value: 320, unique: true }),
  gear({ id: 'knockers-gauntlets', name: 'Knocker’s Gauntlets', examine: 'Hazard-yellow grips off the old Block 12 lift. When you clench them, a floor bell rings.', rarity: 'restricted', icon: 'gloves', slot: 'hands', stats: { armor: 6, deflection: 3, power: 4 }, requires: { closeQuarters: 18 }, visual: { primary: '#e0a11f', secondary: '#23282f', emissive: '#ff4a4a', motif: 'bulwark' }, value: 420, unique: true }),
  gear({ id: 'wraith-shroud', name: 'Wraith Shroud', examine: 'Condensation with a hem. It never dries, and it never burns.', rarity: 'restricted', icon: 'cape', slot: 'back', stats: { cognitiveWard: 9, armor: 3, hazardShielding: 1 }, requires: { psionics: 25 }, visual: { primary: '#7fb4c9', secondary: '#33505c', emissive: '#ff8a3a', motif: 'warden' }, value: 640, unique: true }),
  gear({ id: 'tenants-coat', name: 'Tenant’s Coat', examine: 'Thirteen on the badge. There is a key in every pocket, and every one of them fits your door.', rarity: 'classified', icon: 'coat', slot: 'torso', stats: { cognitiveWard: 33, armor: 11 }, requires: { psionics: 32 }, visual: { primary: '#2c4a52', secondary: '#16272d', emissive: '#ff4f7a', motif: 'warden' }, value: 1500, unique: true }),
  gear({ id: 'bailiffs-stamp', name: 'Bailiff’s Stamp', examine: 'It leaves the word SETTLED on whatever it hits.', rarity: 'classified', icon: 'maul', slot: 'primary', stats: { power: 57 }, requires: { closeQuarters: 35 }, visual: { primary: '#7c868f', secondary: '#20252e', emissive: '#ff2f45' }, value: 1200, weapon: { kind: 'maul', range: 1, speedTicks: 5 }, unique: true }),
  gear({ id: 'master-key', name: 'The Master Key', examine: 'It opens every door in New Meridian. The one it was cut for has not been built yet.', rarity: 'anomalous', icon: 'key', slot: 'utility', stats: { armor: 5, cognitiveWard: 5, deflection: 5 }, requires: {}, visual: { primary: '#c79a45', secondary: '#4d3a63', emissive: '#ff2f6d' }, value: 4000, unique: true }),
];

export const FIELD_GEAR: readonly ItemDefinition[] = [
  gear({ id: 'survey-loupe', name: 'Survey Loupe', examine: 'An MCorp field loupe with a drain-trace lens. Things you look at through it hold still a moment longer.', rarity: 'standard', icon: 'visor', slot: 'eyes', stats: { accuracy: 2 }, requires: { marksmanship: 12 }, visual: { primary: '#8a9098', secondary: '#2a3038', emissive: '#4fe3ff' }, value: 400 }),
];

export const FIELD_GEAR_RECIPES: readonly RecipeDefinition[] = [
  { id: 'fabricator:survey-loupe', station: 'fabricator', skill: 'engineering', level: 12, inputs: [{ itemId: 'silt-iron', count: 2 }, { itemId: 'culvert-trace', count: 3 }], output: { itemId: 'survey-loupe', count: 1 }, experience: 3.6, ticks: 6 },
];
