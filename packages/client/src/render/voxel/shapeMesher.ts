import { GeometryBuffer, linearColor } from './geometryBuffer.ts';
import { roundedBoxDistance, shapeBounds, shapeDistance, smoothMin, type ModelShape, type Point3 } from './modelShapes.ts';
import { VOXEL_EMISSIVE, VOXEL_EMPTY, VOXEL_GLASS, type VoxelBounds, type VoxelKind } from './voxelKinds.ts';
import type { VoxelMeshes } from './voxelMesher.ts';

export interface ShapedSource {
  readonly shapes: readonly ModelShape[];
  readonly rounding: number;
  readonly bounds: VoxelBounds | null;
  cells(): readonly { readonly x: number; readonly y: number; readonly z: number; readonly color: number; readonly kind: VoxelKind }[];
}

const SUBDIVISIONS = 2;
const MARGIN = 2;
const BLOCK = 4;
const FAR = 8;
const CARVE = 0.2;
const ADD_REACH = 0.3;
const CARVE_REACH = 0.25;
const TONE_SPREAD = 28;
const OCCLUSION_STEPS = [0.6, 1.6] as const;
const OCCLUSION_FLOOR = 0.45;
const GRADIENT_STEP = 0.05;
const PROJECTIONS = 2;
const NEIGHBOURS = [-1, 0, 1] as const;
const buffers = { solid: new GeometryBuffer(), emissive: new GeometryBuffer(), glass: new GeometryBuffer() };

export function meshShapes(source: ShapedSource, voxelSize: number, pivot: Point3 = [0, 0, 0], grounded = false): VoxelMeshes {
  buffers.solid.reset();
  buffers.emissive.reset();
  buffers.glass.reset();
  const bounds = source.bounds;
  if (!bounds) return { solid: null, emissive: null, glass: null };
  const rounding = source.rounding;
  const join = Math.max(0.35, rounding);
  const voxelRounding = Math.min(0.45, rounding);
  const ox = bounds.min[0] - MARGIN;
  const oy = bounds.min[1] - MARGIN;
  const oz = bounds.min[2] - MARGIN;
  const width = bounds.max[0] - bounds.min[0] + 2 * MARGIN;
  const height = bounds.max[1] - bounds.min[1] + 2 * MARGIN;
  const depth = bounds.max[2] - bounds.min[2] + 2 * MARGIN;
  const count = width * height * depth;
  const kinds = new Uint8Array(count);
  const colors = new Int32Array(count);
  const at = (lx: number, ly: number, lz: number): number => (lx < 0 || ly < 0 || lz < 0 || lx >= width || ly >= height || lz >= depth ? -1 : (ly * depth + lz) * width + lx);
  for (const cell of source.cells()) {
    const index = at(cell.x - ox, cell.y - oy, cell.z - oz);
    kinds[index] = cell.kind;
    colors[index] = cell.color;
  }
  const solidAt = (lx: number, ly: number, lz: number): boolean => {
    const index = at(lx, ly, lz);
    return index >= 0 && kinds[index] !== VOXEL_EMPTY;
  };

  const blocksX = Math.ceil(width / BLOCK);
  const blocksY = Math.ceil(height / BLOCK);
  const blocksZ = Math.ceil(depth / BLOCK);
  const blocks: number[][] = Array.from({ length: blocksX * blocksY * blocksZ }, () => []);
  source.shapes.forEach((shape, index) => {
    const { min, max } = shapeBounds(shape);
    const from = [Math.floor((min[0] - ox - 1) / BLOCK), Math.floor((min[1] - oy - 1) / BLOCK), Math.floor((min[2] - oz - 1) / BLOCK)];
    const to = [Math.floor((max[0] - ox + 1) / BLOCK), Math.floor((max[1] - oy + 1) / BLOCK), Math.floor((max[2] - oz + 1) / BLOCK)];
    for (let by = Math.max(0, from[1]!); by <= Math.min(blocksY - 1, to[1]!); by++) {
      for (let bz = Math.max(0, from[2]!); bz <= Math.min(blocksZ - 1, to[2]!); bz++) {
        for (let bx = Math.max(0, from[0]!); bx <= Math.min(blocksX - 1, to[0]!); bx++) blocks[(by * blocksZ + bz) * blocksX + bx]!.push(index);
      }
    }
  });
  const shapeField = (x: number, y: number, z: number): number => {
    const bx = Math.floor((x - ox) / BLOCK);
    const by = Math.floor((y - oy) / BLOCK);
    const bz = Math.floor((z - oz) / BLOCK);
    if (bx < 0 || by < 0 || bz < 0 || bx >= blocksX || by >= blocksY || bz >= blocksZ) return FAR;
    let distance = FAR;
    for (const index of blocks[(by * blocksZ + bz) * blocksX + bx]!) distance = smoothMin(distance, shapeDistance(source.shapes[index]!, x, y, z, rounding), join);
    return distance;
  };

  const extra = new Uint8Array(count);
  const hole = new Uint8Array(count);
  for (let ly = 0; ly < height; ly++) {
    for (let lz = 0; lz < depth; lz++) {
      for (let lx = 0; lx < width; lx++) {
        const index = (ly * depth + lz) * width + lx;
        const inside = shapeField(ox + lx + 0.5, oy + ly + 0.5, oz + lz + 0.5);
        if (kinds[index] !== VOXEL_EMPTY) extra[index] = inside > ADD_REACH ? 1 : 0;
        else hole[index] = inside < -CARVE_REACH ? 1 : 0;
      }
    }
  }

  const field = (x: number, y: number, z: number): number => {
    let distance = shapeField(x, y, z);
    const vx = Math.floor(x);
    const vy = Math.floor(y);
    const vz = Math.floor(z);
    for (const dy of NEIGHBOURS) {
      for (const dz of NEIGHBOURS) {
        for (const dx of NEIGHBOURS) {
          const index = at(vx + dx - ox, vy + dy - oy, vz + dz - oz);
          if (index >= 0 && extra[index]) distance = smoothMin(distance, roundedBoxDistance(x, y, z, [vx + dx, vy + dy, vz + dz], [vx + dx + 1, vy + dy + 1, vz + dz + 1], voxelRounding), join);
        }
      }
    }
    for (const dy of NEIGHBOURS) {
      for (const dz of NEIGHBOURS) {
        for (const dx of NEIGHBOURS) {
          const index = at(vx + dx - ox, vy + dy - oy, vz + dz - oz);
          if (index >= 0 && hole[index]) distance = -smoothMin(-distance, roundedBoxDistance(x, y, z, [vx + dx, vy + dy, vz + dz], [vx + dx + 1, vy + dy + 1, vz + dz + 1], 0), CARVE);
        }
      }
    }
    return distance;
  };

  const band = new Uint8Array(count);
  for (let ly = 0; ly < height; ly++) {
    for (let lz = 0; lz < depth; lz++) {
      for (let lx = 0; lx < width; lx++) {
        const index = (ly * depth + lz) * width + lx;
        const solid = kinds[index] !== VOXEL_EMPTY;
        const edge = hole[index] === 1 || (solid && (!solidAt(lx + 1, ly, lz) || !solidAt(lx - 1, ly, lz) || !solidAt(lx, ly + 1, lz) || !solidAt(lx, ly - 1, lz) || !solidAt(lx, ly, lz + 1) || !solidAt(lx, ly, lz - 1)));
        if (!edge) continue;
        for (const dy of NEIGHBOURS) {
          for (const dz of NEIGHBOURS) {
            for (const dx of NEIGHBOURS) {
              const near = at(lx + dx, ly + dy, lz + dz);
              if (near >= 0) band[near] = 1;
            }
          }
        }
      }
    }
  }

  const step = 1 / SUBDIVISIONS;
  const nx = width * SUBDIVISIONS + 1;
  const ny = height * SUBDIVISIONS + 1;
  const nz = depth * SUBDIVISIONS + 1;
  const values = new Float32Array(nx * ny * nz);
  for (let j = 0; j < ny; j++) {
    const ly = Math.min(height - 1, Math.floor(j / SUBDIVISIONS));
    for (let k = 0; k < nz; k++) {
      const lz = Math.min(depth - 1, Math.floor(k / SUBDIVISIONS));
      for (let i = 0; i < nx; i++) {
        const lx = Math.min(width - 1, Math.floor(i / SUBDIVISIONS));
        const index = (ly * depth + lz) * width + lx;
        const point = (j * nz + k) * nx + i;
        if (band[index]) values[point] = field(ox + i * step, oy + j * step, oz + k * step);
        else values[point] = kinds[index] !== VOXEL_EMPTY ? -1 : 1;
      }
    }
  }

  const gradient = (x: number, y: number, z: number): [number, number, number] => {
    const gx = field(x + GRADIENT_STEP, y, z) - field(x - GRADIENT_STEP, y, z);
    const gy = field(x, y + GRADIENT_STEP, z) - field(x, y - GRADIENT_STEP, z);
    const gz = field(x, y, z + GRADIENT_STEP) - field(x, y, z - GRADIENT_STEP);
    const length = Math.hypot(gx, gy, gz) || 1;
    return [gx / length, gy / length, gz / length];
  };

  const cx = nx - 1;
  const cy = ny - 1;
  const cz = nz - 1;
  const vertexOf = new Int32Array(cx * cy * cz).fill(-1);
  const points: number[] = [];
  const normals: number[] = [];
  const shades: number[] = [];
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((corner) => [corner & 1, (corner >> 1) & 1, (corner >> 2) & 1] as const);
  const edges = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ] as const;
  const sample = (i: number, j: number, k: number): number => values[(j * nz + k) * nx + i] as number;
  const corner = new Float64Array(8);
  for (let j = 0; j < cy; j++) {
    for (let k = 0; k < cz; k++) {
      for (let i = 0; i < cx; i++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          const [di, dj, dk] = corners[c]!;
          corner[c] = sample(i + di, j + dj, k + dk);
          if (corner[c]! < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;
        let px = 0;
        let py = 0;
        let pz = 0;
        let crossings = 0;
        for (const [a, b] of edges) {
          const va = corner[a]!;
          const vb = corner[b]!;
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          const [ai, aj, ak] = corners[a]!;
          const [bi, bj, bk] = corners[b]!;
          px += ai + (bi - ai) * t;
          py += aj + (bj - aj) * t;
          pz += ak + (bk - ak) * t;
          crossings++;
        }
        const minX = ox + i * step;
        const minY = oy + j * step;
        const minZ = oz + k * step;
        let x = minX + (px / crossings) * step;
        let y = minY + (py / crossings) * step;
        let z = minZ + (pz / crossings) * step;
        for (let pass = 0; pass < PROJECTIONS; pass++) {
          const distance = field(x, y, z);
          const [gx, gy, gz] = gradient(x, y, z);
          x = Math.min(minX + 1.5 * step, Math.max(minX - 0.5 * step, x - distance * gx));
          y = Math.min(minY + 1.5 * step, Math.max(minY - 0.5 * step, y - distance * gy));
          z = Math.min(minZ + 1.5 * step, Math.max(minZ - 0.5 * step, z - distance * gz));
        }
        const normal = gradient(x, y, z);
        let open = 0;
        for (const reach of OCCLUSION_STEPS) open += Math.min(1, Math.max(0, field(x + normal[0] * reach, y + normal[1] * reach, z + normal[2] * reach) / reach));
        vertexOf[(j * cz + k) * cx + i] = points.length / 3;
        points.push(x, y, z);
        normals.push(...normal);
        shades.push(OCCLUSION_FLOOR + (1 - OCCLUSION_FLOOR) * (open / OCCLUSION_STEPS.length));
      }
    }
  }

  const toneCache = new Map<number, readonly [number, number, number]>();
  const toneOf = (index: number): readonly [number, number, number] => {
    const cached = toneCache.get(index);
    if (cached) return cached;
    const own = colors[index]!;
    const kind = kinds[index]!;
    const lx = index % width;
    const lz = Math.floor(index / width) % depth;
    const ly = Math.floor(index / (width * depth));
    let r = 0;
    let g = 0;
    let b = 0;
    let found = 0;
    for (const dy of NEIGHBOURS) {
      for (const dz of NEIGHBOURS) {
        for (const dx of NEIGHBOURS) {
          const near = at(lx + dx, ly + dy, lz + dz);
          if (near < 0 || kinds[near] !== kind) continue;
          const other = colors[near]!;
          if (Math.abs(((other >> 16) & 255) - ((own >> 16) & 255)) > TONE_SPREAD || Math.abs(((other >> 8) & 255) - ((own >> 8) & 255)) > TONE_SPREAD || Math.abs((other & 255) - (own & 255)) > TONE_SPREAD) continue;
          const [lr, lg, lb] = linearColor(other);
          r += lr;
          g += lg;
          b += lb;
          found++;
        }
      }
    }
    const tone = [r / found, g / found, b / found] as const;
    toneCache.set(index, tone);
    return tone;
  };
  const voxelUnder = (x: number, y: number, z: number, normal: readonly [number, number, number]): number => {
    for (const depthIn of [0.35, 0.85, 1.35]) {
      const index = at(Math.floor(x - normal[0] * depthIn) - ox, Math.floor(y - normal[1] * depthIn) - oy, Math.floor(z - normal[2] * depthIn) - oz);
      if (index >= 0 && kinds[index] !== VOXEL_EMPTY) return index;
    }
    let best = -1;
    let bestDistance = Infinity;
    for (const dy of NEIGHBOURS) {
      for (const dz of NEIGHBOURS) {
        for (const dx of NEIGHBOURS) {
          const vx = Math.floor(x) + dx;
          const vy = Math.floor(y) + dy;
          const vz = Math.floor(z) + dz;
          const index = at(vx - ox, vy - oy, vz - oz);
          if (index < 0 || kinds[index] === VOXEL_EMPTY) continue;
          const distance = Math.hypot(vx + 0.5 - x, vy + 0.5 - y, vz + 0.5 - z);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        }
      }
    }
    return best;
  };

  const quad = (a: number, b: number, c: number, d: number): void => {
    const ids = [a, b, c, d];
    let mx = 0;
    let my = 0;
    let mz = 0;
    let nxSum = 0;
    let nySum = 0;
    let nzSum = 0;
    for (const id of ids) {
      mx += points[id * 3]!;
      my += points[id * 3 + 1]!;
      mz += points[id * 3 + 2]!;
      nxSum += normals[id * 3]!;
      nySum += normals[id * 3 + 1]!;
      nzSum += normals[id * 3 + 2]!;
    }
    const nLength = Math.hypot(nxSum, nySum, nzSum) || 1;
    const facing = [nxSum / nLength, nySum / nLength, nzSum / nLength] as const;
    mx /= 4;
    my /= 4;
    mz /= 4;
    if (grounded && my < 0.25 && facing[1] < -0.5) return;
    const voxel = voxelUnder(mx, my, mz, facing);
    if (voxel < 0) return;
    const kind = kinds[voxel];
    const buffer = kind === VOXEL_EMISSIVE ? buffers.emissive : kind === VOXEL_GLASS ? buffers.glass : buffers.solid;
    const [red, green, blue] = toneOf(voxel);
    const ux = points[b * 3]! - points[a * 3]!;
    const uy = points[b * 3 + 1]! - points[a * 3 + 1]!;
    const uz = points[b * 3 + 2]! - points[a * 3 + 2]!;
    const vx = points[c * 3]! - points[a * 3]!;
    const vy = points[c * 3 + 1]! - points[a * 3 + 1]!;
    const vz = points[c * 3 + 2]! - points[a * 3 + 2]!;
    const flipped = (uy * vz - uz * vy) * facing[0] + (uz * vx - ux * vz) * facing[1] + (ux * vy - uy * vx) * facing[2] < 0;
    const order = flipped ? [a, d, c, b] : ids;
    const base = buffer.vertexCount;
    for (const id of order) {
      buffer.positions.push3((points[id * 3]! - pivot[0]) * voxelSize, (points[id * 3 + 1]! - pivot[1]) * voxelSize, (points[id * 3 + 2]! - pivot[2]) * voxelSize);
      buffer.normals.push3(normals[id * 3]!, normals[id * 3 + 1]!, normals[id * 3 + 2]!);
      const shade = kind === VOXEL_EMISSIVE ? 1 : shades[id]!;
      buffer.colors.push3(red * shade, green * shade, blue * shade);
    }
    buffer.vertexCount += 4;
    const span = (p: number, q: number): number => Math.hypot(points[p * 3]! - points[q * 3]!, points[p * 3 + 1]! - points[q * 3 + 1]!, points[p * 3 + 2]! - points[q * 3 + 2]!);
    if (span(order[0]!, order[2]!) <= span(order[1]!, order[3]!)) buffer.indices.push6(base, base + 1, base + 2, base, base + 2, base + 3);
    else buffer.indices.push6(base + 1, base + 2, base + 3, base + 1, base + 3, base);
  };

  const cellAt = (i: number, j: number, k: number): number => (i < 0 || j < 0 || k < 0 || i >= cx || j >= cy || k >= cz ? -1 : vertexOf[(j * cz + k) * cx + i]!);
  for (let j = 0; j < ny; j++) {
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        const here = sample(i, j, k) < 0;
        if (i + 1 < nx && here !== sample(i + 1, j, k) < 0) {
          const ids = [cellAt(i, j - 1, k - 1), cellAt(i, j, k - 1), cellAt(i, j, k), cellAt(i, j - 1, k)];
          if (ids.every((id) => id >= 0)) quad(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
        }
        if (j + 1 < ny && here !== sample(i, j + 1, k) < 0) {
          const ids = [cellAt(i - 1, j, k - 1), cellAt(i, j, k - 1), cellAt(i, j, k), cellAt(i - 1, j, k)];
          if (ids.every((id) => id >= 0)) quad(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
        }
        if (k + 1 < nz && here !== sample(i, j, k + 1) < 0) {
          const ids = [cellAt(i - 1, j - 1, k), cellAt(i, j - 1, k), cellAt(i, j, k), cellAt(i - 1, j, k)];
          if (ids.every((id) => id >= 0)) quad(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
        }
      }
    }
  }
  return { solid: buffers.solid.toGeometry(), emissive: buffers.emissive.toGeometry(), glass: buffers.glass.toGeometry() };
}
