import { ByteReader, ByteWriter } from './bytes.ts';
import { colourOf, srgbBytesOf } from './colour.ts';

export const TEXTURE_SIZE = 128;
export const RAMP_LEVELS = 16;

export const TEXTURE_PATTERNS = ['concrete', 'asphalt', 'enamel', 'corrugated', 'pavers', 'tread', 'grating', 'tiles', 'rubble', 'water', 'stripes'] as const;
export type TexturePattern = (typeof TEXTURE_PATTERNS)[number];

export interface TextureDefinition {
  readonly id: number;
  readonly name: string;
  readonly pattern: TexturePattern;
  readonly seed: number;
  readonly keys: readonly number[];
  readonly tilesPerRepeat: number;
  readonly scroll?: readonly [number, number];
}

export interface TextureSprite {
  readonly ramp: readonly (readonly [number, number, number])[];
  readonly levels: Uint8Array;
  readonly height: Uint8Array;
}

const fract = (value: number): number => value - Math.floor(value);
const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));
const smooth = (value: number): number => value * value * (3 - 2 * value);
const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;
const wrap = (value: number, period: number): number => ((value % period) + period) % period;

function hash01(x: number, y: number, seed: number): number {
  let value = Math.imul(x, 0x1b873593) ^ Math.imul(y, 0x5bd1e995) ^ Math.imul(seed + 1, 0x68e31da4);
  value = Math.imul(value ^ (value >>> 13), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 16), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff;
}

function noise(u: number, v: number, periodU: number, periodV: number, seed: number): number {
  const x = u * periodU;
  const y = v * periodV;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const sx = smooth(x - x0);
  const sy = smooth(y - y0);
  const at = (dx: number, dy: number) => hash01(wrap(x0 + dx, periodU), wrap(y0 + dy, periodV), seed);
  return mix(mix(at(0, 0), at(1, 0), sx), mix(at(0, 1), at(1, 1), sx), sy);
}

function fbm(u: number, v: number, period: number, octaves: number, seed: number, stretch = 1): number {
  let sum = 0;
  let weight = 0;
  let amplitude = 1;
  let current = period;
  for (let octave = 0; octave < octaves; octave++) {
    sum += noise(u, v, current * stretch, current, seed + octave * 101) * amplitude;
    weight += amplitude;
    amplitude *= 0.5;
    current *= 2;
  }
  return sum / weight;
}

interface Cell {
  readonly nearest: number;
  readonly edge: number;
  readonly id: number;
}

function cells(u: number, v: number, count: number, seed: number): Cell {
  const x = u * count;
  const y = v * count;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  let first = Infinity;
  let second = Infinity;
  let id = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const gx = wrap(cx + dx, count);
      const gy = wrap(cy + dy, count);
      const px = cx + dx + 0.15 + 0.7 * hash01(gx, gy, seed);
      const py = cy + dy + 0.15 + 0.7 * hash01(gx, gy, seed + 7);
      const distance = Math.hypot(px - x, py - y);
      if (distance < first) {
        second = first;
        first = distance;
        id = gy * count + gx;
      } else if (distance < second) {
        second = distance;
      }
    }
  }
  return { nearest: first, edge: second - first, id };
}

type Sample = readonly [number, number];

function sample(pattern: TexturePattern, u: number, v: number, seed: number): Sample {
  switch (pattern) {
    case 'concrete': {
      const body = fbm(u, v, 4, 5, seed);
      const pit = smooth(clamp01((noise(u, v, 40, 40, seed + 3) - 0.8) * 6));
      const shadeValue = 0.5 + (body - 0.5) * 1.1 + (noise(u, v, 32, 32, seed + 9) - 0.5) * 0.2 - pit * 0.14;
      return [shadeValue, 0.65 + (body - 0.5) * 0.4 - pit * 0.3];
    }
    case 'asphalt': {
      const grit = noise(u, v, 64, 64, seed);
      const stone = noise(u, v, 32, 32, seed + 5) > 0.74 ? 1 : 0;
      const wear = fbm(u, v, 2, 3, seed + 11);
      return [0.3 + (grit - 0.5) * 0.35 + stone * 0.3 + (wear - 0.5) * 0.3, 0.45 + grit * 0.3 + stone * 0.25];
    }
    case 'enamel': {
      const seam = u < 0.012 || v < 0.012 || (v > 0.62 && v < 0.632);
      const screw = [0.06, 0.94].some((x) => [0.06, 0.56, 0.69, 0.94].some((y) => Math.hypot(u - x, v - y) < 0.013));
      const streak = noise(u, v, 24, 2, seed) * smooth(clamp01(1.3 - v * 1.1));
      const grime = fbm(u, v, 3, 4, seed + 4);
      if (seam) return [0.02, 0.05];
      if (screw) return [0.22, 0.9];
      return [0.86 - Math.max(0, streak - 0.62) * 1.1 - Math.max(0, grime - 0.52) * 0.9, 0.7];
    }
    case 'corrugated': {
      const ribs = 8;
      const along = fract(u * ribs);
      const slope = along < 0.18 ? along / 0.18 : along < 0.5 ? 1 : along < 0.68 ? 1 - (along - 0.5) / 0.18 : 0;
      const grime = fbm(u, v, 4, 4, seed);
      const run = noise(u, v, 20, 2, seed + 6);
      return [0.3 + slope * 0.5 - Math.max(0, grime - 0.55) * 0.9 - Math.max(0, run - 0.7) * 0.6, slope];
    }
    case 'pavers': {
      const rows = 4;
      const perRow = 2;
      const row = Math.floor(v * rows);
      const along = u * perRow + (row % 2 === 1 ? 0.5 : 0);
      const block = wrap(Math.floor(along), perRow);
      const [bx, by] = [fract(along), fract(v * rows)];
      const joint = bx < 0.022 || by < 0.045;
      if (joint) return [0, 0.05];
      const edge = bx < 0.05 || by < 0.1 ? 0.12 : 0;
      const tint = hash01(block, row, seed);
      const speckle = noise(u, v, 64, 64, seed + 8);
      const stain = fbm(u, v, 3, 4, seed + 2);
      return [0.4 + tint * 0.26 + edge + (speckle - 0.5) * 0.18 - Math.max(0, stain - 0.55) * 0.9, 0.78 + speckle * 0.15];
    }
    case 'tread': {
      const cellsAcross = 8;
      const [cx, cy] = [Math.floor(u * cellsAcross), Math.floor(v * cellsAcross)];
      const [dx, dy] = [fract(u * cellsAcross) - 0.5, fract(v * cellsAcross) - 0.5];
      const [along, across] = (cx + cy) % 2 === 0 ? [dx + dy, dx - dy] : [dx - dy, dx + dy];
      const lug = Math.abs(along) < 0.5 && Math.abs(across) < 0.16 * (1 - Math.abs(along));
      const seam = u < 0.01 || v < 0.01;
      const wear = fbm(u, v, 4, 4, seed);
      if (seam) return [0, 0];
      return [(lug ? 0.78 : 0.36) + (wear - 0.5) * 0.35, lug ? 0.95 : 0.4];
    }
    case 'grating': {
      const [bx, by] = [fract(u * 10), fract(v * 4)];
      const bar = bx < 0.36 || by < 0.12;
      const frame = u < 0.04 || v < 0.04;
      if (frame) return [0.8, 1];
      return bar ? [0.55 + (noise(u, v, 32, 32, seed) - 0.5) * 0.3, 0.9] : [0, 0];
    }
    case 'tiles': {
      const count = 2;
      const [tx, ty] = [fract(u * count), fract(v * count)];
      if (tx < 0.018 || ty < 0.018) return [0, 0.05];
      const tile = wrap(Math.floor(u * count), count) + wrap(Math.floor(v * count), count) * count;
      const scuff = fbm(u, v, 3, 5, seed);
      const scratch = noise(u, v, 6, 48, seed + 5) > 0.9 ? 0.12 : 0;
      return [0.72 + hash01(tile, 1, seed) * 0.16 - Math.max(0, scuff - 0.5) * 0.9 - scratch, 0.75];
    }
    case 'rubble': {
      const stone = cells(u, v, 9, seed);
      const tint = hash01(stone.id, 0, seed + 1);
      const gap = clamp01(stone.edge * 5);
      const dust = fbm(u, v, 4, 4, seed + 3);
      return [(0.2 + tint * 0.4 + (dust - 0.5) * 0.4) * (0.4 + gap * 0.6), clamp01(gap * 1.2)];
    }
    case 'water': {
      const swell = fbm(u, v, 3, 4, seed);
      const ripple = noise(u, v, 16, 16, seed + 5);
      return [0.25 + swell * 0.5 + (ripple - 0.5) * 0.25, swell];
    }
    case 'stripes': {
      const stripe = fract((u + v) * 3) < 0.5;
      const wear = fbm(u, v, 6, 4, seed);
      return [stripe ? (wear > 0.7 ? 0.5 : 1 - Math.max(0, wear - 0.5) * 0.6) : 0.04 + wear * 0.08, 0.6 + wear * 0.2];
    }
  }
}

function rampOf(keys: readonly number[]): (readonly [number, number, number])[] {
  const stops = keys.map(srgbBytesOf);
  if (stops.length === 1) return Array.from({ length: RAMP_LEVELS }, () => stops[0]!);
  return Array.from({ length: RAMP_LEVELS }, (_, level) => {
    const position = (level / (RAMP_LEVELS - 1)) * (stops.length - 1);
    const from = Math.min(stops.length - 2, Math.floor(position));
    const amount = position - from;
    const low = stops[from]!;
    const high = stops[from + 1]!;
    return [Math.round(mix(low[0], high[0], amount)), Math.round(mix(low[1], high[1], amount)), Math.round(mix(low[2], high[2], amount))] as const;
  });
}

export function paintSprite(definition: TextureDefinition): TextureSprite {
  const levels = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE);
  const height = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE);
  for (let y = 0; y < TEXTURE_SIZE; y++) {
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const [shadeValue, heightValue] = sample(definition.pattern, (x + 0.5) / TEXTURE_SIZE, (y + 0.5) / TEXTURE_SIZE, definition.seed);
      const index = y * TEXTURE_SIZE + x;
      levels[index] = Math.round(clamp01(shadeValue) * (RAMP_LEVELS - 1));
      height[index] = Math.round(clamp01(heightValue) * 255);
    }
  }
  return { ramp: rampOf(definition.keys), levels, height };
}

export function spriteRgba(sprite: TextureSprite): Uint8Array {
  const rgba = new Uint8Array(sprite.levels.length * 4);
  sprite.levels.forEach((level, index) => {
    const colour = sprite.ramp[level]!;
    rgba[index * 4] = colour[0];
    rgba[index * 4 + 1] = colour[1];
    rgba[index * 4 + 2] = colour[2];
    rgba[index * 4 + 3] = sprite.height[index]!;
  });
  return rgba;
}

export function averageColour(sprite: TextureSprite): number {
  const counts = new Array<number>(RAMP_LEVELS).fill(0);
  for (const level of sprite.levels) counts[level]!++;
  const total = sprite.levels.length;
  const channel = (slot: 0 | 1 | 2) => Math.round(counts.reduce((sum, count, level) => sum + count * sprite.ramp[level]![slot], 0) / total);
  const hex = (channel(0) << 16) | (channel(1) << 8) | channel(2);
  return colourOf(hex);
}

const SCROLL_STEPS = 256;
const REPEAT_STEPS = 16;

export function encodeTexture(definition: TextureDefinition): Uint8Array {
  const writer = new ByteWriter();
  writer.varint(definition.id);
  writer.byte(TEXTURE_PATTERNS.indexOf(definition.pattern));
  writer.varint(definition.seed);
  writer.byte(definition.keys.length);
  for (const key of definition.keys) writer.u16(key);
  writer.varint(Math.round(definition.tilesPerRepeat * REPEAT_STEPS));
  writer.signed(Math.round((definition.scroll?.[0] ?? 0) * SCROLL_STEPS));
  writer.signed(Math.round((definition.scroll?.[1] ?? 0) * SCROLL_STEPS));
  const name = new TextEncoder().encode(definition.name);
  writer.varint(name.length);
  writer.append(name);
  return writer.finish();
}

export function decodeTexture(bytes: Uint8Array): TextureDefinition {
  const reader = new ByteReader(bytes);
  const id = reader.varint();
  const pattern = TEXTURE_PATTERNS[reader.byte()];
  if (!pattern) throw new Error('unknown texture pattern');
  const seed = reader.varint();
  const keys = Array.from({ length: reader.byte() }, () => reader.u16());
  const tilesPerRepeat = reader.varint() / REPEAT_STEPS;
  const scrollU = reader.signed() / SCROLL_STEPS;
  const scrollV = reader.signed() / SCROLL_STEPS;
  const name = new TextDecoder().decode(reader.take(reader.varint()));
  return { id, name, pattern, seed, keys, tilesPerRepeat, ...(scrollU !== 0 || scrollV !== 0 ? { scroll: [scrollU, scrollV] as const } : {}) };
}
