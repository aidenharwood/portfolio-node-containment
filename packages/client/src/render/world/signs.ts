import type { BuildingSign, TilePoint, TileRect } from '@containment/shared';
import { SIGN_FACTS } from '../../lowpoly/signSet.ts';
import { seedAt } from '../../lowpoly/neonBeat.ts';
import { FACE_INSET, PIECE, WALL_TOP } from '../../lowpoly/wallSet.ts';
import type { BatchSheet, Turn } from './batchSheet.ts';
import { streetUnder, type OwnedLayout } from './ownedLayout.ts';
import { roofPlanOf, type RoofBuilding } from './roofs.ts';
import { stampOf, type StampPart } from './stamps.ts';
import { exposureAt, OUTWARD, SIDES, type Side } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

export interface HungSign {
  readonly sign: BuildingSign;
  readonly building: RoofBuilding;
  readonly turn: Turn;
  readonly door: TilePoint;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Front {
  readonly turn: Turn;
  readonly door: TilePoint;
  readonly width: number;
}

const FACE_OUT = 0.5 - FACE_INSET;

export function frontOf(layout: OwnedLayout, { walls }: RoofBuilding): Front | null {
  let best: Front | null = null;
  const isDoor = (x: number, y: number): boolean => layout.tileAt({ x, y }) === 'door';
  for (const { x, y, kind } of walls) {
    if (kind !== 'door') continue;
    SIDES.forEach((side, index) => {
      const [dx, dy] = OUTWARD[side];
      const [ax, ay] = [Math.abs(dy), Math.abs(dx)];
      if (isDoor(x - ax, y - ay) || exposureAt(layout, x + dx, y + dy) !== 'air') return;
      let width = 1;
      while (isDoor(x + ax * width, y + ay * width)) width++;
      const facesStreet = index === 0 && best?.turn !== 0;
      if (!best || facesStreet || (width > best.width && (index === 0 || best.turn !== 0))) best = { turn: index as Turn, door: { x, y }, width };
    });
  }
  return best;
}

export function signOf(street: OwnedLayout, building: RoofBuilding): HungSign | null {
  const { bounds } = building;
  const place = (street.places ?? []).find(({ sign, rect }) => sign && rect.x >= bounds.x && rect.y >= bounds.y && rect.x + rect.width <= bounds.x + bounds.width && rect.y + rect.height <= bounds.y + bounds.height);
  const front = place?.sign ? frontOf(street, building) : null;
  if (!place?.sign || !front) return null;
  const { turn, door } = front;
  const alongX = turn % 2 === 0;
  return {
    sign: place.sign,
    building,
    turn,
    door,
    x: alongX ? bounds.x + (bounds.width - 1) / 2 : door.x,
    y: street.heightAt(door) * STEP_HEIGHT,
    z: alongX ? door.y : bounds.y + (bounds.height - 1) / 2,
  };
}

const HUNG = new WeakMap<OwnedLayout, readonly HungSign[]>();

export function signsOver(street: OwnedLayout): readonly HungSign[] {
  const known = HUNG.get(street);
  if (known) return known;
  const hung = roofPlanOf(street).buildingsIn({ x: 0, y: 0, width: street.width, height: street.height }).flatMap((building) => signOf(street, building) ?? []);
  HUNG.set(street, hung);
  return hung;
}

export const signsIn = (street: OwnedLayout, { x, y, width, height }: TileRect, storey: number): readonly HungSign[] =>
  signsOver(street).filter(({ sign, door }) => door.x >= x && door.y >= y && door.x < x + width && door.y < y + height && SIGN_FACTS[sign].storeys.includes(storey));

const seedOf = ({ door }: HungSign): number => seedAt(door.x, door.y);

export function layHung(into: BatchSheet, hung: HungSign, storey: number): void {
  const { sign, turn, x, y, z } = hung;
  into.stamp(stampOf(PIECE.sign(sign, storey)), { x, y, z, turn, out: FACE_OUT, seed: seedOf(hung) });
}

const DEEPEST_FITTING = 0.6;
const FITTED = { low: 0.4, high: 2.7 } as const;
const CELLS = 4;

const COVERS = new Map<BuildingSign, ReadonlySet<string>>();

function coverOf(sign: BuildingSign): ReadonlySet<string> {
  const known = COVERS.get(sign);
  if (known) return known;
  const covered = new Set<string>();
  const cover = ({ positions, index }: StampPart): void => {
    for (let first = 0; first < index.length; first += 3) {
      const corners = [0, 1, 2].map((corner) => index[first + corner]! * 3);
      const span = (axis: number): readonly [number, number] => {
        const along = corners.map((at) => positions[at + axis]!);
        return [Math.min(...along), Math.max(...along)];
      };
      if (span(2)[0] > DEEPEST_FITTING) continue;
      const [[left, right], [low, high]] = [span(0), span(1)];
      for (let storey = Math.floor(low / WALL_TOP); storey <= Math.floor(high / WALL_TOP); storey++) {
        if (high < storey * WALL_TOP + FITTED.low || low > storey * WALL_TOP + FITTED.high) continue;
        for (let cell = Math.floor(left * CELLS); cell <= Math.floor(right * CELLS); cell++) covered.add(`${storey}:${cell}`);
      }
    }
  };
  for (const storey of SIGN_FACTS[sign].storeys) for (const part of Object.values(stampOf(PIECE.sign(sign, storey)))) if (part) cover(part as StampPart);
  COVERS.set(sign, covered);
  return covered;
}

const AWAY: readonly (readonly [number, number])[] = [[1, 0], [0, -1], [-1, 0], [0, 1]];

export function behindSign(layout: OwnedLayout, tx: number, ty: number, side: Side): boolean {
  const street = streetUnder(layout);
  const building = roofPlanOf(street).buildingAt({ x: tx, y: ty });
  const hung = building && signsOver(street).find((each) => each.building === building);
  if (!hung || SIDES[hung.turn] !== side) return false;
  if ((hung.turn % 2 === 0 ? ty : tx) !== (hung.turn % 2 === 0 ? hung.z : hung.x)) return false;
  const [ax, az] = AWAY[hung.turn]!;
  const along = (tx - hung.x) * ax + (ty - hung.z) * az;
  const covered = coverOf(hung.sign);
  for (let cell = Math.floor((along - 0.45) * CELLS); cell <= Math.floor((along + 0.45) * CELLS); cell++) if (covered.has(`${layout.storey ?? 0}:${cell}`)) return true;
  return false;
}

type Standing = readonly [left: number, right: number, back: number, front: number];

const CLEARANCE = 1;
const STANDINGS = new Map<string, Standing | null>();

function standingOf(sign: BuildingSign, eaves: number): Standing | null {
  const key = `${sign} ${eaves}`;
  const known = STANDINGS.get(key);
  if (known !== undefined) return known;
  const bounds = [Infinity, -Infinity, Infinity, -Infinity] as [number, number, number, number];
  for (const storey of SIGN_FACTS[sign].storeys) {
    for (const part of Object.values(stampOf(PIECE.sign(sign, storey))) as (StampPart | null)[]) {
      for (let at = 0; at < (part?.positions.length ?? 0); at += 3) {
        const [x, y, z] = [part!.positions[at]!, part!.positions[at + 1]!, part!.positions[at + 2]!];
        if (y < eaves || z > 0) continue;
        bounds[0] = Math.min(bounds[0], x);
        bounds[1] = Math.max(bounds[1], x);
        bounds[2] = Math.min(bounds[2], z);
        bounds[3] = Math.max(bounds[3], z);
      }
    }
  }
  const standing = bounds[0] < bounds[1] ? bounds : null;
  STANDINGS.set(key, standing);
  return standing;
}

export function underSign(layout: OwnedLayout, eaves: number, tx: number, ty: number): boolean {
  const street = streetUnder(layout);
  const building = roofPlanOf(street).buildingAt({ x: tx, y: ty });
  const hung = building && signsOver(street).find((each) => each.building === building);
  const standing = hung && standingOf(hung.sign, eaves - hung.y);
  if (!standing) return false;
  const [ax, az] = AWAY[hung.turn]!;
  const [ox, oz] = OUTWARD[SIDES[hung.turn]!];
  const [along, out] = [(tx - hung.x) * ax + (ty - hung.z) * az, (tx - hung.x) * ox + (ty - hung.z) * oz];
  return along > standing[0] - CLEARANCE && along < standing[1] + CLEARANCE && out > standing[2] - CLEARANCE && out < standing[3] + CLEARANCE;
}

export interface HungLamp {
  readonly position: TilePoint;
  readonly height: number;
  readonly colour: number;
  readonly reach: number;
  readonly strength: number;
  readonly neon: number;
}

export function lampsOf(hung: HungSign): readonly HungLamp[] {
  const { sign, turn, x, y, z } = hung;
  return SIGN_FACTS[sign].lamps.map((lamp) => {
    const [ax, az] = AWAY[turn]!;
    const [ox, oz] = OUTWARD[SIDES[turn]!];
    const out = lamp.out + FACE_OUT;
    return { position: { x: Math.round(x + ax * lamp.x + ox * out), y: Math.round(z + az * lamp.x + oz * out) }, height: y + lamp.y, colour: lamp.colour, reach: lamp.reach, strength: lamp.strength, neon: lamp.beat + seedOf(hung) };
  });
}
