import type { TileRect } from '@containment/shared';
import { BufferAttribute, BufferGeometry } from 'three';
import { VOXEL_EMPTY, type VoxelGrid } from '../voxel/voxelKinds.ts';
import { TILE_RESOLUTION, ZONE_MESH_ORIGIN, ZONE_VOXEL_SIZE } from './worldScale.ts';

export const GROUND_SPACING = 4;

export interface GroundTexels {
  readonly data: Uint8Array<ArrayBuffer>;
  readonly width: number;
  readonly height: number;
  readonly originX: number;
  readonly originZ: number;
}

export function meshFacetGround(grid: VoxelGrid, strip: TileRect, texels: GroundTexels, soft: (tx: number, ty: number) => boolean): BufferGeometry | null {
  const R = TILE_RESOLUTION;
  const S = GROUND_SPACING;
  const x0 = strip.x * R - S;
  const z0 = strip.y * R - S;
  const w = strip.width * R + 2 * S;
  const d = strip.height * R + 2 * S;
  const heights = new Float32Array(w * d).fill(-1);
  const colors = new Int32Array(w * d);
  const { kinds, colors: voxels, width, depth, height, originX, originZ, ceiling } = grid;
  for (let lz = 0; lz < d; lz++) {
    const gz = z0 + lz - originZ;
    if (gz < 0 || gz >= depth) continue;
    for (let lx = 0; lx < w; lx++) {
      const gx = x0 + lx - originX;
      if (gx < 0 || gx >= width) continue;
      const top = Math.min(height, ceiling ? (ceiling[gz * width + gx] as number) : height);
      for (let y = top - 1; y >= 0; y--) {
        const index = (y * depth + gz) * width + gx;
        if (kinds[index] === VOXEL_EMPTY) continue;
        heights[lz * w + lx] = y + 1;
        colors[lz * w + lx] = voxels[index] as number;
        break;
      }
    }
  }
  for (let lz = S; lz < d - S; lz++) {
    const tz = z0 + lz - texels.originZ;
    if (tz < 0 || tz >= texels.height) continue;
    for (let lx = S; lx < w - S; lx++) {
      const tx = x0 + lx - texels.originX;
      if (tx < 0 || tx >= texels.width) continue;
      const at = (tz * texels.width + tx) * 4;
      if ((heights[lz * w + lx] as number) < 0) continue;
      const spread = soft(Math.floor((x0 + lx) / R), Math.floor((z0 + lz) / R)) ? 1 : 0;
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let dz = -spread; dz <= spread; dz++) {
        for (let dx = -spread; dx <= spread; dx++) {
          const near = (lz + dz) * w + lx + dx;
          if ((heights[near] as number) < 0) continue;
          const color = colors[near] as number;
          r += (color >> 16) & 255;
          g += (color >> 8) & 255;
          b += color & 255;
          count++;
        }
      }
      texels.data[at] = Math.round(r / count);
      texels.data[at + 1] = Math.round(g / count);
      texels.data[at + 2] = Math.round(b / count);
      texels.data[at + 3] = 255;
    }
  }
  const columns = strip.width * (R / S) + 1;
  const rows = strip.height * (R / S) + 1;
  const vertexHeight = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cx = S + column * S;
      const cz = S + row * S;
      let sum = 0;
      let count = 0;
      for (let dz = -1; dz <= 0; dz++) {
        for (let dx = -1; dx <= 0; dx++) {
          const h = heights[(cz + dz) * w + cx + dx] as number;
          if (h < 0) continue;
          sum += h;
          count++;
        }
      }
      vertexHeight[row * columns + column] = count === 0 ? -1 : sum / count;
    }
  }
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const corner = (column: number, row: number): readonly [number, number, number, number, number] => {
    const fx = x0 + S + column * S;
    const fz = z0 + S + row * S;
    return [ZONE_MESH_ORIGIN[0] + fx * ZONE_VOXEL_SIZE, ZONE_MESH_ORIGIN[1] + (vertexHeight[row * columns + column] as number) * ZONE_VOXEL_SIZE, ZONE_MESH_ORIGIN[2] + fz * ZONE_VOXEL_SIZE, (fx - texels.originX) / texels.width, (fz - texels.originZ) / texels.height];
  };
  const triangle = (a: readonly number[], b: readonly number[], c: readonly number[]): void => {
    const abx = (b[0] as number) - (a[0] as number);
    const aby = (b[1] as number) - (a[1] as number);
    const abz = (b[2] as number) - (a[2] as number);
    const acx = (c[0] as number) - (a[0] as number);
    const acy = (c[1] as number) - (a[1] as number);
    const acz = (c[2] as number) - (a[2] as number);
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const length = Math.hypot(nx, ny, nz) || 1;
    for (const point of [a, b, c]) {
      positions.push(point[0] as number, point[1] as number, point[2] as number);
      normals.push(nx / length, ny / length, nz / length);
      uvs.push(point[3] as number, point[4] as number);
    }
  };
  const valid = (column: number, row: number): boolean => (vertexHeight[row * columns + column] as number) >= 0;
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const middle = (S + row * S + S / 2) * w + S + column * S + S / 2;
      if ((heights[middle] as number) < 0) continue;
      if (!valid(column, row) || !valid(column, row + 1) || !valid(column + 1, row + 1) || !valid(column + 1, row)) continue;
      const a = corner(column, row);
      const b = corner(column, row + 1);
      const c = corner(column + 1, row + 1);
      const e = corner(column + 1, row);
      if (Math.abs(a[1] - c[1]) <= Math.abs(b[1] - e[1])) {
        triangle(a, b, c);
        triangle(a, c, e);
      } else {
        triangle(a, b, e);
        triangle(b, c, e);
      }
    }
  }
  const vertices = positions.length / 3;
  if (vertices === 0) return null;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  const index = vertices > 65535 ? new Uint32Array(vertices) : new Uint16Array(vertices);
  for (let at = 0; at < vertices; at++) index[at] = at;
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
