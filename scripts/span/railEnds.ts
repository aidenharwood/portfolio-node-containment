import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import type { LandMap } from '../../packages/shared/src/world/landPlan.ts';
import { buildDistrict } from '../../packages/shared/src/world/layout.ts';
import { parseTileLayout } from '../../packages/shared/src/world/district.ts';
import type { Facing, TilePoint } from '../../packages/shared/src/world/geometry.ts';
import { TILE_KINDS, type TileKindId } from '../../packages/shared/src/world/tiles.ts';
import { SQUARE } from './atlas.ts';
import { megastructureGround, reservedBy } from './megastructures.ts';
import { freeRailEnds, TRACK_GAUGE, type RailEnd } from './plan.ts';
import { footprintOf } from './wildGrowth.ts';

const APRON_TILE: TileKindId = 'gravel';
const APRON_DEPTH = 3;
const APRON_VERGE = 2;
const BARRIER_DEPTH = 2;

const OUT: Readonly<Record<Facing, TilePoint>> = { north: { x: 0, y: -1 }, south: { x: 0, y: 1 }, east: { x: 1, y: 0 }, west: { x: -1, y: 0 } };
const OPPOSITE: Readonly<Record<Facing, Facing>> = { north: 'south', south: 'north', east: 'west', west: 'east' };

function tileAt({ at, outward }: RailEnd, along: number, across: number): TilePoint {
  const out = OUT[outward];
  const side = out.x === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 };
  return { x: at.x + out.x * along + side.x * across, y: at.y + out.y * along + side.y * across };
}

function rectOf(a: TilePoint, b: TilePoint): { x: number; y: number; width: number; height: number } {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x) + 1, height: Math.abs(a.y - b.y) + 1 };
}

function closeRail(layout: DistrictLayout, land: LandMap, end: RailEnd): DistrictLayout {
  const built = buildDistrict(layout, land, {});
  const map = parseTileLayout(built.map);
  const giants = megastructureGround(layout.square!);
  const last = TRACK_GAUGE - 1;
  const aprons = [
    rectOf(tileAt(end, 1, -APRON_VERGE), tileAt(end, APRON_DEPTH, last + APRON_VERGE)),
    rectOf(tileAt(end, 1 - APRON_DEPTH, -APRON_VERGE), tileAt(end, 0, -1)),
    rectOf(tileAt(end, 1 - APRON_DEPTH, last + 1), tileAt(end, 0, last + APRON_VERGE)),
  ];
  const taken = new Set([
    ...built.objects.flatMap((object) => footprintOf(object.objectId, object.position.x, object.position.y, object.facing ?? 'south')),
    ...built.npcs.map((npc) => npc.position),
    ...(built.creatures ?? []).flatMap(({ position: { x, y } }) => [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }]),
    ...Object.values(built.anchors ?? {}),
  ].map((point) => point.x + ',' + point.y));
  for (const apron of aprons) {
    for (let y = apron.y; y < apron.y + apron.height; y++) for (let x = apron.x; x < apron.x + apron.width; x++) {
      const kind = x >= 0 && y >= 0 && x < SQUARE && y < SQUARE ? map.tileAt({ x, y }) : 'void';
      if (!TILE_KINDS[kind].walkable || kind === 'door' || taken.has(x + ',' + y) || reservedBy(giants, x, y)) throw new Error(layout.id + ': no room for a rail terminus at ' + x + ',' + y);
    }
  }
  const facing = OPPOSITE[end.outward];
  const barrier = tileAt(end, BARRIER_DEPTH, 0);
  const boards = [tileAt(end, 1, -APRON_VERGE), tileAt(end, 1, last + APRON_VERGE)];
  return {
    ...layout,
    steps: [...layout.steps, ...aprons.map((rect) => ({ kind: 'patch' as const, rect, tile: APRON_TILE }))],
    assemblies: [...layout.assemblies, { id: layout.id + '-buffer-stop', assembly: 'buffer-stop', at: { room: 'ground', dx: end.at.x, dy: end.at.y }, facing }],
    objects: [
      ...layout.objects,
      { id: layout.id + '-rail-end-barrier', object: 'jersey-barrier', at: { room: 'ground', dx: barrier.x, dy: barrier.y }, facing },
      ...boards.map((at, index) => ({ id: layout.id + '-track-end-board-' + index, object: 'track-end-board', at: { room: 'ground', dx: at.x, dy: at.y }, facing })),
    ],
  };
}

export function endRails(layout: DistrictLayout, land: LandMap): DistrictLayout {
  if (!layout.square) return layout;
  const { column, row } = layout.square;
  return freeRailEnds()
    .filter(({ at }) => Math.floor(at.x / SQUARE) === column && Math.floor(at.y / SQUARE) === row)
    .map((end) => ({ ...end, at: { x: end.at.x - column * SQUARE, y: end.at.y - row * SQUARE } }))
    .reduce((dressed, end) => closeRail(dressed, land, end), layout);
}
