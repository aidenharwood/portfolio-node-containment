import { buildTextureLibrary, createLowpolyMaterials } from '../../lowpoly/materials.ts';
import { SURFACES } from '../../lowpoly/surfaces.ts';
import { VOXEL_MATERIALS } from '../voxel/voxelMaterials.ts';
import { GROUND_LAYERS } from './groundLooks.ts';

const { solid, glass, terrain } = createLowpolyMaterials(buildTextureLibrary(SURFACES));

export const OBJECT_MATERIALS = { solid, glass, emissive: VOXEL_MATERIALS.emissive } as const;
export const GROUND_MATERIALS = { solid: terrain(GROUND_LAYERS), glass, emissive: VOXEL_MATERIALS.emissive } as const;
