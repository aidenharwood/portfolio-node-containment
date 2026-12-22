import { BoxGeometry, BufferAttribute, DataTexture, Group, Mesh, SRGBColorSpace, type Material } from 'three';
import { HUMANOID } from '../../lowpoly/figure.ts';
import { block, FRAME } from '../../lowpoly/cladding.ts';
import { sculpt } from '../../lowpoly/body.ts';
import { gearPaint } from '../../lowpoly/plating.ts';
import { JointSkeleton, skinLayers, SkinnedModel } from '../actors/skinnedModel.ts';
import { VOXEL_MATERIALS } from '../voxel/voxelMaterials.ts';
import { createTopMaterial, SCATTER_MATERIAL } from './chunkView.ts';
import { liquidMaterial } from './liquidSurface.ts';
import { GROUND_MATERIALS, OBJECT_MATERIALS, WALL_BATCH } from './objectMaterials.ts';
import { ROCK_MATERIAL } from './enclosingRock.ts';

export function createShaderWarmup(): Group {
  const geometry = new BoxGeometry(1, 1, 1);
  const vertices = geometry.getAttribute('position').count;
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(vertices * 3).fill(1), 3));
  geometry.setAttribute('depth', new BufferAttribute(new Float32Array(vertices), 1));
  geometry.setAttribute('lowpolyTexel', new BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('lowpolyWeights', new BufferAttribute(new Float32Array(vertices * 4).fill(0.25), 4));
  const texture = new DataTexture(new Uint8Array(4), 1, 1);
  texture.colorSpace = SRGBColorSpace;
  const materials: readonly Material[] = [...Object.values(VOXEL_MATERIALS), SCATTER_MATERIAL, createTopMaterial(texture, false), createTopMaterial(texture, true), liquidMaterial(), ROCK_MATERIAL, OBJECT_MATERIALS.solid, GROUND_MATERIALS.solid, WALL_BATCH.faded.solid];
  const root = new Group();
  for (const material of materials) {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const veil = geometry.clone().setAttribute('color', new BufferAttribute(new Float32Array(vertices * 4).fill(1), 4));
  root.add(new Mesh(veil, OBJECT_MATERIALS.glass), new Mesh(veil, WALL_BATCH.faded.glass), ...actorSamples());
  return root;
}

function actorSamples(): Group[] {
  const sample = sculpt((b) => {
    block(b, [0, 0, 0], [8, 8, 8], 0, FRAME);
    block(b, [0, 8, 0], [8, 16, 8], 0, { face: 'glow', top: 'glow', under: 'glow', side: 'glow' });
    b.quad([0, 16, 0], [8, 16, 0], [8, 24, 0], [0, 24, 0], gearPaint('sheen', { opacity: 120 }));
  });
  return [false, true].map((flashing) => {
    const model = new SkinnedModel(skinLayers(sample, []), new JointSkeleton(HUMANOID.joints.length));
    model.flash(flashing);
    return model.root;
  });
}
