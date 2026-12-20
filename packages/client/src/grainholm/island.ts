import { buildMicroSet, microNode, type MicroSet } from './microAssets.ts';
import { fbm2, hash2 } from './noise.ts';
import { altarStone, boulder, broadleafTree, bush, flowerPatch, monolith, pineTree, ruinedArch, type PropDefinition } from './props.ts';
import { buildShape, MATERIALS, shifted, solidShape, type Shape } from './shapes.ts';
import { capKey, capShape, GROUND_COLOURS, type CapCorners, type GroundMaterial } from './terrainCaps.ts';
import { EMPTY, INTERIOR, MATERIAL_SHIFT, packColour, UP_NORMAL, VoxelDag } from './voxelDag.ts';

export const ROOT_SIZE = 512;
export const MAX_DEPTH = 20;
export const BLOCK_SIZE = 4;
export const BLOCK_DEPTH = 7;
export const CAP_LEVELS = 5;
export const WATER_LEVEL = 16;
export const TEXTURE_WIDTH = 2048;
export const POINT_COUNT_DEPTH = 19;

const GRID = ROOT_SIZE / BLOCK_SIZE;
const CORNERS = GRID + 1;
const ISLAND_CENTRE_X = 256;
const ISLAND_CENTRE_Z = 262;
const SEA_FLOOR = 8;

export interface Spawn {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

export interface IslandStats {
  readonly uniqueNodes: number;
  readonly texels: number;
  readonly bytes: number;
  readonly capVariants: number;
  readonly propPieces: number;
  readonly instances: number;
  readonly buildMs: number;
  readonly pointsAtMillimetre: number;
}

export interface Island {
  readonly words: Uint32Array;
  readonly texels: number;
  readonly root: number;
  readonly rootSize: number;
  readonly maxDepth: number;
  readonly water: number;
  readonly seaFloor: number;
  readonly spawn: Spawn;
  readonly stats: IslandStats;
}

export type BuildProgress = (fraction: number, stage: string) => void;

interface Point {
  readonly x: number;
  readonly z: number;
}

interface Clearing extends Point {
  readonly inner: number;
  readonly outer: number;
  readonly height: number;
}

export interface IslandPlan {
  readonly corners: Int16Array;
  readonly materials: readonly GroundMaterial[];
  readonly henge: Clearing;
  readonly arch: Clearing;
  readonly spawn: Point;
  readonly path: readonly Point[];
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function rawHeight(x: number, z: number): number {
  const warpX = (fbm2(x * 0.004, z * 0.004, 3, 3) - 0.5) * 0.6;
  const warpZ = (fbm2(x * 0.004 + 17, z * 0.004, 3, 4) - 0.5) * 0.6;
  const r = Math.hypot((x - ISLAND_CENTRE_X) / 180 + warpX, (z - ISLAND_CENTRE_Z) / 180 + warpZ);
  const coast = 1 - smoothstep(0.42, 1.0, r);
  const hills = fbm2(x * 0.011, z * 0.011, 5, 7);
  const ridge = 1 - Math.abs(fbm2(x * 0.007, z * 0.007, 4, 9) * 2 - 1);
  const summit = Math.exp(-r * r * 5);
  return 5 + coast * (12 + hills * 20 + ridge * 9 + summit * 16);
}

function flattened(height: number, x: number, z: number, clearing: Clearing): number {
  const weight = 1 - smoothstep(clearing.inner, clearing.outer, Math.hypot(x - clearing.x, z - clearing.z));
  return height + (clearing.height - height) * weight;
}

function distanceToPath(x: number, z: number, path: readonly Point[]): number {
  let best = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)));
    best = Math.min(best, Math.hypot(x - a.x - abx * t, z - a.z - abz * t));
  }
  return best;
}

function seaBedded(height: number): number {
  const shore = WATER_LEVEL - 1;
  if (height >= shore) return Math.round(height);
  return Math.max(SEA_FLOOR, 2 * Math.round((shore - (shore - height) * 0.5) / 2));
}

function beachSouthOf(arch: Clearing, heightAt: (x: number, z: number) => number): number {
  let z = arch.z + arch.inner;
  while (z < arch.z + 80 && heightAt(arch.x + 2, z + 1) > WATER_LEVEL + 1.2) z += 1;
  return z;
}

function steepestWalk(arch: Clearing, heightAt: (x: number, z: number) => number): number {
  let steepest = 0;
  let previous = heightAt(arch.x + 2, arch.z);
  for (let z = arch.z + 2; z <= arch.z + 80; z += 2) {
    const height = heightAt(arch.x + 2, z);
    steepest = Math.max(steepest, (previous - height) / 2);
    if (height <= WATER_LEVEL + 1.2) return steepest;
    previous = height;
  }
  return Infinity;
}

function chooseArch(henge: Clearing): Clearing {
  let best: Clearing | null = null;
  let bestScore = Infinity;
  for (let x = 8; x < ROOT_SIZE; x += 16) {
    for (let z = Math.ceil((henge.z + 48) / 16) * 16 + 8; z < ROOT_SIZE; z += 16) {
      const height = Math.round(flattened(rawHeight(x, z), x, z, henge));
      if (height < WATER_LEVEL + 3 || height > WATER_LEVEL + 10) continue;
      const arch: Clearing = { x, z, inner: 10, outer: 24, height };
      const heightAt = (px: number, pz: number) => flattened(flattened(rawHeight(px, pz), px, pz, henge), px, pz, arch);
      const score = steepestWalk(arch, heightAt) + Math.abs(x - henge.x) * 0.004;
      if (score < bestScore) {
        bestScore = score;
        best = arch;
      }
    }
  }
  if (!best) throw new Error('Grainholm has no shore gentle enough for its arch.');
  return best;
}

export function planIsland(): IslandPlan {
  let summit = { x: ISLAND_CENTRE_X, z: ISLAND_CENTRE_Z, height: -Infinity };
  for (let x = ISLAND_CENTRE_X - 72; x <= ISLAND_CENTRE_X + 72; x += 4) {
    for (let z = ISLAND_CENTRE_Z - 72; z <= ISLAND_CENTRE_Z + 72; z += 4) {
      const height = rawHeight(x, z);
      if (height > summit.height) summit = { x, z, height };
    }
  }
  const hengeX = Math.round(summit.x / 8) * 8;
  const hengeZ = Math.round(summit.z / 8) * 8;
  const henge: Clearing = { x: hengeX, z: hengeZ, inner: 26, outer: 40, height: Math.round(rawHeight(hengeX, hengeZ)) - 1 };
  const arch = chooseArch(henge);
  const heightAt = (x: number, z: number) => flattened(flattened(rawHeight(x, z), x, z, henge), x, z, arch);
  const spawn = { x: arch.x + 2, z: beachSouthOf(arch, heightAt) };
  const path = [spawn, { x: arch.x, z: arch.z }, { x: (arch.x + henge.x) / 2 + 10, z: (arch.z + henge.z) / 2 }, { x: henge.x, z: henge.z + 20 }];
  const corners = new Int16Array(CORNERS * CORNERS);
  for (let j = 0; j < CORNERS; j++) {
    for (let i = 0; i < CORNERS; i++) corners[j * CORNERS + i] = seaBedded(heightAt(i * BLOCK_SIZE, j * BLOCK_SIZE));
  }
  const at = (i: number, j: number) => corners[Math.min(CORNERS - 1, Math.max(0, j)) * CORNERS + Math.min(CORNERS - 1, Math.max(0, i))]!;
  const materials: GroundMaterial[] = [];
  for (let j = 0; j < CORNERS; j++) {
    for (let i = 0; i < CORNERS; i++) {
      const x = i * BLOCK_SIZE;
      const z = j * BLOCK_SIZE;
      const height = at(i, j);
      const slope = Math.max(Math.abs(at(i + 1, j) - at(i - 1, j)), Math.abs(at(i, j + 1) - at(i, j - 1))) / (2 * BLOCK_SIZE);
      const patch = fbm2(x * 0.02, z * 0.02, 3, 21);
      let material: GroundMaterial = 'grass';
      if (height <= WATER_LEVEL + 1) material = 'sand';
      else if (slope >= 0.6 || (height > 52 && patch > 0.45)) material = 'rock';
      else if (distanceToPath(x, z, path) < 2.6) material = 'soil';
      else if (patch > 0.57) material = 'meadow';
      materials.push(material);
    }
  }
  return { corners, materials, henge, arch, spawn, path };
}

export function groundHeight(plan: IslandPlan, x: number, z: number): number {
  const i = Math.min(GRID - 1, Math.max(0, Math.floor(x / BLOCK_SIZE)));
  const j = Math.min(GRID - 1, Math.max(0, Math.floor(z / BLOCK_SIZE)));
  const u = Math.min(1, Math.max(0, x / BLOCK_SIZE - i));
  const v = Math.min(1, Math.max(0, z / BLOCK_SIZE - j));
  const c = plan.corners;
  return (
    c[j * CORNERS + i]! * (1 - u) * (1 - v) +
    c[j * CORNERS + i + 1]! * u * (1 - v) +
    c[(j + 1) * CORNERS + i]! * (1 - u) * v +
    c[(j + 1) * CORNERS + i + 1]! * u * v
  );
}

interface Placement {
  readonly prop: PropDefinition;
  readonly x: number;
  readonly z: number;
  readonly baseY: number;
}

function cellDepthOf(size: number): number {
  return Math.round(Math.log2(ROOT_SIZE / size));
}

function cellKey(depth: number, cx: number, cy: number, cz: number): number {
  return ((depth * 128 + cx) * 128 + cy) * 128 + cz;
}

export function placeProps(plan: IslandPlan): Placement[] {
  const placements: Placement[] = [];
  const corner = (i: number, j: number) => plan.corners[j * CORNERS + i]!;
  const material = (i: number, j: number) => plan.materials[j * CORNERS + i]!;
  const clear = (x: number, z: number, margin: number) =>
    Math.hypot(x - plan.henge.x, z - plan.henge.z) > plan.henge.outer + margin &&
    Math.hypot(x - plan.arch.x, z - plan.arch.z) > plan.arch.outer + margin &&
    Math.hypot(x - plan.spawn.x, z - plan.spawn.z) > 10 + margin &&
    distanceToPath(x, z, plan.path) > 4 + margin;
  const broadleaves = [broadleafTree(101, false), broadleafTree(202, false), broadleafTree(303, true)];
  const pines = [pineTree(404), pineTree(505)];
  const bushes = [bush(606), bush(707)];
  const boulders = [boulder(808), boulder(909), boulder(1010)];
  const flowers = [flowerPatch(1111), flowerPatch(1212), flowerPatch(1313), flowerPatch(1414)];
  const grassy = (m: GroundMaterial) => m === 'grass' || m === 'meadow';
  for (let cz = 0; cz < GRID / 2; cz++) {
    for (let cx = 0; cx < GRID / 2; cx++) {
      const i = cx * 2;
      const j = cz * 2;
      let low = Infinity;
      let high = -Infinity;
      let allGrass = true;
      for (let dj = 0; dj <= 2; dj++) {
        for (let di = 0; di <= 2; di++) {
          low = Math.min(low, corner(i + di, j + dj));
          high = Math.max(high, corner(i + di, j + dj));
          allGrass &&= grassy(material(i + di, j + dj));
        }
      }
      const x = cx * 8 + 4;
      const z = cz * 8 + 4;
      if (!allGrass || high - low > 2 || low < WATER_LEVEL + 2 || !clear(x, z, 4)) continue;
      const forest = fbm2(x * 0.018, z * 0.018, 3, 33);
      const chance = forest > 0.5 ? 0.75 : 0.06;
      if (hash2(cx, cz, 1) > chance) continue;
      const baseY = corner(i + 1, j + 1);
      const pick = hash2(cx, cz, 2);
      const prop = baseY > 40 && pick < 0.55 ? pines[Math.floor(pick * 3.6) % 2]! : broadleaves[Math.floor(pick * 2.999)]!;
      placements.push({ prop, x: cx * 8, z: cz * 8, baseY });
    }
  }
  const treeCells = new Set(placements.map((placement) => `${placement.x / 8},${placement.z / 8}`));
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const heights = [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)];
      const low = Math.min(...heights);
      const high = Math.max(...heights);
      const x = i * BLOCK_SIZE + 2;
      const z = j * BLOCK_SIZE + 2;
      if (treeCells.has(`${Math.floor(i / 2)},${Math.floor(j / 2)}`) || !clear(x, z, 0) || low < WATER_LEVEL) continue;
      const kinds = [material(i, j), material(i + 1, j), material(i, j + 1), material(i + 1, j + 1)];
      const pick = hash2(i, j, 3);
      const forest = fbm2(x * 0.018, z * 0.018, 3, 33);
      if (high === low && kinds.every((kind) => kind === 'meadow') && pick < 0.45) {
        placements.push({ prop: flowers[Math.floor(hash2(i, j, 4) * 3.999)]!, x: i * BLOCK_SIZE, z: j * BLOCK_SIZE, baseY: low });
      } else if (high - low <= 1 && kinds.some((kind) => kind === 'rock') && pick < 0.3) {
        placements.push({ prop: boulders[Math.floor(hash2(i, j, 5) * 2.999)]!, x: i * BLOCK_SIZE, z: j * BLOCK_SIZE, baseY: low });
      } else if (high - low <= 1 && kinds.every(grassy) && forest > 0.42 && forest < 0.56 && pick < 0.28) {
        placements.push({ prop: bushes[Math.floor(hash2(i, j, 6) * 1.999)]!, x: i * BLOCK_SIZE, z: j * BLOCK_SIZE, baseY: low });
      } else if (high - low <= 1 && kinds.every(grassy) && pick < 0.015) {
        placements.push({ prop: boulders[Math.floor(hash2(i, j, 7) * 2.999)]!, x: i * BLOCK_SIZE, z: j * BLOCK_SIZE, baseY: low });
      }
    }
  }
  const stones = [monolith(1501, false), monolith(1502, false), monolith(1503, false)];
  const turnedStones = [monolith(1501, true), monolith(1502, true), monolith(1503, true)];
  const ring = new Set<string>();
  for (let k = 0; k < 14; k++) {
    const angle = (k / 14) * Math.PI * 2;
    const cx = Math.floor((plan.henge.x + Math.cos(angle) * 19) / 8);
    const cz = Math.floor((plan.henge.z + Math.sin(angle) * 19) / 8);
    if (ring.has(`${cx},${cz}`)) continue;
    ring.add(`${cx},${cz}`);
    const facingX = Math.abs(Math.cos(angle)) > Math.abs(Math.sin(angle));
    const prop = (facingX ? turnedStones : stones)[k % 3]!;
    placements.push({ prop, x: cx * 8, z: cz * 8, baseY: plan.henge.height });
  }
  placements.push({ prop: altarStone(1601), x: Math.floor(plan.henge.x / 8) * 8, z: Math.floor(plan.henge.z / 8) * 8, baseY: plan.henge.height });
  placements.push({ prop: ruinedArch(1701), x: plan.arch.x - 8, z: plan.arch.z - 8, baseY: plan.arch.height });
  return placements;
}

interface Pyramid {
  readonly low: Int16Array[];
  readonly high: Int16Array[];
}

function heightPyramid(corners: Int16Array): Pyramid {
  const low: Int16Array[] = [];
  const high: Int16Array[] = [];
  const blocks = new Int16Array(GRID * GRID);
  const blockHigh = new Int16Array(GRID * GRID);
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const values = [corners[j * CORNERS + i]!, corners[j * CORNERS + i + 1]!, corners[(j + 1) * CORNERS + i]!, corners[(j + 1) * CORNERS + i + 1]!];
      blocks[j * GRID + i] = Math.min(...values);
      blockHigh[j * GRID + i] = Math.max(...values);
    }
  }
  low[BLOCK_DEPTH] = blocks;
  high[BLOCK_DEPTH] = blockHigh;
  for (let depth = BLOCK_DEPTH - 1; depth >= 0; depth--) {
    const width = 1 << depth;
    const finerLow = low[depth + 1]!;
    const finerHigh = high[depth + 1]!;
    const levelLow = new Int16Array(width * width);
    const levelHigh = new Int16Array(width * width);
    for (let j = 0; j < width; j++) {
      for (let i = 0; i < width; i++) {
        const at = (di: number, dj: number) => (j * 2 + dj) * width * 2 + i * 2 + di;
        levelLow[j * width + i] = Math.min(finerLow[at(0, 0)]!, finerLow[at(1, 0)]!, finerLow[at(0, 1)]!, finerLow[at(1, 1)]!);
        levelHigh[j * width + i] = Math.max(finerHigh[at(0, 0)]!, finerHigh[at(1, 0)]!, finerHigh[at(0, 1)]!, finerHigh[at(1, 1)]!);
      }
    }
    low[depth] = levelLow;
    high[depth] = levelHigh;
  }
  return { low, high };
}

export function buildIsland(progress: BuildProgress = () => undefined, now: () => number = () => performance.now()): Island {
  const started = now();
  const dag = new VoxelDag(1 << 18);
  const micro: MicroSet = buildMicroSet(dag);
  progress(0.05, 'Growing grains');
  const plan = planIsland();
  const pyramid = heightPyramid(plan.corners);
  const placements = placeProps(plan);
  const [soilR, soilG, soilB] = GROUND_COLOURS.soil;
  const bedrock = dag.portal(microNode(micro, 'grains', 0, 1), INTERIOR | (MATERIALS.soil << MATERIAL_SHIFT), packColour(soilR, soilG, soilB, 128), UP_NORMAL);
  const caps = new Map<string, number>();
  const pieces = new Map<string, number>();
  const propShapes = new Map<PropDefinition, Shape>();
  const piecesByCell = new Map<number, number[]>();
  const occupied = new Set<number>();
  progress(0.1, 'Carving props');
  for (const placement of placements) {
    const { prop } = placement;
    const size = prop.cellSize;
    const depth = cellDepthOf(size);
    const cx = placement.x / size;
    const cz = placement.z / size;
    if (!Number.isInteger(cx) || !Number.isInteger(cz)) throw new Error(`${prop.id} at ${placement.x}, ${placement.z} is not aligned to its ${size} m cell.`);
    const bottom = placement.baseY - prop.embed;
    const top = placement.baseY + prop.height;
    for (let cy = Math.floor(bottom / size); cy * size < top; cy++) {
      const shift = cy * size - placement.baseY;
      const key = `${prop.id}@${shift}`;
      let node = pieces.get(key);
      if (node === undefined) {
        let shape = propShapes.get(prop);
        if (!shape) {
          shape = solidShape(prop.solid);
          propShapes.set(prop, shape);
        }
        node = buildShape(dag, shifted(shape, 0, shift, 0), size, prop.levels, micro);
        pieces.set(key, node);
      }
      if (node === EMPTY) continue;
      const cell = cellKey(depth, cx, cy, cz);
      const list = piecesByCell.get(cell) ?? [];
      list.push(node);
      piecesByCell.set(cell, list);
      for (let up = depth; up >= 0; up--) occupied.add(cellKey(up, cx >> (depth - up), cy >> (depth - up), cz >> (depth - up)));
    }
  }
  progress(0.45, 'Laying ground');
  const blockTerrain = (bx: number, by: number, bz: number): number => {
    const base = by * BLOCK_SIZE;
    const index = bz * CORNERS + bx;
    const heights = [plan.corners[index]! - base, plan.corners[index + 1]! - base, plan.corners[index + CORNERS]! - base, plan.corners[index + CORNERS + 1]! - base] as const;
    if (Math.min(...heights) > BLOCK_SIZE) return bedrock;
    if (Math.max(...heights) <= 0) return EMPTY;
    const corners: CapCorners = {
      heights,
      materials: [plan.materials[index]!, plan.materials[index + 1]!, plan.materials[index + CORNERS]!, plan.materials[index + CORNERS + 1]!],
    };
    const key = capKey(corners);
    let node = caps.get(key);
    if (node === undefined) {
      node = buildShape(dag, capShape(corners, BLOCK_SIZE, BLOCK_SIZE / 2 ** CAP_LEVELS), BLOCK_SIZE, CAP_LEVELS, micro);
      caps.set(key, node);
    }
    return node;
  };
  let finishedColumns = 0;
  const cell = (depth: number, cx: number, cy: number, cz: number): number => {
    const key = cellKey(depth, cx, cy, cz);
    let node: number;
    if (depth === BLOCK_DEPTH) node = blockTerrain(cx, cy, cz);
    else {
      const size = ROOT_SIZE / (1 << depth);
      const width = 1 << depth;
      const bottom = cy * size;
      if (!occupied.has(key)) {
        if (bottom >= pyramid.high[depth]![cz * width + cx]!) return EMPTY;
        if (bottom + size < pyramid.low[depth]![cz * width + cx]!) return bedrock;
      }
      const children = new Array<number>(8);
      for (let octant = 0; octant < 8; octant++) {
        children[octant] = cell(depth + 1, cx * 2 + (octant & 1), cy * 2 + ((octant >> 1) & 1), cz * 2 + ((octant >> 2) & 1));
      }
      node = dag.node(children);
      if (depth === 3) progress(0.45 + 0.45 * (++finishedColumns / 512), 'Laying ground');
    }
    for (const piece of piecesByCell.get(key) ?? []) node = dag.union(piece, node);
    return node;
  };
  const root = cell(0, 0, 0, 0);
  progress(0.92, 'Counting points');
  const pointsAtMillimetre = dag.countPoints(root, POINT_COUNT_DEPTH);
  const groundY = groundHeight(plan, plan.spawn.x, plan.spawn.z);
  const lookX = plan.arch.x + (plan.henge.x - plan.arch.x) * 0.3;
  const lookZ = plan.arch.z + (plan.henge.z - plan.arch.z) * 0.3;
  const yaw = Math.atan2(lookX - plan.spawn.x, -(lookZ - plan.spawn.z));
  const words = dag.packed(TEXTURE_WIDTH);
  progress(1, 'Ready');
  return {
    words,
    texels: dag.texels,
    root,
    rootSize: ROOT_SIZE,
    maxDepth: MAX_DEPTH,
    water: WATER_LEVEL,
    seaFloor: plan.corners.reduce((low, height) => Math.min(low, height)),
    spawn: { x: plan.spawn.x, y: groundY, z: plan.spawn.z, yaw },
    stats: {
      uniqueNodes: dag.uniqueNodes,
      texels: dag.texels,
      bytes: words.byteLength,
      capVariants: caps.size,
      propPieces: pieces.size,
      instances: placements.length,
      buildMs: Math.round(now() - started),
      pointsAtMillimetre,
    },
  };
}

