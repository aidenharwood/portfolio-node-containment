import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TileKindId, TilePoint } from '@containment/shared';
import { buildTileVolume } from '../src/render/world/levelVoxels.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { FLOOR_LAYERS, TILE_RESOLUTION, ZONE_VOLUME_HEIGHT } from '../src/render/world/worldScale.ts';
import { VOXEL_EMPTY } from '../src/render/voxel/voxelKinds.ts';

const R = TILE_RESOLUTION;

const layoutOf = (rows: readonly (readonly TileKindId[])[], heights: readonly (readonly number[])[] = [], owned: (point: TilePoint) => boolean = () => true): OwnedLayout => ({
  width: rows[0]?.length ?? 0,
  height: rows.length,
  tileAt: ({ x, y }) => rows[y]?.[x] ?? 'void',
  heightAt: ({ x, y }) => heights[y]?.[x] ?? 0,
  ownerAt: (point) => (rows[point.y]?.[point.x] && owned(point) ? 'district' : undefined),
});

const tileVoxels = (layout: OwnedLayout, tile: TilePoint): string => {
  const volume = buildTileVolume(layout, { x: tile.x, y: tile.y, width: 1, height: 1 });
  const voxels: string[] = [];
  for (let vy = 0; vy < ZONE_VOLUME_HEIGHT; vy++) {
    for (let lz = 0; lz < R; lz++) {
      for (let lx = 0; lx < R; lx++) {
        const vx = tile.x * R + lx;
        const vz = tile.y * R + lz;
        voxels.push(`${volume.kindAt(vx, vy, vz)}:${volume.colorAt(vx, vy, vz)}`);
      }
    }
  }
  return voxels.join(',');
};

const besideEast = (kind: TileKindId, east: TileKindId, eastOwned: boolean): OwnedLayout =>
  layoutOf(
    [
      ['grass', kind, 'void'],
      ['grass', kind, east],
      ['grass', kind, 'void'],
    ],
    [],
    (point) => eastOwned || point.x < 2,
  );

for (const kind of ['fence', 'brick', 'barrier', 'rock'] as const) {
  test(`a ${kind} tile beside land water no district owns is drawn as it was beside void`, () => {
    const centre = { x: 1, y: 1 };
    assert.equal(tileVoxels(besideEast(kind, 'water', false), centre), tileVoxels(besideEast(kind, 'void', false), centre));
  });
}

const woodOf = (size: number): OwnedLayout =>
  layoutOf(Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x): TileKindId => (x === 0 || y === 0 || x === size - 1 || y === size - 1 ? 'grass' : 'trees'))));

const layerCount = (volume: ReturnType<typeof buildTileVolume>, tile: TilePoint, vy: number): number => {
  let count = 0;
  for (let lz = 0; lz < R; lz++) for (let lx = 0; lx < R; lx++) if (volume.kindAt(tile.x * R + lx, vy, tile.y * R + lz) !== VOXEL_EMPTY) count++;
  return count;
};

const canopyTop = (volume: ReturnType<typeof buildTileVolume>, tile: TilePoint): number => {
  for (let vy = ZONE_VOLUME_HEIGHT - 1; vy >= FLOOR_LAYERS; vy--) if (layerCount(volume, tile, vy) > 0) return vy - FLOOR_LAYERS + 1;
  return 0;
};

test('a wood grows to uneven heights, with lower trees in its clearings', () => {
  const size = 12;
  const layout = woodOf(size);
  const volume = buildTileVolume(layout, { x: 0, y: 0, width: size, height: size });
  const tops: number[] = [];
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) tops.push(canopyTop(volume, { x, y }));
  assert.ok(new Set(tops).size >= 4, 'canopy heights ' + [...new Set(tops)].join(' '));
  assert.ok(tops.every((top) => top >= 7 && top <= 16), 'canopy heights ' + tops.join(' '));
  assert.ok(tops.filter((top) => top >= 12).length >= tops.length * 0.7);
  assert.ok(tops.some((top) => top < 12));
});

test('trees on the edge of a wood lift their crowns to show their trunks', () => {
  const size = 8;
  const layout = woodOf(size);
  const volume = buildTileVolume(layout, { x: 0, y: 0, width: size, height: size });
  for (let index = 1; index < size - 1; index++) {
    for (const tile of [{ x: index, y: 1 }, { x: index, y: size - 2 }, { x: 1, y: index }, { x: size - 2, y: index }]) {
      assert.equal(layerCount(volume, tile, FLOOR_LAYERS + 3), 1, 'only the trunk stands at chest height at ' + tile.x + ',' + tile.y);
    }
  }
});
