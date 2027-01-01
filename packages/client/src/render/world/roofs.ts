import { isBuildingWall, type TileKindId, type TilePoint, type TileRect, type WallMaterialId } from '@containment/shared';
import { WALL_TOP } from '../../lowpoly/wallSet.ts';
import type { PieceBox } from './batchSheet.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { STEP_HEIGHT } from './worldScale.ts';

const BUILDING_REACH = 6000;

export interface RoofWall {
  readonly x: number;
  readonly y: number;
  readonly top: number;
  readonly kind: TileKindId;
}

export interface RoofBuilding {
  readonly id: number;
  readonly bounds: TileRect;
  readonly material: WallMaterialId;
  readonly eaves: number;
  readonly tiles: ReadonlySet<number>;
  readonly walls: readonly RoofWall[];
}

export interface RoofPlan {
  buildingAt(point: TilePoint): RoofBuilding | null;
  buildingsIn(region: TileRect): RoofBuilding[];
}

const AROUND: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const MATERIALS: readonly WallMaterialId[] = ['wall', 'brick', 'blockwork', 'cladding'];
const NO_PLAN: RoofPlan = { buildingAt: () => null, buildingsIn: () => [] };
const PLANS = new WeakMap<OwnedLayout, RoofPlan>();

const closesRoom = (kind: TileKindId): boolean => isBuildingWall(kind) || kind === 'glass' || kind === 'door' || kind === 'track';

export function roofPlanOf(layout: OwnedLayout): RoofPlan {
  const interiorAt = layout.interiorAt;
  if (!interiorAt) return NO_PLAN;
  const known = PLANS.get(layout);
  if (known) return known;
  const { width, height } = layout;
  const owners = new Map<number, RoofBuilding | null>();
  const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < width && y < height && interiorAt({ x, y });
  const describe = (members: ReadonlySet<number>): RoofBuilding => {
    let id = Infinity;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    let eaves = 0;
    const counts = new Map<WallMaterialId, number>();
    const walls: RoofWall[] = [];
    for (const at of members) {
      const x = at % width;
      const y = (at - x) / width;
      id = Math.min(id, at);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      if (inside(x, y)) continue;
      const kind = layout.tileAt({ x, y });
      const top = layout.heightAt({ x, y }) * STEP_HEIGHT + WALL_TOP;
      walls.push({ x, y, top, kind });
      if (kind !== 'track') eaves = Math.max(eaves, top);
      if (isBuildingWall(kind)) counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    const material = MATERIALS.reduce<WallMaterialId>((best, each) => ((counts.get(each) ?? 0) > (counts.get(best) ?? 0) ? each : best), 'wall');
    return { id, bounds: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }, material, eaves, tiles: members, walls };
  };
  const flood = (startX: number, startY: number): RoofBuilding | null => {
    const start = startY * width + startX;
    const members = new Set<number>([start]);
    const queue = [start];
    for (let next = 0; next < queue.length; next++) {
      if (queue.length > BUILDING_REACH) {
        for (const at of members) owners.set(at, null);
        return null;
      }
      const at = queue[next] as number;
      const x = at % width;
      const y = (at - x) / width;
      const room = inside(x, y);
      for (let n = 0; n < (room ? AROUND.length : 4); n++) {
        const [dx, dy] = AROUND[n] as readonly [number, number];
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const index = ny * width + nx;
        if (members.has(index)) continue;
        const roomBeside = inside(nx, ny);
        const joins = room ? (roomBeside ? n < 4 : closesRoom(layout.tileAt({ x: nx, y: ny }))) : roomBeside;
        if (!joins) continue;
        members.add(index);
        queue.push(index);
      }
    }
    const building = describe(members);
    for (const at of members) owners.set(at, building);
    return building;
  };
  const buildingAt = ({ x, y }: TilePoint): RoofBuilding | null => {
    if (x < 0 || y < 0 || x >= width || y >= height) return null;
    const at = y * width + x;
    const known = owners.get(at);
    if (known !== undefined) return known;
    if (inside(x, y)) return flood(x, y);
    if (!closesRoom(layout.tileAt({ x, y }))) return null;
    for (const [dx, dy] of AROUND) {
      if (!inside(x + dx, y + dy)) continue;
      if (owners.get((y + dy) * width + x + dx) === undefined) flood(x + dx, y + dy);
      return owners.get(at) ?? null;
    }
    return null;
  };
  const plan: RoofPlan = {
    buildingAt,
    buildingsIn: (region) => {
      const found = new Map<number, RoofBuilding>();
      for (let y = region.y; y < region.y + region.height; y++) {
        for (let x = region.x; x < region.x + region.width; x++) {
          const building = buildingAt({ x, y });
          if (building) found.set(building.id, building);
        }
      }
      return [...found.values()].sort((a, b) => a.id - b.id);
    },
  };
  PLANS.set(layout, plan);
  return plan;
}

export function storeysOver({ above }: OwnedLayout, point: TilePoint): number {
  let count = 0;
  while (above && count < above.length && above[count]!.tileAt(point) !== 'void') count++;
  return count;
}

export interface Block {
  readonly material: WallMaterialId;
  readonly eaves: number;
  readonly storeys: number;
}

export function blockAt(layout: OwnedLayout, point: TilePoint): Block | null {
  const building = roofPlanOf(layout).buildingAt(point);
  return building && { material: building.material, eaves: building.eaves, storeys: storeysOver(layout, point) };
}

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const grownBox = ([x0, y0, z0, x1, y1, z1]: PieceBox, margin: number): PieceBox => [x0 - margin, y0 - margin, z0 - margin, x1 + margin, y1 + margin, z1 + margin];

const PARALLEL = 1e-9;
const entersAt = (start: number, along: number, min: number, max: number): number => (Math.abs(along) < PARALLEL ? 0 : Math.min((min - start) / along, (max - start) / along));
const leavesAt = (start: number, along: number, min: number, max: number): number => (Math.abs(along) < PARALLEL ? 1 : Math.max((min - start) / along, (max - start) / along));

export function segmentHitsBox(from: Point3, to: Point3, box: PieceBox, margin = 0): boolean {
  const west = box[0] - margin;
  const east = box[3] + margin;
  if ((from.x < west && to.x < west) || (from.x > east && to.x > east)) return false;
  const north = box[2] - margin;
  const south = box[5] + margin;
  if ((from.z < north && to.z < north) || (from.z > south && to.z > south)) return false;
  const low = box[1] - margin;
  const high = box[4] + margin;
  if ((from.y < low && to.y < low) || (from.y > high && to.y > high)) return false;
  const x = to.x - from.x;
  const y = to.y - from.y;
  const z = to.z - from.z;
  const near = Math.max(0, entersAt(from.x, x, west, east), entersAt(from.y, y, low, high), entersAt(from.z, z, north, south));
  return near <= Math.min(1, leavesAt(from.x, x, west, east), leavesAt(from.y, y, low, high), leavesAt(from.z, z, north, south));
}

export interface GroundArea {
  west: number;
  north: number;
  east: number;
  south: number;
}

export function areaAround(points: readonly { readonly x: number; readonly z: number }[], margin: number): GroundArea {
  const area = { west: Infinity, north: Infinity, east: -Infinity, south: -Infinity };
  for (const { x, z } of points) {
    area.west = Math.min(area.west, x - margin);
    area.north = Math.min(area.north, z - margin);
    area.east = Math.max(area.east, x + margin);
    area.south = Math.max(area.south, z + margin);
  }
  return area;
}

export function widenArea(area: GroundArea, [west, , north, east, , south]: PieceBox): void {
  area.west = Math.min(area.west, west);
  area.north = Math.min(area.north, north);
  area.east = Math.max(area.east, east);
  area.south = Math.max(area.south, south);
}

export const areasMeet = (one: GroundArea, other: GroundArea): boolean => one.west <= other.east && one.east >= other.west && one.north <= other.south && one.south >= other.north;
