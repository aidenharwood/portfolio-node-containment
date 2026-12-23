import { isBuildingWall, TILE_KINDS, type TilePoint, type TileRect } from '@containment/shared';
import type { Point } from '../../lowpoly/model.ts';
import { PIECE } from '../../lowpoly/wallSet.ts';
import type { BatchSheet, Sheeting, Turn } from './batchSheet.ts';
import { layWall, SHADE_INSET } from './buildingWalls.ts';
import { cityLook } from './cityGround.ts';
import { layDoorway } from './doorFrames.ts';
import { isEdge, layEdge, parapetStyleAt } from './edgePieces.ts';
import { layGlass } from './glassWalls.ts';
import { GROUND_LAYERS, groundKindAt, hardLook, NATURAL_SLOT, naturalColour, naturalOf } from './groundLooks.ts';
import type { Fitting, OwnedLayout } from './ownedLayout.ts';
import { layRoof } from './roofMesh.ts';
import { roofPlanOf } from './roofs.ts';
import { NO_SIDE } from './shadowBlocks.ts';
import { lookOf } from './objectMeshes.ts';
import { stampOf, stampOfModel, type Stamp } from './stamps.ts';
import { inkOn } from './surfaceSheet.ts';
import { OUTWARD, SIDES } from './wallFaces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

const SPAN_REACH = 6000;
const SLAB = 0.24;
const UP: Point = [0, 1, 0];
const DOWN: Point = [0, -1, 0];
const UNDERSIDE: Sheeting = { layer: -1, colour: inkOn(0x1c2230, -1) };
const ACROSS: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export interface ShellPlan {
  groupAt(storey: number, point: TilePoint): number | null;
  groupsIn(storey: number, region: TileRect): number[];
}

const PLANS = new WeakMap<OwnedLayout, ShellPlan>();

export const planeOf = (street: OwnedLayout, storey: number): OwnedLayout | undefined => (storey === 0 ? street : street.above?.[storey - 1]);

export function shellPlanOf(street: OwnedLayout): ShellPlan {
  const known = PLANS.get(street);
  if (known) return known;
  const { width } = street;
  const grounds = roofPlanOf(street);
  const spans = new Map<number, Map<number, number>>();
  const spanFrom = (storey: number, plane: OwnedLayout, start: TilePoint, found: Map<number, number>): void => {
    const members = new Set<number>([start.y * width + start.x]);
    const queue = [start];
    const beside = new Set<number>();
    let lowest = Infinity;
    for (let next = 0; next < queue.length && queue.length < SPAN_REACH; next++) {
      const { x, y } = queue[next]!;
      lowest = Math.min(lowest, y * width + x);
      for (const [dx, dy] of ACROSS) {
        const point = { x: x + dx, y: y + dy };
        if (plane.tileAt(point) === 'void') continue;
        const under = grounds.buildingAt(point);
        if (under) {
          beside.add(under.id);
          continue;
        }
        const at = point.y * width + point.x;
        if (members.has(at)) continue;
        members.add(at);
        queue.push(point);
      }
    }
    const group = beside.size === 1 ? [...beside][0]! : -1 - lowest;
    for (const at of members) found.set(at, group);
    spans.set(storey, found);
  };
  const groupAt = (storey: number, point: TilePoint): number | null => {
    const plane = planeOf(street, storey);
    if (!plane || plane.tileAt(point) === 'void') return null;
    const under = grounds.buildingAt(point);
    if (under || storey === 0) return under?.id ?? null;
    const found = spans.get(storey) ?? new Map<number, number>();
    const at = point.y * width + point.x;
    if (!found.has(at)) spanFrom(storey, plane, point, found);
    return found.get(at) ?? null;
  };
  const plan: ShellPlan = {
    groupAt,
    groupsIn: (storey, region) => {
      const groups = new Set<number>();
      for (let y = region.y; y < region.y + region.height; y++) {
        for (let x = region.x; x < region.x + region.width; x++) {
          const group = groupAt(storey, { x, y });
          if (group !== null) groups.add(group);
        }
      }
      return [...groups].sort((a, b) => a - b);
    },
  };
  PLANS.set(street, plan);
  return plan;
}

function sheetingAt(plane: OwnedLayout, x: number, y: number): Sheeting {
  const kind = groundKindAt(plane, x, y);
  const natural = naturalOf(kind);
  if (natural) {
    const layer = GROUND_LAYERS[NATURAL_SLOT[natural]];
    return { layer, colour: inkOn(naturalColour(natural, x, y, 0, 0), layer) };
  }
  const { layer, hex } = cityLook(plane, kind, x, y) ?? hardLook(kind, x, y);
  return { layer, colour: inkOn(hex, layer) };
}

const tilePolygon = (x: number, y: number, z: number): Point[] => [[x - 0.5, y, z + 0.5], [x + 0.5, y, z + 0.5], [x + 0.5, y, z - 0.5], [x - 0.5, y, z - 0.5]];

interface FittedPart {
  readonly stamp: Stamp;
  readonly at: Point;
}

const FITTED = new Map<string, readonly FittedPart[]>();

function fittedParts({ model, variant }: Fitting): readonly FittedPart[] {
  const key = `fitting ${model} ${variant}`;
  const known = FITTED.get(key);
  if (known) return known;
  const { base, parts } = lookOf(model, variant);
  const fitted: FittedPart[] = [{ stamp: stampOfModel(base), at: [0, 0, 0] }, ...parts.map((part) => ({ stamp: stampOfModel(part.model), at: part.at }))];
  FITTED.set(key, fitted);
  return fitted;
}

export function layShell(into: BatchSheet, street: OwnedLayout, storey: number, group: number, region: TileRect): void {
  const plane = planeOf(street, storey);
  const below = planeOf(street, storey - 1);
  if (!plane || !below) return;
  const over = planeOf(street, storey + 1);
  const plan = shellPlanOf(street);
  const grounds = roofPlanOf(street);
  const covered = (x: number, y: number): boolean => over !== undefined && over.tileAt({ x, y }) !== 'void';
  const held = (point: TilePoint): boolean => (storey === 1 ? grounds.buildingAt(point) !== null : below.tileAt(point) !== 'void');
  const mine = (point: TilePoint): boolean => plan.groupAt(storey, point) === group;
  for (let y = region.y; y < region.y + region.height; y++) {
    for (let x = region.x; x < region.x + region.width; x++) {
      const point = { x, y };
      const kind = plane.tileAt(point);
      if (kind === 'void' || !mine(point)) continue;
      const base = plane.heightAt(point) * STEP_HEIGHT;
      const standing = isBuildingWall(kind) || kind === 'door' || kind === 'glass';
      if (isBuildingWall(kind)) layWall(into, plane, x, y, { outsideOnly: true, topmost: !covered(x, y) });
      else if (kind === 'door') layDoorway(into, plane, x, y, { outsideOnly: true });
      else if (kind === 'glass') layGlass(into, plane, x, y, { outsideOnly: true });
      else if (isEdge(kind)) layEdge(into, plane, x, y);
      if (!standing && !plane.interiorAt?.(point) && (isEdge(kind) || TILE_KINDS[kind].walkable)) into.polygon(tilePolygon(x, base, y), UP, sheetingAt(plane, x, y));
      if (held(point)) continue;
      into.polygon(tilePolygon(x, base - SLAB, y), DOWN, UNDERSIDE);
      if (!standing) {
        into.block([x - 0.5, base - SLAB + SHADE_INSET, y - 0.5], [x + 0.5, base - SHADE_INSET, y + 0.5], NO_SIDE);
        continue;
      }
      const style = parapetStyleAt(plane, x, y);
      SIDES.forEach((side, turn) => {
        if (plane.tileAt({ x: x + OUTWARD[side][0], y: y + OUTWARD[side][1] }) === 'void') into.stamp(stampOf(PIECE.slabEdge(style)), { x, y: base, z: y, turn: turn as Turn, out: 0.5 });
      });
    }
  }
  for (const building of roofPlanOf(plane).buildingsIn(region)) {
    const { width } = plane;
    const first = building.id;
    if (mine({ x: first % width, y: Math.floor(first / width) })) layRoof(into, plane, building, { region, covered, sealed: true });
  }
  for (const fitting of plane.fittings ?? []) {
    const { tile, x, y, z, turn } = fitting;
    if (tile.x < region.x || tile.y < region.y || tile.x >= region.x + region.width || tile.y >= region.y + region.height || !mine(tile)) continue;
    for (const { stamp, at } of fittedParts(fitting)) into.stamp(stamp, { x, y: y + at[1], z, turn, side: at[0], out: at[2] });
  }
}
