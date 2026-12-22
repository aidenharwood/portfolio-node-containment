import { tileKey, type DecalCell, type FloorDecalKind, type TileKindId, type TileLayout, type TilePoint, type TileRect } from '@containment/shared';
import { groundAt } from './ground.ts';
import { BufferAttribute, BufferGeometry } from 'three';
import { darken, jitter, lighten, mix, noise3 } from '../voxel/palette.ts';
import type { VoxelMeshes } from '../voxel/voxelMesher.ts';
import { decalBlocksScatter } from './floorDecals.ts';
import { landPaletteOf, type LandPalette } from './landPalette.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { rgbOf, scaled, type Rgb } from './surfaceSheet.ts';

const EDGE_MARGIN = 0.14;
const REED_SHARE = 0.4;
const GRID = 2048;

interface ScatterPalette {
  readonly density: number;
  readonly pebbles: readonly number[];
  readonly grit: readonly number[];
  readonly pieces: readonly ScatterPiece[];
  readonly tufts: readonly [number, number];
  readonly leaves: readonly [number, number];
}

type ScatterPiece = 'pebble' | 'stone' | 'grit' | 'flake' | 'bolt' | 'leaf' | 'tuft' | 'shard' | 'reed';

const RUST = [0x6a3f24, 0x7f4c2a, 0x52301c, 0x8a5a36];

function palettesOf(land: LandPalette): Partial<Record<TileKindId, ScatterPalette>> {
  const stone = [land.rock, land.rockLight, land.rockDark, lighten(land.rock, 0.08), land.gravel];
  const soil = [land.earth, land.dirt, land.earthDark, land.soil];
  const tufts: readonly [number, number] = [lighten(land.grass, 0.04), lighten(land.grass, 0.08)];
  const sprouts: readonly [number, number] = [lighten(land.soilRow, 0.06), lighten(land.soilRow, 0.12)];
  const { leaves } = land;
  return {
    concrete: { density: 0.14, pebbles: stone, grit: [darken(land.concrete, 0.2), darken(land.concrete, 0.1)], pieces: ['pebble', 'stone', 'shard'], tufts, leaves },
    rust: { density: 0.16, pebbles: RUST, grit: [0x3a2216, 0x5a3420], pieces: ['flake', 'bolt'], tufts, leaves },
    soil:
      land.soilStyle === 'basalt'
        ? { density: 0.16, pebbles: [land.glassSheen, mix(land.glassSheen, land.glass, 0.5), land.rockLight], grit: [land.glass, land.rockDark], pieces: ['shard', 'shard', 'stone'], tufts, leaves }
        : { density: 0.22, pebbles: soil, grit: [land.earthDark, land.earth], pieces: ['stone', 'leaf', 'tuft'], tufts: sprouts, leaves },
    grass: { density: 0.34, pebbles: [tufts[0], land.grass, darken(land.grass, 0.08), land.grassDry], grit: [darken(land.grass, 0.18), darken(land.grass, 0.1)], pieces: ['tuft', 'tuft', 'leaf', 'stone'], tufts, leaves },
    dirt: { density: 0.26, pebbles: [...soil, ...stone], grit: [land.earthDark, land.earth], pieces: ['pebble', 'stone', 'tuft'], tufts, leaves },
    gravel: { density: 0.18, pebbles: stone, grit: [darken(land.gravel, 0.15), lighten(land.gravel, 0.06)], pieces: ['pebble', 'grit', 'stone'], tufts, leaves },
    asphalt: { density: 0.06, pebbles: stone, grit: [darken(land.asphalt, 0.4), darken(land.asphalt, 0.2)], pieces: ['grit', 'shard'], tufts, leaves },
  };
}

const PALETTES = new Map<LandPalette, Partial<Record<TileKindId, ScatterPalette>>>();

function scatterOf(land: LandPalette, kind: TileKindId): ScatterPalette | undefined {
  let palettes = PALETTES.get(land);
  if (!palettes) {
    palettes = palettesOf(land);
    PALETTES.set(land, palettes);
  }
  return palettes[kind];
}

const DECAL_PIECES: Partial<Record<FloorDecalKind, readonly ScatterPiece[]>> = {
  moss: ['leaf', 'tuft'],
  scorch: ['flake'],
  cracks: ['shard'],
};

function piecesFor(palette: ScatterPalette, cells: readonly DecalCell[] | undefined): readonly ScatterPiece[] {
  if (!cells) return palette.pieces;
  const extra = cells.flatMap(({ decal }) => DECAL_PIECES[decal.kind] ?? []);
  return extra.length === 0 ? palette.pieces : [...palette.pieces, ...extra];
}

const pick = <T>(list: readonly T[], roll: number): T => list[Math.min(list.length - 1, Math.floor(roll * list.length))] as T;

type Vertex = readonly [number, number, number];

class LitterMesh {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colours: number[] = [];

  face(corners: readonly Vertex[], colours: readonly Rgb[], normal?: Rgb): void {
    const [a, b, c] = corners as readonly [Vertex, Vertex, Vertex];
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const length = Math.hypot(nx, ny, nz) || 1;
    const facing = normal ?? [nx / length, ny / length, nz / length];
    for (let index = 0; index < 3; index++) {
      for (const value of corners[index] as Vertex) this.positions.push(Math.round(value * GRID) / GRID);
      this.normals.push(facing[0], facing[1], facing[2]);
      this.colours.push(...(colours[index] ?? (colours[0] as Rgb)));
    }
  }

  geometry(): BufferGeometry | null {
    if (this.positions.length === 0) return null;
    const count = this.positions.length / 3;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colours), 3));
    geometry.setIndex(new BufferAttribute(count > 65535 ? Uint32Array.from({ length: count }, (_, index) => index) : Uint16Array.from({ length: count }, (_, index) => index), 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

const UPWARD: Rgb = [0, 1, 0];

function chunk(mesh: LitterMesh, x: number, y: number, z: number, radius: number, tall: number, sides: number, shoulder: number, colour: Rgb, seed: number): void {
  const ring = (rise: number, share: number, salt: number): Vertex[] =>
    Array.from({ length: sides }, (_, side): Vertex => {
      const angle = ((side + noise3(seed, salt, 9, 41) + 0.4 * noise3(seed, side, salt, 43)) / sides) * Math.PI * 2;
      const reach = radius * share * (0.75 + 0.5 * noise3(seed, side, salt, 45));
      return [x + Math.cos(angle) * reach, y + rise, z + Math.sin(angle) * reach];
    });
  const foot = ring(-0.01, 1, 0);
  const lean: Vertex = [x + (noise3(seed, 1, 1, 47) - 0.5) * radius * 0.8, y + tall, z + (noise3(seed, 2, 1, 47) - 0.5) * radius * 0.8];
  const head = shoulder > 0 ? ring(tall * 0.72, shoulder, 1) : null;
  for (let side = 0; side < sides; side++) {
    const next = (side + 1) % sides;
    const tone = [scaled(colour, 0.86 + 0.28 * noise3(seed, side, 3, 49))];
    if (!head) {
      mesh.face([foot[next] as Vertex, foot[side] as Vertex, lean], tone);
      continue;
    }
    mesh.face([foot[next] as Vertex, foot[side] as Vertex, head[side] as Vertex], tone);
    mesh.face([foot[next] as Vertex, head[side] as Vertex, head[next] as Vertex], tone);
    mesh.face([head[next] as Vertex, head[side] as Vertex, lean], [scaled(colour, 1.12)]);
  }
}

function blades(mesh: LitterMesh, x: number, y: number, z: number, count: number, tall: number, reach: number, root: Rgb, tip: Rgb, seed: number): void {
  for (let blade = 0; blade < count; blade++) {
    const angle = ((blade + noise3(seed, blade, 0, 51)) / count) * Math.PI * 2;
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const height = tall * (0.6 + 0.6 * noise3(seed, blade, 1, 51));
    const out = reach * (0.4 + noise3(seed, blade, 2, 51));
    const half = 0.018 + tall * 0.05;
    const [bx, bz] = [x + dx * reach * 0.25, z + dz * reach * 0.25];
    const left: Vertex = [bx - dz * half, y - 0.02, bz + dx * half];
    const right: Vertex = [bx + dz * half, y - 0.02, bz - dx * half];
    const top: Vertex = [bx + dx * out, y + height, bz + dz * out];
    mesh.face([left, right, top], [root, root, tip], UPWARD);
    mesh.face([right, left, top], [root, root, tip], UPWARD);
  }
}

function layPiece(mesh: LitterMesh, piece: ScatterPiece, x: number, y: number, z: number, palette: ScatterPalette, seed: number): void {
  const roll = noise3(seed, 5, 0, 53);
  const hex = jitter(pick(palette.pebbles, roll), 0.03, noise3(seed, 1, 0, 53));
  const colour = rgbOf(hex);
  const size = 0.8 + 0.6 * noise3(seed, 2, 0, 53);
  switch (piece) {
    case 'pebble':
      chunk(mesh, x, y, z, 0.055 * size, 0.045 * size, 5, 0, colour, seed);
      return;
    case 'stone':
      chunk(mesh, x, y, z, 0.12 * size, 0.1 * size, 5, 0.66, colour, seed);
      if (roll > 0.6) chunk(mesh, x + 0.13 * size, y, z + 0.05, 0.05, 0.045, 5, 0, scaled(colour, 0.9), seed + 1);
      return;
    case 'grit':
      for (let index = 0; index < 4; index++) {
        const grain = rgbOf(pick(palette.grit, noise3(seed, index, 1, 53)));
        chunk(mesh, x + (noise3(seed, index, 2, 53) - 0.5) * 0.3, y, z + (noise3(seed, index, 3, 53) - 0.5) * 0.3, 0.028, 0.024, 3, 0, grain, seed + index);
      }
      return;
    case 'flake': {
      const angle = roll * Math.PI * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const at = (along: number, across: number, rise: number): Vertex => [x + cos * along - sin * across, y + rise, z + sin * along + cos * across];
      mesh.face([at(-0.1, -0.035, 0.012), at(-0.08, 0.05, 0.012), at(0.1, 0.03, 0.045)], [colour]);
      mesh.face([at(-0.1, -0.035, 0.012), at(0.1, 0.03, 0.045), at(0.07, -0.045, 0.012)], [scaled(colour, 0.8)]);
      return;
    }
    case 'bolt':
      chunk(mesh, x, y, z, 0.05, 0.05, 6, 0.95, rgbOf(0x8d98a0), seed);
      return;
    case 'shard':
      chunk(mesh, x, y, z, 0.09 * size, 0.13 * size, 3, 0, scaled(colour, 1.15), seed);
      if (roll > 0.4) chunk(mesh, x + 0.09, y, z - 0.06, 0.05, 0.07, 3, 0, colour, seed + 1);
      return;
    case 'leaf': {
      const angle = roll * Math.PI * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const leaf = rgbOf(roll > 0.5 ? palette.leaves[0] : palette.leaves[1]);
      const at = (along: number, across: number, rise: number): Vertex => [x + cos * along - sin * across, y + rise, z + sin * along + cos * across];
      mesh.face([at(-0.08, 0, 0.014), at(0, 0.045, 0.035), at(0.09, 0, 0.018)], [leaf]);
      mesh.face([at(-0.08, 0, 0.014), at(0.09, 0, 0.018), at(0, -0.045, 0.035)], [scaled(leaf, 0.8)]);
      return;
    }
    case 'tuft':
      blades(mesh, x, y, z, 6, 0.17 * size, 0.09 * size, rgbOf(darken(palette.tufts[0], 0.18)), rgbOf(lighten(palette.tufts[1], 0.06)), seed);
      return;
    case 'reed':
      blades(mesh, x, y, z, 5, 0.42 * size, 0.1, rgbOf(darken(palette.tufts[0], 0.3)), rgbOf(mix(palette.tufts[1], 0x9a8f5a, 0.45)), seed);
      return;
  }
}

const SPILL = 0.4;
const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function spillFrom(layout: TileLayout, tx: number, ty: number, own: TileKindId, land: LandPalette): { readonly palette: ScatterPalette; readonly dx: number; readonly dy: number } | null {
  const roll = noise3(tx, ty, 2, 96);
  if (roll > SPILL) return null;
  const [dx, dy] = SIDES[Math.floor(noise3(tx, ty, 3, 96) * SIDES.length) % SIDES.length] as readonly [number, number];
  const kind = layout.tileAt({ x: tx + dx, y: ty + dy });
  const palette = kind === own ? undefined : scatterOf(land, kind);
  return palette && scatterOf(land, own) ? { palette, dx, dy } : null;
}

const NONE: VoxelMeshes = { solid: null, emissive: null, glass: null };
const NATURAL: ReadonlySet<TileKindId> = new Set<TileKindId>(['grass', 'dirt', 'gravel', 'soil']);

function layReeds(mesh: LitterMesh, layout: OwnedLayout, tx: number, ty: number, palette: ScatterPalette): void {
  SIDES.forEach(([dx, dy], side) => {
    if (layout.tileAt({ x: tx + dx, y: ty + dy }) !== 'water' || noise3(tx, ty, side, 97) > REED_SHARE) return;
    const count = 2 + Math.floor(noise3(tx, ty, side, 98) * 3);
    for (let index = 0; index < count; index++) {
      const along = noise3(tx, index, ty + side * 7, 99) - 0.5;
      const out = 0.24 + 0.2 * noise3(ty, index, tx + side * 5, 99);
      const [x, z] = [tx + dx * out + (dx === 0 ? along : 0), ty + dy * out + (dy === 0 ? along : 0)];
      layPiece(mesh, 'reed', x, groundAt(layout, x, z), z, palette, tx * 131 + ty * 71 + side * 7 + index * 17);
    }
  });
}

export function buildFloorScatter(layout: OwnedLayout, region: TileRect, isOccupied: (tile: TilePoint) => boolean, decals?: ReadonlyMap<string, readonly DecalCell[]>): VoxelMeshes {
  const mesh = new LitterMesh();
  for (let ty = region.y; ty < region.y + region.height; ty++) {
    for (let tx = region.x; tx < region.x + region.width; tx++) {
      const kind = layout.tileAt({ x: tx, y: ty });
      const land = landPaletteOf(layout.regionAt?.({ x: tx, y: ty }));
      const palette = scatterOf(land, kind);
      const cells = decals?.get(tileKey({ x: tx, y: ty }));
      if (layout.wayfinding?.has(ty * layout.width + tx)) continue;
      if (!palette || isOccupied({ x: tx, y: ty }) || decalBlocksScatter(cells)) continue;
      if (NATURAL.has(kind)) layReeds(mesh, layout, tx, ty, palette);
      const pieces = piecesFor(palette, cells);
      if (noise3(tx, ty, 0, 91) > palette.density) continue;
      const count = 1 + Math.floor(noise3(tx, ty, 1, 92) * 2);
      const spill = spillFrom(layout, tx, ty, kind, land);
      const reach = 1 - EDGE_MARGIN * 2;
      for (let index = 0; index < count; index++) {
        const seed = tx * 131 + ty * 71 + index * 17;
        const spilled = spill && index === count - 1 ? spill : null;
        const lean = (along: number, toward: number): number => (spilled && toward !== 0 ? along / 2 + (toward > 0 ? 0.5 : 0) : along);
        const x = tx - 0.5 + EDGE_MARGIN + lean(noise3(tx, index, ty, 93), spilled?.dx ?? 0) * reach;
        const z = ty - 0.5 + EDGE_MARGIN + lean(noise3(ty, index, tx, 94), spilled?.dy ?? 0) * reach;
        const from = spilled ? spilled.palette : palette;
        const piece = pick(spilled ? spilled.palette.pieces : pieces, noise3(tx, ty, index, 95));
        layPiece(mesh, piece, x, groundAt(layout, x, z), z, from, seed);
      }
    }
  }
  const solid = mesh.geometry();
  return solid ? { solid, emissive: null, glass: null } : NONE;
}
