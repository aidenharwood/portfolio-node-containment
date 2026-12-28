import type { RecipeDefinition } from '../../crafting/recipes.ts';
import { gear } from '../gearItem.ts';

export const SECOND_COAT = gear({
  id: 'second-coat', name: 'Second Coat', slot: 'torso', icon: 'coat', rarity: 'standard',
  examine: 'Perl always cuts one more than anybody ordered. The name tag in the collar is blank, so it could be yours.',
  visual: { primary: '#3f5d63', secondary: '#1b2a30', emissive: '#ff4f7a', motif: 'warden' },
  stats: { armor: 4, deflection: 4, cognitiveWard: 4 }, requires: {}, value: 40,
});

export const SECOND_COAT_RECIPE: RecipeDefinition = {
  id: `fabricator:${SECOND_COAT.id}`, station: 'fabricator', skill: 'engineering', level: 8,
  inputs: [{ itemId: 'rag-bundle', count: 6 }, { itemId: 'scrap-plating', count: 2 }, { itemId: 'trace-dust', count: 2 }],
  output: { itemId: SECOND_COAT.id, count: 1 }, ticks: 6, experience: 70,
};
