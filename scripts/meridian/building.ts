import { liftStop } from '../../packages/shared/src/content/climbs.ts';
import type { DressingTheme } from '../../packages/shared/src/content/prefabs/types.ts';
import type { Facing, TilePoint, TileRect } from '../../packages/shared/src/world/geometry.ts';
import type { BuildingSign } from '../../packages/shared/src/world/signs.ts';
import { MAP_LEGEND, type TileKindId, type WallMaterialId } from '../../packages/shared/src/world/tiles.ts';
import type { Drawing, Spot } from './drawing.ts';
import { FURNITURE, type Piece, type Stance } from './furniture.ts';

export type Lamp = readonly [color: string, intensity: number, radius: number];

export interface RoomPlan {
  readonly id?: string;
  readonly floor: TileKindId;
  readonly theme: DressingTheme;
  readonly also?: readonly DressingTheme[];
  readonly name?: string;
  readonly hostile?: boolean;
  readonly light?: Lamp;
  readonly whole?: boolean;
  readonly arena?: boolean;
}

export type Extra = string | Piece | { readonly person: string } | { readonly enemy: string };

export interface FloorPlan {
  readonly plan: readonly string[];
  readonly rooms: Readonly<Record<string, RoomPlan>>;
  readonly extras?: Readonly<Record<string, Extra>>;
}

export interface BuildingPlan {
  readonly id: string;
  readonly at: Spot;
  readonly walls: WallMaterialId;
  readonly sign?: BuildingSign;
  readonly stairs?: Facing;
  readonly lift?: Facing;
  readonly floors: readonly FloorPlan[];
}

type Climb = 'S' | 'L' | 'H';

const NOT_MINE = ' ';
const WALL = '#';
const COVERED = '<';
const STRUCTURE: ReadonlySet<string> = new Set([WALL, 'D', 'W', 'B', '|', 'C', 'K', 'Q']);
const BACKING: ReadonlySet<string> = new Set([WALL, 'W', 'C', 'K', 'Q']);
const CLIMBS: readonly Climb[] = ['S', 'L', 'H'];
const TILE_OF = new Map(Object.entries(MAP_LEGEND).map(([char, kind]) => [kind, char]));

const TOWARD: Readonly<Record<Facing, TilePoint>> = { north: { x: 0, y: -1 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 }, east: { x: 1, y: 0 } };
const BACK: Readonly<Record<Facing, Facing>> = { north: 'south', south: 'north', west: 'east', east: 'west' };
const SOUTH_FIRST: readonly Facing[] = ['south', 'east', 'west', 'north'];
const BACK_TO_BACK: readonly Facing[] = ['south', 'north', 'east', 'west'];
const SIDEWAYS: ReadonlySet<Facing> = new Set(['east', 'west']);

class Floor {
  readonly rows: readonly string[];
  readonly width: number;

  constructor(name: string, rows: readonly string[]) {
    this.rows = rows;
    this.width = rows[0]?.length ?? 0;
    const crooked = rows.findIndex((row) => row.length !== this.width);
    if (crooked >= 0) throw new Error(`${name}: row ${crooked} is ${rows[crooked]!.length} tiles wide, not ${this.width}`);
  }

  at({ x, y }: TilePoint): string {
    return this.rows[y]?.[x] ?? NOT_MINE;
  }

  beside({ x, y }: TilePoint, side: Facing): string {
    return this.at({ x: x + TOWARD[side].x, y: y + TOWARD[side].y });
  }

  *tiles(): Generator<{ readonly char: string; readonly x: number; readonly y: number }> {
    for (const [y, row] of this.rows.entries()) for (const [x, char] of [...row].entries()) yield { char, x, y };
  }

  spotOf(char: string): TilePoint | undefined {
    for (const tile of this.tiles()) if (tile.char === char) return tile;
    return undefined;
  }

  isFloor(point: TilePoint): boolean {
    const char = this.at(point);
    return char !== NOT_MINE && !STRUCTURE.has(char);
  }

  region(start: TilePoint): TilePoint[] {
    const found = [start];
    const seen = new Set([`${start.x},${start.y}`]);
    for (const { x, y } of found) {
      for (const step of Object.values(TOWARD)) {
        const point = { x: x + step.x, y: y + step.y };
        const key = `${point.x},${point.y}`;
        if (seen.has(key) || !this.isFloor(point)) continue;
        seen.add(key);
        found.push(point);
      }
    }
    return found;
  }

  private run(from: TilePoint, side: Facing): number {
    let length = 0;
    for (let tile = from; this.beside(tile, side) === this.at(from); tile = { x: tile.x + TOWARD[side].x, y: tile.y + TOWARD[side].y }) length++;
    return length;
  }

  private covered(tile: TilePoint, side: Facing): number {
    let length = 0;
    for (let next = tile; this.beside(next, side) === COVERED; next = { x: next.x + TOWARD[side].x, y: next.y + TOWARD[side].y }) length++;
    return length;
  }

  private awayFromWall(tile: TilePoint): Facing | undefined {
    const [across, down] = [this.covered(tile, 'east'), this.covered(tile, 'south')];
    const beyond = (side: Facing): string => this.beside({ x: tile.x + (side === 'east' ? across : 0), y: tile.y + (side === 'south' ? down : 0) }, side);
    if (!BACKING.has(beyond('south'))) return undefined;
    const sides: readonly Facing[] = across === down ? ['north', 'east', 'west'] : ['north'];
    return sides.find((side) => {
      const char = beyond(side);
      return char !== NOT_MINE && char !== COVERED && !STRUCTURE.has(char) && !FURNITURE[char];
    });
  }

  facing(tile: TilePoint, stance: Stance): Facing | undefined {
    if (stance === 'free') return this.awayFromWall(tile);
    if (stance === 'seat') return SOUTH_FIRST.map((side) => BACK[side]).find((side) => FURNITURE[this.beside(tile, side)]?.surface);
    const against = (facing: Facing): string => this.beside(tile, BACK[facing]);
    const [wide, tall] = [this.beside(tile, 'east') === COVERED, this.beside(tile, 'south') === COVERED];
    const lies = (facing: Facing): boolean => wide === tall || SIDEWAYS.has(facing) === tall;
    const walls = SOUTH_FIRST.filter((facing) => lies(facing) && BACKING.has(against(facing)));
    const backed = walls.length > 0 ? walls : BACK_TO_BACK.filter((facing) => lies(facing) && FURNITURE[against(facing)]?.stance === 'backed');
    const inLine = (facing: Facing): number => {
      const sides: readonly Facing[] = SIDEWAYS.has(facing) ? ['north', 'south'] : ['west', 'east'];
      return sides.reduce((sum, side) => sum + this.run(tile, side) * 2 + (FURNITURE[this.beside(tile, side)] ? 1 : 0), 0);
    };
    return backed.reduce<Facing | undefined>((best, facing) => (best === undefined || inLine(facing) > inLine(best) ? facing : best), undefined);
  }
}

const boundsOf = (tiles: readonly TilePoint[]): TileRect => {
  const [xs, ys] = [tiles.map(({ x }) => x), tiles.map(({ y }) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x + 1, height: Math.max(...ys) - y + 1 };
};

function climbOn({ floors, stairs = 'east', lift = 'south' }: BuildingPlan, index: number, kind: Climb): Piece | null {
  const has = (floor: number): boolean => floors[floor]?.plan.some((row) => row.includes(kind)) ?? false;
  if (!has(index)) return null;
  const [up, down] = [has(index + 1), has(index - 1)];
  if (kind === 'L') {
    let lowest = index;
    while (has(lowest - 1)) lowest--;
    let stops = 1;
    while (has(lowest + stops)) stops++;
    return { object: liftStop(index - lowest, stops), stance: 'free', facing: lift };
  }
  const flight = kind === 'S' ? 'stairs' : 'ladder';
  return { object: up && down ? flight : `${flight}-${up ? 'up' : 'down'}`, stance: kind === 'S' ? 'free' : 'backed', ...(kind === 'S' ? { facing: stairs } : {}) };
}

export function raise(plan: Drawing, building: BuildingPlan, index: number): void {
  const { plan: rows, rooms, extras = {} } = building.floors[index]!;
  const name = `${building.id}, floor ${index + 1}`;
  const floor = new Floor(name, rows);
  const [left, top] = building.at;
  const wall = TILE_OF.get(building.walls)!;
  const owned = new Set<string>();

  for (const { char, x, y } of floor.tiles()) if (STRUCTURE.has(char)) plan.paint(left + x, top + y, 1, 1, char === WALL ? wall : char);
  for (const [mark, { id = `${index + 1}${mark}`, light, name: title, hostile, whole, arena, ...room }] of Object.entries(rooms)) {
    const start = floor.spotOf(mark);
    if (!start) throw new Error(`${name}: room ${mark} is not on the plan`);
    const tiles = floor.region(start);
    for (const { x, y } of tiles) {
      if (owned.has(`${x},${y}`)) throw new Error(`${name}: ${x},${y} lies in two rooms`);
      owned.add(`${x},${y}`);
      plan.paint(left + x, top + y, 1, 1, TILE_OF.get(room.floor)!);
    }
    const own = boundsOf(tiles);
    const bounds = whole ? boundsOf([...floor.tiles()].filter((tile) => floor.isFloor(tile))) : own;
    plan.room(`${building.id}-${id}`, { ...bounds, x: left + bounds.x, y: top + bounds.y }, { ...room, ...(title ? { name: title, safe: !hostile, ...(arena ? { multiCombat: true } : {}), ...(index === 0 && building.sign ? { sign: building.sign } : {}) } : {}) });
    if (light) plan.light(left + own.x + Math.floor((own.width - 1) / 2), top + own.y + Math.floor((own.height - 1) / 2), ...light);
  }

  for (const kind of CLIMBS) {
    const spot = floor.spotOf(kind);
    const climb = climbOn(building, index, kind);
    if (spot && climb) plan.put(climb.object, left + spot.x, top + spot.y, climb.facing ?? floor.facing(spot, climb.stance));
  }
  for (const tile of floor.tiles()) {
    const { char, x, y } = tile;
    if (!floor.isFloor(tile)) continue;
    if (!owned.has(`${x},${y}`)) throw new Error(`${name}: the floor at ${x},${y} belongs to no room`);
    if (char === '.' || char === COVERED || rooms[char] || CLIMBS.includes(char as Climb)) continue;
    const extra = extras[char] ?? FURNITURE[char];
    if (!extra) throw new Error(`${name}: nothing is called "${char}"`);
    if (typeof extra === 'string') plan.put(extra, left + x, top + y, floor.facing(tile, 'free'));
    else if ('person' in extra) plan.person(extra.person, left + x, top + y);
    else if ('enemy' in extra) plan.enemy(extra.enemy, left + x, top + y);
    else plan.put(extra.object, left + x, top + y, extra.facing ?? floor.facing(tile, extra.stance));
  }
}
