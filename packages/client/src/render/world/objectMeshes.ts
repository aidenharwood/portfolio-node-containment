import { assemblyInstanceOf, type InstanceId, type ObjectPlacement, type WorldObjectDefinition, type WorldObjectModel } from '@containment/shared';
import { Box3, BufferAttribute, Color, Triangle, Vector3, type BufferGeometry } from 'three';
import { bakeStandingShade, meshModel, NO_LAYER, type MeshPart } from '../../lowpoly/meshing.ts';
import type { ModelData } from '../../lowpoly/model.ts';
import { PROPS } from '../../lowpoly/props/index.ts';
import type { PropMotion } from '../../lowpoly/props/kit.ts';
import { GLOW_MIN_AREA, propGlow, propHeight, type PropGlow } from '../../lowpoly/props/outline.ts';
import { weld } from '../../lowpoly/weld.ts';
import { buildObjectModel } from '../models/objectModels.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';
import { MODEL_VOXEL_SIZE } from './worldScale.ts';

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
const FOOTING_LAYERS = 4;
const FOOTING_HEIGHT = 0.25;
const VOXEL_GLASS_OPACITY = 0.32;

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

function glowOf(meshes: ObjectMeshes): PropGlow | null {
  const bounds = new Box3();
  const sum = new Color(0, 0, 0);
  const face = new Triangle();
  let lit = 0;
  for (const { emissive } of [meshes.base, ...meshes.animated]) {
    if (!emissive?.index) continue;
    const position = emissive.getAttribute('position');
    const colors = emissive.getAttribute('color');
    for (const corner of [face.a, face.b, face.c]) corner.set(0, 0, 0);
    for (let at = 0; at < emissive.index.count; at += 3) {
      const [a, b, c] = [emissive.index.getX(at), emissive.index.getX(at + 1), emissive.index.getX(at + 2)];
      const area = face.setFromAttributeAndIndices(position, a, b, c).getArea();
      sum.r += colors.getX(a) * area;
      sum.g += colors.getY(a) * area;
      sum.b += colors.getZ(a) * area;
      lit += area;
      for (const corner of [face.a, face.b, face.c]) bounds.expandByPoint(corner);
    }
  }
  if (lit < GLOW_MIN_AREA) return null;
  sum.multiplyScalar(1 / Math.max(sum.r, sum.g, sum.b, 1e-6));
  return { centre: bounds.getCenter(new Vector3()).toArray(), color: sum.getHex(), size: bounds.getSize(new Vector3()).length() };
}

function dressVoxels({ solid, emissive, glass }: VoxelMeshes): VoxelMeshes {
  for (const geometry of [solid, glass]) {
    if (!geometry) continue;
    const texels = new Float32Array(geometry.getAttribute('position').count * 3);
    for (let at = 2; at < texels.length; at += 3) texels[at] = NO_LAYER;
    geometry.setAttribute('lowpolyTexel', new BufferAttribute(texels, 3));
  }
  if (glass) {
    const tint = glass.getAttribute('color');
    const veiled = new Float32Array(tint.count * 4);
    for (let at = 0; at < tint.count; at++) veiled.set([tint.getX(at), tint.getY(at), tint.getZ(at), VOXEL_GLASS_OPACITY], at * 4);
    glass.setAttribute('color', new BufferAttribute(veiled, 4));
  }
  return { solid, emissive, glass };
}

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

function meshVoxelObject(model: WorldObjectModel, variant: number): DrawnObject {
  const parts = buildObjectModel(model, variant);
  const meshes: ObjectMeshes = {
    base: dressVoxels(parts.base.mesh(MODEL_VOXEL_SIZE, [0, 0, 0], true)),
    animated: parts.animated.map((spec) => dressVoxels(spec.model.mesh(MODEL_VOXEL_SIZE))),
  };
  const box = parts.base.baseBounds(FOOTING_LAYERS);
  const footing: Footing | null = box && { min: [box.min[0] * MODEL_VOXEL_SIZE, box.min[2] * MODEL_VOXEL_SIZE], max: [box.max[0] * MODEL_VOXEL_SIZE, box.max[2] * MODEL_VOXEL_SIZE] };
  return {
    facts: { height: parts.heightVoxels * MODEL_VOXEL_SIZE, footing, glow: glowOf(meshes), animatedParts: parts.animated.length },
    meshes,
    animations: parts.animated.map((spec) => spec.animate.bind(spec)),
  };
}

export function meshObject(model: WorldObjectModel, variant: number): DrawnObject {
  const design = PROPS[model];
  if (!design) return meshVoxelObject(model, variant);
  const built = design(variant);
  const { base, parts } = built;
  const meshes: ObjectMeshes = { base: propMeshes(base), animated: parts.map((part) => propMeshes(part.model)) };
  return {
    facts: { height: propHeight(built), footing: footingOf(meshes.base), glow: propGlow(built), animatedParts: parts.length },
    meshes,
    animations: parts.map((part) => part.animate),
  };
}

const animationsFor = (model: WorldObjectModel, variant: number): readonly ObjectAnimation[] =>
  PROPS[model]?.(variant).parts.map((part) => part.animate) ?? buildObjectModel(model, variant).animated.map((spec) => spec.animate.bind(spec));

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
    const animations = animationsFor(model, variant);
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
