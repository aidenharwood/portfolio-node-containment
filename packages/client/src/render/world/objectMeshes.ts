import { assemblyInstanceOf, type InstanceId, type ObjectPlacement, type WorldObjectDefinition, type WorldObjectModel } from '@containment/shared';
import type { BufferGeometry } from 'three';
import { bakeStandingShade, meshModel, type MeshPart } from '../../lowpoly/meshing.ts';
import type { ModelData } from '../../lowpoly/model.ts';
import { PROPS } from '../../lowpoly/props/index.ts';
import type { PropMotion } from '../../lowpoly/props/kit.ts';
import { propGlow, propHeight, type PropGlow } from '../../lowpoly/props/outline.ts';
import { weld } from '../../lowpoly/weld.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';

export interface Footing {
  readonly min: readonly [x: number, z: number];
  readonly max: readonly [x: number, z: number];
}

export interface ObjectFacts {
  readonly height: number;
  readonly footing: Footing | null;
  readonly glow: PropGlow | null;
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

export type ObjectAnimation = PropMotion;

const MODEL_VARIANTS = 8;
const FOOTING_HEIGHT = 0.25;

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

export const isStaticDecor = (definition: WorldObjectDefinition, facts: ObjectFacts): boolean =>
  definition.interactions.length === 0 && !definition.door && !definition.light && facts.animatedParts === 0;

export function propMeshes(model: ModelData): VoxelMeshes {
  const mesh = meshModel(model);
  bakeStandingShade(mesh);
  const welded = (part: MeshPart | null): BufferGeometry | null => (part ? weld(part.geometry) : null);
  return { solid: welded(mesh.solid), emissive: welded(mesh.glow), glass: welded(mesh.glass) };
}

function footingOf({ solid }: VoxelMeshes): Footing | null {
  if (!solid) return null;
  const [min, max] = [[Infinity, Infinity] as [number, number], [-Infinity, -Infinity] as [number, number]];
  const position = solid.getAttribute('position');
  for (let vertex = 0; vertex < position.count; vertex++) {
    if (position.getY(vertex) > FOOTING_HEIGHT) continue;
    [position.getX(vertex), position.getZ(vertex)].forEach((value, axis) => {
      min[axis] = Math.min(min[axis]!, value);
      max[axis] = Math.max(max[axis]!, value);
    });
  }
  return min[0] < max[0] && min[1] < max[1] ? { min, max } : null;
}

interface DrawnObject extends MeshedObject {
  readonly animations: readonly ObjectAnimation[];
}

export function meshObject(model: WorldObjectModel, variant: number): DrawnObject {
  const built = PROPS[model](variant);
  const { base, parts } = built;
  const meshes: ObjectMeshes = { base: propMeshes(base), animated: parts.map((part) => propMeshes(part.model)) };
  return {
    facts: { height: propHeight(built), footing: footingOf(meshes.base), glow: propGlow(built), animatedParts: parts.length },
    meshes,
    animations: parts.map((part) => part.animate),
  };
}

const LAYERS = ['solid', 'emissive', 'glass'] as const;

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
    const animations = PROPS[model](variant).parts.map((part) => part.animate);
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
      for (const layer of LAYERS) {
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
