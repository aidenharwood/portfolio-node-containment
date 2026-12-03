import type { RegionId, TileKindId, TilePoint } from '@containment/shared';

export const FRONTIER_REACH = 24;

const UNKNOWN = -2;
const NOWHERE = -1;

const SEAM_WIDTH = 2;
const STRIDE = SEAM_WIDTH + 1;
const STRIDES: readonly (readonly [number, number])[] = Array.from({ length: (2 * STRIDE + 1) ** 2 }, (_, i) => [(i % (2 * STRIDE + 1)) - STRIDE, Math.floor(i / (2 * STRIDE + 1)) - STRIDE] as const).filter(([dx, dy]) => dx !== 0 || dy !== 0);

export interface FrontierSource {
  readonly width: number;
  readonly height: number;
  tileAt(point: TilePoint): TileKindId;
  wardAt(point: TilePoint): RegionId | undefined;
  readonly grounds: ReadonlyMap<RegionId, TileKindId>;
}

export function groundRegionsOf(source: FrontierSource): (point: TilePoint) => RegionId | undefined {
  const { width, height, grounds } = source;
  const regions: RegionId[] = [];
  const indexOf = (region: RegionId | undefined): number => {
    if (region === undefined) return NOWHERE;
    const known = regions.indexOf(region);
    return known >= 0 ? known : regions.push(region) - 1;
  };
  const cache = new Int8Array(width * height).fill(UNKNOWN);
  const probe = { x: 0, y: 0 };
  const wardOf = (x: number, y: number): RegionId | undefined => {
    probe.x = x;
    probe.y = y;
    return source.wardAt(probe);
  };
  const kindOf = (x: number, y: number): TileKindId => {
    probe.x = x;
    probe.y = y;
    return source.tileAt(probe);
  };
  const spills = new Map<TileKindId, Int8Array>();
  const spillOf = (kind: TileKindId): Int8Array => {
    const known = spills.get(kind);
    if (known) return known;
    const owner = new Int8Array(width * height).fill(NOWHERE);
    let queue: number[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const ward = wardOf(x, y);
        if (ward === undefined || grounds.get(ward) !== kind || kindOf(x, y) !== kind) continue;
        owner[y * width + x] = indexOf(ward);
        queue.push(y * width + x);
      }
    }
    for (let step = 1; step <= FRONTIER_REACH && queue.length > 0; step++) {
      const next: number[] = [];
      for (const at of queue) {
        const x = at % width;
        const y = (at - x) / width;
        const ward = wardOf(x, y);
        for (const [dx, dy] of STRIDES) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const there = ny * width + nx;
          if (owner[there] !== NOWHERE || kindOf(nx, ny) !== kind) continue;
          const beyond = wardOf(nx, ny);
          if (beyond === undefined || (Math.max(Math.abs(dx), Math.abs(dy)) > 1 && beyond === ward)) continue;
          owner[there] = owner[at] as number;
          next.push(there);
        }
      }
      queue = next;
    }
    spills.set(kind, owner);
    return owner;
  };
  const resolve = (point: TilePoint): RegionId | undefined => {
    const ward = source.wardAt(point);
    if (ward === undefined) return undefined;
    const kind = source.tileAt(point);
    if (grounds.get(ward) === kind) return ward;
    let worn = false;
    for (const [region, ground] of grounds) if (ground === kind && region !== ward) worn = true;
    if (!worn) return ward;
    const owner = spillOf(kind)[point.y * width + point.x] as number;
    return owner === NOWHERE ? ward : regions[owner];
  };
  return (point) => {
    if (point.x < 0 || point.y < 0 || point.x >= width || point.y >= height) return source.wardAt(point);
    const at = point.y * width + point.x;
    let index = cache[at] as number;
    if (index === UNKNOWN) {
      index = indexOf(resolve(point));
      cache[at] = index;
    }
    return index === NOWHERE ? undefined : regions[index];
  };
}
