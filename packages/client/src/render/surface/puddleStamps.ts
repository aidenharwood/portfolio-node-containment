import { noise3 } from './tint.ts';

export const PUDDLE_PERIOD = 40;
export const PUDDLE_TEXELS = 512;
export const TEXELS_PER_TILE = PUDDLE_TEXELS / PUDDLE_PERIOD;
const SALT = 811;
const BLEND = 0.22;
const WARPS = [{ scale: 1.25, reach: 0.42 }, { scale: 0.4, reach: 0.13 }] as const;
const BROAD = [{ scale: 5, weight: 0.68 }, { scale: 2, weight: 0.32 }] as const;

const SIZES = [
  { cells: 5, chance: 0.8, radius: [0.95, 2.4], lobes: 3 },
  { cells: 12, chance: 0.6, radius: [0.4, 0.95], lobes: 1 },
  { cells: 26, chance: 0.42, radius: [0.13, 0.36], lobes: 0 },
] as const;

interface Blob {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly squash: number;
  readonly turn: number;
}

const roll = (index: number, salt: number, what: number): number => noise3(index, salt, what, SALT);

const eased = (share: number): number => share * share * (3 - 2 * share);

function eachRow(scale: number, salt: number, use: (row: number, values: Float64Array) => void): void {
  const cells = Math.round(PUDDLE_PERIOD / scale);
  const lattice = Float32Array.from({ length: cells * cells }, (_, index) => noise3(index % cells, salt, Math.floor(index / cells), SALT));
  const placeOf = (texel: number): number => ((texel + 0.5) / TEXELS_PER_TILE / PUDDLE_PERIOD) * cells;
  const across = (line: number): Float64Array => Float64Array.from({ length: PUDDLE_TEXELS }, (_, column) => {
    const place = placeOf(column);
    const cell = Math.floor(place);
    const share = eased(place - cell);
    return lattice[line * cells + cell]! * (1 - share) + lattice[line * cells + ((cell + 1) % cells)]! * share;
  });
  const values = new Float64Array(PUDDLE_TEXELS);
  const first = across(0);
  let line = 0;
  let near = first;
  let far = across(1 % cells);
  for (let row = 0; row < PUDDLE_TEXELS; row++) {
    const place = placeOf(row);
    const cell = Math.floor(place);
    if (cell !== line) {
      line = cell;
      near = far;
      far = cell + 1 === cells ? first : across(cell + 1);
    }
    const share = eased(place - cell);
    const rest = 1 - share;
    for (let column = 0; column < PUDDLE_TEXELS; column++) values[column] = near[column]! * rest + far[column]! * share;
    use(row, values);
  }
}

function blobs(): Blob[] {
  return SIZES.flatMap(({ cells, chance, radius: [least, most], lobes }, size) =>
    Array.from({ length: cells * cells }, (_, index): Blob[] => {
      const salt = size * 100;
      if (roll(index, salt, 0) > chance) return [];
      const cell = PUDDLE_PERIOD / cells;
      const radius = least + (most - least) * roll(index, salt, 1) ** 1.8;
      const x = ((index % cells) + roll(index, salt, 2)) * cell;
      const z = (Math.floor(index / cells) + roll(index, salt, 3)) * cell;
      const own: Blob = { x, z, radius, squash: 0.42 + 0.5 * roll(index, salt, 4), turn: roll(index, salt, 5) * Math.PI };
      const around = Array.from({ length: Math.round(lobes * roll(index, salt, 6)) }, (__, lobe): Blob => {
        const angle = roll(index, salt, 10 + lobe) * Math.PI * 2;
        const reach = radius * (0.7 + 0.5 * roll(index, salt, 20 + lobe));
        return { x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach, radius: radius * (0.3 + 0.35 * roll(index, salt, 30 + lobe)), squash: 0.6 + 0.4 * roll(index, salt, 40 + lobe), turn: angle };
      });
      return [own, ...around];
    }).flat(),
  );
}

function addNoise(into: Float32Array, scale: number, salt: number, reach: number): void {
  eachRow(scale, salt, (row, values) => {
    for (let column = 0, at = row * PUDDLE_TEXELS; column < PUDDLE_TEXELS; column++, at++) into[at]! += (values[column]! - 0.5) * reach;
  });
}

const wrappedTexel = (texel: number): number => ((texel % PUDDLE_TEXELS) + PUDDLE_TEXELS) % PUDDLE_TEXELS;

function stampBlob({ x, z, radius, squash, turn }: Blob, levels: Float32Array, warpX: Float32Array, warpZ: Float32Array): void {
  const span = Math.ceil((radius + 1.6) * TEXELS_PER_TILE);
  const column = Math.round(x * TEXELS_PER_TILE);
  const row = Math.round(z * TEXELS_PER_TILE);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const depth = 0.5 + 0.5 * squash;
  for (let dz = -span; dz <= span; dz++) {
    const line = wrappedTexel(row + dz) * PUDDLE_TEXELS;
    const southward = (row + dz + 0.5) / TEXELS_PER_TILE - z;
    let texel = wrappedTexel(column - span);
    for (let dx = -span; dx <= span; dx++) {
      const index = line + texel;
      texel = texel + 1 === PUDDLE_TEXELS ? 0 : texel + 1;
      const awayX = (column + dx + 0.5) / TEXELS_PER_TILE - x + warpX[index]!;
      const awayZ = southward + warpZ[index]!;
      const along = awayX * cos + awayZ * sin;
      const across = (awayZ * cos - awayX * sin) / squash;
      const level = (radius - Math.sqrt(along * along + across * across)) * depth;
      if (level <= -1) continue;
      const before = levels[index]!;
      const apart = level > before ? level - before : before - level;
      const share = apart < BLEND ? (BLEND - apart) / BLEND : 0;
      levels[index] = (level > before ? level : before) + share * share * BLEND * 0.25;
    }
  }
}

export function stampPuddles(): Uint8Array<ArrayBuffer> {
  const count = PUDDLE_TEXELS * PUDDLE_TEXELS;
  const levels = new Float32Array(count).fill(-1);
  const warpX = new Float32Array(count);
  const warpZ = new Float32Array(count);
  const wide = new Float64Array(count);
  const data = new Uint8Array(count * 2);
  WARPS.forEach(({ scale, reach }, index) => {
    addNoise(warpX, scale, 200 + index, reach * 2);
    addNoise(warpZ, scale, 300 + index, reach * 2);
  });
  BROAD.forEach(({ scale, weight }, index) => eachRow(scale, 400 + index, (row, values) => {
    for (let column = 0, at = row * PUDDLE_TEXELS; column < PUDDLE_TEXELS; column++, at++) wide[at]! += values[column]! * weight;
  }));
  for (const blob of blobs()) stampBlob(blob, levels, warpX, warpZ);
  for (let index = 0; index < count; index++) {
    const level = levels[index]!;
    data[index * 2] = Math.round(((level > 1 ? 1 : level) * 0.5 + 0.5) * 255);
    data[index * 2 + 1] = Math.round(wide[index]! * 255);
  }
  return data;
}
