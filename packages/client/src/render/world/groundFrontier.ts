import type { RegionId, TileKindId, TilePoint } from '@containment/shared';

export const FRONTIER_REACH = 24;

const UNKNOWN = -2;
const NOWHERE = -1;
const DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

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
  const resolve = (point: TilePoint): RegionId | undefined => {
    const ward = source.wardAt(point);
    if (ward === undefined) return undefined;
    const kind = source.tileAt(point);
    if (grounds.get(ward) === kind) return ward;
    let worn = false;
    for (const [region, ground] of grounds) if (ground === kind && region !== ward) worn = true;
    if (!worn) return ward;
    for (let step = 1; step <= FRONTIER_REACH; step++) {
      for (const [dx, dy] of DIRECTIONS) {
        const other = wardOf(point.x + dx * step, point.y + dy * step);
        if (other !== undefined && other !== ward && grounds.get(other) === kind) return other;
      }
    }
    return ward;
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
