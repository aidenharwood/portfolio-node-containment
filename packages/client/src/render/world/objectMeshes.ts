import { assemblyInstanceOf, type InstanceId, type ObjectPlacement, type WorldObjectDefinition, type WorldObjectModel } from '@containment/shared';
import { Box3, Color, Vector3, type BufferGeometry } from 'three';
import { buildObjectModel, type AnimatedPart } from '../models/objectModels.ts';
import type { VoxelBounds } from '../voxel/voxelKinds.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';
import { MODEL_VOXEL_SIZE } from './worldScale.ts';

export interface Glow {
  readonly centre: readonly [number, number, number];
  readonly color: number;
  readonly size: number;
}

export interface ObjectFacts {
  readonly heightVoxels: number;
  readonly footing: VoxelBounds | null;
  readonly glow: Glow | null;
  readonly animatedParts: number;
}

export interface ObjectMeshes {
  readonly base: VoxelMeshes;
  readonly animated: readonly VoxelMeshes[];
}

export interface MeshedObject {
  readonly facts: ObjectFacts;
  readonly meshes: ObjectMeshes;
}

export type ObjectAnimation = AnimatedPart['animate'];

const MODEL_VARIANTS = 8;
const SHADOW_BASE_LAYERS = 4;
const GLOW_MIN_FACES = 12;

export const objectKey = (model: WorldObjectModel, variant: number): string => `${model}:${variant}`;

const assemblySeed = (assembly: InstanceId): number => {
  let hash = 0;
  for (const char of assembly) hash = (hash * 31 + char.charCodeAt(0)) % 97;
  return hash;
};

export function objectSeed(placement: ObjectPlacement, index: number): number {
  const assembly = assemblyInstanceOf(placement.instanceId);
  return assembly ? assemblySeed(assembly) : (placement.position.x * 31 + placement.position.y * 17 + index) % 97;
}

export const objectVariant = (seed: number): number => seed % MODEL_VARIANTS;

export const bodyIsDecor = (definition: WorldObjectDefinition): boolean => definition.interactions.length === 0 && !definition.door;

export const isStaticDecor = (definition: WorldObjectDefinition, facts: ObjectFacts): boolean => bodyIsDecor(definition) && facts.animatedParts === 0;

function glowOf(meshes: ObjectMeshes): Glow | null {
  const geometries = [meshes.base.emissive, ...meshes.animated.map(({ emissive }) => emissive)].filter((geometry): geometry is BufferGeometry => geometry !== null);
  const bounds = new Box3();
  const sum = new Color(0, 0, 0);
  let vertices = 0;
  for (const geometry of geometries) {
    geometry.computeBoundingBox();
    if (geometry.boundingBox) bounds.union(geometry.boundingBox);
    const colors = geometry.getAttribute('color');
    if (!colors) continue;
    for (let index = 0; index < colors.count; index++) {
      sum.r += colors.getX(index);
      sum.g += colors.getY(index);
      sum.b += colors.getZ(index);
    }
    vertices += colors.count;
  }
  if (vertices / 4 < GLOW_MIN_FACES) return null;
  sum.multiplyScalar(1 / vertices);
  sum.multiplyScalar(1 / Math.max(sum.r, sum.g, sum.b, 0.001));
  return { centre: bounds.getCenter(new Vector3()).toArray(), color: sum.getHex(), size: bounds.getSize(new Vector3()).length() };
}

export function meshObject(model: WorldObjectModel, variant: number): MeshedObject & { readonly animations: readonly ObjectAnimation[] } {
  const parts = buildObjectModel(model, variant);
  const meshes: ObjectMeshes = {
    base: parts.base.mesh(MODEL_VOXEL_SIZE, [0, 0, 0], true),
    animated: parts.animated.map((spec) => spec.model.mesh(MODEL_VOXEL_SIZE)),
  };
  return {
    facts: { heightVoxels: parts.heightVoxels, footing: parts.base.baseBounds(SHADOW_BASE_LAYERS), glow: glowOf(meshes), animatedParts: parts.animated.length },
    meshes,
    animations: parts.animated.map((spec) => spec.animate.bind(spec)),
  };
}

const VOXEL_LAYERS = ['solid', 'emissive', 'glass'] as const;

export class ObjectLibrary {
  private readonly facts = new Map<string, ObjectFacts>();
  private readonly meshes = new Map<string, ObjectMeshes>();
  private readonly animations = new Map<string, readonly ObjectAnimation[]>();
  private readonly shared = new WeakSet<BufferGeometry>();

  factsOf(model: WorldObjectModel, variant: number): ObjectFacts {
    return this.facts.get(objectKey(model, variant)) ?? this.build(model, variant).facts;
  }

  meshesOf(model: WorldObjectModel, variant: number): ObjectMeshes {
    return this.meshes.get(objectKey(model, variant)) ?? this.build(model, variant).meshes;
  }

  animationsOf(model: WorldObjectModel, variant: number): readonly ObjectAnimation[] {
    const key = objectKey(model, variant);
    const known = this.animations.get(key);
    if (known) return known;
    const animations = buildObjectModel(model, variant).animated.map((spec) => spec.animate.bind(spec));
    this.animations.set(key, animations);
    return animations;
  }

  receive(key: string, facts: ObjectFacts, meshes: ObjectMeshes | null): void {
    if (!this.facts.has(key)) this.facts.set(key, facts);
    if (meshes && !this.meshes.has(key)) this.keep(key, meshes);
  }

  get held(): string[] {
    return [...this.meshes.keys()];
  }

  shares(geometry: BufferGeometry): boolean {
    return this.shared.has(geometry);
  }

  private keep(key: string, meshes: ObjectMeshes): void {
    for (const mesh of [meshes.base, ...meshes.animated]) {
      for (const layer of VOXEL_LAYERS) {
        const geometry = mesh[layer];
        if (geometry) this.shared.add(geometry);
      }
    }
    this.meshes.set(key, meshes);
  }

  private build(model: WorldObjectModel, variant: number): MeshedObject {
    const key = objectKey(model, variant);
    const built = meshObject(model, variant);
    this.facts.set(key, built.facts);
    this.animations.set(key, built.animations);
    this.keep(key, built.meshes);
    return built;
  }
}

export const OBJECT_LIBRARY = new ObjectLibrary();
