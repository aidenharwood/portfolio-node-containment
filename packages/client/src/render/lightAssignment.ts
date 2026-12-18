import type { Vector3 } from 'three';

export interface AssignableLight {
  readonly position: Vector3;
}

export interface LightAssignment<T> {
  readonly lights: readonly T[];
  readonly edge: number;
}

interface Candidate {
  index: number;
  distance: number;
}

const nearerOrEarlier = (a: Candidate, b: Candidate): number => a.distance - b.distance || a.index - b.index;

function sinkFarthestKept(farthestFirst: Candidate[], replacement: Candidate): void {
  let slot = 0;
  while (slot * 2 + 1 < farthestFirst.length) {
    let child = slot * 2 + 1;
    if (child + 1 < farthestFirst.length && nearerOrEarlier(farthestFirst[child + 1]!, farthestFirst[child]!) > 0) child++;
    if (nearerOrEarlier(replacement, farthestFirst[child]!) >= 0) break;
    farthestFirst[slot] = farthestFirst[child]!;
    slot = child;
  }
  farthestFirst[slot] = replacement;
}

export function assignLights<T extends AssignableLight>(lights: readonly T[], focus: Vector3, limit: number): LightAssignment<T> {
  if (limit <= 0) return { lights: [], edge: Infinity };
  const kept: Candidate[] = [];
  for (let index = 0; index < lights.length; index++) {
    const distance = lights[index]!.position.distanceToSquared(focus);
    if (kept.length < limit) {
      kept.push({ index, distance });
      if (kept.length === limit) kept.sort((a, b) => nearerOrEarlier(b, a));
      continue;
    }
    const farthestKept = kept[0]!;
    if (distance >= farthestKept.distance) continue;
    farthestKept.index = index;
    farthestKept.distance = distance;
    sinkFarthestKept(kept, farthestKept);
  }
  const edge = lights.length > limit ? Math.sqrt(kept[0]!.distance) : Infinity;
  return { lights: kept.sort(nearerOrEarlier).map(({ index }) => lights[index]!), edge };
}
