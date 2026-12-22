import { isOutdoorFloor, TILE_KINDS, type TileKindId } from '@containment/shared';
import { lighten } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE, VOXEL_SOLID } from '../voxel/voxelKinds.ts';
import { FACADE_BAND, HAZARD } from './wallPalette.ts';
import { TILE_RESOLUTION, WALL_LAYERS } from './worldScale.ts';

const R = TILE_RESOLUTION;

export const DOORWAY_STYLES = ['bulkhead', 'cladding', 'blockwork', 'brick', 'barrier', 'fence', 'seam'] as const;

export type DoorwayStyle = (typeof DOORWAY_STYLES)[number];

const STYLE_OF: Partial<Record<TileKindId, DoorwayStyle>> = {
  wall: 'bulkhead',
  glass: 'bulkhead',
  cladding: 'cladding',
  blockwork: 'blockwork',
  brick: 'brick',
  barrier: 'barrier',
  fence: 'fence',
  trees: 'fence',
  rock: 'seam',
  cliff: 'seam',
};

export const doorwayStyleOf = (kind: TileKindId): DoorwayStyle | null => STYLE_OF[kind] ?? null;

export type TileReader = (x: number, y: number) => TileKindId;

export interface Doorway {
  readonly style: DoorwayStyle;
  readonly alongX: boolean;
  readonly along: number;
  readonly width: number;
  readonly across: number;
  readonly depth: number;
  readonly before: TileKindId;
  readonly after: TileKindId;
}

interface Run {
  readonly count: number;
  readonly beyond: TileKindId;
}

function runFrom(tileAt: TileReader, tx: number, ty: number, dx: number, dy: number): Run {
  let count = 0;
  while (tileAt(tx + dx * (count + 1), ty + dy * (count + 1)) === 'door') count++;
  return { count, beyond: tileAt(tx + dx * (count + 1), ty + dy * (count + 1)) };
}

const walled = (kind: TileKindId): boolean => kind === 'void' || TILE_KINDS[kind].structure === 'wall';

export function pickDoorwayStyle(jambs: readonly TileKindId[]): DoorwayStyle {
  let best: DoorwayStyle = 'bulkhead';
  let rank = Infinity;
  for (const kind of jambs) {
    const style = doorwayStyleOf(kind);
    if (style === null) continue;
    const index = DOORWAY_STYLES.indexOf(style);
    if (index < rank) {
      rank = index;
      best = style;
    }
  }
  return best;
}

export function doorwayAt(tileAt: TileReader, tx: number, ty: number): Doorway {
  const west = runFrom(tileAt, tx, ty, -1, 0);
  const east = runFrom(tileAt, tx, ty, 1, 0);
  const alongX = walled(west.beyond) || walled(east.beyond);
  const north = runFrom(tileAt, tx, ty, 0, -1);
  const south = runFrom(tileAt, tx, ty, 0, 1);
  const [back, front, before, after] = alongX ? [west, east, north, south] : [north, south, west, east];
  return {
    style: pickDoorwayStyle([back.beyond, front.beyond]),
    alongX,
    along: back.count,
    width: back.count + front.count + 1,
    across: before.count,
    depth: before.count + after.count + 1,
    before: before.beyond,
    after: after.beyond,
  };
}

export interface DoorVoxel {
  readonly color: number;
  readonly kind: typeof VOXEL_SOLID | typeof VOXEL_EMISSIVE;
}

export const DOOR_OPENING = 13;

const TOP = WALL_LAYERS - 1;

const DOOR = {
  amber: 0xff9834,
  steelLight: 0x55656c,
  pylon: 0x2a3038,
  apron: 0x4c4f52,
  post: 0x6a6e70,
} as const;

const solid = (color: number): DoorVoxel => ({ color, kind: VOXEL_SOLID });
const glow = (color: number): DoorVoxel => ({ color, kind: VOXEL_EMISSIVE });

const hazard = (index: number): DoorVoxel => solid(index % 2 === 0 ? HAZARD.yellow : HAZARD.black);

export function doorGround(door: Doorway): TileKindId {
  for (const kind of [door.before, door.after]) if (isOutdoorFloor(kind) && kind !== 'water') return kind;
  return 'paving';
}

export function seamPylonVoxel(h: number, u: number, depth: number): DoorVoxel {
  if (h === TOP) return u >= R / 2 - 1 && u <= R / 2 ? glow(DOOR.amber) : solid(DOOR.pylon);
  if (h >= 2 && h <= 3) return hazard(Math.floor((u + h) / 2));
  if (h === DOOR_OPENING - 1) return solid(FACADE_BAND);
  if (depth === 0 && (u === 0 || u === R - 1)) return solid(lighten(DOOR.pylon, 0.12));
  return solid(DOOR.pylon);
}

export const GATE_POST_HEIGHT = DOOR_OPENING;

export function gatePostVoxel(style: 'fence' | 'barrier', h: number): DoorVoxel | null {
  if (h > GATE_POST_HEIGHT) return null;
  if (h === GATE_POST_HEIGHT) return glow(DOOR.amber);
  if (style === 'barrier') return h < GATE_POST_HEIGHT - 3 ? hazard(Math.floor(h / 2)) : solid(DOOR.apron);
  return solid(h === GATE_POST_HEIGHT - 1 ? DOOR.steelLight : DOOR.post);
}
