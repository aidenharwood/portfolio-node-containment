import { ByteReader, ByteWriter } from './bytes.ts';
import { colourOf, srgbBytesOf } from './colour.ts';

export const TEXTURE_SIZE = 128;
export const RAMP_LEVELS = 16;

export const TEXTURE_PATTERNS = ['concrete', 'asphalt', 'bricks', 'planks', 'plate', 'grass', 'soil', 'gravel', 'paving', 'rock', 'hazard', 'water', 'grille'] as const;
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
    case 'bricks': {
      const rows = 8;
      const perRow = 4;
      const row = Math.floor(v * rows);
      const along = u * perRow + (row % 2 === 1 ? 0.5 : 0);
      const brick = wrap(Math.floor(along), perRow);
      const bx = fract(along);
      const by = fract(v * rows);
      const mortar = bx < 0.05 || by < 0.1;
      if (mortar) return [1, 0.15 + noise(u, v, 32, 32, seed) * 0.1];
      const tint = hash01(brick, row, seed);
      const grain = noise(u, v, 64, 64, seed + 2);
      return [0.12 + tint * 0.35 + (grain - 0.5) * 0.2, 0.75 + grain * 0.25];
    }
    case 'planks': {
      const boards = 4;
      const board = Math.floor(v * boards);
      const across = fract(v * boards);
      const shift = hash01(board, 0, seed);
      const grain = fbm(wrap(u + shift, 1), v, 2, 4, seed + board, 6);
      const knot = noise(wrap(u + shift, 1), v, 3, 12, seed + 40) > 0.86 ? 1 : 0;
      const gap = across < 0.06 || across > 0.96;
      if (gap) return [0, 0.1];
      return [0.25 + hash01(board, 1, seed) * 0.25 + (grain - 0.5) * 0.7 - knot * 0.25, 0.7 + (grain - 0.5) * 0.3];
    }
    case 'plate': {
      const panels = 2;
      const px = fract(u * panels);
      const py = fract(v * panels);
      const seam = px < 0.02 || py < 0.02;
      const rivet = [0.08, 0.92].some((rx) => [0.08, 0.92].some((ry) => Math.hypot(px - rx, py - ry) < 0.025));
      const brushed = noise(u, v, 4, 96, seed);
      const blotch = fbm(u, v, 3, 3, seed + 4);
      if (seam) return [0.05, 0.1];
      if (rivet) return [0.9, 1];
      return [0.45 + (brushed - 0.5) * 0.3 + (blotch - 0.5) * 0.35, 0.6];
    }
    case 'grass': {
      const clump = fbm(u, v, 4, 4, seed);
      const blades = noise(u, v, 40, 14, seed + 6) * 0.6 + noise(u, v, 20, 20, seed + 8) * 0.4;
      const flowers = noise(u, v, 24, 24, seed + 13) > 0.9 ? 1 : 0;
      return [0.18 + clump * 0.45 + (blades - 0.5) * 0.35 + flowers * 0.3, 0.3 + clump * 0.4 + blades * 0.3];
    }
    case 'soil': {
      const clod = fbm(u, v, 4, 5, seed);
      const pebble = cells(u, v, 10, seed + 3);
      const stone = pebble.nearest < 0.18 ? 1 : 0;
      return [0.15 + clod * 0.6 + stone * 0.25, 0.3 + clod * 0.4 + stone * (0.3 - pebble.nearest)];
    }
    case 'gravel': {
      const stone = cells(u, v, 12, seed);
      const tint = hash01(stone.id, 0, seed + 1);
      const gap = clamp01(stone.edge * 4);
      return [(0.25 + tint * 0.6) * (0.35 + gap * 0.65), clamp01(gap * 1.4)];
    }
    case 'paving': {
      const slabs = 2;
      const sx = fract(u * slabs);
      const sy = fract(v * slabs);
      const grout = sx < 0.03 || sy < 0.03;
      if (grout) return [0, 0.1];
      const slab = wrap(Math.floor(u * slabs), slabs) + wrap(Math.floor(v * slabs), slabs) * slabs;
      const tint = hash01(slab, 3, seed);
      const speckle = noise(u, v, 64, 64, seed + 8);
      return [0.35 + tint * 0.3 + (speckle - 0.5) * 0.25 + (fbm(u, v, 4, 3, seed) - 0.5) * 0.2, 0.75 + speckle * 0.2];
    }
    case 'rock': {
      const ridged = 1 - Math.abs(fbm(u, v, 3, 5, seed) * 2 - 1);
      const crack = cells(u, v, 5, seed + 2).edge < 0.05 ? 1 : 0;
      return [0.2 + ridged * 0.7 - crack * 0.35, ridged * 0.9 - crack * 0.5 + 0.1];
    }
    case 'hazard': {
      const stripe = fract((u + v) * 4) < 0.5 ? 1 : 0;
      const wear = fbm(u, v, 6, 4, seed);
      const chipped = wear > 0.72 ? 1 : 0;
      return [stripe === 1 ? mix(1, 0.55, chipped) : 0.05 + wear * 0.1, 0.6 + wear * 0.3];
    }
    case 'water': {
      const swell = fbm(u, v, 3, 4, seed);
      const ripple = noise(u, v, 16, 16, seed + 5);
      return [0.25 + swell * 0.5 + (ripple - 0.5) * 0.25, swell];
    }
    case 'grille': {
      const bars = 8;
      const bx = fract(u * bars);
      const by = fract(v * bars);
      const bar = bx < 0.22 || by < 0.22;
      return bar ? [0.55 + (noise(u, v, 32, 32, seed) - 0.5) * 0.3, 0.9] : [0.02, 0];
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
