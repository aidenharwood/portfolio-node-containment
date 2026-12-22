import { ByteReader, ByteWriter, crc32 } from './bytes.ts';

export const INDEXES = ['models', 'textures', 'skeletons', 'animations', 'config'] as const;
export type IndexName = (typeof INDEXES)[number];

const MAGIC = [0x4e, 0x4d, 0x43, 0x41] as const;
const VERSION = 1;

export interface GroupEntry {
  readonly id: number;
  readonly name: string;
  readonly crc: number;
  readonly offset: number;
  readonly size: number;
}

export class ArchiveWriter {
  private readonly indexes = new Map<IndexName, { readonly name: string; readonly bytes: Uint8Array }[]>(INDEXES.map((index) => [index, []]));

  add(index: IndexName, name: string, bytes: Uint8Array): number {
    const groups = this.indexes.get(index)!;
    if (groups.some((group) => group.name === name)) throw new Error(`the ${index} index already holds "${name}"`);
    return groups.push({ name, bytes }) - 1;
  }

  finish(): Uint8Array {
    const table = new ByteWriter();
    const body = new ByteWriter();
    for (const value of MAGIC) table.byte(value);
    table.byte(VERSION);
    for (const index of INDEXES) {
      const groups = this.indexes.get(index)!;
      table.varint(groups.length);
      for (const { name, bytes } of groups) {
        table.text(name);
        table.u32(crc32(bytes));
        table.varint(bytes.length);
        body.append(bytes);
      }
    }
    table.append(body.finish());
    return table.finish();
  }
}

export class Archive {
  readonly bytes: Uint8Array;
  private readonly tables: ReadonlyMap<IndexName, readonly GroupEntry[]>;
  private readonly names = new Map<string, GroupEntry>();

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    const reader = new ByteReader(bytes);
    for (const value of MAGIC) if (reader.byte() !== value) throw new Error('this is not a content cache');
    const version = reader.byte();
    if (version !== VERSION) throw new Error(`the content cache has version ${version}, not ${VERSION}`);
    const counted = INDEXES.map((index) => [index, Array.from({ length: reader.varint() }, (_, id) => ({ id, name: reader.text(), crc: reader.u32(), size: reader.varint() }))] as const);
    let offset = reader.position;
    this.tables = new Map(counted.map(([index, groups]) => [index, groups.map((group): GroupEntry => {
      const entry = { ...group, offset };
      offset += group.size;
      this.names.set(`${index}/${group.name}`, entry);
      return entry;
    })]));
    if (offset !== bytes.length) throw new Error(`the content cache holds ${bytes.length} bytes, but its tables name ${offset}`);
  }

  groups(index: IndexName): readonly GroupEntry[] {
    return this.tables.get(index)!;
  }

  find(index: IndexName, name: string): GroupEntry | undefined {
    return this.names.get(`${index}/${name}`);
  }

  read(index: IndexName, id: number): Uint8Array {
    const entry = this.groups(index)[id];
    if (!entry) throw new Error(`the ${index} index has no group ${id}`);
    const bytes = this.bytes.subarray(entry.offset, entry.offset + entry.size);
    if (crc32(bytes) !== entry.crc) throw new Error(`"${entry.name}" in the ${index} index is damaged`);
    return bytes;
  }
}
