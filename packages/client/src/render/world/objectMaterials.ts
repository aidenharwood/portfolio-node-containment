import { library } from '../../cache/library.ts';
import { buildTextureLibrary, createLowpolyMaterials } from '../../lowpoly/materials.ts';
import { SURFACE_MATERIALS } from '../surface/materials.ts';
import { GROUND_LAYERS } from './groundLooks.ts';

function made() {
  const { solid, glass, fadedSolid, fadedGlass, terrain } = createLowpolyMaterials(buildTextureLibrary(library().textures));
  const objects = { solid, glass, emissive: SURFACE_MATERIALS.emissive } as const;
  return {
    objects,
    walls: { materials: objects, faded: { solid: fadedSolid, glass: fadedGlass, emissive: SURFACE_MATERIALS.fadedEmissive } },
    ground: { solid: terrain(GROUND_LAYERS), glass, emissive: SURFACE_MATERIALS.emissive },
  } as const;
}

let materials: ReturnType<typeof made> | null = null;

export const worldMaterials = (): ReturnType<typeof made> => (materials ??= made());
