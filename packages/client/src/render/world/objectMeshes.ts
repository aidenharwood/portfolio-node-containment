import { assemblyInstanceOf, type InstanceId, type ObjectPlacement, type WorldObjectDefinition, type WorldObjectModel } from '@containment/shared';
import type { BufferGeometry } from 'three';
import { library } from '../../cache/library.ts';
import type { Glow, PropLook } from '../../cache/records.ts';
import { bakeStandingShade, meshModel, type MeshPart } from '../../lowpoly/meshing.ts';
import type { ModelData } from '../../lowpoly/model.ts';
import type { Part } from '../../lowpoly/partMotion.ts';
import { weld } from '../../lowpoly/weld.ts';
import type { MeshLayers } from '../surface/meshLayers.ts';

export interface Footing {
  readonly min: readonly [x: number, z: number];
  readonly max: readonly [x: number, z: number];
}

export interface ObjectFacts {
  readonly height: number;
  readonly footing: Footing | null;
  readonly glow: Glow | null;
  readonly animatedParts: number;
}

export interface ObjectMeshes {
  readonly base: MeshLayers;
  readonly animated: readonly MeshLayers[];
}

export interface MeshedObject {
  readonly facts: ObjectFacts;
  readonly meshes: ObjectMeshes;
}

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

export const WIDE_FOOTPRINT = 4;

export const keepsItsBase = ({ door, interactions, footprint }: WorldObjectDefinition): boolean =>
  !door && (footprint?.width ?? 1) < WIDE_FOOTPRINT && interactions.every(({ gather }) => gather === undefined);

export function propMeshes(model: ModelData): MeshLayers {
  const mesh = meshModel(model);
  bakeStandingShade(mesh);
  const welded = (part: MeshPart | null): BufferGeometry | null => (part ? weld(part.geometry) : null);
  return { solid: welded(mesh.solid), emissive: welded(mesh.glow), glass: welded(mesh.glass) };
}

function footingOf({ solid }: MeshLayers): Footing | null {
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

export const lookOf = (model: WorldObjectModel, variant: number): PropLook => library().prop(model, variant);

export function meshObject(model: WorldObjectModel, variant: number): MeshedObject {
  const { base, parts, height, glow } = lookOf(model, variant);
  const drawn = (id: number): MeshLayers => propMeshes(library().model(id));
  const meshes: ObjectMeshes = { base: drawn(base), animated: parts.map((part) => drawn(part.model)) };
  return { facts: { height, footing: footingOf(meshes.base), glow, animatedParts: parts.length }, meshes };
}

const LAYERS = ['solid', 'emissive', 'glass'] as const;

export class ObjectLibrary {
  private readonly facts = new Map<string, ObjectFacts>();
  private readonly meshes = new Map<string, ObjectMeshes>();
  private readonly shared = new WeakSet<BufferGeometry>();

  factsOf(model: WorldObjectModel, variant: number): ObjectFacts {
    return this.facts.get(objectKey(model, variant)) ?? this.build(model, variant).facts;
  }

  meshesOf(model: WorldObjectModel, variant: number): ObjectMeshes {
    return this.meshes.get(objectKey(model, variant)) ?? this.build(model, variant).meshes;
  }

  partsOf(model: WorldObjectModel, variant: number): readonly Part[] {
    return lookOf(model, variant).parts;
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
    this.keep(key, built.meshes);
    return built;
  }
}

export const OBJECT_LIBRARY = new ObjectLibrary();
