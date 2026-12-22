import { ByteReader, ByteWriter, crc32, nameHash } from '../cache/bytes.ts';

const MAGIC = [0x43, 0x50, 0x41, 0x4b] as const;
const VERSION = 1;
const STORED = 0;
const DEFLATED = 1;

export const INDEX_MODELS = 0;
export const INDEX_TEXTURES = 1;
export const INDEX_TERRAIN = 2;
export const INDEX_CONFIG = 3;
export const INDEX_SKELETONS = 4;
export const INDEX_ANIMATIONS = 5;

export interface GroupEntry {
  readonly id: number;
  readonly name: number;
  readonly crc: number;
  readonly version: number;
  readonly compression: number;
  readonly offset: number;
  readonly length: number;
  readonly size: number;
}

export interface PackIndex {
  readonly kind: number;
  readonly groups: readonly GroupEntry[];
}

interface PendingGroup {
  readonly id: number;
  readonly name: string;
  readonly bytes: Uint8Array;
  readonly version: number;
}

async function through(bytes: Uint8Array, transform: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const stream = new Blob([bytes.slice().buffer]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export const deflate = (bytes: Uint8Array): Promise<Uint8Array> => through(bytes, new CompressionStream('deflate-raw'));
export const inflate = (bytes: Uint8Array): Promise<Uint8Array> => through(bytes, new DecompressionStream('deflate-raw'));

export class PackWriter {
  private readonly indices = new Map<number, PendingGroup[]>();

  add(kind: number, id: number, name: string, bytes: Uint8Array, version = 1): this {
    const groups = this.indices.get(kind) ?? [];
    if (groups.some((group) => group.id === id)) throw new Error(`index ${kind} already holds group ${id}`);
    groups.push({ id, name, bytes, version });
    this.indices.set(kind, groups);
    return this;
  }

  async build(): Promise<Uint8Array> {
    const header = new ByteWriter();
    const body = new ByteWriter();
    for (const value of MAGIC) header.byte(value);
    header.byte(VERSION);
    header.varint(this.indices.size);
    for (const [kind, pending] of [...this.indices].sort(([left], [right]) => left - right)) {
      const groups = [...pending].sort((left, right) => left.id - right.id);
      const stored = await Promise.all(groups.map(async (group) => {
        const packed = await deflate(group.bytes);
        return packed.length < group.bytes.length ? { compression: DEFLATED, bytes: packed } : { compression: STORED, bytes: group.bytes };
      }));
      header.byte(kind);
      header.varint(groups.length);
      let lastId = 0;
      for (const group of groups) {
        header.varint(group.id - lastId);
        lastId = group.id;
      }
      for (const group of groups) header.u32(nameHash(group.name));
      for (const entry of stored) header.u32(crc32(entry.bytes));
      for (const group of groups) header.varint(group.version);
      for (const entry of stored) header.byte(entry.compression);
      for (const entry of stored) header.varint(entry.bytes.length);
      for (const group of groups) header.varint(group.bytes.length);
      for (const entry of stored) body.append(entry.bytes);
    }
    const out = new ByteWriter();
    out.append(header.finish());
    out.append(body.finish());
    return out.finish();
  }
}

export class Pack {
  readonly indices: ReadonlyMap<number, PackIndex>;
  private readonly bytes: Uint8Array;
  private readonly decoded = new Map<string, Promise<Uint8Array>>();

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    const reader = new ByteReader(bytes);
    for (const value of MAGIC) if (reader.byte() !== value) throw new Error('not a content pack');
    const version = reader.byte();
    if (version !== VERSION) throw new Error(`unsupported pack version ${version}`);
    const indexCount = reader.varint();
    const tables: { kind: number; ids: number[]; names: number[]; crcs: number[]; versions: number[]; compression: number[]; lengths: number[]; sizes: number[] }[] = [];
    for (let index = 0; index < indexCount; index++) {
      const kind = reader.byte();
      const count = reader.varint();
      let lastId = 0;
      const ids = Array.from({ length: count }, () => (lastId += reader.varint()));
      const names = Array.from({ length: count }, () => reader.u32());
      const crcs = Array.from({ length: count }, () => reader.u32());
      const versions = Array.from({ length: count }, () => reader.varint());
      const compression = Array.from({ length: count }, () => reader.byte());
      const lengths = Array.from({ length: count }, () => reader.varint());
      const sizes = Array.from({ length: count }, () => reader.varint());
      tables.push({ kind, ids, names, crcs, versions, compression, lengths, sizes });
    }
    let offset = reader.position;
    const indices = new Map<number, PackIndex>();
    for (const table of tables) {
      const groups = table.ids.map((id, slot): GroupEntry => {
        const entry = { id, name: table.names[slot]!, crc: table.crcs[slot]!, version: table.versions[slot]!, compression: table.compression[slot]!, offset, length: table.lengths[slot]!, size: table.sizes[slot]! };
        offset += entry.length;
        return entry;
      });
      indices.set(table.kind, { kind: table.kind, groups });
    }
    if (offset !== bytes.length) throw new Error('pack length does not match its tables');
    this.indices = indices;
  }

  entry(kind: number, id: number): GroupEntry | undefined {
    return this.indices.get(kind)?.groups.find((group) => group.id === id);
  }

  entryNamed(kind: number, name: string): GroupEntry | undefined {
    const hash = nameHash(name);
    return this.indices.get(kind)?.groups.find((group) => group.name === hash);
  }

  read(kind: number, id: number): Promise<Uint8Array> {
    const key = `${kind}:${id}`;
    const known = this.decoded.get(key);
    if (known) return known;
    const entry = this.entry(kind, id);
    if (!entry) return Promise.reject(new Error(`index ${kind} has no group ${id}`));
    const stored = this.bytes.subarray(entry.offset, entry.offset + entry.length);
    if (crc32(stored) !== entry.crc) return Promise.reject(new Error(`group ${kind}:${id} fails its CRC check`));
    const reading = (entry.compression === DEFLATED ? inflate(stored) : Promise.resolve(stored.slice())).then((raw) => {
      if (raw.length !== entry.size) throw new Error(`group ${kind}:${id} has ${raw.length} bytes, expected ${entry.size}`);
      return raw;
    });
    this.decoded.set(key, reading);
    return reading;
  }
}

export function changedGroups(local: PackIndex | undefined, remote: PackIndex): readonly number[] {
  const known = new Map((local?.groups ?? []).map((group) => [group.id, group]));
  return remote.groups.filter((group) => {
    const mine = known.get(group.id);
    return !mine || mine.crc !== group.crc || mine.version !== group.version;
  }).map((group) => group.id);
}
