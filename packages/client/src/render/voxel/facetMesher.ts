import { GeometryBuffer, linearColor } from './geometryBuffer.ts';
import { gridReaders, VOXEL_EMISSIVE, VOXEL_EMPTY, VOXEL_GLASS, VOXEL_SOLID, type VoxelBounds, type VoxelGrid, type VoxelSource } from './voxelKinds.ts';
import type { MeshOptions, VoxelMeshes } from './voxelMesher.ts';

const PAD = 2;
const SHADES = [1.05, 1.05, 1.04, 1.02, 1, 0.94, 0.86, 0.8, 0.8];
const DEFAULT_SMOOTHING = 0.3;
const TONE_SPREAD = 28;
const buffers = { solid: new GeometryBuffer(), emissive: new GeometryBuffer(), glass: new GeometryBuffer() };

interface Samples {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly origin: readonly [number, number, number];
  readonly own: readonly [number, number, number, number, number, number];
  readonly kinds: Uint8Array;
  readonly colors: Int32Array;
}

function sampleVolume(source: VoxelSource | VoxelGrid, bounds: VoxelBounds, options: MeshOptions, factor: number): Samples {
  const reader = 'kinds' in source ? gridReaders(source) : { kindAt: (x: number, y: number, z: number) => source.kindAt(x, y, z), colorAt: (x: number, y: number, z: number) => source.colorAt(x, y, z) };
  const clip = options.clipBounds;
  const kindAt = (x: number, y: number, z: number): number => {
    if (clip && (x < clip.min[0] || y < clip.min[1] || z < clip.min[2] || x >= clip.max[0] || y >= clip.max[1] || z >= clip.max[2])) return VOXEL_EMPTY;
    return reader.kindAt(x, y, z);
  };
  const first = bounds.min.map((value) => Math.floor(value / factor)) as [number, number, number];
  const last = bounds.max.map((value) => Math.ceil(value / factor)) as [number, number, number];
  const origin: [number, number, number] = [first[0] - PAD, first[1] - PAD, first[2] - PAD];
  const width = last[0] - first[0] + 2 * PAD;
  const height = last[1] - first[1] + 2 * PAD;
  const depth = last[2] - first[2] + 2 * PAD;
  const kinds = new Uint8Array(width * height * depth);
  const colors = new Int32Array(width * height * depth);
  const cube = factor * factor * factor;
  const cutoff = factor === 1 ? 1 : Math.max(1, Math.ceil(cube / 4));
  const seenColor = new Int32Array(cube);
  const seenKind = new Uint8Array(cube);
  const seenCount = new Uint8Array(cube);
  for (let ly = 0; ly < height; ly++) {
    for (let lz = 0; lz < depth; lz++) {
      for (let lx = 0; lx < width; lx++) {
        const index = (ly * depth + lz) * width + lx;
        const fx = (origin[0] + lx) * factor;
        const fy = (origin[1] + ly) * factor;
        const fz = (origin[2] + lz) * factor;
        if (factor === 1) {
          const kind = kindAt(fx, fy, fz);
          kinds[index] = kind;
          if (kind !== VOXEL_EMPTY) colors[index] = reader.colorAt(fx, fy, fz);
          continue;
        }
        let solid = 0;
        let emissive = 0;
        let glass = 0;
        let seen = 0;
        for (let dy = 0; dy < factor; dy++) {
          for (let dz = 0; dz < factor; dz++) {
            for (let dx = 0; dx < factor; dx++) {
              const kind = kindAt(fx + dx, fy + dy, fz + dz);
              if (kind === VOXEL_EMPTY) continue;
              if (kind === VOXEL_EMISSIVE) emissive++;
              else if (kind === VOXEL_GLASS) glass++;
              else solid++;
              const color = reader.colorAt(fx + dx, fy + dy, fz + dz);
              let at = 0;
              while (at < seen && (seenColor[at] !== color || seenKind[at] !== kind)) at++;
              if (at === seen) {
                seenColor[at] = color;
                seenKind[at] = kind;
                seenCount[at] = 0;
                seen++;
              }
              seenCount[at]!++;
            }
          }
        }
        const opaque = solid + emissive;
        const kind = opaque >= cutoff ? (emissive > 0 && emissive * 3 >= solid ? VOXEL_EMISSIVE : VOXEL_SOLID) : glass + opaque >= cutoff && glass > 0 ? VOXEL_GLASS : VOXEL_EMPTY;
        kinds[index] = kind;
        if (kind === VOXEL_EMPTY) continue;
        let best = -1;
        for (let at = 0; at < seen; at++) if (seenKind[at] === kind && (best < 0 || (seenCount[at] as number) > (seenCount[best] as number))) best = at;
        colors[index] = best < 0 ? 0 : (seenColor[best] as number);
      }
    }
  }
  return { width, height, depth, origin, own: [PAD, PAD, PAD, PAD + last[0] - first[0], PAD + last[1] - first[1], PAD + last[2] - first[2]], kinds, colors };
}

function toneReader(samples: Samples): (index: number) => readonly [number, number, number] {
  const { width, height, depth, kinds, colors } = samples;
  const cache = new Float32Array(kinds.length * 3);
  const known = new Uint8Array(kinds.length);
  let lastHex = -1;
  let lastLinear: readonly [number, number, number] = [0, 0, 0];
  const linearOf = (hex: number): readonly [number, number, number] => {
    if (hex !== lastHex) {
      lastHex = hex;
      lastLinear = linearColor(hex);
    }
    return lastLinear;
  };
  return (index) => {
    if (!known[index]) {
      known[index] = 1;
      const kind = kinds[index] as number;
      const color = colors[index] as number;
      if (kind === VOXEL_EMISSIVE) {
        const [r, g, b] = linearColor(color);
        cache[index * 3] = r;
        cache[index * 3 + 1] = g;
        cache[index * 3 + 2] = b;
      } else {
        const x = index % width;
        const z = Math.floor(index / width) % depth;
        const y = Math.floor(index / (width * depth));
        const red = (color >> 16) & 255;
        const green = (color >> 8) & 255;
        const blue = color & 255;
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          if (y + dy < 0 || y + dy >= height) continue;
          for (let dz = -1; dz <= 1; dz++) {
            if (z + dz < 0 || z + dz >= depth) continue;
            for (let dx = -1; dx <= 1; dx++) {
              if (x + dx < 0 || x + dx >= width) continue;
              const near = ((y + dy) * depth + z + dz) * width + x + dx;
              if (kinds[near] !== kind) continue;
              const other = colors[near] as number;
              const nr = (other >> 16) & 255;
              const ng = (other >> 8) & 255;
              const nb = other & 255;
              if (Math.abs(nr - red) > TONE_SPREAD || Math.abs(ng - green) > TONE_SPREAD || Math.abs(nb - blue) > TONE_SPREAD) continue;
              const [lr, lg, lb] = linearOf(other);
              r += lr;
              g += lg;
              b += lb;
              count++;
            }
          }
        }
        cache[index * 3] = r / count;
        cache[index * 3 + 1] = g / count;
        cache[index * 3 + 2] = b / count;
      }
    }
    return [cache[index * 3] as number, cache[index * 3 + 1] as number, cache[index * 3 + 2] as number];
  };
}

function blur(values: Float32Array, width: number, height: number, depth: number): Float32Array {
  const strides = [1, width, width * depth] as const;
  const sizes = [width, depth, height] as const;
  let from = values;
  for (let pass = 0; pass < 3; pass++) {
    const to = new Float32Array(from.length);
    const stride = strides[pass] as number;
    const size = sizes[pass] as number;
    for (let index = 0; index < from.length; index++) {
      const along = Math.floor(index / stride) % size;
      const before = along > 0 ? (from[index - stride] as number) : 0;
      const after = along < size - 1 ? (from[index + stride] as number) : 0;
      to[index] = (before + (from[index] as number) + after) / 3;
    }
    from = to;
  }
  return from;
}

const AXES = [
  [0, 1, 2],
  [1, 2, 0],
  [2, 0, 1],
] as const;

function surface(samples: Samples, occupied: Uint8Array, options: MeshOptions, factor: number, smoothing: number, toneOf: (index: number) => readonly [number, number, number]): void {
  const { width, height, depth, origin, own, kinds } = samples;
  const density = blur(Float32Array.from(occupied), width, height, depth);
  const cellWidth = width - 1;
  const cellDepth = depth - 1;
  const cellCount = cellWidth * (height - 1) * cellDepth;
  const state = new Uint8Array(cellCount);
  const vertex = new Float32Array(cellCount * 4);
  const sampleIndex = (x: number, y: number, z: number): number => (y * depth + z) * width + x;
  const scale = factor * options.voxelSize;
  const cellVertex = (cx: number, cy: number, cz: number): number => {
    const cell = (cy * cellDepth + cz) * cellWidth + cx;
    if (state[cell] !== 0) return cell;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let crossings = 0;
    let filled = 0;
    for (let corner = 0; corner < 8; corner++) filled += occupied[sampleIndex(cx + (corner & 1), cy + ((corner >> 2) & 1), cz + ((corner >> 1) & 1))] as number;
    for (let axis = 0; axis < 3; axis++) {
      for (let edge = 0; edge < 4; edge++) {
        const low: [number, number, number] = [cx, cy, cz];
        const u = (axis + 1) % 3;
        const v = (axis + 2) % 3;
        low[u]! += edge & 1;
        low[v]! += (edge >> 1) & 1;
        const high: [number, number, number] = [low[0], low[1], low[2]];
        high[axis]! += 1;
        const a = sampleIndex(low[0], low[1], low[2]);
        const b = sampleIndex(high[0], high[1], high[2]);
        if (occupied[a] === occupied[b]) continue;
        const da = density[a] as number;
        const db = density[b] as number;
        const span = da - db;
        const exact = Math.abs(span) < 0.01 ? 0.5 : Math.min(0.8, Math.max(0.2, (da - 0.5) / span));
        const t = 0.5 + smoothing * (exact - 0.5);
        const point: [number, number, number] = [low[0] + 0.5, low[1] + 0.5, low[2] + 0.5];
        point[axis]! += t;
        sx += point[0];
        sy += point[1];
        sz += point[2];
        crossings++;
      }
    }
    vertex[cell * 4] = sx / crossings;
    vertex[cell * 4 + 1] = sy / crossings;
    vertex[cell * 4 + 2] = sz / crossings;
    vertex[cell * 4 + 3] = SHADES[filled] as number;
    state[cell] = 1;
    return cell;
  };
  const corners = [0, 0, 0, 0];
  const positions = new Float32Array(12);
  const step: [number, number, number] = [0, 0, 0];
  for (let y = own[1]; y < own[4]; y++) {
    for (let z = own[2]; z < own[5]; z++) {
      for (let x = own[0]; x < own[3]; x++) {
        const index = sampleIndex(x, y, z);
        if (!occupied[index]) continue;
        const kind = kinds[index] as number;
        const buffer = kind === VOXEL_EMISSIVE ? buffers.emissive : kind === VOXEL_GLASS ? buffers.glass : buffers.solid;
        let tone: readonly [number, number, number] | null = null;
        const at: [number, number, number] = [x, y, z];
        for (const [axis, u, v] of AXES) {
          for (const sign of [1, -1]) {
            if (sign < 0 && axis === 1 && options.skipDown) continue;
            step[0] = 0;
            step[1] = 0;
            step[2] = 0;
            step[axis] = sign;
            if (occupied[sampleIndex(x + step[0], y + step[1], z + step[2])]) continue;
            const cell: [number, number, number] = [at[0], at[1], at[2]];
            if (sign < 0) cell[axis]! -= 1;
            for (let corner = 0; corner < 4; corner++) {
              const offset: [number, number, number] = [cell[0], cell[1], cell[2]];
              offset[u]! += corner === 1 || corner === 2 ? 0 : -1;
              offset[v]! += corner >= 2 ? 0 : -1;
              corners[corner] = cellVertex(offset[0], offset[1], offset[2]);
            }
            for (let corner = 0; corner < 4; corner++) {
              const cellAt = corners[corner] as number;
              positions[corner * 3] = origin[0] + (vertex[cellAt * 4] as number);
              positions[corner * 3 + 1] = origin[1] + (vertex[cellAt * 4 + 1] as number);
              positions[corner * 3 + 2] = origin[2] + (vertex[cellAt * 4 + 2] as number);
            }
            const ax = positions[6]! - positions[0]!;
            const ay = positions[7]! - positions[1]!;
            const az = positions[8]! - positions[2]!;
            const bx = positions[9]! - positions[3]!;
            const by = positions[10]! - positions[4]!;
            const bz = positions[11]! - positions[5]!;
            let nx = ay * bz - az * by;
            let ny = az * bx - ax * bz;
            let nz = ax * by - ay * bx;
            const flip = nx * step[0] + ny * step[1] + nz * step[2] < 0;
            if (flip) {
              nx = -nx;
              ny = -ny;
              nz = -nz;
            }
            const length = Math.hypot(nx, ny, nz) || 1;
            tone ??= toneOf(index);
            const base = buffer.vertexCount;
            for (let corner = 0; corner < 4; corner++) {
              const source = flip ? (4 - corner) % 4 : corner;
              const cellAt = corners[source] as number;
              buffer.positions.push3(options.origin[0] + positions[source * 3]! * scale, options.origin[1] + positions[source * 3 + 1]! * scale, options.origin[2] + positions[source * 3 + 2]! * scale);
              buffer.normals.push3(nx / length, ny / length, nz / length);
              const shade = kind === VOXEL_EMISSIVE ? 1 : (vertex[cellAt * 4 + 3] as number);
              buffer.colors.push3(tone[0] * shade, tone[1] * shade, tone[2] * shade);
            }
            buffer.vertexCount += 4;
            const diagonalA = ax * ax + ay * ay + az * az;
            const diagonalB = bx * bx + by * by + bz * bz;
            if (diagonalA <= diagonalB) buffer.indices.push6(base, base + 1, base + 2, base, base + 2, base + 3);
            else buffer.indices.push6(base + 1, base + 2, base + 3, base + 1, base + 3, base);
          }
        }
      }
    }
  }
}

const BLOCK = 16;

function regionsOf(bounds: VoxelBounds, factor: number, cells: ArrayLike<number> | undefined): readonly VoxelBounds[] {
  if (!cells || factor !== 1) return [bounds];
  const blocks = new Set<number>();
  const [minX, minY, minZ] = bounds.min;
  const across = Math.ceil((bounds.max[0] - minX) / BLOCK);
  const deep = Math.ceil((bounds.max[2] - minZ) / BLOCK);
  for (let at = 0; at + 2 < cells.length; at += 3) {
    const bx = Math.floor(((cells[at] as number) - minX) / BLOCK);
    const by = Math.floor(((cells[at + 1] as number) - minY) / BLOCK);
    const bz = Math.floor(((cells[at + 2] as number) - minZ) / BLOCK);
    blocks.add((by * deep + bz) * across + bx);
  }
  const whole = (bounds.max[0] - minX + 2 * PAD) * (bounds.max[1] - minY + 2 * PAD) * (bounds.max[2] - minZ + 2 * PAD);
  if (blocks.size * (BLOCK + 2 * PAD) ** 3 >= whole) return [bounds];
  return [...blocks].sort((a, b) => a - b).map((block) => {
    const bx = block % across;
    const bz = Math.floor(block / across) % deep;
    const by = Math.floor(block / (across * deep));
    const low: [number, number, number] = [minX + bx * BLOCK, minY + by * BLOCK, minZ + bz * BLOCK];
    return { min: low, max: [Math.min(bounds.max[0], low[0] + BLOCK), Math.min(bounds.max[1], low[1] + BLOCK), Math.min(bounds.max[2], low[2] + BLOCK)] };
  });
}

function meshRegion(source: VoxelSource | VoxelGrid, bounds: VoxelBounds, options: MeshOptions, factor: number, smoothing: number): void {
  const samples = sampleVolume(source, bounds, options, factor);
  const opaque = new Uint8Array(samples.kinds.length);
  const glass = new Uint8Array(samples.kinds.length);
  let anyGlass = false;
  let anyOpaque = false;
  for (let index = 0; index < samples.kinds.length; index++) {
    const kind = samples.kinds[index];
    if (kind === VOXEL_SOLID || kind === VOXEL_EMISSIVE) {
      opaque[index] = 1;
      anyOpaque = true;
    } else if (kind === VOXEL_GLASS) {
      glass[index] = 1;
      anyGlass = true;
    }
  }
  const toneOf = toneReader(samples);
  if (anyOpaque) surface(samples, opaque, options, factor, smoothing, toneOf);
  if (anyGlass) surface(samples, glass, options, factor, smoothing, toneOf);
}

export function meshFacets(source: VoxelSource | VoxelGrid, bounds: VoxelBounds, options: MeshOptions, cells?: ArrayLike<number>): VoxelMeshes {
  buffers.solid.reset();
  buffers.emissive.reset();
  buffers.glass.reset();
  const factor = options.facet ?? 1;
  const smoothing = options.smoothing ?? DEFAULT_SMOOTHING;
  for (const region of regionsOf(bounds, factor, cells)) meshRegion(source, region, options, factor, smoothing);
  return { solid: buffers.solid.toGeometry(), emissive: buffers.emissive.toGeometry(), glass: buffers.glass.toGeometry() };
}
