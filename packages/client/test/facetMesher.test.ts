import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import type { BufferGeometry } from 'three';
import { zoneOfLevel } from '../src/editor/previewLevel.ts';
import { meshFacets } from '../src/render/voxel/facetMesher.ts';
import { renderStyle, setRenderStyle } from '../src/render/voxel/meshStyle.ts';
import { VOXEL_EMISSIVE, VOXEL_GLASS, VOXEL_SOLID, type VoxelGrid } from '../src/render/voxel/voxelKinds.ts';
import { meshVoxels } from '../src/render/voxel/voxelMesher.ts';
import { VoxelModel } from '../src/render/voxel/voxelModel.ts';
import { ownedLayoutOf, planChunkStructure } from '../src/render/world/chunkStructure.ts';
import { chunkRegion } from '../src/render/world/chunkView.ts';
import { meshFacetGround, type GroundTexels } from '../src/render/world/facetGround.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';
import { ZONE_MESH_ORIGIN, ZONE_VOXEL_SIZE } from '../src/render/world/worldScale.ts';

const options = { voxelSize: 1, origin: [0, 0, 0] as const };

const extent = (geometry: BufferGeometry | null): { readonly min: readonly number[]; readonly max: readonly number[] } => {
  assert.ok(geometry);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  return { min: box.min.toArray(), max: box.max.toArray() };
};

const key = (geometry: BufferGeometry, vertex: number): string => {
  const position = geometry.getAttribute('position');
  return [position.getX(vertex), position.getY(vertex), position.getZ(vertex)].map((value) => value.toFixed(4)).join(',');
};

function openEdges(geometries: readonly BufferGeometry[]): number {
  const edges = new Map<string, number>();
  for (const geometry of geometries) {
    const index = geometry.index!;
    for (let at = 0; at < index.count; at += 3) {
      for (let side = 0; side < 3; side++) {
        const a = key(geometry, index.getX(at + side));
        const b = key(geometry, index.getX(at + ((side + 1) % 3)));
        const edge = a < b ? `${a}|${b}` : `${b}|${a}`;
        edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    }
  }
  return [...edges.values()].filter((count) => count !== 2).length;
}

test('a faceted box keeps its extent, closes and faces outward', () => {
  const model = new VoxelModel().fill(0, 0, 0, 3, 3, 3, 0x808080);
  const meshes = meshFacets(model, model.bounds!, options);
  assert.equal(meshes.emissive, null);
  assert.equal(meshes.glass, null);
  const { min, max } = extent(meshes.solid);
  for (const value of min) assert.ok(Math.abs(value) < 1e-6);
  for (const value of max) assert.ok(Math.abs(value - 4) < 1e-6);
  assert.equal(openEdges([meshes.solid!]), 0);
  const position = meshes.solid!.getAttribute('position');
  const normal = meshes.solid!.getAttribute('normal');
  for (let vertex = 0; vertex < position.count; vertex++) {
    const outward = (position.getX(vertex) - 2) * normal.getX(vertex) + (position.getY(vertex) - 2) * normal.getY(vertex) + (position.getZ(vertex) - 2) * normal.getZ(vertex);
    assert.ok(outward > 0);
  }
});

test('a plate one voxel thick keeps its thickness and a staircase becomes a slope', () => {
  const plate = new VoxelModel().fill(0, 0, 0, 5, 0, 5, 0x808080);
  const { min, max } = extent(meshFacets(plate, plate.bounds!, options).solid);
  assert.ok(Math.abs((max[1] as number) - (min[1] as number) - 1) < 1e-6);
  const stairs = new VoxelModel();
  for (let step = 0; step < 6; step++) stairs.fill(step, 0, 0, step, step, 3, 0x808080);
  const solid = meshFacets(stairs, stairs.bounds!, { ...options, smoothing: 0 }).solid!;
  const normal = solid.getAttribute('normal');
  let sloped = 0;
  for (let vertex = 0; vertex < normal.count; vertex++) if (Math.abs(normal.getX(vertex)) > 0.5 && normal.getY(vertex) > 0.5) sloped++;
  assert.ok(sloped > normal.count / 4);
});

test('glowing and glass voxels mesh into their own layers', () => {
  const model = new VoxelModel().fill(0, 0, 0, 3, 3, 3, 0x808080).fill(1, 4, 1, 2, 4, 2, 0xffcc00, VOXEL_EMISSIVE).fill(4, 0, 0, 4, 3, 3, 0x88ccff, VOXEL_GLASS);
  const meshes = meshFacets(model, model.bounds!, options);
  assert.ok(meshes.solid && meshes.emissive && meshes.glass);
  assert.equal(openEdges([meshes.solid, meshes.emissive]), 0);
});

test('pieces meshed separately join into one closed surface', () => {
  const width = 12;
  const height = 8;
  const depth = 6;
  const kinds = new Uint8Array(width * height * depth);
  const colors = new Uint32Array(width * height * depth);
  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      const top = 2 + Math.round(3 * Math.sin(x / 3) ** 2);
      for (let y = 0; y < top; y++) {
        kinds[(y * depth + z) * width + x] = VOXEL_SOLID;
        colors[(y * depth + z) * width + x] = 0x6a8f3a;
      }
    }
  }
  const grid: VoxelGrid = { kinds, colors, width, height, depth, originX: 0, originZ: 0 };
  const whole = meshFacets(grid, { min: [0, 0, 0], max: [width, height, depth] }, options).solid!;
  const left = meshFacets(grid, { min: [0, 0, 0], max: [6, height, depth] }, options).solid!;
  const right = meshFacets(grid, { min: [6, 0, 0], max: [width, height, depth] }, options).solid!;
  assert.equal(left.index!.count + right.index!.count, whole.index!.count);
  assert.equal(openEdges([left, right]), 0);
});

const triangles = (geometry: BufferGeometry): string[] => {
  const index = geometry.index!;
  const color = geometry.getAttribute('color');
  const found: string[] = [];
  for (let at = 0; at < index.count; at += 3) {
    const corners = [0, 1, 2].map((side) => {
      const vertex = index.getX(at + side);
      return `${key(geometry, vertex)}:${[color.getX(vertex), color.getY(vertex), color.getZ(vertex)].map((value) => value.toFixed(4)).join(',')}`;
    });
    found.push(corners.sort().join('|'));
  }
  return found.sort();
};

test('a sparse model meshed in blocks matches meshing its whole volume', () => {
  const model = new VoxelModel();
  for (let tuft = 0; tuft < 40; tuft++) {
    const x = (tuft * 37) % 300;
    const z = (tuft * 53) % 280;
    model.fill(x, 0, z, x + (tuft % 3), 1 + (tuft % 4), z + 1, tuft % 2 === 0 ? 0x5a8a3a : 0x6b9a4a);
  }
  model.fill(60, 0, 60, 75, 12, 70, (x, y, z) => ((x + y + z) % 3 === 0 ? 0x808080 : 0x868686)).fill(66, 13, 64, 68, 13, 66, 0xffcc00, VOXEL_EMISSIVE).fill(76, 0, 60, 76, 10, 70, 0x88ccff, VOXEL_GLASS);
  const cells = model.cells().flatMap(({ x, y, z }) => [x, y, z]);
  const whole = meshFacets(model, model.bounds!, options);
  const wholeTriangles = { solid: triangles(whole.solid!), emissive: triangles(whole.emissive!), glass: triangles(whole.glass!) };
  const tiled = meshFacets(model, model.bounds!, options, cells);
  assert.deepEqual({ solid: triangles(tiled.solid!), emissive: triangles(tiled.emissive!), glass: triangles(tiled.glass!) }, wholeTriangles);
  assert.equal(openEdges([tiled.solid!, tiled.emissive!]), 0);
});

test('faces even out small colour noise but keep a contrasting stripe', () => {
  const model = new VoxelModel().fill(0, 0, 0, 7, 2, 7, (x, _y, z) => ((x + z) % 2 === 0 ? 0x808080 : 0x8a8a8a)).fill(3, 2, 0, 3, 2, 7, 0xff2020);
  const solid = meshFacets(model, model.bounds!, options).solid!;
  const position = solid.getAttribute('position');
  const color = solid.getAttribute('color');
  let reds = 0;
  let lowest = Infinity;
  let highest = -Infinity;
  for (let vertex = 0; vertex < position.count; vertex++) {
    if (Math.abs(position.getY(vertex) - 3) > 1e-6) continue;
    const red = color.getX(vertex);
    const green = color.getY(vertex);
    if (red > green * 3) {
      reds++;
      continue;
    }
    lowest = Math.min(lowest, green);
    highest = Math.max(highest, green);
  }
  assert.ok(reds > 0);
  assert.ok(highest - lowest < 0.03);
});

test('the voxel mesher hands every request to the faceted mesher in the low-poly style', () => {
  const model = new VoxelModel().fill(0, 0, 0, 2, 4, 2, 0x808080);
  const faceted = meshFacets(model, model.bounds!, options).solid!.index!.count;
  const voxel = meshVoxels(model, model.bounds!, options).solid!.index!.count;
  assert.equal(renderStyle(), 'voxel');
  setRenderStyle('lowpoly');
  try {
    assert.equal(meshVoxels(model, model.bounds!, options).solid!.index!.count, faceted);
    assert.equal(model.mesh(1).solid!.index!.count, faceted);
  } finally {
    setRenderStyle('voxel');
  }
  assert.equal(meshVoxels(model, model.bounds!, options).solid!.index!.count, voxel);
});

test('faceted ground is a textured height field that slopes between steps', () => {
  const width = 32;
  const depth = 32;
  const height = 12;
  const kinds = new Uint8Array(width * height * depth);
  const colors = new Uint32Array(width * height * depth);
  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      const top = x < 16 ? 3 : 7;
      for (let y = 0; y < top; y++) {
        kinds[(y * depth + z) * width + x] = VOXEL_SOLID;
        colors[(y * depth + z) * width + x] = x < 16 ? 0x4a7a2a : 0x9a9a90;
      }
    }
  }
  const texels: GroundTexels = { data: new Uint8Array(16 * 16 * 4), width: 16, height: 16, originX: 8, originZ: 8 };
  const geometry = meshFacetGround({ kinds, colors, width, height, depth, originX: 0, originZ: 0 }, { x: 1, y: 1, width: 2, height: 2 }, texels, () => true);
  assert.ok(geometry);
  assert.equal(geometry.getAttribute('position').count, 32 * 3);
  const normal = geometry.getAttribute('normal');
  const position = geometry.getAttribute('position');
  let tilted = 0;
  for (let vertex = 0; vertex < normal.count; vertex++) {
    assert.ok(normal.getY(vertex) > 0);
    if (normal.getY(vertex) < 0.999) tilted++;
    const y = position.getY(vertex);
    assert.ok(y >= ZONE_MESH_ORIGIN[1] + 3 * ZONE_VOXEL_SIZE - 1e-6 && y <= ZONE_MESH_ORIGIN[1] + 7 * ZONE_VOXEL_SIZE + 1e-6);
  }
  assert.ok(tilted > 0);
  const uv = geometry.getAttribute('uv');
  for (let vertex = 0; vertex < uv.count; vertex++) assert.ok(uv.getX(vertex) >= 0 && uv.getX(vertex) <= 1 && uv.getY(vertex) >= 0 && uv.getY(vertex) <= 1);
  assert.deepEqual([...texels.data.slice(0, 4)], [0x4a, 0x7a, 0x2a, 255]);
  assert.deepEqual([...texels.data.slice((16 * 16 - 1) * 4)], [0x9a, 0x9a, 0x90, 255]);
});

test('a low-poly chunk draws its floor as textured ground and still meshes its walls', () => {
  const level = FIXTURE_CONTENT.levels.get('fx-wilds');
  assert.ok(level);
  const zone = zoneOfLevel(FIXTURE_CONTENT, level);
  const region = chunkRegion({ cx: 1, cy: 0 }, zone);
  assert.ok(region);
  setRenderStyle('lowpoly');
  try {
    const plan = planChunkStructure(ownedLayoutOf(zone.definition, zone.layout), decalsForLevel(zone.definition), region);
    for (const step of plan.steps) step();
    const structure = plan.result();
    assert.ok(structure.tops);
    assert.equal(structure.tops.width, region.width * 8);
    const [floor] = structure.floors;
    assert.ok(floor?.tops);
    assert.equal(floor.meshes.solid, null);
    assert.ok(structure.walls.some((band) => band.parts.count > 0));
    assert.ok([...structure.tops.data].some((value, at) => at % 4 === 3 && value === 255));
  } finally {
    setRenderStyle('voxel');
  }
});
