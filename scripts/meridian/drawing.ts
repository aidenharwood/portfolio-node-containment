import type { DressingTheme } from '../../packages/shared/src/content/prefabs/types.ts';
import { FLOODLINE } from '../../packages/shared/src/content/meridian/places.ts';
import { rectContains, type Facing, type TileRect } from '../../packages/shared/src/world/geometry.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import type { Routine } from '../../packages/shared/src/world/routine.ts';
import type { BuildingSign } from '../../packages/shared/src/world/signs.ts';
import { MAP_LEGEND, type TileKindId } from '../../packages/shared/src/world/tiles.ts';

export type Spot = readonly [x: number, y: number];

export interface AreaOptions {
  readonly safe?: boolean;
  readonly theme?: DressingTheme;
  readonly multiCombat?: boolean;
  readonly sign?: BuildingSign;
}

export interface RoomOptions {
  readonly floor: TileKindId;
  readonly theme: DressingTheme;
  readonly also?: readonly DressingTheme[];
  readonly name?: string;
  readonly safe?: boolean;
  readonly multiCombat?: boolean;
  readonly sign?: BuildingSign;
}

export type Finish = Pick<DistrictLayout, 'name' | 'subtitle' | 'ambience' | 'anchors'> & Partial<Pick<DistrictLayout, 'assemblies' | 'recovery'>>;

export interface Drawing {
  paint(x: number, y: number, width: number, height: number, tile: string): void;
  put(object: string, x: number, y: number, facing?: Facing): void;
  scatter(object: string, spots: readonly Spot[]): void;
  person(npc: string, x: number, y: number, routine?: Routine, name?: string): void;
  enemy(creature: string, x: number, y: number): void;
  area(room: string, name: string, rect: TileRect, options?: AreaOptions): void;
  room(id: string, rect: TileRect, options: RoomOptions): void;
  light(x: number, y: number, color: string, intensity: number, radius: number): void;
  footbridge(room: string, side: 'east' | 'west', offset: number): void;
  finish(details: Finish): DistrictLayout;
}

const VOID = ' ';

export function drawing(id: string, width: number, height: number, { aloft = false } = {}): Drawing {
  const ground = Array.from({ length: height }, () => Array<string>(width).fill(aloft ? VOID : 'w'));
  const steps: DistrictLayout['steps'] = aloft ? [{ kind: 'hollow', rect: { x: 0, y: 0, width, height } }] : [];
  const lights: DistrictLayout['lights'] = [];
  const areas: DistrictLayout['areas'] = [];
  const dressing: DistrictLayout['dressing'] = {};
  const objects: DistrictLayout['objects'] = [];
  const npcs: DistrictLayout['npcs'] = [];
  const creatures: DistrictLayout['creatures'] = [];
  const rooms: TileRect[] = [];

  const paint: Drawing['paint'] = (x, y, wide, tall, tile) => {
    for (let row = y; row < y + tall; row++) ground[row]!.fill(tile, x, x + wide);
  };

  const put: Drawing['put'] = (object, x, y, facing) => {
    objects.push({ id: `${id}-${object}-${x}-${y}`, object, at: { x, y }, ...(facing ? { facing } : {}) });
  };

  const needed = (x: number, y: number): boolean => ground[y]![x] !== VOID || rooms.some((rect) => rectContains(rect, { x, y }));

  const groundRuns = (): DistrictLayout['steps'] =>
    ground.flatMap((row, y) => {
      const runs: DistrictLayout['steps'] = [];
      for (let x = 0; x < width; ) {
        let end = x + 1;
        while (end < width && row[end] === row[x] && needed(end, y) === needed(x, y)) end++;
        if (needed(x, y)) runs.push({ kind: 'patch', rect: { x, y, width: end - x, height: 1 }, tile: MAP_LEGEND[row[x]!]! });
        x = end;
      }
      return runs;
    });

  return {
    paint,
    put,
    scatter: (object, spots) => spots.forEach(([x, y]) => put(object, x, y)),
    person: (npc, x, y, routine, name = npc) => npcs.push({ id: name, npc, at: { x, y }, ...(routine ? { routine: [...routine] } : {}) }),
    enemy: (creature, x, y) => creatures.push({ id: `${id}-${creature}-${x}-${y}`, creature, at: { x, y } }),
    area: (room, name, rect, { safe = true, theme = 'street', multiCombat, sign } = {}) => {
      steps.push({ kind: 'room', id: room, rect, floor: 'paving', shape: 'rect' });
      areas.push({ room, name, safe, ...(multiCombat ? { multiCombat } : {}), ...(sign ? { sign } : {}) });
      dressing[room] = { theme, people: 0 };
    },
    room: (room, rect, { floor, theme, also, name, safe = true, multiCombat, sign }) => {
      rooms.push(rect);
      steps.push({ kind: 'room', id: room, rect, floor, shape: 'rect' });
      if (name) areas.push({ room, name, safe, ...(multiCombat ? { multiCombat } : {}), ...(sign ? { sign } : {}) });
      dressing[room] = { theme, ...(also ? { also: [...also] } : {}), people: 0 };
    },
    light: (x, y, color, intensity, radius) => lights.push({ at: { x, y }, color, intensity, radius }),
    footbridge: (room, side, offset) => steps.push({ kind: 'exit', id: `footbridge-${offset}`, room, side, floor: 'grate', width: 3, offset, gate: true }),
    finish: (details) => ({
      id,
      size: { width, height },
      recovery: { districtId: FLOODLINE, anchor: 'recovery' },
      assemblies: [],
      ...details,
      steps: [...steps, ...groundRuns()],
      areas,
      dressing,
      objects,
      npcs,
      creatures,
      tiles: [],
      lights,
      decals: [],
      setPieces: [],
      furnish: {},
    }),
  };
}
