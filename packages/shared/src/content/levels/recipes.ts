import { CITY_LEVEL, CITY_BASEMENTS } from '../span/calder.ts';
import type { LevelId } from '../../ids.ts';
import type { LevelRecipe } from '../../world/level.ts';
import { BELOW_LEVEL_RECIPES, SITE_09_RECIPE } from './below.ts';
import { OVERWORLD_RECIPE } from './overworld.ts';
import { SHIPPED_CONTEXT } from './shippedContext.ts';

const RECIPES: readonly LevelRecipe[] = [OVERWORLD_RECIPE, ...BELOW_LEVEL_RECIPES, SITE_09_RECIPE, CITY_LEVEL, ...CITY_BASEMENTS];

export const LEVEL_RECIPES: ReadonlyMap<LevelId, LevelRecipe> = new Map(RECIPES.map((recipe) => [recipe(SHIPPED_CONTEXT).id, recipe]));
