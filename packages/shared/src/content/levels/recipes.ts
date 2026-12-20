import { MERIDIAN_LEVELS } from '../span/meridian.ts';
import type { LevelId } from '../../ids.ts';
import type { LevelRecipe } from '../../world/level.ts';
import { BELOW_LEVEL_RECIPES } from './below.ts';
import { OVERWORLD_RECIPE } from './overworld.ts';
import { SHIPPED_CONTEXT } from './shippedContext.ts';

const RECIPES: readonly LevelRecipe[] = [OVERWORLD_RECIPE, ...BELOW_LEVEL_RECIPES, ...MERIDIAN_LEVELS];

export const LEVEL_RECIPES: ReadonlyMap<LevelId, LevelRecipe> = new Map(RECIPES.map((recipe) => [recipe(SHIPPED_CONTEXT).id, recipe]));
