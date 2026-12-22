import { Group, Mesh, type Material } from 'three';
import { bakeFormShade, meshModel, type MeshLayer } from '../lowpoly/meshing.ts';
import type { ModelData } from '../lowpoly/model.ts';
import { ACTOR_MATERIALS } from './actors/actorMaterials.ts';

const LAYERS: readonly MeshLayer[] = ['solid', 'glow', 'glass'];

export interface PlainModelOptions {
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
  readonly materials?: Readonly<Record<MeshLayer, Material>>;
}

export function plainModel(model: ModelData, { castShadow = true, receiveShadow = true, materials = ACTOR_MATERIALS }: PlainModelOptions = {}): Group {
  const mesh = meshModel(model, { textured: false });
  bakeFormShade(mesh, model);
  const group = new Group();
  for (const layer of LAYERS) {
    const part = mesh[layer];
    if (!part) continue;
    part.geometry.deleteAttribute('lowpolyTexel');
    const child = new Mesh(part.geometry, materials[layer]);
    child.name = layer;
    child.castShadow = castShadow && layer === 'solid';
    child.receiveShadow = receiveShadow && layer !== 'glow';
    group.add(child);
  }
  return group;
}
