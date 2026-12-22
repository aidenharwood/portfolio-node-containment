import { MeshLambertMaterial, type Material } from 'three';
import { ACTOR_GLOW, dimmedGlow } from '../../lowpoly/materials.ts';
import type { MeshLayer } from '../../lowpoly/meshing.ts';
import { receiveFieldLights } from '../surface/fieldLights.ts';
import { ACTOR_FILL, SURFACE_MATERIALS } from '../surface/materials.ts';

const glass = (extra: { readonly emissive?: number; readonly emissiveIntensity?: number } = {}): MeshLambertMaterial => receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, ...extra }), ACTOR_FILL);

const glow = dimmedGlow(SURFACE_MATERIALS.emissive, ACTOR_GLOW);

export const ACTOR_MATERIALS: Readonly<Record<MeshLayer, Material>> = { solid: SURFACE_MATERIALS.actor, glow, glass: glass() };

export const FLASH_MATERIALS: Readonly<Record<MeshLayer, Material>> = { solid: SURFACE_MATERIALS.actorFlash, glow, glass: glass({ emissive: 0xffffff, emissiveIntensity: 0.5 }) };
