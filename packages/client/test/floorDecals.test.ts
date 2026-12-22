import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decalIndex, type FloorDecal, type FloorDecalPattern, type TileRect } from '@containment/shared';
import type { BufferGeometry } from 'three';
import { decalBlocksScatter } from '../src/render/world/floorDecals.ts';
import { buildGround } from '../src/render/world/groundMesh.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import './support/cache.ts';

const SIZE = 16;
const FLOOR: OwnedLayout = { width: SIZE, height: SIZE, tileAt: ({ x, y }) => (x >= 0 && y >= 0 && x < SIZE && y < SIZE ? 'terrazzo' : 'void'), heightAt: () => 0 };
const ALL: TileRect = { x: 0, y: 0, width: SIZE, height: SIZE };
const AT = { x: 4, y: 5 };

const cover = (geometry: BufferGeometry | null, above: number, visit?: (x: number, z: number) => void): number => {
  if (!geometry) return 0;
  const positions = geometry.getAttribute('position');
  const index = geometry.index?.array ?? [];
  let area = 0;
  for (let at = 0; at < index.length; at += 3) {
    const [a, b, c] = [index[at] as number, index[at + 1] as number, index[at + 2] as number];
    if (positions.getY(a) < above) continue;
    const size = ((positions.getX(b) - positions.getX(a)) * (positions.getZ(c) - positions.getZ(a)) - (positions.getX(c) - positions.getX(a)) * (positions.getZ(b) - positions.getZ(a))) / 2;
    area += Math.abs(size);
    for (const corner of [a, b, c]) visit?.(positions.getX(corner), positions.getZ(corner));
  }
  return area;
};

const draw = (decal: FloorDecal, region: TileRect = ALL) => {
  const meshes = buildGround(FLOOR, region, decalIndex([decal]));
  const inside = (x: number, z: number): void => {
    const { rect } = decal;
    assert.ok(x > rect.x - 0.95 && x < rect.x + rect.width - 0.05 && z > rect.y - 0.95 && z < rect.y + rect.height - 0.05, `${decal.kind} strays to ${x},${z}`);
  };
  return { paint: cover(meshes.solid, 0.004, inside), glow: cover(meshes.emissive, 0.004, inside), film: cover(meshes.glass, 0.004) };
};

const rect = (width: number, height: number): TileRect => ({ ...AT, width, height });

test('every kind of floor decal draws something on its own tiles', () => {
  const kinds: FloorDecal['kind'][] = ['inlay', 'mosaic', 'rug', 'runner', 'lane-paint', 'hazard-paint', 'lane-line', 'stencil', 'scorch', 'water-stain', 'wear', 'cracks', 'moss', 'salt-crust', 'alien-vein'];
  for (const kind of kinds) {
    const { paint, glow, film } = draw({ kind, rect: rect(3, 4) });
    assert.ok(paint + glow + film > 0.02, kind);
  }
});

test('a decal that spans two chunks is drawn once, by the chunk that holds its first tile', () => {
  const decal: FloorDecal = { kind: 'inlay', rect: rect(6, 2) };
  assert.ok(Math.abs(draw(decal, { x: 0, y: 0, width: 8, height: SIZE }).paint - 12) < 1e-6);
  assert.equal(draw(decal, { x: 8, y: 0, width: 8, height: SIZE }).paint, 0);
});

test('a border leaves the middle bare, and a solid fill covers its rectangle', () => {
  assert.ok(Math.abs(draw({ kind: 'lane-paint', rect: rect(4, 3) }).paint - 12) < 1e-6);
  const border = draw({ kind: 'lane-paint', rect: rect(4, 3), pattern: 'border' }).paint;
  assert.ok(border > 2 && border < 6, String(border));
});

test('floor stencils paint a shape and leave bare floor round it', () => {
  for (const pattern of ['solid', 'border', 'compass', 'stripe', 'checker'] as const satisfies readonly FloorDecalPattern[]) {
    const painted = draw({ kind: 'stencil', rect: rect(4, 2), pattern }).paint / 8;
    assert.ok(painted > 0.04, `${pattern} paints almost nothing: ${painted}`);
    assert.ok(painted < 0.6, `${pattern} paints the whole strip: ${painted}`);
  }
});

test('a lane line runs thin and dashed down the middle of its strip', () => {
  const meshes = buildGround(FLOOR, ALL, decalIndex([{ kind: 'lane-line', rect: rect(2, 8) }]));
  const middle = AT.x + 0.5;
  const area = cover(meshes.solid, 0.004, (x) => assert.ok(Math.abs(x - middle) < 0.1, String(x)));
  assert.ok(Math.abs(area - 4 * 0.14) < 0.01, String(area));
});

test('alien veins glow, stains only tint the floor under them', () => {
  assert.ok(draw({ kind: 'alien-vein', rect: rect(4, 4) }).glow > 0.05);
  const stain = draw({ kind: 'water-stain', rect: rect(3, 2) });
  assert.equal(stain.paint + stain.glow, 0);
  assert.ok(stain.film > 1);
});

test('rugs and inlays keep litter off, worn paint does not', () => {
  const cells = (kind: FloorDecal['kind']) => decalIndex([{ kind, rect: rect(1, 1) }]).get(`${AT.x},${AT.y}`);
  assert.equal(decalBlocksScatter(cells('rug')), true);
  assert.equal(decalBlocksScatter(cells('lane-paint')), false);
  assert.equal(decalBlocksScatter(undefined), false);
});
