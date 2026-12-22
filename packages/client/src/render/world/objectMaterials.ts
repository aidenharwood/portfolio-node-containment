import { buildTextureLibrary, createLowpolyMaterials } from '../../lowpoly/materials.ts';
import { SURFACES } from '../../lowpoly/surfaces.ts';
import { VOXEL_MATERIALS } from '../voxel/voxelMaterials.ts';

const { solid, glass } = createLowpolyMaterials(buildTextureLibrary(SURFACES));

export const OBJECT_MATERIALS = { solid, glass, emissive: VOXEL_MATERIALS.emissive } as const;
