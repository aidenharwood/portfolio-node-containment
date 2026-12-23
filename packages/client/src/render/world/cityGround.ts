import { CENTRAL_X, CROSSING_AT, FLOODLINE_X, FRAME_AT, type TileKindId, type TileLayout } from '@containment/shared';
import { TEXTURE } from '../../lowpoly/textureIds.ts';
import { jitter, noise3 } from '../surface/tint.ts';
import type { GroundLook } from './groundLooks.ts';
import { letter } from './groundLetters.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import type { GroundSheets, Paint, Spot } from './surfaceSheet.ts';

const ICE = 0x50e9ff;
const MINT = 0x47efa2;
const LILAC = 0xcd78ff;
const INK = 0x10182a;
const PAINT = { hex: 0xb0bfd2, layer: TEXTURE.road } as const satisfies Paint;
const LANE = { hex: 0xe5b34a, layer: TEXTURE.road } as const satisfies Paint;
const CROSSINGS = new Set([22, 28, 57, 62, 68, 74, 84, 89]);
const CROSSING_ROWS = new Set([24, 42, 46, 55, 60]);

function quayLook(kind: TileKindId, tx: number, tz: number): GroundLook | null {
  const tone = noise3(tx, tz, 0, 37);
  switch (kind) {
    case 'asphalt':
      return { layer: TEXTURE.road, hex: noise3(Math.floor(tx / 3), Math.floor(tz / 2), 2) > 0.72 ? 0x272d4a : 0x20253c };
    case 'grate':
      return { layer: TEXTURE.mesh, hex: 0x44557c };
    case 'plating':
      return { layer: TEXTURE.deck, hex: (tx + tz) % 3 ? 0x3a4964 : 0x42547a };
    case 'rust':
      return { layer: TEXTURE.corrosion, hex: jitter(0x6a4358, 0.03, tone) };
    case 'concrete':
      return { layer: TEXTURE.slabs, hex: jitter(0x4b5b77, 0.03, tone) };
    case 'paving':
      return { layer: TEXTURE.flags, hex: jitter((tx + tz) % 4 === 0 ? 0x474b6b : 0x4c5273, 0.025, tone) };
    default:
      return null;
  }
}

function spillLook(kind: TileKindId, tx: number, tz: number): GroundLook | null {
  const tone = noise3(tx, tz, 0, 37);
  switch (kind) {
    case 'asphalt':
      return { layer: TEXTURE.road, hex: noise3(Math.floor(tx / 2), Math.floor(tz / 2), 3) > 0.78 ? 0x453048 : 0x2e2843 };
    case 'concrete':
      return { layer: TEXTURE.slabs, hex: jitter((tx + tz) % 3 ? 0x6b4853 : 0x5f4762, 0.03, tone) };
    case 'paving':
      return { layer: TEXTURE.flags, hex: jitter(0x5a4968, 0.03, tone) };
    default:
      return quayLook(kind, tx, tz);
  }
}

const CROSSING = { x: CENTRAL_X + CROSSING_AT.x, z: CROSSING_AT.y, half: 5 } as const;
const FRAME = { x: CENTRAL_X + FRAME_AT.x, z: FRAME_AT.y, wide: 7.4, deep: 3.4 } as const;
const WALK_HALF = 2;
const PLAZA_FROM = 46;
const FLAGS = { band: 0x3c4056, knot: 0x2f3347, slabs: [0x5b5e75, 0x535670], walk: 0x6a6c80, edge: 0x3f435a } as const;

function flagstone(tx: number, tz: number): number {
  const [across, along] = [Math.abs(tx - FRAME.x), Math.abs(tz - FRAME.z)];
  if (tz < PLAZA_FROM || tz > 59 || across > 16) return across <= WALK_HALF ? FLAGS.walk : 0x50536a;
  const [banded, crossed] = [across % 4 === 0 && across > 0, along % 3 === 0 && along > 0];
  if (banded || crossed) return banded && crossed ? FLAGS.knot : FLAGS.band;
  return FLAGS.slabs[(Math.floor((tx - FRAME.x + 20) / 4) + Math.floor((tz - FRAME.z + 18) / 3)) % 2]!;
}

function centralLook(kind: TileKindId, tx: number, tz: number): GroundLook | null {
  const tone = noise3(tx, tz, 0, 37);
  switch (kind) {
    case 'paving':
      return { layer: TEXTURE.flags, hex: jitter(flagstone(tx, tz), 0.02, tone) };
    case 'concrete':
      return { layer: TEXTURE.slabs, hex: jitter(0x565b70, 0.03, tone) };
    default:
      return quayLook(kind, tx - CENTRAL_X, tz);
  }
}

interface DeckZone {
  readonly deck: number;
  readonly accent: number;
}

function galleryOf(x: number, z: number): DeckZone {
  if (z >= 32) return { deck: 0x3b5964, accent: 0x6ff9ff };
  if (z < 16 && x >= 14 && x <= 37) return { deck: 0x553550, accent: 0xff2444 };
  return x < 20 ? { deck: 0x63493f, accent: 0xff9922 } : x >= 32 ? { deck: 0x2b476f, accent: 0x318bff } : { deck: 0x42546a, accent: 0x6ff9ff };
}

function wardOf(tx: number, ty: number): DeckZone {
  if (ty >= 31) return { deck: 0x35606e, accent: 0x6ff9ff };
  if (ty <= 12) return { deck: 0x5a4c80, accent: 0xc478ff };
  if (tx < 17) return { deck: 0x7a4f66, accent: 0xff9438 };
  if (tx > 28) return { deck: 0x2f5d60, accent: 0x52ffb9 };
  return { deck: 0x693b63, accent: 0xff5094 };
}

export const zoneAccent = (clinic: boolean, tx: number, ty: number): number => (clinic ? wardOf(tx, ty) : galleryOf(tx, ty)).accent;

function deckLook(kind: TileKindId, zone: DeckZone, layer: number, tx: number, ty: number): GroundLook | null {
  if (kind === 'hazard') return { layer: TEXTURE.stripes, hex: 0xffffff };
  if (kind === 'grate') return { layer: TEXTURE.mesh, hex: 0x4a5574 };
  if (kind === 'water' || kind === 'coolant' || kind === 'wall') return null;
  return { layer, hex: jitter(zone.deck, 0.02, noise3(tx, ty, 0, 83)) };
}

export function cityLook(layout: OwnedLayout, kind: TileKindId, tx: number, ty: number): GroundLook | null {
  if (layout.floodline) return tx < CENTRAL_X ? spillLook(kind, tx, ty) : tx < FLOODLINE_X ? centralLook(kind, tx, ty) : quayLook(kind, tx - FLOODLINE_X, ty);
  if (!layout.stillwater) return null;
  return layout.clinic ? deckLook(kind, wardOf(tx, ty), TEXTURE.glaze, tx, ty) : deckLook(kind, galleryOf(tx, ty), TEXTURE.deck, tx, ty);
}

interface Lane {
  readonly horizontal: boolean;
  readonly row: number;
  readonly width: number;
  readonly along: number;
}

const isRoad = (layout: TileLayout, x: number, y: number): boolean => layout.tileAt({ x, y }) === 'asphalt';

function laneAt(layout: TileLayout, tx: number, ty: number): Lane | null {
  const run = (dx: number, dy: number): readonly [number, number] => {
    let before = 0;
    let after = 0;
    while (before < 12 && isRoad(layout, tx - dx * (before + 1), ty - dy * (before + 1))) before++;
    while (after < 12 && isRoad(layout, tx + dx * (after + 1), ty + dy * (after + 1))) after++;
    return [before, after];
  };
  const [west, east] = run(1, 0);
  const [north, south] = run(0, 1);
  const [wide, deep] = [west + east + 1, north + south + 1];
  if (Math.min(wide, deep) > 6 || Math.max(wide, deep) < 5) return null;
  const horizontal = wide > deep;
  return horizontal ? { horizontal, row: north, width: deep, along: tx } : { horizontal, row: west, width: wide, along: ty };
}

function markRoad(sheets: GroundSheets, layout: TileLayout, tx: number, ty: number, crossing: boolean, colours: { readonly edge: Paint; readonly centre: Paint; readonly broken: boolean; readonly eye: number | null }): void {
  const lane = laneAt(layout, tx, ty);
  if (!lane || lane.width < 2) return;
  const { horizontal, row, width, along } = lane;
  const bar = (from: number, to: number, a0: number, a1: number, paint: Paint, lift = 1): void => {
    if (horizontal) sheets.rect(tx + a0, ty + from, tx + a1, ty + to, paint, lift);
    else sheets.rect(tx + from, ty + a0, tx + to, ty + a1, paint, lift);
  };
  if (crossing) {
    for (const at of [-0.25, 0.25]) if (!(row === 0 && at < 0) && !(row === width - 1 && at > 0)) bar(at - 0.14, at + 0.14, -0.44, 0.44, PAINT);
    return;
  }
  const edge = (at: number): void => {
    if (colours.broken && along % 3 === 2) {
      if (colours.eye !== null) bar(at - 0.04, at + 0.04, -0.1, 0.1, { hex: colours.eye, lit: true });
      return;
    }
    bar(at - 0.04, at + 0.04, -0.5, 0.5, colours.edge);
  };
  if (row === 0) edge(-0.08);
  if (row === width - 1) edge(0.08);
  if (width < 3 || along % 2 !== 0) return;
  if (width % 2 === 1 && row === (width - 1) / 2) bar(-0.05, 0.05, -0.45, 0.45, colours.centre);
  if (width % 2 === 0 && row === width / 2 - 1) bar(0.45, 0.5, -0.45, 0.45, colours.centre);
  if (width % 2 === 0 && row === width / 2) bar(-0.5, -0.45, -0.45, 0.45, colours.centre);
}

const QUAY_BARE: ReadonlySet<TileKindId> = new Set<TileKindId>(['asphalt', 'grate', 'plating', 'hazard']);
const quayHatch = (kind: TileKindId, tx: number, ty: number): boolean => !QUAY_BARE.has(kind) && tx !== 45 && tx !== 54 && tx % 7 === 2 && ty % 4 === 0;
const spillHatch = (kind: TileKindId, tx: number, ty: number): boolean => (kind === 'concrete' || kind === 'paving') && tx % 4 === 1 && ty % 3 === 2;
const STREET: ReadonlySet<TileKindId> = new Set<TileKindId>(['concrete', 'paving']);

export function hatchAt(layout: OwnedLayout, tx: number, ty: number): boolean {
  if (!layout.floodline) return false;
  const kind = layout.tileAt({ x: tx, y: ty });
  if (!STREET.has(kind) || layout.interiorAt?.({ x: tx, y: ty })) return false;
  if (tx < CENTRAL_X) return spillHatch(kind, tx, ty);
  return tx >= FLOODLINE_X && quayHatch(kind, tx - FLOODLINE_X, ty);
}

function hatchCover(sheets: GroundSheets, tx: number, ty: number, rim: number): void {
  sheets.rect(tx - 0.4, ty - 0.4, tx + 0.4, ty + 0.4, { hex: rim, layer: TEXTURE.plaster }, 1);
  sheets.rect(tx - 0.34, ty - 0.34, tx + 0.34, ty + 0.34, { hex: 0x161a28 }, 2);
  for (const at of [-0.21, -0.07, 0.07, 0.21]) sheets.rect(tx - 0.28, ty + at - 0.035, tx + 0.28, ty + at + 0.035, { hex: rim, layer: TEXTURE.plaster }, 3);
}

function markQuay(sheets: GroundSheets, layout: TileLayout, kind: TileKindId, x: number, ty: number): void {
  const tx = x - FLOODLINE_X;
  if (kind === 'asphalt') {
    markRoad(sheets, layout, x, ty, CROSSINGS.has(tx) || CROSSING_ROWS.has(ty), { edge: LANE, centre: PAINT, broken: false, eye: null });
    return;
  }
  if (kind === 'grate') {
    if (ty === 20 || ty === 46) sheets.rect(x - 0.42, ty - 0.05, x + 0.32, ty + 0.05, { hex: ICE, lit: true }, 2);
    return;
  }
  if (kind === 'plating' || kind === 'hazard') return;
  if (tx === 45 || tx === 54) {
    sheets.rect(x - 0.27, ty - 0.45, x + 0.27, ty + 0.1, { hex: INK }, 1);
    sheets.rect(x - 0.2, ty - 0.38, x + 0.2, ty - 0.26, { hex: ICE, lit: true }, 2);
    sheets.rect(x - 0.2, ty - 0.12, x + 0.2, ty, { hex: ICE, lit: true }, 2);
    return;
  }
  if (quayHatch(kind, tx, ty)) hatchCover(sheets, x, ty, 0x6c8096);
}

function markSpill(sheets: GroundSheets, layout: TileLayout, kind: TileKindId, tx: number, ty: number): void {
  if (kind === 'asphalt') {
    markRoad(sheets, layout, tx, ty, false, { edge: { hex: 0xca8862, layer: TEXTURE.road }, centre: { hex: 0xe3bf8d, layer: TEXTURE.road }, broken: true, eye: ty < 30 ? LILAC : MINT });
    return;
  }
  if (spillHatch(kind, tx, ty)) hatchCover(sheets, tx, ty, 0x80535f);
  if (kind === 'grate' && tx >= 54) sheets.rect(tx - 0.42, ty - 0.05, tx + 0.32, ty + 0.05, { hex: ty < 30 ? LILAC : MINT, lit: true }, 2);
}

const HALO = 0xffb84a;

function markFrame(sheets: GroundSheets): void {
  const { x, z, wide, deep } = FRAME;
  const stone = { hex: 0x1b2036, layer: TEXTURE.plaster } as const;
  for (const across of [-1, 1]) {
    for (const along of [-1, 1]) {
      const corner = (arm: number): readonly Spot[] => [[x + across * (wide - arm), z + along * deep], [x + across * wide, z + along * deep], [x + across * wide, z + along * (deep - arm)]];
      sheets.line(corner(2.4), 0.56, stone, 1);
      sheets.line(corner(2.2), 0.15, { hex: HALO, lit: true }, 2);
    }
  }
  letter(sheets, 'LOOK UP', x, z - deep - 0.02, 0.62, { hex: 0xd3dde4, layer: TEXTURE.plaster }, 2);
}

function markWalk(sheets: GroundSheets, tx: number, ty: number): void {
  const side = Math.sign(tx - CROSSING.x);
  const at = tx + side * 0.34;
  sheets.rect(at - 0.09, ty - 0.5, at + 0.09, ty + 0.5, { hex: 0x1b2036, layer: TEXTURE.plaster }, 1);
  if (ty % 3 !== 0) sheets.rect(at - 0.03, ty - 0.42, at + 0.03, ty + 0.42, { hex: HALO, lit: true }, 2);
}

function markCentral(sheets: GroundSheets, layout: TileLayout, kind: TileKindId, tx: number, ty: number): void {
  const across = Math.abs(tx - CROSSING.x);
  if (across === 0 && ty === FRAME.z) markFrame(sheets);
  if (kind === 'asphalt') {
    markRoad(sheets, layout, tx, ty, across <= (ty > 40 ? CROSSING.half : WALK_HALF), { edge: LANE, centre: PAINT, broken: false, eye: null });
    return;
  }
  if (kind === 'paving' && across === WALK_HALF && ty > 23 && ty < 43) markWalk(sheets, tx, ty);
  if (kind === 'grate' && ty % 4 === 2 && tx % 6 === 1) sheets.rect(tx - 0.42, ty - 0.05, tx + 0.32, ty + 0.05, { hex: HALO, lit: true }, 2);
}

const SEAL = { x: 25.5, z: 11 } as const;

export function markSeal(sheets: GroundSheets): void {
  const { x, z } = SEAL;
  const steel = { hex: 0x42516a, layer: TEXTURE.plaster } as const;
  const bone = { hex: 0xd3dde4, layer: TEXTURE.plaster } as const;
  sheets.ring(x, z, 0, 4.4, 36, () => steel, 1);
  sheets.ring(x, z, 4.05, 4.4, 36, () => ({ hex: 0x637389, layer: TEXTURE.plaster }), 2);
  sheets.ring(x, z, 3.55, 3.92, 48, (segment) => (segment % 2 === 0 ? { hex: 0xffad29, layer: TEXTURE.plaster } : { hex: 0x141a2a }), 2);
  sheets.ring(x, z, 2.95, 3.12, 36, () => bone, 2);
  sheets.ring(x, z, 1.22, 1.4, 24, () => bone, 2);
  for (let arm = 0; arm < 3; arm++) {
    const turn = (arm / 3) * Math.PI * 2;
    const at = (across: number, out: number): Spot => [x + Math.cos(turn) * across + Math.sin(turn) * out, z + Math.sin(turn) * across - Math.cos(turn) * out];
    sheets.shape([at(-0.17, 2.95), at(0.17, 2.95), at(0.17, 2.05), at(-0.17, 2.05)], bone, 2);
    sheets.shape([at(0, 1.5), at(-0.5, 2.1), at(0.5, 2.1)], bone, 2);
  }
  letter(sheets, 'W1', x, z, 0.95, { hex: 0x6ff9ff, lit: true }, 3);
}

function markGallery(sheets: GroundSheets, kind: TileKindId, tx: number, ty: number): void {
  const zone = galleryOf(tx, ty);
  if (kind === 'grate') {
    sheets.rect(tx - 0.42, ty - 0.48, tx - 0.34, ty + 0.1, { hex: zone.accent, lit: true }, 2);
    return;
  }
  if (Math.hypot(tx - SEAL.x, ty - SEAL.z) < 4.5) return;
  if (ty >= 16 && ty < 30 && (tx === 10 || tx === 42)) sheets.rect(tx - 0.64, ty - 0.46, tx - 0.36, ty + 0.26, { hex: zone.accent, lit: ty % 3 === 0, layer: ty % 3 === 0 ? undefined : TEXTURE.plaster }, 1);
  if (ty >= 33 && ty < 40 && (tx === 24 || tx === 28)) sheets.rect(tx - 0.55, ty - 0.46, tx - 0.45, ty + 0.26, { hex: 0x6ff9ff, lit: true }, 1);
}

const BEAT = 5;

function markWard(sheets: GroundSheets, layout: TileLayout, kind: TileKindId, tx: number, ty: number): void {
  const zone = wardOf(tx, ty);
  if (kind === 'grate') {
    sheets.rect(tx - 0.3, ty - 0.48, tx - 0.22, ty + 0.1, { hex: zone.accent, lit: true }, 2);
    return;
  }
  if (kind === 'hazard') return;
  const acrossX = ty < 13;
  const centre = acrossX ? 7.5 : tx < 17 ? 8.5 : tx > 29 ? 35.5 : 22.5;
  const own = acrossX ? ty : tx;
  if (Math.abs(own - centre) > 1) return;
  const along = acrossX ? tx : ty;
  const reach = own < centre ? [centre - 0.75, centre] as const : [centre, centre + 0.75] as const;
  const band = (from: number, to: number, a0: number, a1: number, paint: Paint, lift: number): void => (acrossX ? sheets.rect(a0, from, a1, to, paint, lift) : sheets.rect(from, a0, to, a1, paint, lift));
  band(reach[0], reach[1], along - 0.5, along + 0.5, { hex: 0x1a1d30, layer: TEXTURE.plaster }, 1);
  const rim = own < centre ? centre - 0.75 : centre + 0.68;
  band(rim, rim + 0.07, along - 0.5, along + 0.5, { hex: 0x74849a, layer: TEXTURE.plaster }, 2);
  if (own < centre) return;
  const other = acrossX ? layout.tileAt({ x: tx, y: ty - 1 }) : layout.tileAt({ x: tx - 1, y: ty });
  if (other !== kind) return;
  const trace: Spot[] = along % BEAT === 1 ? [[-0.5, 0], [-0.12, 0], [-0.02, -0.4], [0.12, 0.5], [0.24, 0], [0.5, 0]] : [[-0.5, 0], [0.5, 0]];
  sheets.line(trace.map(([a, c]): Spot => (acrossX ? [along + a, centre + c] : [centre + c, along + a])), 0.07, { hex: zone.accent, lit: true }, 3);
}

export function markCity(sheets: GroundSheets, layout: OwnedLayout, kind: TileKindId, tx: number, ty: number): void {
  if (layout.floodline) {
    if (tx < CENTRAL_X) markSpill(sheets, layout, kind, tx, ty);
    else if (tx < FLOODLINE_X) markCentral(sheets, layout, kind, tx, ty);
    else markQuay(sheets, layout, kind, tx, ty);
  } else if (layout.clinic) markWard(sheets, layout, kind, tx, ty);
  else if (layout.stillwater) {
    markGallery(sheets, kind, tx, ty);
    if (tx === Math.floor(SEAL.x) && ty === SEAL.z) markSeal(sheets);
  }
}
