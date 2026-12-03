import { BoxGeometry, BufferAttribute, DataTexture, Group, Mesh, SRGBColorSpace, type Material } from 'three';
import { VOXEL_MATERIALS } from '../voxel/voxelMaterials.ts';
import { createTopMaterial, SCATTER_MATERIAL } from './chunkView.ts';
import { liquidMaterial } from './liquidSurface.ts';
import { ROCK_MATERIAL } from './enclosingRock.ts';

export function createShaderWarmup(): Group {
  const geometry = new BoxGeometry(1, 1, 1);
  const vertices = geometry.getAttribute('position').count;
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(vertices * 3).fill(1), 3));
  geometry.setAttribute('depth', new BufferAttribute(new Float32Array(vertices), 1));
  const texture = new DataTexture(new Uint8Array(4), 1, 1);
  texture.colorSpace = SRGBColorSpace;
  const materials: readonly Material[] = [...Object.values(VOXEL_MATERIALS), SCATTER_MATERIAL, createTopMaterial(texture, false), createTopMaterial(texture, true), liquidMaterial(), ROCK_MATERIAL];
  const root = new Group();
  for (const material of materials) {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
