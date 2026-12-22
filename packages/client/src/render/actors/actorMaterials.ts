import { MeshLambertMaterial, type Material } from 'three';
import { ACTOR_GLOW, dimmedGlow } from '../../lowpoly/materials.ts';
import type { MeshLayer } from '../../lowpoly/meshing.ts';
import { receiveFieldLights } from '../voxel/fieldLights.ts';
import { ACTOR_FILL, VOXEL_MATERIALS } from '../voxel/voxelMaterials.ts';

const glass = (extra: { readonly emissive?: number; readonly emissiveIntensity?: number } = {}): MeshLambertMaterial => receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, ...extra }), ACTOR_FILL);

const glow = dimmedGlow(VOXEL_MATERIALS.emissive, ACTOR_GLOW);

export const ACTOR_MATERIALS: Readonly<Record<MeshLayer, Material>> = { solid: VOXEL_MATERIALS.actor, glow, glass: glass() };

export const FLASH_MATERIALS: Readonly<Record<MeshLayer, Material>> = { solid: VOXEL_MATERIALS.actorFlash, glow, glass: glass({ emissive: 0xffffff, emissiveIntensity: 0.5 }) };
