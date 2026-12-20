import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MathUtils, Vector3, type BufferGeometry } from 'three';
import { CameraRig, RETRO_CAMERA } from '../src/render/cameraRig.ts';
import { nightOf } from '../src/render/sceneLook.ts';
import { airShapeFor, fogAt } from '../src/render/sky/air.ts';
import { setRenderStyle } from '../src/render/voxel/meshStyle.ts';
import { VOXEL_SOLID, type VoxelGrid } from '../src/render/voxel/voxelKinds.ts';
import { meshVoxels } from '../src/render/voxel/voxelMesher.ts';
import { VoxelModel } from '../src/render/voxel/voxelModel.ts';
import { meshTileGround, type GroundTexels } from '../src/render/world/facetGround.ts';
import { TILE_RESOLUTION, ZONE_MESH_ORIGIN, ZONE_VOXEL_SIZE } from '../src/render/world/worldScale.ts';
import { RETRO_ROWS, retroPixelRatio } from '../src/state/gameSettings.ts';

const R = TILE_RESOLUTION;
const TILES = 5;

function groundOf(topAt: (tx: number, ty: number) => number, colorAt: (tx: number, ty: number) => number): VoxelGrid {
  const width = TILES * R;
  const depth = TILES * R;
  const height = 12;
  const kinds = new Uint8Array(width * height * depth);
  const colors = new Uint32Array(width * height * depth);
  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      const tx = Math.floor(x / R);
      const ty = Math.floor(z / R);
      for (let y = 0; y < topAt(tx, ty); y++) {
        kinds[(y * depth + z) * width + x] = VOXEL_SOLID;
        colors[(y * depth + z) * width + x] = colorAt(tx, ty);
      }
    }
  }
  return { kinds, colors, width, height, depth, originX: 0, originZ: 0 };
}

const strip = { x: 1, y: 1, width: 3, height: 3 };
const texelsFor = (): GroundTexels => ({ data: new Uint8Array(3 * R * 3 * R * 4), width: 3 * R, height: 3 * R, originX: R, originZ: R });
const heightOf = (voxels: number): number => ZONE_MESH_ORIGIN[1] + voxels * ZONE_VOXEL_SIZE;
const texelAt = (texels: GroundTexels, fx: number, fz: number): readonly number[] => [...texels.data.slice(((fz - texels.originZ) * texels.width + fx - texels.originX) * 4, ((fz - texels.originZ) * texels.width + fx - texels.originX) * 4 + 3)];

function faces(geometry: BufferGeometry | null): { readonly walls: number; readonly tops: number[] } {
  assert.ok(geometry);
  const normal = geometry.getAttribute('normal');
  const position = geometry.getAttribute('position');
  const tops: number[] = [];
  let walls = 0;
  for (let vertex = 0; vertex < normal.count; vertex++) {
    if (Math.abs(normal.getY(vertex)) < 1e-6) walls++;
    else tops.push(position.getY(vertex));
  }
  return { walls, tops };
}

test('a sunken pool among built tiles keeps flat floors and straight walls in retro ground', () => {
  const pool = (tx: number, ty: number): boolean => tx === 2 && ty === 2;
  const texels = texelsFor();
  const geometry = meshTileGround(groundOf((tx, ty) => (pool(tx, ty) ? 2 : 6), (tx, ty) => (pool(tx, ty) ? 0x2a5a7a : 0x8a6a4a)), strip, texels, () => false);
  const { walls, tops } = faces(geometry);
  assert.equal(walls, 4 * 2 * 2 * 3);
  for (const y of tops) assert.ok(Math.abs(y - heightOf(2)) < 1e-6 || Math.abs(y - heightOf(6)) < 1e-6);
  assert.deepEqual(texelAt(texels, 2 * R, 2 * R), [0x2a, 0x5a, 0x7a]);
  assert.deepEqual(texelAt(texels, 2 * R - 1, 2 * R), [0x8a, 0x6a, 0x4a]);
});

test('natural retro ground rolls smoothly between tile corners, with no walls and no slopes cut into steps', () => {
  const texels = texelsFor();
  const { walls, tops } = faces(meshTileGround(groundOf((tx) => (tx < 2 ? 3 : 7), () => 0x406020), strip, texels, () => true));
  assert.equal(walls, 0);
  assert.ok(tops.some((y) => y > heightOf(3) + 1e-6 && y < heightOf(7) - 1e-6));
});

test('retro ground smooths speckle away but keeps painted patches crisp, shaded softly between tile corners', () => {
  const width = TILES * R;
  const grid = groundOf(() => 4, () => 0);
  for (let z = 0; z < width; z++) {
    for (let x = 0; x < width; x++) {
      const patch = x >= 2 * R + 3;
      const speckle = (x + z) % 2 === 0 ? 8 : -8;
      for (let y = 0; y < 4; y++) grid.colors[(y * width + z) * width + x] = patch ? 0x8a5a2a : ((0x50 + speckle) << 16) | ((0x80 + speckle) << 8) | (0x30 + speckle);
    }
  }
  const texels = texelsFor();
  meshTileGround(grid, strip, texels, () => true);
  const row = 2 * R + R / 2;
  const grass = Array.from({ length: R }, (_, step) => texelAt(texels, R + 2 + step, row)[1]!);
  assert.ok(Math.max(...grass) - Math.min(...grass) < 8);
  const edge = 2 * R + 3;
  assert.ok(Math.abs(texelAt(texels, edge - 1, row)[0]! - 0x50) < 0x50 * 0.08);
  assert.ok(Math.abs(texelAt(texels, edge, row)[0]! - 0x8a) < 0x8a * 0.08);
  const shades = new Set(Array.from({ length: 3 * R }, (_, step) => texelAt(texels, edge + 0, R + step)[0]!));
  assert.ok(shades.size > 3);
});

test('retro pixels stay whole and land near the classic view height', () => {
  assert.equal(retroPixelRatio(RETRO_ROWS), 1);
  assert.equal(retroPixelRatio(200), 1);
  assert.equal(retroPixelRatio(760), 1 / 2);
  assert.equal(retroPixelRatio(1080), 1 / 3);
  for (const height of [500, 760, 900, 1080, 1440]) assert.ok(Math.abs(height * retroPixelRatio(height) - RETRO_ROWS) <= RETRO_ROWS / 2);
});

test('the retro camera is narrower and keeps its pitch between a low and a high classic angle', () => {
  const rig = new CameraRig(RETRO_CAMERA);
  assert.equal(rig.camera.fov, RETRO_CAMERA.fov);
  rig.follow(new Vector3(10, 1, 10));
  const pitchOf = (): number => {
    for (let frame = 0; frame < 240; frame++) rig.update(1 / 30);
    const offset = rig.camera.position.clone().sub(rig.focusPoint);
    return MathUtils.radToDeg(Math.asin(offset.y / offset.length()));
  };
  rig.orbit(0, -3);
  assert.ok(Math.abs(pitchOf() - 22.5) < 0.05);
  rig.orbit(0, 5);
  assert.ok(Math.abs(pitchOf() - 67.5) < 0.05);
});

test('retro fog leaves the near view clear and only closes in toward the edge of view', () => {
  const ambience = { darkness: 0.18, daylight: 1, haze: 1 };
  const air = airShapeFor(ambience, nightOf(ambience.darkness), 160, undefined, 0.55);
  assert.equal(fogAt(80, air).aerial, 0);
  assert.ok(fogAt(150, air).aerial > 0.97);
});

test('retro models are lit by face angle alone, with no darkened corners', () => {
  const model = new VoxelModel().fill(0, 0, 0, 3, 1, 3, 0x808080).fill(1, 1, 1, 1, 1, 1, 0x808080);
  const shades = (): Set<string> => {
    const colors = meshVoxels(model, model.bounds!, { voxelSize: 1, origin: [0, 0, 0] }).solid!.getAttribute('color');
    return new Set(Array.from({ length: colors.count }, (_, at) => colors.getX(at).toFixed(4)));
  };
  assert.ok(shades().size > 1);
  setRenderStyle('retro');
  try {
    assert.equal(shades().size, 1);
  } finally {
    setRenderStyle('voxel');
  }
});
