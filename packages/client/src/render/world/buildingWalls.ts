import { isBuildingWall, type TileKindId, type WallMaterialId } from '@containment/shared';
import { SURFACE_MEAN, TEXTURE } from '../../lowpoly/textureIds.ts';
import { ALONE, FACE_INSET, PIECE, TRAY_DROP, WALL_TOP, type OpeningName, type ParapetStyle, type RoomUse, type WallStyle, type WindowRun } from '../../lowpoly/wallSet.ts';
import { noise3 } from '../surface/tint.ts';
import type { BatchSheet, StampPlace, Turn } from './batchSheet.ts';
import { zoneAccent } from './cityGround.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf } from './roofs.ts';
import { useThrough } from './roomUse.ts';
import type { OpenSides } from './shadowBlocks.ts';
import { behindSign } from './signs.ts';
import { stampOf } from './stamps.ts';
import { rgbOf, scaled, type Rgb } from './surfaceSheet.ts';
import { corporateFace, facilityFace, roomFace, streetFace, worksFace, type FaceLayer } from './wallChoice.ts';
import { alongOf, exposureAt, inRibbon, isWindowed, litWindowGlow, OUTWARD, rooflineBeat, rooflineNeonGlow, SIDE_SALT, SIDES, type Exposure, type Side } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

export const FACE_OUT = 0.5 - FACE_INSET;
export const SHADE_INSET = 0.04;
export const SHADE_OUT = FACE_OUT - SHADE_INSET;

const WINDOW_GAP = { sill: 1, head: 2.2 } as const;

const inks = (...hexes: string[]): readonly Rgb[] => hexes.map((hex) => scaled(rgbOf(Number.parseInt(hex.slice(1), 16)), 1 / SURFACE_MEAN));

const TONES: Readonly<Record<WallStyle, readonly Rgb[]>> = {
  cladding: inks('#3d4560', '#4a3a5e', '#2f4f5c', '#5a4038', '#3f4a44', '#54586a'),
  blockwork: inks('#565c70', '#5f5a68', '#4c5a60', '#6a6460'),
  brick: inks('#7a4a3a', '#6a3e3c', '#80583e', '#5c4248'),
  corporate: inks('#c9ccc4'),
  facility: inks('#ccd0c9'),
  flood: inks('#5a7484'),
  clinic: inks('#d3dad8'),
  home: inks('#8a8272', '#7c8478', '#86787c', '#76828a'),
  shop: inks('#4b5060', '#54495c', '#46565a', '#5a4e48'),
};

export const SKINS: Readonly<Record<ParapetStyle, number>> = { cladding: TEXTURE.sheeting, blockwork: TEXTURE.blocks, brick: TEXTURE.brick, corporate: TEXTURE.paintwork };

const shareOf = (seed: number, count: number): number => Math.min(count - 1, Math.floor(noise3(seed % 1021, Math.floor(seed / 1021), 7, 829) * count));

export function buildingSeedAt(layout: OwnedLayout, tx: number, ty: number): number {
  for (let plane: OwnedLayout | undefined = layout, lowest: number | null = null; ; plane = plane.beneath) {
    const building = plane && roofPlanOf(plane).buildingAt({ x: tx, y: ty });
    if (building) lowest = building.id;
    if (!plane?.beneath) return lowest ?? Math.floor(tx / 24) * 31 + Math.floor(ty / 24) * 17;
  }
}

export const toneOf = (style: WallStyle, seed: number): Rgb => {
  const tones = TONES[style];
  return tones[shareOf(seed, tones.length)] as Rgb;
};

export function styleOf(layout: OwnedLayout, material: WallMaterialId, exposure: Exposure, beside: TileKindId): WallStyle {
  if (exposure === 'air') return material === 'wall' ? 'corporate' : material;
  if (material !== 'wall') return beside === 'boards' || beside === 'carpet' ? 'home' : 'shop';
  return layout.clinic ? 'clinic' : layout.stillwater ? 'flood' : 'facility';
}

interface FaceSpot {
  readonly layout: OwnedLayout;
  readonly material: WallMaterialId;
  readonly style: WallStyle;
  readonly side: Side;
  readonly tx: number;
  readonly ty: number;
  readonly topmost: boolean;
  readonly hollow: boolean;
}

const LOOKOUTS = 0.3;

function pierced(layout: OwnedLayout, tx: number, ty: number, side: Side): boolean {
  const material = layout.tileAt({ x: tx, y: ty });
  if (!isBuildingWall(material)) return false;
  const [dx, dy] = OUTWARD[side];
  const faces = [exposureAt(layout, tx + dx, ty + dy), exposureAt(layout, tx - dx, ty - dy)];
  if (!faces.includes('room') || faces.some((exposure) => exposure !== 'room' && exposure !== 'air')) return false;
  if (material !== 'wall') return faces.includes('air') && isWindowed(material, tx, ty);
  const along = dx === 0 ? tx : ty;
  if (faces.includes('air')) return inRibbon(along);
  return noise3(Math.floor(along / 3), dx === 0 ? ty : tx, dx === 0 ? 1 : 2, 521) < LOOKOUTS;
}

export function windowAt(layout: OwnedLayout, tx: number, ty: number, side: Side): WindowRun | null {
  if (!pierced(layout, tx, ty, side)) return null;
  if (layout.tileAt({ x: tx, y: ty }) !== 'wall') return ALONE;
  const [dx, dy] = OUTWARD[side];
  const joins = (way: 1 | -1): boolean => layout.tileAt({ x: tx + dy * way, y: ty - dx * way }) === 'wall' && pierced(layout, tx + dy * way, ty - dx * way, side);
  return { left: joins(-1), right: joins(1) };
}

const DOORSIDE = 2;

function besideDoor(layout: OwnedLayout, tx: number, ty: number, side: Side): boolean {
  const [dx, dy] = OUTWARD[side];
  for (let step = 1; step <= DOORSIDE; step++) if (layout.tileAt({ x: tx - Math.abs(dy) * step, y: ty - Math.abs(dx) * step }) === 'door') return true;
  return false;
}

const openingIn = (material: WallMaterialId, use: RoomUse): OpeningName => (material === 'wall' ? 'ribbon' : use === 'trade' ? 'shop' : 'hab');

function layersOf({ layout, material, style, side, tx, ty, topmost, hollow }: FaceSpot): FaceLayer[] {
  const storey = layout.storey ?? 0;
  const salt = SIDE_SALT[side] + storey * 8;
  const pick = noise3(tx, ty, salt, 9);
  const detail = noise3(tx, ty, salt, 10);
  const along = alongOf(side, tx, ty);
  const window = windowAt(layout, tx, ty, side);
  switch (style) {
    case 'facility':
      return facilityFace({ pick, detail, window, run: noise3(Math.floor(along / 3), side === 'south' || side === 'north' ? ty : tx, salt, 11), code: noise3(Math.floor(tx / 16), Math.floor(ty / 16), 0, 12) });
    case 'flood':
    case 'clinic':
      return worksFace(style, { along, pick, detail, window, accent: zoneAccent(style === 'clinic', tx, ty) });
    case 'home':
    case 'shop':
      return roomFace(style, { pick, detail, opening: window && openingIn(material, useThrough(layout, tx, ty, side)) });
    default: {
      const neon = topmost ? rooflineNeonGlow(material, tx, ty, side) : null;
      const spot = { pick, detail, window, hollow, glow: litWindowGlow(material, tx, ty, side, storey), neon, beat: rooflineBeat(tx, ty, side), aloft: storey > 0, bare: behindSign(layout, tx, ty, side), use: useThrough(layout, tx, ty, side), doorside: besideDoor(layout, tx, ty, side) };
      return style === 'corporate' ? corporateFace(spot) : streetFace(style, spot);
    }
  }
}

export function layFace(into: BatchSheet, layers: readonly FaceLayer[], place: StampPlace): void {
  for (const { piece, glow, beat } of layers) into.stamp(stampOf(piece), glow === undefined ? place : { ...place, glow: rgbOf(glow), ...(beat ? { beat } : {}) });
}

export interface WallOptions {
  readonly outsideOnly?: boolean;
  readonly topmost?: boolean;
}

export function shadeWall(into: BatchSheet, { x, y, z }: StampPlace, open: OpenSides, from: number, to: number): void {
  const [south, east, north, west] = open.map((edge) => (edge ? SHADE_OUT : 0.5)) as [number, number, number, number];
  into.block([x - west, y + from, z - north], [x + east, y + to, z + south], open);
}

export function layWall(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, { outsideOnly = false, topmost = true }: WallOptions = {}): void {
  const material = layout.tileAt({ x: tx, y: ty });
  if (!isBuildingWall(material)) return;
  const at = { x: tx, y: layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT, z: ty };
  const seed = buildingSeedAt(layout, tx, ty);
  const besides = SIDES.map((side) => {
    const [dx, dy] = OUTWARD[side];
    const exposure = exposureAt(layout, tx + dx, ty + dy);
    return { exposure, style: styleOf(layout, material, exposure, layout.tileAt({ x: tx + dx, y: ty + dy })) };
  });
  const outer = besides.find(({ exposure }) => exposure === 'air')?.style;
  const inner = besides.find(({ exposure }) => exposure === 'room')?.style;
  into.stamp(stampOf(PIECE.tray), at);
  const open = besides.map(({ exposure }) => exposure !== 'shut') as unknown as OpenSides;
  const top = topmost ? WALL_TOP - TRAY_DROP - SHADE_INSET : WALL_TOP;
  const lit = !outsideOnly && SIDES.some((side) => windowAt(layout, tx, ty, side) !== null);
  shadeWall(into, at, open, 0, lit ? WINDOW_GAP.sill : top);
  if (lit) shadeWall(into, at, open, WINDOW_GAP.head, top);
  besides.forEach(({ exposure, style }, index) => {
    const turn = index as Turn;
    const side = SIDES[index] as Side;
    if (outsideOnly && exposure !== 'air' && exposure !== 'jamb') return;
    if (exposure === 'shut') into.stamp(stampOf(PIECE.cap), { ...at, turn, out: 0.5 });
    else if (exposure === 'blind') into.stamp(stampOf(PIECE.blind), { ...at, turn, out: FACE_OUT });
    else if (exposure === 'jamb') {
      const jamb = outer ?? inner ?? styleOf(layout, material, 'room', 'void');
      into.stamp(stampOf(PIECE.reveal(jamb)), { ...at, turn, out: 0.5, tone: toneOf(jamb, seed) });
    } else layFace(into, layersOf({ layout, material, style, side, tx, ty, topmost, hollow: outsideOnly }), { ...at, turn, out: FACE_OUT, along: alongOf(side, tx, ty), tone: toneOf(style, seed) });
  });
  for (let corner = 0; corner < 4; corner++) {
    const turn = corner as Turn;
    const [first, second] = [besides[corner]!, besides[(corner + 1) % 4]!];
    const facing = [first, second].map(({ exposure }) => exposure);
    if (facing.every((exposure) => exposure === 'air' || exposure === 'room' || exposure === 'blind')) {
      const post = facing.includes('air') ? outer : facing.includes('room') ? inner : undefined;
      if (post && (!outsideOnly || facing.includes('air'))) into.stamp(stampOf(PIECE.post(post)), { ...at, turn, side: FACE_OUT, out: FACE_OUT, tone: toneOf(post, seed) });
      continue;
    }
    if (facing.some((exposure) => exposure !== 'shut')) continue;
    const [ax, ay] = OUTWARD[SIDES[corner] as Side];
    const [bx, by] = OUTWARD[SIDES[(corner + 1) % 4] as Side];
    const diagonal = { x: tx + ax + bx, y: ty + ay + by };
    const exposure = exposureAt(layout, diagonal.x, diagonal.y);
    if (exposure !== 'air' && (exposure !== 'room' || outsideOnly)) continue;
    const style = styleOf(layout, material, exposure, layout.tileAt(diagonal));
    into.stamp(stampOf(PIECE.filler(style)), { ...at, turn, side: 0.5, out: 0.5, tone: toneOf(style, seed) });
  }
}
