import type { BufferGeometry, Matrix4, Object3D } from 'three';
import type { Part } from '../../lowpoly/partMotion.ts';
import type { MeshLayers } from '../surface/meshLayers.ts';

export const PROP_HIDDEN = 1;
export const PROP_DEPLETED = 2;
export const PROP_USED = 4;

export interface PropShape {
  readonly meshes: MeshLayers;
  readonly part: Part | null;
}

export interface PropPool {
  readonly root: Object3D;
  add(matrix: Matrix4, shapes: readonly PropShape[], seed: number): number;
  place(prop: number, matrix: Matrix4): void;
  setState(prop: number, flags: number, time: number): void;
  remove(prop: number): void;
  tick(time: number): void;
  dispose(): void;
}

export const paintOf = ({ solid, emissive }: MeshLayers): BufferGeometry | null => solid ?? emissive;
