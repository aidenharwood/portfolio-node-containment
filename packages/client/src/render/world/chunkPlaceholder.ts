import { TILE_KINDS, isBuildingWall, type RegionId, type TileKindId, type TileRect, type WallMaterialId } from '@containment/shared';
import { BufferAttribute, BufferGeometry, Color, type Group } from 'three';
import { FACADE_GROUND_FLOOR, FACADE_PANE, FACADE_ROWS, FACADE_STOREY, TOWER_FACE, TOWER_SIGNS, towerBlock, towerFacade, towerPaneGlow, towerSpotAt, wallFacade, type FacadeVoxel, type TowerSpot } from '../far/facadePattern.ts';
import { createVoxelObject } from '../voxel/voxelMaterials.ts';
import { VOXEL_EMPTY } from '../voxel/voxelKinds.ts';
import { groundTint } from './groundLooks.ts';
import { landPaletteOf } from './landPalette.ts';
import { buildTileVolume, massingAt, tileBase, TOWER } from './levelVoxels.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { blockAt, type Block } from './roofs.ts';
import { OUTWARD, type Side } from './wallFaces.ts';
import { ROOF_HUES, ROOF_TRAY, WALL_PALETTE } from './wallPalette.ts';
import { FLOOR_LAYERS, TILE_RESOLUTION, WALL_LAYERS, ZONE_VOLUME_HEIGHT, ZONE_VOXEL_SIZE } from './worldScale.ts';

interface Tint {
  readonly red: number;
  readonly green: number;
  readonly blue: number;
  readonly rise: number;
}

const R = TILE_RESOLUTION;
const SIDE_SHADE = 0.62;
const FACE_LIFT = 0.004;
const TINTS = new Map<string, Tint>();
const NO_TINT: Tint = { red: 0, green: 0, blue: 0, rise: FLOOR_LAYERS };
const FACE_SIDES: readonly Side[] = ['north', 'south', 'west', 'east'];
const scratch = new Color();

const tintOf = (hex: number, rise = 0): Tint => {
  scratch.setHex(hex);
  return { red: scratch.r, green: scratch.g, blue: scratch.b, rise };
};

const layerOf = (height: number): number => Math.round(height * R) + FLOOR_LAYERS;

export function tileTint(kind: TileKindId, region?: RegionId): Tint {
  const key = `${region ?? ''}:${kind}`;
  const cached = TINTS.get(key);
  if (cached) return cached;
  if (kind === 'void') return NO_TINT;
  if (isBuildingWall(kind)) return tintOf(ROOF_TRAY, FLOOR_LAYERS + FACADE_ROWS);
  if (TILE_KINDS[kind].structure !== 'wall') {
    const ground = new Color(groundTint(kind, landPaletteOf(region)));
    const flat: Tint = { red: ground.r, green: ground.g, blue: ground.b, rise: FLOOR_LAYERS };
    TINTS.set(key, flat);
    return flat;
  }
  const sample: OwnedLayout = { width: 3, height: 3, tileAt: ({ x, y }) => (x >= 0 && y >= 0 && x < 3 && y < 3 ? kind : 'void'), heightAt: () => 0, regionAt: () => region };
  const volume = buildTileVolume(sample, { x: 1, y: 1, width: 1, height: 1 });
  const color = new Color();
  let red = 0;
  let green = 0;
  let blue = 0;
  let rise = 0;
  let count = 0;
  for (let vz = R; vz < 2 * R; vz++) {
    for (let vx = R; vx < 2 * R; vx++) {
      for (let vy = ZONE_VOLUME_HEIGHT - 1; vy >= 0; vy--) {
        if (volume.kindAt(vx, vy, vz) === VOXEL_EMPTY) continue;
        color.setHex(volume.colorAt(vx, vy, vz));
        red += color.r;
        green += color.g;
        blue += color.b;
        rise += vy + 1;
        count++;
        break;
      }
    }
  }
  const tint = count === 0 ? NO_TINT : { red: red / count, green: green / count, blue: blue / count, rise: Math.round(rise / count) };
  TINTS.set(key, tint);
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

const isFeature = (material: WallMaterialId, voxel: FacadeVoxel): boolean => {
  const palette = WALL_PALETTE[material];
  return voxel.emissive || (voxel.color !== palette.body && voxel.color !== palette.joint && voxel.color !== palette.cap);
};

const isShellFeature = (voxel: FacadeVoxel): boolean => voxel.emissive || (voxel.color !== TOWER_FACE.glass && voxel.color !== TOWER_FACE.mullion && voxel.color !== TOWER_FACE.shop);

function paintShell(sinks: FacadeSinks, side: Side, tx: number, ty: number, material: WallMaterialId, spot: TowerSpot, low: number): void {
  const { top, street, roof } = spot;
  const block = towerBlock(tx, ty);
  const first = (side === 'north' || side === 'south' ? tx : ty) * R;
  const storeys = street + FLOOR_LAYERS + FACADE_GROUND_FLOOR;
  const from = Math.max(low, street + FLOOR_LAYERS);
  if (from < storeys) {
    paintFace(sinks, side, tx, ty, from, Math.min(storeys, roof), (along, vy) => {
      const voxel = towerFacade(material, side, along, vy, street, top, block);
      return isShellFeature(voxel) ? voxel : null;
    });
  }
  const start = Math.max(from, storeys);
  const band = (sink: QuadSink, lowRow: number, highRow: number, color: number, near = first, far = first + R): void => {
    const bottom = Math.max(lowRow, start);
    const ceiling = Math.min(highRow, roof);
    if (bottom < ceiling) faceQuad(sink, side, tx, ty, near, far, bottom, ceiling, color);
  };
  const highest = Math.floor((top - roof) / FACADE_STOREY);
  const lowest = Math.floor((top - 1 - start) / FACADE_STOREY);
  for (let storey = highest; storey <= lowest + 1; storey++) {
    const head = top - 1 - storey * FACADE_STOREY;
    band(sinks.solid, head, head + 3, WALL_PALETTE[material].body);
    if (storey > lowest) continue;
    for (let pane = first / FACADE_PANE; pane < (first + R) / FACADE_PANE; pane++) {
      const glow = towerPaneGlow(pane, storey, block, side);
      if (glow !== null) band(sinks.glow, head - 4, head, glow, pane * FACADE_PANE + 1, (pane + 1) * FACADE_PANE);
    }
  }
  if (spot.crown > 0) band(sinks.glow, roof - 1, roof, TOWER_SIGNS[spot.crown - 1] ?? TOWER_SIGNS[0]);
  if (roof >= low) faceQuad(sinks.solid, side, tx, ty, first, first + R, roof, roof + 1, WALL_PALETTE[material].cap);
}

function paintFacades(sinks: FacadeSinks, layout: OwnedLayout, tx: number, ty: number, material: WallMaterialId, spot: TowerSpot | null, floorOf: (tx: number, ty: number) => number): Set<Side> {
  const painted = new Set<Side>();
  if (spot) {
    const roofFloor = spot.roof + 1;
    for (const side of FACE_SIDES) {
      const [dx, dy] = OUTWARD[side];
      const low = floorOf(tx + dx, ty + dy);
      if (low >= roofFloor) continue;
      painted.add(side);
      paintShell(sinks, side, tx, ty, material, spot, low);
    }
    return painted;
  }
  if (massingAt(layout, tx, ty) !== 'tower') return painted;
  const base = tileBase(layout, tx, ty);
  const top = base + FLOOR_LAYERS + WALL_LAYERS - 1;
  const block = towerBlock(tx, ty);
  for (const side of FACE_SIDES) {
    const [dx, dy] = OUTWARD[side];
    const beside = layout.tileAt({ x: tx + dx, y: ty + dy });
    const street = tileBase(layout, tx + dx, ty + dy);
    if (beside === 'void' || (isBuildingWall(beside) && street >= base)) continue;
    painted.add(side);
    paintFace(sinks, side, tx, ty, street + FLOOR_LAYERS, top, (along, vy) => {
      const voxel = towerFacade(material, side, along, vy, street, top, block);
      return isFeature(material, voxel) ? voxel : null;
    });
  }
  return painted;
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

interface Standing {
  readonly spot: TowerSpot | null;
  readonly block: Block | null;
}

const DECK = tintOf(TOWER.deck);
const GLASS = tintOf(TOWER_FACE.glass);

export function buildChunkPlaceholder(layout: OwnedLayout, region: TileRect): Group | null {
  const solid = new QuadSink();
  const sinks: FacadeSinks = { solid, glow: new QuadSink() };
  const seen = new Map<number, Standing>();
  const standingAt = (tx: number, ty: number): Standing => {
    const key = ty * layout.width + tx;
    const known = seen.get(key);
    if (known) return known;
    const kind = layout.tileAt({ x: tx, y: ty });
    const spot = isBuildingWall(kind) ? towerSpotAt(layout, tx, ty) : null;
    const block = spot ? null : blockAt(layout, { x: tx, y: ty });
    const standing = { spot, block };
    seen.set(key, standing);
    return standing;
  };
  const floorOf = (tx: number, ty: number): number => {
    const kind = layout.tileAt({ x: tx, y: ty });
    if (kind === 'void') return 0;
    const { spot, block } = standingAt(tx, ty);
    if (block) return layerOf(block.eaves) + block.storeys * FACADE_ROWS;
    return spot ? spot.roof + 1 : tileBase(layout, tx, ty) + tileTint(kind, layout.regionAt?.({ x: tx, y: ty })).rise;
  };
  const topOf = (tx: number, ty: number): number | null => (layout.tileAt({ x: tx, y: ty }) === 'void' ? null : (floorOf(tx, ty) - FLOOR_LAYERS) * ZONE_VOXEL_SIZE);
  const quad = (corners: readonly Corner[], normal: Corner, tint: Tint, shade: number): void => solid.quad(corners, normal, tint.red * shade, tint.green * shade, tint.blue * shade);
  for (let ty = region.y; ty < region.y + region.height; ty++) {
    for (let tx = region.x; tx < region.x + region.width; tx++) {
      const top = topOf(tx, ty);
      if (top === null) continue;
      const kind = layout.tileAt({ x: tx, y: ty });
      const { spot, block } = standingAt(tx, ty);
      const own = tileTint(kind, layout.regionAt?.({ x: tx, y: ty }));
      const tint = spot ? DECK : block ? tintOf(ROOF_HUES[block.material]) : own;
      const facades = block ? paintWalls(sinks, tx, ty, block, floorOf) : isBuildingWall(kind) ? paintFacades(sinks, layout, tx, ty, kind, spot, floorOf) : null;
      const face = spot ? GLASS : block ? tintOf(WALL_PALETTE[block.material].body) : isBuildingWall(kind) ? tintOf(WALL_PALETTE[kind].body) : null;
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
