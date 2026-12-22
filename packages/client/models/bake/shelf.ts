import { ArchiveWriter } from '../../src/cache/archive.ts';
import { crc32 } from '../../src/cache/bytes.ts';
import { encodeModel } from '../../src/lowpoly/codec.ts';
import type { ModelData } from '../../src/lowpoly/model.ts';

const sameBytes = (left: Uint8Array, right: Uint8Array): boolean => left.length === right.length && left.every((value, index) => value === right[index]);

export class ModelShelf {
  private readonly archive: ArchiveWriter;
  private readonly known = new Map<number, { readonly id: number; readonly bytes: Uint8Array }[]>();

  constructor(archive: ArchiveWriter) {
    this.archive = archive;
  }

  put(name: string, model: ModelData): number {
    const bytes = encodeModel(model);
    const mark = crc32(bytes);
    const alike = this.known.get(mark) ?? [];
    const same = alike.find((entry) => sameBytes(entry.bytes, bytes));
    if (same) return same.id;
    const id = this.archive.add('models', name, bytes);
    this.known.set(mark, [...alike, { id, bytes }]);
    return id;
  }
}
