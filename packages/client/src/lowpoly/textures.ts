import { ByteReader, ByteWriter } from '../cache/bytes.ts';
import { colourOf, srgbBytesOf } from './colour.ts';

export const TEXTURE_SIZE = 128;
export const RAMP_LEVELS = 16;
const LEVELLING_PASSES = 3;

export const TEXTURE_PATTERNS = [
  'concrete', 'asphalt', 'enamel', 'corrugated', 'pavers', 'tread', 'grating', 'tiles', 'rubble', 'water', 'stripes',
  'grass', 'earth', 'gravel', 'furrows', 'basalt', 'deck', 'weave', 'terrazzo', 'planks', 'corrosion', 'slabs', 'brick', 'blocks', 'rock', 'shingles', 'plaster', 'membrane',
  'paintwork', 'sheeting', 'storey',
] as const;
export type TexturePattern = (typeof TEXTURE_PATTERNS)[number];

export interface TextureDefinition {
  readonly id: number;
  readonly name: string;
  readonly pattern: TexturePattern;
  readonly seed: number;
  readonly keys: readonly number[];
  readonly tilesPerRepeat: number;
  readonly scroll?: readonly [number, number];
  readonly mean?: number;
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
    case 'grass': {
      const clump = fbm(u, v, 9, 3, seed);
      const lean = noise(u, v, 17, 17, seed + 11);
      const upright = noise(u, v, 62, 26, seed + 1);
      const leaning = noise(fract(u + v), v, 60, 27, seed + 3);
      const crossing = noise(fract(u - v + 1), v, 58, 26, seed + 5);
      const blade = lean < 0.38 ? leaning : lean > 0.62 ? crossing : upright;
      const tip = blade > 0.84 ? 0.12 : 0;
      const root = smooth(clamp01((0.36 - blade) * 5));
      return [0.42 + (clump - 0.5) * 0.42 + (blade - 0.5) * 0.42 + tip - root * 0.12, clamp01(blade * 0.8 + clump * 0.3)];
    }
    case 'earth': {
      const clod = fbm(u, v, 9, 4, seed);
      const pebble = cells(u, v, 15, seed + 2);
      const stone = hash01(pebble.id, 3, seed) > 0.8 && pebble.nearest < 0.34 ? 1 - pebble.nearest / 0.34 : 0;
      const grit = noise(u, v, 64, 64, seed + 7);
      return [0.46 + (clod - 0.5) * 0.8 + (grit - 0.5) * 0.18 + stone * 0.34, 0.42 + (clod - 0.5) * 0.6 + stone * 0.5];
    }
    case 'gravel': {
      const stone = cells(u, v, 19, seed);
      const tint = hash01(stone.id, 0, seed + 1);
      const gap = clamp01(stone.edge * 3.4);
      const drift = fbm(u, v, 8, 3, seed + 3);
      return [(0.34 + tint * 0.42 + (drift - 0.5) * 0.2) * (0.44 + gap * 0.62), clamp01(gap * (0.6 + tint * 0.4))];
    }
    case 'furrows': {
      const wander = (fbm(u, v, 4, 3, seed) - 0.5) * 0.12;
      const ridge = Math.sin((v + wander / 4) * 4 * Math.PI * 2) * 0.5 + 0.5;
      const clod = noise(u, v, 34, 34, seed + 4);
      const crumb = fbm(u, v, 8, 3, seed + 9);
      const sprout = ridge > 0.72 && noise(u, v, 40, 32, seed + 12) > 0.8 ? 0.26 : 0;
      return [0.18 + ridge * 0.44 + (clod - 0.5) * 0.26 + (crumb - 0.5) * 0.4 + sprout, clamp01(ridge * 0.8 + clod * 0.25)];
    }
    case 'basalt': {
      const slab = cells(u, v, 4, seed);
      const tint = hash01(slab.id, 0, seed + 1);
      const rim = slab.edge < 0.035 ? 1 : 0;
      const sheen = slab.edge >= 0.035 && slab.edge < 0.1 ? 1 - (slab.edge - 0.035) / 0.065 : 0;
      const flow = fbm(u, v, 5, 4, seed + 6);
      if (rim) return [0.02, 0.05];
      return [0.3 + tint * 0.24 + (flow - 0.5) * 0.4 + sheen * 0.44, 0.75 + tint * 0.2 - sheen * 0.1];
    }
    case 'deck': {
      const [px, py] = [fract(u * 2), fract(v * 2)];
      const cell = Math.floor(u * 2) + Math.floor(v * 2) * 2;
      const [ex, ey] = [Math.min(px, 1 - px), Math.min(py, 1 - py)];
      const wear = fbm(u, v, 5, 4, seed);
      if (ex < 0.022 || ey < 0.022) return [0.02, 0.05];
      if (Math.hypot(ex - 0.1, ey - 0.1) < 0.034) return [0.82, 0.95];
      const rim = ex < 0.044 || ey < 0.044 ? 0.2 : 0;
      const ribbed = cell === 1 && ex > 0.2 && ey > 0.2 && fract(py * 9) < 0.42 ? -0.22 : 0;
      const hatch = cell === 2 && Math.abs(Math.max(Math.abs(px - 0.5), Math.abs(py - 0.5)) - 0.28) < 0.014 ? -0.3 : 0;
      const scuff = noise(u, v, 5, 46, seed + 5) > 0.88 ? 0.1 : 0;
      return [0.5 + hash01(cell, 2, seed) * 0.12 + rim + ribbed + hatch + scuff + (wear - 0.5) * 0.34, 0.7 + ribbed + hatch];
    }
    case 'weave': {
      const [wx, wy] = [Math.floor(u * 42), Math.floor(v * 42)];
      const over = (wx + wy) % 2 === 0;
      const pile = noise(u, v, 64, 64, seed);
      const tread = fbm(u, v, 3, 3, seed + 2);
      return [0.48 + (over ? 0.12 : -0.08) + (pile - 0.5) * 0.24 + (tread - 0.5) * 0.42, over ? 0.7 : 0.45];
    }
    case 'terrazzo': {
      const chip = cells(u, v, 17, seed);
      const pick = hash01(chip.id, 1, seed + 2);
      const inside = chip.nearest < 0.2 + pick * 0.16;
      const polish = fbm(u, v, 3, 4, seed + 4);
      const shadeValue = 0.42 + (polish - 0.5) * 0.4;
      return [inside && pick > 0.72 ? shadeValue + 0.42 : inside && pick < 0.3 ? shadeValue - 0.24 : shadeValue, 0.7];
    }
    case 'planks': {
      const rows = 6;
      const row = Math.floor(v * rows);
      const along = fract(u + hash01(row, 0, seed));
      const by = fract(v * rows);
      const grain = noise(u, v, 5, 60, seed + row * 13);
      const knot = noise(u, v, 10, 24, seed + 21) > 0.86 ? -0.2 : 0;
      if (by < 0.07 || along < 0.012) return [0, 0.05];
      if (Math.abs(along - 0.035) < 0.008 && (Math.abs(by - 0.25) < 0.06 || Math.abs(by - 0.78) < 0.06)) return [0.1, 0.4];
      return [0.4 + hash01(row, 1, seed) * 0.26 + (grain - 0.5) * 0.5 + knot, 0.72 + (grain - 0.5) * 0.2];
    }
    case 'corrosion': {
      const [px, py] = [fract(u * 2), fract(v * 2)];
      const [ex, ey] = [Math.min(px, 1 - px), Math.min(py, 1 - py)];
      const bloom = fbm(u, v, 8, 4, seed);
      const flake = smooth(clamp01((bloom - 0.52) * 9)) * (0.45 + 0.55 * noise(u, v, 11, 11, seed + 8));
      const grit = noise(u, v, 48, 48, seed + 4);
      if (ex < 0.02 || ey < 0.02) return [0.02, 0.05];
      if (Math.hypot(ex - 0.09, ey - 0.09) < 0.03) return [0.16, 0.95];
      return [0.34 + flake * 0.3 + (grit - 0.5) * 0.24 + (bloom - 0.5) * 0.3, 0.72 - flake * 0.24 + grit * 0.1];
    }
    case 'slabs': {
      const body = fbm(u, v, 7, 4, seed);
      const [ex, ey] = [Math.min(u, 1 - u), Math.min(v, 1 - v)];
      if (ex < 0.011 || ey < 0.011) return [0.06, 0.05];
      const rim = ex < 0.022 || ey < 0.022 ? 0.14 : 0;
      const pit = smooth(clamp01((noise(u, v, 40, 40, seed + 3) - 0.82) * 6));
      return [0.52 + (body - 0.5) * 0.66 + rim - pit * 0.16, 0.72 + (body - 0.5) * 0.3 - pit * 0.3];
    }
    case 'brick': {
      const [rows, perRow] = [8, 4];
      const row = Math.floor(v * rows);
      const along = u * perRow + (row % 2 === 1 ? 0.5 : 0);
      const [bx, by] = [fract(along), fract(v * rows)];
      if (bx < 0.07 || by < 0.15) return [0.24 + noise(u, v, 32, 32, seed) * 0.12, 0.08];
      const tint = hash01(wrap(Math.floor(along), perRow), row, seed);
      const speckle = noise(u, v, 48, 48, seed + 8);
      return [0.4 + tint * 0.34 + (speckle - 0.5) * 0.24 + (by > 0.88 ? 0.12 : 0), 0.78 + speckle * 0.15];
    }
    case 'blocks': {
      const [rows, perRow] = [4, 2];
      const row = Math.floor(v * rows);
      const along = u * perRow + (row % 2 === 1 ? 0.5 : 0);
      const [bx, by] = [fract(along), fract(v * rows)];
      if (bx < 0.034 || by < 0.068) return [0.14, 0.08];
      const tint = hash01(wrap(Math.floor(along), perRow), row, seed);
      const pore = noise(u, v, 52, 52, seed + 8);
      const stain = fbm(u, v, 3, 4, seed + 2);
      return [0.5 + tint * 0.16 + (pore - 0.5) * 0.24 + (by > 0.92 ? 0.12 : 0) - Math.max(0, stain - 0.54) * 0.7, 0.74 + pore * 0.16];
    }
    case 'rock': {
      const bend = (fbm(u, v, 3, 3, seed) - 0.5) * 0.24;
      const layer = fract(v * 5 + bend * 5);
      const bed = hash01(wrap(Math.floor(v * 5 + bend * 5), 5), 0, seed + 3);
      const face = cells(u, v, 6, seed + 5);
      const split = face.edge < 0.05 ? 0.2 : 0;
      const grit = fbm(u, v, 12, 3, seed + 9);
      return [0.36 + bed * 0.24 + hash01(face.id, 1, seed) * 0.18 + (grit - 0.5) * 0.5 - (layer < 0.1 ? 0.2 : 0) - split, clamp01(0.5 + layer * 0.3 - split + (grit - 0.5) * 0.4)];
    }
    case 'shingles': {
      const [rows, perRow] = [5, 5];
      const row = Math.floor(v * rows);
      const along = u * perRow + (row % 2 === 1 ? 0.5 : 0);
      const [bx, by] = [fract(along), fract(v * rows)];
      const tint = hash01(wrap(Math.floor(along), perRow), row, seed);
      const round = 1 - Math.abs(bx - 0.5) * 1.1;
      if (by < 0.1 || bx < 0.05) return [0.08, 0.1];
      return [0.24 + tint * 0.24 + round * 0.3 + (1 - by) * 0.12, clamp01(by * 0.5 + round * 0.5)];
    }
    case 'plaster': {
      const body = fbm(u, v, 3, 5, seed);
      const run = noise(u, v, 18, 2, seed + 4);
      return [0.68 + (body - 0.5) * 0.5 - Math.max(0, run - 0.74) * 0.5, 0.7 + (body - 0.5) * 0.3];
    }
    case 'paintwork': {
      const streak = noise(u, v, 26, 3, seed);
      const grime = fbm(u, v, 3, 4, seed + 4);
      const chip = smooth(clamp01((noise(u, v, 20, 20, seed + 8) - 0.86) * 9));
      const wear = 0.74 + (noise(u, v, 40, 40, seed + 2) - 0.5) * 0.05 - Math.max(0, streak - 0.62) * 0.42 - Math.max(0, grime - 0.53) * 0.6;
      return [wear - chip * 0.26, 0.7 - chip * 0.3];
    }
    case 'sheeting': {
      const along = fract(u * 8);
      const slope = along < 0.16 ? along / 0.16 : along < 0.54 ? 1 : along < 0.7 ? 1 - (along - 0.54) / 0.16 : 0;
      const lap = fract(v * 2);
      if (lap < 0.03) return [0.1 + slope * 0.1, 0.1];
      const bolt = Math.hypot((along - 0.35) * 0.5, lap - 0.09) < 0.034;
      const run = noise(u, v, 24, 2, seed + 6);
      const grime = fbm(u, v, 3, 4, seed);
      return [0.34 + slope * 0.34 + (bolt ? 0.3 : 0) - Math.max(0, run - 0.68) * 0.7 - Math.max(0, grime - 0.54) * 0.7, bolt ? 1 : 0.2 + slope * 0.6];
    }
    case 'storey': {
      const across = fract(u * 6);
      const stain = fbm(u, v, 3, 4, seed);
      const grit = (noise(u, v, 44, 44, seed + 8) - 0.5) * 0.08;
      const [head, foot, ledge] = [6 / 24, 17 / 24, 19 / 24];
      if (v >= head && v < foot) {
        if (across < 0.25) return [0.42 + grit, 0.62];
        const inner = Math.min((across - 0.25) / 6, (1 - across) / 6, v - head, foot - v);
        if (inner < 0.011) return [0.04, 0.3];
        return [0.1 + clamp01(1 - Math.abs(across * 0.4 + v * 1.4 - 0.98) * 6) * 0.14, 0.22];
      }
      if (v >= foot && v < ledge) return [v > ledge - 0.03 ? 0.14 : 0.86 + grit, v > ledge - 0.03 ? 0.2 : 1];
      const joint = v < 0.016 || fract(u * 2) < 0.012;
      const drip = noise(u, v, 20, 2, seed + 5) * smooth(clamp01((v - ledge) * 5));
      return [joint ? 0.2 : 0.62 + grit - Math.max(0, stain - 0.5) * 0.8 - drip * 0.16, joint ? 0.3 : 0.72];
    }
    case 'membrane': {
      const body = fbm(u, v, 8, 4, seed);
      const lap = fract(v * 2);
      if (lap < 0.02) return [0.1, 0.2];
      return [0.5 + (body - 0.5) * 0.6 + (lap < 0.06 ? 0.14 : 0), 0.6 + (lap < 0.06 ? 0.2 : 0) + (body - 0.5) * 0.3];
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
  const ramp = rampOf(definition.keys);
  return { ramp: definition.mean === undefined ? ramp : levelled(ramp, levels, definition.mean), levels, height };
}

const linearOfByte = (byte: number): number => (byte <= 10 ? byte / 255 / 12.92 : ((byte / 255 + 0.055) / 1.055) ** 2.4);
const byteOfLinear = (value: number): number => Math.round((value <= 0.0031308 ? value * 12.92 : 1.055 * clamp01(value) ** (1 / 2.4) - 0.055) * 255);

function levelled(ramp: TextureSprite['ramp'], levels: Uint8Array, mean: number): TextureSprite['ramp'] {
  const counts = new Array<number>(RAMP_LEVELS).fill(0);
  for (const level of levels) counts[level]!++;
  const linear = ramp.map((stop) => [linearOfByte(stop[0]), linearOfByte(stop[1]), linearOfByte(stop[2])] as [number, number, number]);
  for (let pass = 0; pass < LEVELLING_PASSES; pass++) {
    for (const slot of [0, 1, 2] as const) {
      const average = linear.reduce((sum, stop, level) => sum + stop[slot] * counts[level]!, 0) / levels.length;
      for (const stop of linear) stop[slot] = clamp01((stop[slot] * mean) / average);
    }
  }
  return linear.map((stop) => [byteOfLinear(stop[0]), byteOfLinear(stop[1]), byteOfLinear(stop[2])] as const);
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
const MEAN_STEPS = 100;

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
  writer.byte(Math.round((definition.mean ?? 0) * MEAN_STEPS));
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
  const mean = reader.byte() / MEAN_STEPS;
  const name = new TextDecoder().decode(reader.take(reader.varint()));
  return { id, name, pattern, seed, keys, tilesPerRepeat, ...(scrollU !== 0 || scrollV !== 0 ? { scroll: [scrollU, scrollV] as const } : {}), ...(mean > 0 ? { mean } : {}) };
}
