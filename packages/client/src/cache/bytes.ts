const FLOAT = new DataView(new ArrayBuffer(4));
const UTF8 = new TextEncoder();
const READABLE = new TextDecoder();

export class ByteWriter {
  private bytes = new Uint8Array(256);
  private length = 0;

  get size(): number {
    return this.length;
  }

  byte(value: number): void {
    this.reserve(1);
    this.bytes[this.length++] = value & 0xff;
  }

  u16(value: number): void {
    this.byte(value >>> 8);
    this.byte(value);
  }

  u32(value: number): void {
    this.u16(value >>> 16);
    this.u16(value & 0xffff);
  }

  varint(value: number): void {
    if (!Number.isInteger(value) || value < 0) throw new RangeError(`varint needs a whole number from 0, not ${value}`);
    let rest = value;
    while (rest >= 0x80) {
      this.byte((rest % 0x80) | 0x80);
      rest = Math.floor(rest / 0x80);
    }
    this.byte(rest);
  }

  signed(value: number): void {
    if (!Number.isInteger(value)) throw new RangeError(`a signed number has to be whole, not ${value}`);
    this.varint(value < 0 ? -value * 2 - 1 : value * 2);
  }

  f32(value: number): void {
    FLOAT.setFloat32(0, value);
    this.u32(FLOAT.getUint32(0));
  }

  text(value: string): void {
    const bytes = UTF8.encode(value);
    this.varint(bytes.length);
    this.append(bytes);
  }

  append(bytes: Uint8Array): void {
    this.reserve(bytes.length);
    this.bytes.set(bytes, this.length);
    this.length += bytes.length;
  }

  finish(): Uint8Array {
    return this.bytes.slice(0, this.length);
  }

  private reserve(extra: number): void {
    if (this.length + extra <= this.bytes.length) return;
    let capacity = this.bytes.length * 2;
    while (capacity < this.length + extra) capacity *= 2;
    const grown = new Uint8Array(capacity);
    grown.set(this.bytes.subarray(0, this.length));
    this.bytes = grown;
  }
}

export class ByteReader {
  private readonly source: Uint8Array;
  private offset: number;

  constructor(bytes: Uint8Array, offset = 0) {
    this.source = bytes;
    this.offset = offset;
  }

  get position(): number {
    return this.offset;
  }

  get remaining(): number {
    return this.source.length - this.offset;
  }

  byte(): number {
    if (this.offset >= this.source.length) throw new RangeError('read past the end of the data');
    return this.source[this.offset++]!;
  }

  u16(): number {
    return (this.byte() << 8) | this.byte();
  }

  u32(): number {
    return ((this.u16() << 16) | this.u16()) >>> 0;
  }

  varint(): number {
    let value = 0;
    let scale = 1;
    for (;;) {
      const next = this.byte();
      value += (next & 0x7f) * scale;
      if (next < 0x80) return value;
      scale *= 0x80;
    }
  }

  signed(): number {
    const value = this.varint();
    return value % 2 === 0 ? value / 2 : -(value + 1) / 2;
  }

  f32(): number {
    FLOAT.setUint32(0, this.u32());
    return FLOAT.getFloat32(0);
  }

  text(): string {
    return READABLE.decode(this.take(this.varint()));
  }

  take(length: number): Uint8Array {
    if (length > this.remaining) throw new RangeError('read past the end of the data');
    const slice = this.source.subarray(this.offset, this.offset + length);
    this.offset += length;
    return slice;
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index++) {
    let value = index;
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[index] = value >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const value of bytes) crc = CRC_TABLE[(crc ^ value) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function nameHash(name: string): number {
  let hash = 0x811c9dc5;
  for (const character of name.toLowerCase()) {
    hash ^= character.codePointAt(0)!;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function packNibbles(values: ArrayLike<number>): Uint8Array {
  const packed = new Uint8Array(Math.ceil(values.length / 2));
  for (let index = 0; index < values.length; index++) packed[index >> 1]! |= (values[index]! & 0x0f) << ((index & 1) * 4);
  return packed;
}

export function unpackNibbles(packed: Uint8Array, count: number): Uint8Array {
  const values = new Uint8Array(count);
  for (let index = 0; index < count; index++) values[index] = (packed[index >> 1]! >> ((index & 1) * 4)) & 0x0f;
  return values;
}

export function packCrumbs(values: ArrayLike<number>): Uint8Array {
  const packed = new Uint8Array(Math.ceil(values.length / 4));
  for (let index = 0; index < values.length; index++) packed[index >> 2]! |= (values[index]! & 0x03) << ((index & 3) * 2);
  return packed;
}

export function unpackCrumbs(packed: Uint8Array, count: number): Uint8Array {
  const values = new Uint8Array(count);
  for (let index = 0; index < count; index++) values[index] = (packed[index >> 2]! >> ((index & 3) * 2)) & 0x03;
  return values;
}

export function writeRuns(writer: ByteWriter, values: ArrayLike<number>): void {
  const runs: [number, number][] = [];
  for (let index = 0; index < values.length; index++) {
    const value = values[index]!;
    const last = runs.at(-1);
    if (last && last[0] === value) last[1]++;
    else runs.push([value, 1]);
  }
  writer.varint(runs.length);
  for (const [value, length] of runs) {
    writer.varint(value);
    writer.varint(length);
  }
}

export function readRuns(reader: ByteReader, into: { length: number; [index: number]: number }): void {
  const count = reader.varint();
  let offset = 0;
  for (let run = 0; run < count; run++) {
    const value = reader.varint();
    const length = reader.varint();
    if (offset + length > into.length) throw new RangeError('run overflows its array');
    for (let step = 0; step < length; step++) into[offset++] = value;
  }
  if (offset !== into.length) throw new RangeError('runs do not fill their array');
}
