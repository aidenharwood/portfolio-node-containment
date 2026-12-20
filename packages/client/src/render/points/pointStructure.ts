import type { TilePoint, TileRect } from '@containment/shared';
import { surveyVoxels, type SurveySink, type VoxelMeshes } from '../voxel/voxelMesher.ts';
import { mergeBatch, type BatchParts } from '../world/fadeBatch.ts';
import { chunkCanvas, isWallTile, packBatch, unpackBatch, STRIP_ROWS, type DecalMap, type PackedBatch } from '../world/chunkStructure.ts';
import { tileBase, type OwnedLayout } from '../world/levelVoxels.ts';
import { paintRoof, roofPlanOf, type RoofBox } from '../world/roofs.ts';
import { towerShellAt } from '../world/towerMassing.ts';
import { TILE_RESOLUTION, ZONE_MESH_ORIGIN, ZONE_VOXEL_SIZE } from '../world/worldScale.ts';
import { buildPointSet, FLAG_CAST, FLAG_FADE, NodeBuffer, PointCollector, type PointSet } from './pointBricks.ts';

export interface PointRoof {
  readonly building: number;
  readonly box: RoofBox;
  readonly set: PointSet;
}

export interface PointShells {
  readonly tiles: readonly TilePoint[];
  readonly parts: BatchParts;
}

export interface PointStructure {
  readonly nodes: Uint32Array<ArrayBuffer>;
  readonly rows: number;
  readonly main: PointSet;
  readonly wallTiles: readonly TilePoint[];
  readonly roofs: readonly PointRoof[];
  readonly shells: PointShells | null;
}

export interface PackedPoints extends Omit<PointStructure, 'shells'> {
  readonly shells: { readonly tiles: readonly TilePoint[]; readonly parts: PackedBatch } | null;
}

export interface PointPlan {
  readonly steps: readonly (() => void)[];
  readonly result: () => PointStructure;
}

const sinkInto = (collector: PointCollector, flags: number, lift = 0): SurveySink => (x, y, z, kind, color, faces, occluders) => collector.add(x, y + lift, z, kind, color, faces, occluders, flags);

const worldBox = (box: readonly number[]): RoofBox => [
  ZONE_MESH_ORIGIN[0] + box[0]! * ZONE_VOXEL_SIZE,
  ZONE_MESH_ORIGIN[1] + box[1]! * ZONE_VOXEL_SIZE,
  ZONE_MESH_ORIGIN[2] + box[2]! * ZONE_VOXEL_SIZE,
  ZONE_MESH_ORIGIN[0] + box[3]! * ZONE_VOXEL_SIZE,
  ZONE_MESH_ORIGIN[1] + box[4]! * ZONE_VOXEL_SIZE,
  ZONE_MESH_ORIGIN[2] + box[5]! * ZONE_VOXEL_SIZE,
];

export function planChunkPoints(layout: OwnedLayout, decals: DecalMap, region: TileRect): PointPlan {
  const canvas = chunkCanvas(layout, decals, region);
  const R = TILE_RESOLUTION;
  const lastRow = region.y + region.height;
  const main = new PointCollector();
  const wallTiles: TilePoint[] = [];
  const shellTiles: TilePoint[] = [];
  const shellPieces: VoxelMeshes[] = [];
  const roofs: { readonly building: number; readonly box: RoofBox; readonly collector: PointCollector }[] = [];
  const steps: (() => void)[] = [...canvas.paint];
  const groundSink = sinkInto(main, 0);
  const wallSink = sinkInto(main, FLAG_CAST | FLAG_FADE);
  for (let row = region.y; row < lastRow; row += STRIP_ROWS) {
    const strip = { x: region.x, y: row, width: region.width, height: Math.min(STRIP_ROWS, lastRow - row) };
    steps.push(() => surveyVoxels(canvas.ground, canvas.floorClip, { clipBounds: canvas.floorClip, skipDown: true }, groundSink, canvas.groundCells(strip)));
  }
  for (let ty = region.y; ty < lastRow; ty++) {
    steps.push(() => {
      for (let tx = region.x; tx < region.x + region.width; tx++) {
        if (!isWallTile(layout, tx, ty)) continue;
        const bounds = canvas.wallBounds(tx, ty);
        const rock = layout.tileAt({ x: tx, y: ty }) === 'rock' ? canvas.rocks() : null;
        const before = main.size;
        if (rock) surveyVoxels(rock.source, bounds, {}, wallSink, rock.shell(tx, ty, tileBase(layout, tx, ty), canvas.groundBottom));
        else surveyVoxels(canvas.volume, bounds, {}, wallSink);
        if (main.size > before) wallTiles.push({ x: tx, y: ty });
        const shell = rock ? null : towerShellAt(layout, tx, ty);
        if (shell && (shell.solid || shell.emissive || shell.glass)) {
          shellTiles.push({ x: tx, y: ty });
          shellPieces.push(shell);
        }
      }
    });
  }
  for (const building of roofPlanOf(layout).buildingsIn(region)) {
    steps.push(() => {
      const { volume, floor } = paintRoof(layout, building);
      const left = Math.max(building.bounds.x, region.x);
      const right = Math.min(building.bounds.x + building.bounds.width, region.x + region.width);
      const near = Math.max(building.bounds.y, region.y);
      const far = Math.min(building.bounds.y + building.bounds.height, lastRow);
      const collector = new PointCollector();
      surveyVoxels(volume, { min: [left * R, 0, near * R], max: [right * R, volume.height, far * R] }, { skipDown: true }, sinkInto(collector, FLAG_CAST, floor));
      const box = collector.bounds();
      if (box) roofs.push({ building: building.id, box: worldBox(box), collector });
    });
  }
  let built: PointStructure | null = null;
  steps.push(() => {
    const nodes = new NodeBuffer();
    const mainSet = buildPointSet(main, nodes);
    const roofSets = roofs.map(({ building, box, collector }) => ({ building, box, set: buildPointSet(collector, nodes) }));
    const { data, rows } = nodes.texels();
    built = {
      nodes: data,
      rows,
      main: mainSet,
      wallTiles,
      roofs: roofSets,
      shells: shellPieces.length > 0 ? { tiles: shellTiles, parts: mergeBatch(shellPieces) } : null,
    };
  });
  return {
    steps,
    result: () => {
      if (!built) throw new Error('The point plan has steps left to run.');
      return built;
    },
  };
}

export function packPoints(points: PointStructure): { readonly packed: PackedPoints; readonly transfer: ArrayBuffer[] } {
  const transfer = new Set<ArrayBuffer>([points.nodes.buffer, points.main.bricks.buffer, ...points.roofs.map((roof) => roof.set.bricks.buffer)]);
  const shells = points.shells ? { tiles: points.shells.tiles, parts: packBatch(points.shells.parts, transfer) } : null;
  return { packed: { ...points, shells }, transfer: [...transfer] };
}

export function unpackPoints(packed: PackedPoints): PointStructure {
  return { ...packed, shells: packed.shells ? { tiles: packed.shells.tiles, parts: unpackBatch(packed.shells.parts) } : null };
}
