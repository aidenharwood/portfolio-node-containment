import type { DressingTheme } from '../../packages/shared/src/content/prefabs/types.ts';
import { FLOODLINE } from '../../packages/shared/src/content/meridian/places.ts';
import type { Facing, TileRect } from '../../packages/shared/src/world/geometry.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { MAP_LEGEND } from '../../packages/shared/src/world/tiles.ts';

export type Spot = readonly [x: number, y: number];

export interface AreaOptions {
  readonly safe?: boolean;
  readonly theme?: DressingTheme;
}

export type Finish = Pick<DistrictLayout, 'name' | 'subtitle' | 'ambience' | 'anchors'> & Partial<Pick<DistrictLayout, 'assemblies'>>;

export interface Drawing {
  paint(x: number, y: number, width: number, height: number, tile: string): void;
  put(object: string, x: number, y: number, facing?: Facing): void;
  scatter(object: string, spots: readonly Spot[]): void;
  person(npc: string, x: number, y: number): void;
  enemy(creature: string, x: number, y: number): void;
  area(room: string, name: string, rect: TileRect, options?: AreaOptions): void;
  footbridge(room: string, side: 'east' | 'west', offset: number): void;
  finish(details: Finish): DistrictLayout;
}

export function drawing(id: string, width: number, height: number): Drawing {
  const ground = Array.from({ length: height }, () => Array<string>(width).fill('w'));
  const steps: DistrictLayout['steps'] = [];
  const areas: DistrictLayout['areas'] = [];
  const dressing: DistrictLayout['dressing'] = {};
  const objects: DistrictLayout['objects'] = [];
  const npcs: DistrictLayout['npcs'] = [];
  const creatures: DistrictLayout['creatures'] = [];

  const paint: Drawing['paint'] = (x, y, wide, tall, tile) => {
    for (let row = y; row < y + tall; row++) ground[row]!.fill(tile, x, x + wide);
  };

  const put: Drawing['put'] = (object, x, y, facing) => {
    objects.push({ id: `${id}-${object}-${x}-${y}`, object, at: { x, y }, ...(facing ? { facing } : {}) });
  };

  const groundRuns = (): DistrictLayout['steps'] =>
    ground.flatMap((row, y) => {
      const runs: DistrictLayout['steps'] = [];
      for (let x = 0; x < width; ) {
        let end = x + 1;
        while (end < width && row[end] === row[x]) end++;
        runs.push({ kind: 'patch', rect: { x, y, width: end - x, height: 1 }, tile: MAP_LEGEND[row[x]!]! });
        x = end;
      }
      return runs;
    });

  return {
    paint,
    put,
    scatter: (object, spots) => spots.forEach(([x, y]) => put(object, x, y)),
    person: (npc, x, y) => npcs.push({ id: npc, npc, at: { x, y } }),
    enemy: (creature, x, y) => creatures.push({ id: `${id}-${creature}-${x}-${y}`, creature, at: { x, y } }),
    area: (room, name, rect, { safe = true, theme = 'street' } = {}) => {
      steps.push({ kind: 'room', id: room, rect, floor: 'paving', shape: 'rect' });
      areas.push({ room, name, safe });
      dressing[room] = { theme, people: 0 };
    },
    footbridge: (room, side, offset) => steps.push({ kind: 'exit', id: `footbridge-${offset}`, room, side, floor: 'grate', width: 3, offset, gate: true }),
    finish: (details) => ({
      id,
      size: { width, height },
      recovery: { districtId: FLOODLINE, anchor: 'start' },
      assemblies: [],
      ...details,
      steps: [...steps, ...groundRuns()],
      areas,
      dressing,
      objects,
      npcs,
      creatures,
      tiles: [],
      lights: [],
      decals: [],
      setPieces: [],
      furnish: {},
    }),
  };
}
