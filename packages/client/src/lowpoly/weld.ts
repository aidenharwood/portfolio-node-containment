import { BufferAttribute, BufferGeometry } from 'three';

const EMPTY = -1;

export function weld(source: BufferGeometry): BufferGeometry {
  const attributes = Object.entries(source.attributes).map(([name, attribute]) => {
    const values = Float32Array.from(attribute.array, (value) => value + 0);
    return { name, size: attribute.itemSize, values, bits: new Uint32Array(values.buffer) };
  });
  const count = source.getAttribute('position').count;
  const slots = new Int32Array(2 ** Math.ceil(Math.log2(Math.max(4, count * 2)))).fill(EMPTY);
  const mask = slots.length - 1;
  const kept: number[] = [];
  const index = new Uint32Array(count);
  const same = (left: number, right: number): boolean =>
    attributes.every(({ size, bits }) => {
      for (let axis = 0; axis < size; axis++) if (bits[left * size + axis] !== bits[right * size + axis]) return false;
      return true;
    });
  for (let vertex = 0; vertex < count; vertex++) {
    let hash = 0x811c9dc5;
    for (const { size, bits } of attributes) for (let axis = 0; axis < size; axis++) hash = Math.imul(hash ^ bits[vertex * size + axis]!, 0x01000193) ^ (hash >>> 15);
    let slot = (hash ^ (hash >>> 13)) & mask;
    while (slots[slot] !== EMPTY && !same(kept[slots[slot]!]!, vertex)) slot = (slot + 1) & mask;
    if (slots[slot] === EMPTY) {
      slots[slot] = kept.length;
      kept.push(vertex);
    }
    index[vertex] = slots[slot]!;
  }
  const welded = new BufferGeometry();
  for (const { name, size, values } of attributes) {
    const array = new Float32Array(kept.length * size);
    kept.forEach((vertex, at) => array.set(values.subarray(vertex * size, (vertex + 1) * size), at * size));
    welded.setAttribute(name, new BufferAttribute(array, size));
  }
  welded.setIndex(new BufferAttribute(kept.length > 0xffff ? index : Uint16Array.from(index), 1));
  welded.computeBoundingBox();
  welded.computeBoundingSphere();
  return welded;
}
