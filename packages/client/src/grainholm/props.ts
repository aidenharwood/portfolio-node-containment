import { fbm3, hash3, seededRandom, valueNoise3 } from './noise.ts';
import { capsule, cone, roundBox, smoothMin, sphere, type Paint, type Solid, type Vec3 } from './shapes.ts';

export interface PropDefinition {
  readonly id: string;
  readonly cellSize: number;
  readonly levels: number;
  readonly embed: number;
  readonly height: number;
  readonly solid: Solid;
}

function setColour(out: Paint, r: number, g: number, b: number, tone: number): void {
  out.r = r * tone;
  out.g = g * tone;
  out.b = b * tone;
}

function blend(a: readonly number[], b: readonly number[], t: number): [number, number, number] {
  return [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t];
}

const LEAF_GREENS = [[64, 122, 44], [88, 140, 48], [52, 104, 46]] as const;
const AUTUMN = [[214, 112, 40], [190, 64, 38], [232, 176, 58]] as const;

export function broadleafTree(seed: number, autumn: boolean): PropDefinition {
  const random = seededRandom(seed);
  const centre = 4;
  const top: Vec3 = [centre + (random() - 0.5) * 0.6, 3.4 + random() * 0.6, centre + (random() - 0.5) * 0.6];
  const trunkBase: Vec3 = [centre, -1.2, centre];
  const branches: [Vec3, Vec3][] = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + random() * 0.9;
    const reach = 1.4 + random() * 0.7;
    const from: Vec3 = [top[0], 2.4 + random() * 1.0, top[2]];
    branches.push([from, [centre + Math.cos(angle) * reach, 4.3 + random() * 0.9, centre + Math.sin(angle) * reach]]);
  }
  const blobs: [number, number, number, number][] = [[top[0], 5.4, top[2], 2.0]];
  for (let i = 0; i < 6; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 1.2 + random() * 0.6;
    const reach = Math.min(3.6 - radius, 0.9 + random() * 1.3);
    blobs.push([centre + Math.cos(angle) * reach, 4.6 + random() * 1.9, centre + Math.sin(angle) * reach, radius]);
  }
  const palette = autumn ? AUTUMN : LEAF_GREENS;
  const woodBound = (x: number, y: number, z: number) => Math.max(Math.hypot(x - centre, z - centre) - 2.8, -1.4 - y, y - 6.2);
  const wood = (x: number, y: number, z: number) => {
    const bound = woodBound(x, y, z);
    if (bound > 0.5) return bound;
    let d = capsule(x, y, z, trunkBase, top, 0.46, 0.27);
    for (const [from, to] of branches) d = smoothMin(d, capsule(x, y, z, from, to, 0.2, 0.09), 0.25);
    return d;
  };
  const canopyCentre = 5.6;
  const canopyRadius = Math.max(...blobs.map(([bx, by, bz, radius]) => Math.hypot(bx - centre, by - canopyCentre, bz - centre) + radius)) + 0.4;
  const canopy = (x: number, y: number, z: number) => {
    const bound = sphere(x, y, z, centre, canopyCentre, centre, canopyRadius);
    if (bound > 0.5) return bound;
    let d = Infinity;
    for (const [bx, by, bz, radius] of blobs) d = smoothMin(d, sphere(x, y, z, bx, by, bz, radius), 0.7);
    return d + (fbm3(x * 1.3, y * 1.3, z * 1.3, 2, seed) - 0.5) * 0.7;
  };
  return {
    id: `broadleaf-${autumn ? 'autumn-' : ''}${seed}`,
    cellSize: 8,
    levels: 6,
    embed: 1.2,
    height: 8,
    solid: {
      lipschitz: 1.6,
      distance: (x, y, z) => Math.min(wood(x, y, z), canopy(x, y, z)),
      paint(x, y, z, out, interior) {
        if (wood(x, y, z) < canopy(x, y, z) - 0.05) {
          out.material = 'bark';
          setColour(out, 96, 70, 50, interior ? 1 : 0.85 + hash3(Math.floor(x * 8), Math.floor(y * 4), Math.floor(z * 8), seed) * 0.3);
          return;
        }
        out.material = 'leaf';
        const patch = valueNoise3(x * 0.7, y * 0.7, z * 0.7, seed + 9);
        const shade = interior ? palette[0] : blend(palette[Math.floor(patch * 2.999)]!, palette[(Math.floor(patch * 2.999) + 1) % 3]!, (patch * 3) % 1);
        const lift = 0.8 + Math.max(0, out.ny) * 0.3;
        setColour(out, shade[0], shade[1], shade[2], interior ? 0.7 : lift * (0.9 + hash3(Math.floor(x * 8), Math.floor(y * 8), Math.floor(z * 8), seed) * 0.2));
      },
    },
  };
}

export function pineTree(seed: number): PropDefinition {
  const random = seededRandom(seed);
  const centre = 4;
  const tiers = [
    [1.2, 2.7, 2.7],
    [2.8, 2.2, 2.4],
    [4.3, 1.7, 2.2],
    [5.6, 1.1, 2.0],
  ].map(([base, radius, height]) => [base! + random() * 0.3, radius! * (0.9 + random() * 0.2), height!] as const);
  const trunk = (x: number, y: number, z: number) => capsule(x, y, z, [centre, -1.2, centre], [centre, 7.6, centre], 0.36, 0.1);
  const needles = (x: number, y: number, z: number) => {
    const bound = Math.max(Math.hypot(x - centre, z - centre) - 3.2, 0.9 - y, y - 8.2);
    if (bound > 0.5) return bound;
    let d = Infinity;
    for (const [base, radius, height] of tiers) d = Math.min(d, cone(x, y, z, centre, base, centre, radius, height));
    return d + (fbm3(x * 2.1, y * 2.1, z * 2.1, 2, seed) - 0.5) * 0.45;
  };
  return {
    id: `pine-${seed}`,
    cellSize: 8,
    levels: 6,
    embed: 1.2,
    height: 8,
    solid: {
      lipschitz: 1.6,
      distance: (x, y, z) => Math.min(trunk(x, y, z), needles(x, y, z)),
      paint(x, y, z, out, interior) {
        if (trunk(x, y, z) < needles(x, y, z)) {
          out.material = 'bark';
          setColour(out, 86, 60, 44, 0.9);
          return;
        }
        out.material = 'leaf';
        const tone = interior ? 0.6 : 0.82 + hash3(Math.floor(x * 8), Math.floor(y * 8), Math.floor(z * 8), seed) * 0.22 + Math.max(0, out.ny) * 0.12;
        setColour(out, 40, 86, 52, tone);
      },
    },
  };
}

export function bush(seed: number): PropDefinition {
  const random = seededRandom(seed);
  const blobs: [number, number, number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const radius = 0.6 + random() * 0.45;
    blobs.push([2 + (random() - 0.5) * 1.4, 0.2 + radius * 0.6, 2 + (random() - 0.5) * 1.4, radius]);
  }
  const berries = random() < 0.5;
  const field = (x: number, y: number, z: number) => {
    let d = Infinity;
    for (const [bx, by, bz, radius] of blobs) d = smoothMin(d, sphere(x, y, z, bx, by, bz, radius), 0.4);
    return d + (fbm3(x * 2.2, y * 2.2, z * 2.2, 2, seed) - 0.5) * 0.35;
  };
  return {
    id: `bush-${seed}`,
    cellSize: 4,
    levels: 6,
    embed: 0.6,
    height: 2.2,
    solid: {
      lipschitz: 1.5,
      distance: field,
      paint(x, y, z, out, interior) {
        out.material = 'leaf';
        const dot = hash3(Math.floor(x * 10), Math.floor(y * 10), Math.floor(z * 10), seed);
        if (berries && !interior && dot > 0.93) {
          setColour(out, 196, 40, 56, 1);
          return;
        }
        setColour(out, 74, 116, 46, interior ? 0.6 : 0.8 + dot * 0.25 + Math.max(0, out.ny) * 0.15);
      },
    },
  };
}

export function boulder(seed: number): PropDefinition {
  const random = seededRandom(seed);
  const sx = 1.1 + random() * 0.5;
  const sy = 0.7 + random() * 0.4;
  const sz = 1.0 + random() * 0.5;
  const radius = 1.25;
  const field = (x: number, y: number, z: number) => {
    const qx = (x - 2) / sx;
    const qy = (y - 0.15) / sy;
    const qz = (z - 2) / sz;
    const base = (Math.hypot(qx, qy, qz) - radius) * Math.min(sx, sy, sz);
    const ridge = Math.abs(fbm3(x * 0.9, y * 0.9, z * 0.9, 3, seed) - 0.5);
    return base + ridge * 0.6 - 0.1;
  };
  return {
    id: `boulder-${seed}`,
    cellSize: 4,
    levels: 6,
    embed: 0.9,
    height: 2,
    solid: {
      lipschitz: 2,
      distance: field,
      paint(x, y, z, out, interior) {
        const lichen = valueNoise3(x * 1.7, y * 1.7, z * 1.7, seed + 4);
        if (!interior && out.ny > 0.55 && lichen > 0.35) {
          out.material = 'moss';
          setColour(out, 96, 124, 58, 0.85 + lichen * 0.3);
          return;
        }
        out.material = 'rock';
        const strata = 0.85 + valueNoise3(x * 0.6, y * 4, z * 0.6, seed) * 0.3;
        setColour(out, 132, 126, 116, strata);
      },
    },
  };
}

const PETALS = [[214, 64, 58], [242, 196, 64], [150, 104, 214], [240, 236, 226]] as const;

export function flowerPatch(seed: number): PropDefinition {
  const random = seededRandom(seed);
  const petal = PETALS[Math.floor(random() * PETALS.length)]!;
  const stems: { base: Vec3; tip: Vec3; head: number }[] = [];
  for (let i = 0; i < 22; i++) {
    const angle = random() * Math.PI * 2;
    const reach = Math.sqrt(random()) * 1.6;
    const x = 2 + Math.cos(angle) * reach;
    const z = 2 + Math.sin(angle) * reach;
    const height = 0.3 + random() * 0.35;
    stems.push({ base: [x, -0.2, z], tip: [x + (random() - 0.5) * 0.12, height, z + (random() - 0.5) * 0.12], head: 0.06 + random() * 0.04 });
  }
  const parts = (x: number, y: number, z: number) => {
    let stem = Infinity;
    let head = Infinity;
    for (const { base, tip, head: radius } of stems) {
      if (Math.abs(x - tip[0]) > 0.4 || Math.abs(z - tip[2]) > 0.4) continue;
      stem = Math.min(stem, capsule(x, y, z, base, tip, 0.022, 0.016));
      head = Math.min(head, sphere(x, y, z, tip[0], tip[1], tip[2], radius));
    }
    return { stem, head };
  };
  return {
    id: `flowers-${seed}`,
    cellSize: 4,
    levels: 7,
    embed: 0.2,
    height: 0.8,
    solid: {
      lipschitz: 1,
      distance(x, y, z) {
        const { stem, head } = parts(x, y, z);
        return Math.min(stem, head, 0.4);
      },
      paint(x, y, z, out) {
        const { stem, head } = parts(x, y, z);
        if (head < stem) {
          out.material = 'petal';
          setColour(out, petal[0], petal[1], petal[2], 0.85 + hash3(Math.floor(x * 30), Math.floor(y * 30), Math.floor(z * 30), seed) * 0.3);
          return;
        }
        out.material = 'grass';
        setColour(out, 78, 132, 52, 0.9);
      },
    },
  };
}

function lichenPaint(x: number, y: number, z: number, out: Paint, seed: number, interior: boolean): void {
  const lichen = valueNoise3(x * 2.3, y * 2.3, z * 2.3, seed + 5);
  if (!interior && (y < 0.35 + lichen * 0.3 || (out.ny > 0.6 && lichen > 0.45))) {
    out.material = 'moss';
    setColour(out, 88, 118, 56, 0.85 + lichen * 0.3);
    return;
  }
  out.material = 'stone';
  const freckle = hash3(Math.floor(x * 14), Math.floor(y * 14), Math.floor(z * 14), seed);
  if (!interior && lichen > 0.62 && freckle > 0.6) {
    setColour(out, 214, 170, 70, 0.9);
    return;
  }
  setColour(out, 170, 164, 150, 0.82 + valueNoise3(x * 1.1, y * 3, z * 1.1, seed) * 0.28);
}

export function monolith(seed: number, turned: boolean): PropDefinition {
  const random = seededRandom(seed);
  const tilt = (random() - 0.5) * 0.12;
  const height = 4.2 + random() * 1.4;
  const width = 0.6 + random() * 0.15;
  const depth = 0.38 + random() * 0.1;
  const field = (x: number, y: number, z: number) => {
    const ax = turned ? z : x;
    const az = turned ? x : z;
    const body = roundBox(ax - y * tilt, y, az, 4, height / 2 - 0.6, 4, width, height / 2 + 0.6, depth, 0.14);
    return body + (fbm3(x * 1.8, y * 1.8, z * 1.8, 3, seed) - 0.5) * 0.12;
  };
  return {
    id: `monolith-${seed}-${turned ? 't' : 's'}`,
    cellSize: 8,
    levels: 7,
    embed: 1.2,
    height,
    solid: { lipschitz: 1.3, distance: field, paint: (x, y, z, out, interior) => lichenPaint(x, y, z, out, seed, interior) },
  };
}

export function altarStone(seed: number): PropDefinition {
  const field = (x: number, y: number, z: number) =>
    roundBox(x, y, z, 4, 0.35, 4, 1.6, 0.75, 0.9, 0.12) + (fbm3(x * 1.6, y * 1.6, z * 1.6, 3, seed) - 0.5) * 0.1;
  return {
    id: `altar-${seed}`,
    cellSize: 8,
    levels: 7,
    embed: 0.8,
    height: 1.2,
    solid: { lipschitz: 1.3, distance: field, paint: (x, y, z, out, interior) => lichenPaint(x, y, z, out, seed, interior) },
  };
}

export function ruinedArch(seed: number): PropDefinition {
  const centre = 8;
  const span = 3.4;
  const springing = 6.2;
  const masonry = (x: number, y: number, z: number) => {
    const pillars = Math.min(
      roundBox(x, y, z, centre - span - 0.85, springing / 2 - 0.6, centre, 0.85, springing / 2 + 0.6, 0.85, 0.05),
      roundBox(x, y, z, centre + span + 0.85, springing / 2 - 0.6, centre, 0.85, springing / 2 + 0.6, 0.85, 0.05),
    );
    const ring = Math.max(Math.abs(Math.hypot(x - centre, y - springing) - span - 0.85) - 0.85, Math.abs(z - centre) - 0.85, springing - y);
    const broken = -(roundBox(x, y, z, centre + 2.6, springing + 3.6, centre, 1.5, 1.2, 2, 0.2) + (fbm3(x, y, z, 2, seed) - 0.5) * 0.8);
    const arch = Math.max(Math.min(pillars, ring), broken);
    const plinths = Math.min(
      roundBox(x, y, z, centre - span - 0.85, 0.1, centre, 1.15, 0.5, 1.15, 0.08),
      roundBox(x, y, z, centre + span + 0.85, 0.1, centre, 1.15, 0.5, 1.15, 0.08),
    );
    const rubble = Math.min(
      roundBox(x, y, z, centre + 4.2, 0.2, centre + 2.6, 0.45, 0.32, 0.35, 0.06),
      roundBox(x, y, z, centre + 3.1, 0.15, centre + 3.4, 0.4, 0.28, 0.3, 0.06),
      roundBox(x, y, z, centre + 5.3, 0.1, centre + 1.4, 0.35, 0.25, 0.4, 0.06),
    );
    return Math.min(arch, plinths, rubble) + (valueNoise3(x * 3, y * 3, z * 3, seed) - 0.5) * 0.05;
  };
  return {
    id: `arch-${seed}`,
    cellSize: 16,
    levels: 8,
    embed: 1,
    height: 11,
    solid: {
      lipschitz: 1.3,
      distance: masonry,
      paint(x, y, z, out, interior) {
        const course = Math.floor(y / 0.42);
        const along = Math.abs(out.nx) > Math.abs(out.nz) ? z : x;
        const offset = course % 2 === 0 ? 0 : 0.45;
        const joint = Math.min((y / 0.42) % 1, 1 - ((y / 0.42) % 1)) * 0.42 < 0.035 || Math.min(((along + offset) / 0.9) % 1, 1 - (((along + offset) / 0.9) % 1)) * 0.9 < 0.035;
        if (!interior && joint) {
          out.material = 'stone';
          setColour(out, 110, 104, 94, 1);
          return;
        }
        lichenPaint(x, y, z, out, seed + course, interior);
        if (out.material === 'stone' && !interior) {
          const brick = hash3(course, Math.floor((along + offset) / 0.9), 3, seed);
          const tone = 0.86 + brick * 0.24;
          out.r *= tone;
          out.g *= tone;
          out.b *= tone;
        }
      },
    },
  };
}
