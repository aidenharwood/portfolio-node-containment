export const EMPTY = 0;
export const MASK_BITS = 0xff;
export const RELATIVE = 1 << 8;
export const INTERIOR = 1 << 9;
export const MATERIAL_SHIFT = 16;
export const RELATIVE_UNIT = 128;

export interface NodeLook {
  readonly flags: number;
  readonly colour: number;
  readonly normal: number;
}

export function packColour(r: number, g: number, b: number, ao: number): number {
  return (byte(r) | (byte(g) << 8) | (byte(b) << 16) | (byte(ao) << 24)) >>> 0;
}

export function packNormal(x: number, y: number, z: number): number {
  const length = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / length;
  let v = y / length;
  if (z < 0) {
    const foldedU = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1);
    const foldedV = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1);
    u = foldedU;
    v = foldedV;
  }
  return (Math.round((u * 0.5 + 0.5) * 65535) | (Math.round((v * 0.5 + 0.5) * 65535) << 16)) >>> 0;
}

export function unpackNormal(word: number, out: Float64Array | number[]): void {
  const u = ((word & 0xffff) / 65535) * 2 - 1;
  const v = ((word >>> 16) / 65535) * 2 - 1;
  let x = u;
  let y = v;
  const z = 1 - Math.abs(u) - Math.abs(v);
  const fold = Math.max(-z, 0);
  x += x >= 0 ? -fold : fold;
  y += y >= 0 ? -fold : fold;
  const length = Math.hypot(x, y, z) || 1;
  out[0] = x / length;
  out[1] = y / length;
  out[2] = z / length;
}

export const UP_NORMAL = packNormal(0, 1, 0);

export function popcount8(bits: number): number {
  let v = bits - ((bits >> 1) & 0x55);
  v = (v & 0x33) + ((v >> 2) & 0x33);
  return (v + (v >> 4)) & 0x0f;
}

function byte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function mix(hash: number, word: number): number {
  let k = Math.imul(word, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  k = Math.imul(k, 0x1b873593);
  const h = hash ^ k;
  return (Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0;
}

function finish(hash: number): number {
  let h = hash ^ (hash >>> 16);
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export interface ReservedNode {
  readonly node: number;
  readonly base: number;
  readonly mask: number;
}

const PORTAL_SALT = 0x5bd1e995;

export class VoxelDag {
  words: Uint32Array;
  texels = 1;
  private table: Int32Array;
  private entries = 0;
  private readonly unions = new Map<number, number>();
  private readonly scratchNormal = new Float64Array(3);

  constructor(initialTexels = 1 << 16) {
    this.words = new Uint32Array(initialTexels * 4);
    this.table = new Int32Array(1 << 16);
  }

  maskOf(node: number): number {
    return this.words[node * 4]! & MASK_BITS;
  }

  flagsOf(node: number): number {
    return this.words[node * 4]!;
  }

  colourOf(node: number): number {
    return this.words[node * 4 + 1]!;
  }

  normalOf(node: number): number {
    return this.words[node * 4 + 2]!;
  }

  baseOf(node: number): number {
    return this.words[node * 4 + 3]!;
  }

  isPortal(node: number): boolean {
    return this.maskOf(node) === 0 || this.baseOf(node) !== node + 1;
  }

  childOf(node: number, octant: number): number {
    const mask = this.maskOf(node);
    if ((mask & (1 << octant)) === 0) return EMPTY;
    const rank = popcount8(mask & ((1 << octant) - 1));
    return this.words[this.baseOf(node) * 4 + rank]!;
  }

  childrenOf(node: number, out: number[]): number[] {
    for (let octant = 0; octant < 8; octant++) out[octant] = this.childOf(node, octant);
    return out;
  }

  get byteLength(): number {
    return this.texels * 16;
  }

  get uniqueNodes(): number {
    return this.entries;
  }

  portal(target: ReservedNode | number, flags: number, colour: number, normal: number): number {
    const mask = typeof target !== 'number' ? target.mask : target === EMPTY ? 0 : this.maskOf(target);
    const base = typeof target !== 'number' ? target.base : target === EMPTY ? 0 : this.baseOf(target);
    const w0 = ((flags & ~MASK_BITS) | mask) >>> 0;
    let hash = mix(mix(mix(mix(PORTAL_SALT, w0), colour), normal), base);
    hash = finish(hash);
    const found = this.findPortal(hash, w0, colour, normal, base);
    if (found !== EMPTY) return found;
    const node = this.allocate(1);
    this.writeHeader(node, w0, colour, normal, base);
    this.insert(hash, node);
    return node;
  }

  node(children: ArrayLike<number>): number {
    let mask = 0;
    let count = 0;
    for (let octant = 0; octant < 8; octant++) {
      if (children[octant] !== EMPTY) {
        mask |= 1 << octant;
        count++;
      }
    }
    if (mask === 0) return EMPTY;
    const merged = this.mergedInterior(children, mask);
    if (merged !== EMPTY) return merged;
    const look = this.averageLook(children);
    const w0 = ((look.flags & ~MASK_BITS) | mask) >>> 0;
    let hash = mix(mix(mix(0, w0), look.colour), look.normal);
    for (let octant = 0; octant < 8; octant++) if (children[octant] !== EMPTY) hash = mix(hash, children[octant]!);
    hash = finish(hash);
    const found = this.findNode(hash, w0, look.colour, look.normal, children, count);
    if (found !== EMPTY) return found;
    const node = this.allocate(1 + Math.ceil(count / 4));
    this.writeHeader(node, w0, look.colour, look.normal, node + 1);
    let rank = 0;
    for (let octant = 0; octant < 8; octant++) {
      if (children[octant] !== EMPTY) this.words[(node + 1) * 4 + rank++] = children[octant]!;
    }
    this.insert(hash, node);
    return node;
  }

  reserve(mask: number): ReservedNode {
    const node = this.allocate(1 + Math.ceil(popcount8(mask) / 4));
    this.writeHeader(node, mask, 0, UP_NORMAL, node + 1);
    return { node, base: node + 1, mask };
  }

  complete(reserved: ReservedNode, children: ArrayLike<number>): number {
    let rank = 0;
    for (let octant = 0; octant < 8; octant++) {
      const present = (reserved.mask & (1 << octant)) !== 0;
      if (present !== (children[octant] !== EMPTY)) throw new Error('Reserved node children do not match its mask.');
      if (present) this.words[reserved.base * 4 + rank++] = children[octant]!;
    }
    const look = this.averageLook(children);
    this.writeHeader(reserved.node, ((look.flags & ~MASK_BITS) | reserved.mask) >>> 0, look.colour, look.normal, reserved.base);
    return reserved.node;
  }

  union(a: number, b: number): number {
    if (a === EMPTY) return b;
    if (b === EMPTY || a === b) return a;
    if (this.isPortal(a)) return this.flagsOf(a) & INTERIOR && !this.isPortal(b) ? b : a;
    if (this.isPortal(b)) return this.flagsOf(b) & INTERIOR ? a : b;
    const key = a * 4194304 + b;
    const known = this.unions.get(key);
    if (known !== undefined) return known;
    const children = new Array<number>(8);
    for (let octant = 0; octant < 8; octant++) children[octant] = this.union(this.childOf(a, octant), this.childOf(b, octant));
    const merged = this.node(children);
    this.unions.set(key, merged);
    return merged;
  }

  countPoints(node: number, depth: number, memo = new Map<number, number>()): number {
    if (node === EMPTY) return 0;
    if (depth === 0) return 1;
    if (this.maskOf(node) === 0) return 8 ** depth;
    const key = node * 64 + depth;
    const known = memo.get(key);
    if (known !== undefined) return known;
    let total = 0;
    for (let octant = 0; octant < 8; octant++) total += this.countPoints(this.childOf(node, octant), depth - 1, memo);
    memo.set(key, total);
    return total;
  }

  packed(width: number): Uint32Array {
    const rows = Math.ceil(this.texels / width);
    const out = new Uint32Array(rows * width * 4);
    out.set(this.words.subarray(0, this.texels * 4));
    return out;
  }

  private mergedInterior(children: ArrayLike<number>, mask: number): number {
    if (mask !== MASK_BITS) return EMPTY;
    const first = children[0]!;
    if (!(this.flagsOf(first) & INTERIOR) || !this.isPortal(first)) return EMPTY;
    for (let octant = 1; octant < 8; octant++) if (children[octant] !== first) return EMPTY;
    return first;
  }

  private averageLook(children: ArrayLike<number>): NodeLook {
    let r = 0;
    let g = 0;
    let b = 0;
    let ao = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let weight = 0;
    let interiorOnly = true;
    let relative = 0;
    const materials = new Map<number, number>();
    for (let pass = 0; pass < 2 && weight === 0; pass++) {
      for (let octant = 0; octant < 8; octant++) {
        const child = children[octant]!;
        if (child === EMPTY) continue;
        const flags = this.flagsOf(child);
        if (pass === 0 && flags & INTERIOR) continue;
        if (pass === 0) interiorOnly = false;
        const colour = this.colourOf(child);
        r += colour & 0xff;
        g += (colour >>> 8) & 0xff;
        b += (colour >>> 16) & 0xff;
        ao += colour >>> 24;
        unpackNormal(this.normalOf(child), this.scratchNormal);
        nx += this.scratchNormal[0]!;
        ny += this.scratchNormal[1]!;
        nz += this.scratchNormal[2]!;
        relative |= flags & RELATIVE;
        const material = flags >>> MATERIAL_SHIFT;
        materials.set(material, (materials.get(material) ?? 0) + 1);
        weight++;
      }
    }
    let material = 0;
    let votes = -1;
    for (const [candidate, count] of materials) {
      if (count > votes) {
        material = candidate;
        votes = count;
      }
    }
    const length = Math.hypot(nx, ny, nz);
    const normal = length < 1e-6 ? UP_NORMAL : packNormal(nx / length, ny / length, nz / length);
    const flags = (material << MATERIAL_SHIFT) | relative | (interiorOnly ? INTERIOR : 0);
    return { flags, colour: packColour(r / weight, g / weight, b / weight, ao / weight), normal };
  }

  private findPortal(hash: number, w0: number, colour: number, normal: number, base: number): number {
    const mask = this.table.length - 1;
    for (let slot = hash & mask; ; slot = (slot + 1) & mask) {
      const node = this.table[slot]!;
      if (node === EMPTY) return EMPTY;
      const at = node * 4;
      if (this.words[at] === w0 && this.words[at + 1] === colour && this.words[at + 2] === normal && this.words[at + 3] === base && this.isPortal(node)) return node;
    }
  }

  private findNode(hash: number, w0: number, colour: number, normal: number, children: ArrayLike<number>, count: number): number {
    const mask = this.table.length - 1;
    search: for (let slot = hash & mask; ; slot = (slot + 1) & mask) {
      const node = this.table[slot]!;
      if (node === EMPTY) return EMPTY;
      const at = node * 4;
      if (this.words[at] !== w0 || this.words[at + 1] !== colour || this.words[at + 2] !== normal) continue;
      const base = this.words[at + 3]! * 4;
      let rank = 0;
      for (let octant = 0; octant < 8; octant++) {
        if (children[octant] === EMPTY) continue;
        if (this.words[base + rank++] !== children[octant]) continue search;
      }
      if (rank === count) return node;
    }
  }

  private insert(hash: number, node: number): void {
    if ((this.entries + 1) * 2 > this.table.length) this.growTable();
    const mask = this.table.length - 1;
    let slot = hash & mask;
    while (this.table[slot] !== EMPTY) slot = (slot + 1) & mask;
    this.table[slot] = node;
    this.entries++;
  }

  private growTable(): void {
    const old = this.table;
    this.table = new Int32Array(old.length * 2);
    const mask = this.table.length - 1;
    for (const node of old) {
      if (node === EMPTY) continue;
      let slot = this.hashOfStored(node) & mask;
      while (this.table[slot] !== EMPTY) slot = (slot + 1) & mask;
      this.table[slot] = node;
    }
  }

  private hashOfStored(node: number): number {
    const at = node * 4;
    const w0 = this.words[at]!;
    const colour = this.words[at + 1]!;
    const normal = this.words[at + 2]!;
    if (this.isPortal(node)) return finish(mix(mix(mix(mix(PORTAL_SALT, w0), colour), normal), this.words[at + 3]!));
    let hash = mix(mix(mix(0, w0), colour), normal);
    const count = popcount8(w0 & MASK_BITS);
    const base = (node + 1) * 4;
    for (let rank = 0; rank < count; rank++) hash = mix(hash, this.words[base + rank]!);
    return finish(hash);
  }

  private allocate(texels: number): number {
    const node = this.texels;
    const needed = (this.texels + texels) * 4;
    if (needed > this.words.length) {
      let length = this.words.length;
      while (length < needed) length *= 2;
      const grown = new Uint32Array(length);
      grown.set(this.words);
      this.words = grown;
    }
    this.texels += texels;
    return node;
  }

  private writeHeader(node: number, w0: number, colour: number, normal: number, base: number): void {
    const at = node * 4;
    this.words[at] = w0;
    this.words[at + 1] = colour;
    this.words[at + 2] = normal;
    this.words[at + 3] = base;
  }
}
