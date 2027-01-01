import { BufferAttribute, BufferGeometry } from 'three';
import { measure } from './measure.ts';

const EMPTY = -1;
const PLACE_STEPS = 4096;
const FACING_STEPS = 512;
const PRIMES = [0x1b873593, 0x2545f491, 0x3c6ef35f, 0x4bf19f61, 0x5bd1e995, 0x6a09e667] as const;

interface Column {
  readonly name: string;
  readonly size: number;
  readonly values: ArrayLike<number>;
}

function hashesOf(places: ArrayLike<number>, facings: ArrayLike<number> | undefined, count: number): Int32Array {
  const [p, q, r, s, t, u] = PRIMES;
  const hashes = new Int32Array(count);
  for (let vertex = 0, at = 0; vertex < count; vertex++, at += 3) {
    let hash = Math.imul(places[at]! * PLACE_STEPS, p) ^ Math.imul(places[at + 1]! * PLACE_STEPS, q) ^ Math.imul(places[at + 2]! * PLACE_STEPS, r);
    if (facings) hash ^= Math.imul(facings[at]! * FACING_STEPS, s) ^ Math.imul(facings[at + 1]! * FACING_STEPS, t) ^ Math.imul(facings[at + 2]! * FACING_STEPS, u);
    hash ^= hash >>> 15;
    hashes[vertex] = hash ^ (hash >>> 7);
  }
  return hashes;
}

export function weld(source: BufferGeometry): BufferGeometry {
  const count = source.getAttribute('position').count;
  const columns: Column[] = Object.entries(source.attributes).map(([name, { itemSize, array }]) => ({ name, size: itemSize, values: array }));
  const places = source.getAttribute('position').array;
  const facings = source.hasAttribute('normal') ? source.getAttribute('normal').array : undefined;
  const others = columns.filter(({ name }) => name !== 'position' && name !== 'normal');
  const matches = (one: number, other: number): boolean => {
    const a = one * 3;
    const b = other * 3;
    if (places[a] !== places[b] || places[a + 1] !== places[b + 1] || places[a + 2] !== places[b + 2]) return false;
    if (facings && (facings[a] !== facings[b] || facings[a + 1] !== facings[b + 1] || facings[a + 2] !== facings[b + 2])) return false;
    for (const { size, values } of others) {
      const from = one * size;
      const to = other * size;
      for (let axis = 0; axis < size; axis++) if (values[from + axis] !== values[to + axis]) return false;
    }
    return true;
  };
  const hashes = hashesOf(places, facings, count);
  const slots = new Int32Array(2 ** Math.ceil(Math.log2(Math.max(4, count * 2)))).fill(EMPTY);
  const mask = slots.length - 1;
  const kept = new Uint32Array(count);
  const index = new Uint32Array(count);
  let keeping = 0;
  for (let vertex = 0; vertex < count; vertex++) {
    let slot = hashes[vertex]! & mask;
    let match = slots[slot]!;
    while (match !== EMPTY && !matches(vertex, kept[match]!)) {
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
  for (const { name, size, values } of columns) {
    const array = new Float32Array(keeping * size);
    for (let at = 0, to = 0; at < keeping; at++) {
      const from = kept[at]! * size;
      for (let axis = 0; axis < size; axis++) array[to++] = values[from + axis]! + 0;
    }
    welded.setAttribute(name, new BufferAttribute(array, size));
  }
  welded.setIndex(new BufferAttribute(keeping > 0xffff ? index : Uint16Array.from(index), 1));
  measure(welded);
  return welded;
}
