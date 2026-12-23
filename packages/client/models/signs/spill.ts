import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { slab, slabLook, type Outline } from '../kit/hardware.ts';
import { arc, circle, line, loop, moved, ring, turned, type Stroke } from '../kit/neon.ts';
import { STEEL } from '../kit/scenery.ts';
import { blade, board, picture, roofFrame, tube, wallFrame, type SignBuilds } from './kit.ts';

const LETTER_Z: Outline = [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]];
const CUSHION: Outline = [[-1.5, 0.78], [-0.8, 0.6], [0, 0.64], [0.8, 0.6], [1.5, 0.78], [1.34, 0.3], [1.34, -0.3], [1.5, -0.78], [0.8, -0.6], [0, -0.64], [-0.8, -0.6], [-1.5, -0.78], [-1.34, -0.3], [-1.34, 0.3]];
const PILLOW: readonly Stroke[] = [
  loop('pink', CUSHION, 0.15),
  line('cold', [[-1.12, 0.38], [-0.72, 0.2]], 0.07),
  line('cold', [[1.12, 0.38], [0.72, 0.2]], 0.07),
  arc('cold', [0, 0.42], 0.6, [0.62, 0.88], 0.08),
];

function pillow(b: ModelBuilder): void {
  wallFrame(b, [-2.7, 3.4, 0.7, 5.4], 0.5);
  picture(b, [-1, 4.4, 0.5], PILLOW);
  for (const [x, y, size] of [[1.75, 5.2, 0.72], [2.55, 6.35, 1], [3.55, 7.85, 1.35]] as const) {
    tube(b, [x, y, 0.5], LETTER_Z.map(([u, v]) => [u * size, v * size] as const), 'violet', { weight: 0.1 + size * 0.05 });
    slab(b, [x - 0.05, y - 0.05, 0], [x + 0.05, y + 0.05, 0.5], 0, slabLook(STEEL));
  }
}

function shutEye(b: ModelBuilder): void {
  const at: Point = [-1.95, 4.95, 0.5];
  const lid = circle(0, 1.35, 2.1, 12, 0.61, 0.89);
  wallFrame(b, [-3.7, 3.5, -0.2, 5.7], 0.5);
  tube(b, at, lid, 'violet', { weight: 0.17 });
  for (const turn of [0.64, 0.695, 0.75, 0.805, 0.86]) {
    const [cos, sin] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
    tube(b, at, [[cos * 2.25, 1.35 + sin * 2.25], [cos * 2.72, 1.35 + sin * 2.72]], 'cold', { weight: 0.11 });
  }
}

const CAT: Outline = [[-0.62, 0], [-0.66, 0.24], [-0.4, 0.34], [-0.42, 1.12], [-0.72, 1.5], [-0.9, 1.78], [-0.76, 2.12], [-0.7, 2.62], [-0.4, 2.3], [-0.22, 2.34], [0.02, 2.66], [0.04, 2.16], [-0.02, 1.78], [0.4, 1.4], [0.8, 0.84], [0.9, 0.34], [0.7, 0]];
const TAIL: Outline = [[0.8, 0.14], [1.36, 0.06], [1.72, -0.3], [1.74, -0.86], [1.5, -1.3], [1.56, -1.72], [1.9, -1.9]];

function cat(b: ModelBuilder): void {
  const at: Point = [1.5, 7.42, 0];
  roofFrame(b, [0.5, 7.3, 2.5, 10], 0, 2, 0.75);
  tube(b, at, CAT, 'pink', { closed: true, weight: 0.13, twoSided: true });
  tube(b, at, TAIL, 'pink', { weight: 0.13, twoSided: true });
  tube(b, at, circle(-0.5, 1.86, 0.1, 8), 'lime', { closed: true, weight: 0.08, twoSided: true });
  for (const y of [1.5, 1.62]) tube(b, at, [[-0.8, y + 0.06], [-1.3, y - 0.1 + (y - 1.5) * 2]], 'cold', { weight: 0.05, twoSided: true });
}

const KEY: readonly Stroke[] = [
  ring('amber', 0, 1.42, 0.36, 0.1),
  ring('orange', 0, 1.42, 0.13, 0.07, 10),
  line('amber', [[-0.09, 1.02], [-0.09, -1.75], [0.12, -1.75], [0.12, -1.48], [0.36, -1.48], [0.36, -1.08], [0.12, -1.08], [0.12, -0.8], [0.28, -0.8], [0.28, -0.46], [0.12, -0.46], [0.12, 1.02]], 0.08),
];

function houseKey(b: ModelBuilder): void {
  board(b, [4.3, 3.3, 5.4, 7.9], 'pink');
  picture(b, [4.85, 5.65, 0.42], KEY);
}

const BULB: readonly Stroke[] = [
  line('amber', [[-0.42, -0.92], [-0.5, -0.5], ...circle(0, 0.5, 1.12, 14, 0.62, -0.12), [0.5, -0.5], [0.42, -0.92]], 0.15),
  line('orange', [[-0.24, -0.86], [-0.3, 0.3], [-0.14, 0.62], [0, 0.3], [0.14, 0.62], [0.3, 0.3], [0.24, -0.86]], 0.09),
  ...[0, 1, 2].map((row) => line('cold', [[-0.44 + row * 0.07, -1.14 - row * 0.24], [0.44 - row * 0.07, -1.2 - row * 0.24]], 0.11)),
  ...[0.03, 0.11, 0.18, 0.25, 0.32, 0.39, 0.47].map((turn) => {
    const [cos, sin] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
    return line('pink', [[cos * 1.5, 0.5 + sin * 1.5], [cos * 2, 0.5 + sin * 2]], 0.1);
  }),
];

function lightBulb(b: ModelBuilder): void {
  roofFrame(b, [-1.8, 10.35, 1.8, 14.2], 0, 2, 0.75);
  picture(b, [0, 12.35, 0], BULB, true);
}

function pawnBalls(b: ModelBuilder): void {
  wallFrame(b, [-1.75, 3.35, 0.55, 5.85], 0.5, 2);
  const ball = [ring('amber', 0, 0, 0.5, 0.14), arc('orange', [0, 0], 0.27, [0.3, 0.5], 0.08, 4)];
  for (const [x, y] of [[-1.2, 4.95], [0, 4.95], [-0.6, 3.92]] as const) picture(b, [0, 0, 0.5], moved(ball, x, y));
  tube(b, [0, 0, 0.5], [[-1.7, 5.72], [0.5, 5.72]], 'pink', { weight: 0.1 });
}

const eelSide = (hand: number): Outline => Array.from({ length: 17 }, (_, step) => {
  const share = step / 16;
  const swim = share * Math.PI * 2.6;
  const girth = 0.26 * Math.min(1, share * 1.5 + 0.02) * hand;
  return [-1.7 + share * 3 - Math.cos(swim) * girth * 0.4, Math.sin(swim) * 0.36 + girth] as const;
});
const EEL: readonly Stroke[] = [
  loop('cyan', [...eelSide(1), [1.6, 0.42], [1.82, 0.2], [1.6, 0], ...[...eelSide(-1)].reverse()], 0.11),
  ring('cold', 1.42, 0.26, 0.05, 0.07, 6),
];
const FLAME: Outline = [[-0.3, 0], [-0.36, 0.32], [-0.13, 0.58], [-0.1, 0.92], [0.13, 0.62], [0.22, 0.4], [0.36, 0.28], [0.28, 0]];

function smokedEels(b: ModelBuilder): void {
  board(b, [-0.35, 3.25, 3.85, 5.95], 'orange');
  picture(b, [1.7, 5.05, 0.42], EEL);
  for (const [place, x] of [0.35, 1.25, 2.15, 3.05].entries()) picture(b, [x, 3.42, 0.42], [loop(place % 2 ? 'amber' : 'orange', FLAME, 0.09)]);
}

const WRENCH: readonly Stroke[] = [
  loop('orange', [[-0.2, 0.72], [-0.62, 1.08], [-0.62, 1.62], [-0.3, 1.95], [-0.3, 1.42], [0, 1.22], [0.3, 1.42], [0.3, 1.95], [0.62, 1.62], [0.62, 1.08], [0.2, 0.72], [0.2, -1.22], ...circle(0, -1.62, 0.46, 9, 0.17, -0.67), [-0.2, -1.22]], 0.13),
  loop('orange', circle(0, -1.62, 0.18, 6), 0.08),
];
const SPARKS: readonly Stroke[] = [
  loop('cyan', circle(0, 0, 0.4, 6), 0.12),
  ...[0.02, 0.12, 0.23, 0.34].map((turn, index) => {
    const [cos, sin] = [Math.cos(turn * Math.PI * 2), Math.sin(turn * Math.PI * 2)];
    const far = index % 2 ? 1.25 : 1;
    return line('amber', [[cos * 0.66, sin * 0.66], [cos * far, sin * far]], 0.09);
  }),
];

function spanner(b: ModelBuilder): void {
  roofFrame(b, [-1.6, 6.08, 2, 9.2], 0, 2);
  picture(b, [-0.2, 7.75, 0], turned(WRENCH, -0.8), true);
  picture(b, [1.42, 9.24, 0], SPARKS, true);
}

const COIN: readonly Stroke[] = [
  ring('amber', 0, 0, 1.3, 0.15, 20),
  ring('orange', 0, 0, 1.02, 0.07, 18),
  line('amber', [[-0.5, -0.5], [-0.5, 0.5], [0, -0.06], [0.5, 0.5], [0.5, -0.5]], 0.14),
];
const SLOT: readonly Stroke[] = [line('red', [[-1.7, 0], [-0.5, 0]], 0.12), line('red', [[0.5, 0], [1.7, 0]], 0.12), line('cold', [[-0.24, 0.16], [0, -0.1], [0.24, 0.16]], 0.09)];

function tollCoin(b: ModelBuilder): void {
  roofFrame(b, [-2.5, 6.08, 0.9, 9.5], 0, 2);
  picture(b, [-0.8, 8.35, 0], COIN, true);
  picture(b, [-0.8, 6.72, 0], SLOT, true);
}

const BARS = ['cold', 'amber', 'cyan', 'green', 'pink', 'red', 'violet'] as const;
const SET: readonly Stroke[] = [
  loop('cold', [[-1.9, -1.2], [-2.05, -1.05], [-2.05, 1.05], [-1.9, 1.2], [1.9, 1.2], [2.05, 1.05], [2.05, -1.05], [1.9, -1.2]], 0.14),
  ...BARS.map((neon, bar) => line(neon, [[-1.5 + bar * 0.5, -0.72], [-1.5 + bar * 0.5, 0.78]], 0.2)),
  line('cold', [[0, 1.3], [-0.85, 2.2]], 0.08),
  line('cold', [[0, 1.3], [0.85, 2.2]], 0.08),
];

function testCard(b: ModelBuilder): void {
  const z = -3.94;
  for (const x of [-1.5, 0, 1.5]) slab(b, [x - 0.05, 6, z - 0.16], [x + 0.05, 10.5, z - 0.06], 0, slabLook(STEEL));
  for (const y of [8.35, 10.4]) slab(b, [-2, y - 0.04, z - 0.16], [2, y + 0.04, z - 0.06], 0, slabLook(STEEL));
  picture(b, [0, 9.4, z], SET, true);
}

export const SPILL_SIGNS = {
  'pillow': { 1: pillow, 2: (b) => blade(b, -4.6, [6.2, 11.4], 'violet', 'dimViolet', { kana: [3, 0, 7, 4] }) },
  'shut-eye': { 1: shutEye },
  'house-key': { 1: houseKey },
  'light-bulb': { 3: lightBulb },
  'pawn-balls': { 1: pawnBalls, 2: (b) => blade(b, 3.05, [3.5, 8.6], 'amber', 'dimWarm', { word: 'CASH' }) },
  'smoked-eels': { 1: smokedEels },
  'spanner': { 1: spanner },
  'cat': { 2: cat },
  'toll-coin': { 1: tollCoin },
  'test-card': { 1: testCard },
} as const satisfies SignBuilds;
