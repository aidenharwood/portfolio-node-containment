import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import type { LandMap } from '../../packages/shared/src/world/landPlan.ts';
import { buildDistrict } from '../../packages/shared/src/world/layout.ts';
import { parseTileLayout } from '../../packages/shared/src/world/district.ts';
import { objectFootprintTiles } from '../../packages/shared/src/world/footprint.ts';
import type { WorldObjectDefinition } from '../../packages/shared/src/world/entities.ts';
import { TILE_KINDS, type TileKindId } from '../../packages/shared/src/world/tiles.ts';
import { CITY_KIT_OBJECTS } from '../../packages/shared/src/content/catalog/cityKit.ts';
import { LANDMARK_OBJECTS } from '../../packages/shared/src/content/catalog/landmarks.ts';
import { TRANSIT_OBJECTS } from '../../packages/shared/src/content/catalog/transit.ts';
import { WARD_SPOTS, WARD_STATIONS } from '../../packages/shared/src/content/catalog/nodes.ts';
import { SPAN_KIT } from '../../packages/shared/src/content/span/objects.ts';
import { WILD_KIT } from '../../packages/shared/src/content/span/wilds.ts';
import { SPAN_QUEST_OBJECTS } from '../../packages/shared/src/content/span/quests/index.ts';
import { HEIGHT, padOf, PLACES, placeById, SQUARE, WIDTH } from './atlas.ts';
import { BRIDGE_PLANS_FOR_LAND, BRIDGE_WIDTH } from './bridges.ts';
import { freeRailEnds, isSeamTile, nearSeam, TRACK_GAUGE } from './plan.ts';
import { megastructureGround } from './megastructures.ts';

type Step = DistrictLayout['steps'][number];

export interface RoadSurface {
  readonly tile: TileKindId;
  readonly kerb?: TileKindId;
}

export const ROAD_SURFACES: Readonly<Record<string, RoadSurface>> = {
  'kestrel-reach': { tile: 'paving' },
  'harrow-terraces': { tile: 'dirt' },
  halcyon: { tile: 'asphalt', kerb: 'paving' },
  wreckfield: { tile: 'rust' },
  'glass-steppe': { tile: 'grate' },
  'the-spindle': { tile: 'asphalt' },
};

export const ROADS: readonly (readonly [string, string])[] = [
  ['recruit-lines', 'site-kestrel'],
  ['site-kestrel', 'kestrel-commons'],
  ['recruit-lines', 'harrow-lanes'],
  ['harrow-lanes', 'harrowgate'],
  ['harrowgate', 'site-orchard'],
  ['site-orchard', 'glasshouse-alley'],
  ['glasshouse-alley', 'site-gallowglass'],
  ['glasshouse-alley', 'neon-row'],
  ['neon-row', 'spire-plaza'],
  ['spire-plaza', 'ninth-street'],
  ['site-gallowglass', 'rustwater'],
  ['rustwater', 'site-tallow'],
  ['site-tallow', 'the-choir'],
  ['the-choir', 'site-vesper'],
  ['the-choir', 'last-post'],
  ['last-post', 'site-null'],
];

const HALF = 2;
const TURN_COST = 8;
const CLIMB_COST = 3;
const SHARED = 0.6;
const DOOR_RING = 4;
const LANDMARK_RING = 3;
const FOOTING_RING = 2;
const RAIL_END_RING = 6;
const SEAM_REACH = 5;
const SEAM_COST = 4;
const TRACK_REACH = 4;
const TRACK_COST = 3;

const OBJECTS = new Map<string, WorldObjectDefinition>([...CITY_KIT_OBJECTS, ...LANDMARK_OBJECTS, ...TRANSIT_OBJECTS, ...WARD_SPOTS, ...WARD_STATIONS, ...SPAN_KIT.objects, ...WILD_KIT.objects, ...SPAN_QUEST_OBJECTS].map((object) => [object.id, object]));

export interface RoadNetwork {
  readonly paint: ReadonlyMap<string, ReadonlyMap<number, TileKindId>>;
  readonly routes: readonly (readonly number[])[];
}

class Heap {
  private readonly keys: number[] = [];
  private readonly values: number[] = [];
  get size(): number {
    return this.keys.length;
  }
  push(value: number, key: number): void {
    const { keys, values } = this;
    let index = keys.length;
    keys.push(key);
    values.push(value);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (keys[parent]! < key || (keys[parent] === key && values[parent]! <= value)) break;
      keys[index] = keys[parent]!;
      values[index] = values[parent]!;
      index = parent;
    }
    keys[index] = key;
    values[index] = value;
  }
  pop(): number {
    const { keys, values } = this;
    const top = values[0]!;
    const lastKey = keys.pop()!;
    const lastValue = values.pop()!;
    if (keys.length === 0) return top;
    let index = 0;
    for (;;) {
      let child = index * 2 + 1;
      if (child >= keys.length) break;
      const right = child + 1;
      if (right < keys.length && (keys[right]! < keys[child]! || (keys[right] === keys[child] && values[right]! < values[child]!))) child = right;
      if (keys[child]! > lastKey || (keys[child] === lastKey && values[child]! >= lastValue)) break;
      keys[index] = keys[child]!;
      values[index] = values[child]!;
      index = child;
    }
    keys[index] = lastKey;
    values[index] = lastValue;
    return top;
  }
}

const STEPS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export function planRoads(layouts: readonly DistrictLayout[], land: LandMap): RoadNetwork {
  const at = (x: number, y: number): number => y * WIDTH + x;
  const passable = new Uint8Array(WIDTH * HEIGHT);
  const blocked = new Uint8Array(WIDTH * HEIGHT);
  const bridge = new Uint8Array(WIDTH * HEIGHT);
  const pads = new Int16Array(WIDTH * HEIGHT).fill(-1);
  const occupied = new Uint8Array(WIDTH * HEIGHT);
  const height = new Int8Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    passable[at(x, y)] = TILE_KINDS[land.tileAt({ x, y })].walkable ? 1 : 0;
    height[at(x, y)] = land.heightAt({ x, y });
  }
  for (const plan of BRIDGE_PLANS_FOR_LAND) {
    for (let along = -HALF; along < BRIDGE_WIDTH + HALF; along++) for (let across = 0; across < TRACK_GAUGE; across++) {
      const x = plan.horizontal ? plan.x + along : plan.x + across;
      const y = plan.horizontal ? plan.y + across : plan.y + along;
      bridge[at(x, y)] = along < 0 || along >= BRIDGE_WIDTH ? 2 : 1;
    }
  }
  const block = (x: number, y: number, ring: number): void => {
    for (let dy = -ring; dy <= ring; dy++) for (let dx = -ring; dx <= ring; dx++) {
      const px = x + dx;
      const py = y + dy;
      if (px >= 0 && py >= 0 && px < WIDTH && py < HEIGHT) blocked[at(px, py)] = 1;
    }
  };
  const mapsById = new Map<string, ReturnType<typeof parseTileLayout>>();
  for (const layout of layouts) {
    if (!layout.square) continue;
    const ox = layout.square.column * SQUARE;
    const oy = layout.square.row * SQUARE;
    const built = buildDistrict(layout, land, {});
    const map = parseTileLayout(built.map, built.heights);
    mapsById.set(layout.id, map);
    for (let y = 0; y < SQUARE; y++) for (let x = 0; x < SQUARE; x++) {
      const kind = map.tileAt({ x, y });
      if (kind === 'door') block(ox + x, oy + y, DOOR_RING);
      else if (!TILE_KINDS[kind].walkable && kind !== land.tileAt({ x: ox + x, y: oy + y })) block(ox + x, oy + y, 1);
    }
    for (const placement of built.objects) {
      const definition = OBJECTS.get(placement.objectId);
      const ring = placement.instanceId.startsWith(layout.id + '-landmark') ? LANDMARK_RING : definition?.door ? DOOR_RING : 1;
      for (const tile of objectFootprintTiles(definition, placement)) {
        block(ox + tile.x, oy + tile.y, ring);
        occupied[at(ox + tile.x, oy + tile.y)] = 1;
      }
    }
    for (const npc of built.npcs) block(ox + npc.position.x, oy + npc.position.y, 1);
    for (const assembly of layout.assemblies) {
      if (assembly.assembly === 'bridge' || !('room' in assembly.at) || assembly.at.room !== 'ground') continue;
      for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) block(ox + assembly.at.dx + dx, oy + assembly.at.dy + dy, 1);
    }
    for (const tile of megastructureGround(layout.square).footings) {
      const [x, y] = tile.split(',').map(Number) as [number, number];
      block(ox + x, oy + y, FOOTING_RING);
    }
  }
  for (const end of freeRailEnds()) block(end.at.x, end.at.y, RAIL_END_RING);
  const placeIndex = new Map<string, number>();
  const mains: Uint8Array[] = [];
  const padRects: { x: number; y: number; width: number; height: number }[] = [];
  const placeIds = [...new Set(ROADS.flat())];
  PLACES.forEach((place, index) => {
    const pad = padOf(place);
    for (let y = pad.y; y < pad.y + pad.height; y++) for (let x = pad.x; x < pad.x + pad.width; x++) pads[at(x, y)] = index;
  });
  placeIds.forEach((id, index) => {
    placeIndex.set(id, index);
    const pad = padOf(placeById(id));
    padRects.push(pad);
    const main = new Uint8Array(WIDTH * HEIGHT);
    const inPad = (x: number, y: number): boolean => x >= pad.x && y >= pad.y && x < pad.x + pad.width && y < pad.y + pad.height && passable[at(x, y)] === 1 && !bridge[at(x, y)];
    const start = { x: pad.x + Math.floor(pad.width / 2), y: pad.y + Math.floor(pad.height / 3) };
    const queue = [at(start.x, start.y)];
    main[queue[0]!] = 1;
    for (let head = 0; head < queue.length; head++) {
      const index = queue[head]!;
      const x = index % WIDTH;
      const y = Math.floor(index / WIDTH);
      for (const [dx, dy] of STEPS) {
        if (!inPad(x + dx!, y + dy!) || main[at(x + dx!, y + dy!)]) continue;
        main[at(x + dx!, y + dy!)] = 1;
        queue.push(at(x + dx!, y + dy!));
      }
    }
    mains.push(main);
  });
  const tileOpen = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT && pads[at(x, y)]! < 0 && !blocked[at(x, y)] && (passable[at(x, y)] === 1 || bridge[at(x, y)]! > 0);
  const open = new Uint8Array(WIDTH * HEIGHT);
  const seamSide = new Uint8Array(WIDTH * HEIGHT);
  const trackSide = new Uint8Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
    seamSide[at(x, y)] = nearSeam(x, y, SEAM_REACH) ? 1 : 0;
    if (land.tileAt({ x, y }) !== 'track') continue;
    for (let dy = -TRACK_REACH; dy <= TRACK_REACH; dy++) for (let dx = -TRACK_REACH; dx <= TRACK_REACH; dx++) trackSide[at(Math.max(0, Math.min(WIDTH - 1, x + dx)), Math.max(0, Math.min(HEIGHT - 1, y + dy)))] = 1;
  }
  for (let y = HALF; y < HEIGHT - HALF; y++) for (let x = HALF; x < WIDTH - HALF; x++) {
    if (bridge[at(x, y)] === 2) continue;
    let ok = true;
    for (let dy = -HALF; dy <= HALF && ok; dy++) for (let dx = -HALF; dx <= HALF && ok; dx++) ok = tileOpen(x + dx, y + dy);
    open[at(x, y)] = ok ? 1 : 0;
  }
  const near = (main: Uint8Array, x: number, y: number): boolean => {
    for (let dy = -HALF - 1; dy <= HALF + 1; dy++) for (let dx = -HALF - 1; dx <= HALF + 1; dx++) if (main[at(x + dx, y + dy)]) return true;
    return false;
  };
  const used = new Uint8Array(WIDTH * HEIGHT);
  const routes: number[][] = [];
  const cost = new Float64Array(WIDTH * HEIGHT * 4);
  const from = new Int32Array(WIDTH * HEIGHT * 4);
  for (const [a, b] of ROADS) {
    const source = mains[placeIndex.get(a)!]!;
    const target = mains[placeIndex.get(b)!]!;
    const goal = padRects[placeIndex.get(b)!]!;
    const guess = (x: number, y: number): number => SHARED * (Math.max(goal.x - x, 0, x - (goal.x + goal.width)) + Math.max(goal.y - y, 0, y - (goal.y + goal.height)));
    cost.fill(Infinity);
    from.fill(-1);
    const heap = new Heap();
    const sourcePad = padRects[placeIndex.get(a)!]!;
    for (let y = sourcePad.y - HALF - 2; y < sourcePad.y + sourcePad.height + HALF + 2; y++) for (let x = sourcePad.x - HALF - 2; x < sourcePad.x + sourcePad.width + HALF + 2; x++) {
      if (!open[at(x, y)] || !near(source, x, y)) continue;
      for (let heading = 0; heading < 4; heading++) {
        const state = at(x, y) * 4 + heading;
        cost[state] = 0;
        heap.push(state, guess(x, y));
      }
    }
    let end = -1;
    while (heap.size > 0) {
      const state = heap.pop();
      const index = state >> 2;
      const heading = state & 3;
      const x = index % WIDTH;
      const y = Math.floor(index / WIDTH);
      const here = cost[state]!;
      if (near(target, x, y)) {
        end = state;
        break;
      }
      for (let turn = 0; turn < 4; turn++) {
        const [dx, dy] = STEPS[turn]!;
        const nx = x + dx!;
        const ny = y + dy!;
        const next = at(nx, ny);
        if (!open[next]) continue;
        const climb = Math.abs(height[next]! - height[index]!);
        if (climb > 1 && !bridge[next] && !bridge[index]) continue;
        const step = (used[next] ? SHARED : 1) + climb * CLIMB_COST + (turn === heading ? 0 : TURN_COST) + (seamSide[next] ? SEAM_COST : 0) + (trackSide[next] ? TRACK_COST : 0);
        const nextState = next * 4 + turn;
        if (here + step >= cost[nextState]!) continue;
        cost[nextState] = here + step;
        from[nextState] = state;
        heap.push(nextState, here + step + guess(nx, ny));
      }
    }
    if (end < 0) throw new Error('no road from ' + a + ' to ' + b);
    const cells: number[] = [];
    for (let state = end; state >= 0; state = from[state]!) cells.unshift(state >> 2);
    for (const cell of cells) used[cell] = 1;
    routes.push(cells);
  }
  const road = new Uint8Array(WIDTH * HEIGHT);
  for (const cells of routes) for (const cell of cells) {
    const x = cell % WIDTH;
    const y = Math.floor(cell / WIDTH);
    for (let dy = -HALF; dy <= HALF; dy++) for (let dx = -HALF; dx <= HALF; dx++) road[at(x + dx, y + dy)] = 1;
  }
  const nextToRoad = (x: number, y: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (road[at(x + dx, y + dy)]) return true;
    return false;
  };
  const paint = new Map<string, Map<number, TileKindId>>();
  for (const layout of layouts) {
    const surface = ROAD_SURFACES[layout.region];
    const map = mapsById.get(layout.id);
    if (!layout.square || !surface || !map) continue;
    const ox = layout.square.column * SQUARE;
    const oy = layout.square.row * SQUARE;
    const tiles = new Map<number, TileKindId>();
    for (let ly = 0; ly < SQUARE; ly++) for (let lx = 0; lx < SQUARE; lx++) {
      const x = ox + lx;
      const y = oy + ly;
      const index = at(x, y);
      const kind = land.tileAt({ x, y });
      if (passable[index] !== 1 || bridge[index] || kind === 'boards' || map.tileAt({ x: lx, y: ly }) !== kind || pads[index]! >= 0 || isSeamTile(x, y)) continue;
      if (road[index]) tiles.set(ly * SQUARE + lx, surface.tile);
      else if (surface.kerb && !occupied[index] && nextToRoad(x, y)) tiles.set(ly * SQUARE + lx, surface.kerb);
    }
    if (tiles.size > 0) paint.set(layout.id, tiles);
  }
  return { paint, routes };
}

export function roadTiles(network: RoadNetwork, id: string): ReadonlySet<number> {
  return new Set(network.paint.get(id)?.keys() ?? []);
}

export function layRoads(layout: DistrictLayout, network: RoadNetwork): DistrictLayout {
  const tiles = network.paint.get(layout.id);
  if (!tiles) return layout;
  const steps: Step[] = [];
  const kinds = [...new Set(tiles.values())].sort();
  for (const tile of kinds) {
    const open = new Map<string, { x: number; y: number; width: number; height: number }>();
    const flush = (key: string): void => {
      const rect = open.get(key)!;
      steps.push({ kind: 'patch', rect, tile });
      open.delete(key);
    };
    for (let y = 0; y <= SQUARE; y++) {
      const runs: { x: number; width: number }[] = [];
      let start = -1;
      for (let x = 0; x <= SQUARE; x++) {
        const on = y < SQUARE && x < SQUARE && tiles.get(y * SQUARE + x) === tile;
        if (on && start < 0) start = x;
        if (!on && start >= 0) {
          runs.push({ x: start, width: x - start });
          start = -1;
        }
      }
      const keys = new Set(runs.map((run) => run.x + ':' + run.width));
      for (const key of [...open.keys()]) if (!keys.has(key)) flush(key);
      for (const run of runs) {
        const key = run.x + ':' + run.width;
        const rect = open.get(key);
        if (rect) rect.height++;
        else open.set(key, { x: run.x, y, width: run.width, height: 1 });
      }
    }
  }
  return { ...layout, steps: [...layout.steps, ...steps] };
}
