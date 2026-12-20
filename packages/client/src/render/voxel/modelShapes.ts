import { noise3 } from './palette.ts';

export type Point3 = readonly [number, number, number];

export type ModelShape =
  | { readonly type: 'box'; readonly min: Point3; readonly max: Point3 }
  | { readonly type: 'cylinder'; readonly x: number; readonly z: number; readonly radius: number; readonly bottom: number; readonly top: number }
  | { readonly type: 'ellipsoid'; readonly centre: Point3; readonly radii: Point3; readonly floor: number; readonly lumps?: { readonly salt: number; readonly amount: number } }
  | { readonly type: 'capsule'; readonly from: Point3; readonly to: Point3; readonly radius: number };

export const HARD_ROUNDING = 0.3;

export function shapeBounds(shape: ModelShape): { readonly min: Point3; readonly max: Point3 } {
  if (shape.type === 'box') return shape;
  if (shape.type === 'cylinder') return { min: [shape.x - shape.radius, shape.bottom, shape.z - shape.radius], max: [shape.x + shape.radius, shape.top, shape.z + shape.radius] };
  if (shape.type === 'ellipsoid') {
    const [x, y, z] = shape.centre;
    const grow = shape.lumps ? Math.sqrt(1 + 0.5 * Math.abs(shape.lumps.amount)) : 1;
    const [rx, ry, rz] = shape.radii.map((radius) => radius * grow) as unknown as Point3;
    return { min: [x - rx, Math.max(y - ry, shape.floor), z - rz], max: [x + rx, y + ry, z + rz] };
  }
  const { from, to, radius } = shape;
  return { min: [Math.min(from[0], to[0]) - radius, Math.min(from[1], to[1]) - radius, Math.min(from[2], to[2]) - radius], max: [Math.max(from[0], to[0]) + radius, Math.max(from[1], to[1]) + radius, Math.max(from[2], to[2]) + radius] };
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

export function lumpAt(x: number, y: number, z: number, salt: number): number {
  const ux = (x - 1) / 2;
  const uy = (y - 1) / 2;
  const uz = (z - 1) / 2;
  const x0 = Math.floor(ux);
  const y0 = Math.floor(uy);
  const z0 = Math.floor(uz);
  const tx = smooth(ux - x0);
  const ty = smooth(uy - y0);
  const tz = smooth(uz - z0);
  let sum = 0;
  for (let k = 0; k < 2; k++) {
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 2; i++) sum += noise3(x0 + i, y0 + j, z0 + k, salt) * (i ? tx : 1 - tx) * (j ? ty : 1 - ty) * (k ? tz : 1 - tz);
    }
  }
  return sum - 0.5;
}

export function roundedBoxDistance(x: number, y: number, z: number, min: Point3, max: Point3, rounding: number): number {
  const hx = (max[0] - min[0]) / 2;
  const hy = (max[1] - min[1]) / 2;
  const hz = (max[2] - min[2]) / 2;
  const r = Math.min(rounding, hx * 0.9, hy * 0.9, hz * 0.9);
  const qx = Math.abs(x - min[0] - hx) - hx + r;
  const qy = Math.abs(y - min[1] - hy) - hy + r;
  const qz = Math.abs(z - min[2] - hz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

export function shapeDistance(shape: ModelShape, x: number, y: number, z: number, rounding = HARD_ROUNDING): number {
  if (shape.type === 'box') return roundedBoxDistance(x, y, z, shape.min, shape.max, rounding);
  if (shape.type === 'cylinder') {
    const half = (shape.top - shape.bottom) / 2;
    const r = Math.min(rounding, shape.radius * 0.9, half * 0.9);
    const across = Math.hypot(x - shape.x, z - shape.z) - shape.radius + r;
    const along = Math.abs(y - shape.bottom - half) - half + r;
    return Math.min(Math.max(across, along), 0) + Math.hypot(Math.max(across, 0), Math.max(along, 0)) - r;
  }
  if (shape.type === 'ellipsoid') {
    const px = (x - shape.centre[0]) / shape.radii[0];
    const py = (y - shape.centre[1]) / shape.radii[1];
    const pz = (z - shape.centre[2]) / shape.radii[2];
    const k0 = Math.hypot(px, py, pz);
    const k1 = Math.hypot(px / shape.radii[0], py / shape.radii[1], pz / shape.radii[2]);
    const reach = shape.lumps ? Math.sqrt(Math.max(0.1, 1 + lumpAt(x, y, z, shape.lumps.salt) * shape.lumps.amount)) : 1;
    const round = k1 > 1e-6 ? (k0 * (k0 - reach)) / k1 : -Math.min(...shape.radii);
    return Math.max(round, shape.floor - y);
  }
  const { from, to, radius } = shape;
  const ax = to[0] - from[0];
  const ay = to[1] - from[1];
  const az = to[2] - from[2];
  const length = ax * ax + ay * ay + az * az;
  const t = length > 0 ? Math.min(1, Math.max(0, ((x - from[0]) * ax + (y - from[1]) * ay + (z - from[2]) * az) / length)) : 0;
  return Math.hypot(x - from[0] - ax * t, y - from[1] - ay * t, z - from[2] - az * t) - radius;
}

export function smoothMin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}
