import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, type RegionId, type TileKindId, type TilePoint, type TileRect } from '@containment/shared';
import type { BufferGeometry } from 'three';
import { TEXTURE } from '../src/lowpoly/surfaces.ts';
import { cityLook } from '../src/render/world/cityGround.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';
import { buildFloorScatter } from '../src/render/world/floorScatter.ts';
import { BED_DEPTH, groundAt } from '../src/render/world/ground.ts';
import { groundTint, hardLook, landAt, naturalColour } from '../src/render/world/groundLooks.ts';
import { buildGround } from '../src/render/world/groundMesh.ts';
import { LAND_PALETTES, landPaletteOf } from '../src/render/world/landPalette.ts';
import { LiquidSurface, WATER_PALETTE } from '../src/render/world/liquidSurface.ts';
import type { OwnedLayout } from '../src/render/world/ownedLayout.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';

type Point = readonly [number, number, number];

interface Triangle {
  readonly corners: readonly [Point, Point, Point];
  readonly normals: readonly [Point, Point, Point];
  readonly layer: number;
}

const layoutOf = (rows: readonly (readonly TileKindId[])[], heights: readonly (readonly number[])[] = [], owned: (point: TilePoint) => boolean = () => true): OwnedLayout => ({
  width: rows[0]?.length ?? 0,
  height: rows.length,
  tileAt: ({ x, y }) => rows[y]?.[x] ?? 'void',
  heightAt: ({ x, y }) => heights[y]?.[x] ?? 0,
  ownerAt: (point) => (rows[point.y]?.[point.x] && owned(point) ? 'district' : undefined),
});

const whole = (layout: OwnedLayout): TileRect => ({ x: 0, y: 0, width: layout.width, height: layout.height });

function trianglesOf(geometry: BufferGeometry | null): Triangle[] {
  if (!geometry) return [];
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const texels = geometry.getAttribute('lowpolyTexel');
  const index = geometry.index?.array ?? [];
  const pointOf = (at: number): Point => [positions.getX(at), positions.getY(at), positions.getZ(at)];
  const normalOf = (at: number): Point => [normals.getX(at), normals.getY(at), normals.getZ(at)];
  return Array.from({ length: index.length / 3 }, (_, triangle) => {
    const [a, b, c] = [0, 1, 2].map((corner) => index[triangle * 3 + corner] as number) as [number, number, number];
    return { corners: [pointOf(a), pointOf(b), pointOf(c)], normals: [normalOf(a), normalOf(b), normalOf(c)], layer: texels.getZ(a) };
  });
}

const cross = ([a, b, c]: readonly [Point, Point, Point]): Point => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
};

function heightsUnder(triangles: readonly Triangle[], x: number, z: number): number[] {
  const found: number[] = [];
  for (const { corners } of triangles) {
    const [a, b, c] = corners;
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(area) < 1e-9) continue;
    const s = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
    const t = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
    if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
    found.push(a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1]));
  }
  return found;
}

const REGIONS: readonly (readonly [string, number, number])[] = [
  ['floodline', 64, 32],
  ['floodline', 0, 0],
  ['overworld', 448, 640],
  ['overworld', 192, 736],
  ['overworld', 416, 672],
  ['kestrel-b1', 0, 0],
  ['stillwater', 0, 0],
  ['c4-sleep', 0, 0],
];

const drawnRegion = (id: string, x: number, y: number, width = 32, height = 32) => {
  const level = GAME_CONTENT.levels.get(id);
  assert.ok(level, id);
  const layout = ownedLayoutOf(level, level.scene);
  const region = { x, y, width: Math.min(width, layout.width - x), height: Math.min(height, layout.height - y) };
  return { level, layout, region, meshes: buildGround(layout, region, decalsForLevel(level)) };
};

for (const [id, x, y] of REGIONS) {
  test(`the ground of ${id} at ${x},${y} faces outwards everywhere and stays light`, () => {
    const { region, meshes } = drawnRegion(id, x, y);
    let count = 0;
    for (const geometry of [meshes.solid, meshes.emissive, meshes.glass]) {
      for (const { corners, normals } of trianglesOf(geometry)) {
        count++;
        const facing = cross(corners);
        assert.ok(facing.every(Number.isFinite));
        const against = normals.reduce((sum, normal) => sum + normal[0] * facing[0] + normal[1] * facing[1] + normal[2] * facing[2], 0);
        assert.ok(against >= -1e-9, `a face at ${corners[0].map((value) => value.toFixed(2)).join(',')} is inside out`);
      }
    }
    assert.ok(count > 200 && count < region.width * region.height * 14, String(count));
  });
}

test('neighbouring chunks agree about the ground along the edge they share', () => {
  const west = drawnRegion('overworld', 416, 672).meshes.solid;
  const east = drawnRegion('overworld', 448, 672).meshes.solid;
  const edge = (geometry: BufferGeometry | null): Map<string, string> => {
    assert.ok(geometry);
    const [positions, normals, colours, texels] = ['position', 'normal', 'color', 'lowpolyTexel'].map((name) => geometry.getAttribute(name));
    const found = new Map<string, string>();
    for (let at = 0; at < positions!.count; at++) {
      if (positions!.getX(at) !== 447.5 || texels!.getZ(at) !== -2 || normals!.getY(at) < 0.5) continue;
      found.set(positions!.getZ(at).toFixed(3), [positions!.getY(at), normals!.getX(at), normals!.getZ(at), colours!.getX(at), colours!.getY(at), colours!.getZ(at)].map((value) => value.toFixed(4)).join(' '));
    }
    return found;
  };
  const [ours, theirs] = [edge(west), edge(east)];
  const shared = [...ours.keys()].filter((key) => theirs.has(key));
  assert.ok(shared.length >= 20, String(shared.length));
  const agreed = shared.filter((key) => ours.get(key) === theirs.get(key)).length;
  assert.ok(agreed / shared.length > 0.9, `${agreed} of ${shared.length}`);
});

const gentleRun = (): OwnedLayout => {
  const width = 20;
  const rows = Array.from({ length: 5 }, () => Array.from({ length: width }, (): TileKindId => 'grass'));
  return layoutOf(rows, rows.map(() => Array.from({ length: width }, (_, x) => 1 + Math.floor(x / 4))));
};

test('ground under a point stands on the drawn ground', () => {
  const layout = gentleRun();
  const drawn = trianglesOf(buildGround(layout, whole(layout)).solid);
  for (let x = 1.03; x < 18.5; x += 0.37) {
    for (const z of [1.52, 2.07, 2.94]) {
      const heights = heightsUnder(drawn, x, z);
      assert.ok(heights.some((height) => Math.abs(height - groundAt(layout, x, z)) < 1e-5), `${x.toFixed(2)},${z}: ${heights} beside ${groundAt(layout, x, z)}`);
    }
  }
});

test('a gentle run of one step every four tiles climbs evenly instead of in treads and ramps', () => {
  const layout = gentleRun();
  let previous = groundAt(layout, 3, 2);
  let flat = 0;
  for (let x = 3.125; x < 16; x += 0.125) {
    const height = groundAt(layout, x, 2);
    assert.ok(height >= previous - 1e-9 && height - previous < STEP_HEIGHT / 4, `${previous} to ${height} at ${x}`);
    flat = height - previous < 1e-6 ? flat + 0.125 : 0;
    assert.ok(flat <= 1.5, `flat for ${flat} tiles at ${x}`);
    previous = height;
  }
});

test('natural ground one step below its neighbour climbs to meet it, and built floors beside a rise stay level', () => {
  const heights = Array.from({ length: 3 }, () => [1, 1, 2, 2]);
  const lawn = layoutOf(Array.from({ length: 3 }, (): TileKindId[] => ['grass', 'grass', 'grass', 'grass']), heights);
  assert.ok(Math.abs(groundAt(lawn, 1.499, 1) - groundAt(lawn, 1.501, 1)) < 0.01);
  assert.ok(groundAt(lawn, 0, 1) < groundAt(lawn, 1.5, 1) && groundAt(lawn, 1.5, 1) < groundAt(lawn, 3, 1));
  const paved = layoutOf(Array.from({ length: 3 }, (): TileKindId[] => ['grass', 'paving', 'paving', 'grass']), heights);
  for (const u of [-0.45, 0, 0.45]) {
    assert.equal(groundAt(paved, 1 + u, 1), STEP_HEIGHT);
    assert.equal(groundAt(paved, 2 + u, 1), STEP_HEIGHT * 2);
  }
});

test('a raised bank stands on earth that reaches the bed of the lower water beside it', () => {
  const rows: TileKindId[][] = [
    ['water', 'water', 'water'],
    ['water', 'paving', 'water'],
    ['water', 'water', 'water'],
  ];
  const layout = layoutOf(rows, [[1, 1, 1], [1, 3, 1], [1, 1, 1]], (point) => point.x === 1 && point.y === 1);
  const faces = trianglesOf(buildGround(layout, { x: 1, y: 1, width: 1, height: 1 }).solid).filter(({ normals }) => normals[0][1] === 0);
  const lowest = Math.min(...faces.flatMap(({ corners }) => corners.map((corner) => corner[1])));
  assert.ok(Math.abs(lowest - (STEP_HEIGHT - BED_DEPTH)) < 1e-6, String(lowest));
  for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) assert.ok(faces.some(({ normals }) => normals[0][0] === nx && normals[0][2] === nz), `${nx},${nz}`);
});

test('banks dip under the water beside them and the water laps over them', () => {
  const layout = layoutOf(Array.from({ length: 5 }, (): TileKindId[] => ['grass', 'grass', 'grass', 'water', 'water']));
  const level = WATER_PALETTE.level;
  assert.ok(groundAt(layout, 2.49, 2) < level);
  assert.equal(groundAt(layout, 1, 2), 0);
  const surface = LiquidSurface.build(layout, 'water', whole(layout), WATER_PALETTE);
  assert.ok(surface);
  const positions = surface.mesh.geometry.getAttribute('position');
  const depths = surface.mesh.geometry.getAttribute('depth');
  let west = Infinity;
  for (let at = 0; at < positions.count; at++) {
    assert.ok(Math.abs(positions.getY(at) - level) < 1e-6);
    west = Math.min(west, positions.getX(at));
    if (positions.getX(at) < 2.5) assert.equal(depths.getX(at), 0);
  }
  assert.equal(west, 2);
  surface.dispose();
});

const raisedAt = (layout: OwnedLayout, tile: TilePoint): number => {
  const faces = trianglesOf(buildGround(layout, { x: tile.x, y: tile.y, width: 1, height: 1 }).solid);
  return Math.max(...faces.flatMap(({ corners }) => corners.map((corner) => corner[1])));
};

test('paving carries a raised kerb along a road and along its own water, and none beside water no district owns', () => {
  const beside = (other: TileKindId, owned = true): OwnedLayout => layoutOf(Array.from({ length: 3 }, (): TileKindId[] => ['paving', 'paving', other]), [], (point) => owned || point.x < 2);
  const centre = { x: 1, y: 1 };
  assert.ok(raisedAt(beside('asphalt'), centre) >= 0.1);
  assert.ok(raisedAt(beside('water'), centre) >= 0.1);
  assert.equal(raisedAt(beside('water', false), centre), 0);
  assert.equal(raisedAt(beside('paving'), centre), 0);
});

test('a kerb that turns a corner is closed inside and out', () => {
  const rows: TileKindId[][] = [
    ['asphalt', 'asphalt', 'asphalt', 'asphalt'],
    ['asphalt', 'paving', 'paving', 'asphalt'],
    ['asphalt', 'paving', 'asphalt', 'asphalt'],
    ['asphalt', 'asphalt', 'asphalt', 'asphalt'],
  ];
  const drawn = trianglesOf(buildGround(layoutOf(rows), { x: 0, y: 0, width: 4, height: 4 }).solid);
  for (const [x, z] of [[0.55, 0.55], [2.45, 0.55], [0.55, 2.45], [1.45, 1.45]] as const) {
    assert.ok(heightsUnder(drawn, x, z).some((height) => height > 0.05), `${x},${z}`);
  }
});

test('the two rails of a track keep their height above the ground, up and down its slopes', () => {
  const rows: TileKindId[][] = Array.from({ length: 2 }, () => Array.from({ length: 12 }, (): TileKindId => 'track'));
  const layout = layoutOf(rows, rows.map((row) => row.map((_, x) => (x < 6 ? 0 : 1))));
  const drawn = trianglesOf(buildGround(layout, whole(layout)).solid);
  for (let x = 1; x < 11; x += 0.5) {
    for (const z of [-0.12, 1.12]) assert.ok(heightsUnder(drawn, x, z).some((height) => Math.abs(height - groundAt(layout, x, z) - 0.13) < 0.02), `${x},${z}`);
    assert.ok(heightsUnder(drawn, x, 0.5).every((height) => height - groundAt(layout, x, 0.5) < 0.1), `between the rails at ${x}`);
  }
});

test('the city streets, the spill and the works each use their own floors, and leave their water open', () => {
  const city = GAME_CONTENT.levels.get('floodline');
  const works = GAME_CONTENT.levels.get('stillwater');
  assert.ok(city && works);
  const streets = ownedLayoutOf(city, city.scene);
  const quay = cityLook(streets, 'asphalt', 90, 44);
  const spill = cityLook(streets, 'asphalt', 10, 44);
  assert.equal(quay?.layer, TEXTURE.road);
  assert.notEqual(quay?.hex, spill?.hex);
  assert.equal(cityLook(ownedLayoutOf(works, works.scene), 'plating', 26, 11)?.layer, TEXTURE.deck);
  assert.equal(cityLook(layoutOf([['asphalt']]), 'asphalt', 0, 0), null);
  const { layout, meshes } = drawnRegion('floodline', 32, 32);
  const lit = trianglesOf(meshes.emissive);
  assert.ok(lit.length > 20);
  for (const { corners } of [...trianglesOf(meshes.solid), ...lit]) {
    const middle = corners.reduce((sum, corner) => [sum[0] + corner[0] / 3, sum[1] + corner[1] / 3, sum[2] + corner[2] / 3] as const, [0, 0, 0] as Point);
    if (layout.tileAt({ x: Math.round(middle[0]), y: Math.round(middle[2]) }) !== 'water') continue;
    const inside = Math.max(Math.abs(middle[0] - Math.round(middle[0])), Math.abs(middle[2] - Math.round(middle[2]))) < 0.3;
    if (inside) assert.ok(middle[1] < layout.heightAt({ x: Math.round(middle[0]), y: Math.round(middle[2]) }) * STEP_HEIGHT - 0.1, middle.join(','));
  }
});

const channels = (hex: number): readonly [number, number, number] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const luma = (hex: number): number => {
  const [red, green, blue] = channels(hex);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const deviation = (values: readonly number[]): number => {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
};

const openCountry = (regionAt: (point: TilePoint) => RegionId | undefined): OwnedLayout => ({ width: 4096, height: 4096, tileAt: () => 'grass', heightAt: () => 0, regionAt });

const lawnAt = (layout: OwnedLayout, x: number, y: number): number => naturalColour('grass', landAt(layout, x, y), x, y, 0, 0);

test('grass varies from place to place in every region', () => {
  for (const region of [undefined, ...Object.keys(LAND_PALETTES)] as (RegionId | undefined)[]) {
    const layout = openCountry(() => region);
    const tones = Array.from({ length: 64 }, (_, index) => luma(lawnAt(layout, 200 + (index % 8) * 5, 300 + Math.floor(index / 8) * 5)));
    assert.ok(deviation(tones) >= 4, `${region ?? 'default'}: ${deviation(tones).toFixed(2)}`);
  }
});

test('Kestrel lawns and Harrow meadows keep their own greens and blend where they meet', () => {
  const mean = (region: RegionId): readonly [number, number, number] => {
    const layout = openCountry(() => region);
    const colours = Array.from({ length: 100 }, (_, index) => channels(lawnAt(layout, 200 + (index % 10) * 3, 300 + Math.floor(index / 10) * 3)));
    return [0, 1, 2].map((channel) => colours.reduce((sum, colour) => sum + (colour[channel] as number), 0) / colours.length) as unknown as readonly [number, number, number];
  };
  const [kestrel, harrow] = [mean('kestrel-reach'), mean('harrow-terraces')];
  assert.ok(Math.hypot(...kestrel.map((value, channel) => value - (harrow[channel] as number))) >= 15, `${kestrel} beside ${harrow}`);
  const border = openCountry(({ x }) => (x < 312 ? 'kestrel-reach' : 'harrow-terraces'));
  const warmth = Array.from({ length: 24 }, (_, index) => {
    const [red, green] = channels(lawnAt(border, 300 + index, 301));
    return red - green;
  });
  for (let index = 1; index < warmth.length; index++) assert.ok(Math.abs((warmth[index] as number) - (warmth[index - 1] as number)) < 8, warmth.join(' '));
  assert.ok((warmth.at(-1) as number) - (warmth[0] as number) > 8, warmth.join(' '));
});

test('the Glass Steppe lays basalt and glass where farmland lays furrows', () => {
  const steppe = landPaletteOf('glass-steppe');
  const look = hardLook('soil', steppe, 40, 40);
  assert.equal(look.layer, TEXTURE.basalt);
  const [red, , blue] = channels(look.hex);
  assert.ok(blue > red, 'steppe ground leans violet');
  const patch = (region: RegionId): OwnedLayout => ({ width: 48, height: 48, tileAt: () => 'soil', heightAt: () => 0, regionAt: () => region });
  const glints = trianglesOf(buildGround(patch('glass-steppe'), { x: 8, y: 8, width: 32, height: 32 }).emissive).length;
  assert.ok(glints > 0 && glints < 32 * 32 * 0.2, String(glints));
  assert.equal(buildGround(patch('harrow-terraces'), { x: 8, y: 8, width: 32, height: 32 }).emissive, null);
});

test('far ground and placeholders take a colour for every kind of floor', () => {
  for (const kind of ['grass', 'dirt', 'gravel', 'soil', 'trees', 'water', 'coolant', 'asphalt', 'paving', 'plating', 'track', 'hazard'] as const) {
    const tint = groundTint(kind, landPaletteOf('harrow-terraces'));
    assert.ok(Number.isInteger(tint) && tint > 0 && tint <= 0xffffff, kind);
  }
});

test('litter lies on the ground, off the tiles that are taken', () => {
  const layout = gentleRun();
  const taken = (tile: TilePoint): boolean => tile.x >= 10;
  const litter = buildFloorScatter(layout, whole(layout), taken).solid;
  assert.ok(litter);
  const positions = litter.getAttribute('position');
  assert.ok(positions.count > 30);
  for (let at = 0; at < positions.count; at++) {
    const [x, y, z] = [positions.getX(at), positions.getY(at), positions.getZ(at)];
    assert.ok(x < 10, String(x));
    assert.ok(y - groundAt(layout, x, z) > -0.12 && y - groundAt(layout, x, z) < 0.6, `${x},${y},${z}`);
  }
  const bare = buildFloorScatter(layout, whole(layout), () => true);
  assert.equal(bare.solid, null);
});

test('a floor stops at the hole a stairway leaves in it, and lies closed everywhere else', () => {
  const room = Array.from({ length: 5 }, () => Array.from({ length: 6 }, (): TileKindId => 'boards'));
  const open = ({ x, y }: TilePoint): boolean => (x === 2 || x === 3) && y >= 1 && y <= 3;
  const layout: OwnedLayout = { ...layoutOf(room), aloft: true, storey: 1, opensAt: open };
  const triangles = trianglesOf(buildGround(layout, whole(layout)).solid);
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 6; x++) {
      for (const [dx, dy] of [[0, 0], [0.4, 0.4], [-0.4, 0.4], [-0.4, -0.4]] as const) {
        assert.equal(heightsUnder(triangles, x + dx, y + dy).length > 0, !open({ x, y }), `the floor at ${x + dx},${y + dy}`);
      }
    }
  }
});
