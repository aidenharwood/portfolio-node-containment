import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIXTURE_CONTENT } from '@containment/shared/fixtures';
import { Color } from 'three';
import { zoneOfLevel } from '../src/editor/previewLevel.ts';
import { DenseVolume } from '../src/render/voxel/denseVolume.ts';
import { VOXEL_EMISSIVE, VOXEL_GLASS } from '../src/render/voxel/voxelKinds.ts';
import { AMBIENT_OCCLUSION, EDGE_LIFT, meshVoxels, SURVEY_FACES, surveyVoxels } from '../src/render/voxel/voxelMesher.ts';
import { BRICK_LEVELS, BRICK_SIZE, brickCount, BRICK_STRIDE, buildPointSet, FLAG_CAST, FLAG_FADE, INNER_KIND_SHIFT, INNER_POINTER_SHIFT, LEAF_FACE_SHIFT, LEAF_FLAG_SHIFT, LEAF_KIND_SHIFT, NodeBuffer, NODE_ROW, PASS_EMISSIVE, PASS_FADE, PASS_GLASS, PASS_SOLID, passBox, PointCollector, type PointSet } from '../src/render/points/pointBricks.ts';
import { packPoints, planChunkPoints, unpackPoints } from '../src/render/points/pointStructure.ts';
import { proxyGeometry } from '../src/render/points/pointChunk.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { chunkRegion } from '../src/render/world/chunkView.ts';
import { decalsForLevel } from '../src/render/world/floorDecals.ts';

interface Hit {
  readonly cell: readonly [number, number, number];
  readonly face: number;
  readonly head: number;
  readonly tail: number;
  readonly at: readonly [number, number, number];
}

const popcount = (bits: number): number => {
  let count = 0;
  for (let rest = bits; rest > 0; rest &= rest - 1) count++;
  return count;
};

const NUDGE = 1 / 1024;

type Hidden = (x: number, y: number, z: number) => boolean;

function trace(words: Uint32Array, set: PointSet, origin: readonly number[], direction: readonly number[], kinds = 7, hidden: Hidden = () => false): Hit | null {
  let best: Hit | null = null;
  let bestT = Infinity;
  for (let brick = 0; brick < brickCount(set); brick++) {
    const record = brick * BRICK_STRIDE;
    const root = set.bricks[record]!;
    const corner = [set.bricks[record + 1]!, set.bricks[record + 2]!, set.bricks[record + 3]!];
    for (const pass of [PASS_SOLID, PASS_EMISSIVE, PASS_GLASS]) {
      if (!(kinds & (1 << pass))) continue;
      const box = passBox(set, brick, pass);
      if (!box) continue;
      const found = traceBrick(words, root, corner, box, origin, direction, 1 << pass, hidden);
      if (found && found.t < bestT) {
        bestT = found.t;
        best = found.hit;
      }
    }
  }
  return best;
}

function traceBrick(words: Uint32Array, root: number, brick: readonly number[], box: readonly number[], start: readonly number[], direction: readonly number[], kinds: number, hidden: Hidden): { readonly t: number; readonly hit: Hit } | null {
  const node = (index: number): [number, number] => [words[index * 2]!, words[index * 2 + 1]!];
  const origin = [0, 1, 2].map((axis) => start[axis]! - brick[axis]!);
  const dir = direction.map((value) => (Math.abs(value) < 1e-6 ? (value < 0 ? -1e-6 : 1e-6) : value));
  const inv = dir.map((value) => 1 / value);
  const entryOf = (cell: readonly number[]): number => {
    const enter = [0, 1, 2].map((index) => (cell[index]! + (dir[index]! > 0 ? 0 : 1) - origin[index]!) * inv[index]!);
    const first = Math.max(...enter);
    if (first < 0) return 0;
    return enter.reduce((entry, value, index) => (value >= first - 1.5 * NUDGE ? entry | (1 << (index * 2 + (dir[index]! > 0 ? 1 : 0))) : entry), 0);
  };
  const boxMin = [0, 1, 2].map((axis) => box[axis]! - brick[axis]!);
  const boxMax = [0, 1, 2].map((axis) => box[axis + 3]! - brick[axis]!);
  const near = [0, 1, 2].map((axis) => Math.min((boxMin[axis]! - origin[axis]!) * inv[axis]!, (boxMax[axis]! - origin[axis]!) * inv[axis]!));
  const far = [0, 1, 2].map((axis) => Math.max((boxMin[axis]! - origin[axis]!) * inv[axis]!, (boxMax[axis]! - origin[axis]!) * inv[axis]!));
  let t = Math.max(...near);
  const leave = Math.min(...far);
  let axis = near.indexOf(t);
  if (t <= 0) return null;
  if (t >= leave) return null;
  const p = origin.map((value, index) => value + dir[index]! * (t + NUDGE));
  p[axis] = dir[axis]! > 0 ? boxMin[axis]! + NUDGE : boxMax[axis]! - NUDGE;
  const stack = [root];
  let depth = 0;
  let size = BRICK_SIZE;
  let cellMin = [0, 0, 0];
  for (let searched = 0; searched < 1024; searched++) {
    let current = node(stack[depth]!);
    let emptyMin = cellMin;
    let emptySize = size;
    for (;;) {
      if (depth === BRICK_LEVELS) {
        const shown = entryOf(cellMin) & (current[0] >>> LEAF_FACE_SHIFT);
        if (shown && !(shown & (3 << (axis * 2)))) axis = shown & 3 ? 0 : shown & 12 ? 1 : 2;
        const at = origin.map((value, index) => value + dir[index]! * t + brick[index]!) as [number, number, number];
        return { t, hit: { cell: [cellMin[0]! + brick[0]!, cellMin[1]! + brick[1]!, cellMin[2]! + brick[2]!], face: axis * 2 + (dir[axis]! > 0 ? 1 : 0), head: current[0], tail: current[1], at } };
      }
      const half = size / 2;
      const side = [0, 1, 2].map((index) => (p[index]! >= cellMin[index]! + half ? 1 : 0));
      const octant = side[0]! | (side[1]! << 1) | (side[2]! << 2);
      const childMin = cellMin.map((value, index) => value + side[index]! * half);
      const mask = current[0] & 255;
      emptyMin = childMin;
      emptySize = half;
      if (!(mask & (1 << octant))) break;
      const childIndex = root + (current[0] >>> INNER_POINTER_SHIFT) + popcount(mask & ((1 << octant) - 1));
      const child = node(childIndex);
      if (depth + 1 === BRICK_LEVELS) {
        const kind = (child[0] >>> LEAF_KIND_SHIFT) & 3;
        if (!(kinds & (1 << (kind - 1)))) break;
        if (hidden(childMin[0]! + brick[0]!, childMin[1]! + brick[1]!, childMin[2]! + brick[2]!)) break;
        const entry = entryOf(childMin);
        if (!entry) break;
        if ((child[1] >>> LEAF_FLAG_SHIFT) & FLAG_FADE && !(((child[0] >>> LEAF_FACE_SHIFT) & 63) & entry)) break;
      } else if (!(((child[0] >>> INNER_KIND_SHIFT) & 7) & kinds)) {
        break;
      }
      depth++;
      stack[depth] = childIndex;
      size = half;
      cellMin = childMin;
      current = child;
    }
    const across = [0, 1, 2].map((index) => (emptyMin[index]! + (dir[index]! > 0 ? emptySize : 0) - origin[index]!) * inv[index]!);
    const next = Math.min(...across);
    axis = across.indexOf(next);
    t = Math.max(t, next);
    if (t >= leave) return null;
    for (let index = 0; index < 3; index++) p[index] = origin[index]! + dir[index]! * (t + NUDGE);
    p[axis] = dir[axis]! > 0 ? emptyMin[axis]! + emptySize + NUDGE : emptyMin[axis]! - NUDGE;
    if (p[axis]! < boxMin[axis]! || p[axis]! >= boxMax[axis]!) return null;
    for (let index = 0; index < 3; index++) p[index] = Math.min(Math.max(p[index]!, boxMin[index]!), boxMax[index]! - NUDGE);
    while (depth > 0 && !p.every((value, index) => value >= cellMin[index]! && value < cellMin[index]! + size)) {
      depth--;
      size *= 2;
      cellMin = cellMin.map((value) => Math.floor(value / size) * size);
    }
  }
  return null;
}

function cornerShade(face: number, occluders: number, corner: number): number {
  const probes = SURVEY_FACES[face]!.probes.slice(corner * 5, corner * 5 + 5).map((bit) => (occluders >>> bit) & 1);
  const [edgeU, edgeV, sideU, sideV, diagonal] = probes as [number, number, number, number, number];
  const level = sideU && sideV ? 0 : 3 - (sideU + sideV + diagonal);
  return AMBIENT_OCCLUSION[level]! * (edgeU && edgeV ? 1 : EDGE_LIFT);
}

function collect(volume: DenseVolume, flags = 0): PointCollector {
  const collector = new PointCollector();
  surveyVoxels(volume, { min: [0, 0, 0], max: [volume.width, volume.height, volume.depth] }, {}, (x, y, z, kind, color, faces, occluders) => collector.add(x, y, z, kind, color, faces, occluders, flags));
  return collector;
}

function stairs(): DenseVolume {
  const volume = new DenseVolume(12, 8, 12);
  for (let x = 0; x < 12; x++) {
    for (let z = 0; z < 12; z++) {
      const height = 1 + (x > 5 ? 2 : 0) + (z > 7 ? 1 : 0);
      for (let y = 0; y < height; y++) volume.set(x, y, z, ((x * 20) << 16) | ((y * 30) << 8) | (z * 20));
    }
  }
  volume.set(3, 1, 3, 0xffcc00, VOXEL_EMISSIVE);
  volume.set(9, 3, 2, 0x88ccff, VOXEL_GLASS);
  return volume;
}

test('a straight-down search lands on the top voxel of every column, through its top face', () => {
  const volume = stairs();
  const nodes = new NodeBuffer();
  const set = buildPointSet(collect(volume), nodes);
  const { data } = nodes.texels();
  for (let x = 0; x < 12; x++) {
    for (let z = 0; z < 12; z++) {
      let top = volume.height - 1;
      while (top >= 0 && volume.kindAt(x, top, z) === 0) top--;
      const hit = trace(data, set, [x + 0.37, 20, z + 0.61], [0, -1, 0]);
      assert.ok(hit, `column ${x},${z}`);
      assert.deepEqual(hit.cell, [x, top, z], `column ${x},${z}`);
      assert.equal(hit.face, 2);
      assert.equal(hit.head & 0xffffff, volume.colorAt(x, top, z));
      assert.equal((hit.head >>> LEAF_KIND_SHIFT) & 3, volume.kindAt(x, top, z));
    }
  }
});

test('slanted searches find the first exposed voxel along the ray', () => {
  const volume = stairs();
  const nodes = new NodeBuffer();
  const set = buildPointSet(collect(volume), nodes);
  const { data } = nodes.texels();
  const walk = (origin: readonly number[], dir: readonly number[]): string[] => {
    const cell = origin.map(Math.floor);
    const accepted: string[] = [];
    let t = 0;
    for (let steps = 0; steps < 200; steps++) {
      const next = [0, 1, 2].map((axis) => (cell[axis]! + (dir[axis]! > 0 ? 1 : 0) - origin[axis]!) / dir[axis]!);
      const leave = Math.min(...next);
      const axis = next.indexOf(leave);
      if (volume.kindAt(cell[0]!, cell[1]!, cell[2]!) !== 0) {
        accepted.push(cell.join(','));
        if (leave - t >= 1 / 32) return accepted;
      }
      cell[axis]! += dir[axis]! > 0 ? 1 : -1;
      t = leave;
    }
    return accepted;
  };
  let checked = 0;
  for (let step = 0; step < 600; step++) {
    const yaw = step * 0.7131;
    const pitch = -0.15 - (step % 13) * 0.09;
    const dir = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)];
    const origin = [6.137 - dir[0]! * 25, 4.21 - dir[1]! * 25, 5.893 - dir[2]! * 25];
    const accepted = walk(origin, dir);
    const hit = trace(data, set, origin, dir);
    if (accepted.length === 0) {
      assert.equal(hit, null, `ray ${step}`);
      continue;
    }
    assert.ok(hit, `ray ${step}`);
    assert.ok(accepted.includes(hit.cell.join(',')), `ray ${step}: ${hit.cell.join(',')} not in ${accepted.join(' ')}`);
    checked++;
  }
  assert.ok(checked > 400, String(checked));
});

test('a faded cut leaves the rest of a wall as hollow as its mesh, while unflagged voxels show from any side', () => {
  const volume = new DenseVolume(8, 4, 8);
  for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) for (let z = 2; z < 6; z++) volume.set(x, y, z, 0x667788);
  const nodes = new NodeBuffer();
  const set = buildPointSet(collect(volume, FLAG_FADE), nodes);
  const ground = buildPointSet(collect(volume), nodes);
  const { data } = nodes.texels();
  const cut: Hidden = (x) => x >= 4;
  const across = [-1, -0.05, 0.02];
  const crossSection = trace(data, ground, [12, 1.5, 3.3], across, 7, cut);
  assert.ok(crossSection);
  assert.ok(crossSection.cell[0] < 4, crossSection.cell.join(','));
  const whole = trace(data, set, [12, 1.5, 3.3], across);
  assert.ok(whole);
  assert.deepEqual(whole.cell, [7, 1, 3]);
  assert.equal(whole.face, 0);
  assert.equal(trace(data, set, [12, 1.5, 3.3], across, 7, cut), null);
  const front = trace(data, set, [2.4, 1.6, -6], [0, -0.02, 1], 7, cut);
  assert.ok(front);
  assert.deepEqual(front.cell, [2, 1, 2]);
  assert.equal(front.face, 5);
  const edge = trace(data, set, [6, 6, 3.3], [-1, -1, 0].map((value) => value / Math.SQRT2), 7, cut);
  assert.ok(edge);
  assert.deepEqual(edge.cell, [3, 3, 3]);
  assert.equal(edge.face, 2);
});

test('a face shades its corners exactly like the mesher colours its vertices', () => {
  const volume = stairs();
  const collector = collect(volume);
  const meshes = meshVoxels(volume, { min: [0, 0, 0], max: [12, 8, 12] }, { voxelSize: 1, origin: [0, 0, 0] });
  const geometry = meshes.solid!;
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const colors = geometry.getAttribute('color');
  const lookup = new Map<string, number>();
  for (let at = 0; at < collector.size; at++) lookup.set(`${collector.xs[at]},${collector.ys[at]},${collector.zs[at]}`, at);
  const linear = new Color();
  let compared = 0;
  for (let vertex = 0; vertex < positions.count; vertex += 4) {
    const normal = [normals.getX(vertex), normals.getY(vertex), normals.getZ(vertex)];
    const axis = normal.findIndex((value) => value !== 0);
    const face = axis * 2 + (normal[axis]! > 0 ? 0 : 1);
    const centre = [0, 1, 2].map((index) => {
      let sum = 0;
      for (let corner = 0; corner < 4; corner++) sum += [positions.getX, positions.getY, positions.getZ][index]!.call(positions, vertex + corner);
      return Math.floor(sum / 4 - normal[index]! * 0.5);
    });
    const at = lookup.get(centre.join(','));
    assert.ok(at !== undefined, centre.join(','));
    assert.ok((collector.heads[at]! >>> LEAF_FACE_SHIFT) & (1 << face), `face ${face} at ${centre.join(',')}`);
    linear.setHex(collector.heads[at]! & 0xffffff);
    for (let corner = 0; corner < 4; corner++) {
      const shade = cornerShade(face, collector.tails[at]!, corner);
      const expected = linear.r * shade;
      assert.ok(Math.abs(colors.getX(vertex + corner) - expected) < 1e-5, `corner ${corner} of face ${face} at ${centre.join(',')}: ${colors.getX(vertex + corner)} vs ${expected}`);
    }
    compared++;
  }
  assert.ok(compared > 100, String(compared));
});

test('inner nodes summarise the kinds and flags below them', () => {
  const volume = stairs();
  const nodes = new NodeBuffer();
  const set = buildPointSet(collect(volume, FLAG_CAST | FLAG_FADE), nodes);
  const root = nodes.head(set.bricks[0]!);
  assert.equal((root >>> INNER_KIND_SHIFT) & 7, 7);
  assert.equal(passBox(set, 0, PASS_EMISSIVE)?.join(','), '3,1,3,4,2,4');
  assert.equal(passBox(set, 0, PASS_GLASS)?.join(','), '9,3,2,10,4,3');
  assert.ok(passBox(set, 0, PASS_FADE));
  const geometry = proxyGeometry(set, PASS_SOLID);
  assert.ok(geometry);
  assert.equal(geometry.getAttribute('position').count, 8);
  assert.equal(geometry.index?.count, 36);
});

test('a chunk turns into point bricks, wall tiles and roofs that survive the trip from a worker', () => {
  const level = FIXTURE_CONTENT.levels.get('fx-wilds');
  assert.ok(level);
  const wilds = zoneOfLevel(FIXTURE_CONTENT, level);
  const region = chunkRegion({ cx: 1, cy: 0 }, wilds);
  assert.ok(region);
  const plan = planChunkPoints(ownedLayoutOf(wilds.definition, wilds.layout), decalsForLevel(wilds.definition), region);
  for (const step of plan.steps) step();
  const points = plan.result();
  assert.ok(brickCount(points.main) > 0);
  assert.equal(points.nodes.length % (NODE_ROW * 2), 0);
  assert.equal(points.nodes.length / (NODE_ROW * 2), points.rows);
  const { packed, transfer } = packPoints(points);
  assert.ok(transfer.includes(points.nodes.buffer));
  const back = unpackPoints(structuredClone(packed));
  assert.equal(brickCount(back.main), brickCount(points.main));
  assert.deepEqual(back.wallTiles, points.wallTiles);
  const wallFlagged = (set: PointSet): boolean => {
    for (let brick = 0; brick < brickCount(set); brick++) if (passBox(set, brick, PASS_FADE)) return true;
    return false;
  };
  assert.equal(wallFlagged(points.main), points.wallTiles.length > 0);
  for (let brick = 0; brick < brickCount(points.main); brick++) {
    const record = brick * BRICK_STRIDE;
    for (let axis = 0; axis < 3; axis++) assert.equal(points.main.bricks[record + 1 + axis]! % BRICK_SIZE, 0);
  }
});
