import type { Point } from '../../src/lowpoly/model.ts';
import { disc, panelAt, patch, plate, slabLook } from '../kit/hardware.ts';
import { clear, creature, crisp, cube, each, FULL, gem, knock, limb, loft, over, shine, tint, turning, type Slice } from './kit.ts';

const upright = (y: number, wide: number, front: number, back = front, z = 0, x = 0): Slice => ({ at: [x, y, z], wide, up: front, down: back });
const FORWARD: Point = [0, 0, 1];

const VEIL = {
  noise: tint('#0f1420'),
  noiseLight: tint('#2a3550'),
  band: clear('#4f8fe8', 0.72),
  bandLight: clear('#7fc0ff', 0.78),
  bandDeep: clear('#2a4fc4', 0.75),
  edge: shine('#58e6ff'),
  eye: shine('#e8fbff'),
  void: tint('#070a12'),
  feed: tint('#1d2430'),
  feedLight: tint('#4a566a'),
  lamp: shine('#ff3d4d'),
};

const VEIL_BANDS = ['band0', 'band1', 'band2', 'band3', 'band4', 'band5', 'band6'] as const;
const FACE_PROFILE: readonly (readonly [low: number, high: number, wide: number, front: number, back: number])[] = [[34, 46, 13, 15, 10], [48, 60, 20, 19, 13], [62, 74, 24, 18, 15], [76, 88, 27, 22, 16], [90, 102, 28, 20, 17], [104, 116, 26, 20, 16], [118, 130, 18, 13, 12]];

export const staticVeil = creature({
  stride: 4,
  height: 1.2,
  reach: 1.1,
  airborne: true,
  accent: 0x58e6ff,
  muzzle: ['band3', [0, 82, 28]],
  bones: {
    body: [null, [0, 82, 0]],
    feedL: ['body', [44, 82, 0]],
    feedR: ['body', [-44, 82, 0]],
    ...each(VEIL_BANDS, (_, index) => ['body', [0, (FACE_PROFILE[index]![0] + FACE_PROFILE[index]![1]) / 2, 0]] as const),
  },
  build: (b, on) => {
    VEIL_BANDS.forEach((name, index) => on(name, () => {
      const [low, high, wide, front, back] = FACE_PROFILE[index]!;
      b.lined(VEIL.noise, () => void loft(b, [upright(low, wide, front, back), upright(high, wide + 1, front + 0.6, back)], { sides: 10, upward: FORWARD, square: 0.9, start: VEIL.noise, end: VEIL.noiseLight, paint: (_, __, side) => crisp(side < 2 || side > 7 ? (side === 0 || side === 9 ? VEIL.bandLight : VEIL.band) : side < 5 ? ((side + index) % 2 ? VEIL.noise : VEIL.noiseLight) : (side + index) % 2 ? VEIL.bandDeep : VEIL.noise) }));
      patch(b, panelAt([0, high, 0], [0, 1, 0], [0, 0, -1]), [0, 0], [wide * 0.9, 2], VEIL.edge, 1);
      const front_ = (x: number, y: number, size: readonly [number, number], look: Parameters<typeof patch>[4], order = 2): void => patch(b, panelAt([x, y, front + 1], [0, 0, 1]), [0, 0], size, over(look, order), 0.6);
      if (index === 3 || index === 4) for (const x of [-10, 10]) {
        front_(x, index === 3 ? 87 : 93, [11, index === 3 ? 3 : 7], VEIL.void);
        if (index === 4) front_(x + 1.6, 93, [4, 4], VEIL.eye, 3);
      }
      if (index === 1 || index === 2) front_(0, index === 1 ? 55 : 67, [index === 1 ? 9 : 13, index === 1 ? 10 : 12], VEIL.void);
      if (index === 5) for (const x of [-11, 11]) front_(x, 108, [12, 2], VEIL.edge);
    }));
    b.mirror((side) => on(side === 1 ? 'feedL' : 'feedR', () => {
      plate(b, { outline: [[41, 28, -7], [41, 28, 7], [41, 136, 7], [41, 136, -7]], lift: [8, 0, 0], bevel: 2 }, { face: VEIL.feedLight, side: VEIL.feed, bevel: VEIL.feed });
      const inner = panelAt([41, 82, 0], [-1, 0, 0]);
      patch(b, inner, [0, 0], [6, 100], VEIL.edge, 0.6);
      cube(b, [45, 140, 0], [12, 8, 18], 2, slabLook({ face: VEIL.feed, top: VEIL.feedLight, under: VEIL.noise, side: VEIL.feed }));
      gem(b, [45, 146, 5], [2.4, 2.4, 2.4], VEIL.lamp, 5);
      cube(b, [45, 24, 0], [12, 8, 18], 2, slabLook({ face: VEIL.feed, top: VEIL.feedLight, under: VEIL.noise, side: VEIL.feed }));
      for (const y of [50, 82, 114]) limb(b, [[41, y, 0], [30, y + 1, 2]], [0.8, 0.3], VEIL.edge, { sides: 3 });
    }));
  },
  act: (act) => {
    const { pace, time, strike, hurt, dying } = act;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 8, recoil: 9 });
    act.shift('body', 0, 3.5 * Math.sin(time * 1.7), 0).turn('body', 0.12 * pace, 0.12 * Math.sin(time * 0.6), 0.03 * Math.sin(time * 1.3));
    const tick = Math.floor(time * 9);
    const jitter = (seed: number): number => {
      const value = Math.sin((tick + seed * 7.13) * 91.7) * 43758.5453;
      return (value - Math.floor(value)) * 2 - 1;
    };
    const torn = 1 + 3 * spring + 5 * hurt + 8 * dying;
    VEIL_BANDS.forEach((name, index) => {
      const slip = jitter(index) > 0.62 || torn > 1.5 ? jitter(index + 40) * 4 * torn : 0;
      act.shift(name, 1.6 * Math.sin(time * 2.4 + index * 0.9) + slip, (index - 3) * (1.2 * coil + 3.5 * spring - 3 * dying), 5 * spring * (1 - Math.abs(index - 3) / 4) - pace * (4 + 5 * Math.sin(time * 9 - index * 0.9))).turn(name, 0, 0.1 * Math.sin(time * 1.3 + index * 0.7) + slip * 0.03);
    });
    act.shift('feedL', 6 * spring - 11 * coil - 16 * dying, 0, 0).turn('feedL', 0, 0.2 * Math.sin(time * 0.9), -0.08 * spring);
    act.shift('feedR', -6 * spring + 11 * coil + 16 * dying, 0, 0).turn('feedR', 0, -0.2 * Math.sin(time * 0.9), 0.08 * spring);
  },
});

const VOID = {
  black: tint('#0b0b12'),
  blackLight: tint('#262635'),
  blackDeep: tint('#040408'),
  red: shine('#ff2f45'),
  gold: shine('#ffd23a'),
  white: shine('#fff6e6'),
  iris: tint('#3a0711'),
  wave: clear('#4c5bd8', 0.4),
  waveLight: clear('#94a4ff', 0.5),
  sclera: tint('#d9d3cf'),
};

const BARS = ['bar0', 'bar1', 'bar2', 'bar3', 'bar4'] as const;
const BAR_SHAPES: readonly (readonly [x: number, y: number, z: number, wide: number, tilt: number])[] = [[-10, 126, -2, 66, -0.28], [14, 108, 10, 78, 0.12], [-16, 62, 12, 84, -0.1], [12, 44, -4, 62, 0.3], [2, 30, -8, 34, -0.2]];

export const redaction = creature({
  stride: 6,
  height: 1.2,
  reach: 1.2,
  airborne: true,
  accent: 0xff2f45,
  muzzle: ['eye', [0, 84, 30]],
  bones: {
    body: [null, [0, 84, 0]],
    eye: ['body', [0, 84, 0]],
    lidTop: ['body', [0, 84, 0]],
    lidLow: ['body', [0, 84, 0]],
    ringA: ['body', [0, 84, 0]],
    ringB: ['body', [0, 84, 0]],
    ...each(BARS, (_, index) => ['body', [BAR_SHAPES[index]![0], BAR_SHAPES[index]![1], BAR_SHAPES[index]![2]]] as const),
  },
  build: (b, on) => {
    on('eye', () => {
      gem(b, [0, 84, 2], [17, 17, 17], crisp(VOID.sclera), 10);
      const pupil = panelAt([0, 84, 19], [0, 0, 1]);
      disc(b, pupil, 12, 10, over(VOID.gold, 1), 1);
      disc(b, pupil, 9.4, 10, over(VOID.red, 2), 1);
      disc(b, pupil, 5.4, 8, over(VOID.blackDeep, 3), 1);
      patch(b, pupil, [2.6, 3], [2.6, 2.6], over(VOID.white, 4), 1);
      for (let vein = 0; vein < 8; vein++) {
        const turn = (vein / 8) * Math.PI * 2 + 0.2;
        const at = (reach: number, z: number): Point => [Math.cos(turn) * reach, 84 + Math.sin(turn) * reach, z];
        limb(b, [at(12, 17), at(17.5, 7)], [0.9, 0.5], VOID.red, { sides: 3 });
      }
    });
    for (const [name, way] of [['lidTop', 1], ['lidLow', -1]] as const) on(name, () => {
      const arc = (reach: number, z: number): Point[] => Array.from({ length: 7 }, (_, step): Point => {
        const turn = (step / 6) * Math.PI;
        return [Math.cos(turn) * reach, 84 + way * Math.sin(turn) * reach * (reach > 20 ? 0.8 : 0.62), z];
      });
      const [outer, inner] = [arc(26, 4), arc(20, 19)];
      b.newSurface();
      for (let step = 0; step < 6; step++) {
        b.lined(crisp(VOID.blackDeep), () => b.facet([outer[step]!, outer[step + 1]!, inner[step + 1]!, inner[step]!], [outer[step]![0], (outer[step]![1] - 84) * 1.2, 12], crisp(step % 2 ? VOID.black : VOID.blackLight)));
        b.lined(crisp(VOID.blackDeep), () => b.facet([outer[step]!, outer[step + 1]!, [outer[step + 1]![0] * 0.5, outer[step + 1]![1] * 0.5 + 42, -16], [outer[step]![0] * 0.5, outer[step]![1] * 0.5 + 42, -16]], [outer[step]![0], outer[step]![1] - 84, -8], crisp(VOID.blackDeep)));
      }
      b.newSurface();
    });
    for (const [name, inner, outer, look] of [['ringA', 34, 40, VOID.waveLight], ['ringB', 46, 53, VOID.wave]] as const) on(name, () => {
      const ring = (reach: number, step: number, sides: number, swell: number): Point => {
        const turn = (step / sides) * Math.PI * 2;
        const wobble = reach + Math.sin(turn * 6) * swell;
        return [Math.cos(turn) * wobble, 84 + Math.sin(turn) * wobble * 0.86, 0];
      };
      const sides = 36;
      b.newSurface();
      for (let step = 0; step < sides; step++) for (const way of [1, -1]) b.facet([ring(inner, step, sides, 2.4), ring(outer, step, sides, 2.4), ring(outer, step + 1, sides, 2.4), ring(inner, step + 1, sides, 2.4)], [0, 0, way], crisp(look));
      b.newSurface();
      for (let mark = 0; mark < 3; mark++) {
        const at = ring((inner + outer) / 2, mark * 12 + 3, sides, 2.4);
        gem(b, at, [2.6, 2.6, 2.6], name === 'ringA' ? VOID.red : VOID.gold, 5);
      }
    });
    BARS.forEach((name, index) => on(name, () => {
      const [x, y, z, wide, tilt] = BAR_SHAPES[index]!;
      b.at({ x, y, z, roll: tilt }, () => {
        cube(b, [0, 0, 0], [wide, 10, 8], 1.4, slabLook({ face: VOID.black, top: VOID.blackLight, under: VOID.blackDeep, side: VOID.blackDeep }));
        cube(b, [wide / 2 + 3, 0, 0], [3, 6, 5], 0, index % 2 ? VOID.red : crisp(VOID.blackLight));
        patch(b, panelAt([0, 5, 0], [0, 1, 0], [0, 0, -1]), [0, 0], [wide * 0.7, 1.6], VOID.red, 0.6);
      });
    }));
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 10, recoil: 10 });
    act.shift('body', 0, 4 * Math.sin(time * 1.4), 0).turn('body', 0.12 * pace, 0, 0.04 * Math.sin(time * 0.9));
    const glance = Math.sin(time * 0.8);
    act.turn('eye', 0.18 * Math.sin(time * 0.63) * (1 - spring), 0.5 * Math.sign(glance) * Math.min(1, Math.abs(glance) * 2.4) * (1 - Math.max(spring, coil)), 0).shift('eye', 0, 0, 7 * spring - 3 * coil);
    const blink = Math.max(0, Math.sin(time * 1.1) - 0.965) * 28;
    const shut = Math.min(1, blink + 0.75 * coil + hurt + dying * 1.3);
    act.turn('lidTop', 0.62 * shut - 0.34 * spring).turn('lidLow', -0.62 * shut + 0.34 * spring);
    act.turn('ringA', 0.35 * Math.sin(time * 0.9), 0.4 * Math.sin(time * 0.7), turning(time) + spring * 1.1 + travelled * (FULL / 6)).turn('ringB', 0.3 * Math.sin(time * 0.6 + 1), -0.35 * Math.sin(time * 0.8), -turning(time) - spring * 1.4 - travelled * (FULL / 6));
    BARS.forEach((name, index) => {
      const way = index % 2 ? 1 : -1;
      act.shift(name, way * (5 * Math.sin(time * (0.7 + index * 0.13) + index) + 14 * spring - 6 * coil + 30 * dying), 2 * Math.sin(time * 1.3 + index * 1.4), -pace * (7 + 5 * Math.sin(time * 6 - index * 1.3))).turn(name, 0, 0.08 * Math.sin(time * 0.9 + index), way * 0.2 * hurt);
    });
  },
});

