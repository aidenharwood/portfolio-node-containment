import { isBuildingWall, TILE_KINDS, type TileKindId, type TileLayout, type TileRect, type WallMaterialId } from '@containment/shared';
import { DenseVolume, RaisedCanvas, type VoxelCanvas } from '../voxel/denseVolume.ts';
import { darken, jitter, mix, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE, VOXEL_GLASS, VOXEL_SOLID, } from '../voxel/voxelKinds.ts';
import { gatePostVoxel, seamPylonVoxel } from './doorways.ts';
import { dominantLand, landSpotOf, type LandPalette } from './landPalette.ts';
import { ramp, smoothNoise } from './noise.ts';
import { OUTWARD, SIDES, SIDE_SALT, type Side } from './wallFaces.ts';
import { besideKind, type OwnedLayout } from './ownedLayout.ts';
import { HAZARD, TOWER_FACE, TOWER_GLOWS, TOWER_SIGNS, WALL_FACE, WALL_PALETTE, } from './wallPalette.ts';
import { fillBox, type VoxelPut } from './rooftopProps.ts';
import { FLOOR_LAYERS, STEP_VOXELS, TILE_RESOLUTION, WALL_LAYERS, ZONE_VOLUME_HEIGHT } from './worldScale.ts';

const R = TILE_RESOLUTION;
const SUBFLOOR = 0;
const FLOOR = 1;

const COLORS = {
  subfloor: 0x0d1418,
  hazardYellow: HAZARD.yellow,
  hazardBlack: HAZARD.black,
  glass: 0x8feaff,
  glassFrame: 0x33434e,
  needles: 0x3a3022,
  fencePost: 0x6a6e70,
  fenceWire: 0x9aa2a6,
  barrier: 0x4c4f52,
  barrierDark: 0x3a3d40,
  barrierCap: 0x5e6266,
  barrierLamp: 0xffb24a,
} as const;

type Axis = 'x' | 'y';
const even = (value: number): boolean => ((value % 2) + 2) % 2 === 0;

const isWallKind = (kind: TileKindId): boolean => TILE_KINDS[kind].structure === 'wall';

const AROUND: readonly (readonly [number, number])[] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

export const tileBase = (layout: TileLayout, tx: number, ty: number): number => layout.heightAt({ x: tx, y: ty }) * STEP_VOXELS;

export function groundBottomAt(layout: TileLayout, tx: number, ty: number): number {
  let bottom = tileBase(layout, tx, ty);
  for (const [dx, dy] of AROUND) {
    const beside = layout.tileAt({ x: tx + dx, y: ty + dy });
    bottom = Math.min(bottom, beside === 'void' ? 0 : tileBase(layout, tx + dx, ty + dy));
  }
  return bottom;
}

export function regionTop(layout: OwnedLayout, region: TileRect): number {
  let top = 0;
  for (let ty = region.y - 1; ty <= region.y + region.height; ty++) {
    for (let tx = region.x - 1; tx <= region.x + region.width; tx++) top = Math.max(top, drawnTopAt(layout, tx, ty));
  }
  return top;
}

export function buildTileVolume(layout: OwnedLayout, region: TileRect): DenseVolume {
  const volume = createTileVolume(region, layout);
  paintTileRows(volume, layout, region, region.y - 1, region.y + region.height + 1);
  return volume;
}

export function createTileVolume(region: TileRect, layout: OwnedLayout): DenseVolume {
  return new DenseVolume((region.width + 2) * R, ZONE_VOLUME_HEIGHT + regionTop(layout, region), (region.height + 2) * R, (region.x - 1) * R, (region.y - 1) * R);
}

export function paintTileRows(volume: DenseVolume, layout: OwnedLayout, region: TileRect, fromRow: number, toRow: number): DenseVolume {
  const canvas = new RaisedCanvas(volume);
  for (let ty = Math.max(fromRow, region.y - 1); ty < Math.min(toRow, region.y + region.height + 1); ty++) {
    for (let tx = region.x - 1; tx < region.x + region.width + 1; tx++) {
      const kind = layout.tileAt({ x: tx, y: ty });
      if (TILE_KINDS[kind].structure !== 'wall') continue;
      const base = tileBase(layout, tx, ty);
      canvas.lift = base;
      const palette = landPaletteAt(layout, tx, ty);
      const massing = isBuildingWall(kind) ? massingAt(layout, tx, ty) : null;
      if (massing === 'tower' && isBuildingWall(kind)) paintTower(volume, layout, tx, ty, kind, base);
      else if (massing === 'hull') paintHull(volume, layout, tx, ty, base);
      else if (kind === 'rock') paintRock(canvas, layout, tx, ty, palette);
      else if (kind === 'cliff') paintCliff(canvas, layout, tx, ty, palette);
      else if (kind === 'trees') paintTrees(canvas, layout, tx, ty);
      else if (kind === 'fence') paintFence(canvas, layout, tx, ty);
      else if (kind === 'barrier') paintBarrier(canvas, layout, tx, ty);
      else if (kind === 'glass') paintGlass(canvas, tx, ty);
    }
  }
  return volume;
}

const STRATUM = 3;

function rockColor(vx: number, vy: number, vz: number, land: LandPalette): number {
  const band = Math.floor((vy + smoothNoise(vx, vz, 48, 103) * 6) / STRATUM);
  const pick = noise3(band, 0, 0, 107);
  const tone = pick < 0.3 ? mix(land.rock, land.rockDark, 0.7) : pick > 0.72 ? mix(land.rock, land.rockLight, 0.7) : land.rock;
  return jitter(tone, 0.015, noise3(vx, vy, vz, 109));
}

export const rockFace = (vx: number, vy: number, vz: number, land: LandPalette, ledge: boolean): number => (ledge ? mossy(rockColor(vx, vy, vz, land), vx, vz, land) : rockColor(vx, vy, vz, land));

export const landPaletteAt = (layout: OwnedLayout, tx: number, ty: number): LandPalette => dominantLand(landSpotOf(layout.paletteRegionAt ?? layout.regionAt, tx, ty));

export const rockCrest = (vx: number, vz: number, outer: boolean): number => WALL_LAYERS - 1 - 2 * Math.floor(smoothNoise(vx, vz, 9, 101) * 4) - (outer ? 1 : 0);

const mossy = (color: number, vx: number, vz: number, land: LandPalette): number => mix(color, land.moss, Math.min(0.85, ramp(0.6, 0.78, smoothNoise(vx, vz, 12, 131)) * land.mossiness * 1.4));

function paintCliff(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number, land: LandPalette): void {
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      volume.set(vx, SUBFLOOR, vz, rockColor(vx, SUBFLOOR, vz, land));
      volume.set(vx, FLOOR, vz, mossy(rockColor(vx, FLOOR, vz, land), vx, vz, land));
      const rise = smoothNoise(vx, vz, 3, 137);
      const lip = rise > 0.6 ? (rise > 0.74 ? 2 : 1) : 0;
      for (let h = 0; h < lip; h++) {
        const color = rockColor(vx, FLOOR_LAYERS + h, vz, land);
        volume.set(vx, FLOOR_LAYERS + h, vz, h === lip - 1 ? mossy(color, vx, vz, land) : color);
      }
    }
  }
  paintSeamPylons(volume, layout, tx, ty);
}

function doorSides(layout: OwnedLayout, tx: number, ty: number): Set<Side> {
  const sides = new Set<Side>();
  for (const side of SIDES) {
    const [dx, dy] = OUTWARD[side];
    if (besideKind(layout, tx, ty, tx + dx, ty + dy) === 'door') sides.add(side);
  }
  return sides;
}

function faceDepth(side: Side, lx: number, lz: number): number {
  switch (side) {
    case 'north':
      return lz;
    case 'south':
      return R - 1 - lz;
    case 'west':
      return lx;
    case 'east':
      return R - 1 - lx;
  }
}

const faceAlong = (side: Side, lx: number, lz: number): number => (side === 'north' || side === 'south' ? lx : lz);

function openSides(layout: OwnedLayout, tx: number, ty: number): Set<Side> {
  const open = new Set<Side>();
  const check = (side: Side, x: number, y: number) => {
    const neighbor = besideKind(layout, tx, ty, x, y);
    if (neighbor !== 'void' && !isWallKind(neighbor)) open.add(side);
  };
  check('north', tx, ty - 1);
  check('south', tx, ty + 1);
  check('west', tx - 1, ty);
  check('east', tx + 1, ty);
  return open;
}

function outerSide(lx: number, lz: number, open: Set<Side>): { side: Side; u: number } | null {
  if (lz === R - 1 && open.has('south')) return { side: 'south', u: lx };
  if (lz === 0 && open.has('north')) return { side: 'north', u: R - 1 - lx };
  if (lx === R - 1 && open.has('east')) return { side: 'east', u: R - 1 - lz };
  if (lx === 0 && open.has('west')) return { side: 'west', u: lz };
  return null;
}

const FACADE = {
  ...WALL_FACE,
  plaster: 0x7d766a,
  rail: 0x5d666c,
  skirting: 0x241e1a,
} as const;

export interface FaceVoxel {
  readonly color: number;
  readonly kind?: typeof VOXEL_SOLID | typeof VOXEL_EMISSIVE;
  readonly recessed?: boolean;
}

const MASSING_RISE = 2 * STEP_VOXELS;
export const MASSING_HEADROOM = 16;
export const STOREY = 8;
export const GROUND_FLOOR = 12;
const DARK_STOREYS = 0.16;
const LIT_FADE = 0.05;

export type Massing = 'tower' | 'hull';

export function massingAt(layout: OwnedLayout, tx: number, ty: number): Massing | null {
  const { interiorAt } = layout;
  if (!interiorAt || !isBuildingWall(layout.tileAt({ x: tx, y: ty }))) return null;
  const base = tileBase(layout, tx, ty);
  let walled = true;
  let lowest = base;
  for (const [dx, dy] of AROUND) {
    const point = { x: tx + dx, y: ty + dy };
    if (interiorAt(point)) return null;
    const beside = layout.tileAt(point);
    if (!isBuildingWall(beside)) walled = false;
    if (beside !== 'void') lowest = Math.min(lowest, tileBase(layout, point.x, point.y));
  }
  if (!walled && base - lowest < MASSING_RISE) return null;
  return layout.regionAt?.({ x: tx, y: ty }) === 'wreckfield' ? 'hull' : 'tower';
}

export function drawnTopAt(layout: OwnedLayout, tx: number, ty: number): number {
  return tileBase(layout, tx, ty) + (massingAt(layout, tx, ty) === 'hull' ? MASSING_HEADROOM : 0);
}

export const TOWER = {
  deck: 0x2c2f31,
  ...TOWER_FACE,
  glassBlue: 0x1b2833,
  headHouse: 0x4a5054,
} as const;

export const TOWER_NEON = TOWER_SIGNS;

function openTowerSides(layout: OwnedLayout, tx: number, ty: number, base: number): Map<Side, number> {
  const open = new Map<Side, number>();
  for (const side of SIDES) {
    const [dx, dy] = OUTWARD[side];
    const kind = besideKind(layout, tx, ty, tx + dx, ty + dy);
    if (kind === 'void' || (isBuildingWall(kind) && tileBase(layout, tx + dx, ty + dy) >= base)) continue;
    open.set(side, tileBase(layout, tx + dx, ty + dy));
  }
  return open;
}

export const towerSalt = (tx: number, ty: number): number => (Math.floor(tx / 24) * 31 + Math.floor(ty / 24) * 17) % 997;

export function towerFace(material: WallMaterialId, side: Side, along: number, vy: number, street: number, top: number, block: number): FaceVoxel {
  const salt = SIDE_SALT[side];
  const above = vy - street - FLOOR_LAYERS;
  if (above < 2) return { color: TOWER.plinth };
  if (above < GROUND_FLOOR) {
    const bay = Math.floor(along / R);
    const u = ((along % R) + R) % R;
    if (above >= GROUND_FLOOR - 2) {
      if (noise3(bay, block, salt, 719) < 0.68) return { color: TOWER_NEON[Math.floor(noise3(Math.floor(bay / 3), block, salt, 721) * TOWER_NEON.length)] ?? TOWER_NEON[0], kind: VOXEL_EMISSIVE };
      return { color: TOWER.fascia };
    }
    if (u === 0) return { color: TOWER.mullion };
    if (above === 2) return { color: TOWER.sill };
    if (noise3(bay, block, salt, 727) < 0.5) return { color: TOWER.shop, recessed: true };
    const glow = TOWER_GLOWS[Math.floor(noise3(bay, block, salt, 729) * TOWER_GLOWS.length)] ?? FACADE.litWindow;
    return { color: above === GROUND_FLOOR - 3 ? darken(glow, 0.3) : glow, kind: VOXEL_EMISSIVE, recessed: true };
  }
  const level = top - 1 - vy;
  const storey = Math.floor(level / STOREY);
  const row = level - storey * STOREY;
  if (row === 0 || row >= 6) return { color: WALL_PALETTE[material].body };
  if (row === 5) return { color: TOWER.sill };
  if (((along % 4) + 4) % 4 === 0) return { color: TOWER.mullion, recessed: true };
  const pane = Math.floor(along / 4);
  const share = noise3(storey, block, salt, 731) < DARK_STOREYS ? 0 : (0.15 + 0.6 * noise3(storey, block, salt, 733)) / (1 + LIT_FADE * Math.max(0, -storey));
  if (noise3(pane, storey, block + salt, 739) >= share) return { color: TOWER.glass, recessed: true };
  const glow = TOWER_GLOWS[Math.floor(noise3(Math.floor(pane / 5), storey, block + salt, 743) * TOWER_GLOWS.length)] ?? FACADE.litWindow;
  return { color: glow, kind: VOXEL_EMISSIVE, recessed: true };
}

const CORNERS: readonly (readonly [Side, Side, number, number])[] = [
  ['south', 'east', R - 1, R - 1],
  ['south', 'west', 0, R - 1],
  ['north', 'east', R - 1, 0],
  ['north', 'west', 0, 0],
];

function paintTower(volume: DenseVolume, layout: OwnedLayout, tx: number, ty: number, material: WallMaterialId, base: number): void {
  const open = openTowerSides(layout, tx, ty, base);
  const sides = new Set(open.keys());
  let bottom = base;
  for (const [dx, dy] of AROUND) {
    const beside = layout.tileAt({ x: tx + dx, y: ty + dy });
    bottom = Math.min(bottom, beside === 'void' ? 0 : tileBase(layout, tx + dx, ty + dy));
  }
  const top = base + FLOOR_LAYERS + WALL_LAYERS - 1;
  const palette = WALL_PALETTE[material];
  const block = towerSalt(tx, ty);
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      for (let vy = bottom; vy < top; vy++) volume.set(vx, vy, vz, vy === top - 1 ? jitter(TOWER.deck, 0.03, noise3(vx, vy, vz, 761)) : palette.body);
    }
  }
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const outer = outerSide(lx, lz, sides);
      if (!outer) continue;
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      const street = open.get(outer.side) ?? base;
      const along = outer.side === 'north' || outer.side === 'south' ? vx : vz;
      for (let vy = bottom; vy < top; vy++) {
        const face = towerFace(material, outer.side, along, vy, street, top, block);
        if (!face.recessed) {
          volume.set(vx, vy, vz, face.color, face.kind ?? VOXEL_SOLID);
          continue;
        }
        const [ix, iz] = inwardStep(outer.side);
        volume.clear(vx, vy, vz);
        volume.set(vx + ix, vy, vz + iz, face.color, face.kind ?? VOXEL_SOLID);
      }
    }
  }
  for (const [first, second, cx, cz] of CORNERS) {
    if (!sides.has(first) || !sides.has(second) || noise3(tx, ty, 0, 763) >= 0.4) continue;
    const street = Math.min(open.get(first) ?? base, open.get(second) ?? base);
    const neon = TOWER_NEON[Math.floor(noise3(tx, ty, 1, 767) * TOWER_NEON.length)] ?? TOWER_NEON[0];
    const from = street + FLOOR_LAYERS + GROUND_FLOOR + 3;
    const to = top - 2;
    const inX = cx === 0 ? 1 : -1;
    const inZ = cz === 0 ? 1 : -1;
    for (const [lx, lz] of [[cx, cz], [cx + inX, cz], [cx, cz + inZ]] as const) {
      for (let vy = from; vy <= to; vy++) {
        const frame = vy === from || vy === to;
        const segment = Math.floor((vy - from) / 3) % 2 === 0;
        volume.set(tx * R + lx, vy, ty * R + lz, frame ? TOWER.plinth : segment ? neon : darken(neon, 0.45), frame ? VOXEL_SOLID : VOXEL_EMISSIVE);
      }
    }
  }
}

const HULL = {
  bottom: 0x58291f,
  bootTop: 0x1a1c1e,
  side: 0x2d3942,
  seam: 0x212930,
  rivet: 0x58646c,
  sheer: 0xa8a497,
  gunwale: 0x3c4850,
  rim: 0x7f796b,
  port: 0x10171e,
  portLit: 0xffc27a,
  rust: 0x7a4a2a,
  deck: 0x39423d,
  deckSeam: 0x2a312e,
  rail: 0xb9b4a6,
  house: 0xb5b1a4,
  houseBand: 0x2d3942,
  houseWindow: 0x182129,
  cowl: 0xb9b4a6,
  cowlMouth: 0x14191d,
} as const;

const PORTHOLE_PITCH = 8;
const WATERLINE = 20;
const STREAK_WIDTH = 3;

function hullStreak(side: Side, along: number, fromTop: number): number {
  const band = Math.floor(along / STREAK_WIDTH);
  if (noise3(band, SIDE_SALT[side], 0, 811) < 0.55) return 0;
  const start = 3 + Math.floor(noise3(band, SIDE_SALT[side], 1, 813) * 6);
  const length = 8 + Math.floor(noise3(band, SIDE_SALT[side], 2, 817) * 14);
  if (fromTop < start || fromTop > start + length) return 0;
  return (1 - (fromTop - start) / length) * (0.35 + 0.3 * noise3(band, SIDE_SALT[side], 3, 819));
}

function hullPlate(side: Side, along: number, vy: number, street: number, top: number): FaceVoxel {
  const fromTop = top - vy;
  if (fromTop === 0) return { color: HULL.gunwale };
  if (fromTop === 2) return { color: HULL.sheer };
  const above = vy - street - FLOOR_LAYERS;
  const port = ((along % PORTHOLE_PITCH) + PORTHOLE_PITCH) % PORTHOLE_PITCH;
  if (fromTop >= 5 && fromTop <= 8 && port >= 2 && port <= 5 && above > 10) {
    const rim = fromTop === 5 || fromTop === 8 ? port === 3 || port === 4 : port === 2 || port === 5;
    if (rim) return { color: HULL.rim };
    if ((fromTop === 5 || fromTop === 8) && (port === 2 || port === 5)) return { color: HULL.side };
    const lit = noise3(Math.floor(along / PORTHOLE_PITCH), SIDE_SALT[side], 0, 823) < 0.3;
    return lit ? { color: fromTop === 6 ? HULL.portLit : darken(HULL.portLit, 0.25), kind: VOXEL_EMISSIVE, recessed: true } : { color: HULL.port, recessed: true };
  }
  const plate = fromTop >= WATERLINE + 2 ? HULL.bottom : fromTop >= WATERLINE ? HULL.bootTop : HULL.side;
  const seam = fromTop % 4 === 3 && fromTop < WATERLINE;
  const base = seam ? (even(along) ? HULL.rivet : HULL.seam) : plate;
  return { color: mix(base, HULL.rust, hullStreak(side, along, fromTop)) };
}

function houseWall(side: Side, along: number, vy: number, top: number): FaceVoxel {
  const fromTop = top - vy;
  if (fromTop === 0) return { color: HULL.gunwale };
  if (fromTop === 1) return { color: HULL.houseBand };
  const bay = ((along % 6) + 6) % 6;
  if (fromTop >= 3 && fromTop <= 4 && bay >= 1 && bay <= 3) {
    const lit = noise3(Math.floor(along / 6), SIDE_SALT[side], 0, 829) < 0.3;
    return lit ? { color: HULL.portLit, kind: VOXEL_EMISSIVE, recessed: true } : { color: HULL.houseWindow, recessed: true };
  }
  return { color: mix(HULL.house, HULL.rust, hullStreak(side, along, fromTop) * 0.7) };
}

function paintHull(volume: DenseVolume, layout: OwnedLayout, tx: number, ty: number, base: number): void {
  const open = openTowerSides(layout, tx, ty, base);
  const sides = new Set(open.keys());
  let bottom = base;
  for (const [dx, dy] of AROUND) {
    const beside = layout.tileAt({ x: tx + dx, y: ty + dy });
    bottom = Math.min(bottom, beside === 'void' ? 0 : tileBase(layout, tx + dx, ty + dy));
  }
  const top = base + FLOOR_LAYERS + WALL_LAYERS - 1;
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      const patch = ramp(0.66, 0.86, smoothNoise(vx, vz * 2, 14, 831)) * 0.35;
      const deck = mix(vx % R === 0 || vz % 4 === 0 ? HULL.deckSeam : HULL.deck, HULL.rust, patch);
      for (let vy = bottom; vy < top; vy++) volume.set(vx, vy, vz, vy === top - 1 ? deck : HULL.side);
    }
  }
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const outer = outerSide(lx, lz, sides);
      if (!outer) continue;
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      const [dx, dy] = OUTWARD[outer.side];
      const house = isBuildingWall(layout.tileAt({ x: tx + dx, y: ty + dy }));
      const street = open.get(outer.side) ?? base;
      const along = outer.side === 'north' || outer.side === 'south' ? vx : vz;
      for (let vy = bottom; vy <= top; vy++) {
        const face = house ? houseWall(outer.side, along, vy, top) : hullPlate(outer.side, along, vy, street, top);
        if (!face.recessed) {
          volume.set(vx, vy, vz, face.color, face.kind ?? VOXEL_SOLID);
          continue;
        }
        const [ix, iz] = inwardStep(outer.side);
        volume.clear(vx, vy, vz);
        volume.set(vx + ix, vy, vz + iz, face.color, face.kind ?? VOXEL_SOLID);
      }
      const post = ((along % 4) + 4) % 4 === 0;
      if (post) volume.set(vx, top + 1, vz, HULL.rail);
      if (post) volume.set(vx, top + 2, vz, HULL.rail);
      volume.set(vx, top + 3, vz, HULL.rail);
    }
  }
  if (sides.size > 0) return;
  const pick = noise3(tx, ty, 0, 837);
  const put: VoxelPut = (vx, vy, vz, color, kind) => volume.set(vx, vy, vz, color, kind);
  if (pick < 0.06) {
    fillBox(put, tx * R + 3, ty * R + 3, 2, 2, top, 4, () => HULL.cowl);
    fillBox(put, tx * R + 2, ty * R + 2, 4, 3, top + 4, 2, (vx, vy, vz) => (vz === ty * R + 4 && vy === top + 4 && vx > tx * R + 2 && vx < tx * R + 5 ? HULL.cowlMouth : HULL.cowl));
  } else if (pick < 0.1) {
    fillBox(put, tx * R + 2, ty * R + 3, 1, 1, top, 2, () => HULL.gunwale);
    fillBox(put, tx * R + 5, ty * R + 3, 1, 1, top, 2, () => HULL.gunwale);
  }
}

function paintGround(volume: VoxelCanvas, tx: number, ty: number, color: number, salt: number): void {
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      volume.set(vx, SUBFLOOR, vz, COLORS.subfloor);
      volume.set(vx, FLOOR, vz, jitter(color, 0.02, noise3(vx, vz, 0, salt)));
    }
  }
}

function paintRock(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number, land: LandPalette): void {
  paintGround(volume, tx, ty, land.rockDark, 97);
  const open = openSides(layout, tx, ty);
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      const outer = outerSide(lx, lz, open);
      const crest = rockCrest(vx, vz, outer !== null);
      for (let h = 0; h <= crest; h++) {
        const vy = FLOOR_LAYERS + h;
        const color = rockColor(vx, vy, vz, land);
        volume.set(vx, vy, vz, h === crest ? mossy(color, vx, vz, land) : color);
      }
    }
  }
  paintSeamPylons(volume, layout, tx, ty);
}

function paintSeamPylons(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number): void {
  for (const side of doorSides(layout, tx, ty)) {
    for (let lz = 0; lz < R; lz++) {
      for (let lx = 0; lx < R; lx++) {
        const depth = faceDepth(side, lx, lz);
        if (depth > 1) continue;
        for (let h = 0; h < WALL_LAYERS; h++) {
          const pylon = seamPylonVoxel(h, faceAlong(side, lx, lz), depth);
          volume.set(tx * R + lx, FLOOR_LAYERS + h, ty * R + lz, pylon.color, pylon.kind);
        }
      }
    }
  }
}

function paintGatePosts(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number, style: 'fence' | 'barrier', clearing = false): void {
  const middle = R / 2;
  for (const side of doorSides(layout, tx, ty)) {
    for (let lz = 0; lz < R; lz++) {
      for (let lx = 0; lx < R; lx++) {
        const along = faceAlong(side, lx, lz);
        const reach = style === 'barrier' ? 2 : 1;
        if (clearing && faceDepth(side, lx, lz) <= 1) for (let h = 0; h < WALL_LAYERS; h++) volume.clear(tx * R + lx, FLOOR_LAYERS + h, ty * R + lz);
        if (faceDepth(side, lx, lz) > 1 || along < middle - reach || along >= middle + reach) continue;
        for (let h = 0; h < WALL_LAYERS; h++) {
          const post = gatePostVoxel(style, h);
          if (post) volume.set(tx * R + lx, FLOOR_LAYERS + h, ty * R + lz, post.color, post.kind);
        }
      }
    }
  }
}

const WOODS = {
  fern: 0x2c4a26,
  trunk: 0x4a3420,
  trunkDark: 0x30231a,
  pine: [0x24402a, 0x2a4830, 0x213a28],
  pineLight: 0x3c6040,
  pineDark: 0x172a1c,
  leaf: [0x3c6632, 0x467238, 0x355c2e],
  leafLight: 0x5c8a42,
  leafDark: 0x26422a,
} as const;

const WOOD_SIDES: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

function woodTone(broadleaf: boolean, band: number, tone: number): number {
  if (band > 0.74) return broadleaf ? WOODS.leafLight : WOODS.pineLight;
  if (band < 0.22) return broadleaf ? WOODS.leafDark : WOODS.pineDark;
  return (broadleaf ? WOODS.leaf : WOODS.pine)[tone] as number;
}

function paintTrees(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number): void {
  paintGround(volume, tx, ty, COLORS.needles, 113);
  const open = WOOD_SIDES.filter(([dx, dy]) => layout.tileAt({ x: tx + dx, y: ty + dy }) !== 'trees');
  const edge = open.length > 0;
  const roll = (salt: number): number => noise3(tx, ty, salt, 127);
  const broadleaf = smoothNoise(tx, ty, 5, 211) > 0.56;
  const clearing = !edge && roll(2) < 0.16;
  const trunkX = 2 + Math.floor(roll(0) * 4);
  const trunkZ = 2 + Math.floor(roll(1) * 4);
  const top = clearing ? 7 + Math.floor(roll(3) * 3) : 12 + Math.floor(roll(3) * 5);
  const base = clearing ? 2 : edge ? 5 + Math.floor(roll(4) * 3) : 2 + Math.floor(roll(4) * 3);
  const reach = clearing ? 2.2 : 3 + roll(5) * 1.1;
  const tone = Math.floor(roll(6) * 3);
  const crownX = trunkX + 0.5 - Math.sign(open.reduce((sum, [dx]) => sum + dx, 0));
  const crownZ = trunkZ + 0.5 - Math.sign(open.reduce((sum, [, dy]) => sum + dy, 0));
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      if (lx === trunkX && lz === trunkZ) for (let h = 0; h <= base; h++) volume.set(vx, FLOOR_LAYERS + h, vz, h < 2 ? WOODS.trunkDark : WOODS.trunk);
      const fromCrown = Math.hypot(lx + 0.5 - crownX, lz + 0.5 - crownZ);
      for (let h = base; h < top; h++) {
        const t = (h - base) / Math.max(1, top - base - 1);
        const lump = (noise3(vx >> 1, h >> 1, vz >> 1, 139) - 0.5) * 0.9;
        const radius = broadleaf ? reach * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * 1.12 + 0.3 : reach * (1 - t) * (1 - ((top - h) % 3) * 0.12) + 0.7;
        if (fromCrown > radius + lump) continue;
        volume.set(vx, FLOOR_LAYERS + h, vz, woodTone(broadleaf, t + lump * 0.2, tone));
      }
      if ((edge || clearing) && fromCrown > 2.2 && noise3(vx, vz, 3, 151) > 0.72) volume.set(vx, FLOOR_LAYERS, vz, WOODS.fern);
    }
  }
  paintGatePosts(volume, layout, tx, ty, 'fence', true);
}

function paintBarrier(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number): void {
  paintGround(volume, tx, ty, COLORS.barrierDark, 151);
  const open = openSides(layout, tx, ty);
  const lamp = noise3(tx, ty, 0, 157) > 0.7;
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      const outer = outerSide(lx, lz, open);
      for (let h = 0; h < WALL_LAYERS; h++) {
        const vy = FLOOR_LAYERS + h;
        if (h === WALL_LAYERS - 1) {
          volume.set(vx, vy, vz, COLORS.barrierCap);
          continue;
        }
        if (!outer) {
          volume.set(vx, vy, vz, COLORS.barrierDark);
          continue;
        }
        if (outer.u === 0) {
          volume.set(vx, vy, vz, darken(COLORS.barrier, 0.25));
          continue;
        }
        if (h === 3 || h === 4) {
          volume.set(vx, vy, vz, (outer.u + h) % 4 < 2 ? COLORS.hazardYellow : COLORS.hazardBlack);
          continue;
        }
        if (lamp && h === WALL_LAYERS - 3 && outer.u >= 3 && outer.u <= 4) {
          volume.set(vx, vy, vz, COLORS.barrierLamp, VOXEL_EMISSIVE);
          continue;
        }
        volume.set(vx, vy, vz, jitter(COLORS.barrier, 0.03, smoothNoise(vx + vz, vy, 3, 163)));
      }
    }
  }
  paintGatePosts(volume, layout, tx, ty, 'barrier');
}

function fenceAxis(layout: OwnedLayout, tx: number, ty: number): Axis {
  const isFence = (x: number, y: number): boolean => besideKind(layout, tx, ty, x, y) === 'fence';
  return isFence(tx - 1, ty) || isFence(tx + 1, ty) ? 'x' : 'y';
}

function paintFence(volume: VoxelCanvas, layout: OwnedLayout, tx: number, ty: number): void {
  const axis = fenceAxis(layout, tx, ty);
  for (let along = 0; along < R; along++) {
    const lx = axis === 'x' ? along : 3;
    const lz = axis === 'x' ? 3 : along;
    for (let h = 0; h < WALL_LAYERS - 4; h++) {
      const vy = FLOOR_LAYERS + h;
      const post = along === 0;
      if (post) {
        volume.set(tx * R + lx, vy, ty * R + lz, COLORS.fencePost);
        continue;
      }
      const top = h === WALL_LAYERS - 5;
      if (top || (along + h) % 3 === 0) volume.set(tx * R + lx, vy, ty * R + lz, top ? COLORS.fencePost : COLORS.fenceWire);
    }
  }
  paintGatePosts(volume, layout, tx, ty, 'fence');
}

function inwardStep(side: Side): [number, number] {
  switch (side) {
    case 'south':
      return [0, -1];
    case 'north':
      return [0, 1];
    case 'east':
      return [-1, 0];
    case 'west':
      return [1, 0];
  }
}

function paintGlass(volume: VoxelCanvas, tx: number, ty: number): void {
  for (let lz = 0; lz < R; lz++) {
    for (let lx = 0; lx < R; lx++) {
      const vx = tx * R + lx;
      const vz = ty * R + lz;
      volume.set(vx, SUBFLOOR, vz, COLORS.subfloor);
      volume.set(vx, FLOOR, vz, COLORS.glassFrame);
      for (let h = 0; h < WALL_LAYERS; h++) {
        const vy = FLOOR_LAYERS + h;
        const frame = h <= 1 || h >= WALL_LAYERS - 2 || (lx === 0 && lz === 0);
        if (frame) volume.set(vx, vy, vz, COLORS.glassFrame);
        else volume.set(vx, vy, vz, COLORS.glass, VOXEL_GLASS);
      }
    }
  }
}

