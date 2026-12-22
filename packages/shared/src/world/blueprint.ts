import type { AreaDefinition } from './district.ts';
import { rectContains, tileKey, type Facing, type TilePoint, type TileRect } from './geometry.ts';
import { PLAYER_SCALE } from './playerScale.ts';
import { CLIFF_DROP, isOutdoorFloor, MAP_LEGEND, MAX_TERRAIN_HEIGHT, TILE_KINDS, type EdgeTileKindId, type TileKindId, type WallMaterialId } from './tiles.ts';

export type RoomShape = 'rect' | 'octagon' | 'round';

export type ExitSide = 'north' | 'east' | 'south' | 'west';

export interface RoomStep {
  readonly kind: 'room';
  readonly id: string;
  readonly rect: TileRect;
  readonly floor: TileKindId;
  readonly shape: RoomShape;
  readonly edge?: EdgeTileKindId;
  readonly wall?: WallMaterialId;
}

export interface LinkStep {
  readonly kind: 'link';
  readonly from: string;
  readonly to: string;
  readonly width: number;
  readonly floor: TileKindId;
  readonly offset?: number;
}

export interface ExitStep {
  readonly kind: 'exit';
  readonly id: string;
  readonly room: string;
  readonly side: ExitSide;
  readonly width: number;
  readonly offset?: number;
  readonly gate: boolean;
  readonly floor?: TileKindId;
}

export interface PatchStep {
  readonly kind: 'patch';
  readonly rect: TileRect;
  readonly tile: TileKindId;
}

export interface PillarsStep {
  readonly kind: 'pillars';
  readonly room: string;
  readonly everyX: number;
  readonly everyY: number;
  readonly inset: number;
}

export interface HollowStep {
  readonly kind: 'hollow';
  readonly rect: TileRect;
}

export interface BuildingDoor {
  readonly side: ExitSide;
  readonly width: number;
  readonly offset?: number;
}

export interface BuildingStep {
  readonly kind: 'building';
  readonly id: string;
  readonly rect: TileRect;
  readonly floor: TileKindId;
  readonly wall: WallMaterialId;
  readonly edge?: EdgeTileKindId;
  readonly doors: readonly BuildingDoor[];
}

export interface TrackStep {
  readonly kind: 'track';
  readonly points: readonly TilePoint[];
}

export interface RiseStep {
  readonly kind: 'rise';
  readonly rect: TileRect;
  readonly height: number;
  readonly shape?: RoomShape;
}

export interface RampStep {
  readonly kind: 'ramp';
  readonly rect: TileRect;
  readonly side: ExitSide;
  readonly from: number;
  readonly to: number;
}

export type BlueprintStep = RoomStep | BuildingStep | LinkStep | ExitStep | PatchStep | PillarsStep | HollowStep | TrackStep | RiseStep | RampStep;

export const TRACK_GAUGE = 2;

export interface DistrictExit {
  readonly side: ExitSide;
  readonly tiles: readonly TilePoint[];
  readonly gate: boolean;
}

export interface PaintedTile {
  readonly x: number;
  readonly y: number;
  readonly tile: TileKindId;
}

export interface PaintedHeight {
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

export interface Blueprint {
  readonly size: { readonly width: number; readonly height: number };
  readonly steps: readonly BlueprintStep[];
  readonly map: readonly string[];
  readonly heights?: readonly string[];
  heightAt(point: TilePoint): number;
  readonly rooms: Readonly<Record<string, TileRect>>;
  readonly shapes: Readonly<Record<string, RoomShape>>;
  readonly exits: Readonly<Record<string, DistrictExit>>;
  readonly links: Readonly<Record<string, readonly TilePoint[]>>;
  at(room: string, dx: number, dy: number): TilePoint;
  spot(room: string, dx: number, dy: number): TilePoint;
  center(room: string): TilePoint;
  linkTile(from: string, to: string, index?: number): TilePoint;
  area(room: string, name: string, options?: { readonly safe?: boolean; readonly multiCombat?: boolean }): AreaDefinition;
  scatter(room: string, count: number, seed: string, avoid?: readonly TilePoint[]): TilePoint[];
  scatterAlongWalls(room: string, count: number, seed: string, avoid?: readonly TilePoint[]): WallSpot[];
}

export interface WallSpot {
  readonly position: TilePoint;
  readonly facing: Facing;
}

const WALL_SIDES: readonly { readonly facing: Facing; readonly toWall: TilePoint }[] = [
  { facing: 'south', toWall: { x: 0, y: -1 } },
  { facing: 'north', toWall: { x: 0, y: 1 } },
  { facing: 'east', toWall: { x: -1, y: 0 } },
  { facing: 'west', toWall: { x: 1, y: 0 } },
];

export const room = (id: string, x: number, y: number, width: number, height: number, floor: TileKindId, shape: RoomShape = 'rect', edge?: EdgeTileKindId): RoomStep => ({
  kind: 'room',
  id,
  rect: { x, y, width, height },
  floor,
  shape,
  ...(edge === undefined ? {} : { edge }),
});

export const link = (from: string, to: string, width: number, floor: TileKindId = 'door', offset?: number): LinkStep => ({
  kind: 'link',
  from,
  to,
  width,
  floor,
  ...(offset === undefined ? {} : { offset }),
});

export const exit = (
  id: string,
  roomId: string,
  side: ExitSide,
  width: number,
  options: { readonly offset?: number; readonly gate?: boolean; readonly floor?: TileKindId } = {},
): ExitStep => ({
  kind: 'exit',
  id,
  room: roomId,
  side,
  width,
  gate: options.gate ?? false,
  ...(options.offset === undefined ? {} : { offset: options.offset }),
  ...(options.floor === undefined ? {} : { floor: options.floor }),
});

export const patch = (x: number, y: number, width: number, height: number, tile: TileKindId): PatchStep => ({
  kind: 'patch',
  rect: { x, y, width, height },
  tile,
});

export const pillars = (roomId: string, everyX: number, everyY: number, inset = 3): PillarsStep => ({ kind: 'pillars', room: roomId, everyX, everyY, inset });

export const track = (...points: readonly (readonly [number, number])[]): TrackStep => ({ kind: 'track', points: points.map(([x, y]) => ({ x, y })) });

export function trackBed(points: readonly TilePoint[]): TileRect[] {
  if (points.length < 2) throw new Error('A track needs at least two points.');
  return points.slice(1).map((to, index) => {
    const from = points[index] as TilePoint;
    if (from.x !== to.x && from.y !== to.y) throw new Error(`Track from ${from.x},${from.y} to ${to.x},${to.y} is not straight.`);
    const x = Math.min(from.x, to.x);
    const y = Math.min(from.y, to.y);
    return { x, y, width: Math.abs(to.x - from.x) + TRACK_GAUGE, height: Math.abs(to.y - from.y) + TRACK_GAUGE };
  });
}

export const hollow = (x: number, y: number, width: number, height: number): HollowStep => ({ kind: 'hollow', rect: { x, y, width, height } });

export const rise = (x: number, y: number, width: number, height: number, level: number, shape: RoomShape = 'rect'): RiseStep => ({
  kind: 'rise',
  rect: { x, y, width, height },
  height: level,
  ...(shape === 'rect' ? {} : { shape }),
});

export const ramp = (x: number, y: number, width: number, height: number, side: ExitSide, from: number, to: number): RampStep => ({
  kind: 'ramp',
  rect: { x, y, width, height },
  side,
  from,
  to,
});

export const encodeHeight = (height: number): string => height.toString(36);

export const decodeHeight = (symbol: string | undefined): number => (symbol === undefined ? 0 : parseInt(symbol, 36) || 0);

const SYMBOL_OF = new Map<TileKindId, string>(Object.entries(MAP_LEGEND).map(([symbol, kind]) => [kind, symbol]));

const NEIGHBOURS: readonly TilePoint[] = [
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 1 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];

const STEP_INTO: Readonly<Record<ExitSide, TilePoint>> = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
};

export function isInsideShape(shape: RoomShape, rect: TileRect, point: TilePoint): boolean {
  if (!rectContains(rect, point)) return false;
  const dx = point.x - rect.x;
  const dy = point.y - rect.y;
  if (shape === 'rect') return true;
  if (shape === 'octagon') {
    const cut = Math.floor(Math.min(rect.width, rect.height) / 4);
    const fromLeft = dx;
    const fromRight = rect.width - 1 - dx;
    const fromTop = dy;
    const fromBottom = rect.height - 1 - dy;
    return fromLeft + fromTop >= cut && fromRight + fromTop >= cut && fromLeft + fromBottom >= cut && fromRight + fromBottom >= cut;
  }
  const nx = (dx + 0.5 - rect.width / 2) / (rect.width / 2);
  const ny = (dy + 0.5 - rect.height / 2) / (rect.height / 2);
  return nx * nx + ny * ny <= 1;
}

export function rampHeightAt(ramp: Omit<RampStep, 'kind'>, point: TilePoint): number {
  const { rect, side, from, to } = ramp;
  const length = side === 'north' || side === 'south' ? rect.height : rect.width;
  const levels = Math.abs(to - from) + 1;
  if (length < levels) throw new Error(`Blueprint ramp at ${rect.x},${rect.y} is too steep: climbing ${levels - 1} steps needs ${levels} tiles, and it has ${length}.`);
  const along = side === 'north' ? rect.y + rect.height - 1 - point.y : side === 'south' ? point.y - rect.y : side === 'west' ? rect.x + rect.width - 1 - point.x : point.x - rect.x;
  return from + Math.sign(to - from) * Math.floor((along * levels) / length);
}

export function findCliffs(
  width: number,
  height: number,
  walkableAt: (point: TilePoint) => boolean,
  heightAt: (point: TilePoint) => number,
): TilePoint[] {
  const cliffs: TilePoint[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const point = { x, y };
      const own = heightAt(point);
      if (own < CLIFF_DROP || !walkableAt(point)) continue;
      const drops = NEIGHBOURS.some((offset) => {
        const beside = { x: x + offset.x, y: y + offset.y };
        return own - heightAt(beside) >= CLIFF_DROP && walkableAt(beside);
      });
      if (drops) cliffs.push(point);
    }
  }
  return cliffs;
}

export interface BlueprintBase {
  readonly tiles: readonly TileKindId[];
  readonly heights: readonly number[];
  readonly rooms: Readonly<Record<string, TileRect>>;
}

function seededRandom(seed: string): () => number {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function overlapStart(aStart: number, aLength: number, bStart: number, bLength: number, width: number, offset: number | undefined): number | undefined {
  const start = Math.max(aStart, bStart);
  const end = Math.min(aStart + aLength, bStart + bLength);
  if (end - start < width) return undefined;
  return offset === undefined ? start + Math.floor((end - start - width) / 2) : start + offset;
}

export function drawBlueprint(
  size: { readonly width: number; readonly height: number },
  steps: readonly BlueprintStep[],
  painted: readonly PaintedTile[] = [],
  paintedHeights: readonly PaintedHeight[] = [],
  base?: BlueprintBase,
): Blueprint {
  const { width, height } = size;
  if (base && (base.tiles.length !== width * height || base.heights.length !== width * height)) {
    throw new Error(`Blueprint base is ${base.tiles.length} tiles; the blueprint is ${width}x${height}.`);
  }
  const tiles: TileKindId[] = base ? [...base.tiles] : new Array(width * height).fill('void');
  const elevation: number[] = base ? [...base.heights] : new Array(width * height).fill(0);
  const baseVoid = new Set<number>();
  if (base) for (let index = 0; index < tiles.length; index++) if (tiles[index] === 'void') baseVoid.add(index);
  const buildings: BuildingStep[] = [];
  const rooms: Record<string, TileRect> = {};
  const shapes: Record<string, RoomShape> = {};
  const exits: Record<string, DistrictExit> = {};
  const links: Record<string, TilePoint[]> = {};
  const hollows: TileRect[] = [];
  const floors: Record<string, TileKindId> = {};
  const edges: Record<string, EdgeTileKindId> = {};
  const materials: Record<string, WallMaterialId> = {};
  if (base) {
    for (const [id, rect] of Object.entries(base.rooms)) {
      rooms[id] = rect;
      shapes[id] = 'rect';
    }
  }

  const inBounds = ({ x, y }: TilePoint): boolean => x >= 0 && y >= 0 && x < width && y < height;
  const tileAt = (point: TilePoint): TileKindId => (inBounds(point) ? (tiles[point.y * width + point.x] as TileKindId) : 'void');
  const setTile = (point: TilePoint, tile: TileKindId): void => {
    if (!inBounds(point)) throw new Error(`Blueprint tile ${point.x},${point.y} is outside ${width}x${height}.`);
    tiles[point.y * width + point.x] = tile;
  };
  const elevationAt = (point: TilePoint): number => (inBounds(point) ? (elevation[point.y * width + point.x] as number) : 0);
  const setElevation = (point: TilePoint, value: number, what: string): void => {
    if (!inBounds(point)) throw new Error(`Blueprint ${what} tile ${point.x},${point.y} is outside ${width}x${height}.`);
    if (!Number.isInteger(value) || value < 0 || value > MAX_TERRAIN_HEIGHT) throw new Error(`Blueprint ${what} height ${value} is not a whole step from 0 to ${MAX_TERRAIN_HEIGHT}.`);
    elevation[point.y * width + point.x] = value;
  };
  const rectOf = (roomId: string): TileRect => {
    const rect = rooms[roomId];
    if (!rect) throw new Error(`Blueprint has no room "${roomId}".`);
    return rect;
  };

  const carveInto = (from: TilePoint, direction: TilePoint, rect: TileRect, floor: TileKindId): void => {
    let point = from;
    while (rectContains(rect, point) && tileAt(point) === 'void') {
      setTile(point, floor);
      point = { x: point.x + direction.x, y: point.y + direction.y };
    }
  };

  const drawRoom = (step: RoomStep): void => {
    rooms[step.id] = step.rect;
    shapes[step.id] = step.shape;
    floors[step.id] = step.floor;
    if (step.edge) edges[step.id] = step.edge;
    if (step.wall) materials[step.id] = step.wall;
    for (let y = step.rect.y; y < step.rect.y + step.rect.height; y++) {
      for (let x = step.rect.x; x < step.rect.x + step.rect.width; x++) {
        if (isInsideShape(step.shape, step.rect, { x, y })) setTile({ x, y }, step.floor);
      }
    }
  };

  const drawLink = (step: LinkStep): void => {
    const a = rectOf(step.from);
    const b = rectOf(step.to);
    const key = `${step.from}>${step.to}`;
    const aboveGap = a.y + a.height <= b.y ? { top: a.y + a.height, bottom: b.y, towardsA: -1 } : b.y + b.height <= a.y ? { top: b.y + b.height, bottom: a.y, towardsA: 1 } : undefined;
    const besideGap = a.x + a.width <= b.x ? { left: a.x + a.width, right: b.x, towardsA: -1 } : b.x + b.width <= a.x ? { left: b.x + b.width, right: a.x, towardsA: 1 } : undefined;
    const column = aboveGap && overlapStart(a.x, a.width, b.x, b.width, step.width, step.offset);
    const row = besideGap && overlapStart(a.y, a.height, b.y, b.height, step.width, step.offset);

    if (aboveGap && column !== undefined) {
      const firstRow = aboveGap.towardsA < 0 ? aboveGap.top : aboveGap.bottom - 1;
      links[key] = [];
      for (let x = column; x < column + step.width; x++) {
        for (let y = aboveGap.top; y < aboveGap.bottom; y++) setTile({ x, y }, step.floor);
        carveInto({ x, y: aboveGap.top - 1 }, { x: 0, y: -1 }, aboveGap.towardsA < 0 ? a : b, step.floor);
        carveInto({ x, y: aboveGap.bottom }, { x: 0, y: 1 }, aboveGap.towardsA < 0 ? b : a, step.floor);
        links[key].push({ x, y: firstRow });
      }
      return;
    }
    if (besideGap && row !== undefined) {
      const firstColumn = besideGap.towardsA < 0 ? besideGap.left : besideGap.right - 1;
      links[key] = [];
      for (let y = row; y < row + step.width; y++) {
        for (let x = besideGap.left; x < besideGap.right; x++) setTile({ x, y }, step.floor);
        carveInto({ x: besideGap.left - 1, y }, { x: -1, y: 0 }, besideGap.towardsA < 0 ? a : b, step.floor);
        carveInto({ x: besideGap.right, y }, { x: 1, y: 0 }, besideGap.towardsA < 0 ? b : a, step.floor);
        links[key].push({ x: firstColumn, y });
      }
      return;
    }
    throw new Error(`Blueprint rooms "${step.from}" and "${step.to}" do not face each other across a gap ${step.width} wide.`);
  };

  const drawExit = (step: ExitStep): void => {
    const rect = rectOf(step.room);
    const vertical = step.side === 'north' || step.side === 'south';
    const span = vertical ? rect.width : rect.height;
    const start = (vertical ? rect.x : rect.y) + (step.offset ?? Math.floor((span - step.width) / 2));
    const floor = step.floor ?? (floors[step.room] as TileKindId);
    const into = STEP_INTO[step.side];
    const edgeTiles: TilePoint[] = [];
    for (let along = start; along < start + step.width; along++) {
      const edge: TilePoint = vertical ? { x: along, y: step.side === 'north' ? 0 : height - 1 } : { x: step.side === 'west' ? 0 : width - 1, y: along };
      const inside: TilePoint = vertical
        ? { x: along, y: step.side === 'north' ? rect.y : rect.y + rect.height - 1 }
        : { x: step.side === 'west' ? rect.x : rect.x + rect.width - 1, y: along };
      for (let point = { x: inside.x + into.x, y: inside.y + into.y }; inBounds(point); point = { x: point.x + into.x, y: point.y + into.y }) setTile(point, floor);
      carveInto(inside, { x: -into.x, y: -into.y }, rect, floor);
      edgeTiles.push(edge);
    }
    exits[step.id] = { side: step.side, tiles: edgeTiles, gate: step.gate };
  };

  const drawPatch = (step: PatchStep): void => {
    for (let y = step.rect.y; y < step.rect.y + step.rect.height; y++) {
      for (let x = step.rect.x; x < step.rect.x + step.rect.width; x++) setTile({ x, y }, step.tile);
    }
  };

  const drawBuilding = (step: BuildingStep): void => {
    const { rect } = step;
    if (Math.min(rect.width, rect.height) < PLAYER_SCALE.room) throw new Error(`Building "${step.id}" is ${rect.width}×${rect.height} inside; a building a person walks into is at least ${PLAYER_SCALE.room} tiles across.`);
    for (let y = rect.y - 1; y <= rect.y + rect.height; y++) {
      for (let x = rect.x - 1; x <= rect.x + rect.width; x++) setTile({ x, y }, step.edge ?? 'void');
    }
    drawRoom({ kind: 'room', id: step.id, rect, floor: step.floor, shape: 'rect', wall: step.wall });
    const doorTiles: TilePoint[] = [];
    for (const door of step.doors) {
      const vertical = door.side === 'north' || door.side === 'south';
      const span = vertical ? rect.width : rect.height;
      const start = (vertical ? rect.x : rect.y) + (door.offset ?? Math.floor((span - door.width) / 2));
      for (let along = start; along < start + door.width; along++) {
        const point: TilePoint = vertical
          ? { x: along, y: door.side === 'north' ? rect.y - 1 : rect.y + rect.height }
          : { x: door.side === 'west' ? rect.x - 1 : rect.x + rect.width, y: along };
        setTile(point, 'door');
        doorTiles.push(point);
      }
    }
    links[`${step.id}>outside`] = doorTiles;
  };

  const drawRise = (step: RiseStep): void => {
    for (let y = step.rect.y; y < step.rect.y + step.rect.height; y++) {
      for (let x = step.rect.x; x < step.rect.x + step.rect.width; x++) {
        if (isInsideShape(step.shape ?? 'rect', step.rect, { x, y })) setElevation({ x, y }, step.height, 'rise');
      }
    }
  };

  const drawRamp = (step: RampStep): void => {
    const { rect } = step;
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      for (let x = rect.x; x < rect.x + rect.width; x++) setElevation({ x, y }, rampHeightAt(step, { x, y }), 'ramp');
    }
  };

  const drawPillars = (step: PillarsStep): void => {
    const rect = rectOf(step.room);
    for (let y = rect.y + step.inset; y < rect.y + rect.height - step.inset; y += step.everyY) {
      for (let x = rect.x + step.inset; x < rect.x + rect.width - step.inset; x += step.everyX) {
        if (TILE_KINDS[tileAt({ x, y })].walkable) setTile({ x, y }, 'wall');
      }
    }
  };

  for (const step of steps) {
    if (step.kind === 'room') drawRoom(step);
    else if (step.kind === 'building') {
      drawBuilding(step);
      buildings.push(step);
    } else if (step.kind === 'rise') drawRise(step);
    else if (step.kind === 'ramp') drawRamp(step);
    else if (step.kind === 'link') drawLink(step);
    else if (step.kind === 'exit') drawExit(step);
    else if (step.kind === 'patch') drawPatch(step);
    else if (step.kind === 'hollow') hollows.push(step.rect);
    else if (step.kind === 'track') for (const rect of trackBed(step.points)) drawPatch({ kind: 'patch', rect, tile: 'track' });
    else drawPillars(step);
  }

  const needsWall = (point: TilePoint): boolean =>
    !hollows.some((rect) => rectContains(rect, point)) &&
    !baseVoid.has(point.y * width + point.x) &&
    NEIGHBOURS.some((offset) => {
      const neighbour = tileAt({ x: point.x + offset.x, y: point.y + offset.y });
      return neighbour !== 'void' && TILE_KINDS[neighbour].structure !== 'wall';
    });
  const edgeOf = (points: readonly TilePoint[]): EdgeTileKindId => {
    for (const point of points) {
      const owner = Object.keys(rooms).reverse().find((roomId) => rectContains(rectOf(roomId), point));
      const edge = owner === undefined ? undefined : edges[owner];
      if (edge) return edge;
    }
    return 'barrier';
  };
  const materialOf = (points: readonly TilePoint[]): WallMaterialId => {
    for (const point of points) {
      const owner = Object.keys(rooms).reverse().find((roomId) => rectContains(rectOf(roomId), point));
      const material = owner === undefined ? undefined : materials[owner];
      if (material) return material;
    }
    return 'wall';
  };
  const wallFor = (point: TilePoint): TileKindId => {
    const floorsBeside = NEIGHBOURS.map((offset) => ({ x: point.x + offset.x, y: point.y + offset.y })).filter((beside) => {
      const kind = tileAt(beside);
      return kind !== 'void' && TILE_KINDS[kind].structure !== 'wall';
    });
    const indoors = floorsBeside.filter((beside) => !isOutdoorFloor(tileAt(beside)));
    if (floorsBeside.length === 0) return 'wall';
    if (indoors.length > 0) return materialOf(indoors);
    return edgeOf(floorsBeside);
  };
  const walls: { readonly point: TilePoint; readonly tile: TileKindId }[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tileAt({ x, y }) === 'void' && needsWall({ x, y })) walls.push({ point: { x, y }, tile: wallFor({ x, y }) });
    }
  }
  for (const wall of walls) setTile(wall.point, wall.tile);
  for (const paint of painted) setTile(paint, paint.tile);
  for (const paint of paintedHeights) setElevation(paint, paint.height, 'painted');

  for (const wall of walls) {
    const ground = NEIGHBOURS.map((offset) => ({ x: wall.point.x + offset.x, y: wall.point.y + offset.y })).filter((beside) => {
      const kind = tileAt(beside);
      return kind !== 'void' && TILE_KINDS[kind].structure !== 'wall';
    });
    if (ground.length > 0) elevation[wall.point.y * width + wall.point.x] = Math.max(...ground.map(elevationAt));
  }

  for (const building of buildings) {
    const { rect } = building;
    const level = elevationAt(rect);
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      for (let x = rect.x; x < rect.x + rect.width; x++) {
        if (elevationAt({ x, y }) !== level) {
          throw new Error(`Blueprint building "${building.id}" does not stand on level ground: ${rect.x},${rect.y} is step ${level} and ${x},${y} is step ${elevationAt({ x, y })}.`);
        }
      }
    }
  }

  const walkableAt = (point: TilePoint): boolean => TILE_KINDS[tileAt(point)].walkable;
  const doorways = new Map<string, string>();
  for (const [name, exitDefinition] of Object.entries(exits)) for (const tile of exitDefinition.tiles) doorways.set(tileKey(tile), `exit "${name}"`);
  for (const [name, linkTiles] of Object.entries(links)) for (const tile of linkTiles) doorways.set(tileKey(tile), `link "${name}"`);
  const cliffs = findCliffs(width, height, walkableAt, elevationAt);
  for (const point of cliffs) {
    const doorway = doorways.get(tileKey(point)) ?? (tileAt(point) === 'door' ? 'door' : undefined);
    if (!doorway) continue;
    const own = elevationAt(point);
    const drop = NEIGHBOURS.reduce((deepest, offset) => {
      const beside = { x: point.x + offset.x, y: point.y + offset.y };
      return walkableAt(beside) ? Math.max(deepest, own - elevationAt(beside)) : deepest;
    }, 0);
    throw new Error(`Blueprint ${doorway} at ${point.x},${point.y} would be cliff: the ground beside it drops ${drop} steps.`);
  }
  for (const cliff of cliffs) setTile(cliff, 'cliff');
  for (let index = 0; index < tiles.length; index++) if (tiles[index] === 'void') elevation[index] = 0;

  const map = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => SYMBOL_OF.get(tiles[y * width + x] as TileKindId) as string).join(''),
  );
  const heights = elevation.some((value) => value > 0)
    ? Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => encodeHeight(elevation[y * width + x] as number)).join(''))
    : undefined;

  const spot = (roomId: string, dx: number, dy: number): TilePoint => {
    const rect = rectOf(roomId);
    const point = { x: rect.x + dx, y: rect.y + dy };
    if (!rectContains(rect, point)) throw new Error(`Blueprint point ${dx},${dy} is outside room "${roomId}" (${rect.width}x${rect.height}).`);
    return point;
  };

  const at = (roomId: string, dx: number, dy: number): TilePoint => {
    const point = spot(roomId, dx, dy);
    if (!TILE_KINDS[tileAt(point)].walkable) throw new Error(`Blueprint point ${dx},${dy} in room "${roomId}" is ${tileAt(point)}, not floor.`);
    return point;
  };

  const scatter = (roomId: string, count: number, seed: string, avoid: readonly TilePoint[] = []): TilePoint[] => {
    const rect = rectOf(roomId);
    const taken = new Set(avoid.map(tileKey));
    const isOpenFloor = (point: TilePoint): boolean => TILE_KINDS[tileAt(point)].walkable && tileAt(point) !== 'door';
    const candidates: TilePoint[] = [];
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      for (let x = rect.x; x < rect.x + rect.width; x++) {
        const point = { x, y };
        if (taken.has(tileKey(point)) || !isOpenFloor(point)) continue;
        if (NEIGHBOURS.every((offset) => isOpenFloor({ x: x + offset.x, y: y + offset.y }))) candidates.push(point);
      }
    }
    const random = seededRandom(`${roomId}:${seed}`);
    for (let index = candidates.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1));
      [candidates[index], candidates[swap]] = [candidates[swap] as TilePoint, candidates[index] as TilePoint];
    }
    for (let spacing = 6; spacing >= 1; spacing--) {
      const chosen: TilePoint[] = [];
      for (const candidate of candidates) {
        if (chosen.length === count) break;
        const clear = [...chosen, ...avoid].every((other) => Math.max(Math.abs(other.x - candidate.x), Math.abs(other.y - candidate.y)) >= spacing);
        if (clear) chosen.push(candidate);
      }
      if (chosen.length === count) return chosen;
    }
    throw new Error(`Blueprint room "${roomId}" has no room to scatter ${count} placements.`);
  };

  const scatterAlongWalls = (roomId: string, count: number, seed: string, avoid: readonly TilePoint[] = []): WallSpot[] => {
    const rect = rectOf(roomId);
    const taken = new Set(avoid.map(tileKey));
    const isWall = (point: TilePoint): boolean => TILE_KINDS[tileAt(point)].structure === 'wall';
    const isClearFloor = (point: TilePoint): boolean => TILE_KINDS[tileAt(point)].walkable && tileAt(point) !== 'door' && tileAt(point) !== 'hazard';
    const nearDoor = (point: TilePoint): boolean => {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (tileAt({ x: point.x + dx, y: point.y + dy }) === 'door') return true;
        }
      }
      return false;
    };
    const candidates: WallSpot[] = [];
    for (let y = rect.y; y < rect.y + rect.height; y++) {
      for (let x = rect.x; x < rect.x + rect.width; x++) {
        const position = { x, y };
        if (taken.has(tileKey(position)) || !isClearFloor(position) || nearDoor(position)) continue;
        const sides = WALL_SIDES.filter(({ toWall }) => isWall({ x: x + toWall.x, y: y + toWall.y }));
        const side = sides[0];
        if (sides.length !== 1 || !side) continue;
        const { toWall } = side;
        const along = { x: toWall.y, y: toWall.x };
        const wallRuns = [-1, 1].every((step) => isWall({ x: x + toWall.x + along.x * step, y: y + toWall.y + along.y * step }));
        const open = [
          { x: x + along.x, y: y + along.y },
          { x: x - along.x, y: y - along.y },
          { x: x - toWall.x, y: y - toWall.y },
          { x: x - toWall.x * 2, y: y - toWall.y * 2 },
          { x: x - toWall.x + along.x, y: y - toWall.y + along.y },
          { x: x - toWall.x - along.x, y: y - toWall.y - along.y },
        ].every(isClearFloor);
        if (wallRuns && open) candidates.push({ position, facing: side.facing });
      }
    }
    const random = seededRandom(`${roomId}:${seed}:walls`);
    for (let index = candidates.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1));
      [candidates[index], candidates[swap]] = [candidates[swap] as WallSpot, candidates[index] as WallSpot];
    }
    let best: WallSpot[] = [];
    for (let spacing = 6; spacing >= 2; spacing--) {
      const chosen: WallSpot[] = [];
      for (const candidate of candidates) {
        if (chosen.length === count) break;
        const others = [...chosen.map((spot) => spot.position), ...avoid];
        if (others.every((other) => Math.max(Math.abs(other.x - candidate.position.x), Math.abs(other.y - candidate.position.y)) >= spacing)) chosen.push(candidate);
      }
      if (chosen.length === count) return chosen;
      if (chosen.length > best.length) best = chosen;
    }
    return best;
  };

  return {
    size,
    steps,
    map,
    ...(heights === undefined ? {} : { heights }),
    heightAt: elevationAt,
    rooms,
    shapes,
    exits,
    links,
    at,
    spot,
    center: (roomId) => {
      const rect = rectOf(roomId);
      return { x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2) };
    },
    linkTile: (from, to, index = 0) => {
      const tile = links[`${from}>${to}`]?.[index];
      if (!tile) throw new Error(`Blueprint has no link tile ${index} between "${from}" and "${to}".`);
      return tile;
    },
    area: (roomId, name, options = {}) => ({ id: roomId, name, rect: rectOf(roomId), ...options }),
    scatter,
    scatterAlongWalls,
  };
}
