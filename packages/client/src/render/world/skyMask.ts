import { isOutdoorFloor, TILE_KINDS, type ResolvedLevel, type TileKindId, type TilePoint } from '@containment/shared';
import { DataTexture, NearestFilter, RGFormat, UnsignedByteType } from 'three';
import { ownedLayoutOf } from './chunkStructure.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { STEP_HEIGHT } from './worldScale.ts';

export const SKY_MASK_SIZE = 128;
const REBUILD_DISTANCE = 16;
const OPEN = 255;
const HEIGHT_LIMIT = 255;

const openGround = (kind: TileKindId): boolean => kind !== 'door' && (isOutdoorFloor(kind) || TILE_KINDS[kind].walkable);

const highestPlaneAt = (layout: OwnedLayout, point: TilePoint): OwnedLayout => {
  let plane = layout;
  while (plane.beneath && plane.tileAt(point) === 'void') plane = plane.beneath;
  return plane;
};

function underSky(plane: OwnedLayout, point: TilePoint): boolean {
  const kind = plane.tileAt(point);
  if (!(plane.interiorAt ? openGround(kind) && !plane.interiorAt(point) : isOutdoorFloor(kind))) return false;
  return !plane.above?.some((over) => over.tileAt(point) !== 'void');
}

export class SkyMask {
  readonly data = new Uint8Array(SKY_MASK_SIZE * SKY_MASK_SIZE * 2);
  readonly texture = new DataTexture(this.data, SKY_MASK_SIZE, SKY_MASK_SIZE, RGFormat, UnsignedByteType);
  originX = 0;
  originZ = 0;
  private level: ResolvedLevel | null = null;
  private centreX = Number.NaN;
  private centreZ = Number.NaN;

  constructor() {
    this.texture.magFilter = NearestFilter;
    this.texture.minFilter = NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.needsUpdate = true;
  }

  follow(level: ResolvedLevel | undefined, x: number, z: number): boolean {
    if (!level) return false;
    if (level === this.level && Math.abs(x - this.centreX) < REBUILD_DISTANCE && Math.abs(z - this.centreZ) < REBUILD_DISTANCE) return false;
    this.level = level;
    this.centreX = x;
    this.centreZ = z;
    this.originX = Math.round(x) - SKY_MASK_SIZE / 2;
    this.originZ = Math.round(z) - SKY_MASK_SIZE / 2;
    const layout = ownedLayoutOf(level, level.layout);
    const point = { x: 0, y: 0 };
    for (let row = 0; row < SKY_MASK_SIZE; row++) {
      for (let column = 0; column < SKY_MASK_SIZE; column++) {
        point.x = this.originX + column;
        point.y = this.originZ + row;
        const plane = highestPlaneAt(layout, point);
        const at = (row * SKY_MASK_SIZE + column) * 2;
        this.data[at] = underSky(plane, point) ? OPEN : 0;
        this.data[at + 1] = Math.min(HEIGHT_LIMIT, Math.max(0, plane.heightAt(point)));
      }
    }
    this.texture.needsUpdate = true;
    return true;
  }

  private texelAt(x: number, z: number): number | null {
    const column = Math.floor(x + 0.5) - this.originX;
    const row = Math.floor(z + 0.5) - this.originZ;
    return column < 0 || row < 0 || column >= SKY_MASK_SIZE || row >= SKY_MASK_SIZE ? null : (row * SKY_MASK_SIZE + column) * 2;
  }

  isOpen(x: number, z: number): boolean {
    const texel = this.texelAt(x, z);
    return texel !== null && this.data[texel]! > 0;
  }

  surfaceAt(x: number, z: number): number {
    const texel = this.texelAt(x, z);
    return texel === null ? 0 : this.data[texel + 1]! * STEP_HEIGHT;
  }
}
