import type { Point } from '../../src/lowpoly/model.ts';
import { BEAT, chase, fill, turn } from '../../src/lowpoly/neonBeat.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { patch, slab, slabLook, type Outline } from '../kit/hardware.ts';
import { arc, beating, circle, line, loop, moved, posed, ring, running, swapped, tubeOf, turned, type Stroke } from '../kit/neon.ts';
import { DARK, east, LIFT, STEEL, west } from '../kit/scenery.ts';
import { blade, board, lanterns, lightbox, NIGHT, picture, roofFrame, stack, tube, wallFrame, type SignBuilds } from './kit.ts';

const MAST = { x: 2.1, foot: 3.6, top: 13.2 } as const;

function signalMast(b: ModelBuilder): void {
  const { x, foot } = MAST;
  const head = 11.4;
  wallFrame(b, [x - 0.42, foot, x + 0.42, head], 0.4, 1);
  for (const way of [-1, 1]) tube(b, [x, 0, 0.4], [[way * 0.42, foot], [way * 0.3, head]], 'amber', { weight: 0.09 });
  const rungs = 9;
  tube(b, [x, 0, 0.4], Array.from({ length: rungs }, (_, rung) => [(rung % 2 ? 1 : -1) * (0.42 - 0.12 * (rung / (rungs - 1))), foot + ((head - foot) * rung) / (rungs - 1)] as const), 'dimWarm', { weight: 0.07 });
}

function signalWaves(b: ModelBuilder): void {
  const { x, top } = MAST;
  const at: Point = [x, top, 0.4];
  wallFrame(b, [x - 1.65, top - 1, x + 1.65, top + 1], 0.4, 2);
  tube(b, at, [[0, -1.75], [0, -0.3]], 'amber', { weight: 0.12 });
  tube(b, at, circle(0, 0, 0.2, 10), 'red', { closed: true, weight: 0.2, beat: BEAT.blink });
  for (const [place, reach] of [0.65, 1.1, 1.55].entries()) {
    const wave = { weight: 0.14, beat: fill(place * 3) };
    tube(b, at, circle(0, 0, reach, 6, -0.12, 0.12), 'cyan', wave);
    tube(b, at, circle(0, 0, reach, 6, 0.38, 0.62), 'cyan', wave);
  }
}

const CRESCENT: Outline = [...circle(0, 0, 1.55, 18, 0.13, 0.87), ...[...circle(0.62, 0, 1.22, 14, 0.2, 0.8)].reverse()];
const BOTTLE: Outline = [[-0.32, -0.9], [-0.32, 0.3], [-0.13, 0.62], [-0.13, 1.05], [0.13, 1.05], [0.13, 0.62], [0.32, 0.3], [0.32, -0.9]];
const star = (x: number, y: number, size: number): Outline => Array.from({ length: 8 }, (_, step) => [x + Math.cos((step * Math.PI) / 4) * size * (step % 2 ? 0.3 : 1), y + Math.sin((step * Math.PI) / 4) * size * (step % 2 ? 0.3 : 1)] as const);

function moonBottle(b: ModelBuilder): void {
  const at: Point = [-2.5, 9.25, 0];
  roofFrame(b, [-4.2, 7.3, -0.5, 10.9], 0, 3, 0.75);
  tube(b, at, CRESCENT, 'amber', { closed: true, weight: 0.15, twoSided: true });
  tube(b, at, BOTTLE.map(([x, y]) => [x + 0.72, y - 0.1] as const), 'green', { closed: true, weight: 0.11, twoSided: true });
  tube(b, at, [[0.4, -0.42], [1.04, -0.42]], 'green', { weight: 0.08, twoSided: true });
  for (const [place, [x, y, size]] of ([[1.5, 0.95, 0.26], [1.6, -0.2, 0.18], [0.12, 1.02, 0.14]] as const).entries()) tube(b, at, star(x, y, size), 'amber', { closed: true, weight: 0.08, twoSided: true, beat: chase(place * 3) });
}

function marketFront(b: ModelBuilder): void {
  blade(b, 4.55, [3.3, 7.2], 'pink', 'dimPink', { kana: [2, 5, 0], failing: 0 });
  lightbox(b, [-0.9, 3.5, 2, 4.7], 'amber', 'cherries', [6, 1]);
  lanterns(b, [-4.4, 3.8], 3.02, 6);
}

const PULSE: Outline = [[-4.1, 0], [-2.5, 0], [-2.25, 0.32], [-2, 0], [-1.7, 0], [-1.35, 1.05], [-0.95, -0.8], [-0.65, 0], [0.5, 0], [0.75, 0.32], [1, 0], [1.3, 0], [1.65, 1.05], [2.05, -0.8], [2.35, 0], [4.1, 0]];

function heartbeat(b: ModelBuilder): void {
  wallFrame(b, [-4.2, 5.2, 4.2, 7.1], 0.45, 4);
  picture(b, [0, 6, 0.45], running(line('green', PULSE, 0.16)));
}

function pharmacyCross(b: ModelBuilder): void {
  const [x, y, z] = [4.15, 9.1, 1.25];
  for (const [tall, deep] of [[0.95, 0.34], [0.34, 0.95]] as const) slab(b, [x - 0.14, y - tall, z - deep], [x + 0.14, y + tall, z + deep], 0.02, slabLook(DARK));
  for (const panel of [east(x + 0.14, y, z), west(x - 0.14, y, z)]) {
    for (const [wide, tall] of [[1.74, 0.52], [0.52, 1.74]] as const) patch(b, panel, [0, 0], [wide, tall], tubeOf({ neon: 'green', beat: BEAT.breathe }), LIFT);
    for (const [wide, tall] of [[1.2, 0.16], [0.16, 1.2]] as const) patch(b, panel, [0, 0], [wide, tall], NIGHT, LIFT * 2);
  }
  for (const at of [y - 0.16, y + 0.16]) slab(b, [x - 0.04, at - 0.04, 0], [x + 0.04, at + 0.04, 0.4], 0, slabLook(STEEL));
}

const FLIGHT = Array.from({ length: 61 }, (_, step) => {
  const share = step / 60;
  const loop = Math.exp(-(((share - 0.52) / 0.13) ** 2));
  return [-2.95 + share * 4 + Math.sin((share - 0.3) * 13.5) * loop * 0.95, 3.35 + share * 4.1 + Math.cos((share - 0.3) * 13.5) * loop * 0.7] as const;
});

function flightPath(b: ModelBuilder): void {
  for (let dash = 0; dash < 20; dash++) tube(b, [0, 0, 0.35], FLIGHT.slice(dash * 3, dash * 3 + 3), 'amber', { weight: 0.12, beat: chase(dash) });
}

function paperPlane(b: ModelBuilder): void {
  const at: Point = [2, 8.15, 0.45];
  wallFrame(b, [0.8, 7.1, 3.2, 9], 0.45, 2);
  tube(b, at, [[-1.2, -0.1], [1.35, 0.85], [-0.2, -1.15], [-0.42, -0.42]], 'cyan', { closed: true, weight: 0.13 });
  tube(b, at, [[1.1, 0.68], [-0.36, -0.4]], 'cyan', { weight: 0.1 });
}

function suitcase(b: ModelBuilder): void {
  const at: Point = [0, 6.05, 0.55];
  wallFrame(b, [-1.95, 5.1, 1.95, 7], 0.55, 2);
  tube(b, at, [[-1.75, -0.85], [-1.9, -0.7], [-1.9, 0.65], [-1.75, 0.8], [1.75, 0.8], [1.9, 0.65], [1.9, -0.7], [1.75, -0.85]], 'amber', { closed: true, weight: 0.13 });
  tube(b, at, [[-0.5, 0.86], [-0.42, 1.2], [0.42, 1.2], [0.5, 0.86]], 'amber', { weight: 0.11 });
  const spine = (way: number): Outline => Array.from({ length: 19 }, (_, step) => [-1.5 + step * 0.143, Math.sin(step * 0.56) * 0.4 * (way < 0 ? Math.min(1, step / 12) - 1.6 * (1 - step / 18) : 1)] as const);
  picture(b, at, swapped([line('cyan', spine(1), 0.18)], [line('cyan', spine(-1), 0.18)]));
  tube(b, at, [[1.05, -0.18], [1.3, 0.14], [1.62, 0.12], [1.66, -0.14], [1.36, -0.3]], 'cyan', { closed: true, weight: 0.09 });
}

function longDrink(b: ModelBuilder): void {
  const at: Point = [-3.75, 5, 0.6];
  wallFrame(b, [-5, 3.5, -2.5, 6.8], 0.6, 2);
  tube(b, at, [[-1.2, 1.4], [0, 0], [1.2, 1.4]], 'cyan', { closed: true, weight: 0.13 });
  tube(b, at, [[0, -0.05], [0, -1.3]], 'cyan', { weight: 0.12 });
  tube(b, at, [[-0.7, -1.36], [0.7, -1.36]], 'cyan', { weight: 0.13 });
  tube(b, at, [[-0.72, 1.02], [-0.36, 0.86], [0, 1.02], [0.36, 0.86], [0.72, 1.02]], 'cyan', { weight: 0.09 });
  for (const [place, [x, y]] of ([[-0.06, 0.34], [0.12, 0.6], [-0.14, 0.76]] as const).entries()) tube(b, at, circle(x, y, 0.06, 6), 'pink', { closed: true, weight: 0.08, beat: chase(place * 2) });
  tube(b, at, [[-0.1, 0.42], [0.22, 0.8], [0.08, 1.2], [0.46, 1.56], [0.34, 1.94], [0.76, 2.2]], 'pink', { weight: 0.13 });
  tube(b, at, circle(0.86, 2.24, 0.1, 8), 'pink', { closed: true, weight: 0.1 });
}

const HAND: Outline = [
  [-0.55, -1.5], [-0.55, -1], [-0.95, -0.35], [-1.55, 0.25], [-1.62, 0.55], [-1.38, 0.68], [-0.88, 0.25],
  [-0.9, 1.45], [-0.72, 1.66], [-0.54, 1.45], [-0.48, 0.5], [-0.42, 1.8], [-0.22, 2], [-0.02, 1.8], [0.02, 0.5],
  [0.12, 1.66], [0.32, 1.86], [0.5, 1.66], [0.5, 0.46], [0.64, 1.16], [0.82, 1.32], [0.98, 1.16], [0.92, -0.5], [0.55, -1], [0.55, -1.5],
];
const JOINTS = [[-1.42, 0.42], [-0.72, 1.02], [-0.22, 1.24], [0.3, 1.16], [0.8, 0.8]] as const;
const STEEL_HAND: readonly Stroke[] = [
  loop('cyan', HAND, 0.13),
  ...JOINTS.flatMap(([x, y], place) => beating(chase(place), ring('cyan', x, y, 0.08, 0.1, 6))),
  ...beating(BEAT.breathe, ring('pink', 0, -0.34, 0.34, 0.14, 12)),
  line('cyan', [[-0.72, -1.76], [0.72, -1.76]], 0.13),
];

function steelHand(b: ModelBuilder): void {
  roofFrame(b, [-1.1, 6.08, 2, 9.9], 0, 2);
  picture(b, [0.5, 8.35, 0], STEEL_HAND, true);
}

const BELL: readonly Stroke[] = [
  loop('amber', [[-0.46, -0.3], [-0.32, -0.12], [-0.3, 0.2], [-0.14, 0.42], [0.14, 0.42], [0.3, 0.2], [0.32, -0.12], [0.46, -0.3]], 0.09),
  arc('amber', [0, -0.34], 0.12, [0.5, 1], 0.08, 4),
];
const FLATS = { rows: 6, pitch: 0.92, pressed: 7, failing: 4 } as const;

function doorbells(b: ModelBuilder): void {
  board(b, [-6.45, 3.9, -4.85, 11.5], 'orange');
  picture(b, [-5.65, 10.7, 0.42], swapped(turned(BELL, 0.2), turned(BELL, -0.2)));
  for (let flat = 0; flat < FLATS.rows * 2; flat++) {
    const [x, y] = [-5.65 + (flat % 2 ? 0.36 : -0.36), 9.5 - Math.floor(flat / 2) * FLATS.pitch];
    const pressed = flat === FLATS.pressed;
    picture(b, [x, y, 0.42], beating(pressed ? BEAT.blink : flat === FLATS.failing ? BEAT.faulty : BEAT.hum, ring(pressed ? 'pink' : flat % 5 === 3 ? 'dimWarm' : 'amber', 0, 0, 0.23, 0.11, 12), ...(pressed ? [ring('pink', 0, 0, 0.07, 0.12, 6)] : [])));
  }
}

const HEX_BOLT: readonly Stroke[] = [
  loop('amber', [[-0.72, 1.45], [-0.5, 1.85], [0.5, 1.85], [0.72, 1.45], [0.72, 1.1], [-0.72, 1.1]], 0.12),
  line('amber', [[-0.26, 1.85], [-0.26, 1.1]], 0.06),
  line('amber', [[0.26, 1.85], [0.26, 1.1]], 0.06),
  line('amber', [[-0.38, 1.02], [-0.38, -1.5], [0, -1.8], [0.38, -1.5], [0.38, 1.02]], 0.12),
  ...Array.from({ length: 6 }, (_, thread) => ({ ...line('amber', [[-0.46, 0.3 - thread * 0.32], [0.46, 0.48 - thread * 0.32]], 0.1), beat: chase(thread) })),
];

function greatBolt(b: ModelBuilder): void {
  board(b, [-3.45, 3.3, -1.65, 7.7], 'cyan');
  picture(b, [-2.55, 5.5, 0.42], HEX_BOLT);
  lightbox(b, [0.6, 3.4, 3.5, 4.6], 'teal', 'chip', [4, 0]);
}

const HELMET: readonly Stroke[] = [
  line('amber', [[-1.2, -0.92], ...circle(0, 0.1, 1.12, 16, 0.62, -0.12), [1.2, -0.92]], 0.14),
  loop('amber', [[-1.42, -1.3], [-1.24, -0.94], [1.24, -0.94], [1.42, -1.3]], 0.12),
  ...beating(BEAT.breathe, ring('cyan', 0, 0.06, 0.58, 0.14)),
  line('cyan', [[-0.52, 0.06], [0.52, 0.06]], 0.07),
  line('cyan', [[0, 0.58], [0, -0.46]], 0.07),
  arc('amber', [0.98, 0.1], 0.3, [0.28, 0.72], 0.08, 5),
  arc('amber', [-0.98, 0.1], 0.3, [-0.22, 0.22], 0.08, 5),
  ...[-0.8, 0, 0.8].map((x) => ring('amber', x, -1.12, 0.05, 0.08, 6)),
];
const BUBBLES: readonly Stroke[] = ([[0, 0, 0.14], [0.34, 0.5, 0.2], [0.02, 1.06, 0.26]] as const).flatMap(([x, y, size], place) => beating(chase(place * 2), ring('cyan', x, y, size, 0.1, 10)));

function divingHelmet(b: ModelBuilder): void {
  board(b, [0.35, 3.3, 4.35, 6.75], 'cyan');
  picture(b, [2, 4.95, 0.42], HELMET);
  picture(b, [3.6, 4.95, 0.42], BUBBLES);
}

const SPOKES = 5;
const spokes = (share: number): readonly Stroke[] => Array.from({ length: SPOKES }, (_, spoke) => {
  const angle = ((spoke + share) / SPOKES + 0.05) * Math.PI * 2;
  return line('red', [[Math.cos(angle) * 0.32, Math.sin(angle) * 0.32], [Math.cos(angle) * 1.04, Math.sin(angle) * 1.04]], 0.13);
});
const WHEEL: readonly Stroke[] = [ring('red', 0, 0, 1.35, 0.17, 20), ring('red', 0, 0, 1.08, 0.08, 18), ...swapped(spokes(0), spokes(0.5)), ring('red', 0, 0, 0.24, 0.13, 10)];
const DROP: Outline = [[0, 0.3], [-0.18, -0.04], [-0.12, -0.22], [0.12, -0.22], [0.18, -0.04]];

function valveWheel(b: ModelBuilder): void {
  wallFrame(b, [-1.6, 6.3, 1.6, 9.1], 0.55, 2);
  picture(b, [0, 7.8, 0.55], WHEEL);
  picture(b, [0, 0, 0.55], [7.4, 6.75, 6.1].flatMap((y, place) => beating(chase(place * 2), ...moved([loop('cyan', DROP, 0.1)], 1.75, y, 1 - place * 0.1))));
}

const GAUGE: readonly Stroke[] = [
  arc('amber', [0, 0], 0.82, [-0.08, 0.58], 0.12, 14),
  ...[0, 0.125, 0.25, 0.375, 0.5].map((share) => line(share < 0.2 ? 'red' : 'amber', [[Math.cos(share * Math.PI * 2) * 0.52, Math.sin(share * Math.PI * 2) * 0.52], [Math.cos(share * Math.PI * 2) * 0.68, Math.sin(share * Math.PI * 2) * 0.68]], 0.09)),
  ...([[0.34, 0.42], [0.46, 0.28], [0.5, 0.12]] as const).flatMap(([x, y], frame) => beating(turn(frame as 0 | 1 | 2), line('red', [[0, 0], [x, y]], 0.11))),
  ring('red', 0, 0, 0.09, 0.1, 8),
];

function pressureGauge(b: ModelBuilder): void {
  wallFrame(b, [-0.95, 9.5, 0.95, 11.2], 0.55, 1);
  picture(b, [0, 10.2, 0.55], GAUGE);
}

const PILL: readonly Stroke[] = turned([
  line('red', [[0.06, 0.52], ...circle(0.86, 0, 0.52, 8, 0.25, -0.25), [0.06, -0.52]], 0.14),
  line('cyan', [[-0.06, -0.52], ...circle(-0.86, 0, 0.52, 8, 0.75, 0.25), [-0.06, 0.52]], 0.14),
  line('pink', [[0.36, 0.24], [0.86, 0.24]], 0.07),
], 0.62);
const PLUS: readonly Stroke[] = [line('green', [[-0.3, 0], [0.3, 0]], 0.13), line('green', [[0, -0.3], [0, 0.3]], 0.13)];

function capsule(b: ModelBuilder): void {
  wallFrame(b, [-3.3, 3.8, -0.9, 6], 0.5, 2);
  picture(b, [-2.1, 4.9, 0.5], PILL);
  stack(b, 2.9, 8.8, [3, 6, 0], 'green', 1);
  picture(b, [0, 0, 0.5], [...beating(chase(0), ...moved(PLUS, -3.05, 5.75)), ...beating(chase(4), ...moved(PLUS, -1.1, 4, 0.7))]);
}

const WAVY: Outline = Array.from({ length: 15 }, (_, step) => [-1.05 + step * 0.15, Math.sin(step * 0.9) * 0.1] as const);
const STEAM: Outline = [[0, 0], [0.16, 0.24], [-0.06, 0.5], [0.12, 0.76]];
const BOWL: readonly Stroke[] = [
  line('orange', [[-1.4, 0], [1.4, 0]], 0.13),
  line('orange', [[-1.26, -0.1], [-1.08, -0.56], [-0.72, -0.88], [-0.44, -1], [0.44, -1], [0.72, -0.88], [1.08, -0.56], [1.26, -0.1]], 0.13),
  line('red', [[-0.92, -0.42], [-0.62, -0.62], [-0.32, -0.42], [0, -0.62], [0.32, -0.42], [0.62, -0.62], [0.92, -0.42]], 0.08),
  ...[0.18, 0.4].map((lift) => line('orange', WAVY.map(([x, y]) => [x * (1 - lift * 0.4), y + lift] as const), 0.08)),
  line('red', [[0.1, 0.5], [1.5, 1.36]], 0.09),
  line('red', [[0.42, 0.44], [1.7, 1.08]], 0.09),
  ...swapped([-0.85, -0.4, 0.05].map((x) => line('orange', STEAM.map(([u, v]) => [x + u, 0.68 + v] as const), 0.09)), [-0.85, -0.4, 0.05].map((x) => line('orange', STEAM.map(([u, v]) => [x + 0.08 - u, 0.72 + v] as const), 0.09))),
];

function noodleBowl(b: ModelBuilder): void {
  wallFrame(b, [-1.7, 3.2, 1.8, 5.7], 0.5, 2);
  picture(b, [0, 4.28, 0.5], BOWL);
  stack(b, 4.5, 5.75, [2, 5, 7], 'red', 2, 0.72);
  lanterns(b, [-5, 3.8], 3.02, 7);
}

const slosh = (way: number): Outline => Array.from({ length: 11 }, (_, step) => [-0.75 + step * 0.15, -0.4 + Math.sin(step * 1.2) * 0.12 * way] as const);
const WASHER: readonly Stroke[] = [
  loop('cyan', [[-1.25, -1.5], [-1.38, -1.37], [-1.38, 1.37], [-1.25, 1.5], [1.25, 1.5], [1.38, 1.37], [1.38, -1.37], [1.25, -1.5]], 0.14),
  line('cyan', [[-1.3, 0.94], [1.3, 0.94]], 0.08),
  ring('cyan', -1, 1.22, 0.1, 0.09, 8),
  ...beating(BEAT.blink, line('pink', [[0.3, 1.22], [1, 1.22]], 0.12)),
  ring('cyan', 0, -0.3, 0.92, 0.14, 20),
  ...swapped([line('cyan', slosh(1), 0.11), arc('pink', [-0.1, -0.62], 0.34, [0.55, 0.95], 0.11, 5)], [line('cyan', slosh(-1), 0.11), arc('pink', [0.1, -0.3], 0.34, [0.05, 0.45], 0.11, 5)]),
];
const SUDS = [[2.7, 7.9, 0.22, 'pink'], [1.85, 8.7, 0.3, 'pink'], [3.5, 8.8, 0.32, 'pink'], [2.6, 9.3, 0.44, 'pink'], [2.1, 10.2, 0.24, 'pink'], [3.2, 10.1, 0.54, 'pink']] as const;

function washDrum(b: ModelBuilder): void {
  roofFrame(b, [-2, 6.08, 1.4, 9.3], 0, 2);
  picture(b, [-0.3, 7.85, 0], WASHER, true);
  roofFrame(b, [1.7, 6.08, 4, 10.4], 0, 1);
  for (const [place, [x, y, size, neon]] of SUDS.entries()) picture(b, [x, y, 0], beating(chase(place), ring(neon, 0, 0, size, 0.12, 14), arc(neon, [0, 0], size * 0.62, [0.3, 0.44], 0.08, 3)), true);
  stack(b, -4.05, 5.85, [1, 7, 4], 'pink', 0, 0.72);
}

const SOCK: readonly Stroke[] = [
  loop('pink', [[-0.52, 1.02], [0.24, 1.02], [0.24, -0.12], [0.86, -0.46], [1.04, -0.78], [0.88, -1.1], [0.46, -1.16], [-0.22, -0.96], [-0.52, -0.52]], 0.12),
  line('cyan', [[-0.44, 0.72], [0.16, 0.72]], 0.1),
  line('cyan', [[-0.44, 0.46], [0.16, 0.46]], 0.1),
  line('cyan', [[0.5, -0.36], [0.4, -1.04]], 0.08),
];

const PEG = 1.06;
const about = (strokes: readonly Stroke[], angle: number): readonly Stroke[] => moved(turned(moved(strokes, 0.14, -PEG), angle), -0.14, PEG);

function lostSock(b: ModelBuilder): void {
  board(b, [-3.75, 3.25, -1.15, 6.3], 'violet');
  picture(b, [-2.5, 4.72, 0.42], [...posed(about(SOCK, 0.1), about(SOCK, -0.14)), line('violet', [[-1.1, 1.24], [-0.14, 1.12], [1.1, 1.24]], 0.08), line('violet', [[-0.36, 0.98], [-0.36, 1.36]], 0.1), line('violet', [[0.08, 0.98], [0.08, 1.36]], 0.1)]);
}

const BUOY: readonly Stroke[] = Array.from({ length: 8 }, (_, part) => {
  const [neon, from, to] = [part % 2 ? 'red' : 'cyan', part / 8 + 0.006, (part + 1) / 8 - 0.006] as const;
  return loop(neon, [...circle(0, 0, 1.16, 4, from, to), ...[...circle(0, 0, 0.62, 3, from, to)].reverse()], 0.09);
});
const SWELL: Outline = Array.from({ length: 15 }, (_, step) => [-1.4 + step * 0.2, Math.sin(step * 1.05) * 0.13] as const);

function lifebuoy(b: ModelBuilder): void {
  wallFrame(b, [1.9, 3.15, 4.5, 6.4], 0.45, 2);
  picture(b, [3.2, 5.15, 0.45], BUOY);
  for (const y of [3.68, 3.34]) picture(b, [3.2, y, 0.45], swapped([line('cyan', SWELL, 0.11)], [line('cyan', SWELL.map(([x, rise]) => [x, -rise] as const), 0.11)]));
  lightbox(b, [-4, 3.5, -1.1, 4.7], 'teal', 'boat', [1, 4]);
}

const [ACROSS, RISE] = [1.2, 0.62] as const;
const ICE: readonly Stroke[] = [
  loop('cyan', [[-ACROSS, -RISE], [-ACROSS, RISE], [0, RISE * 2], [ACROSS, RISE], [ACROSS, -RISE], [0, -RISE * 2]], 0.14),
  line('cyan', [[-ACROSS, RISE], [0, 0.08], [ACROSS, RISE]], 0.09),
  line('cyan', [[0, 0.08], [0, -RISE * 2]], 0.09),
];
const FISH: readonly Stroke[] = [
  loop('pink', [[-0.72, 0.02], [-0.4, 0.3], [0.1, 0.32], [0.5, 0.04], [0.86, 0.32], [0.86, -0.3], [0.5, 0], [0.1, -0.28], [-0.4, -0.26]], 0.1),
  ring('pink', -0.42, 0.06, 0.04, 0.08, 6),
];
const FLAKE: readonly Stroke[] = [0, 1, 2].map((arm) => {
  const [cos, sin] = [Math.cos((arm * Math.PI) / 3 + Math.PI / 2), Math.sin((arm * Math.PI) / 3 + Math.PI / 2)];
  return line('cyan', [[-cos * 0.5, -sin * 0.5], [cos * 0.5, sin * 0.5]], 0.1);
});

function iceBlock(b: ModelBuilder): void {
  roofFrame(b, [0.3, 6.08, 4.4, 9.4], 0, 3);
  picture(b, [3, 7.85, 0], ICE, true);
  picture(b, [1.35, 8.75, 0], posed(FLAKE, turned(FLAKE, Math.PI / 6)), true);
  picture(b, [1.1, 7.1, 0], FISH, true);
}

const LENS = 0.62;
const GLASSES: readonly Stroke[] = [
  ...[-1, 1].flatMap((way) => [
    ring('red', way * 0.82, 0, LENS, 0.14),
    arc('red', [way * 0.82, 0], 0.34, [0.1, 0.4], 0.1, 5),
    line('red', [[way * 0.72, LENS + 0.06], [way * 0.62, 1.12], [way * 0.24, 1.12], [way * 0.2, 0.36]], 0.11),
  ]),
  line('red', [[-0.16, 0.12], [0.16, 0.12]], 0.12),
  ...beating(chase(0), line('red', [[-1.66, 0.3], [-2.3, 0.56]], 0.1)),
  ...beating(chase(2), line('red', [[-1.66, -0.1], [-2.3, -0.2]], 0.1)),
  ...beating(chase(4), line('red', [[1.66, 0.3], [2.1, 0.48]], 0.1)),
  ...beating(chase(6), line('red', [[1.66, -0.1], [2.1, -0.18]], 0.1)),
];

function fieldGlasses(b: ModelBuilder): void {
  roofFrame(b, [-1.2, 7.3, 2, 9.8], 0, 2, 0.75);
  picture(b, [0.4, 8.6, 0], GLASSES, true);
}

export const FLOODLINE_SIGNS = {
  'suitcase': { 1: suitcase },
  'valve-wheel': { 2: valveWheel, 3: pressureGauge },
  'heartbeat': { 1: heartbeat, 2: pharmacyCross },
  'great-bolt': { 1: greatBolt },
  'diving-helmet': { 1: divingHelmet },
  'signal': { 3: signalMast, 4: signalWaves },
  'doorbells': { 2: doorbells },
  'capsule': { 1: capsule },
  'long-drink': { 1: longDrink, 2: (b) => blade(b, 5.05, [3.6, 9], 'cyan', 'dimCyan', { kana: [1, 4, 6, 3], failing: 1 }) },
  'steel-hand': { 1: steelHand },
  'paper-plane': { 1: flightPath, 2: paperPlane },
  'noodle-bowl': { 1: noodleBowl },
  'ice-block': { 1: iceBlock },
  'moon-bottle': { 1: marketFront, 2: moonBottle },
  'wash-drum': { 1: washDrum },
  'lost-sock': { 1: lostSock },
  'lifebuoy': { 1: lifebuoy },
  'field-glasses': { 2: fieldGlasses },
} as const satisfies SignBuilds;
