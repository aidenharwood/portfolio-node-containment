import type { TileKindId } from '@containment/shared';
import { DOOR_LOOKS, header, jamb, leaf, soffit, threshold } from '../../lowpoly/walls/doorway.ts';
import type { BatchSheet, Turn } from './batchSheet.ts';
import { buildingSeedAt, FACE_OUT, styleOf, toneOf, wallTray, type WallOptions } from './buildingWalls.ts';
import { doorwayAt, type Doorway, type DoorwayStyle } from './doorways.ts';
import { layGate } from './edgePieces.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import { stampOf } from './stamps.ts';
import { exposureAt, OUTWARD, SIDES } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

const MATERIAL_OF = { bulkhead: 'wall', cladding: 'cladding', blockwork: 'blockwork', brick: 'brick' } as const satisfies Partial<Record<DoorwayStyle, TileKindId>>;

type BuiltStyle = keyof typeof MATERIAL_OF;

export const isBuiltDoorway = (door: Doorway): door is Doorway & { readonly style: BuiltStyle } => door.style in MATERIAL_OF;

export const doorwayIn = (layout: OwnedLayout, tx: number, ty: number): Doorway => doorwayAt((x, y) => besideKind(layout, tx, ty, x, y), tx, ty);

const START: Readonly<Record<Turn, 1 | -1>> = { 0: -1, 1: 1, 2: 1, 3: -1 };

const soffitStamp = stampOf('door soffit', soffit);
const thresholdStamp = stampOf('door threshold', threshold);
const leafStamp = stampOf('door leaf', leaf);

export function layDoorway(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number, { outsideOnly = false }: WallOptions = {}): void {
  const door = doorwayIn(layout, tx, ty);
  if (!isBuiltDoorway(door)) {
    layGate(into, layout, door, tx, ty);
    return;
  }
  const material = MATERIAL_OF[door.style];
  const at = { x: tx, y: layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT, z: ty };
  const seed = buildingSeedAt(layout, tx, ty);
  const turns: readonly Turn[] = door.alongX ? [0, 2] : [1, 3];
  into.stamp(wallTray, at);
  into.stamp(soffitStamp, { ...at, turn: turns[0]! });
  into.stamp(thresholdStamp, { ...at, turn: turns[0]! });
  if (outsideOnly) into.stamp(leafStamp, { ...at, turn: turns[0]! });
  for (const turn of turns) {
    const [dx, dy] = OUTWARD[SIDES[turn]!];
    const exposure = exposureAt(layout, tx, ty, tx + dx, ty + dy);
    if (exposure !== 'air' && (exposure !== 'room' || outsideOnly)) continue;
    const style = styleOf(layout, material, exposure, layout.tileAt({ x: tx + dx, y: ty + dy }));
    const look = DOOR_LOOKS[style];
    const place = { ...at, turn, out: FACE_OUT, tone: toneOf(style, seed) };
    into.stamp(stampOf(`door header ${style}`, header(look)), place);
    if (door.along === 0) into.stamp(stampOf(`door jamb ${style}`, jamb(look)), { ...place, side: START[turn] * 0.5 });
    if (door.along === door.width - 1) into.stamp(stampOf(`door jamb ${style}`, jamb(look)), { ...place, side: START[turn] * -0.5 });
  }
}
