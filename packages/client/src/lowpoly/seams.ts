import { BufferAttribute, BufferGeometry } from 'three';
import { UNITS_PER_TILE } from './model.ts';

export const LIP_DEPTH = 4 / UNITS_PER_TILE;
const SPAN = 4096;
const LIFTED = 1e-3;

function cornerIds(geometry: BufferGeometry): Int32Array {
  const position = geometry.getAttribute('position');
  const joints = geometry.getAttribute('skinIndex');
  const known = new Map<number, number>();
  return Int32Array.from({ length: position.count }, (_, index) => {
    let key = joints?.getX(index) ?? 0;
    for (const along of [position.getX(index), position.getY(index), position.getZ(index)]) {
      const units = along * UNITS_PER_TILE;
      const whole = Math.round(units);
      if (Math.abs(units - whole) > LIFTED) return -1;
      key = key * SPAN + whole + SPAN / 2;
    }
    const id = known.get(key) ?? known.size;
    known.set(key, id);
    return id;
  });
}

export function openEdgesOf(geometry: BufferGeometry): (readonly [from: number, to: number])[] {
  const ids = cornerIds(geometry);
  const edges = new Map<number, [from: number, to: number, uses: number]>();
  for (let first = 0; first < ids.length; first += 3) {
    for (let side = 0; side < 3; side++) {
      const [from, to] = [first + side, first + ((side + 1) % 3)];
      const [low, high] = [Math.min(ids[from]!, ids[to]!), Math.max(ids[from]!, ids[to]!)];
      if (low < 0 || low === high) continue;
      const key = low * ids.length + high;
      const edge = edges.get(key);
      if (edge) edge[2]++;
      else edges.set(key, [from, to, 1]);
    }
  }
  return [...edges.values()].flatMap(([from, to, uses]) => (uses === 1 ? [[from, to] as const] : []));
}

export function lineOpenEdges(source: BufferGeometry): BufferGeometry {
  const edges = openEdgesOf(source);
  if (edges.length === 0) return source;
  const normal = source.getAttribute('normal');
  const { count } = normal;
  const corners = edges.flatMap(([from, to]) => [[from, 0], [from, 1], [to, 0], [to, 0], [from, 1], [to, 1]] as const);
  const lined = new BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const { itemSize, array } = attribute;
    const values = new (array.constructor as new (length: number) => typeof array)((count + corners.length) * itemSize);
    values.set(array);
    corners.forEach(([index, sunk], at) => {
      const start = (count + at) * itemSize;
      for (let axis = 0; axis < itemSize; axis++) values[start + axis] = array[index * itemSize + axis]! - (name === 'position' && sunk ? normal.getComponent(index, axis) * LIP_DEPTH : 0);
    });
    lined.setAttribute(name, new BufferAttribute(values, itemSize, attribute.normalized));
  }
  lined.boundingBox = source.boundingBox;
  lined.boundingSphere = source.boundingSphere;
  source.dispose();
  return lined;
}
