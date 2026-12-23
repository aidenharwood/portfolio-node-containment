import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { disc, hoop, patch, slab, slabLook, type Outline } from '../kit/hardware.ts';
import { DARK, east, LIFT, lit, of, STEEL, west, type Neon } from '../kit/scenery.ts';
import { backAt, blade, circle, frontAt, NIGHT, roofFrame, tube, wallFrame, type SignBuilds } from './kit.ts';

const LINE = { y: 5, pitch: 3.3, stops: 3 } as const;

function tramStop(here: number, door: number): (b: ModelBuilder) => void {
  return (b) => {
    const at = (stop: number): number => door + (stop - 1) * LINE.pitch;
    roofFrame(b, [at(0) - 0.8, 3.1, at(2) + 0.8, 5.4], 0, 4);
    for (let stop = 0; stop < LINE.stops; stop++) {
      const face = frontAt([at(stop), LINE.y, 0]);
      const current = stop === here;
      const reach = current ? 1.36 : 0.46;
      if (stop > 0) tube(b, [0, LINE.y, 0], [[at(stop - 1) + (stop - 1 === here ? 1.36 : 0.46), 0], [at(stop) - reach, 0]], 'cyan', { weight: 0.16, twoSided: true });
      if (!current) {
        tube(b, [at(stop), LINE.y, 0], circle(0, 0, 0.4), 'cyan', { closed: true, weight: 0.13, twoSided: true });
        continue;
      }
      hoop(b, { ...face, centre: [at(stop), LINE.y, -0.1] }, [1.18, 1.36], 0.26, 24, { face: of('steelLight'), outer: of('steel'), inner: of('graphite'), back: of('graphite') });
      disc(b, backAt([at(stop), LINE.y, -0.1]), 1.2, 24, of('graphite'));
      disc(b, face, 1.2, 24, NIGHT, LIFT);
      hoop(b, face, [1.02, 1.14], 0.05, 24, { face: lit('amber'), outer: lit('amber'), inner: lit('amber') });
      const car = [at(stop), LINE.y, 0.02] as const;
      tube(b, car, [[-0.44, -0.42], [-0.44, 0.34], [-0.3, 0.54], [0.3, 0.54], [0.44, 0.34], [0.44, -0.42]], 'cold', { closed: true, weight: 0.1 });
      tube(b, car, [[-0.38, 0.06], [0.38, 0.06]], 'cold', { weight: 0.08 });
      for (const x of [-0.22, 0.22]) patch(b, frontAt(car), [x, -0.2], [0.14, 0.12], lit('amber'), LIFT * 2);
      tube(b, car, [[-0.52, -0.7], [0.52, -0.7]], 'cold', { weight: 0.07 });
    }
  };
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
  tube(b, at, [[0, -1.75], [0, -0.3]], 'amber', { weight: 0.1 });
  tube(b, at, circle(0, 0, 0.2, 10), 'red', { closed: true, weight: 0.16 });
  for (const [reach, neon] of [[0.65, 'cold'], [1.1, 'cyan'], [1.55, 'dimCyan']] as const) {
    tube(b, at, circle(0, 0, reach, 6, -0.12, 0.12), neon, { weight: 0.12 });
    tube(b, at, circle(0, 0, reach, 6, 0.38, 0.62), neon, { weight: 0.12 });
  }
}

const CRESCENT: Outline = [...circle(0, 0, 1.55, 18, 0.13, 0.87), ...[...circle(0.62, 0, 1.22, 14, 0.2, 0.8)].reverse()];
const BOTTLE: Outline = [[-0.32, -0.9], [-0.32, 0.3], [-0.13, 0.62], [-0.13, 1.05], [0.13, 1.05], [0.13, 0.62], [0.32, 0.3], [0.32, -0.9]];
const star = (x: number, y: number, size: number): Outline => Array.from({ length: 8 }, (_, step) => [x + Math.cos((step * Math.PI) / 4) * size * (step % 2 ? 0.3 : 1), y + Math.sin((step * Math.PI) / 4) * size * (step % 2 ? 0.3 : 1)] as const);

function moonBottle(b: ModelBuilder): void {
  const at: Point = [-2.5, 9.25, 0];
  roofFrame(b, [-4.2, 7.3, -0.5, 10.9], 0, 3, 0.75);
  tube(b, at, CRESCENT, 'amber', { closed: true, weight: 0.14, twoSided: true });
  tube(b, at, BOTTLE.map(([x, y]) => [x + 0.72, y - 0.1] as const), 'green', { closed: true, weight: 0.11, twoSided: true });
  tube(b, at, [[0.4, -0.42], [1.04, -0.42]], 'green', { weight: 0.08, twoSided: true });
  for (const [x, y, size] of [[1.5, 0.95, 0.26], [1.6, -0.2, 0.18], [0.12, 1.02, 0.14]] as const) tube(b, at, star(x, y, size), 'cold', { closed: true, weight: 0.06, twoSided: true });
}

const PULSE: Outline = [[-4.1, 0], [-2.5, 0], [-2.25, 0.32], [-2, 0], [-1.7, 0], [-1.35, 1.05], [-0.95, -0.8], [-0.65, 0], [0.5, 0], [0.75, 0.32], [1, 0], [1.3, 0], [1.65, 1.05], [2.05, -0.8], [2.35, 0], [4.1, 0]];

function heartbeat(b: ModelBuilder): void {
  wallFrame(b, [-4.2, 5.2, 4.2, 7.1], 0.45, 4);
  tube(b, [0, 6, 0.45], PULSE, 'green', { weight: 0.15 });
}

function pharmacyCross(b: ModelBuilder): void {
  const [x, y, z] = [4.15, 9.1, 1.25];
  for (const [tall, deep] of [[0.95, 0.34], [0.34, 0.95]] as const) slab(b, [x - 0.14, y - tall, z - deep], [x + 0.14, y + tall, z + deep], 0.02, slabLook(DARK));
  for (const panel of [east(x + 0.14, y, z), west(x - 0.14, y, z)]) {
    for (const [wide, tall] of [[1.74, 0.52], [0.52, 1.74]] as const) patch(b, panel, [0, 0], [wide, tall], lit('green'), LIFT);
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
  for (let dash = 0; dash < 20; dash++) tube(b, [0, 0, 0.35], FLIGHT.slice(dash * 3, dash * 3 + 3), 'amber', { weight: 0.09 });
}

function paperPlane(b: ModelBuilder): void {
  const at: Point = [2, 8.15, 0.45];
  wallFrame(b, [0.8, 7.1, 3.2, 9], 0.45, 2);
  tube(b, at, [[-1.2, -0.1], [1.35, 0.85], [-0.2, -1.15], [-0.42, -0.42]], 'cold', { closed: true, weight: 0.11 });
  tube(b, at, [[1.1, 0.68], [-0.36, -0.4]], 'cyan', { weight: 0.08 });
}

function suitcase(b: ModelBuilder): void {
  const at: Point = [0, 6.05, 0.55];
  wallFrame(b, [-1.95, 5.1, 1.95, 7], 0.55, 2);
  tube(b, at, [[-1.75, -0.85], [-1.9, -0.7], [-1.9, 0.65], [-1.75, 0.8], [1.75, 0.8], [1.9, 0.65], [1.9, -0.7], [1.75, -0.85]], 'amber', { closed: true, weight: 0.13 });
  tube(b, at, [[-0.5, 0.86], [-0.42, 1.2], [0.42, 1.2], [0.5, 0.86]], 'amber', { weight: 0.11 });
  const spine = Array.from({ length: 19 }, (_, step) => [-1.5 + step * 0.143, Math.sin(step * 0.56) * 0.4] as const);
  tube(b, at, spine, 'cyan', { weight: 0.17 });
  tube(b, at, [[1.05, -0.18], [1.3, 0.14], [1.62, 0.12], [1.66, -0.14], [1.36, -0.3]], 'cyan', { closed: true, weight: 0.09 });
  tube(b, at, circle(1.42, -0.03, 0.05, 6), 'pink', { closed: true, weight: 0.07 });
}

function longDrink(b: ModelBuilder): void {
  const at: Point = [-3.75, 5, 0.6];
  wallFrame(b, [-5, 3.5, -2.5, 6.8], 0.6, 2);
  tube(b, at, [[-1.2, 1.4], [0, 0], [1.2, 1.4]], 'cyan', { closed: true, weight: 0.13 });
  tube(b, at, [[0, -0.05], [0, -1.3]], 'cyan', { weight: 0.12 });
  tube(b, at, [[-0.7, -1.36], [0.7, -1.36]], 'cyan', { weight: 0.13 });
  tube(b, at, [[-0.72, 1.02], [-0.36, 0.86], [0, 1.02], [0.36, 0.86], [0.72, 1.02]], 'amber', { weight: 0.09 });
  tube(b, at, [[-0.1, 0.42], [0.22, 0.8], [0.08, 1.2], [0.46, 1.56], [0.34, 1.94], [0.76, 2.2]], 'pink', { weight: 0.13 });
  tube(b, at, circle(0.86, 2.24, 0.1, 8), 'pink', { closed: true, weight: 0.1 });
}

export const NEON_SIGNS = {
  'tram-west': { 0: tramStop(0, 1) },
  'tram-central': { 0: tramStop(1, 1.5) },
  'tram-east': { 0: tramStop(2, 1.5) },
  'shut-eye': { 1: shutEye },
  'cat': { 2: cat },
  'tool-row': { 1: toolRow },
  'market-line': { 1: marketLine },
  'signal': { 3: signalMast, 4: signalWaves },
  'moon-bottle': { 1: (b) => blade(b, 4.55, [3.3, 7.2], 'pink', 'dimPink', { kana: [2, 5, 0] }), 2: moonBottle },
  'heartbeat': { 1: heartbeat, 2: pharmacyCross },
  'paper-plane': { 1: flightPath, 2: paperPlane },
  'suitcase': { 1: suitcase },
  'long-drink': { 1: longDrink, 2: (b) => blade(b, 5.05, [3.6, 9], 'cyan', 'dimCyan', { kana: [1, 4, 6, 3] }) },
} as const satisfies SignBuilds;
