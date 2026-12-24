import type { BufferGeometry, Matrix4, Object3D } from 'three';
import type { Part } from '../../lowpoly/partMotion.ts';
import type { MeshLayers } from '../surface/meshLayers.ts';

export const PROP_HIDDEN = 1;
export const PROP_DEPLETED = 2;
export const PROP_USED = 4;

export type PoolLayers = MeshLayers & { readonly ground?: BufferGeometry | null };
export type Casting = 'both' | 'seen' | 'shadow';

export interface PropShape {
  readonly meshes: PoolLayers;
  readonly part: Part | null;
  readonly casting: Casting;
  readonly owned?: boolean;
}

export interface PropPool {
  readonly root: Object3D;
  add(matrix: Matrix4, shapes: readonly PropShape[], seed: number): number;
  place(prop: number, matrix: Matrix4): void;
  setState(prop: number, flags: number, time: number): void;
  reindex(geometry: BufferGeometry): void;
  remove(prop: number): void;
  tick(time: number): void;
  dispose(): void;
}

export const paintOf = ({ solid, emissive }: MeshLayers): BufferGeometry | null => solid ?? emissive;
