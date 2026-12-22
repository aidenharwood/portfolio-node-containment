import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import { gear } from '../gearItem.ts';

export const CREATURE_UNIQUES: readonly ItemDefinition[] = [
  gear({ id: 'ratcatchers-gloves', name: "Wirecatcher's Gloves", examine: 'Thick old gloves with a lot of tooth marks. A wire crawler was wearing them.', rarity: 'restricted', icon: 'gloves', slot: 'hands', stats: { armor: 2, accuracy: 1 }, requires: {}, visual: { primary: '#5a4a3a', secondary: '#2a2018' }, value: 40, unique: true }),
  gear({ id: 'feather-cap', name: 'Feather Cap', examine: 'A cap a patch jay somehow built a nest in. It suits you.', rarity: 'restricted', icon: 'hood', slot: 'head', stats: { deflection: 2 }, requires: {}, visual: { primary: '#7a7f8a', secondary: '#4a8a6a', motif: 'skirmisher' }, value: 40, unique: true }),
  gear({ id: 'strays-collar', name: "Sleeper's Collar", examine: 'A red clinic collar with a brass tag that just says GOOD. Night orderlies hand them out for lying still.', rarity: 'restricted', icon: 'collar', slot: 'utility', stats: { cognitiveWard: 2, armor: 1 }, requires: {}, visual: { primary: '#c84a4a', secondary: '#d8a03a' }, value: 60, unique: true }),
];

export const FIELD_GEAR: readonly ItemDefinition[] = [
  gear({ id: 'survey-loupe', name: 'Survey Loupe', examine: 'An MCorp field loupe with a drain-trace lens. Things you look at through it hold still a moment longer.', rarity: 'standard', icon: 'visor', slot: 'eyes', stats: { insight: 4 }, requires: { research: 12 }, visual: { primary: '#8a9098', secondary: '#2a3038', emissive: '#4fe3ff' }, value: 400 }),
];

export const FIELD_GEAR_RECIPES: readonly RecipeDefinition[] = [
  { id: 'fabricator:survey-loupe', station: 'fabricator', skill: 'engineering', level: 12, inputs: [{ itemId: 'silt-iron', count: 2 }, { itemId: 'culvert-trace', count: 3 }], output: { itemId: 'survey-loupe', count: 1 }, experience: 3.6, ticks: 6 },
];
