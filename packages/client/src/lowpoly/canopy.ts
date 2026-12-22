import { DataTexture, NearestFilter, RGFormat, UnsignedByteType } from 'three';
import { SKY_MASK_SIZE } from '../render/world/skyMask.ts';
import type { SkyTest } from '../render/world/weatherLayer.ts';

const OPEN = 255;

export type Roof = readonly [x0: number, z0: number, x1: number, z1: number];

export interface Canopy extends SkyTest {
  readonly texture: DataTexture;
  readonly originX: number;
  readonly originZ: number;
}

export function createCanopy(roofs: readonly Roof[] | null): Canopy {
  const data = new Uint8Array(SKY_MASK_SIZE * SKY_MASK_SIZE * 2);
  const origin = -SKY_MASK_SIZE / 4;
  const isOpen = (x: number, z: number): boolean => roofs !== null && !roofs.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  for (let row = 0; row < SKY_MASK_SIZE; row++) for (let column = 0; column < SKY_MASK_SIZE; column++) data[(row * SKY_MASK_SIZE + column) * 2] = isOpen(origin + column, origin + row) ? OPEN : 0;
  const texture = new DataTexture(data, SKY_MASK_SIZE, SKY_MASK_SIZE, RGFormat, UnsignedByteType);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.needsUpdate = true;
  return { texture, originX: origin, originZ: origin, isOpen };
}
