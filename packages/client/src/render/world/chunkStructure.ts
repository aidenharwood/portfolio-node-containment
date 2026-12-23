import {
  GAME_CONTENT, isBuildingWall, objectFootprintTiles, stackOf, storeyIndexOf, streetLevelOf, tileKey, TRACK_GAUGE, type DecalCell, type GameContent,
  type ResolvedLevel, type TileLayout, type TilePoint, type TileRect,
} from '@containment/shared';
import { packGeometry, packMeshes, unpackGeometry, unpackMeshes, type PackedGeometry, type PackedMeshes } from '../surface/packedMeshes.ts';
import type { SurfaceLayer } from '../surface/materials.ts';
import type { MeshLayers } from '../surface/meshLayers.ts';
import { BatchSheet, type PieceBox } from './batchSheet.ts';
import { layWall } from './buildingWalls.ts';
import { layDoorway } from './doorFrames.ts';
import { isEdge, layEdge } from './edgePieces.ts';
import type { BatchLayer, BatchParts } from './fadeBatch.ts';
import { fittingsOf } from './fittings.ts';
import { layGlass } from './glassWalls.ts';
import { GroundBuilder } from './groundMesh.ts';
import { streetUnder, type OwnedLayout } from './ownedLayout.ts';
import { layRoof } from './roofMesh.ts';
import { roofPlanOf, storeysOver } from './roofs.ts';
import { roomUses } from './roomUse.ts';
import { layHung, signsIn } from './signs.ts';
import { layShell, shellPlanOf } from './storeyShells.ts';

export const STRIP_ROWS = 2;
export const BAND_ROWS = 8;

type DecalMap = ReadonlyMap<string, readonly DecalCell[]>;

export interface WallBand {
  readonly tiles: readonly TilePoint[];
  readonly parts: BatchParts;
}

export interface RoofPiece {
  readonly building: number;
  readonly box: PieceBox;
}

export interface RoofBatch {
  readonly pieces: readonly RoofPiece[];
  readonly parts: BatchParts;
}

export interface ShellPiece {
  readonly group: number;
  readonly storey: number;
  readonly hung?: boolean;
  readonly box: PieceBox;
}

export interface ShellBatch {
  readonly pieces: readonly ShellPiece[];
  readonly parts: BatchParts;
}

export interface ChunkStructure {
  readonly floor: MeshLayers;
  readonly buildings: readonly WallBand[];
  readonly roofs: RoofBatch | null;
  readonly shells: ShellBatch | null;
}

export interface StructurePlan {
  readonly steps: readonly (() => void)[];
  readonly result: () => ChunkStructure;
}

const ROOM_REACH = 4096;
const OUTSIDE = 1;
const INSIDE = 2;
const SEALED = 3;
const ACROSS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function interiorMaskOf(layout: TileLayout): (point: TilePoint) => boolean {
  const { width, height } = layout;
  const state = new Uint8Array(width * height);
  const wallAt = (x: number, y: number): boolean => isBuildingWall(layout.tileAt({ x, y }));
  const trackAt = (x: number, y: number): boolean => layout.tileAt({ x, y }) === 'track';
  const wallBeyond = (x: number, y: number, dx: number, dy: number): { readonly wall: boolean; readonly runs: boolean } => {
    let cx = x + dx;
    let cy = y + dy;
    for (let step = 0; step < TRACK_GAUGE && trackAt(cx, cy); step++) {
      cx += dx;
      cy += dy;
    }
    return { wall: wallAt(cx, cy), runs: wallAt(cx + dx, cy + dy) };
  };
  const crossesWall = (x: number, y: number, dx: number, dy: number): boolean => {
    if (!trackAt(x - dx, y - dy) || !trackAt(x + dx, y + dy)) return false;
    const before = wallBeyond(x, y, -dy, -dx);
    const after = wallBeyond(x, y, dy, dx);
    return before.wall && after.wall && (before.runs || after.runs);
  };
  const seals = (x: number, y: number): boolean => {
    const kind = layout.tileAt({ x, y });
    if (isBuildingWall(kind) || kind === 'glass' || kind === 'door') return true;
    return kind === 'track' && (crossesWall(x, y, 1, 0) || crossesWall(x, y, 0, 1));
  };
  const flood = (start: number): void => {
    const room = [start];
    state[start] = INSIDE;
    let open = false;
    for (let next = 0; next < room.length && !open; next++) {
      const at = room[next] as number;
      const x = at % width;
      const y = (at - x) / width;
      for (const [dx, dy] of ACROSS) {
        const nx = x + dx;
        const ny = y + dy;
        const index = ny * width + nx;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || state[index] === OUTSIDE || room.length > ROOM_REACH) {
          open = true;
          break;
        }
        if (state[index] !== 0) continue;
        if (seals(nx, ny)) {
          state[index] = SEALED;
          continue;
        }
        state[index] = INSIDE;
        room.push(index);
      }
    }
    if (open) for (const at of room) state[at] = OUTSIDE;
  };
  return ({ x, y }) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const at = y * width + x;
    if (state[at] === 0) {
      if (seals(x, y)) state[at] = SEALED;
      else flood(at);
    }
    return state[at] === INSIDE;
  };
}

type LayoutContent = Pick<GameContent, 'levels' | 'worldObjects' | 'districts' | 'npcs'>;

const OWNED = new WeakMap<TileLayout, { readonly definition: ResolvedLevel; readonly owned: OwnedLayout }>();

function describeLayout(definition: ResolvedLevel, layout: TileLayout, content: LayoutContent): OwnedLayout {
  const { id, depth } = definition.definition;
  const plain: OwnedLayout = { width: layout.width, height: layout.height, tileAt: (point) => layout.tileAt(point), heightAt: (point) => layout.heightAt(point) };
  if (id === 'stillwater' || id === 'c4-sleep') return { ...plain, stillwater: true, clinic: id === 'c4-sleep' };
  if (depth < 0) return plain;
  return { ...plain, floodline: streetLevelOf(definition) === 'floodline', interiorAt: interiorMaskOf(layout), places: definition.areas, useAt: roomUses(definition, content) };
}

function onceAsked<K extends keyof OwnedLayout>(layout: OwnedLayout, key: K, make: () => OwnedLayout[K]): void {
  Object.defineProperty(layout, key, {
    configurable: true,
    enumerable: true,
    get: () => {
      const value = make();
      Object.defineProperty(layout, key, { value, enumerable: true });
      return value;
    },
  });
}

function openFloorOf({ objects }: ResolvedLevel, { worldObjects }: LayoutContent): (point: TilePoint) => boolean {
  const open = new Set(
    objects.flatMap((placement) => {
      const definition = worldObjects.get(placement.objectId);
      return definition?.opensFloor ? objectFootprintTiles(definition, placement).map(tileKey) : [];
    }),
  );
  return (point) => open.has(tileKey(point));
}

function stacked(definition: ResolvedLevel, layout: OwnedLayout, content: LayoutContent): OwnedLayout {
  const stack = stackOf(content.levels, definition.id);
  if (stack.length < 2) return layout;
  const index = storeyIndexOf(definition);
  const planeAt = (at: number): OwnedLayout => {
    const level = stack[at]!;
    return ownedLayoutOf(level, level.layout, content);
  };
  const owned: OwnedLayout = { interiorAt: interiorMaskOf(layout), ...layout, ...(index === 0 ? {} : { aloft: true, storey: index }) };
  onceAsked(owned, 'above', () => stack.slice(index + 1).map((_, above) => planeAt(index + 1 + above)));
  onceAsked(owned, 'opensAt', () => openFloorOf(definition, content));
  if (index === 0) return owned;
  onceAsked(owned, 'beneath', () => planeAt(index - 1));
  onceAsked(owned, 'fittings', () => fittingsOf(definition, owned, content));
  return owned;
}

export function ownedLayoutOf(definition: ResolvedLevel, layout: TileLayout, content: LayoutContent = GAME_CONTENT): OwnedLayout {
  const known = OWNED.get(layout);
  if (known?.definition === definition) return known.owned;
  const owned = stacked(definition, describeLayout(definition, layout, content), content);
  OWNED.set(layout, { definition, owned });
  return owned;
}

export function hasStructure(layout: TileLayout, region: TileRect): boolean {
  for (let y = region.y; y < region.y + region.height; y++) {
    for (let x = region.x; x < region.x + region.width; x++) {
      if (layout.tileAt({ x, y }) !== 'void') return true;
    }
  }
  return false;
}

export const bandsOf = (region: TileRect): number[] => {
  const bands: number[] = [];
  for (let band = Math.floor(region.y / BAND_ROWS); band <= Math.floor((region.y + region.height - 1) / BAND_ROWS); band++) bands.push(band);
  return bands;
};

function layBuilding(into: BatchSheet, layout: OwnedLayout, tx: number, ty: number): void {
  const kind = layout.tileAt({ x: tx, y: ty });
  if (kind === 'door') layDoorway(into, layout, tx, ty);
  else if (kind === 'glass') layGlass(into, layout, tx, ty);
  else if (isEdge(kind)) layEdge(into, layout, tx, ty);
  else if (isBuildingWall(kind)) layWall(into, layout, tx, ty, { topmost: storeysOver(layout, { x: tx, y: ty }) === 0 });
}

export function planChunkStructure(layout: OwnedLayout, decals: DecalMap, region: TileRect): StructurePlan {
  const lastRow = region.y + region.height;
  const steps: (() => void)[] = [];
  const ground = new GroundBuilder(layout, region);
  let floor: MeshLayers = { solid: null, emissive: null, glass: null };
  for (let row = region.y; row < lastRow; row += STRIP_ROWS) {
    steps.push(() => {
      for (let ty = row; ty < Math.min(lastRow, row + STRIP_ROWS); ty++) ground.row(ty);
    });
  }
  steps.push(() => {
    ground.finish(decals);
    floor = ground.meshes();
  });
  const bands = bandsOf(region).map(() => ({ tiles: [] as TilePoint[], sheet: new BatchSheet() }));
  const buildings: WallBand[] = [];
  const firstBand = Math.floor(region.y / BAND_ROWS);
  for (let ty = region.y; ty < lastRow; ty++) {
    const { tiles, sheet } = bands[Math.floor(ty / BAND_ROWS) - firstBand]!;
    steps.push(() => {
      for (let tx = region.x; tx < region.x + region.width; tx++) {
        layBuilding(sheet, layout, tx, ty);
        if (sheet.close()) tiles.push({ x: tx, y: ty });
      }
    });
  }
  for (const { tiles, sheet } of bands) {
    steps.push(() => {
      buildings.push({ tiles, parts: sheet.parts() });
    });
  }
  const roofPieces: RoofPiece[] = [];
  const roofSheet = new BatchSheet();
  let roofs: RoofBatch | null = null;
  const roofed = roofPlanOf(layout).buildingsIn(region);
  const street = streetUnder(layout);
  const hung = signsIn(street, region, layout.storey ?? 0);
  for (const building of roofed) {
    steps.push(() => {
      layRoof(roofSheet, layout, building, { region, covered: (x, y) => storeysOver(layout, { x, y }) > 0 });
      const box = roofSheet.close();
      if (box) roofPieces.push({ building: building.id, box });
    });
  }
  for (const sign of hung) {
    steps.push(() => {
      layHung(roofSheet, sign, layout.storey ?? 0);
      const box = roofSheet.close();
      if (box) roofPieces.push({ building: roofPlanOf(layout).buildingAt(sign.door)?.id ?? sign.building.id, box });
    });
  }
  if (roofed.length > 0 || hung.length > 0) {
    steps.push(() => {
      if (roofPieces.length > 0) roofs = { pieces: roofPieces, parts: roofSheet.parts() };
    });
  }
  const shellPieces: ShellPiece[] = [];
  const shellSheet = new BatchSheet();
  let shells: ShellBatch | null = null;
  const storeys = layout.aloft ? 0 : (layout.above?.length ?? 0);
  for (let storey = 1; storey <= storeys; storey++) {
    for (const group of shellPlanOf(layout).groupsIn(storey, region)) {
      steps.push(() => {
        layShell(shellSheet, layout, storey, group, region);
        const box = shellSheet.close();
        if (box) shellPieces.push({ group, storey, box });
      });
    }
    for (const sign of signsIn(layout, region, storey)) {
      steps.push(() => {
        layHung(shellSheet, sign, storey);
        const box = shellSheet.close();
        if (box) shellPieces.push({ group: sign.building.id, storey, hung: true, box });
      });
    }
  }
  if (storeys > 0) {
    steps.push(() => {
      if (shellPieces.length > 0) shells = { pieces: shellPieces, parts: shellSheet.parts() };
    });
  }
  return { steps, result: () => ({ floor, buildings, roofs, shells }) };
}

interface PackedLayer {
  readonly geometry: PackedGeometry;
  readonly ranges: BatchLayer['ranges'];
}

export interface PackedBatch {
  readonly count: number;
  readonly layers: Readonly<Record<SurfaceLayer, PackedLayer | null>>;
  readonly shade: PackedLayer | null;
}

const BATCH_LAYERS: readonly SurfaceLayer[] = ['solid', 'emissive', 'glass'];

function packLayer(layer: BatchLayer | null, transfer: Set<ArrayBuffer>): PackedLayer | null {
  const geometry = layer ? packGeometry(layer.geometry, transfer) : null;
  return layer && geometry ? { geometry, ranges: layer.ranges } : null;
}

function unpackLayer(layer: PackedLayer | null): BatchLayer | null {
  const geometry = layer ? unpackGeometry(layer.geometry) : null;
  return layer && geometry ? { geometry, ranges: layer.ranges } : null;
}

function packBatch({ count, layers, shade }: BatchParts, transfer: Set<ArrayBuffer>): PackedBatch {
  const packed = Object.fromEntries(BATCH_LAYERS.map((name) => [name, packLayer(layers[name], transfer)])) as PackedBatch['layers'];
  return { count, layers: packed, shade: packLayer(shade, transfer) };
}

function unpackBatch({ count, layers, shade }: PackedBatch): BatchParts {
  const unpacked = Object.fromEntries(BATCH_LAYERS.map((name) => [name, unpackLayer(layers[name])])) as BatchParts['layers'];
  return { count, layers: unpacked, shade: unpackLayer(shade) };
}

interface PackedBand {
  readonly tiles: readonly TilePoint[];
  readonly parts: PackedBatch;
}

export interface PackedStructure {
  readonly floor: PackedMeshes;
  readonly buildings: readonly PackedBand[];
  readonly roofs: { readonly pieces: readonly RoofPiece[]; readonly parts: PackedBatch } | null;
  readonly shells: { readonly pieces: readonly ShellPiece[]; readonly parts: PackedBatch } | null;
}

export function packStructure(structure: ChunkStructure): { readonly packed: PackedStructure; readonly transfer: ArrayBuffer[] } {
  const transfer = new Set<ArrayBuffer>();
  const packed: PackedStructure = {
    floor: packMeshes(structure.floor, transfer),
    buildings: structure.buildings.map(({ tiles, parts }) => ({ tiles, parts: packBatch(parts, transfer) })),
    roofs: structure.roofs ? { pieces: structure.roofs.pieces, parts: packBatch(structure.roofs.parts, transfer) } : null,
    shells: structure.shells ? { pieces: structure.shells.pieces, parts: packBatch(structure.shells.parts, transfer) } : null,
  };
  return { packed, transfer: [...transfer] };
}

export function unpackStructure(packed: PackedStructure): ChunkStructure {
  return {
    floor: unpackMeshes(packed.floor),
    buildings: packed.buildings.map(({ tiles, parts }) => ({ tiles, parts: unpackBatch(parts) })),
    roofs: packed.roofs ? { pieces: packed.roofs.pieces, parts: unpackBatch(packed.roofs.parts) } : null,
    shells: packed.shells ? { pieces: packed.shells.pieces, parts: unpackBatch(packed.shells.parts) } : null,
  };
}
