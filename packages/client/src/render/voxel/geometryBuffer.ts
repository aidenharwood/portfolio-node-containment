import { BufferAttribute, BufferGeometry, Color } from 'three';

export class FloatList {
  array: Float32Array;
  length = 0;

  constructor(capacity: number) {
    this.array = new Float32Array(capacity);
  }

  push3(a: number, b: number, c: number): void {
    if (this.length + 3 > this.array.length) this.grow();
    const array = this.array;
    array[this.length] = a;
    array[this.length + 1] = b;
    array[this.length + 2] = c;
    this.length += 3;
  }

  private grow(): void {
    const next = new Float32Array(this.array.length * 2);
    next.set(this.array);
    this.array = next;
  }
}

export class IndexList {
  array: Uint32Array;
  length = 0;

  constructor(capacity: number) {
    this.array = new Uint32Array(capacity);
  }

  push3(a: number, b: number, c: number): void {
    if (this.length + 3 > this.array.length) this.grow();
    const array = this.array;
    array[this.length] = a;
    array[this.length + 1] = b;
    array[this.length + 2] = c;
    this.length += 3;
  }

  push6(a: number, b: number, c: number, d: number, e: number, f: number): void {
    if (this.length + 6 > this.array.length) this.grow();
    const array = this.array;
    array[this.length] = a;
    array[this.length + 1] = b;
    array[this.length + 2] = c;
    array[this.length + 3] = d;
    array[this.length + 4] = e;
    array[this.length + 5] = f;
    this.length += 6;
  }

  private grow(): void {
    const next = new Uint32Array(this.array.length * 2);
    next.set(this.array);
    this.array = next;
  }
}

export class GeometryBuffer {
  readonly positions = new FloatList(3 * 4096);
  readonly normals = new FloatList(3 * 4096);
  readonly colors = new FloatList(3 * 4096);
  readonly indices = new IndexList(6 * 1024);
  vertexCount = 0;

  reset(): void {
    this.positions.length = 0;
    this.normals.length = 0;
    this.colors.length = 0;
    this.indices.length = 0;
    this.vertexCount = 0;
  }

  toGeometry(): BufferGeometry | null {
    if (this.indices.length === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.positions.array.slice(0, this.positions.length), 3));
    geometry.setAttribute('normal', new BufferAttribute(this.normals.array.slice(0, this.normals.length), 3));
    geometry.setAttribute('color', new BufferAttribute(this.colors.array.slice(0, this.colors.length), 3));
    const indices = this.indices.array.subarray(0, this.indices.length);
    geometry.setIndex(new BufferAttribute(this.vertexCount > 65535 ? indices.slice() : Uint16Array.from(indices), 1));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return geometry;
  }
}

const linearColorCache = new Map<number, [number, number, number]>();

export function linearColor(hex: number): [number, number, number] {
  const cached = linearColorCache.get(hex);
  if (cached) return cached;
  const color = new Color(hex);
  const channels: [number, number, number] = [color.r, color.g, color.b];
  linearColorCache.set(hex, channels);
  return channels;
}
