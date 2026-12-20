import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { ItemDefinition } from '../../gear/items.ts';

const special = 'bent-eel-hotpot';

export const HOTPOT: ItemDefinition = {
  id: special, name: 'Glowpot', icon: 'bowl', iconColors: ['#ff598d', '#98ffe2'],
  examine: 'Uma’s smoked eel and greens. The broth casts a little circle of light on the roof of your mouth.',
  category: 'consumable', rarity: 'standard', maxStack: 1, value: 10,
  consumable: { kind: 'food', verb: 'Eat', heal: 12 },
};

export const HOTPOT_RECIPE: RecipeDefinition = {
  id: 'cooker:' + special, station: 'cooker', skill: 'biochemistry', level: 9,
  inputs: [{ itemId: 'smoked-eel', count: 1 }, { itemId: 'allotment-greens', count: 1 }],
  output: { itemId: special, count: 1 }, experience: 1.3, ticks: 4,
};
