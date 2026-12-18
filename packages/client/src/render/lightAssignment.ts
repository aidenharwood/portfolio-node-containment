import type { Vector3 } from 'three';

export interface AssignableLight {
  readonly position: Vector3;
}

export interface LightAssignment<T> {
  readonly lights: readonly T[];
  readonly edge: number;
}

export function assignLights<T extends AssignableLight>(lights: readonly T[], focus: Vector3, limit: number): LightAssignment<T> {
  if (limit <= 0) return { lights: [], edge: Infinity };
  // Keep the worst accepted lamp at the root. Break ties by input order
  // so symmetric streets keep the same lamps as a stable distance sort.
  type Candidate = { index: number; distance: number };
  const compare = (a: Candidate, b: Candidate) => a.distance - b.distance || a.index - b.index;
  const heap: Candidate[] = [];
  for (let index = 0; index < lights.length; index++) {
    const distance = lights[index]!.position.distanceToSquared(focus);
    if (heap.length < limit) {
      heap.push({ index, distance });
      if (heap.length === limit) heap.sort((a, b) => compare(b, a));
      continue;
    }
    const root = heap[0]!;
    if (distance >= root.distance) continue;
    root.index = index;
    root.distance = distance;
    let slot = 0;
    while (slot * 2 + 1 < heap.length) {
      let child = slot * 2 + 1;
      if (child + 1 < heap.length && compare(heap[child + 1]!, heap[child]!) > 0) child++;
      if (compare(root, heap[child]!) >= 0) break;
      heap[slot] = heap[child]!;
      slot = child;
    }
    heap[slot] = root;
  }
  const edge = lights.length > limit ? Math.sqrt(heap[0]!.distance) : Infinity;
  return { lights: heap.sort(compare).map(({ index }) => lights[index]!), edge };
}
