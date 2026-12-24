import { Color, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Material } from 'three';
import { describe } from '../gpu/materialSpecs.ts';
import { receiveGlowAir } from '../sky/air.ts';
import { receiveFieldLights } from './fieldLights.ts';
import { receiveNeon } from './neon.ts';
import type { MeshLayers } from './meshLayers.ts';

const EMISSIVE_GAIN = 1.15;
const EMISSIVE_CHROMA_GAIN = 1.5;
export const ACTOR_FILL = 0.22;

const CHROMA_GAIN_FRAGMENT = `#include <color_fragment>
float emissivePeak = max( max( diffuseColor.r, diffuseColor.g ), diffuseColor.b );
float emissiveChroma = emissivePeak > 0.0 ? 1.0 - min( min( diffuseColor.r, diffuseColor.g ), diffuseColor.b ) / emissivePeak : 0.0;
diffuseColor.rgb *= 1.0 + ${(EMISSIVE_CHROMA_GAIN / EMISSIVE_GAIN).toFixed(4)} * emissiveChroma * emissiveChroma;`;

function thinFog(material: MeshBasicMaterial, chromaGain = false): MeshBasicMaterial {
  material.onBeforeCompile = (shader) => {
    receiveGlowAir(shader);
    receiveNeon(shader);
    if (chromaGain) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', CHROMA_GAIN_FRAGMENT);
  };
  material.customProgramCacheKey = () => `air-glow-neon${chromaGain ? `-chroma-${EMISSIVE_CHROMA_GAIN}` : ''}`;
  return describe(material, { kind: 'glow', chroma: chromaGain ? EMISSIVE_CHROMA_GAIN / EMISSIVE_GAIN : 0 });
}

export const SURFACE_MATERIALS = {
  solid: receiveFieldLights(new MeshLambertMaterial({ vertexColors: true })),
  actor: receiveFieldLights(new MeshLambertMaterial({ vertexColors: true }), ACTOR_FILL),
  actorFlash: receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, emissive: 0xffe8e0, emissiveIntensity: 0.3 }), ACTOR_FILL),
  emissive: thinFog(new MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new Color(EMISSIVE_GAIN, EMISSIVE_GAIN, EMISSIVE_GAIN) }), true),
  glass: receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false })),
  fadedSolid: receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false })),
  fadedEmissive: thinFog(new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.2, depthWrite: false })),
  fadedGlass: receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.08, depthWrite: false })),
} as const;

export type SurfaceLayer = 'solid' | 'emissive' | 'glass';

export interface LayeredOptions {
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
  readonly materials?: Partial<Record<SurfaceLayer, Material>>;
  readonly faded?: Readonly<Record<SurfaceLayer, Material>>;
}

export function layeredObject(meshes: MeshLayers, options: LayeredOptions = {}): Group {
  const group = new Group();
  for (const layer of ['solid', 'emissive', 'glass'] as const) {
    const geometry = meshes[layer];
    if (!geometry) continue;
    const mesh = new Mesh(geometry, options.materials?.[layer] ?? SURFACE_MATERIALS[layer]);
    mesh.name = layer;
    mesh.castShadow = layer === 'solid' && (options.castShadow ?? true);
    mesh.receiveShadow = layer !== 'emissive' && (options.receiveShadow ?? true);
    group.add(mesh);
  }
  return group;
}

export function setFaded(group: Group, faded: boolean): void {
  group.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const layer = child.name as SurfaceLayer;
    if (layer === 'solid') child.material = faded ? SURFACE_MATERIALS.fadedSolid : SURFACE_MATERIALS.solid;
    if (layer === 'emissive') child.material = faded ? SURFACE_MATERIALS.fadedEmissive : SURFACE_MATERIALS.emissive;
    if (layer === 'glass') child.material = faded ? SURFACE_MATERIALS.fadedGlass : SURFACE_MATERIALS.glass;
    child.castShadow = layer === 'solid' && !faded;
  });
}

export { EMISSIVE_CHROMA_GAIN, EMISSIVE_GAIN };
