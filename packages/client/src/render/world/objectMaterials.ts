import { buildTextureLibrary, createLowpolyMaterials } from '../../lowpoly/materials.ts';
import { SURFACES } from '../../lowpoly/surfaces.ts';
import { VOXEL_MATERIALS } from '../voxel/voxelMaterials.ts';
import { GROUND_LAYERS } from './groundLooks.ts';

const { solid, glass, fadedSolid, fadedGlass, terrain } = createLowpolyMaterials(buildTextureLibrary(SURFACES));

export const OBJECT_MATERIALS = { solid, glass, emissive: VOXEL_MATERIALS.emissive } as const;
export const WALL_BATCH = {
  materials: OBJECT_MATERIALS,
  faded: { solid: fadedSolid, glass: fadedGlass, emissive: VOXEL_MATERIALS.fadedEmissive },
} as const;
export const GROUND_MATERIALS = { solid: terrain(GROUND_LAYERS), glass, emissive: VOXEL_MATERIALS.emissive } as const;
