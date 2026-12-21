import { chunkKeyOf, objectFootprintSize, objectFootprintTiles, tileKey, type ChunkKey, type DecalCell, type Facing, type GameContent, type ObjectPlacement, type ResolvedLevel, type TileLayout, type TileRect, type WorldObjectDefinition } from '@containment/shared';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { mergeVoxelGeometries, type VoxelGeometryPart } from '../voxel/mergeVoxelGeometry.ts';
import { packMeshes, unpackMeshes, type PackedMeshes } from '../voxel/packedMeshes.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';
import { BAND_ROWS, bandsOf, hasStructure, ownedLayoutOf } from './chunkStructure.ts';
import { buildFloorScatter } from './floorScatter.ts';
import { groundAt } from './ground.ts';
import type { OwnedLayout } from './levelVoxels.ts';
import { isStaticDecor, meshObject, objectKey, objectSeed, objectVariant, type MeshedObject, type ObjectFacts, type ObjectMeshes } from './objectMeshes.ts';
import { MODEL_VOXEL_SIZE, STEP_HEIGHT } from './worldScale.ts';

export interface IndexedPlacement {
  readonly placement: ObjectPlacement;
  readonly index: number;
}

export interface DecorBand {
  readonly band: number;
  readonly meshes: VoxelMeshes;
}

export interface ReceivedObject {
  readonly key: string;
  readonly facts: ObjectFacts;
  readonly meshes: ObjectMeshes | null;
}

export interface ChunkObjects {
  readonly scatter: VoxelMeshes;
  readonly decor: readonly DecorBand[];
  readonly models: readonly ReceivedObject[];
}

export interface PackedObjects {
  readonly scatter: PackedMeshes;
  readonly decor: readonly { readonly band: number; readonly meshes: PackedMeshes }[];
  readonly models: readonly { readonly key: string; readonly facts: ObjectFacts; readonly meshes: { readonly base: PackedMeshes; readonly animated: readonly PackedMeshes[] } | null }[];
}

type DecorParts = Record<'solid' | 'emissive' | 'glass', VoxelGeometryPart[]>;

const UP = new Vector3(0, 1, 0);
const EMPTY: VoxelMeshes = { solid: null, emissive: null, glass: null };
const LAYERS = ['solid', 'emissive', 'glass'] as const;
export const OBJECT_FACING_YAW: Readonly<Record<Facing, number>> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };

export function objectModelOrigin(placement: ObjectPlacement, definition: WorldObjectDefinition): { x: number; z: number } {
  const { width, height } = objectFootprintSize(definition, placement.facing);
  return { x: placement.position.x + (width - 1) / 2, z: placement.position.y + (height - 1) / 2 };
}

export const objectGround = (layout: TileLayout, placement: ObjectPlacement): number =>
  placement.datum === undefined ? groundAt(layout, placement.position.x, placement.position.y) : placement.datum * STEP_HEIGHT;

export const decorBandOf = (lastRow: number, region: TileRect): number => {
  const bands = bandsOf(region);
  return Math.min(Math.floor(lastRow / BAND_ROWS), bands[bands.length - 1] as number);
};

export class DecorMerger {
  private readonly bands = new Map<number, DecorParts>();
  private readonly region: TileRect;
  private readonly layout: TileLayout;

  constructor(region: TileRect, layout: TileLayout) {
    this.region = region;
    this.layout = layout;
  }

  add(meshes: VoxelMeshes, placement: ObjectPlacement, definition: WorldObjectDefinition): void {
    const origin = objectModelOrigin(placement, definition);
    const scale = definition.modelScale ?? 1;
    const transform = new Matrix4().compose(
      new Vector3(origin.x, objectGround(this.layout, placement), origin.z),
      new Quaternion().setFromAxisAngle(UP, OBJECT_FACING_YAW[placement.facing ?? 'south']),
      new Vector3(scale, scale, scale),
    );
    const lastRow = objectFootprintTiles(definition, placement).reduce((row, tile) => Math.max(row, tile.y), placement.position.y);
    const band = decorBandOf(lastRow, this.region);
    const parts = this.bands.get(band) ?? { solid: [], emissive: [], glass: [] };
    this.bands.set(band, parts);
    for (const layer of LAYERS) {
      const geometry = meshes[layer];
      if (geometry) parts[layer].push({ geometry, transform });
    }
  }

  take(band: number): VoxelMeshes | null {
    const parts = this.bands.get(band);
    if (!parts) return null;
    this.bands.delete(band);
    const merged = (list: readonly VoxelGeometryPart[]) => (list.length > 0 ? mergeVoxelGeometries(list) : null);
    const meshes = { solid: merged(parts.solid), emissive: merged(parts.emissive), glass: merged(parts.glass) };
    return meshes.solid || meshes.emissive || meshes.glass ? meshes : null;
  }
}

export const occupiedTiles = (placements: readonly IndexedPlacement[], content: GameContent): ReadonlySet<string> =>
  new Set(placements.flatMap(({ placement }) => objectFootprintTiles(content.worldObjects.get(placement.objectId), placement).map(tileKey)));

export const scatterMeshes = (layout: OwnedLayout, region: TileRect, occupied: ReadonlySet<string>, decals: ReadonlyMap<string, readonly DecalCell[]>): VoxelMeshes =>
  layout.stillwater || layout.floodline ? EMPTY : buildFloorScatter(layout, region, (tile) => occupied.has(tileKey(tile)), decals).mesh(MODEL_VOXEL_SIZE);

const PLACEMENTS = new WeakMap<ResolvedLevel, ReadonlyMap<ChunkKey, readonly IndexedPlacement[]>>();

function placementsIn(level: ResolvedLevel, region: TileRect): readonly IndexedPlacement[] {
  let grouped = PLACEMENTS.get(level);
  if (!grouped) {
    const groups = new Map<ChunkKey, IndexedPlacement[]>();
    level.objects.forEach((placement, index) => {
      const key = chunkKeyOf(placement.position);
      const group = groups.get(key);
      if (group) group.push({ placement, index });
      else groups.set(key, [{ placement, index }]);
    });
    grouped = groups;
    PLACEMENTS.set(level, grouped);
  }
  return grouped.get(chunkKeyOf({ x: region.x, y: region.y })) ?? [];
}

export class MeshShelf {
  private readonly shelf = new Map<string, MeshedObject>();
  private readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
  }

  get(model: WorldObjectDefinition['model'], variant: number): MeshedObject {
    const key = objectKey(model, variant);
    const { facts, meshes } = this.shelf.get(key) ?? meshObject(model, variant);
    const meshed = { facts, meshes };
    this.shelf.delete(key);
    this.shelf.set(key, meshed);
    for (const oldest of this.shelf.keys()) {
      if (this.shelf.size <= this.capacity) break;
      this.shelf.delete(oldest);
    }
    return meshed;
  }
}

export interface ObjectsOrder {
  readonly level: ResolvedLevel;
  readonly content: GameContent;
  readonly region: TileRect;
  readonly decals: ReadonlyMap<string, readonly DecalCell[]>;
  readonly held: readonly string[];
}

export function buildChunkObjects({ level, content, region, decals, held }: ObjectsOrder, shelf: MeshShelf): ChunkObjects {
  const placements = placementsIn(level, region);
  const merger = new DecorMerger(region, level.scene);
  const skip = new Set(held);
  const models = new Map<string, ReceivedObject>();
  for (const { placement, index } of placements) {
    const definition = content.worldObjects.get(placement.objectId);
    if (!definition) continue;
    const variant = objectVariant(objectSeed(placement, index));
    const key = objectKey(definition.model, variant);
    const { facts, meshes } = shelf.get(definition.model, variant);
    const decor = isStaticDecor(definition, facts);
    if (decor) merger.add(meshes.base, placement, definition);
    const wanted = !decor && !skip.has(key);
    if (wanted || !models.has(key)) models.set(key, { key, facts, meshes: wanted ? meshes : null });
  }
  const decor = bandsOf(region).flatMap((band) => {
    const meshes = merger.take(band);
    return meshes ? [{ band, meshes }] : [];
  });
  const scatter = hasStructure(level.scene, region) ? scatterMeshes(ownedLayoutOf(level, level.scene), region, occupiedTiles(placements, content), decals) : EMPTY;
  return { scatter, decor, models: [...models.values()] };
}

export function packObjects(objects: ChunkObjects): { readonly packed: PackedObjects; readonly transfer: ArrayBuffer[] } {
  const transfer = new Set<ArrayBuffer>();
  const kept = new Set<ArrayBuffer>();
  const packed: PackedObjects = {
    scatter: packMeshes(objects.scatter, transfer),
    decor: objects.decor.map(({ band, meshes }) => ({ band, meshes: packMeshes(meshes, transfer) })),
    models: objects.models.map(({ key, facts, meshes }) => ({ key, facts, meshes: meshes ? { base: packMeshes(meshes.base, kept), animated: meshes.animated.map((part) => packMeshes(part, kept)) } : null })),
  };
  return { packed, transfer: [...transfer] };
}

export function unpackObjects(packed: PackedObjects): ChunkObjects {
  return {
    scatter: unpackMeshes(packed.scatter),
    decor: packed.decor.map(({ band, meshes }) => ({ band, meshes: unpackMeshes(meshes) })),
    models: packed.models.map(({ key, facts, meshes }) => ({ key, facts, meshes: meshes ? { base: unpackMeshes(meshes.base), animated: meshes.animated.map(unpackMeshes) } : null })),
  };
}
