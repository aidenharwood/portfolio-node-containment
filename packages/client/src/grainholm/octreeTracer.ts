import { MASK_BITS, MATERIAL_SHIFT, popcount8, RELATIVE, RELATIVE_UNIT } from './voxelDag.ts';

export interface PointWorld {
  readonly words: Uint32Array;
  readonly root: number;
  readonly rootSize: number;
  readonly maxDepth: number;
}

export interface TraceOptions {
  readonly maxDistance: number;
  readonly lodPerDistance: number;
  readonly minCell: number;
  readonly maxSteps: number;
}

export interface TraceHit {
  readonly distance: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly node: number;
  readonly cell: number;
  readonly depth: number;
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly material: number;
  readonly steps: number;
}

export const DEFAULT_TRACE: TraceOptions = { maxDistance: 2000, lodPerDistance: 0, minCell: 0, maxSteps: 512 };

function childAt(words: Uint32Array, node: number, octant: number): number {
  const mask = words[node * 4]! & MASK_BITS;
  const rank = popcount8(mask & ((1 << octant) - 1));
  return words[words[node * 4 + 3]! * 4 + rank]!;
}

function safeDirection(value: number): number {
  return Math.abs(value) < 1e-7 ? (value < 0 ? -1e-7 : 1e-7) : value;
}

export function nudgeOf(world: PointWorld): number {
  return world.rootSize * 2 ** -world.maxDepth * 0.25;
}

export function traceRay(
  world: PointWorld,
  ox: number,
  oy: number,
  oz: number,
  directionX: number,
  directionY: number,
  directionZ: number,
  options: TraceOptions = DEFAULT_TRACE,
): TraceHit | null {
  const { words, rootSize, maxDepth } = world;
  const dx = safeDirection(directionX);
  const dy = safeDirection(directionY);
  const dz = safeDirection(directionZ);
  const ix = 1 / dx;
  const iy = 1 / dy;
  const iz = 1 / dz;
  const tx0 = (0 - ox) * ix;
  const tx1 = (rootSize - ox) * ix;
  const ty0 = (0 - oy) * iy;
  const ty1 = (rootSize - oy) * iy;
  const tz0 = (0 - oz) * iz;
  const tz1 = (rootSize - oz) * iz;
  const enter = Math.max(Math.min(tx0, tx1), Math.min(ty0, ty1), Math.min(tz0, tz1), 0);
  const exit = Math.min(Math.max(tx0, tx1), Math.max(ty0, ty1), Math.max(tz0, tz1), options.maxDistance);
  if (enter >= exit) return null;
  const nudge = nudgeOf(world);
  const limit = rootSize - nudge;
  let t = enter;
  let px = Math.min(Math.max(ox + dx * t, 0), limit);
  let py = Math.min(Math.max(oy + dy * t, 0), limit);
  let pz = Math.min(Math.max(oz + dz * t, 0), limit);
  const stack = new Array<number>(maxDepth + 1).fill(0);
  stack[0] = world.root;
  let depth = 0;
  let size = rootSize;
  let minX = 0;
  let minY = 0;
  let minZ = 0;
  let tintR = 255;
  let tintG = 255;
  let tintB = 255;
  let tintMaterial = 0;
  for (let step = 0; step < options.maxSteps; step++) {
    let node = stack[depth]!;
    let emptyX = 0;
    let emptyY = 0;
    let emptyZ = 0;
    let emptySize = 0;
    for (;;) {
      const flags = words[node * 4]!;
      const colour = words[node * 4 + 1]!;
      const relative = (flags & RELATIVE) !== 0;
      if (!relative) {
        tintR = colour & 0xff;
        tintG = (colour >>> 8) & 0xff;
        tintB = (colour >>> 16) & 0xff;
        tintMaterial = flags >>> MATERIAL_SHIFT;
      }
      const mask = flags & MASK_BITS;
      if (mask === 0 || depth >= maxDepth || size <= options.minCell || size < t * options.lodPerDistance) {
        const scale = relative ? 1 / RELATIVE_UNIT : 0;
        return {
          distance: t,
          x: px,
          y: py,
          z: pz,
          node,
          cell: size,
          depth,
          r: relative ? tintR * (colour & 0xff) * scale : colour & 0xff,
          g: relative ? tintG * ((colour >>> 8) & 0xff) * scale : (colour >>> 8) & 0xff,
          b: relative ? tintB * ((colour >>> 16) & 0xff) * scale : (colour >>> 16) & 0xff,
          material: tintMaterial,
          steps: step,
        };
      }
      const half = size / 2;
      const bx = px >= minX + half ? 1 : 0;
      const by = py >= minY + half ? 1 : 0;
      const bz = pz >= minZ + half ? 1 : 0;
      const octant = bx | (by << 1) | (bz << 2);
      const childX = minX + bx * half;
      const childY = minY + by * half;
      const childZ = minZ + bz * half;
      if ((mask & (1 << octant)) === 0) {
        emptyX = childX;
        emptyY = childY;
        emptyZ = childZ;
        emptySize = half;
        break;
      }
      node = childAt(words, node, octant);
      depth++;
      stack[depth] = node;
      size = half;
      minX = childX;
      minY = childY;
      minZ = childZ;
    }
    const farX = emptyX + (dx > 0 ? emptySize : 0);
    const farY = emptyY + (dy > 0 ? emptySize : 0);
    const farZ = emptyZ + (dz > 0 ? emptySize : 0);
    const tpx = (farX - ox) * ix;
    const tpy = (farY - oy) * iy;
    const tpz = (farZ - oz) * iz;
    const leave = Math.min(tpx, tpy, tpz);
    t = Math.max(t, leave);
    if (t >= exit) return null;
    px = ox + dx * t;
    py = oy + dy * t;
    pz = oz + dz * t;
    if (tpx === leave) px = farX + (dx > 0 ? nudge : -nudge);
    if (tpy === leave) py = farY + (dy > 0 ? nudge : -nudge);
    if (tpz === leave) pz = farZ + (dz > 0 ? nudge : -nudge);
    if (px < 0 || py < 0 || pz < 0 || px >= rootSize || py >= rootSize || pz >= rootSize) return null;
    while (depth > 0 && (px < minX || py < minY || pz < minZ || px >= minX + size || py >= minY + size || pz >= minZ + size)) {
      depth--;
      size *= 2;
      minX = Math.floor(minX / size) * size;
      minY = Math.floor(minY / size) * size;
      minZ = Math.floor(minZ / size) * size;
    }
  }
  return null;
}

export function isSolidAt(world: PointWorld, x: number, y: number, z: number, minCell: number): boolean {
  const { words, rootSize, maxDepth } = world;
  if (x < 0 || y < 0 || z < 0 || x >= rootSize || y >= rootSize || z >= rootSize) return false;
  let node = world.root;
  let size = rootSize;
  let minX = 0;
  let minY = 0;
  let minZ = 0;
  for (let depth = 0; ; depth++) {
    const mask = words[node * 4]! & MASK_BITS;
    if (mask === 0 || depth >= maxDepth || size <= minCell) return true;
    const half = size / 2;
    const bx = x >= minX + half ? 1 : 0;
    const by = y >= minY + half ? 1 : 0;
    const bz = z >= minZ + half ? 1 : 0;
    const octant = bx | (by << 1) | (bz << 2);
    if ((mask & (1 << octant)) === 0) return false;
    node = childAt(words, node, octant);
    size = half;
    minX += bx * half;
    minY += by * half;
    minZ += bz * half;
  }
}
