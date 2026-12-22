import type { BufferGeometry } from 'three';

export interface MeshLayers {
  readonly solid: BufferGeometry | null;
  readonly emissive: BufferGeometry | null;
  readonly glass: BufferGeometry | null;
}
