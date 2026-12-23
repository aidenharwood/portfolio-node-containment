import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import type { Outline } from '../kit/hardware.ts';
import { arc, circle, line, loop, ring, turned, type Stroke } from '../kit/neon.ts';
import type { Neon } from '../kit/scenery.ts';
import { board, picture, roofFrame, tube, wallFrame, type SignBuilds } from './kit.ts';

const TEETH = 8;
const gear: Outline = Array.from({ length: TEETH * 4 }, (_, step) => {
  const angle = ((step + 0.5) / (TEETH * 4)) * Math.PI * 2;
  const radius = step % 4 < 2 ? 1.05 : 0.78;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
});

type Drawn = readonly [path: Outline, neon: Neon, closed: boolean];

const TOOLS: readonly (readonly Drawn[])[] = [
  [[[[-0.62, -0.5], [-0.72, 0.1], [-0.3, 0.55], [-0.24, 1.05], [0.22, 0.62], [0.36, 0.2], [0.56, 0.42], [0.7, -0.1], [0.56, -0.5]], 'orange', true], [[[-0.9, -1], [-0.66, -0.68], [0.66, -0.68], [0.9, -1]], 'amber', true]],
  [[gear, 'cyan', true], [circle(0, 0, 0.36, 12), 'cyan', true]],
  [[[[-0.24, 1], [-0.24, 0.3], [-0.9, -0.8], [-0.74, -1], [0.74, -1], [0.9, -0.8], [0.24, 0.3], [0.24, 1]], 'green', true], [[[-0.62, -0.42], [0.62, -0.42]], 'lime', false], [circle(-0.2, -0.7, 0.1, 8), 'lime', true], [circle(0.22, -0.62, 0.08, 8), 'lime', true]],
  [[[[-0.9, -0.1], [-0.72, -0.72], [0.4, -0.72], [0.58, -0.1]], 'pink', true], [[[0.6, -0.2], [1.2, 0.02]], 'pink', false], [[[-0.5, 0.2], [-0.36, 0.45], [-0.54, 0.7], [-0.4, 0.95]], 'cold', false], [[[0.1, 0.2], [0.24, 0.45], [0.06, 0.7], [0.2, 0.95]], 'cold', false]],
];

function toolRow(b: ModelBuilder): void {
  TOOLS.forEach((tool, place) => {
    const x = -4.8 + place * 3.2;
    roofFrame(b, [x - 1.25, 6.08, x + 1.25, 8.6], 0, 2);
    for (const [path, neon, closed] of tool) tube(b, [x, 7.55, 0], path, neon, { closed, weight: 0.12, twoSided: true });
  });
}

const TREND: Outline = [[-4.8, -1.3], [-3.9, -0.5], [-3.1, -0.95], [-2, 0.15], [-1.2, -0.3], [0, 0.75], [0.9, 0.2], [2.1, 1.15], [2.8, 0.75], [4.5, 1.9]];
const CANDLES: readonly (readonly [x: number, low: number, tall: number, rising: boolean])[] = [[-4.4, -1.7, 0.6, true], [-3.5, -1.5, 0.42, false], [-2.55, -1.6, 0.86, true], [-1.6, -1.2, 0.44, false], [-0.6, -1.4, 1.1, true], [0.45, -0.95, 0.5, false], [1.5, -1.2, 1.4, true], [2.45, -0.5, 0.5, false], [3.5, -1, 1.7, true]];

function marketLine(b: ModelBuilder): void {
  const at: Point = [0, 8.25, 0];
  roofFrame(b, [-5.2, 6.08, 5.2, 10.4], 0, 4);
  tube(b, at, TREND, 'green', { weight: 0.17, twoSided: true });
  tube(b, at, [[3.7, 2.05], [4.62, 2], [4.5, 1.06]], 'green', { weight: 0.17, twoSided: true });
  for (const [x, low, tall, rising] of CANDLES) tube(b, at, [[x - 0.17, low], [x - 0.17, low + tall], [x + 0.17, low + tall], [x + 0.17, low]], rising ? 'cyan' : 'red', { closed: true, weight: 0.08, twoSided: true });
  tube(b, at, [[-5, -1.95], [5, -1.95]], 'dimWarm', { weight: 0.07, twoSided: true });
}

const STAMP: readonly Stroke[] = [
  loop('red', [[-0.2, -0.28], [-0.24, 0.12], ...circle(0, 0.56, 0.36, 8, 0.62, -0.12), [0.24, 0.12], [0.2, -0.28]], 0.11),
  loop('red', [[-0.66, -0.68], [-0.66, -0.36], [0.66, -0.36], [0.66, -0.68]], 0.11),
  line('cold', [[-0.74, -0.94], [0.74, -0.94]], 0.09),
];
const SEAL: readonly Stroke[] = [
  ring('red', 0, 0, 0.72, 0.11),
  line('cold', [[-0.46, 0.02], [0, 0.42], [0.46, 0.02]], 0.1),
  line('cold', [[-0.3, 0.1], [-0.3, -0.38], [0.3, -0.38], [0.3, 0.1]], 0.1),
];

function rubberStamp(b: ModelBuilder): void {
  board(b, [4.95, 3.35, 6.85, 5.7], 'cold');
  picture(b, [5.9, 4.56, 0.42], STAMP);
  board(b, [-6.85, 3.35, -4.95, 5.7], 'cold');
  picture(b, [-5.9, 4.52, 0.42], turned(SEAL, 0.16));
}

const CLIPBOARD: readonly Stroke[] = [
  loop('cold', [[-0.95, -1.2], [-0.95, 0.95], [0.95, 0.95], [0.95, -1.2]], 0.12),
  loop('amber', [[-0.42, 0.78], [-0.42, 1.12], [-0.16, 1.12], [-0.16, 1.3], [0.16, 1.3], [0.16, 1.12], [0.42, 1.12], [0.42, 0.78]], 0.1),
  ...[0.36, -0.2, -0.76].flatMap((y, row) => [
    row < 2 ? line('green', [[-0.68, y + 0.02], [-0.52, y - 0.14], [-0.24, y + 0.2]], 0.1) : loop('amber', [[-0.64, y - 0.12], [-0.64, y + 0.14], [-0.34, y + 0.14], [-0.34, y - 0.12]], 0.07),
    line(row < 2 ? 'cyan' : 'amber', [[0, y], [0.66, y]], 0.09),
  ]),
];

function workOrder(b: ModelBuilder): void {
  wallFrame(b, [-1.1, 3.35, 1.1, 5.8], 0.45, 1);
  picture(b, [0, 4.6, 0.45], CLIPBOARD);
}

const PADLOCK: readonly Stroke[] = [
  loop('amber', [[-1.3, -1.15], [-1.42, -1.03], [-1.42, 0.53], [-1.3, 0.65], [1.3, 0.65], [1.42, 0.53], [1.42, -1.03], [1.3, -1.15]], 0.16),
  line('cold', [[-0.8, 0.74], [-0.8, 1.1], ...circle(0, 1.1, 0.8, 10, 0.46, 0.04), [0.8, 1.1], [0.8, 0.74]], 0.16),
  ring('cyan', 0, -0.06, 0.26, 0.11, 12),
  line('cyan', [[0, -0.36], [0, -0.76]], 0.14),
];

function padlock(b: ModelBuilder): void {
  roofFrame(b, [-1.9, 6.08, 1.9, 9.6], 0, 2);
  picture(b, [0, 7.65, 0], PADLOCK, true);
}

const COAT: Outline = [[-0.8, -1.4], [-0.8, 0.3], [-1.25, -0.55], [-1.62, -0.36], [-0.95, 1], [-0.34, 1.25], [0, 0.55], [0.34, 1.25], [0.95, 1], [1.62, -0.36], [1.25, -0.55], [0.8, 0.3], [0.8, -1.4]];
const NEEDLE: readonly Stroke[] = turned([loop('cold', [[0, -1.7], [-0.13, 0.9], [-0.13, 1.3], [0, 1.46], [0.13, 1.3], [0.13, 0.9]], 0.08), line('cold', [[0, 0.98], [0, 1.24]], 0.05)], -0.5);
const THREAD: Outline = Array.from({ length: 25 }, (_, step) => {
  const share = step / 24;
  return [1.02 + share * 2.75 + Math.sin(share * Math.PI * 2) * 0.42, -0.98 + share * 1.96 + Math.sin(share * Math.PI * 3) * 0.5] as const;
});

function stitchedCoat(b: ModelBuilder): void {
  const at: Point = [-1.2, 7.8, 0];
  roofFrame(b, [-2.9, 6.08, 3.5, 9.3], 0, 4);
  picture(b, at, [loop('pink', COAT, 0.14), ...[-0.95, -0.45, 0.05].map((y) => ring('amber', 0.2, y, 0.08, 0.08, 8)), line('pink', THREAD, 0.07)], true);
  picture(b, [2, 7.85, 0], NEEDLE, true);
  for (let x = 4.1; x > -4; x -= 0.82) tube(b, [0, 0, 0.12], [[x, 2.98], [x - 0.42, 2.98]], 'pink', { weight: 0.07, twoSided: true });
}

const FORK: readonly Stroke[] = [line('amber', [[-0.26, 0.95], [-0.26, 0.42], [0.26, 0.42], [0.26, 0.95]]), line('amber', [[0, 0.95], [0, -1]])];
const KNIFE: readonly Stroke[] = [line('cold', [[0, -1], [0, 0.95], [0.24, 0.72], [0.26, 0.1], [0, 0]])];
const PLATE: readonly Stroke[] = [ring('cold', 0, 0, 1.12, 0.13, 20), ring('amber', 0, 0, 0.72, 0.08), arc('red', [0, 0], 0.4, [0.05, 0.45], 0.1)];

function placeSetting(b: ModelBuilder): void {
  b.at({ x: 6.94, z: -4.94, yaw: Math.PI / 2 }, () => {
    wallFrame(b, [-2.4, 3.6, 2.4, 6.1], 0.45, 3);
    picture(b, [0, 4.85, 0.45], PLATE, true);
    picture(b, [-1.75, 4.85, 0.45], FORK, true);
    picture(b, [1.6, 4.85, 0.45], KNIFE, true);
  });
  board(b, [-1.6, 3.3, 0.6, 5.6], 'amber');
  picture(b, [-0.95, 4.45, 0.42], FORK);
  picture(b, [-0.15, 4.45, 0.42], KNIFE);
}

export const CENTRAL_SIGNS = {
  'rubber-stamp': { 1: rubberStamp },
  'tool-row': { 1: toolRow },
  'work-order': { 1: workOrder },
  'padlock': { 1: padlock },
  'market-line': { 1: marketLine },
  'stitched-coat': { 1: stitchedCoat },
  'place-setting': { 1: placeSetting },
} as const satisfies SignBuilds;
