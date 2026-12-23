import { BEAT, chase, fill, turn } from '../../src/lowpoly/neonBeat.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { slab, slabLook, type Outline } from '../kit/hardware.ts';
import { arc, beating, circle, line, loop, moved, posed, ring, swapped, turned, type Stroke } from '../kit/neon.ts';
import { STEEL, type Neon } from '../kit/scenery.ts';
import { blade, board, lanterns, lightbox, picture, roofFrame, stack, tube, wallFrame, type SignBuilds } from './kit.ts';

const LETTER_Z: Outline = [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]];
const CUSHION: Outline = [[-1.5, 0.78], [-0.8, 0.6], [0, 0.64], [0.8, 0.6], [1.5, 0.78], [1.34, 0.3], [1.34, -0.3], [1.5, -0.78], [0.8, -0.6], [0, -0.64], [-0.8, -0.6], [-1.5, -0.78], [-1.34, -0.3], [-1.34, 0.3]];
const PILLOW: readonly Stroke[] = [
  loop('pink', CUSHION, 0.13),
  line('pink', [[-1.12, 0.38], [-0.72, 0.2]], 0.07),
  line('pink', [[1.12, 0.38], [0.72, 0.2]], 0.07),
  ...posed([arc('pink', [0, 0.42], 0.6, [0.62, 0.88], 0.08)], [ring('pink', 0, -0.12, 0.13, 0.08, 10)]),
];

function pillow(b: ModelBuilder): void {
  wallFrame(b, [-2.7, 3.4, 0.7, 5.4], 0.5);
  picture(b, [-1, 4.4, 0.5], PILLOW);
  for (const [place, [x, y, size]] of ([[1.75, 5.2, 0.72], [2.55, 6.35, 1], [3.55, 7.85, 1.35]] as const).entries()) {
    tube(b, [x, y, 0.5], LETTER_Z.map(([u, v]) => [u * size, v * size] as const), 'violet', { weight: 0.1 + size * 0.05, beat: fill(place * 2) });
    slab(b, [x - 0.05, y - 0.05, 0], [x + 0.05, y + 0.05, 0.5], 0, slabLook(STEEL));
  }
}

const LASHES = [0.64, 0.695, 0.75, 0.805, 0.86] as const;
const rays = (neon: Neon, turns: readonly number[], [x, y]: readonly [number, number], near: number, far: number, weight: number): readonly Stroke[] =>
  turns.map((share) => {
    const [cos, sin] = [Math.cos(share * Math.PI * 2), Math.sin(share * Math.PI * 2)];
    return line(neon, [[x + cos * near, y + sin * near], [x + cos * far, y + sin * far]], weight);
  });

function shutEye(b: ModelBuilder): void {
  wallFrame(b, [-3.7, 3.5, -0.2, 5.7], 0.5);
  picture(b, [-1.95, 4.95, 0.5], [line('violet', circle(0, 1.35, 2.1, 12, 0.61, 0.89), 0.16), ...rays('violet', LASHES, [0, 1.35], 2.25, 2.72, 0.11).map((stroke, place) => ({ ...stroke, beat: chase(place) }))]);
  stack(b, 4.1, 8.7, [6, 1, 5, 2, 7], 'cyan', 3);
}

const CAT: Outline = [[-0.62, 0], [-0.66, 0.24], [-0.4, 0.34], [-0.42, 1.12], [-0.72, 1.5], [-0.9, 1.78], [-0.76, 2.12], [-0.7, 2.62], [-0.4, 2.3], [-0.22, 2.34], [0.02, 2.66], [0.04, 2.16], [-0.02, 1.78], [0.4, 1.4], [0.8, 0.84], [0.9, 0.34], [0.7, 0]];
const TAIL: Outline = [[0.8, 0.14], [1.36, 0.06], [1.72, -0.3], [1.74, -0.86], [1.5, -1.3], [1.56, -1.72], [1.9, -1.9]];
const TAIL_UP: Outline = [[0.86, 0.2], [1.42, 0.3], [1.86, 0.72], [1.9, 1.24], [1.62, 1.6], [1.72, 1.98], [2.04, 2.08]];
const CAT_SIGN: readonly Stroke[] = [
  loop('pink', CAT, 0.13),
  ...posed([line('pink', TAIL, 0.13)], [line('pink', TAIL_UP, 0.13)]),
  ...beating(BEAT.breathe, ring('lime', -0.5, 1.86, 0.1, 0.09, 8)),
  ...[1.5, 1.62].map((y) => line('pink', [[-0.8, y + 0.06], [-1.3, y - 0.1 + (y - 1.5) * 2]], 0.06)),
];

function cat(b: ModelBuilder): void {
  roofFrame(b, [0.5, 7.3, 2.5, 10], 0, 2, 0.75);
  picture(b, [1.5, 7.42, 0], CAT_SIGN, true);
}

const KEY: readonly Stroke[] = [
  ring('amber', 0, 1.42, 0.36, 0.11),
  ring('amber', 0, 1.42, 0.13, 0.08, 10),
  line('amber', [[-0.09, 1.02], [-0.09, -1.75], [0.12, -1.75], [0.12, -1.48], [0.36, -1.48], [0.36, -1.08], [0.12, -1.08], [0.12, -0.8], [0.28, -0.8], [0.28, -0.46], [0.12, -0.46], [0.12, 1.02]], 0.09),
];

function houseKey(b: ModelBuilder): void {
  board(b, [4.3, 3.3, 5.4, 7.9], 'pink', 0.42, BEAT.faulty);
  picture(b, [4.85, 5.65, 0.42], KEY);
}

const BULB: readonly Stroke[] = [
  line('amber', [[-0.42, -0.92], [-0.5, -0.5], ...circle(0, 0.5, 1.12, 14, 0.62, -0.12), [0.5, -0.5], [0.42, -0.92]], 0.15),
  ...beating(BEAT.faulty, line('orange', [[-0.24, -0.86], [-0.3, 0.3], [-0.14, 0.62], [0, 0.3], [0.14, 0.62], [0.3, 0.3], [0.24, -0.86]], 0.1)),
  ...[0, 1, 2].map((row) => line('amber', [[-0.44 + row * 0.07, -1.14 - row * 0.24], [0.44 - row * 0.07, -1.2 - row * 0.24]], 0.11)),
  ...rays('pink', [0.47, 0.39, 0.32, 0.25, 0.18, 0.11, 0.03], [0, 0.5], 1.5, 2, 0.11).map((stroke, place) => ({ ...stroke, beat: chase(place) })),
];

function lightBulb(b: ModelBuilder): void {
  roofFrame(b, [-1.8, 10.35, 1.8, 14.2], 0, 2, 0.75);
  picture(b, [0, 12.35, 0], BULB, true);
}

function pawnBalls(b: ModelBuilder): void {
  wallFrame(b, [-1.75, 3.35, 0.55, 5.85], 0.5, 2);
  for (const [place, [x, y]] of ([[-1.2, 4.95], [0, 4.95], [-0.6, 3.92]] as const).entries()) picture(b, [x, y, 0.5], [...beating(chase(place * 3), ring('amber', 0, 0, 0.5, 0.15)), arc('amber', [0, 0], 0.27, [0.3, 0.5], 0.09, 4)]);
  tube(b, [0, 0, 0.5], [[-1.7, 5.72], [0.5, 5.72]], 'amber', { weight: 0.1 });
}

const eelSide = (hand: number, way: number): Outline => Array.from({ length: 17 }, (_, step) => {
  const share = step / 16;
  const swim = share * Math.PI * 2.6;
  const girth = 0.26 * Math.min(1, share * 1.5 + 0.02) * hand;
  const calm = 1 - share * 0.35;
  return [-1.7 + share * 3 - Math.cos(swim) * girth * 0.4 * way, Math.sin(swim) * 0.36 * way * calm + girth] as const;
});
const eel = (way: number): readonly Stroke[] => {
  const head = eelSide(1, way).at(-1)![1] - 0.26;
  return [loop('cyan', [...eelSide(1, way), [1.6, head + 0.18], [1.82, head - 0.04], [1.6, head - 0.24], ...[...eelSide(-1, way)].reverse()], 0.12), ring('cyan', 1.42, head + 0.04, 0.05, 0.08, 6)];
};
const FLAME: Outline = [[-0.3, 0], [-0.36, 0.32], [-0.13, 0.58], [-0.1, 0.92], [0.13, 0.62], [0.22, 0.4], [0.36, 0.28], [0.28, 0]];
const LICK: Outline = FLAME.map(([x, y]) => [-x * 0.9, y * 0.84] as const);

function smokedEels(b: ModelBuilder): void {
  board(b, [-0.35, 3.45, 3.85, 6.1], 'orange');
  picture(b, [1.7, 5.18, 0.42], swapped(eel(1), eel(-1)));
  for (const x of [0.35, 1.25, 2.15, 3.05]) picture(b, [x, 3.62, 0.42], swapped([loop('orange', FLAME, 0.1)], [loop('orange', LICK, 0.1)]));
  lanterns(b, [-3.4, 3.4], 3.02, 6);
}

const WRENCH: readonly Stroke[] = [
  loop('orange', [[-0.2, 0.72], [-0.62, 1.08], [-0.62, 1.62], [-0.3, 1.95], [-0.3, 1.42], [0, 1.22], [0.3, 1.42], [0.3, 1.95], [0.62, 1.62], [0.62, 1.08], [0.2, 0.72], [0.2, -1.22], ...circle(0, -1.62, 0.46, 9, 0.17, -0.67), [-0.2, -1.22]], 0.13),
  loop('orange', circle(0, -1.62, 0.18, 6), 0.08),
];
const NUT = [1.42, 1.49] as const;
const about = (strokes: readonly Stroke[], angle: number): readonly Stroke[] => moved(turned(moved(strokes, -NUT[0], -NUT[1]), angle), ...NUT);

function spanner(b: ModelBuilder): void {
  const wrench = turned(WRENCH, -0.8);
  roofFrame(b, [-1.6, 6.08, 2, 9.2], 0, 2);
  picture(b, [-0.2, 7.75, 0], posed(wrench, about(wrench, 0.24)), true);
  picture(b, [1.22, 9.24, 0], [loop('cyan', circle(0, 0, 0.36, 6), 0.12), ...rays('amber', [0.02, 0.12, 0.23, 0.34], [0, 0], 0.66, 1.15, 0.1).map((stroke, place) => ({ ...stroke, beat: chase(place * 2) }))], true);
  lightbox(b, [-4.1, 3.5, -1.3, 4.7], 'amber', 'bolt', [5, 1]);
}

const oval = (wide: number, tall: number, steps = 20): Outline => circle(0, 0, 1, steps).map(([x, y]) => [x * wide, y * tall] as const);
const COIN: readonly Stroke[] = [
  ...beating(turn(0), loop('amber', oval(1.3, 1.3), 0.15), loop('amber', oval(1.04, 1.04, 18), 0.07), line('amber', [[-0.5, -0.5], [-0.5, 0.5], [0, -0.06], [0.5, 0.5], [0.5, -0.5]], 0.14)),
  ...beating(turn(1), loop('amber', oval(0.78, 1.26), 0.14), line('amber', [[-0.28, -0.5], [-0.28, 0.5], [0, -0.06], [0.28, 0.5], [0.28, -0.5]], 0.11)),
  ...beating(turn(2), loop('amber', oval(0.16, 1.22, 12), 0.12)),
];
const SLOT: readonly Stroke[] = [line('red', [[-1.7, 0], [-0.5, 0]], 0.13), line('red', [[0.5, 0], [1.7, 0]], 0.13), ...beating(BEAT.blink, line('red', [[-0.24, 0.16], [0, -0.1], [0.24, 0.16]], 0.1))];

function tollCoin(b: ModelBuilder): void {
  roofFrame(b, [-2.5, 6.08, 0.9, 9.5], 0, 2);
  picture(b, [-0.8, 8.35, 0], COIN, true);
  picture(b, [-0.8, 6.72, 0], SLOT, true);
}

const BARS = ['amber', 'lime', 'green', 'cyan', 'violet', 'pink', 'red'] as const;
const SET: readonly Stroke[] = [
  loop('cyan', [[-1.9, -1.2], [-2.05, -1.05], [-2.05, 1.05], [-1.9, 1.2], [1.9, 1.2], [2.05, 1.05], [2.05, -1.05], [1.9, -1.2]], 0.14),
  ...BARS.map((neon, bar) => ({ ...line(neon, [[-1.5 + bar * 0.5, -0.78], [-1.5 + bar * 0.5, 0.78]], 0.3), beat: chase(bar) })),
  ...beating(BEAT.faulty, line('cyan', [[0, 1.3], [-0.85, 2.2]], 0.09), line('cyan', [[0, 1.3], [0.85, 2.2]], 0.09)),
];

function testCard(b: ModelBuilder): void {
  const z = -3.94;
  for (const x of [-1.5, 0, 1.5]) slab(b, [x - 0.05, 6, z - 0.16], [x + 0.05, 10.5, z - 0.06], 0, slabLook(STEEL));
  for (const y of [8.35, 10.4]) slab(b, [-2, y - 0.04, z - 0.16], [2, y + 0.04, z - 0.06], 0, slabLook(STEEL));
  picture(b, [0, 9.4, z], SET, true);
}

export const SPILL_SIGNS = {
  'pillow': { 1: pillow, 2: (b) => blade(b, -4.6, [6.2, 11.4], 'violet', 'dimViolet', { kana: [3, 0, 7, 4], failing: 2 }) },
  'shut-eye': { 1: shutEye },
  'house-key': { 1: houseKey },
  'light-bulb': { 3: lightBulb },
  'pawn-balls': { 1: pawnBalls, 2: (b) => blade(b, 3.05, [3.5, 8.6], 'amber', 'dimWarm', { word: 'CASH', failing: 1 }) },
  'smoked-eels': { 1: smokedEels },
  'spanner': { 1: spanner },
  'cat': { 2: cat },
  'toll-coin': { 1: tollCoin },
  'test-card': { 1: testCard },
} as const satisfies SignBuilds;
