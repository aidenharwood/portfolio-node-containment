import type { GameContent, TileKindId, TilePoint } from '@containment/shared';
import type { ActiveZone } from '../../state/worldState.ts';

export interface Viewpoint {
  readonly tile: TilePoint;
  readonly yaw: number;
  readonly distance: number;
}

export const VIEW_DISTANCE = { least: 2.6, best: 4.4 } as const;

const YAWS = 24;
const SEARCH_RADIUS = 4;
const STRIDE = 0.25;
const SHOULDERS = [-0.45, 0, 0.45] as const;
const LENS_MARGIN = 0.4;
const STEEPEST_STEP = 2;
const WALL_AT_THE_BACK = 1.2;
const CROWDED_PENALTY = 0.6;
const STRAY_PENALTY = 0.3;
const LIGHT_YAW = Math.atan2(-4, 9);
const LIGHT_PREFERENCE = 0.5;
const ROOM_PREFERENCE = 2;
const SCENERY_REACH = 10;
const SCENERY_NEAREST = 2;
const SCENERY_CONE = Math.cos((34 * Math.PI) / 180);
const SCENERY_LIMIT = 2.4;
const PLAIN_SCENERY = 0.25;

interface Landmark {
  readonly x: number;
  readonly y: number;
  readonly weight: number;
}

function landmarksAround(zone: ActiveZone, content: GameContent, at: TilePoint): Landmark[] {
  const reach = SCENERY_REACH + SEARCH_RADIUS;
  return zone.definition.objects.flatMap(({ objectId, position }) => {
    if (Math.abs(position.x - at.x) > reach || Math.abs(position.y - at.y) > reach) return [];
    const definition = content.worldObjects.get(objectId);
    return definition ? [{ x: position.x, y: position.y, weight: definition.light ? 1 : PLAIN_SCENERY }] : [];
  });
}

const OPEN_AIR: ReadonlySet<TileKindId> = new Set(['void', 'fence', 'barrier']);

export const openToCamera = ({ grid, layout, definition }: ActiveZone, point: TilePoint): boolean =>
  grid.isWalkable(point) || (definition.definition.storey !== undefined && OPEN_AIR.has(layout.tileAt(point)));

function clearRun(zone: ActiveZone, tile: TilePoint, yaw: number, reach: number): number {
  const [forwardX, forwardY] = [Math.sin(yaw), Math.cos(yaw)];
  const floor = zone.layout.heightAt(tile);
  for (let along = STRIDE; along <= reach; along += STRIDE) {
    for (const shoulder of SHOULDERS) {
      const point = { x: Math.round(tile.x + forwardX * along + forwardY * shoulder), y: Math.round(tile.y + forwardY * along - forwardX * shoulder) };
      if (point.x === tile.x && point.y === tile.y) continue;
      if (!openToCamera(zone, point) || (zone.grid.isWalkable(point) && Math.abs(zone.layout.heightAt(point) - floor) > STEEPEST_STEP)) return along - STRIDE;
    }
  }
  return reach;
}

function sceneryBehind(landmarks: readonly Landmark[], tile: TilePoint, yaw: number): number {
  let seen = 0;
  for (const { x, y, weight } of landmarks) {
    const [dx, dy] = [x - tile.x, y - tile.y];
    const distance = Math.hypot(dx, dy);
    if (distance < SCENERY_NEAREST || distance > SCENERY_REACH) continue;
    if ((-dx * Math.sin(yaw) - dy * Math.cos(yaw)) / distance < SCENERY_CONE) continue;
    seen += weight * (1 - distance / (SCENERY_REACH + 1));
  }
  return Math.min(SCENERY_LIMIT, seen);
}

function standingTiles(zone: ActiveZone, at: TilePoint): TilePoint[] {
  const tiles: TilePoint[] = [];
  for (let dy = -SEARCH_RADIUS; dy <= SEARCH_RADIUS; dy++) {
    for (let dx = -SEARCH_RADIUS; dx <= SEARCH_RADIUS; dx++) {
      const tile = { x: at.x + dx, y: at.y + dy };
      if (Math.hypot(dx, dy) <= SEARCH_RADIUS && zone.grid.isWalkable(tile)) tiles.push(tile);
    }
  }
  return tiles;
}

export function viewpointFor(zone: ActiveZone, content: GameContent, at: TilePoint): Viewpoint {
  const landmarks = landmarksAround(zone, content, at);
  const reach = VIEW_DISTANCE.best + LENS_MARGIN;
  let best: Viewpoint = { tile: at, yaw: LIGHT_YAW, distance: VIEW_DISTANCE.least };
  let bestScore = -Infinity;
  for (const tile of standingTiles(zone, at)) {
    const stray = Math.hypot(tile.x - at.x, tile.y - at.y) * STRAY_PENALTY;
    for (let step = 0; step < YAWS; step++) {
      const yaw = LIGHT_YAW + (step / YAWS) * Math.PI * 2;
      const distance = clearRun(zone, tile, yaw, reach) - LENS_MARGIN;
      const shortfall = distance < VIEW_DISTANCE.least ? SCENERY_LIMIT + ROOM_PREFERENCE : 0;
      const crowded = clearRun(zone, tile, yaw + Math.PI, WALL_AT_THE_BACK) < WALL_AT_THE_BACK ? CROWDED_PENALTY : 0;
      const score = (distance / VIEW_DISTANCE.best) * ROOM_PREFERENCE + sceneryBehind(landmarks, tile, yaw) + Math.cos(yaw - LIGHT_YAW) * LIGHT_PREFERENCE - stray - crowded - shortfall;
      if (score <= bestScore) continue;
      bestScore = score;
      best = { tile, yaw, distance: Math.max(VIEW_DISTANCE.least, distance) };
    }
  }
  return best;
}
