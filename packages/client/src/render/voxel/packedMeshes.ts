import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';
import type { VoxelMeshes } from './voxelMesher.ts';

export interface PackedGeometry {
  readonly attributes: Readonly<Record<string, { readonly array: Float32Array; readonly size: number }>>;
  readonly index: Uint16Array | Uint32Array;
  readonly box: readonly number[];
  readonly sphere: readonly number[];
}

export interface PackedMeshes {
  readonly solid: PackedGeometry | null;
  readonly emissive: PackedGeometry | null;
  readonly glass: PackedGeometry | null;
}

export function packGeometry(geometry: BufferGeometry | null, transfer: Set<ArrayBuffer>): PackedGeometry | null {
  if (!geometry || !geometry.index) return null;
  const attributes: Record<string, { array: Float32Array; size: number }> = {};
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const array = attribute.array as Float32Array;
    attributes[name] = { array, size: attribute.itemSize };
    transfer.add(array.buffer as ArrayBuffer);
  }
  const index = geometry.index.array as Uint16Array | Uint32Array;
  transfer.add(index.buffer as ArrayBuffer);
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const box = geometry.boundingBox as Box3;
  const sphere = geometry.boundingSphere as Sphere;
  return { attributes, index, box: [...box.min.toArray(), ...box.max.toArray()], sphere: [...sphere.center.toArray(), sphere.radius] };
}

export function unpackGeometry(packed: PackedGeometry | null): BufferGeometry | null {
  if (!packed) return null;
  const geometry = new BufferGeometry();
  for (const [name, { array, size }] of Object.entries(packed.attributes)) geometry.setAttribute(name, new BufferAttribute(array, size));
  geometry.setIndex(new BufferAttribute(packed.index, 1));
  const [minX, minY, minZ, maxX, maxY, maxZ] = packed.box as [number, number, number, number, number, number];
  geometry.boundingBox = new Box3(new Vector3(minX, minY, minZ), new Vector3(maxX, maxY, maxZ));
  const [cx, cy, cz, radius] = packed.sphere as [number, number, number, number];
  geometry.boundingSphere = new Sphere(new Vector3(cx, cy, cz), radius);
  return geometry;
}

export const packMeshes = (meshes: VoxelMeshes, transfer: Set<ArrayBuffer>): PackedMeshes => ({
  solid: packGeometry(meshes.solid, transfer),
  emissive: packGeometry(meshes.emissive, transfer),
  glass: packGeometry(meshes.glass, transfer),
});

export const unpackMeshes = (meshes: PackedMeshes): VoxelMeshes => ({
  solid: unpackGeometry(meshes.solid),
  emissive: unpackGeometry(meshes.emissive),
  glass: unpackGeometry(meshes.glass),
});
