import { microNode, type MicroKind, type MicroSet } from './microAssets.ts';
import { EMPTY, INTERIOR, MATERIAL_SHIFT, packColour, packNormal, type VoxelDag } from './voxelDag.ts';

export const COVER_EMPTY = 0;
export const COVER_FULL = 1;
export const COVER_MIXED = 2;

export const MATERIALS = {
  soil: 1,
  grass: 2,
  sand: 3,
  rock: 4,
  bark: 5,
  leaf: 6,
  stone: 7,
  petal: 8,
  moss: 9,
  meadow: 10,
} as const;

export type MaterialName = keyof typeof MATERIALS;

export const MICRO_OF: Readonly<Record<MaterialName, MicroKind>> = {
  soil: 'grains',
  grass: 'blades',
  sand: 'grains',
  rock: 'facets',
  bark: 'fibres',
  leaf: 'leaves',
  stone: 'facets',
  petal: 'leaves',
  moss: 'blades',
  meadow: 'blades',
};

export interface Paint {
  r: number;
  g: number;
  b: number;
  ao: number;
  nx: number;
  ny: number;
  nz: number;
  material: MaterialName;
  fill: number;
  variant: number;
}

export function blankPaint(): Paint {
  return { r: 0, g: 0, b: 0, ao: 1, nx: 0, ny: 1, nz: 0, material: 'soil', fill: 1, variant: 0 };
}

export interface Shape {
  cover(x: number, y: number, z: number, size: number): number;
  surface(x: number, y: number, z: number, size: number, out: Paint): boolean;
  interior(x: number, y: number, z: number, size: number, out: Paint): void;
}

export function buildShape(dag: VoxelDag, shape: Shape, size: number, levels: number, micro: MicroSet): number {
  const paint = blankPaint();
  const voxel = size / 2 ** levels;
  const finish = (flags: number, fill: number, variant: number) => {
    const material = MATERIALS[paint.material];
    return dag.portal(
      microNode(micro, MICRO_OF[paint.material], variant, fill),
      flags | (material << MATERIAL_SHIFT),
      packColour(paint.r, paint.g, paint.b, paint.ao * 255),
      packNormal(paint.nx, paint.ny, paint.nz),
    );
  };
  const build = (x: number, y: number, z: number, cell: number): number => {
    const cover = shape.cover(x, y, z, cell);
    if (cover === COVER_EMPTY) return EMPTY;
    if (cover === COVER_FULL) {
      shape.interior(x + cell / 2, y + cell / 2, z + cell / 2, cell, paint);
      return finish(INTERIOR, 1, 0);
    }
    if (cell <= voxel * 1.0001) {
      if (!shape.surface(x + cell / 2, y + cell / 2, z + cell / 2, cell, paint)) return EMPTY;
      return finish(0, paint.fill, paint.variant);
    }
    const half = cell / 2;
    const children = new Array<number>(8);
    for (let octant = 0; octant < 8; octant++) {
      children[octant] = build(x + (octant & 1) * half, y + ((octant >> 1) & 1) * half, z + ((octant >> 2) & 1) * half, half);
    }
    return dag.node(children);
  };
  return build(0, 0, 0, size);
}

export function shifted(shape: Shape, dx: number, dy: number, dz: number): Shape {
  return {
    cover: (x, y, z, size) => shape.cover(x + dx, y + dy, z + dz, size),
    surface: (x, y, z, size, out) => shape.surface(x + dx, y + dy, z + dz, size, out),
    interior: (x, y, z, size, out) => shape.interior(x + dx, y + dy, z + dz, size, out),
  };
}

export interface Solid {
  readonly lipschitz: number;
  distance(x: number, y: number, z: number): number;
  paint(x: number, y: number, z: number, out: Paint, interior: boolean): void;
}

const AO_STEPS = [0.15, 0.4, 0.8, 1.4];
const HALF_DIAGONAL = Math.sqrt(3);

const LATTICE = 4096;

function latticeKey(x: number, y: number, z: number, size: number): number {
  const ix = Math.round((x / size) * 2) + LATTICE;
  const iy = Math.round((y / size) * 2) + LATTICE;
  const iz = Math.round((z / size) * 2) + LATTICE;
  return (ix * LATTICE * 2 + iy) * LATTICE * 2 + iz;
}

export function solidShape(solid: Solid): Shape {
  const samples = new Map<number, Paint | null>();
  const sample = (x: number, y: number, z: number, size: number): Paint | null => {
    if (solid.distance(x, y, z) > 0) return null;
    const out = blankPaint();
    const eps = size * 0.5;
    const a = solid.distance(x + eps, y - eps, z - eps);
    const b = solid.distance(x - eps, y - eps, z + eps);
    const c = solid.distance(x - eps, y + eps, z - eps);
    const d = solid.distance(x + eps, y + eps, z + eps);
    const gx = a - b - c + d;
    const gy = -a - b + c + d;
    const gz = -a + b - c + d;
    const length = Math.hypot(gx, gy, gz) || 1;
    out.nx = gx / length;
    out.ny = gy / length;
    out.nz = gz / length;
    let occlusion = 0;
    for (let i = 0; i < AO_STEPS.length; i++) {
      const reach = AO_STEPS[i]!;
      const open = solid.distance(x + out.nx * reach, y + out.ny * reach, z + out.nz * reach);
      occlusion += Math.max(0, (reach - open) / reach) / (i + 1.5);
    }
    out.ao = Math.max(0.3, Math.min(1, 1 - occlusion * 0.55));
    solid.paint(x, y, z, out, false);
    return out;
  };
  return {
    cover(x, y, z, size) {
      const half = size / 2;
      const d = solid.distance(x + half, y + half, z + half);
      const reach = half * HALF_DIAGONAL * solid.lipschitz;
      if (d > reach) return COVER_EMPTY;
      if (d < -reach) return COVER_FULL;
      return COVER_MIXED;
    },
    surface(x, y, z, size, out) {
      const key = latticeKey(x, y, z, size);
      let found = samples.get(key);
      if (found === undefined) {
        found = sample(x, y, z, size);
        samples.set(key, found);
      }
      if (!found) return false;
      Object.assign(out, found);
      return true;
    },
    interior(x, y, z, _size, out) {
      out.nx = 0;
      out.ny = 1;
      out.nz = 0;
      out.ao = 0.5;
      solid.paint(x, y, z, out, true);
    },
  };
}

export type Vec3 = readonly [number, number, number];

export function sphere(x: number, y: number, z: number, cx: number, cy: number, cz: number, radius: number): number {
  return Math.hypot(x - cx, y - cy, z - cz) - radius;
}

export function capsule(x: number, y: number, z: number, a: Vec3, b: Vec3, ra: number, rb: number): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const apx = x - a[0];
  const apy = y - a[1];
  const apz = z - a[2];
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / (abx * abx + aby * aby + abz * abz)));
  return Math.hypot(apx - abx * t, apy - aby * t, apz - abz * t) - (ra + (rb - ra) * t);
}

export function roundBox(x: number, y: number, z: number, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, round: number): number {
  const qx = Math.abs(x - cx) - hx + round;
  const qy = Math.abs(y - cy) - hy + round;
  const qz = Math.abs(z - cz) - hz + round;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  return outside + Math.min(Math.max(qx, qy, qz), 0) - round;
}

export function smoothMin(a: number, b: number, k: number): number {
  if (a === Infinity) return b;
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
}

export function cone(x: number, y: number, z: number, cx: number, baseY: number, cz: number, radius: number, height: number): number {
  const q = Math.hypot(x - cx, z - cz);
  const h = y - baseY;
  const side = (q * height + radius * (h - height)) / Math.hypot(height, radius);
  return Math.max(side, -h, h - height);
}
