import { BufferAttribute, BufferGeometry } from 'three';
import type { WebGPURenderer } from 'three/webgpu';
import { RangeShelf } from '../world/rangeShelf.ts';

interface GpuBuffer {
  readonly size: number;
  getMappedRange(): ArrayBuffer;
  unmap(): void;
  destroy(): void;
}

interface GpuEncoder {
  copyBufferToBuffer(from: GpuBuffer, fromOffset: number, to: GpuBuffer, toOffset: number, size: number): void;
  finish(): unknown;
}

interface GpuDevice {
  readonly queue: { submit(commands: readonly unknown[]): void };
  createBuffer(descriptor: { readonly label: string; readonly size: number; readonly usage: number; readonly mappedAtCreation?: boolean }): GpuBuffer;
  createCommandEncoder(): GpuEncoder;
}

interface GpuBackend {
  readonly device: GpuDevice;
  get(attribute: BufferAttribute): { buffer?: GpuBuffer };
}

export interface ColumnSpec {
  readonly size: number;
  readonly missing?: readonly number[];
}

export interface Span {
  readonly baseVertex: number;
  readonly vertexRoom: number;
  readonly firstIndex: number;
  readonly indexRoom: number;
}

const BYTES = 4;
const USAGE = { index: 0x10, vertex: 0x20, copies: 0x04 | 0x08, staged: 0x04 } as const;
const INDEX = 'index';

const widened = (needed: number, from: number): number => {
  let size = from;
  while (size < needed) size *= 2;
  return size;
};

type Values = Float32Array | Uint32Array;

export class GpuUploads {
  readonly backend: GpuBackend;
  private readonly waiting: { readonly column: Column; readonly offset: number; readonly values: Values }[] = [];
  private bytes = 0;

  constructor(renderer: WebGPURenderer) {
    this.backend = renderer.backend as unknown as GpuBackend;
  }

  add(column: Column, offset: number, values: Values): void {
    if (values.length === 0) return;
    this.waiting.push({ column, offset, values });
    this.bytes += values.length * BYTES;
  }

  send(): void {
    if (this.waiting.length === 0) return;
    const { device } = this.backend;
    const crate = device.createBuffer({ label: 'pool-upload', size: this.bytes, usage: USAGE.staged, mappedAtCreation: true });
    const floats = new Float32Array(crate.getMappedRange());
    const words = new Uint32Array(floats.buffer);
    let at = 0;
    for (const { values } of this.waiting) {
      if (values instanceof Uint32Array) words.set(values, at);
      else floats.set(values, at);
      at += values.length;
    }
    crate.unmap();
    const encoder = device.createCommandEncoder();
    let from = 0;
    for (const { column, offset, values } of this.waiting) {
      encoder.copyBufferToBuffer(crate, from, column.buffer, offset, values.length * BYTES);
      from += values.length * BYTES;
    }
    device.queue.submit([encoder.finish()]);
    crate.destroy();
    this.waiting.length = 0;
    this.bytes = 0;
  }
}

class Column {
  attribute: BufferAttribute;
  buffer: GpuBuffer;
  private readonly uploads: GpuUploads;
  private readonly name: string;
  readonly size: number;

  constructor(uploads: GpuUploads, name: string, size: number, items: number) {
    this.uploads = uploads;
    this.name = name;
    this.size = size;
    [this.attribute, this.buffer] = this.open(items);
  }

  write(first: number, values: Values): void {
    this.uploads.add(this, first * this.size * BYTES, values);
  }

  widen(items: number): void {
    const { attribute, buffer } = this;
    const { device } = this.uploads.backend;
    [this.attribute, this.buffer] = this.open(items);
    const encoder = device.createCommandEncoder();
    encoder.copyBufferToBuffer(buffer, 0, this.buffer, 0, buffer.size);
    device.queue.submit([encoder.finish()]);
    this.close(attribute, buffer);
  }

  dispose(): void {
    this.close(this.attribute, this.buffer);
  }

  private open(items: number): [BufferAttribute, GpuBuffer] {
    const isIndex = this.name === INDEX;
    const attribute = new BufferAttribute(isIndex ? new Uint32Array(0) : new Float32Array(0), this.size);
    Object.assign(attribute, { count: items });
    const { backend } = this.uploads;
    const buffer = backend.device.createBuffer({ label: `pool-${this.name}`, size: items * this.size * BYTES, usage: (isIndex ? USAGE.index : USAGE.vertex) | USAGE.copies });
    backend.get(attribute).buffer = buffer;
    return [attribute, buffer];
  }

  private close(attribute: BufferAttribute, buffer: GpuBuffer): void {
    (attribute as unknown as { dispose(): void }).dispose();
    buffer.destroy();
  }
}

export class GpuColumns {
  readonly geometry = new BufferGeometry();
  private readonly specs: Readonly<Record<string, ColumnSpec>>;
  private readonly columns: ReadonlyMap<string, Column>;
  private readonly order: Column;
  private readonly vertices = new RangeShelf();
  private readonly indices = new RangeShelf();

  constructor(uploads: GpuUploads, specs: Readonly<Record<string, ColumnSpec>>, [vertices, indices]: readonly [vertices: number, indices: number]) {
    this.specs = specs;
    this.columns = new Map(Object.entries(specs).map(([name, { size }]) => [name, new Column(uploads, name, size, vertices)]));
    this.order = new Column(uploads, INDEX, 1, indices);
    this.expose();
  }

  append(source: BufferGeometry): Span {
    const vertexRoom = source.getAttribute('position').count;
    const indexRoom = source.index?.count ?? vertexRoom;
    const span = { baseVertex: this.vertices.take(vertexRoom), vertexRoom, firstIndex: this.indices.take(indexRoom), indexRoom };
    this.makeRoom();
    for (const [name, column] of this.columns) column.write(span.baseVertex, this.valuesOf(source, name, vertexRoom));
    return span;
  }

  arrange(source: BufferGeometry, { firstIndex }: Span): number {
    const count = Math.min(source.drawRange.count, source.index?.count ?? source.getAttribute('position').count);
    this.order.write(firstIndex, source.index ? new Uint32Array(source.index.array.subarray(0, count)) : Uint32Array.from({ length: count }, (_none, index) => index));
    return count;
  }

  free({ baseVertex, vertexRoom, firstIndex, indexRoom }: Span): void {
    this.vertices.give(baseVertex, vertexRoom);
    this.indices.give(firstIndex, indexRoom);
  }

  dispose(): void {
    for (const column of [...this.columns.values(), this.order]) column.dispose();
  }

  private valuesOf(source: BufferGeometry, name: string, vertices: number): Float32Array {
    const { size, missing = [] } = this.specs[name]!;
    const from = source.getAttribute(name) as BufferAttribute | undefined;
    if (from?.itemSize === size && from.array instanceof Float32Array) return from.array;
    const values = new Float32Array(vertices * size);
    for (let vertex = 0; vertex < vertices; vertex++) {
      for (let channel = 0; channel < size; channel++) values[vertex * size + channel] = from && channel < from.itemSize ? from.getComponent(vertex, channel) : (missing[channel] ?? 0);
    }
    return values;
  }

  private makeRoom(): void {
    const [vertices, indices] = [this.geometry.getAttribute('position').count, this.order.attribute.count];
    if (this.vertices.end <= vertices && this.indices.end <= indices) return;
    if (this.vertices.end > vertices) for (const column of this.columns.values()) column.widen(widened(this.vertices.end, vertices));
    if (this.indices.end > indices) this.order.widen(widened(this.indices.end, indices));
    this.expose();
  }

  private expose(): void {
    for (const [name, { attribute }] of this.columns) this.geometry.setAttribute(name, attribute);
    this.geometry.setIndex(this.order.attribute);
  }
}
