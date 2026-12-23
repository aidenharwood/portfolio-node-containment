import { BufferAttribute, BufferGeometry } from 'three';

const EMPTY = -1;
const HASH_START = 0x811c9dc5;
const HASH_PRIME = 0x01000193;

interface Column {
  readonly name: string;
  readonly size: number;
  readonly offset: number;
}

export function weld(source: BufferGeometry): BufferGeometry {
  const count = source.getAttribute('position').count;
  const columns: Column[] = [];
  let stride = 0;
  for (const [name, { itemSize }] of Object.entries(source.attributes)) {
    columns.push({ name, size: itemSize, offset: stride });
    stride += itemSize;
  }
  const rows = new Float32Array(count * stride);
  for (const { name, size, offset } of columns) {
    const values = source.attributes[name]!.array;
    for (let vertex = 0; vertex < count; vertex++) {
      const from = vertex * size;
      const to = vertex * stride + offset;
      for (let axis = 0; axis < size; axis++) rows[to + axis] = values[from + axis]! + 0;
    }
  }
  const bits = new Uint32Array(rows.buffer);
  const slots = new Int32Array(2 ** Math.ceil(Math.log2(Math.max(4, count * 2)))).fill(EMPTY);
  const mask = slots.length - 1;
  const kept = new Uint32Array(count);
  const index = new Uint32Array(count);
  let keeping = 0;
  for (let vertex = 0; vertex < count; vertex++) {
    const row = vertex * stride;
    let hash = HASH_START;
    for (let axis = 0; axis < stride; axis++) hash = Math.imul(hash ^ bits[row + axis]!, HASH_PRIME) ^ (hash >>> 15);
    let slot = (hash ^ (hash >>> 13)) & mask;
    let match = slots[slot]!;
    while (match !== EMPTY) {
      const other = kept[match]! * stride;
      let axis = 0;
      while (axis < stride && bits[other + axis] === bits[row + axis]) axis++;
      if (axis === stride) break;
      slot = (slot + 1) & mask;
      match = slots[slot]!;
    }
    if (match === EMPTY) {
      match = keeping;
      slots[slot] = keeping;
      kept[keeping++] = vertex;
    }
    index[vertex] = match;
  }
  const welded = new BufferGeometry();
  for (const { name, size, offset } of columns) {
    const array = new Float32Array(keeping * size);
    for (let at = 0; at < keeping; at++) {
      const from = kept[at]! * stride + offset;
      for (let axis = 0; axis < size; axis++) array[at * size + axis] = rows[from + axis]!;
    }
    welded.setAttribute(name, new BufferAttribute(array, size));
  }
  welded.setIndex(new BufferAttribute(keeping > 0xffff ? index : Uint16Array.from(index), 1));
  welded.computeBoundingBox();
  welded.computeBoundingSphere();
  return welded;
}
