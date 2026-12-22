import type { TileKindId, TileRect } from '@containment/shared';
import { BufferAttribute, BufferGeometry, Color, type Group } from 'three';
import { BLOCK_TALL } from '../../lowpoly/walls/edges.ts';
import { createVoxelObject } from '../voxel/voxelMaterials.ts';
import { groundTint } from './groundLooks.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { blockAt, type Block } from './roofs.ts';
import { FACADE_ROWS, wallFacade, type FacadeVoxel } from './standInFacade.ts';
import { OUTWARD, type Side } from './wallFaces.ts';
import { ROOF_HUES, ROOF_TRAY, WALL_FACE, WALL_PALETTE } from './wallPalette.ts';
import { FLOOR_LAYERS, STEP_VOXELS, TILE_RESOLUTION, ZONE_VOXEL_SIZE } from './worldScale.ts';

interface Tint {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
  readonly rise: number;
}

const R = TILE_RESOLUTION;
const SIDE_SHADE = 0.62;
const FACE_LIFT = 0.004;
const TINTS = new Map<TileKindId, Tint>();
const NO_TINT: Tint = { red: 0, green: 0, blue: 0, rise: FLOOR_LAYERS };
const FACE_SIDES: readonly Side[] = ['north', 'south', 'west', 'east'];
const scratch = new Color();

const tintOf = (hex: number, rise = 0): Tint => {
  scratch.setHex(hex);
  return { red: scratch.r, green: scratch.g, blue: scratch.b, rise };
};

const layerOf = (height: number): number => Math.round(height * R) + FLOOR_LAYERS;

const STANDING: Partial<Record<TileKindId, Tint>> = {
  void: NO_TINT,
  wall: tintOf(ROOF_TRAY, FLOOR_LAYERS + FACADE_ROWS),
  brick: tintOf(ROOF_TRAY, FLOOR_LAYERS + FACADE_ROWS),
  blockwork: tintOf(ROOF_TRAY, FLOOR_LAYERS + FACADE_ROWS),
  cladding: tintOf(ROOF_TRAY, FLOOR_LAYERS + FACADE_ROWS),
  glass: tintOf(WALL_FACE.glass, FLOOR_LAYERS + FACADE_ROWS),
  barrier: tintOf(0x5a6068, layerOf(BLOCK_TALL)),
};

export function tileTint(kind: TileKindId): Tint {
  const known = STANDING[kind] ?? TINTS.get(kind);
  if (known) return known;
  const tint = tintOf(groundTint(kind === 'fence' ? 'gravel' : kind), FLOOR_LAYERS);
  TINTS.set(kind, tint);
  return tint;
}

type Corner = readonly [number, number, number];

class QuadSink {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];

  quad(corners: readonly Corner[], normal: Corner, red: number, green: number, blue: number): void {
    const start = this.positions.length / 3;
    for (const corner of corners) {
      this.positions.push(...corner);
      this.normals.push(...normal);
      this.colors.push(red, green, blue);
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  geometry(): BufferGeometry | null {
    if (this.indices.length === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3));
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

interface FaceRun {
  readonly from: number;
  readonly to: number;
  readonly voxel: FacadeVoxel;
}

const sameRuns = (a: readonly FaceRun[], b: readonly FaceRun[]): boolean => a.length === b.length && a.every((run, at) => run.from === b[at]?.from && run.to === b[at]?.to && run.voxel === b[at]?.voxel);

function rowRuns(along: number, voxelAt: (along: number) => FacadeVoxel | null): FaceRun[] {
  const runs: FaceRun[] = [];
  let open: { from: number; voxel: FacadeVoxel } | null = null;
  for (let step = 0; step <= R; step++) {
    const voxel = step < R ? voxelAt(along + step) : null;
    if (open && voxel !== open.voxel) {
      runs.push({ from: along + open.from, to: along + step, voxel: open.voxel });
      open = null;
    }
    if (voxel && !open) open = { from: step, voxel };
  }
  return runs;
}

function faceQuad(sink: QuadSink, side: Side, tx: number, ty: number, from: number, to: number, low: number, high: number, color: number): void {
  const [ox, oz] = OUTWARD[side];
  const across = side === 'north' || side === 'south';
  const plane = across ? ty + oz * (0.5 + FACE_LIFT) : tx + ox * (0.5 + FACE_LIFT);
  const near = from / R - 0.5;
  const far = to / R - 0.5;
  const bottom = (low - FLOOR_LAYERS) * ZONE_VOXEL_SIZE;
  const top = (high - FLOOR_LAYERS) * ZONE_VOXEL_SIZE;
  const point = (along: number, y: number): Corner => (across ? [along, y, plane] : [plane, y, along]);
  const [first, second] = side === 'north' || side === 'east' ? [near, far] : [far, near];
  scratch.setHex(color);
  sink.quad([point(first, bottom), point(first, top), point(second, top), point(second, bottom)], [ox, 0, oz], scratch.r, scratch.g, scratch.b);
}

function paintFace(sinks: FacadeSinks, side: Side, tx: number, ty: number, low: number, high: number, voxelAt: (along: number, vy: number) => FacadeVoxel | null): void {
  const along = (side === 'north' || side === 'south' ? tx : ty) * R;
  let pending: { readonly from: number; readonly runs: FaceRun[] } | null = null;
  const flush = (to: number): void => {
    if (!pending) return;
    for (const run of pending.runs) faceQuad(run.voxel.emissive ? sinks.glow : sinks.solid, side, tx, ty, run.from, run.to, pending.from, to, run.voxel.color);
    pending = null;
  };
  for (let vy = low; vy < high; vy++) {
    const runs = rowRuns(along, (at) => voxelAt(at, vy));
    if (pending && sameRuns(pending.runs, runs)) continue;
    flush(vy);
    pending = { from: vy, runs };
  }
  flush(high);
}

interface FacadeSinks {
  readonly solid: QuadSink;
  readonly glow: QuadSink;
}

function paintWalls(sinks: FacadeSinks, tx: number, ty: number, { material, eaves, storeys }: Block, floorOf: (tx: number, ty: number) => number): Set<Side> {
  const painted = new Set<Side>();
  const ground = layerOf(eaves) - FACADE_ROWS;
  for (const side of FACE_SIDES) {
    const [dx, dy] = OUTWARD[side];
    const start = (side === 'north' || side === 'south' ? tx : ty) * R;
    const mirrored = side === 'north' || side === 'east';
    const low = floorOf(tx + dx, ty + dy);
    for (let storey = Math.max(0, Math.floor((low - ground) / FACADE_ROWS)); storey <= storeys; storey++) {
      const floor = ground + storey * FACADE_ROWS;
      const spot = { material, tx, ty, side, storey, topmost: storey === storeys };
      painted.add(side);
      paintFace(sinks, side, tx, ty, Math.max(low, floor), floor + FACADE_ROWS, (along, vy) => wallFacade(spot, vy - floor, mirrored ? R - 1 - (along - start) : along - start));
    }
  }
  return painted;
}

export function buildChunkPlaceholder(layout: OwnedLayout, region: TileRect): Group | null {
  const solid = new QuadSink();
  const sinks: FacadeSinks = { solid, glow: new QuadSink() };
  const blocks = new Map<number, Block | null>();
  const blockOn = (x: number, y: number): Block | null => {
    const key = y * layout.width + x;
    const known = blocks.get(key);
    if (known !== undefined) return known;
    const block = blockAt(layout, { x, y });
    blocks.set(key, block);
    return block;
  };
  const floorOf = (tx: number, ty: number): number => {
    const kind = layout.tileAt({ x: tx, y: ty });
    if (kind === 'void') return 0;
    const block = blockOn(tx, ty);
    return block ? layerOf(block.eaves) + block.storeys * FACADE_ROWS : layout.heightAt({ x: tx, y: ty }) * STEP_VOXELS + tileTint(kind).rise;
  };
  const topOf = (tx: number, ty: number): number | null => (layout.tileAt({ x: tx, y: ty }) === 'void' ? null : (floorOf(tx, ty) - FLOOR_LAYERS) * ZONE_VOXEL_SIZE);
  const quad = (corners: readonly Corner[], normal: Corner, tint: Tint, shade: number): void => solid.quad(corners, normal, tint.red * shade, tint.green * shade, tint.blue * shade);
  for (let ty = region.y; ty < region.y + region.height; ty++) {
    for (let tx = region.x; tx < region.x + region.width; tx++) {
      const top = topOf(tx, ty);
      if (top === null) continue;
      const kind = layout.tileAt({ x: tx, y: ty });
      const block = blockOn(tx, ty);
      const tint = block ? tintOf(ROOF_HUES[block.material]) : tileTint(kind);
      const facades = block && paintWalls(sinks, tx, ty, block, floorOf);
      const face = block && tintOf(WALL_PALETTE[block.material].body);
      const west = tx - 0.5;
      const east = tx + 0.5;
      const north = ty - 0.5;
      const south = ty + 0.5;
      quad([[west, top, north], [west, top, south], [east, top, south], [east, top, north]], [0, 1, 0], tint, 1);
      const sides: readonly [Side, number, number, readonly [readonly [number, number], readonly [number, number]], Corner][] = [
        ['east', tx + 1, ty, [[east, north], [east, south]], [1, 0, 0]],
        ['west', tx - 1, ty, [[west, south], [west, north]], [-1, 0, 0]],
        ['south', tx, ty + 1, [[east, south], [west, south]], [0, 0, 1]],
        ['north', tx, ty - 1, [[west, north], [east, north]], [0, 0, -1]],
      ];
      for (const [side, nx, ny, [[ax, az], [bx, bz]], normal] of sides) {
        const below = topOf(nx, ny) ?? 0;
        if (below >= top) continue;
        const lit = face && facades?.has(side);
        quad([[ax, below, az], [ax, top, az], [bx, top, bz], [bx, below, bz]], normal, face ?? tint, lit ? 1 : SIDE_SHADE);
      }
    }
  }
  const geometry = solid.geometry();
  if (!geometry) return null;
  const group = createVoxelObject({ solid: geometry, emissive: sinks.glow.geometry(), glass: null }, { castShadow: false });
  group.name = 'chunkPlaceholder';
  return group;
}
