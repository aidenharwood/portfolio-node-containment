import { BoxGeometry, BufferAttribute, Group, Mesh, type Material } from 'three';
import { library } from '../../cache/library.ts';
import { JOINT_COUNT } from '../../lowpoly/joints.ts';
import { JointSkeleton, skinLayers, SkinnedModel } from '../actors/skinnedModel.ts';
import { SURFACE_MATERIALS } from '../surface/materials.ts';
import { SCATTER_MATERIAL } from './chunkView.ts';
import { liquidMaterial, liquidMirrorMaterial } from './liquidSurface.ts';
import { worldMaterials } from './objectMaterials.ts';
import { ROCK_MATERIAL } from './enclosingRock.ts';
import { SHORE_MATERIALS } from './floodlineHarbour.ts';

export function createShaderWarmup(): Group {
  const geometry = new BoxGeometry(1, 1, 1);
  const vertices = geometry.getAttribute('position').count;
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(vertices * 3).fill(1), 3));
  geometry.setAttribute('depth', new BufferAttribute(new Float32Array(vertices), 1));
  geometry.setAttribute('lowpolyTexel', new BufferAttribute(new Float32Array(vertices * 3), 3));
  geometry.setAttribute('lowpolyWeights', new BufferAttribute(new Float32Array(vertices * 4).fill(0.25), 4));
  const materials: readonly Material[] = [...Object.values(SURFACE_MATERIALS), SCATTER_MATERIAL, liquidMaterial(), liquidMirrorMaterial(), ROCK_MATERIAL, SHORE_MATERIALS.solid, worldMaterials().objects.solid, worldMaterials().ground.solid, worldMaterials().walls.faded.solid];
  const root = new Group();
  for (const material of materials) {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const veil = geometry.clone().setAttribute('color', new BufferAttribute(new Float32Array(vertices * 4).fill(1), 4));
  root.add(new Mesh(veil, worldMaterials().objects.glass), new Mesh(veil, worldMaterials().walls.faded.glass), ...actorSamples());
  return root;
}

function actorSamples(): Group[] {
  const sample = library().model(library().wearable('serviceCoat').models.male);
  return [false, true].map((flashing) => {
    const model = new SkinnedModel(skinLayers(sample, []), new JointSkeleton(JOINT_COUNT));
    model.flash(flashing);
    return model.root;
  });
}
