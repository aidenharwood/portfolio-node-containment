import { BEAT, chase, fill } from '../../src/lowpoly/neonBeat.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import type { Outline } from '../kit/hardware.ts';
import { arc, beating, circle, line, loop, moved, posed, ring, running, swapped, turned, type Stroke } from '../kit/neon.ts';
import { board, lanterns, picture, roofFrame, tube, wallFrame, type SignBuilds } from './kit.ts';

const TEETH = 8;
const gear = (turnedBy: number): Outline => Array.from({ length: TEETH * 4 }, (_, step) => {
  const angle = ((step + 0.5 + turnedBy) / (TEETH * 4)) * Math.PI * 2;
  const radius = step % 4 < 2 ? 1.05 : 0.78;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
});

const FIRE: Outline = [[-0.62, -0.5], [-0.72, 0.1], [-0.3, 0.55], [-0.24, 1.05], [0.22, 0.62], [0.36, 0.2], [0.56, 0.42], [0.7, -0.1], [0.56, -0.5]];
const FIRE_LEAN: Outline = FIRE.map(([x, y]) => [-x * 0.92, -0.5 + (y + 0.5) * 0.86] as const);
const FUME: Outline = [[-0.5, 0.2], [-0.36, 0.45], [-0.54, 0.7], [-0.4, 0.95]];

const TOOLS: readonly (readonly Stroke[])[] = [
  [...swapped([loop('orange', FIRE)], [loop('orange', FIRE_LEAN)]), loop('orange', [[-0.9, -1], [-0.66, -0.68], [0.66, -0.68], [0.9, -1]])],
  [...swapped([loop('cyan', gear(0))], [loop('cyan', gear(2))]), ring('cyan', 0, 0, 0.36, 0.12, 12)],
  [
    loop('green', [[-0.24, 1], [-0.24, 0.3], [-0.9, -0.8], [-0.74, -1], [0.74, -1], [0.9, -0.8], [0.24, 0.3], [0.24, 1]]),
    line('green', [[-0.62, -0.42], [0.62, -0.42]], 0.09),
    ...([[-0.2, -0.7, 0.1], [0.2, -0.24, 0.09], [-0.06, 0.16, 0.08], [0.02, 0.62, 0.07]] as const).flatMap(([x, y, size], place) => beating(chase(place * 2), ring('lime', x, y, size, 0.09, 8))),
  ],
  [
    loop('pink', [[-0.9, -0.1], [-0.72, -0.72], [0.4, -0.72], [0.58, -0.1]]),
    line('pink', [[0.6, -0.2], [1.2, 0.02]], 0.12),
    ...swapped([FUME, moved([line('pink', FUME)], 0.6, 0)[0]!.path].map((path) => line('pink', path)), [FUME, moved([line('pink', FUME)], 0.6, 0)[0]!.path].map((path, place) => line('pink', path.map(([x, y]) => [-0.9 + place * 1.2 - x, y] as const)))),
  ],
];

function toolRow(b: ModelBuilder): void {
  TOOLS.forEach((tool, place) => {
    const x = -4.8 + place * 3.2;
    roofFrame(b, [x - 1.25, 6.08, x + 1.25, 8.6], 0, 2);
    picture(b, [x, 7.55, 0], tool, true);
  });
}

const TREND: Outline = [[-4.8, -1.3], [-3.9, -0.5], [-3.1, -0.95], [-2, 0.15], [-1.2, -0.3], [0, 0.75], [0.9, 0.2], [2.1, 1.15], [2.8, 0.75], [4.5, 1.9]];
const CANDLES: readonly (readonly [x: number, low: number, tall: number, rising: boolean])[] = [[-4.4, -1.7, 0.6, true], [-3.5, -1.5, 0.42, false], [-2.55, -1.6, 0.86, true], [-1.6, -1.2, 0.44, false], [-0.6, -1.4, 1.1, true], [0.45, -0.95, 0.5, false], [1.5, -1.2, 1.4, true], [2.45, -0.5, 0.5, false], [3.5, -1, 1.7, true]];
const MARKET: readonly Stroke[] = [
  ...running(line('green', TREND, 0.18), 8, fill),
  ...beating(fill(7), line('green', [[3.7, 2.05], [4.62, 2], [4.5, 1.06]], 0.18)),
  ...CANDLES.map(([x, low, tall, rising]) => loop(rising ? 'cyan' : 'red', [[x - 0.17, low], [x - 0.17, low + tall], [x + 0.17, low + tall], [x + 0.17, low]], 0.09)),
  line('dimWarm', [[-5, -1.95], [5, -1.95]], 0.08),
];

function marketLine(b: ModelBuilder): void {
  roofFrame(b, [-5.2, 6.08, 5.2, 10.4], 0, 4);
  picture(b, [0, 8.25, 0], MARKET, true);
}

const STAMP: readonly Stroke[] = [
  loop('red', [[-0.2, -0.28], [-0.24, 0.12], ...circle(0, 0.56, 0.36, 8, 0.62, -0.12), [0.24, 0.12], [0.2, -0.28]], 0.11),
  loop('red', [[-0.66, -0.68], [-0.66, -0.36], [0.66, -0.36], [0.66, -0.68]], 0.11),
];
const SEAL: readonly Stroke[] = [
  ring('red', 0, 0, 0.72, 0.11),
  line('red', [[-0.46, 0.02], [0, 0.42], [0.46, 0.02]], 0.1),
  line('red', [[-0.3, 0.1], [-0.3, -0.38], [0.3, -0.38], [0.3, 0.1]], 0.1),
];

function rubberStamp(b: ModelBuilder): void {
  board(b, [4.95, 3.35, 6.85, 5.7], 'cyan');
  picture(b, [5.9, 4.46, 0.42], [...posed(moved(STAMP, 0, 0.22), moved(STAMP, 0, -0.16)), line('cyan', [[-0.74, -0.94], [0.74, -0.94]], 0.1)]);
  board(b, [-6.85, 3.35, -4.95, 5.7], 'cyan');
  picture(b, [-5.9, 4.52, 0.42], beating(BEAT.breathe, ...turned(SEAL, 0.16)));
}

const CLIPBOARD: readonly Stroke[] = [
  loop('cyan', [[-0.95, -1.2], [-0.95, 0.95], [0.95, 0.95], [0.95, -1.2]], 0.13),
  loop('amber', [[-0.42, 0.78], [-0.42, 1.12], [-0.16, 1.12], [-0.16, 1.3], [0.16, 1.3], [0.16, 1.12], [0.42, 1.12], [0.42, 0.78]], 0.11),
  ...[0.36, -0.2, -0.76].flatMap((y, row) => [
    ...beating(fill(row * 3), line('amber', [[-0.68, y + 0.02], [-0.52, y - 0.14], [-0.24, y + 0.2]], 0.11)),
    line('cyan', [[0, y], [0.66, y]], 0.1),
  ]),
];

function workOrder(b: ModelBuilder): void {
  wallFrame(b, [-1.1, 3.35, 1.1, 5.8], 0.45, 1);
  picture(b, [0, 4.6, 0.45], CLIPBOARD);
}

const SHACKLE: Outline = [[-0.8, 0.74], [-0.8, 1.1], ...circle(0, 1.1, 0.8, 10, 0.46, 0.04), [0.8, 1.1], [0.8, 0.74]];
const SPRUNG: Outline = [[-0.8, 0.74], [-0.8, 1.42], ...circle(0, 1.42, 0.8, 10, 0.46, 0.04), [0.8, 1.42], [0.8, 1.12]];
const PADLOCK: readonly Stroke[] = [
  loop('amber', [[-1.3, -1.15], [-1.42, -1.03], [-1.42, 0.53], [-1.3, 0.65], [1.3, 0.65], [1.42, 0.53], [1.42, -1.03], [1.3, -1.15]], 0.17),
  ...posed([line('amber', SHACKLE, 0.17)], [line('amber', SPRUNG, 0.17)]),
  ring('cyan', 0, -0.06, 0.26, 0.13, 12),
  line('cyan', [[0, -0.36], [0, -0.76]], 0.16),
];

function padlock(b: ModelBuilder): void {
  roofFrame(b, [-1.9, 6.08, 1.9, 9.9], 0, 2);
  picture(b, [0, 7.65, 0], PADLOCK, true);
}

const COAT: Outline = [[-0.8, -1.4], [-0.8, 0.3], [-1.25, -0.55], [-1.62, -0.36], [-0.95, 1], [-0.34, 1.25], [0, 0.55], [0.34, 1.25], [0.95, 1], [1.62, -0.36], [1.25, -0.55], [0.8, 0.3], [0.8, -1.4]];
const NEEDLE: readonly Stroke[] = turned([loop('cyan', [[0, -1.7], [-0.13, 0.9], [-0.13, 1.3], [0, 1.46], [0.13, 1.3], [0.13, 0.9]], 0.1), line('cyan', [[0, 0.98], [0, 1.24]], 0.07)], -0.5);
const THREAD: Outline = Array.from({ length: 25 }, (_, step) => {
  const share = step / 24;
  return [1.02 + share * 2.75 + Math.sin(share * Math.PI * 2) * 0.42, -0.98 + share * 1.96 + Math.sin(share * Math.PI * 3) * 0.5] as const;
});

function stitchedCoat(b: ModelBuilder): void {
  roofFrame(b, [-2.9, 6.08, 3.5, 9.3], 0, 4);
  picture(b, [-1.2, 7.8, 0], [loop('pink', COAT, 0.15), ...[-0.95, -0.45, 0.05].map((y) => ring('amber', 0.2, y, 0.08, 0.1, 8)), ...running(line('pink', THREAD, 0.09), 8, (place) => chase(7 - place))], true);
  picture(b, [2, 7.85, 0], NEEDLE, true);
  Array.from({ length: 10 }, (_, stitch) => 4.1 - stitch * 0.82).forEach((x, stitch) => tube(b, [0, 0, 0.12], [[x, 2.98], [x - 0.42, 2.98]], 'pink', { weight: 0.09, twoSided: true, beat: chase(stitch) }));
}

const FORK: readonly Stroke[] = [line('amber', [[-0.26, 0.95], [-0.26, 0.42], [0.26, 0.42], [0.26, 0.95]], 0.12), line('amber', [[0, 0.95], [0, -1]], 0.12)];
const KNIFE: readonly Stroke[] = [line('amber', [[0, -1], [0, 0.95], [0.24, 0.72], [0.26, 0.1], [0, 0]], 0.12)];
const PLATE: readonly Stroke[] = [ring('red', 0, 0, 1.12, 0.14, 20), ring('red', 0, 0, 0.72, 0.09), ...beating(BEAT.breathe, arc('red', [0, 0], 0.4, [0.05, 0.45], 0.11))];
const raised = (strokes: readonly Stroke[]): readonly Stroke[] => posed(strokes, moved(strokes, 0, 0.16));

function placeSetting(b: ModelBuilder): void {
  b.at({ x: 6.94, z: -4.94, yaw: Math.PI / 2 }, () => {
    wallFrame(b, [-2.4, 3.6, 2.4, 6.1], 0.45, 3);
    picture(b, [0, 4.85, 0.45], PLATE, true);
    picture(b, [-1.75, 4.85, 0.45], raised(FORK), true);
    picture(b, [1.6, 4.85, 0.45], raised(KNIFE), true);
  });
  board(b, [-1.6, 3.4, 0.6, 5.7], 'red');
  picture(b, [-0.95, 4.5, 0.42], FORK);
  picture(b, [-0.15, 4.5, 0.42], KNIFE);
  lanterns(b, [-6.2, 6.2], 3.02, 9);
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
