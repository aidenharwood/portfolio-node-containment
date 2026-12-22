import { MAX_TERRAIN_HEIGHT, STOREY_STEPS, TILE_KINDS, type TileKindId, type TileLayout } from '@containment/shared';
import type { Vector3 } from 'three';
import { noise3 } from '../voxel/palette.ts';
import { trackPieceAt, trackRise } from './trackPieces.ts';
import { STEP_HEIGHT } from './worldScale.ts';

export const SLOPED: ReadonlySet<TileKindId> = new Set<TileKindId>(['grass', 'dirt', 'gravel', 'soil']);
export const BED_DEPTH = 0.3;
const SMOOTH_REACH = 2;
const SHORE_DIP = 0.14;
const SHORE_WANDER = 0.16;
const SHORE_SALT = 263;

export type TileSurface = readonly [number, number, number, number, number, number, number, number, number];

export const CENTRE = 4;
export const pointOf = (dx: number, dy: number): number => (dy + 1) * 3 + dx + 1;

export const isLiquid = (kind: TileKindId): boolean => TILE_KINDS[kind].structure === 'liquid';

const levels = (kind: TileKindId): boolean => SLOPED.has(kind) || (kind !== 'door' && TILE_KINDS[kind].walkable);
const leansOn = (kind: TileKindId): boolean => kind !== 'door' && kind !== 'track' && TILE_KINDS[kind].walkable;

const CENTRES = new WeakMap<TileLayout, Float32Array>();

function centreOf(layout: TileLayout, tx: number, ty: number): number {
  const kept = tx >= 0 && ty >= 0 && tx < layout.width && ty < layout.height;
  let centres: Float32Array | undefined;
  if (kept) {
    centres = CENTRES.get(layout);
    if (!centres) {
      centres = new Float32Array(layout.width * layout.height).fill(Number.NaN);
      CENTRES.set(layout, centres);
    }
    const known = centres[ty * layout.width + tx] as number;
    if (!Number.isNaN(known)) return known;
  }
  const base = layout.heightAt({ x: tx, y: ty });
  let total = 0;
  let weight = 0;
  for (let dy = -SMOOTH_REACH; dy <= SMOOTH_REACH; dy++) {
    for (let dx = -SMOOTH_REACH; dx <= SMOOTH_REACH; dx++) {
      const height = layout.heightAt({ x: tx + dx, y: ty + dy });
      if (Math.abs(height - base) > 1 || !levels(layout.tileAt({ x: tx + dx, y: ty + dy }))) continue;
      const share = (SMOOTH_REACH + 1 - Math.abs(dx)) * (SMOOTH_REACH + 1 - Math.abs(dy));
      total += share * height;
      weight += share;
    }
  }
  const centre = weight > 0 ? total / weight : base;
  if (centres) centres[ty * layout.width + tx] = centre;
  return centre;
}

const shoreDip = (tx: number, ty: number, dx: number, dy: number): number => SHORE_DIP + SHORE_WANDER * noise3(tx * 2 + dx, 0, ty * 2 + dy, SHORE_SALT);

function jointOf(layout: TileLayout, tx: number, ty: number, dx: number, dy: number): number {
  const own = layout.heightAt({ x: tx, y: ty });
  let slopes = 0;
  let centres = 0;
  let bases = 0;
  let flats = 0;
  let flat = 0;
  let waterline = Infinity;
  for (let ny = Math.min(0, dy); ny <= Math.max(0, dy); ny++) {
    for (let nx = Math.min(0, dx); nx <= Math.max(0, dx); nx++) {
      const kind = layout.tileAt({ x: tx + nx, y: ty + ny });
      const height = layout.heightAt({ x: tx + nx, y: ty + ny });
      if (kind === 'void' || Math.abs(height - own) > 1) continue;
      if (SLOPED.has(kind)) {
        slopes++;
        centres += centreOf(layout, tx + nx, ty + ny);
        bases += height;
      } else if (isLiquid(kind)) {
        if (height <= own) waterline = Math.min(waterline, height);
      } else if (height === own || leansOn(kind)) {
        flats++;
        flat += height;
      }
    }
  }
  const base = bases / slopes;
  if (flats > 0) return flat / flats === base ? base * STEP_HEIGHT : ((flat / flats + base) / 2) * STEP_HEIGHT;
  if (waterline === base) return base * STEP_HEIGHT - shoreDip(tx, ty, dx, dy);
  return (waterline === Infinity ? centres / slopes : (centres / slopes + waterline) / 2) * STEP_HEIGHT;
}

function slopeOf(layout: TileLayout, tx: number, ty: number): TileSurface {
  const at = (dx: number, dy: number): number => jointOf(layout, tx, ty, dx, dy);
  return [at(-1, -1), at(0, -1), at(1, -1), at(-1, 0), centreOf(layout, tx, ty) * STEP_HEIGHT, at(1, 0), at(-1, 1), at(0, 1), at(1, 1)];
}

function rampOf(layout: TileLayout, tx: number, ty: number): TileSurface | null {
  const piece = trackPieceAt(layout, tx, ty);
  if (piece.kind !== 'straight') return null;
  const rise = trackRise(layout, tx, ty, piece.axis);
  const [from, middle, to] = [rise(-0.5), rise(0), rise(0.5)];
  if (from === 0 && middle === 0 && to === 0) return null;
  const base = layout.heightAt({ x: tx, y: ty });
  const at = (along: number): number => (base + (along < 0 ? from : along > 0 ? to : middle)) * STEP_HEIGHT;
  return piece.axis === 'x' ? [at(-1), at(0), at(1), at(-1), at(0), at(1), at(-1), at(0), at(1)] : [at(-1), at(-1), at(-1), at(0), at(0), at(0), at(1), at(1), at(1)];
}

export function surfaceOf(layout: TileLayout, tx: number, ty: number): TileSurface | null {
  const kind = layout.tileAt({ x: tx, y: ty });
  if (SLOPED.has(kind)) return slopeOf(layout, tx, ty);
  return kind === 'track' ? rampOf(layout, tx, ty) : null;
}

export function bedOf(layout: TileLayout, tx: number, ty: number): TileSurface | null {
  const step = layout.heightAt({ x: tx, y: ty });
  const deep = step * STEP_HEIGHT - BED_DEPTH;
  let shelving = false;
  const at = (dx: number, dy: number): number => {
    let shore = false;
    for (let ny = Math.min(0, dy); ny <= Math.max(0, dy); ny++) {
      for (let nx = Math.min(0, dx); nx <= Math.max(0, dx); nx++) {
        const kind = layout.tileAt({ x: tx + nx, y: ty + ny });
        if (kind === 'void' || isLiquid(kind)) continue;
        if (!SLOPED.has(kind) || layout.heightAt({ x: tx + nx, y: ty + ny }) !== step) return deep;
        shore = true;
      }
    }
    if (!shore) return deep;
    shelving = true;
    return step * STEP_HEIGHT - shoreDip(tx, ty, dx, dy);
  };
  const surface: TileSurface = [at(-1, -1), at(0, -1), at(1, -1), at(-1, 0), deep, at(1, 0), at(-1, 1), at(0, 1), at(1, 1)];
  return shelving ? surface : null;
}

export function heightIn(surface: TileSurface, u: number, v: number): number {
  const sx = u < 0 ? -1 : 1;
  const sy = v < 0 ? -1 : 1;
  const across = Math.min(1, Math.abs(u) * 2);
  const along = Math.min(1, Math.abs(v) * 2);
  const centre = surface[CENTRE];
  const corner = surface[pointOf(sx, sy)] as number;
  const side = surface[across >= along ? pointOf(sx, 0) : pointOf(0, sy)] as number;
  const [major, minor] = across >= along ? [across, along] : [along, across];
  return centre + major * (side - centre) + minor * (corner - side);
}

export function groundAt(layout: TileLayout, x: number, y: number): number {
  const tx = Math.round(x);
  const ty = Math.round(y);
  const surface = surfaceOf(layout, tx, ty);
  return surface ? heightIn(surface, x - tx, y - ty) : layout.heightAt({ x: tx, y: ty }) * STEP_HEIGHT;
}

const RAY_STEP = 0.1;
const REFINE_STEPS = 8;
const TALLEST_STACK = 12;
const HIGHEST_GROUND = (MAX_TERRAIN_HEIGHT + TALLEST_STACK * STOREY_STEPS + 0.5) * STEP_HEIGHT;

export function rayGround(layout: TileLayout, origin: Vector3, direction: Vector3, out: Vector3): Vector3 | null {
  if (direction.y > -1e-6) return null;
  const pointAt = (t: number): Vector3 => out.copy(direction).multiplyScalar(t).add(origin);
  const below = (t: number): boolean => {
    const point = pointAt(t);
    return point.y <= groundAt(layout, point.x, point.z);
  };
  const start = Math.max(0, (origin.y - HIGHEST_GROUND) / -direction.y);
  const end = origin.y / -direction.y;
  let previous = start;
  for (let t = start; t < end; t += RAY_STEP) {
    if (below(t)) {
      let low = previous;
      let high = t;
      for (let step = 0; step < REFINE_STEPS; step++) {
        const middle = (low + high) / 2;
        if (below(middle)) high = middle;
        else low = middle;
      }
      return pointAt(high);
    }
    previous = t;
  }
  return pointAt(end);
}
