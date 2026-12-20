import { hash3, seededRandom } from './noise.ts';
import { EMPTY, packColour, packNormal, RELATIVE, RELATIVE_UNIT, type ReservedNode, type VoxelDag } from './voxelDag.ts';

export const MICRO_LEVELS = 4;
export const FILL_STEPS = 4;
const RESOLUTION = 1 << MICRO_LEVELS;

export interface MicroShape {
  field(x: number, y: number, z: number): number;
  modulation(x: number, y: number, z: number, out: Float64Array): void;
}

export type MicroKind = 'grains' | 'blades' | 'leaves' | 'fibres' | 'facets';

export type MicroVariant = readonly number[];
export type MicroFamily = readonly MicroVariant[];
export type MicroSet = Readonly<Record<MicroKind, MicroFamily>>;

export function fillStep(fill: number): number {
  return Math.min(FILL_STEPS, Math.max(1, Math.round(fill * FILL_STEPS))) - 1;
}

export function microNode(micro: MicroSet, kind: MicroKind, variant: number, fill: number): number {
  const family = micro[kind];
  return family[variant % family.length]![fillStep(fill)]!;
}

function wrap(delta: number): number {
  return delta - Math.round(delta);
}

interface Sphere {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly tone: number;
  readonly warmth: number;
}

function grainSpheres(seed: number, cells: number, radius: number, spread: number): Sphere[] {
  const spheres: Sphere[] = [];
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      for (let k = 0; k < cells; k++) {
        const pick = (salt: number) => hash3(i, j, k, seed * 31 + salt);
        spheres.push({
          x: (i + 0.5 + (pick(1) - 0.5) * 0.7) / cells,
          y: (j + 0.5 + (pick(2) - 0.5) * 0.7) / cells,
          z: (k + 0.5 + (pick(3) - 0.5) * 0.7) / cells,
          radius: radius * (1 - spread / 2 + pick(4) * spread),
          tone: 0.8 + pick(5) * 0.4,
          warmth: (pick(6) - 0.5) * 0.12,
        });
      }
    }
  }
  return spheres;
}

function nearestSphere(spheres: readonly Sphere[], x: number, y: number, z: number): { sphere: Sphere; distance: number } {
  let best = spheres[0]!;
  let distance = Infinity;
  for (const sphere of spheres) {
    const d = Math.hypot(wrap(x - sphere.x), wrap(y - sphere.y), wrap(z - sphere.z)) - sphere.radius;
    if (d < distance) {
      distance = d;
      best = sphere;
    }
  }
  return { sphere: best, distance };
}

export function grainShape(seed: number): MicroShape {
  const spheres = grainSpheres(seed, 3, 0.2, 0.45);
  return {
    field: (x, y, z) => nearestSphere(spheres, x, y, z).distance,
    modulation(x, y, z, out) {
      const { sphere } = nearestSphere(spheres, x, y, z);
      const lift = 0.9 + 0.2 * Math.max(0, wrap(y - sphere.y) / sphere.radius);
      out[0] = sphere.tone * lift * (1 + sphere.warmth);
      out[1] = sphere.tone * lift;
      out[2] = sphere.tone * lift * (1 - sphere.warmth);
    },
  };
}

interface Blade {
  readonly x: number;
  readonly z: number;
  readonly dirX: number;
  readonly dirZ: number;
  readonly height: number;
  readonly leanX: number;
  readonly leanZ: number;
  readonly tone: number;
}

export function bladeShape(seed: number): MicroShape {
  const random = seededRandom(seed);
  const blades: Blade[] = [];
  for (let i = 0; i < 11; i++) {
    const angle = random() * Math.PI;
    blades.push({
      x: random(),
      z: random(),
      dirX: Math.cos(angle),
      dirZ: Math.sin(angle),
      height: 0.55 + random() * 0.45,
      leanX: (random() - 0.5) * 0.5,
      leanZ: (random() - 0.5) * 0.5,
      tone: 0.85 + random() * 0.3,
    });
  }
  const bladeField = (blade: Blade, x: number, y: number, z: number) => {
    const t = Math.max(0, Math.min(1, y / blade.height));
    const dx = wrap(x - blade.x - blade.leanX * t * t);
    const dz = wrap(z - blade.z - blade.leanZ * t * t);
    const along = Math.abs(dx * blade.dirX + dz * blade.dirZ) - 0.085 * (1 - t * 0.85);
    const across = Math.abs(dx * -blade.dirZ + dz * blade.dirX) - 0.04;
    return Math.max(along, across, y - blade.height, -y);
  };
  const nearest = (x: number, y: number, z: number) => {
    let distance = y - 0.09;
    let best: Blade | null = null;
    for (const blade of blades) {
      const d = bladeField(blade, x, y, z);
      if (d < distance) {
        distance = d;
        best = blade;
      }
    }
    return { distance, best };
  };
  return {
    field: (x, y, z) => nearest(x, y, z).distance,
    modulation(x, y, z, out) {
      const { best } = nearest(x, y, z);
      if (!best) {
        out[0] = out[1] = out[2] = 0.62;
        return;
      }
      const t = Math.min(1, y / best.height);
      const tone = best.tone * (0.72 + 0.55 * t);
      out[0] = tone * (1 + 0.22 * t);
      out[1] = tone * (1 + 0.08 * t);
      out[2] = tone * (1 - 0.15 * t);
    },
  };
}

interface Leaf {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly normal: readonly [number, number, number];
  readonly tangent: readonly [number, number, number];
  readonly bitangent: readonly [number, number, number];
  readonly length: number;
  readonly width: number;
  readonly tone: number;
}

function normalized(x: number, y: number, z: number): [number, number, number] {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function cross(a: readonly number[], b: readonly number[]): [number, number, number] {
  return normalized(a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!);
}

export function leafShape(seed: number): MicroShape {
  const random = seededRandom(seed);
  const leaves: Leaf[] = [];
  for (let i = 0; i < 12; i++) {
    const normal = normalized(random() - 0.5, 0.6 + random(), random() - 0.5);
    const tangent = cross(normal, Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]);
    leaves.push({
      x: random(),
      y: random(),
      z: random(),
      normal,
      tangent,
      bitangent: cross(normal, tangent),
      length: 0.2 + random() * 0.1,
      width: 0.12 + random() * 0.06,
      tone: 0.8 + random() * 0.4,
    });
  }
  const leafField = (leaf: Leaf, x: number, y: number, z: number) => {
    const dx = wrap(x - leaf.x);
    const dy = wrap(y - leaf.y);
    const dz = wrap(z - leaf.z);
    const height = dx * leaf.normal[0] + dy * leaf.normal[1] + dz * leaf.normal[2];
    const u = (dx * leaf.tangent[0] + dy * leaf.tangent[1] + dz * leaf.tangent[2]) / leaf.length;
    const v = (dx * leaf.bitangent[0] + dy * leaf.bitangent[1] + dz * leaf.bitangent[2]) / leaf.width;
    return Math.max(Math.abs(height) - 0.04, (Math.hypot(u, v) - 1) * leaf.width);
  };
  const nearest = (x: number, y: number, z: number) => {
    let distance = Infinity;
    let best = leaves[0]!;
    for (const leaf of leaves) {
      const d = leafField(leaf, x, y, z);
      if (d < distance) {
        distance = d;
        best = leaf;
      }
    }
    return { distance, best };
  };
  return {
    field: (x, y, z) => nearest(x, y, z).distance,
    modulation(x, y, z, out) {
      const { best } = nearest(x, y, z);
      out[0] = best.tone * 0.95;
      out[1] = best.tone;
      out[2] = best.tone * 0.9;
    },
  };
}

export function fibreShape(seed: number): MicroShape {
  const phase = hash3(seed, 1, 2) * Math.PI * 2;
  const ridge = (x: number, y: number, z: number) =>
    Math.max(
      Math.sin((x + 0.06 * Math.sin(y * Math.PI * 2 + phase)) * Math.PI * 6),
      Math.sin((z + 0.06 * Math.sin(y * Math.PI * 2 + phase * 1.7)) * Math.PI * 6 + 1.3),
    );
  return {
    field: (x, y, z) => (ridge(x, y, z) - 0.55) * 0.08,
    modulation(x, y, z, out) {
      const groove = Math.max(0, ridge(x, y, z));
      const tone = 1.15 - groove * 0.45 + (hash3(Math.floor(y * 16), seed, 7) - 0.5) * 0.12;
      out[0] = tone;
      out[1] = tone * 0.97;
      out[2] = tone * 0.94;
    },
  };
}

export function facetShape(seed: number): MicroShape {
  const points = grainSpheres(seed, 3, 0, 0);
  const cell = (x: number, y: number, z: number) => {
    let first = Infinity;
    let second = Infinity;
    let owner = points[0]!;
    for (const point of points) {
      const d = Math.hypot(wrap(x - point.x), wrap(y - point.y), wrap(z - point.z));
      if (d < first) {
        second = first;
        first = d;
        owner = point;
      } else if (d < second) second = d;
    }
    return { gap: second - first, owner };
  };
  return {
    field: (x, y, z) => 0.05 - cell(x, y, z).gap,
    modulation(x, y, z, out) {
      const { owner, gap } = cell(x, y, z);
      const tone = owner.tone * (0.85 + Math.min(0.25, gap));
      out[0] = tone * (1 + owner.warmth);
      out[1] = tone;
      out[2] = tone * (1 - owner.warmth);
    },
  };
}

export function buildMicroAsset(dag: VoxelDag, shape: MicroShape): MicroVariant {
  const count = RESOLUTION ** 3;
  const solid = new Uint8Array(count);
  const tones = new Float64Array(count * 3);
  const normals = new Uint32Array(count);
  const tone = new Float64Array(3);
  const index = (x: number, y: number, z: number) =>
    (((x + RESOLUTION) % RESOLUTION) * RESOLUTION + ((y + RESOLUTION) % RESOLUTION)) * RESOLUTION + ((z + RESOLUTION) % RESOLUTION);
  const step = 1 / RESOLUTION;
  const eps = step * 0.5;
  for (let x = 0; x < RESOLUTION; x++) {
    for (let y = 0; y < RESOLUTION; y++) {
      for (let z = 0; z < RESOLUTION; z++) {
        const cx = (x + 0.5) * step;
        const cy = (y + 0.5) * step;
        const cz = (z + 0.5) * step;
        if (shape.field(cx, cy, cz) > 0) continue;
        const at = index(x, y, z);
        solid[at] = 1;
        shape.modulation(cx, cy, cz, tone);
        tones.set(tone, at * 3);
        const gx = shape.field(cx + eps, cy, cz) - shape.field(cx - eps, cy, cz);
        const gy = shape.field(cx, cy + eps, cz) - shape.field(cx, cy - eps, cz);
        const gz = shape.field(cx, cy, cz + eps) - shape.field(cx, cy, cz - eps);
        normals[at] = Math.hypot(gx, gy, gz) < 1e-9 ? packNormal(0, 1, 0) : packNormal(gx, gy, gz);
      }
    }
  }
  const filled = (x: number, y: number, z: number, limit: number) => (y >= limit && y < RESOLUTION ? 0 : solid[index(x, y, z)]!);
  const occlusionOf = (limit: number) => {
    const occlusion = new Float64Array(count);
    const exposed = new Uint8Array(count);
    for (let x = 0; x < RESOLUTION; x++) {
      for (let y = 0; y < limit; y++) {
        for (let z = 0; z < RESOLUTION; z++) {
          const at = index(x, y, z);
          if (!solid[at]) continue;
          let around = 0;
          for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dz = -1; dz <= 1; dz++) {
                if (dx === 0 && dy === 0 && dz === 0) continue;
                const neighbour = filled(x + dx, y + dy, z + dz, limit);
                around += neighbour;
                if (!neighbour && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) === 1) exposed[at] = 1;
              }
            }
          }
          occlusion[at] = Math.max(0.4, Math.min(1, 1.25 - around / 26));
        }
      }
    }
    return { occlusion, exposed };
  };
  const full = occlusionOf(RESOLUTION);
  let surfaceTone = 0;
  let surfaceCount = 0;
  for (let at = 0; at < count; at++) {
    if (!full.exposed[at]) continue;
    surfaceTone += ((tones[at * 3]! + tones[at * 3 + 1]! + tones[at * 3 + 2]!) / 3) * full.occlusion[at]!;
    surfaceCount++;
  }
  const scale = surfaceCount > 0 ? surfaceCount / surfaceTone : 1;
  let mask = 0;
  for (let at = 0; at < count; at++) {
    if (!solid[at]) continue;
    const x = Math.floor(at / (RESOLUTION * RESOLUTION));
    const y = Math.floor(at / RESOLUTION) % RESOLUTION;
    const z = at % RESOLUTION;
    const half = RESOLUTION / 2;
    mask |= 1 << ((x >= half ? 1 : 0) | (y >= half ? 2 : 0) | (z >= half ? 4 : 0));
  }
  const root: ReservedNode = dag.reserve(mask);
  const childrenBelow = (limit: number, occlusion: Float64Array) => {
    const build = (x: number, y: number, z: number, size: number): number => {
      if (y >= limit) return EMPTY;
      if (size === 1) {
        const at = index(x, y, z);
        if (!solid[at]) return EMPTY;
        const colour = packColour(
          tones[at * 3]! * scale * RELATIVE_UNIT,
          tones[at * 3 + 1]! * scale * RELATIVE_UNIT,
          tones[at * 3 + 2]! * scale * RELATIVE_UNIT,
          occlusion[at]! * 255,
        );
        return dag.portal(root, RELATIVE, colour, normals[at]!);
      }
      const half = size / 2;
      const children = new Array<number>(8);
      for (let octant = 0; octant < 8; octant++) {
        children[octant] = build(x + (octant & 1) * half, y + ((octant >> 1) & 1) * half, z + ((octant >> 2) & 1) * half, half);
      }
      return dag.node(children);
    };
    const children = new Array<number>(8);
    const half = RESOLUTION / 2;
    for (let octant = 0; octant < 8; octant++) children[octant] = build((octant & 1) * half, ((octant >> 1) & 1) * half, ((octant >> 2) & 1) * half, half);
    return children;
  };
  const variant: number[] = [];
  for (let fill = 1; fill < FILL_STEPS; fill++) {
    const limit = (fill * RESOLUTION) / FILL_STEPS;
    variant.push(dag.node(childrenBelow(limit, occlusionOf(limit).occlusion)));
  }
  variant.push(dag.complete(root, childrenBelow(RESOLUTION, full.occlusion)));
  return variant;
}

export function buildMicroSet(dag: VoxelDag): MicroSet {
  const family = (...shapes: MicroShape[]): MicroFamily => shapes.map((shape) => buildMicroAsset(dag, shape));
  return {
    grains: family(grainShape(11), grainShape(12), grainShape(13)),
    blades: family(bladeShape(23)),
    leaves: family(leafShape(37)),
    fibres: family(fibreShape(41)),
    facets: family(facetShape(53), facetShape(54), facetShape(55)),
  };
}
