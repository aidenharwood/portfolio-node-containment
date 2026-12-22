import { isOutdoorFloor, TILE_KINDS, type TileKindId } from '@containment/shared';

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

export function doorGround(door: Doorway): TileKindId {
  for (const kind of [door.before, door.after]) if (isOutdoorFloor(kind) && kind !== 'water') return kind;
  return 'paving';
}
