import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial } from 'three';
import type { Point } from '../../lowpoly/model.ts';
import type { BatchLayer, IndexRange } from './fadeBatch.ts';
import { measure } from '../../lowpoly/measure.ts';

export type OpenSides = readonly [south: boolean, east: boolean, north: boolean, west: boolean];

export const EVERY_SIDE: OpenSides = [true, true, true, true];
export const NO_SIDE: OpenSides = [false, false, false, false];

const SHADOW_ONLY = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export const showShadowBlocks = (on: boolean): void => {
  SHADOW_ONLY.visible = on;
};
const FACES: readonly (readonly [number, number, number, number])[] = [[3, 2, 6, 7], [2, 1, 5, 6], [1, 0, 4, 5], [0, 3, 7, 4]];
const TOP = [4, 7, 6, 5] as const;
const BOTTOM = [0, 1, 2, 3] as const;

export class ShadowBlocks {
  private readonly corners: number[] = [];
  private readonly index: number[] = [];
  private readonly ranges: (IndexRange | null)[] = [];
  private opened = 0;

  add([west, low, north]: Point, [east, high, south]: Point, open: OpenSides): void {
    const first = this.corners.length / 3;
    for (const y of [low, high]) this.corners.push(west, y, north, east, y, north, east, y, south, west, y, south);
    for (const [a, b, c, d] of [TOP, BOTTOM, ...FACES.filter((_, side) => open[side])]) this.index.push(first + a, first + b, first + c, first + a, first + c, first + d);
  }

  close(): void {
    const count = this.index.length - this.opened;
    this.ranges.push(count > 0 ? { start: this.opened, count } : null);
    this.opened = this.index.length;
  }

  layer(): BatchLayer | null {
    if (this.index.length === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(Float32Array.from(this.corners), 3));
    geometry.setIndex(new BufferAttribute(this.corners.length / 3 > 0xffff ? Uint32Array.from(this.index) : Uint16Array.from(this.index), 1));
    measure(geometry);
    return { geometry, ranges: this.ranges };
  }
}

class ShadowCaster extends Mesh {
  override raycast(): void {}
}

export function shadowCaster({ geometry }: BatchLayer): Mesh {
  const caster = new ShadowCaster(geometry, SHADOW_ONLY);
  caster.name = 'shade';
  caster.castShadow = true;
  return caster;
}
