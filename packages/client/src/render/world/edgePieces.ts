import { TILE_KINDS, type TileKindId } from '@containment/shared';
import { BLOCK_TALL, PIECE, RAIL_LIGHTS, RAIL_TALL, type ParapetStyle } from '../../lowpoly/wallSet.ts';
import { noise3 } from '../surface/tint.ts';
import type { BatchSheet, StampPlace, Turn } from './batchSheet.ts';
import { buildingSeedAt, SHADE_INSET, SHADE_OUT, toneOf } from './buildingWalls.ts';
import type { Doorway } from './doorways.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf } from './roofs.ts';
import type { OpenSides } from './shadowBlocks.ts';
import { stampOf } from './stamps.ts';
import { OUTWARD, SIDES } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

const RAIL_OUT = 0.44;
const PARAPET_AT = 0.39;
const PARAPET_HALF = 0.07;
const POST_EVERY = 2;
const GATE_AT = 0.42;
const LAMPS = 0.3;
const BLOCK_SHADE = SHADE_OUT - 0.08;
const ARMS: readonly (readonly [Turn, number, number])[] = [[0, 1, 0], [1, 0, -1], [2, -1, 0], [3, 0, 1]];

export const isEdge = (kind: TileKindId): kind is 'fence' | 'barrier' => kind === 'fence' || kind === 'barrier';

export function parapetStyleAt(layout: OwnedLayout, tx: number, ty: number): ParapetStyle {
  for (let plane: OwnedLayout | undefined = layout, style: ParapetStyle | null = null; ; plane = plane.beneath) {
    const building = plane && roofPlanOf(plane).buildingAt({ x: tx, y: ty });
    if (building) style = building.material === 'wall' ? 'corporate' : building.material;
    if (!plane?.beneath) return style ?? 'cladding';
  }
}

function shadeParapet(into: BatchSheet, { x, y, z }: StampPlace, [dx, dy]: readonly [number, number]): void {
  const [cx, cz] = [x + dx * PARAPET_AT, z + dy * PARAPET_AT];
  const [wide, deep] = [dx === 0 ? 0.5 : PARAPET_HALF, dy === 0 ? 0.5 : PARAPET_HALF];
  into.block([cx - wide, y, cz - deep], [cx + wide, y + RAIL_TALL - SHADE_INSET, cz + deep]);
}

function layBrink(into: BatchSheet, layout: OwnedLayout, kind: 'fence' | 'barrier', tx: number, ty: number, at: StampPlace): void {
  const seed = buildingSeedAt(layout, tx, ty);
  const style = parapetStyleAt(layout, tx, ty);
  const tone = toneOf(style, seed);
  const solid = kind === 'barrier';
  const out = solid ? PARAPET_AT : RAIL_OUT;
  const run = stampOf(solid ? PIECE.parapetWall(style) : PIECE.railing(RAIL_LIGHTS[seed % RAIL_LIGHTS.length]!));
  const post = stampOf(solid ? PIECE.parapetPost(style) : PIECE.railPost);
  const ledge = stampOf(PIECE.slabEdge(style));
  const open = SIDES.map((side) => layout.tileAt({ x: tx + OUTWARD[side][0], y: ty + OUTWARD[side][1] }) === 'void');
  open.forEach((edge, index) => {
    const turn = index as Turn;
    if (edge) {
      into.stamp(run, { ...at, turn, out, tone });
      into.stamp(ledge, { ...at, turn, out: 0.5, tone });
      if (solid) shadeParapet(into, at, OUTWARD[SIDES[index]!]);
    }
    const next = open[(index + 1) % 4]!;
    const [ax, ay] = OUTWARD[SIDES[index]!];
    const [bx, by] = OUTWARD[SIDES[(index + 1) % 4]!];
    if (edge !== next) return;
    if (edge || layout.tileAt({ x: tx + ax + bx, y: ty + ay + by }) === 'void') into.stamp(post, { ...at, turn, side: out, out, tone });
  });
}

function layFence(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, at: StampPlace): void {
  const kinds = ARMS.map(([, dx, dy]) => layout.tileAt({ x: tx + dx, y: ty + dy }));
  const joins = kinds.map((kind) => kind === 'fence' || kind === 'door');
  if (joins.filter(Boolean).length === 1) {
    const across = (joins.indexOf(true) + 2) % 4;
    joins[across] = TILE_KINDS[kinds[across]!].structure === 'wall';
  }
  if (!joins.includes(true)) joins[0] = joins[2] = true;
  const straight = joins.filter(Boolean).length === 2 && joins[0] === joins[2];
  if (!straight || (joins[0] ? tx : ty) % POST_EVERY === 0) into.stamp(stampOf(PIECE.fencePost), at);
  for (const [turn] of ARMS) if (joins[turn]) into.stamp(stampOf(PIECE.fenceArm), { ...at, turn });
}

function layBlock(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, at: StampPlace): void {
  const open = SIDES.map((side) => layout.tileAt({ x: tx + OUTWARD[side][0], y: ty + OUTWARD[side][1] }) !== 'barrier');
  into.stamp(stampOf(PIECE.blockTop(open)), at);
  const [south, east, north, west] = open.map((edge) => (edge ? BLOCK_SHADE : 0.5)) as [number, number, number, number];
  into.block([at.x - west, at.y, at.z - north], [at.x + east, at.y + BLOCK_TALL - SHADE_INSET, at.z + south], open as unknown as OpenSides);
  open.forEach((edge, index) => {
    if (!edge) return;
    const [left, right] = [!open[(index + 3) % 4], !open[(index + 1) % 4]];
    const lamp = noise3(tx, ty, index, 157) < LAMPS;
    into.stamp(stampOf(PIECE.blockFace(left, right, lamp)), { ...at, turn: index as Turn });
  });
}

export function layEdge(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number): void {
  const kind = layout.tileAt({ x: tx, y: ty });
  if (!isEdge(kind)) return;
  const at: StampPlace = { x: tx, y: layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT, z: ty };
  if (layout.aloft) layBrink(into, layout, kind, tx, ty, at);
  else if (kind === 'fence') layFence(into, layout, tx, ty, at);
  else layBlock(into, layout, tx, ty, at);
}

export function layGate(into: BatchSheet, layout: OwnedLayout, door: Doorway, tx: number, ty: number): void {
  const at: StampPlace = { x: tx, y: layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT, z: ty };
  const turn: Turn = door.alongX ? 0 : 3;
  if (door.along === 0) into.stamp(stampOf(PIECE.gatePost), { ...at, turn, side: -GATE_AT });
  if (door.along === door.width - 1) into.stamp(stampOf(PIECE.gatePost), { ...at, turn, side: GATE_AT });
}
