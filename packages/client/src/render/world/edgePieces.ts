import { TILE_KINDS, type TileKindId } from '@containment/shared';
import { blockFace, blockTop, fenceArm, fencePost, gatePost, parapetPost, parapetWall, railing, railPost, slabEdge, type ParapetStyle } from '../../lowpoly/walls/edges.ts';
import { noise3 } from '../voxel/palette.ts';
import type { BatchSheet, StampPlace, Turn } from './batchSheet.ts';
import { buildingSeedAt, toneOf } from './buildingWalls.ts';
import type { Doorway } from './doorways.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf } from './roofs.ts';
import { stampOf } from './stamps.ts';
import { OUTWARD, SIDES } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

const RAIL_OUT = 0.44;
const PARAPET_AT = 0.39;
const POST_EVERY = 2;
const GATE_AT = 0.42;
const LAMPS = 0.3;
const RAIL_LIGHTS = ['cyan', 'pink', 'violet', 'cyan'] as const;
const ARMS: readonly (readonly [Turn, number, number])[] = [[0, 1, 0], [1, 0, -1], [2, -1, 0], [3, 0, 1]];

const railPostStamp = stampOf('rail post', railPost);
const fencePostStamp = stampOf('fence post', fencePost);
const fenceArmStamp = stampOf('fence arm', fenceArm);
const gatePostStamp = stampOf('gate post', gatePost);

export const isEdge = (kind: TileKindId): kind is 'fence' | 'barrier' => kind === 'fence' || kind === 'barrier';

export function parapetStyleAt(layout: OwnedLayout, tx: number, ty: number): ParapetStyle {
  for (let plane: OwnedLayout | undefined = layout, style: ParapetStyle | null = null; ; plane = plane.beneath) {
    const building = plane && roofPlanOf(plane).buildingAt({ x: tx, y: ty });
    if (building) style = building.material === 'wall' ? 'directorate' : building.material;
    if (!plane?.beneath) return style ?? 'cladding';
  }
}

function layBrink(into: BatchSheet, layout: OwnedLayout, kind: 'fence' | 'barrier', tx: number, ty: number, at: StampPlace): void {
  const seed = buildingSeedAt(layout, tx, ty);
  const style = parapetStyleAt(layout, tx, ty);
  const tone = toneOf(style, seed);
  const solid = kind === 'barrier';
  const out = solid ? PARAPET_AT : RAIL_OUT;
  const run = solid ? stampOf(`parapet wall ${style}`, parapetWall(style)) : (() => {
    const light = RAIL_LIGHTS[seed % RAIL_LIGHTS.length]!;
    return stampOf(`railing ${light}`, railing(light));
  })();
  const post = solid ? stampOf(`parapet post ${style}`, parapetPost(style)) : railPostStamp;
  const ledge = stampOf(`slab edge ${style}`, slabEdge(style));
  const open = SIDES.map((side) => layout.tileAt({ x: tx + OUTWARD[side][0], y: ty + OUTWARD[side][1] }) === 'void');
  open.forEach((edge, index) => {
    const turn = index as Turn;
    if (edge) {
      into.stamp(run, { ...at, turn, out, tone });
      into.stamp(ledge, { ...at, turn, out: 0.5, tone });
    }
    const next = open[(index + 1) % 4]!;
    const [ax, ay] = OUTWARD[SIDES[index]!];
    const [bx, by] = OUTWARD[SIDES[(index + 1) % 4]!];
    if (edge !== next) return;
    if (edge || layout.tileAt({ x: tx + ax + bx, y: ty + ay + by }) === 'void') into.stamp(post, { ...at, turn, side: out, out, tone });
  });
}

function layFence(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, at: StampPlace): void {
  const kinds = ARMS.map(([, dx, dy]) => besideKind(layout, tx, ty, tx + dx, ty + dy));
  const joins = kinds.map((kind) => kind === 'fence' || kind === 'door');
  if (joins.filter(Boolean).length === 1) {
    const across = (joins.indexOf(true) + 2) % 4;
    joins[across] = TILE_KINDS[kinds[across]!].structure === 'wall';
  }
  if (!joins.includes(true)) joins[0] = joins[2] = true;
  const straight = joins.filter(Boolean).length === 2 && joins[0] === joins[2];
  if (!straight || (joins[0] ? tx : ty) % POST_EVERY === 0) into.stamp(fencePostStamp, at);
  for (const [turn] of ARMS) if (joins[turn]) into.stamp(fenceArmStamp, { ...at, turn });
}

function layBlock(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, at: StampPlace): void {
  const open = SIDES.map((side) => besideKind(layout, tx, ty, tx + OUTWARD[side][0], ty + OUTWARD[side][1]) !== 'barrier') as [boolean, boolean, boolean, boolean];
  into.stamp(stampOf(`block top ${open.join()}`, blockTop(open)), at);
  open.forEach((edge, index) => {
    if (!edge) return;
    const [left, right] = [!open[(index + 3) % 4], !open[(index + 1) % 4]];
    const lamp = noise3(tx, ty, index, 157) < LAMPS;
    into.stamp(stampOf(`block face ${left} ${right} ${lamp}`, blockFace(left, right, lamp)), { ...at, turn: index as Turn });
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
  if (door.along === 0) into.stamp(gatePostStamp, { ...at, turn, side: -GATE_AT });
  if (door.along === door.width - 1) into.stamp(gatePostStamp, { ...at, turn, side: GATE_AT });
}
