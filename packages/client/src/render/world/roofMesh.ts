import { isBuildingWall, type TileRect } from '@containment/shared';
import type { Point } from '../../lowpoly/model.ts';
import { TEXTURE } from '../../lowpoly/textureIds.ts';
import { spaced } from '../../lowpoly/lettering.ts';
import { PIECE, roofPitch, SIGN_END, SIGN_LETTER, SIGN_TALL, type RoofFitting, type RoofStyle } from '../../lowpoly/wallSet.ts';
import { noise3 } from '../surface/tint.ts';
import type { BatchSheet, Sheeting, StampPlace, Turn } from './batchSheet.ts';
import { FACE_OUT, SHADE_INSET, SKINS, toneOf } from './buildingWalls.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import type { RoofBuilding } from './roofs.ts';
import { NO_SIDE } from './shadowBlocks.ts';
import { SIGN_LIGHTS, signOf } from './signs.ts';
import { stampOf } from './stamps.ts';
import { inkOn, rgbOf } from './surfaceSheet.ts';
import { OUTWARD, SIDES } from './wallFaces.ts';
import { ROOF_HUES } from './wallPalette.ts';

type Spot = readonly [x: number, y: number];

const DECK = 0.05;
const LID = 0.1;
const SKIRT_FROM = 0.07;
const PITCH = { base: 0.1, eave: 0.15, verge: 0.1 } as const;
const KIT: Readonly<Record<RoofStyle, readonly RoofFitting[]>> = {
  corporate: ['plant', 'vent', 'dish', 'mast', 'vent'],
  cladding: ['cooler', 'water', 'whip', 'cooler', 'vent'],
  blockwork: ['skylight', 'hatch', 'skylight', 'flues', 'whip'],
};
const KIT_SPACING = 2;
const LEAST_KIT = 1;
const TILES_PER_KIT = 30;
const CHIMNEYS = 0.7;
const SOLAR_RUN = 3;
const SOLAR = 0.45;
const SIGN_OUT = 0.56;
const SIGN_PITCH = SIGN_TALL + 0.06;
const UP: Point = [0, 1, 0];

const DECKS: Readonly<Record<RoofStyle, Sheeting>> = {
  corporate: { layer: TEXTURE.paintwork, colour: inkOn(ROOF_HUES.wall, TEXTURE.paintwork) },
  cladding: { layer: TEXTURE.sheeting, colour: inkOn(ROOF_HUES.cladding, TEXTURE.sheeting) },
  blockwork: { layer: TEXTURE.membrane, colour: inkOn(ROOF_HUES.blockwork, TEXTURE.membrane) },
};
const TILES: Sheeting = { layer: TEXTURE.shingles, colour: inkOn(ROOF_HUES.brick, TEXTURE.shingles) };
const VERGE: Sheeting = { layer: -1, colour: inkOn(0x20242c, -1) };

export interface RoofScope {
  readonly region: TileRect;
  readonly covered?: (x: number, y: number) => boolean;
  readonly sealed?: boolean;
}

class RoofLayer {
  readonly into: BatchSheet;
  readonly building: RoofBuilding;
  readonly region: TileRect;
  readonly sealed: boolean;
  private readonly width: number;
  private readonly covered: (x: number, y: number) => boolean;

  constructor(into: BatchSheet, layout: OwnedLayout, building: RoofBuilding, { region, covered = () => false, sealed = false }: RoofScope) {
    this.into = into;
    this.building = building;
    this.region = region;
    this.sealed = sealed;
    this.width = layout.width;
    this.covered = covered;
  }

  holds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && this.building.tiles.has(y * this.width + x);
  }

  bare(x: number, y: number): boolean {
    return this.holds(x, y) && !this.covered(x, y);
  }

  within(x: number, y: number): boolean {
    const { region } = this;
    return x >= region.x && y >= region.y && x < region.x + region.width && y < region.y + region.height;
  }

  *tiles(everywhere = false): Generator<Spot> {
    for (const at of this.building.tiles) {
      const x = at % this.width;
      const y = (at - x) / this.width;
      if ((everywhere || this.within(x, y)) && !this.covered(x, y)) yield [x, y];
    }
  }

  get loaded(): boolean {
    for (const at of this.building.tiles) if (this.covered(at % this.width, Math.floor(at / this.width))) return true;
    return false;
  }

  hash(salt: number): number {
    return noise3(this.building.id % 100003, salt, 0, 433);
  }

  upright(from: readonly [number, number], to: readonly [number, number], facing: Point, heights: readonly [number, number, number, number], sheeting: Sheeting): void {
    const [fromLow, toLow, toHigh, fromHigh] = heights;
    const points: Point[] = [[from[0], fromLow, from[1]], [to[0], toLow, to[1]], [to[0], toHigh, to[1]], [from[0], fromHigh, from[1]]];
    const along = (x: number, z: number): number => (facing[0] === 0 ? x : z);
    this.into.polygon(points, facing, { ...sheeting, uvs: points.map(([x, y, z]) => [along(x, z), -y] as const) });
  }
}

function skirts(roof: RoofLayer): void {
  const { building, into } = roof;
  for (const { x, y, top, kind } of building.walls) {
    if (kind === 'track' || top >= building.eaves || !roof.within(x, y)) continue;
    const style = isBuildingWall(kind) ? (kind === 'wall' ? 'corporate' : kind) : building.material === 'wall' ? 'corporate' : building.material;
    const sheeting: Sheeting = { layer: SKINS[style], colour: toneOf(style, building.id) };
    SIDES.forEach((side) => {
      const [dx, dy] = OUTWARD[side];
      if (roof.holds(x + dx, y + dy)) return;
      const [cx, cz] = [x + dx * FACE_OUT, y + dy * FACE_OUT];
      const heights = [top - SKIRT_FROM, top - SKIRT_FROM, building.eaves + DECK, building.eaves + DECK] as const;
      roof.upright([cx - dy * 0.5, cz - dx * 0.5], [cx + dy * 0.5, cz + dx * 0.5], [dx, 0, dy], heights, sheeting);
    });
    into.polygon([[x - 0.5, top, y - 0.5], [x + 0.5, top, y - 0.5], [x + 0.5, top, y + 0.5], [x - 0.5, top, y + 0.5]], UP, VERGE);
  }
}

function kitSpots(roof: RoofLayer, style: RoofStyle): ReadonlyMap<string, RoofFitting> {
  const free: { readonly x: number; readonly y: number; readonly rank: number }[] = [];
  for (const [x, y] of roof.tiles(true)) {
    let clear = true;
    for (let dy = -1; dy <= 1 && clear; dy++) for (let dx = -1; dx <= 1; dx++) if (!roof.bare(x + dx, y + dy)) clear = false;
    if (clear) free.push({ x, y, rank: noise3(x, y, roof.building.id % 97, 461) });
  }
  free.sort((a, b) => a.rank - b.rank);
  const wanted = LEAST_KIT + Math.floor(free.length / TILES_PER_KIT + roof.hash(11) * 1.5);
  const chosen = new Map<string, RoofFitting>();
  const taken: Spot[] = [];
  const kit = KIT[style];
  for (const { x, y } of free) {
    if (taken.length >= wanted) break;
    if (taken.some(([ox, oy]) => Math.max(Math.abs(ox - x), Math.abs(oy - y)) < KIT_SPACING)) continue;
    chosen.set(`${x},${y}`, kit[(taken.length + Math.floor(roof.hash(5) * kit.length)) % kit.length]!);
    taken.push([x, y]);
  }
  return chosen;
}

function flatRoof(roof: RoofLayer, style: RoofStyle): void {
  const { into, building } = roof;
  const deck = building.eaves + DECK;
  const [coping, corner] = [stampOf(PIECE.coping(style)), stampOf(PIECE.copingCorner(style))];
  const kit = kitSpots(roof, style);
  for (const [x, y] of roof.tiles()) {
    const at: StampPlace = { x, y: deck, z: y };
    const fitting = kit.get(`${x},${y}`);
    if (fitting) into.stamp(stampOf(PIECE.roofFitting(fitting)), { ...at, turn: Math.floor(noise3(x, y, 3, 467) * 4) as Turn });
    if (fitting !== 'skylight') into.polygon([[x - 0.5, deck, y + 0.5], [x + 0.5, deck, y + 0.5], [x + 0.5, deck, y - 0.5], [x - 0.5, deck, y - 0.5]], UP, DECKS[style]);
    else if (roof.sealed) into.stamp(stampOf(PIECE.skylightWell), at);
    const edges = SIDES.map((side) => !roof.holds(x + OUTWARD[side][0], y + OUTWARD[side][1]));
    edges.forEach((edge, index) => {
      const turn = index as Turn;
      if (edge) into.stamp(coping, { ...at, turn, out: 0.5 });
      const next = edges[(index + 1) % 4]!;
      const [ax, ay] = OUTWARD[SIDES[index]!];
      const [bx, by] = OUTWARD[SIDES[(index + 1) % 4]!];
      if ((edge && next) || (!edge && !next && !roof.holds(x + ax + bx, y + ay + by))) into.stamp(corner, { ...at, turn, side: 0.43, out: 0.43 });
    });
  }
}

function pitchedRoof(roof: RoofLayer): void {
  const { into, building } = roof;
  const { x: left, y: near, width, height } = building.bounds;
  const alongX = width >= height;
  const span = alongX ? height : width;
  const start = alongX ? near : left;
  const half = span / 2;
  const pitch = roofPitch(span);
  const base = building.eaves + PITCH.base;
  const rise = (across: number): number => base + Math.min(across, span - across) * pitch;
  const place = (along: number, across: number): readonly [number, number] => (alongX ? [along, start - 0.5 + across] : [start - 0.5 + across, along]);
  const facing = (along: number, across: number): Point => (alongX ? [along, 0, across] : [across, 0, along]);
  const holds = (along: number, across: number): boolean => (alongX ? roof.holds(along, start + across) : roof.holds(start + across, along));
  const brick: Sheeting = { layer: TEXTURE.brick, colour: toneOf('brick', building.id) };
  const steep = Math.hypot(1, pitch);
  const slope = (a0: number, a1: number, c0: number, c1: number): void => {
    const points = ([[a0, c0], [a1, c0], [a1, c1], [a0, c1]] as const).map(([along, across]): Point => {
      const [x, z] = place(along, across);
      return [x, rise(across), z];
    });
    into.polygon(points, UP, { ...TILES, uvs: ([[a0, c0], [a1, c0], [a1, c1], [a0, c1]] as const).map(([along, across]) => [along, (across < half || c1 <= half ? across : span - across) * -steep] as const) });
  };
  for (const [x, y] of roof.tiles()) {
    const along = alongX ? x : y;
    const across = (alongX ? y : x) - start;
    const ends = [!holds(along - 1, across), !holds(along + 1, across)] as const;
    const eaves = [!holds(along, across - 1), !holds(along, across + 1)] as const;
    const a0 = along - 0.5 - (ends[0] ? PITCH.verge : 0);
    const a1 = along + 0.5 + (ends[1] ? PITCH.verge : 0);
    const downhill = [across + 0.5 <= half, across + 0.5 >= half] as const;
    const c0 = across - (eaves[0] && downhill[0] ? PITCH.eave : 0);
    const c1 = across + 1 + (eaves[1] && downhill[1] ? PITCH.eave : 0);
    if (c0 < half) slope(a0, a1, c0, Math.min(c1, half));
    if (c1 > half) slope(a0, a1, Math.max(c0, half), c1);
    const crosses = across < half && across + 1 > half;
    const pieces: readonly (readonly [number, number])[] = crosses ? [[across, half], [half, across + 1]] : [[across, across + 1]];
    ([-1, 1] as const).forEach((way, side) => {
      if (ends[side]) {
        for (const [from, to] of pieces) {
          roof.upright(place(along + way * FACE_OUT, from), place(along + way * FACE_OUT, to), facing(way, 0), [building.eaves - SKIRT_FROM, building.eaves - SKIRT_FROM, rise(to), rise(from)], brick);
          const edge = way < 0 ? a0 : a1;
          roof.upright(place(edge, from), place(edge, to), facing(way, 0), [rise(from) - 0.16, rise(to) - 0.16, rise(to), rise(from)], VERGE);
        }
      }
      if (!eaves[side]) return;
      const wall = across + 0.5 + way * FACE_OUT;
      roof.upright(place(along - 0.5, wall), place(along + 0.5, wall), facing(0, way), [building.eaves - SKIRT_FROM, building.eaves - SKIRT_FROM, rise(wall), rise(wall)], brick);
      if (!downhill[side]) return;
      const turn = (alongX ? (way > 0 ? 0 : 2) : way > 0 ? 1 : 3) as Turn;
      into.stamp(stampOf(PIECE.gutter), { x, y: rise(way < 0 ? c0 : c1) + 0.02, z: y, turn, out: 0.5 + PITCH.eave });
    });
    const clear = !crosses && !ends[0] && !ends[1] && !eaves[0] && !eaves[1];
    const downward = across < half ? -1 : 1;
    if (clear && noise3(Math.floor(along / SOLAR_RUN), downward, building.id % 991, 471) < SOLAR) {
      const turn = (alongX ? (downward > 0 ? 0 : 2) : downward > 0 ? 1 : 3) as Turn;
      into.stamp(stampOf(PIECE.solar(pitch)), { x, y: rise(across + 0.5), z: y, turn });
    }
    const crowned = crosses || across === half;
    if (crowned) {
      const [rx, rz] = place(along, half);
      into.stamp(stampOf(PIECE.ridge), { x: rx, y: rise(half), z: rz, turn: alongX ? 0 : 1 });
    }
  }
  if (roof.hash(7) >= CHIMNEYS || span < 5) return;
  const reach = alongX ? width : height;
  const along = (alongX ? left : near) + (roof.hash(8) < 0.5 ? 1 : reach - 2);
  const across = Math.floor(half) + 1;
  const [x, z] = place(along, across + 0.5);
  if (roof.within(Math.round(x), Math.round(z)) && holds(along, across)) into.stamp(stampOf(PIECE.chimney), { x, y: rise(across + 1), z, turn: alongX ? 0 : 1, tone: brick.colour });
}

function nameSign(roof: RoofLayer, layout: OwnedLayout): void {
  const { building, into } = roof;
  const sign = signOf(layout, building);
  if (!sign || !roof.within(sign.door.x, sign.door.y)) return;
  const { lines, neon, turn, x, z } = sign;
  const half = sign.width / 2;
  lines.forEach((line, row) => {
    const place = { x, y: building.eaves + DECK + (lines.length - 1 - row) * SIGN_PITCH, z, turn, out: SIGN_OUT, glow: rgbOf(SIGN_LIGHTS[neon]) };
    const { letters, width } = spaced(line, SIGN_LETTER);
    into.stamp(stampOf(PIECE.signBoard), { ...place, stretch: half * 2 - SIGN_END });
    for (const side of [-1, 1]) {
      into.stamp(stampOf(PIECE.signEnd), { ...place, side: side * (half - SIGN_END / 2) });
      into.stamp(stampOf(PIECE.signPost), { ...place, side: side * (half - 0.24) });
    }
    for (const { char, letter, at } of letters) if (letter) into.stamp(stampOf(PIECE.signLetter(char)), { ...place, side: at - width / 2 });
  });
}

function shadeRoof(roof: RoofLayer): void {
  const { building, into, region } = roof;
  const [low, high] = [building.eaves + DECK - LID, building.eaves + DECK - SHADE_INSET];
  for (let y = region.y; y < region.y + region.height; y++) {
    for (let x = region.x; x < region.x + region.width; x++) {
      if (!roof.bare(x, y)) continue;
      const from = x;
      while (x + 1 < region.x + region.width && roof.bare(x + 1, y)) x++;
      into.block([from - 0.5, low, y - 0.5], [x + 0.5, high, y + 0.5], NO_SIDE);
    }
  }
}

export function layRoof(into: BatchSheet, layout: OwnedLayout, building: RoofBuilding, scope: RoofScope): void {
  const roof = new RoofLayer(into, layout, building, scope);
  skirts(roof);
  const { material } = building;
  if (material === 'brick' && !roof.loaded) pitchedRoof(roof);
  else flatRoof(roof, material === 'wall' ? 'corporate' : material === 'cladding' ? 'cladding' : 'blockwork');
  if (!roof.sealed) nameSign(roof, layout);
  shadeRoof(roof);
}
