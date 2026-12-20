import { VOXEL_EMISSIVE, VOXEL_GLASS, VOXEL_SOLID } from '../voxel/voxelKinds.ts';

export const BRICK_LEVELS = 6;
export const BRICK_SIZE = 1 << BRICK_LEVELS;
export const NODE_ROW = 1024;
export const LEAF_KIND_SHIFT = 24;
export const LEAF_FACE_SHIFT = 26;
export const LEAF_FLAG_SHIFT = 26;
export const INNER_KIND_SHIFT = 8;
export const INNER_FLAG_SHIFT = 11;
export const INNER_POINTER_SHIFT = 13;
export const FLAG_CAST = 1;
export const FLAG_FADE = 2;

export const PASS_SOLID = 0;
export const PASS_EMISSIVE = 1;
export const PASS_GLASS = 2;
export const PASS_FADE = 3;
export const PASS_COUNT = 4;
export const BRICK_STRIDE = 4 + PASS_COUNT * 6;

const MAX_POINTER = 1 << (32 - INNER_POINTER_SHIFT);
const COORD = 1 << 15;

export interface PointSet {
  readonly bricks: Int32Array<ArrayBuffer>;
}

const LINEAR = Float32Array.from({ length: 256 }, (_, channel) => {
  const c = channel / 255;
  return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
});

const toSrgbByte = (linear: number): number => {
  const c = linear < 0.0031308 ? linear * 12.92 : 1.055 * Math.pow(linear, 0.41666) - 0.055;
  return Math.max(0, Math.min(255, Math.round(c * 255)));
};

const kindBit = (kind: number): number => (kind === VOXEL_SOLID ? 1 : kind === VOXEL_EMISSIVE ? 2 : kind === VOXEL_GLASS ? 4 : 0);

export class PointCollector {
  private readonly index = new Map<number, number>();
  readonly xs: number[] = [];
  readonly ys: number[] = [];
  readonly zs: number[] = [];
  readonly heads: number[] = [];
  readonly tails: number[] = [];

  get size(): number {
    return this.xs.length;
  }

  add(x: number, y: number, z: number, kind: number, color: number, faces: number, occluders: number, flags: number): void {
    const key = ((y + COORD) * 2 * COORD + (z + COORD)) * 2 * COORD + (x + COORD);
    const known = this.index.get(key);
    if (known !== undefined) {
      this.heads[known] = (this.heads[known]! | (faces << LEAF_FACE_SHIFT)) >>> 0;
      return;
    }
    this.index.set(key, this.xs.length);
    this.xs.push(x);
    this.ys.push(y);
    this.zs.push(z);
    this.heads.push(((color & 0xffffff) | ((kind & 3) << LEAF_KIND_SHIFT) | (faces << LEAF_FACE_SHIFT)) >>> 0);
    this.tails.push((occluders | (flags << LEAF_FLAG_SHIFT)) >>> 0);
  }

  bounds(): readonly [number, number, number, number, number, number] | null {
    if (this.xs.length === 0) return null;
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let at = 0; at < this.xs.length; at++) {
      box[0] = Math.min(box[0]!, this.xs[at]!);
      box[1] = Math.min(box[1]!, this.ys[at]!);
      box[2] = Math.min(box[2]!, this.zs[at]!);
      box[3] = Math.max(box[3]!, this.xs[at]! + 1);
      box[4] = Math.max(box[4]!, this.ys[at]! + 1);
      box[5] = Math.max(box[5]!, this.zs[at]! + 1);
    }
    return box as unknown as readonly [number, number, number, number, number, number];
  }
}

export class NodeBuffer {
  private words = new Uint32Array(1 << 16);
  count = 0;

  reserve(nodes: number): number {
    const start = this.count;
    const needed = (start + nodes) * 2;
    if (needed > this.words.length) {
      let size = this.words.length;
      while (size < needed) size *= 2;
      const next = new Uint32Array(size);
      next.set(this.words.subarray(0, this.count * 2));
      this.words = next;
    }
    this.count += nodes;
    return start;
  }

  set(node: number, head: number, tail: number): void {
    this.words[node * 2] = head;
    this.words[node * 2 + 1] = tail;
  }

  head(node: number): number {
    return this.words[node * 2]!;
  }

  tail(node: number): number {
    return this.words[node * 2 + 1]!;
  }

  texels(): { readonly data: Uint32Array<ArrayBuffer>; readonly rows: number } {
    const rows = Math.max(1, Math.ceil(this.count / NODE_ROW));
    const data = new Uint32Array(rows * NODE_ROW * 2);
    data.set(this.words.subarray(0, this.count * 2));
    return { data, rows };
  }
}

const morton = (x: number, y: number, z: number): number => {
  let code = 0;
  for (let level = 0; level < BRICK_LEVELS; level++) {
    const bit = BRICK_LEVELS - 1 - level;
    const octant = ((x >> bit) & 1) | (((y >> bit) & 1) << 1) | (((z >> bit) & 1) << 2);
    code = code * 8 + octant;
  }
  return code;
};

const passOf = (head: number, tail: number): number[] => {
  const kind = (head >>> LEAF_KIND_SHIFT) & 3;
  const passes = [kind === VOXEL_SOLID ? PASS_SOLID : kind === VOXEL_EMISSIVE ? PASS_EMISSIVE : PASS_GLASS];
  if ((tail >>> LEAF_FLAG_SHIFT) & FLAG_FADE) passes.push(PASS_FADE);
  return passes;
};

export function buildPointSet(collector: PointCollector, nodes: NodeBuffer): PointSet {
  const groups = new Map<number, number[]>();
  for (let at = 0; at < collector.size; at++) {
    const key = ((Math.floor(collector.ys[at]! / BRICK_SIZE) + 512) * 1024 + Math.floor(collector.zs[at]! / BRICK_SIZE) + 512) * 1024 + Math.floor(collector.xs[at]! / BRICK_SIZE) + 512;
    const group = groups.get(key);
    if (group) group.push(at);
    else groups.set(key, [at]);
  }
  const keys = [...groups.keys()].sort((a, b) => a - b);
  const bricks = new Int32Array(keys.length * BRICK_STRIDE);
  keys.forEach((key, brick) => {
    const members = groups.get(key)!;
    const ox = Math.floor(collector.xs[members[0]!]! / BRICK_SIZE) * BRICK_SIZE;
    const oy = Math.floor(collector.ys[members[0]!]! / BRICK_SIZE) * BRICK_SIZE;
    const oz = Math.floor(collector.zs[members[0]!]! / BRICK_SIZE) * BRICK_SIZE;
    const record = brick * BRICK_STRIDE;
    bricks[record] = buildBrick(collector, members, ox, oy, oz, nodes);
    bricks[record + 1] = ox;
    bricks[record + 2] = oy;
    bricks[record + 3] = oz;
    for (let pass = 0; pass < PASS_COUNT; pass++) bricks.set([COORD, COORD, COORD, -COORD, -COORD, -COORD], record + 4 + pass * 6);
    for (const at of members) {
      const x = collector.xs[at]!;
      const y = collector.ys[at]!;
      const z = collector.zs[at]!;
      for (const pass of passOf(collector.heads[at]!, collector.tails[at]!)) {
        const box = record + 4 + pass * 6;
        bricks[box] = Math.min(bricks[box]!, x);
        bricks[box + 1] = Math.min(bricks[box + 1]!, y);
        bricks[box + 2] = Math.min(bricks[box + 2]!, z);
        bricks[box + 3] = Math.max(bricks[box + 3]!, x + 1);
        bricks[box + 4] = Math.max(bricks[box + 4]!, y + 1);
        bricks[box + 5] = Math.max(bricks[box + 5]!, z + 1);
      }
    }
  });
  return { bricks };
}

function buildBrick(collector: PointCollector, members: readonly number[], ox: number, oy: number, oz: number, nodes: NodeBuffer): number {
  const codes = members.map((at) => morton(collector.xs[at]! - ox, collector.ys[at]! - oy, collector.zs[at]! - oz));
  const order = members.map((_, index) => index).sort((a, b) => codes[a]! - codes[b]!);
  const starts: number[] = [0];
  const ends: number[] = [order.length];
  const levelOf: number[] = [0];
  const heads: number[] = [0];
  const pointers: number[] = [0];
  for (let node = 0; node < starts.length; node++) {
    const level = levelOf[node]!;
    if (level === BRICK_LEVELS) continue;
    const digit = 8 ** (BRICK_LEVELS - 1 - level);
    let mask = 0;
    pointers[node] = starts.length;
    let at = starts[node]!;
    const end = ends[node]!;
    while (at < end) {
      const octant = Math.floor(codes[order[at]!]! / digit) % 8;
      let next = at + 1;
      while (next < end && Math.floor(codes[order[next]!]! / digit) % 8 === octant) next++;
      mask |= 1 << octant;
      starts.push(at);
      ends.push(next);
      levelOf.push(level + 1);
      heads.push(0);
      pointers.push(0);
      at = next;
    }
    heads[node] = mask;
  }
  const count = starts.length;
  if (count >= MAX_POINTER) throw new Error(`A point brick holds ${count} nodes, more than ${MAX_POINTER}.`);
  const base = nodes.reserve(count);
  const red = new Float32Array(count);
  const green = new Float32Array(count);
  const blue = new Float32Array(count);
  const kinds = new Uint8Array(count);
  const flags = new Uint8Array(count);
  for (let node = count - 1; node >= 0; node--) {
    if (levelOf[node] === BRICK_LEVELS) {
      const member = members[order[starts[node]!]!]!;
      const head = collector.heads[member]!;
      const tail = collector.tails[member]!;
      nodes.set(base + node, head, tail);
      red[node] = LINEAR[(head >>> 16) & 255]!;
      green[node] = LINEAR[(head >>> 8) & 255]!;
      blue[node] = LINEAR[head & 255]!;
      kinds[node] = kindBit((head >>> LEAF_KIND_SHIFT) & 3);
      flags[node] = (tail >>> LEAF_FLAG_SHIFT) & 3;
      continue;
    }
    const first = pointers[node]!;
    const mask = heads[node]!;
    let children = 0;
    for (let bit = mask; bit > 0; bit &= bit - 1) children++;
    let r = 0;
    let g = 0;
    let b = 0;
    let kind = 0;
    let flag = 0;
    for (let child = first; child < first + children; child++) {
      r += red[child]!;
      g += green[child]!;
      b += blue[child]!;
      kind |= kinds[child]!;
      flag |= flags[child]!;
    }
    red[node] = r / children;
    green[node] = g / children;
    blue[node] = b / children;
    kinds[node] = kind;
    flags[node] = flag;
    const head = mask | (kind << INNER_KIND_SHIFT) | (flag << INNER_FLAG_SHIFT) | (first << INNER_POINTER_SHIFT);
    const tail = (toSrgbByte(r / children) << 16) | (toSrgbByte(g / children) << 8) | toSrgbByte(b / children) | (255 << 24);
    nodes.set(base + node, head >>> 0, tail >>> 0);
  }
  return base;
}

export const brickCount = (set: PointSet): number => set.bricks.length / BRICK_STRIDE;

export function passBox(set: PointSet, brick: number, pass: number): readonly [number, number, number, number, number, number] | null {
  const at = brick * BRICK_STRIDE + 4 + pass * 6;
  const box = set.bricks;
  if (box[at]! >= box[at + 3]!) return null;
  return [box[at]!, box[at + 1]!, box[at + 2]!, box[at + 3]!, box[at + 4]!, box[at + 5]!];
}
