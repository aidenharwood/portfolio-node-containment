import { isBuildingWall, type TileKindId, type WallMaterialId } from '@containment/shared';
import { DOOR_HEAD, PIECE, WALL_TOP } from '../../lowpoly/wallSet.ts';
import type { BatchSheet, Turn } from './batchSheet.ts';
import { buildingSeedAt, FACE_OUT, shadeWall, styleOf, toneOf, type WallOptions } from './buildingWalls.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import type { OpenSides } from './shadowBlocks.ts';
import { stampOf } from './stamps.ts';
import { exposureAt, OUTWARD, SIDES } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

const POST_EVERY = 2;
const FRAME_REACH = 12;
const BLIND_BEHIND = -0.3;
const ARMS: readonly (readonly [Turn, number, number])[] = [[0, 1, 0], [1, 0, -1], [2, -1, 0], [3, 0, 1]];

const holds = (kind: TileKindId): boolean => kind === 'glass' || kind === 'door' || isBuildingWall(kind);

function frameAt(layout: OwnedLayout, tx: number, ty: number): WallMaterialId {
  for (let reach = 1; reach <= FRAME_REACH; reach++) {
    for (const [, dx, dy] of ARMS) {
      const kind = layout.tileAt({ x: tx + dx * reach, y: ty + dy * reach });
      if (isBuildingWall(kind)) return kind;
    }
  }
  return 'wall';
}

export function layGlass(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, { outsideOnly = false }: WallOptions = {}): void {
  const at = { x: tx, y: layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT, z: ty };
  const joins = ARMS.map(([, dx, dy]) => holds(layout.tileAt({ x: tx + dx, y: ty + dy })));
  if (!joins.includes(true)) joins[0] = joins[2] = true;
  const straight = joins.filter(Boolean).length === 2 && joins[0] === joins[2];
  into.stamp(stampOf(PIECE.tray), at);
  into.stamp(stampOf(PIECE.soffit), { ...at, turn: joins[0] ? 0 : 1 });
  if (!straight || (joins[0] ? tx : ty) % POST_EVERY === 0) into.stamp(stampOf(PIECE.screenPost), { ...at, turn: joins[0] ? 0 : 1 });
  for (const [turn] of ARMS) if (joins[turn]) into.stamp(stampOf(PIECE.screenArm), { ...at, turn });
  shadeWall(into, at, SIDES.map((side) => !holds(layout.tileAt({ x: tx + OUTWARD[side][0], y: ty + OUTWARD[side][1] }))) as unknown as OpenSides, outsideOnly ? 0 : DOOR_HEAD, WALL_TOP);
  const material = frameAt(layout, tx, ty);
  const seed = buildingSeedAt(layout, tx, ty);
  SIDES.forEach((side, index) => {
    const turn = index as Turn;
    const [dx, dy] = OUTWARD[side];
    const beside = { x: tx + dx, y: ty + dy };
    const exposure = exposureAt(layout, beside.x, beside.y);
    if (exposure !== 'air' && (exposure !== 'room' || outsideOnly)) return;
    const style = styleOf(layout, material, exposure, layout.tileAt(beside));
    into.stamp(stampOf(PIECE.doorHeader(style)), { ...at, turn, out: FACE_OUT, tone: toneOf(style, seed) });
    if (outsideOnly) into.stamp(stampOf(PIECE.screenBlind), { ...at, turn, out: BLIND_BEHIND });
  });
}
