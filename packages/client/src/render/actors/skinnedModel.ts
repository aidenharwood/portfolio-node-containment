import { Bone, BufferAttribute, type BufferGeometry, Group, Matrix4, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three';
import { writeMatrices } from '../../lowpoly/pose.ts';
import { bakeFormShade, meshModel, type MeshLayer } from '../../lowpoly/meshing.ts';
import type { ModelData } from '../../lowpoly/model.ts';
import { lineOpenEdges } from '../../lowpoly/seams.ts';
import { ACTOR_MATERIALS, FLASH_MATERIALS } from './actorMaterials.ts';

const LAYERS: readonly MeshLayer[] = ['solid', 'glow', 'glass'];
const FULL_WEIGHT = 255;
const IDENTITY = new Matrix4();
const PERSON_REACH = new Sphere(new Vector3(0, 0.9, 0), 2.2);

export class JointSkeleton extends Skeleton {
  private moved = true;

  constructor(joints: number) {
    super(Array.from({ length: joints }, () => new Bone()), Array.from({ length: joints }, () => new Matrix4()));
  }

  place(matrices: readonly Matrix4[]): void {
    writeMatrices(matrices, this.boneMatrices as Float32Array);
    this.moved = true;
  }

  override update(): void {
    if (!this.moved || !this.boneTexture) return;
    this.boneTexture.needsUpdate = true;
    this.moved = false;
  }
}

export interface SkinnedLayer {
  readonly layer: MeshLayer;
  readonly geometry: BufferGeometry;
}

export function skinLayers(model: ModelData, stance: readonly Matrix4[], reach: Sphere = PERSON_REACH): readonly SkinnedLayer[] {
  const mesh = meshModel(model, false);
  bakeFormShade(mesh, model, stance);
  return LAYERS.flatMap((layer) => {
    const part = mesh[layer];
    if (!part) return [];
    const { geometry, source } = part;
    const joints = new Uint8Array(source.length * 4);
    const weights = new Uint8Array(source.length * 4);
    source.forEach((vertex, index) => {
      joints[index * 4] = model.group[vertex]!;
      weights[index * 4] = FULL_WEIGHT;
    });
    geometry.deleteAttribute('lowpolyTexel');
    geometry.setAttribute('skinIndex', new BufferAttribute(joints, 4));
    geometry.setAttribute('skinWeight', new BufferAttribute(weights, 4, true));
    geometry.boundingSphere = reach.clone();
    return [{ layer, geometry: layer === 'solid' ? lineOpenEdges(geometry) : geometry }];
  });
}

export const disposeLayers = (layers: readonly SkinnedLayer[]): void => layers.forEach(({ geometry }) => geometry.dispose());

class ActorMesh extends SkinnedMesh {
  override raycast(): void {}
}

export class SkinnedModel {
  readonly root = new Group();
  private readonly meshes: readonly { readonly layer: MeshLayer; readonly mesh: ActorMesh }[];

  constructor(layers: readonly SkinnedLayer[], skeleton: Skeleton) {
    this.meshes = layers.map(({ layer, geometry }) => {
      const mesh = new ActorMesh(geometry, ACTOR_MATERIALS[layer]);
      mesh.name = layer;
      mesh.bindMode = 'detached';
      mesh.bind(skeleton, IDENTITY);
      if (geometry.boundingSphere) mesh.boundingSphere = geometry.boundingSphere;
      mesh.castShadow = layer === 'solid';
      mesh.receiveShadow = layer !== 'glow';
      this.root.add(mesh);
      return { layer, mesh };
    });
  }

  dispose(): void {
    for (const { mesh } of this.meshes) mesh.dispose();
  }

  castShadow(on: boolean): void {
    for (const { layer, mesh } of this.meshes) mesh.castShadow = on && layer === 'solid';
  }

  flash(on: boolean): void {
    for (const { layer, mesh } of this.meshes) mesh.material = (on ? FLASH_MATERIALS : ACTOR_MATERIALS)[layer];
  }
}
