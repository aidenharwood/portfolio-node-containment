import type { TileRect } from '@containment/shared';
import { BufferAttribute, BufferGeometry } from 'three';
import { VOXEL_EMPTY, type VoxelGrid } from '../voxel/voxelKinds.ts';
import { TILE_RESOLUTION, ZONE_MESH_ORIGIN, ZONE_VOXEL_SIZE } from './worldScale.ts';

const FACET_SPACING = TILE_RESOLUTION / 2;
const CELL_SIZE = TILE_RESOLUTION / 2;
const CELL_RING = 2;
const SKIRT_EPSILON = 0.05;
export interface GroundTexels {
  readonly data: Uint8Array<ArrayBuffer>;
  readonly width: number;
  readonly height: number;
  readonly originX: number;
  readonly originZ: number;
}

const CORNER_MOTTLE = 0.12;
const FLATTEN_RADIUS = 2;
const FLATTEN_REACH = 24;

type Rgb = readonly [number, number, number];
type SoftTile = (tx: number, ty: number) => boolean;

interface Columns {
  readonly x0: number;
  readonly z0: number;
  readonly w: number;
  readonly d: number;
  readonly heights: Float32Array;
  readonly colors: Int32Array;
}

function scanColumns(grid: VoxelGrid, strip: TileRect, pad: number): Columns {
  const R = TILE_RESOLUTION;
  const x0 = strip.x * R - pad;
  const z0 = strip.y * R - pad;
  const w = strip.width * R + 2 * pad;
  const d = strip.height * R + 2 * pad;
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
  return { x0, z0, w, d, heights, colors };
}

function writeTexel(texels: GroundTexels, fx: number, fz: number, color: Rgb): void {
  const tx = fx - texels.originX;
  const tz = fz - texels.originZ;
  if (tx < 0 || tz < 0 || tx >= texels.width || tz >= texels.height) return;
  const at = (tz * texels.width + tx) * 4;
  texels.data[at] = Math.round(color[0]);
  texels.data[at + 1] = Math.round(color[1]);
  texels.data[at + 2] = Math.round(color[2]);
  texels.data[at + 3] = 255;
}

export const mottleOf = (x: number, y: number): number => {
  let hash = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  return ((hash ^ (hash >>> 13)) >>> 0) / 0x100000000;
};

const channels = (color: number): Rgb => [(color >> 16) & 255, (color >> 8) & 255, color & 255];

function meanOf(colors: readonly Rgb[]): Rgb | null {
  if (colors.length === 0) return null;
  const sum = colors.reduce<[number, number, number]>((total, color) => [total[0] + color[0], total[1] + color[1], total[2] + color[2]], [0, 0, 0]);
  return [sum[0] / colors.length, sum[1] / colors.length, sum[2] / colors.length];
}

function paintSoftened(columns: Columns, strip: TileRect, pad: number, texels: GroundTexels, soft: SoftTile): void {
  const R = TILE_RESOLUTION;
  const { x0, z0, w, heights, colors } = columns;
  for (let lz = pad; lz < pad + strip.height * R; lz++) {
    for (let lx = pad; lx < pad + strip.width * R; lx++) {
      if ((heights[lz * w + lx] as number) < 0) continue;
      const spread = soft(Math.floor((x0 + lx) / R), Math.floor((z0 + lz) / R)) ? 1 : 0;
      const near: Rgb[] = [];
      for (let dz = -spread; dz <= spread; dz++) {
        for (let dx = -spread; dx <= spread; dx++) {
          const at = (lz + dz) * w + lx + dx;
          if ((heights[at] as number) >= 0) near.push(channels(colors[at] as number));
        }
      }
      writeTexel(texels, x0 + lx, z0 + lz, meanOf(near)!);
    }
  }
}

function paintFlattened(columns: Columns, strip: TileRect, texels: GroundTexels, soft: SoftTile): void {
  const R = TILE_RESOLUTION;
  const { x0, z0, w, heights, colors } = columns;
  const tilesAcross = strip.width + 2;
  const softTiles = new Uint8Array(tilesAcross * (strip.height + 2));
  for (let ty = -1; ty <= strip.height; ty++) {
    for (let tx = -1; tx <= strip.width; tx++) softTiles[(ty + 1) * tilesAcross + tx + 1] = soft(strip.x + tx, strip.y + ty) ? 1 : 0;
  }
  const softAt = (fx: number, fz: number): boolean => softTiles[(Math.floor(fz / R) - strip.y + 1) * tilesAcross + Math.floor(fx / R) - strip.x + 1] === 1;
  const shadeOf = (cx: number, cy: number): number => 1 + CORNER_MOTTLE * (mottleOf(cx, cy) - 0.5);
  for (let ty = strip.y; ty < strip.y + strip.height; ty++) {
    for (let tx = strip.x; tx < strip.x + strip.width; tx++) {
      const flattened = softAt(tx * R, ty * R);
      const shades = [shadeOf(tx, ty), shadeOf(tx + 1, ty), shadeOf(tx, ty + 1), shadeOf(tx + 1, ty + 1)] as const;
      for (let fz = ty * R; fz < (ty + 1) * R; fz++) {
        for (let fx = tx * R; fx < (tx + 1) * R; fx++) {
          const at = (fz - z0) * w + fx - x0;
          if ((heights[at] as number) < 0) continue;
          const own = channels(colors[at] as number);
          if (!flattened) {
            writeTexel(texels, fx, fz, own);
            continue;
          }
          let red = 0;
          let green = 0;
          let blue = 0;
          let count = 0;
          for (let dz = -FLATTEN_RADIUS; dz <= FLATTEN_RADIUS; dz++) {
            for (let dx = -FLATTEN_RADIUS; dx <= FLATTEN_RADIUS; dx++) {
              const near = at + dz * w + dx;
              if ((heights[near] as number) < 0 || !softAt(fx + dx, fz + dz)) continue;
              const color = channels(colors[near] as number);
              if (Math.max(Math.abs(color[0] - own[0]), Math.abs(color[1] - own[1]), Math.abs(color[2] - own[2])) > FLATTEN_REACH) continue;
              red += color[0];
              green += color[1];
              blue += color[2];
              count++;
            }
          }
          const u = (fx - tx * R + 0.5) / R;
          const v = (fz - ty * R + 0.5) / R;
          const shade = (shades[0] * (1 - u) + shades[1] * u) * (1 - v) + (shades[2] * (1 - u) + shades[3] * u) * v;
          writeTexel(texels, fx, fz, [Math.min(255, (red / count) * shade), Math.min(255, (green / count) * shade), Math.min(255, (blue / count) * shade)]);
        }
      }
    }
  }
}

type GroundPoint = readonly [number, number, number, number, number, number, number, number];

class GroundBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly strip: TileRect;
  private readonly texels: GroundTexels;

  constructor(strip: TileRect, texels: GroundTexels) {
    this.strip = strip;
    this.texels = texels;
  }

  point(fx: number, fz: number, height: number, normal: readonly [number, number, number]): GroundPoint {
    return [ZONE_MESH_ORIGIN[0] + fx * ZONE_VOXEL_SIZE, ZONE_MESH_ORIGIN[1] + height * ZONE_VOXEL_SIZE, ZONE_MESH_ORIGIN[2] + fz * ZONE_VOXEL_SIZE, (fx - this.texels.originX) / this.texels.width, (fz - this.texels.originZ) / this.texels.height, normal[0], normal[1], normal[2]];
  }

  triangle(a: GroundPoint, b: GroundPoint, c: GroundPoint, flat: boolean): void {
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const abz = b[2] - a[2];
    const acx = c[0] - a[0];
    const acy = c[1] - a[1];
    const acz = c[2] - a[2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const length = Math.hypot(nx, ny, nz) || 1;
    const flipped = nx * a[5] + ny * a[6] + nz * a[7] < 0;
    const sign = flipped ? -1 / length : 1 / length;
    for (const point of flipped ? [a, c, b] : [a, b, c]) {
      this.positions.push(point[0], point[1], point[2]);
      if (flat) this.normals.push(nx * sign, ny * sign, nz * sign);
      else this.normals.push(point[5], point[6], point[7]);
      this.uvs.push(point[3], point[4]);
    }
  }

  quad(a: GroundPoint, b: GroundPoint, c: GroundPoint, e: GroundPoint, flat: boolean): void {
    if (Math.abs(a[1] - c[1]) <= Math.abs(b[1] - e[1])) {
      this.triangle(a, b, c, flat);
      this.triangle(a, c, e, flat);
    } else {
      this.triangle(a, b, e, flat);
      this.triangle(b, c, e, flat);
    }
  }

  geometry(): BufferGeometry | null {
    const vertices = this.positions.length / 3;
    if (vertices === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2));
    const index = vertices > 65535 ? new Uint32Array(vertices) : new Uint16Array(vertices);
    for (let at = 0; at < vertices; at++) index[at] = at;
    geometry.setIndex(new BufferAttribute(index, 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

const UP: readonly [number, number, number] = [0, 1, 0];

export function meshFacetGround(grid: VoxelGrid, strip: TileRect, texels: GroundTexels, soft: SoftTile): BufferGeometry | null {
  const R = TILE_RESOLUTION;
  const S = FACET_SPACING;
  const pad = 2 * R;
  const scanned = scanColumns(grid, strip, pad);
  const { w, heights } = scanned;
  paintSoftened(scanned, strip, pad, texels, soft);
  const columns = strip.width * (R / S) + 1;
  const rows = strip.height * (R / S) + 1;
  const vertexHeight = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cx = pad + column * S;
      const cz = pad + row * S;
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
  const heightAt = (column: number, row: number): number => vertexHeight[row * columns + column] as number;
  const valid = (column: number, row: number): boolean => heightAt(column, row) >= 0;
  const builder = new GroundBuilder(strip, texels);
  const corner = (column: number, row: number): GroundPoint => builder.point(strip.x * R + column * S, strip.y * R + row * S, heightAt(column, row), UP);
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const middle = (pad + row * S + S / 2) * w + pad + column * S + S / 2;
      if ((heights[middle] as number) < 0) continue;
      if (!valid(column, row) || !valid(column, row + 1) || !valid(column + 1, row + 1) || !valid(column + 1, row)) continue;
      builder.quad(corner(column, row), corner(column, row + 1), corner(column + 1, row + 1), corner(column + 1, row), true);
    }
  }
  return builder.geometry();
}

export function meshTileGround(grid: VoxelGrid, strip: TileRect, texels: GroundTexels, soft: SoftTile): BufferGeometry | null {
  const R = TILE_RESOLUTION;
  const C = CELL_SIZE;
  const pad = 2 * R;
  const scanned = scanColumns(grid, strip, pad);
  const { x0, z0, w, heights } = scanned;
  paintFlattened(scanned, strip, texels, soft);
  const columns = strip.width * (R / C);
  const rows = strip.height * (R / C);
  const span = columns + 2 * CELL_RING;
  const cellHeight = new Float32Array(span * (rows + 2 * CELL_RING)).fill(-1);
  const cellSoft = new Uint8Array(cellHeight.length);
  const cellAt = (column: number, row: number): number => (row + CELL_RING) * span + column + CELL_RING;
  for (let row = -CELL_RING; row < rows + CELL_RING; row++) {
    for (let column = -CELL_RING; column < columns + CELL_RING; column++) {
      const lx = pad + column * C;
      const lz = pad + row * C;
      if ((heights[(lz + C / 2) * w + lx + C / 2] as number) < 0) continue;
      let sum = 0;
      let count = 0;
      for (let dz = 0; dz < C; dz++) {
        for (let dx = 0; dx < C; dx++) {
          const h = heights[(lz + dz) * w + lx + dx] as number;
          if (h < 0) continue;
          sum += h;
          count++;
        }
      }
      const at = cellAt(column, row);
      cellHeight[at] = sum / count;
      cellSoft[at] = soft(Math.floor((x0 + lx) / R), Math.floor((z0 + lz) / R)) ? 1 : 0;
    }
  }
  const present = (column: number, row: number): boolean => (cellHeight[cellAt(column, row)] as number) >= 0;
  const isSoft = (column: number, row: number): boolean => present(column, row) && cellSoft[cellAt(column, row)] === 1;
  const softCorner = (cx: number, cy: number): number => {
    let sum = 0;
    let count = 0;
    for (let dy = -1; dy <= 0; dy++) {
      for (let dx = -1; dx <= 0; dx++) {
        if (!isSoft(cx + dx, cy + dy)) continue;
        sum += cellHeight[cellAt(cx + dx, cy + dy)] as number;
        count++;
      }
    }
    return count === 0 ? -1 : sum / count;
  };
  const slope = (cx: number, cy: number, stepX: number, stepY: number): number => {
    const low = softCorner(cx - stepX, cy - stepY) >= 0 ? 1 : 0;
    const high = softCorner(cx + stepX, cy + stepY) >= 0 ? 1 : 0;
    if (low + high === 0) return 0;
    return (softCorner(cx + stepX * high, cy + stepY * high) - softCorner(cx - stepX * low, cy - stepY * low)) / ((low + high) * C);
  };
  const cornerHeight = (column: number, row: number, cx: number, cy: number): number => (isSoft(column, row) ? softCorner(cx, cy) : (cellHeight[cellAt(column, row)] as number));
  const builder = new GroundBuilder(strip, texels);
  const fxOf = (cx: number): number => strip.x * R + cx * C;
  const fzOf = (cy: number): number => strip.y * R + cy * C;
  const top = (column: number, row: number, cx: number, cy: number): GroundPoint => {
    if (!isSoft(column, row)) return builder.point(fxOf(cx), fzOf(cy), cellHeight[cellAt(column, row)] as number, UP);
    const sx = slope(cx, cy, 1, 0);
    const sz = slope(cx, cy, 0, 1);
    const length = Math.hypot(sx, 1, sz);
    return builder.point(fxOf(cx), fzOf(cy), softCorner(cx, cy), [-sx / length, 1 / length, -sz / length]);
  };
  const sides = [
    { dx: 0, dy: -1, from: [0, 0], to: [1, 0] },
    { dx: 1, dy: 0, from: [1, 0], to: [1, 1] },
    { dx: 0, dy: 1, from: [1, 1], to: [0, 1] },
    { dx: -1, dy: 0, from: [0, 1], to: [0, 0] },
  ] as const;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (!present(column, row)) continue;
      builder.quad(top(column, row, column, row), top(column, row, column, row + 1), top(column, row, column + 1, row + 1), top(column, row, column + 1, row), false);
      for (const side of sides) {
        const nextColumn = column + side.dx;
        const nextRow = row + side.dy;
        if (!present(nextColumn, nextRow)) continue;
        const ax = column + side.from[0];
        const ay = row + side.from[1];
        const bx = column + side.to[0];
        const by = row + side.to[1];
        const upperA = cornerHeight(column, row, ax, ay);
        const upperB = cornerHeight(column, row, bx, by);
        const lowerA = cornerHeight(nextColumn, nextRow, ax, ay);
        const lowerB = cornerHeight(nextColumn, nextRow, bx, by);
        if (upperA - lowerA <= SKIRT_EPSILON && upperB - lowerB <= SKIRT_EPSILON) continue;
        const outward: readonly [number, number, number] = [side.dx, 0, side.dy];
        const topA = builder.point(fxOf(ax), fzOf(ay), upperA, outward);
        const topB = builder.point(fxOf(bx), fzOf(by), upperB, outward);
        const bottomA = builder.point(fxOf(ax), fzOf(ay), Math.min(upperA, lowerA), outward);
        const bottomB = builder.point(fxOf(bx), fzOf(by), Math.min(upperB, lowerB), outward);
        builder.triangle(topA, bottomA, bottomB, false);
        builder.triangle(topA, bottomB, topB, false);
      }
    }
  }
  return builder.geometry();
}
