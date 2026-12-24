import type { Material } from 'three';
import type { NodeMaterial, WebGPURenderer } from 'three/webgpu';
import { beamMaterial, liquidMarkMaterial, moteMaterial, skyMaterial, splashMaterial, spriteMaterial, streakMaterial } from './effectMaterials.ts';
import { fieldMaterial, glowMaterial, hazyMaterial, liquidMaterial } from './fieldMaterials.ts';
import { specOf, type MaterialSpec } from './materialSpecs.ts';

function nodesFor(spec: MaterialSpec, material: Material): NodeMaterial {
  switch (spec.kind) {
    case 'field':
      return fieldMaterial(spec, material);
    case 'liquid':
      return liquidMaterial(material);
    case 'glow':
      return glowMaterial(spec, material);
    case 'hazy':
      return hazyMaterial(spec.share, material);
    case 'liquidMark':
      return liquidMarkMaterial(material);
    case 'sky':
      return skyMaterial(material);
    case 'beam':
      return beamMaterial(material);
    case 'sprite':
      return spriteMaterial(material);
    case 'streak':
      return streakMaterial(material);
    case 'splash':
      return splashMaterial(material);
    case 'mote':
      return moteMaterial(material);
  }
}

interface MaterialLibrary {
  fromMaterial(material: Material): NodeMaterial | null;
}

export function drawDescribedMaterials(renderer: WebGPURenderer): void {
  const library = renderer.library as unknown as MaterialLibrary;
  const standard = library.fromMaterial.bind(library);
  library.fromMaterial = (material) => {
    const spec = specOf(material);
    return spec ? nodesFor(spec, material) : standard(material);
  };
}
