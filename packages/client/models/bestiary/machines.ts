import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, decal, disc, panelAt, patch, plate, ribbon, slabLook, stencil, symbol } from '../kit/hardware.ts';
import { BLACK, GREY, hazard, METAL, NAVY, plated, WHITE } from './plates.ts';
import { creature, crisp, cube, each, ease, FULL, gem, knock, limb, loft, over, strideAt, turning, wave, type Act } from './kit.ts';

const FEET = ['fl', 'fr', 'bl', 'br'] as const;
type Foot = (typeof FEET)[number];
const FEET_SHINS = FEET.map((name) => `${name}Shin` as const);
type FootShin = (typeof FEET_SHINS)[number];

interface Quad {
  readonly hip: Point;
  readonly knee: Point;
  readonly foot: Point;
}

const quadPoint = ([x, y, z]: Point, name: string): Point => [name[1] === 'l' ? x : -x, y, name.startsWith('f') ? z : -z];
const quadBones = <B extends string>(base: B, { hip, knee }: Quad): Record<Foot, readonly [B, Point]> & Record<FootShin, readonly [Foot, Point]> => ({
  ...each(FEET, (name) => [base, quadPoint(hip, name)] as const),
  ...each(FEET_SHINS, (name) => [name.slice(0, 2) as Foot, quadPoint(knee, name)] as const),
});

function march<K extends string>(act: Act<K | Foot | FootShin>, cycle: number, sweep: number, lift: number): void {
  FEET.forEach((name, index) => {
    const side = name[1] === 'l' ? 1 : -1;
    const ahead = name.startsWith('f') ? 1 : -1;
    const step = strideAt(cycle + (index === 0 || index === 3 ? 0 : 0.5), 0.55, 1, 1);
    const fold = ease(act.dying);
    act.turn(name, 0, -side * act.pace * sweep * step.forward, side * (act.pace * lift * step.lift + fold * 0.75));
    act.turn(`${name}Shin`, 0, 0, -side * (act.pace * lift * 0.4 * step.lift + fold * 0.5));
    act.turn(name, 0, ahead * side * fold * 0.2);
  });
}

const SENTRY: Quad = { hip: [24, 40, 22], knee: [40, 52, 36], foot: [48, 0, 44] };

export const trainingDrone = creature({
  stride: 0.85,
  height: 0.78,
  reach: 0.9,
  muzzle: ['gun', [0, 50, 58]],
  accent: 0x3fe4ff,
  bones: { body: [null, [0, 44, 0]], turret: ['body', [0, 56, 0]], gun: ['turret', [0, 62, 18]], ...quadBones('body', SENTRY) },
  build: (b, on) => {
    on('body', () => {
      loft(b, [{ at: [0, 34, 0], wide: 22, up: 22 }, { at: [0, 41, 0], wide: 32, up: 32 }, { at: [0, 49, 0], wide: 32, up: 32 }, { at: [0, 55, 0], wide: 24, up: 24 }], { sides: 8, turn: 0.5, upward: [0, 0, 1], start: METAL.blackDeep, end: METAL.blackLight, paint: (band, sector) => crisp(band === 0 ? METAL.black : band === 1 ? (sector % 2 ? METAL.white : METAL.whiteLight) : METAL.whiteDeep) });
      for (const [x, z, out] of [[29.6, 0, [1, 0, 0]], [-29.6, 0, [-1, 0, 0]]] as const) hazard(b, panelAt([x, 45, z], out), [20, 6], 4, 0.6);
    });
    on('turret', () => {
      barrel(b, [0, 54, 0], [0, 60, 0], [[0, 17, METAL.black], [1, 17, METAL.black]], { sides: 10, flat: true });
      plate(b, { outline: [[-20, 58, -23], [20, 58, -23], [26, 58, -8], [22, 58, 20], [-22, 58, 20], [-26, 58, -8]], lift: [0, 15, 0], bevel: 5 }, plated(NAVY));
      const top = panelAt([0, 73, -2], [0, 1, 0], [0, 0, -1]);
      [METAL.amber, METAL.whiteLight, METAL.amber, METAL.red].forEach((look, ring) => disc(b, top, 17 - ring * 4, 12, over(look, ring + 1)));
      b.mirror(() => {
        barrel(b, [15, 65, 17], [16, 65, 25], [[0, 5.5, METAL.black], [0.5, 6, METAL.steel], [1, 5, METAL.black]], { sides: 8, end: METAL.cyan, flat: true });
        cube(b, [27, 65, -6], [6, 12, 20], 2, slabLook(WHITE));
        patch(b, panelAt([30.1, 65, -6], [1, 0, 0]), [0, 0], [12, 3], METAL.cyan, 0.3);
      });
      limb(b, [[-14, 72, -18], [-14, 92, -22]], [1, 0.7], METAL.steel, { sides: 4 });
      gem(b, [-14, 94, -22.4], [2.4, 2.4, 2.4], METAL.red, 5);
    });
    on('gun', () => {
      cube(b, [0, 62, 20], [16, 11, 12], 2, slabLook(GREY));
      for (const x of [-4, 4]) barrel(b, [x, 62, 24], [x, 62, 50], [[0, 3, METAL.steel], [0.45, 2.2, METAL.steel], [0.75, 3.1, METAL.black], [1, 3.1, METAL.black]], { sides: 6, end: METAL.cyan, flat: true });
    });
    for (const name of FEET) {
      const [hip, knee, foot] = [quadPoint(SENTRY.hip, name), quadPoint(SENTRY.knee, name), quadPoint(SENTRY.foot, name)];
      on(name, () => {
        gem(b, hip, [6, 6, 6], crisp(METAL.black));
        limb(b, [hip, knee], [5.4, 4.4], crisp(METAL.white), { sides: 4, turn: Math.PI / 4 });
      });
      on(`${name}Shin`, () => {
        gem(b, knee, [5.6, 5.6, 5.6], crisp(METAL.black));
        limb(b, [knee, [foot[0], 8, foot[2]]], [4.2, 3.4], crisp(METAL.steelLight), { sides: 4, turn: Math.PI / 4 });
        limb(b, [[foot[0], 10, foot[2]], [foot[0], 0, foot[2]]], [5, 6.4], crisp(METAL.black), { sides: 6, caps: METAL.blackDeep });
      });
    }
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 0.85;
    knock(act, 'body', { lunge: -7, recoil: 8, sink: 26, roll: 0.22, tilt: 0.3 });
    act.shift('body', 0, pace * 1.8 * Math.abs(wave(run)), 0);
    act.turn('body', 0.1 * strike, 0, pace * 0.05 * wave(run));
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    act.turn('turret', 0.25 * ease(dying) + 0.22 * coil - 0.12 * spring, (1 - pace) * 0.7 * Math.sin(time * 0.7) * (1 - Math.min(1, Math.abs(strike) * 4)));
    act.shift('gun', 0, 0, -9 * spring - 5 * coil).turn('gun', -0.12 * spring + 0.4 * ease(dying));
    march(act, run, 0.95, 0.4);
  },
});

const PERIMETER: Quad = { hip: [20, 36, 20], knee: [40, 50, 36], foot: [47, 0, 46] };

export const needleTurret = creature({
  stride: 1,
  height: 1.08,
  reach: 1.1,
  muzzle: ['gun', [0, 84, 62]],
  accent: 0xff3344,
  bones: { body: [null, [0, 40, 0]], turret: ['body', [0, 58, 0]], gun: ['turret', [0, 82, 14]], drum: ['turret', [0, 88, -26]], ...quadBones('body', PERIMETER) },
  build: (b, on) => {
    on('body', () => {
      loft(b, [{ at: [0, 28, 0], wide: 16, up: 16 }, { at: [0, 34, 0], wide: 27, up: 27 }, { at: [0, 44, 0], wide: 27, up: 27 }, { at: [0, 50, 0], wide: 19, up: 19 }], { sides: 8, turn: 0.5, upward: [0, 0, 1], start: METAL.blackDeep, end: METAL.blackLight, paint: (band) => crisp(band === 1 ? METAL.navy : band === 2 ? METAL.navyLight : METAL.navyDeep) });
      barrel(b, [0, 48, 0], [0, 62, 0], [[0, 11, METAL.steel], [0.3, 13, METAL.black], [0.7, 13, METAL.black], [1, 15, METAL.steel]], { sides: 10, flat: true });
      stencil(b, panelAt([0, 39, 25.2], [0, 0, 1]), 'P4', { cell: 1.6, lift: 0.4 }, METAL.whiteLight);
    });
    on('turret', () => {
      plate(b, { outline: [[0, 64, 26], [0, 80, 32], [0, 100, 20], [0, 106, -6], [0, 98, -30], [0, 68, -26]].map(([, y, z]): Point => [-19, y!, z!]), lift: [38, 0, 0], bevel: 0 }, { face: null, side: METAL.navy });
      b.mirror(() => {
        plate(b, { outline: [[19, 62, 28], [19, 80, 34], [19, 102, 21], [19, 108, -7], [19, 99, -32], [19, 66, -28]], lift: [9, 0, 0], bevel: 3 }, plated(WHITE));
        plate(b, { outline: [[28, 70, 14], [28, 90, 12], [28, 92, -14], [28, 72, -14]], lift: [3, 0, 0], bevel: 1 }, plated(NAVY));
        patch(b, panelAt([31, 81, -1], [1, 0, 0]), [0, 0], [18, 3], METAL.red, 0.3);
      });
      plate(b, { outline: [[-17, 106.4, -6], [17, 106.4, -6], [17, 100, 20], [-17, 100, 20]], lift: [0, 6, 1.5], bevel: 2 }, plated(NAVY));
      cube(b, [0, 90, 27], [34, 14, 10], 2.5, slabLook(BLACK));
      const face = panelAt([0, 90, 32], [0, 0, 1]);
      disc(b, face, 6, 8, over(METAL.red, 1));
      disc(b, face, 2.4, 6, over(METAL.pinkPale, 2));
      for (const x of [-11.5, 11.5]) disc(b, { ...face, centre: [x, 90, 32] }, 3.2, 6, over(METAL.yellow, 1));
      limb(b, [[14, 106, -16], [14, 130, -19]], [1.3, 1], METAL.black, { sides: 4 });
      cube(b, [14, 132, -19], [4.6, 5, 4.6], 1, METAL.red);
    });
    on('gun', () => {
      cube(b, [0, 77, 26], [30, 11, 18], 2, slabLook(GREY));
      for (const [x, y] of [[-10, 79], [0, 79], [10, 79], [-5, 73.5], [5, 73.5]] as const) {
        barrel(b, [x, y, 34], [x, y, 54], [[0, 2.6, METAL.black], [0.3, 1.5, METAL.steelLight], [0.8, 1.2, METAL.steelLight], [0.8, 1.7, METAL.red], [1, 0.2, METAL.red]], { sides: 5, flat: true });
      }
    });
    on('drum', () => {
      barrel(b, [-14, 84, -30], [14, 84, -30], [[0, 12, METAL.steel], [0.12, 14, METAL.black], [0.46, 14, METAL.amber], [0.54, 14, METAL.black], [0.88, 14, METAL.steel], [1, 12, METAL.steel]], { sides: 10, start: METAL.steel, end: METAL.steel, flat: true });
    });
    for (const name of FEET) {
      const [hip, knee, foot] = [quadPoint(PERIMETER.hip, name), quadPoint(PERIMETER.knee, name), quadPoint(PERIMETER.foot, name)];
      on(name, () => {
        limb(b, [hip, knee], [6, 5], crisp(METAL.black), { sides: 5 });
        limb(b, [[hip[0], hip[1] - 5, hip[2]], [knee[0] * 0.94, knee[1] - 9, knee[2] * 0.94]], [2, 2], METAL.steelLight, { sides: 4 });
      });
      on(`${name}Shin`, () => {
        gem(b, knee, [7, 7, 7], crisp(METAL.navyDeep));
        const out: Point = [Math.sign(foot[0]) * 0.7, 0.12, Math.sign(foot[2]) * 0.7];
        limb(b, [knee, [foot[0], 10, foot[2]]], [6.4, 5], crisp(METAL.white), { sides: 4, turn: Math.PI / 4 });
        patch(b, panelAt([foot[0] * 0.97 + out[0] * 5.2, 24, foot[2] * 0.95 + out[2] * 5.2], out), [0, 0], [4, 9], METAL.red, 0.5);
        limb(b, [[foot[0], 12, foot[2]], [foot[0], 0, foot[2]]], [6, 8], crisp(METAL.black), { sides: 6, caps: METAL.blackDeep });
      });
    }
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 1;
    knock(act, 'body', { lunge: -6, recoil: 7, sink: 22, roll: 0.25, tilt: 0.3 });
    act.shift('body', 0, pace * 2 * Math.abs(wave(run)), 0);
    act.turn('body', 0.06 * strike, 0, pace * 0.04 * wave(run));
    const alert = 1 - Math.min(1, Math.abs(strike) * 4);
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    act.turn('turret', 0.35 * ease(dying) + 0.2 * coil - 0.12 * spring, (1 - pace) * 0.9 * Math.sin(time * 0.55) * alert);
    act.shift('gun', 0, 0, -8 * spring - 5 * coil).turn('gun', -0.07 * spring + 0.3 * ease(dying));
    act.turn('drum', travelled * (FULL / 3) + turning(time, 1 / 3) + Math.max(0, strike) * 1.4);
    march(act, run, 0.85, 0.36);
  },
});

const PERCH: Quad = { hip: [15, 44, 15], knee: [36, 66, 32], foot: [52, 0, 48] };

export const longAssessor = creature({
  stride: 1.1,
  height: 1.22,
  reach: 1.1,
  muzzle: ['gun', [0, 108, 112]],
  accent: 0xffd53a,
  bones: { body: [null, [0, 46, 0]], mast: ['body', [0, 58, 0]], gun: ['mast', [0, 106, 2]], ...quadBones('body', PERCH) },
  build: (b, on) => {
    on('body', () => {
      loft(b, [{ at: [0, 34, 0], wide: 12, up: 12 }, { at: [0, 40, 0], wide: 21, up: 21 }, { at: [0, 50, 0], wide: 21, up: 21 }, { at: [0, 57, 0], wide: 13, up: 13 }], { sides: 6, upward: [0, 0, 1], start: METAL.blackDeep, end: METAL.blackLight, paint: (band) => crisp(band === 1 ? METAL.black : METAL.blackLight) });
      cube(b, [0, 45, -20], [22, 14, 14], 2.4, slabLook(NAVY));
      stencil(b, panelAt([0, 45, -27], [0, 0, -1]), '44', { cell: 1.5, lift: 0.4 }, METAL.whiteLight);
    });
    on('mast', () => {
      barrel(b, [0, 56, 0], [0, 98, 0], [[0, 8, METAL.steel], [0.2, 8, METAL.black], [0.22, 5, METAL.steelLight], [0.7, 5, METAL.steelLight], [0.72, 9, METAL.black], [1, 9, METAL.black]], { sides: 7, flat: true });
      for (const y of [72, 80]) hazard(b, panelAt([0, y, 5.2], [0, 0, 1]), [8, 4], 3);
    });
    on('gun', () => {
      cube(b, [0, 107, -4], [24, 20, 46], 3.4, slabLook(WHITE));
      cube(b, [0, 107, -34], [16, 24, 16], 2.6, slabLook(NAVY));
      barrel(b, [0, 108, 18], [0, 108, 110], [[0, 7, METAL.black], [0.18, 7, METAL.steel], [0.2, 4.4, METAL.steel], [0.5, 4, METAL.steelLight], [0.86, 3.6, METAL.black], [0.87, 6.4, METAL.black], [1, 6.4, METAL.black]], { sides: 7, end: METAL.yellow, flat: true });
      for (const z of [44, 60, 76]) barrel(b, [0, 108, z], [0, 108, z + 4], [[0, 6, METAL.amber], [1, 6, METAL.amber]], { sides: 7, start: METAL.amberDeep, end: METAL.amberDeep, flat: true });
      barrel(b, [0, 126, -22], [0, 126, 24], [[0, 5.6, METAL.black], [0.2, 5.6, METAL.navy], [0.72, 5.6, METAL.black], [0.76, 8, METAL.navy], [1, 8, METAL.navyLight]], { sides: 8, start: METAL.blackDeep, end: METAL.yellow, flat: true });
      for (const z of [-10, 10]) cube(b, [0, 119, z], [5, 7, 5], 0, slabLook(GREY));
      patch(b, panelAt([0, 134.2, 17], [0, 1, 0], [0, 0, 1]), [0, 0], [4, 10], METAL.yellow, 0.4);
      patch(b, panelAt([0, 117.2, -18], [0, 1, 0], [0, 0, 1]), [0, 0], [14, 5], METAL.yellow, 0.4);
      b.mirror(() => {
        cube(b, [15, 106, -6], [6, 13, 26], 1.6, slabLook(BLACK));
        patch(b, panelAt([18, 107, -6], [1, 0, 0]), [0, 0], [18, 3], METAL.yellow, 0.4);
      });
      limb(b, [[8, 118, -34], [8, 148, -39]], [1.1, 0.8], METAL.steel, { sides: 4 });
      gem(b, [8, 150, -39.4], [2.4, 2.4, 2.4], METAL.red, 5);
    });
    for (const name of FEET) {
      const [hip, knee, foot] = [quadPoint(PERCH.hip, name), quadPoint(PERCH.knee, name), quadPoint(PERCH.foot, name)];
      on(name, () => {
        gem(b, hip, [5, 5, 5], crisp(METAL.steel));
        limb(b, [hip, knee], [4.6, 3.8], crisp(METAL.white), { sides: 4, turn: Math.PI / 4 });
      });
      on(`${name}Shin`, () => {
        gem(b, knee, [5.4, 5.4, 5.4], crisp(METAL.navyDeep));
        limb(b, [knee, [foot[0], 7, foot[2]]], [3.8, 2.6], crisp(METAL.black), { sides: 5 });
        limb(b, [[foot[0], 9, foot[2]], [foot[0], 0, foot[2]]], [3.4, 5.6], crisp(METAL.steel), { sides: 6, caps: METAL.blackDeep });
      });
    }
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 1.1;
    knock(act, 'body', { lunge: -9, recoil: 8, sink: 24, roll: 0.24, tilt: 0.3 });
    act.shift('body', 0, pace * 2 * Math.abs(wave(run)), 0);
    act.turn('body', 0.05 * strike, 0, pace * 0.04 * wave(run));
    const alert = 1 - Math.min(1, Math.abs(strike) * 4);
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    act.turn('mast', 0.3 * ease(dying), (1 - pace) * 0.12 * Math.sin(time * 0.4) * alert);
    act.shift('gun', 0, -5 * coil, -13 * spring - 9 * coil).turn('gun', 0.14 * coil - 0.09 * spring + 0.4 * ease(dying) + 0.03 * Math.sin(time * 1.1) * alert);
    march(act, run, 0.8, 0.34);
  },
});

const FRAME_BONES = {
  body: [null, [0, 88, 0]],
  chest: ['body', [0, 102, 0]],
  head: ['chest', [0, 160, 4]],
  armL: ['chest', [44, 146, 0]],
  foreL: ['armL', [55, 108, 2]],
  armR: ['chest', [-44, 146, 0]],
  foreR: ['armR', [-55, 108, 2]],
  thighL: ['body', [16, 82, 0]],
  shinL: ['thighL', [18, 46, 4]],
  footL: ['shinL', [19, 12, -2]],
  thighR: ['body', [-16, 82, 0]],
  shinR: ['thighR', [-18, 46, 4]],
  footR: ['shinR', [-19, 12, -2]],
} as const satisfies Readonly<Record<string, readonly [string | null, Point]>>;

export const riotFrame = creature<keyof typeof FRAME_BONES>({
  stride: 1.7,
  height: 1.55,
  reach: 1.4,
  accent: 0xff5edc,
  bones: FRAME_BONES,
  build: (b, on) => {
    on('body', () => {
      cube(b, [0, 90, 0], [34, 16, 24], 4, slabLook(BLACK));
      cube(b, [0, 88, 13], [14, 18, 6], 2, slabLook(WHITE));
      b.mirror(() => cube(b, [20, 88, 1], [7, 14, 18], 2, slabLook(WHITE)));
    });
    on('chest', () => {
      loft(b, [{ at: [0, 97, 0], wide: 19, up: 12, down: 12 }, { at: [0, 116, 0], wide: 27, up: 15, down: 16 }, { at: [0, 146, -1], wide: 33, up: 15, down: 18 }, { at: [0, 158, -2], wide: 20, up: 9, down: 12 }], { sides: 8, turn: 0.5, upward: [0, 0, 1], paint: METAL.black, end: METAL.blackDeep });
      for (const y of [108, 114, 120]) patch(b, panelAt([0, y, 16.4], [0, 0, 1]), [0, 0], [y === 114 ? 22 : 14, 1.8], METAL.pink, 0.4);
      b.mirror(() => {
        plate(b, { outline: [[2.5, 126, 15], [28, 128, 13], [32, 150, 9], [22, 158, 7], [2.5, 154, 13]], lift: [0, 0, 7], bevel: 2.6 }, plated(WHITE));
        plate(b, { outline: [[9, 102, 13], [24, 104, 11], [27, 122, 12], [13, 122, 15]], lift: [1, 0, 5], bevel: 1.6 }, plated(WHITE));
        plate(b, { outline: [[3, 112, -16], [26, 114, -14], [30, 150, -14], [3, 156, -17]], lift: [0, 0, -8], bevel: 3 }, plated(NAVY));
        limb(b, [[17, 150, -20], [24, 164, -14], [18, 166, 0]], [2.4, 2.4, 2], METAL.hose, { sides: 5 });
      });
      patch(b, panelAt([0, 141, 19], [0, 0, 1]), [0, 0], [3.4, 26], METAL.pink, 0.4);
      cube(b, [0, 136, -26], [20, 28, 9], 2.5, slabLook(BLACK));
      stencil(b, panelAt([0, 142, -30.6], [0, 0, -1]), 'R-31', { cell: 1.2, lift: 0.4 }, METAL.whiteLight);
      patch(b, panelAt([0, 130, -30.6], [0, 0, -1]), [0, 0], [12, 3], METAL.pink, 0.4);
    });
    on('head', () => {
      loft(b, [{ at: [0, 158, 3], wide: 13, up: 13, down: 12 }, { at: [0, 168, 4], wide: 17, up: 17, down: 15 }, { at: [0, 184, 3], wide: 16, up: 15, down: 15 }, { at: [0, 192, 1], wide: 10, up: 8, down: 10 }], { sides: 8, turn: 0.5, upward: [0, 0, 1], start: METAL.black, end: METAL.whiteLight, paint: (band, sector) => crisp(band === 0 ? METAL.black : sector === 0 && band === 1 ? METAL.black : sector % 2 ? METAL.white : METAL.whiteLight) });
      const visor = panelAt([0, 176, 19], [0, 0.05, 1]);
      plate(b, { outline: [[-14, 170, 15], [14, 170, 15], [15, 182, 14], [-15, 182, 14]], lift: [0, 0, 4], bevel: 1.4 }, { face: METAL.blackDeep, side: METAL.whiteDeep, bevel: METAL.whiteDeep });
      patch(b, visor, [0, 0.4], [21, 3.4], METAL.pink, 0.6);
      cube(b, [0, 193, -2], [6, 5, 22], 1.6, slabLook(NAVY));
      b.mirror(() => cube(b, [17, 175, 0], [4, 10, 9], 1.2, slabLook(BLACK)));
    });
    b.mirror((side) => {
      const [arm, fore, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => {
        gem(b, [44, 146, 0], [10, 10, 10], crisp(METAL.black));
        limb(b, [[44, 146, 0], [55, 108, 2]], [8, 7], crisp(METAL.black), { sides: 6 });
        loft(b, [{ at: [40, 160, 0], wide: 8, up: 12 }, { at: [48, 156, 0], wide: 14, up: 17 }, { at: [59, 144, 0], wide: 14, up: 17 }, { at: [63, 128, 0], wide: 9, up: 13 }], { sides: 6, turn: 0.5, upward: [0, 0, 1], start: METAL.whiteDeep, end: METAL.whiteDeep, paint: (band, sector) => crisp(band === 0 ? METAL.whiteLight : sector % 2 ? METAL.white : METAL.whiteLight) });
        patch(b, panelAt([64.5, 141, 0], [1, 0.32, 0]), [0, 0], [12, 3], METAL.pink, 1.2);
      });
      on(fore, () => {
        gem(b, [55, 108, 2], [8, 8, 8], crisp(METAL.steel));
        limb(b, [[55, 108, 2], [57, 76, 10]], [9, 7.5], crisp(METAL.white), { sides: 6 });
        cube(b, [57, 70, 12], [13, 13, 15], 3, slabLook(BLACK));
        if (side === -1) return;
        const shield: readonly Point[] = [[66, 62, 34], [66, 126, 34], [66, 138, 22], [66, 138, -16], [66, 126, -26], [66, 62, -26], [66, 50, -14], [66, 50, 24]];
        plate(b, { outline: shield, lift: [6, 0, 0], bevel: 2 }, plated(NAVY));
        const face = panelAt([72, 94, 4], [1, 0, 0]);
        ribbon(b, face, [[-24, -36], [24, -36], [24, 36], [-24, 36]], 3, METAL.whiteLight, { closed: true, lift: 0.4 });
        hazard(b, { ...face, centre: [72, 120, 4] }, [44, 9], 5);
        hazard(b, { ...face, centre: [72, 68, 4] }, [44, 9], 5);
        symbol(b, face, 'mcorp', { cell: 2.6, lift: 0.5 }, METAL.whiteLight);
        cube(b, [63, 92, 6], [6, 14, 10], 1, slabLook(GREY));
      });
      if (side === -1) on(fore, () => {
        barrel(b, [57, 70, 12], [57, 72, 72], [[0, 4, METAL.black], [0.12, 4, METAL.black], [0.14, 3, METAL.steel], [0.36, 3, METAL.steel], [0.36, 4.6, METAL.black], [0.44, 4.6, METAL.pink], [0.56, 4.6, METAL.black], [0.62, 4.6, METAL.pink], [0.74, 4.6, METAL.black], [0.8, 4.6, METAL.pinkPale], [0.94, 4.6, METAL.black], [1, 2.6, METAL.black]], { sides: 7, end: METAL.steelLight, flat: true });
      });
      on(thigh, () => {
        limb(b, [[16, 84, 0], [18, 46, 4]], [11, 8], crisp(METAL.black), { sides: 6 });
        plate(b, { outline: [[10, 54, 9], [25, 54, 8], [27, 78, 8], [8, 80, 9]], lift: [0, 0, 6], bevel: 2 }, plated(WHITE));
        plate(b, { outline: [[27, 52, -7], [27, 52, 8], [28, 80, 9], [28, 80, -9]], lift: [4, 0, 0], bevel: 1.4 }, plated(NAVY));
      });
      on(shin, () => {
        gem(b, [18, 47, 5], [8.5, 8.5, 8.5], crisp(METAL.steel));
        limb(b, [[18, 46, 4], [19, 12, -2]], [8, 7], crisp(METAL.black), { sides: 6 });
        plate(b, { outline: [[11, 16, 5], [27, 16, 5], [28, 44, 11], [10, 44, 11]], lift: [0, 0, 5], bevel: 2 }, plated(WHITE));
      });
      on(foot, () => {
        plate(b, { outline: [[9, 0, -13], [29, 0, -13], [31, 0, 16], [25, 0, 24], [13, 0, 24], [7, 0, 16]], lift: [0, 13, 0], bevel: 4 }, plated(BLACK));
        plate(b, { outline: [[12, 12, 6], [26, 12, 6], [24, 9, 20], [14, 9, 20]], lift: [0, 3, 0], bevel: 1 }, plated(WHITE));
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.15)];
    const run = travelled / 1.7;
    const still = 1 - pace;
    const sunk = pace * 3 * Math.abs(wave(run)) + 5 * spring + 3 * coil;
    act.shift('body', 0, -sunk - fallen * 62, spring * 14 - hurt * 6 - fallen * 8).turn('body', 0.12 * pace + 0.1 * spring - 0.1 * hurt + 0.3 * fallen, pace * 0.12 * wave(run), 0.08 * fallen);
    act.turn('chest', 0.06 + 0.02 * Math.sin(time * 1.6) + 0.2 * spring - 0.14 * hurt + 0.55 * fallen, -pace * 0.22 * wave(run) + 0.6 * coil * -1 + 0.55 * spring, 0);
    act.turn('head', -0.06 + 0.5 * fallen + 0.2 * hurt, still * 0.35 * Math.sin(time * 0.6) + 0.35 * coil - 0.4 * spring, 0.2 * fallen);
    act.turn('armR', -0.15 + pace * 0.45 * wave(run) - 1.9 * coil - 0.9 * spring, 0, -0.1 - 0.25 * coil).turn('foreR', -0.35 - pace * 0.4 - 0.9 * coil + 0.25 * spring + 0.3 * fallen);
    act.turn('armL', -0.2 - pace * 0.3 * wave(run) - 0.25 * coil + 0.5 * spring, 0, 0.08).turn('foreL', -0.4 - pace * 0.2 - 0.3 * coil + 0.4 * fallen, -0.25 - 0.3 * coil);
    for (const [joints, lead] of [[['thighL', 'shinL', 'footL'], 0], [['thighR', 'shinR', 'footR'], 0.5]] as const) {
      const step = strideAt(run + lead, 0.52, 74, 18);
      act.leg(joints, pace * step.forward + spring * (lead ? -16 : 18) + fallen * (lead ? 26 : -30), pace * step.lift + fallen * 4);
    }
  },
});

const MONITOR_LEADS = ['leadA', 'leadB', 'leadC'] as const;

export const monitor = creature({
  stride: 1.8,
  height: 1.34,
  reach: 1.2,
  airborne: true,
  accent: 0xff5edc,
  muzzle: ['body', [0, 104, 40]],
  bones: {
    body: [null, [0, 100, 0]],
    feelerL: ['body', [9, 138, -6]],
    feelerR: ['body', [-9, 138, -6]],
    armL: ['body', [46, 96, 6]],
    foreL: ['armL', [64, 74, 14]],
    armR: ['body', [-46, 96, 6]],
    foreR: ['armR', [-64, 74, 14]],
    leadA: ['body', [-16, 66, -4]],
    leadB: ['body', [4, 66, -10]],
    leadC: ['body', [18, 66, 0]],
  },
  build: (b, on) => {
    on('body', () => {
      const case_ = (z: number, half: number, low: number, high: number): readonly Point[] => [[-half, low + 6, z], [-half + 6, low, z], [half - 6, low, z], [half, low + 6, z], [half, high - 6, z], [half - 6, high, z], [-half + 6, high, z], [-half, high - 6, z]];
      plate(b, { outline: case_(-2, 44, 66, 138), lift: [0, 0, 28], bevel: 4 }, plated(WHITE));
      loft(b, [{ at: [0, 102, 0], wide: 42, up: 34 }, { at: [0, 102, -16], wide: 38, up: 31 }, { at: [0, 100, -34], wide: 24, up: 20 }, { at: [0, 99, -42], wide: 16, up: 13 }], { sides: 8, turn: 0.5, end: METAL.black, paint: (band, sector) => crisp(band === 0 ? (sector === 0 ? METAL.navyLight : METAL.navy) : band === 1 ? METAL.navyDeep : METAL.black) });
      const glass = panelAt([0, 103, 26.2], [0, 0, 1]);
      decal(b, glass, [[-37, -26], [-32, -30], [32, -30], [37, -26], [37, 26], [32, 30], [-32, 30], [-37, 26]], METAL.blackDeep, 0.3);
      ribbon(b, glass, [[-34, -26], [34, -26], [34, 27], [-34, 27]], 2, over(METAL.pink, 3), { closed: true, lift: 0.3 });
      ribbon(b, glass, [[-31, 0], [-19, 0], [-14, 5], [-9, -4], [-3, 20], [4, -20], [9, 6], [14, 0], [31, 0]], 3, over(METAL.pink, 4), { lift: 0.3 });
      for (const [x, y, wide] of [[-22, 20, 16], [-25, 15, 10], [21, -19, 18], [24, -14, 12]] as const) patch(b, glass, [x, y], [wide, 2], over(METAL.pinkPale, 5), 0.3);
      const cap = panelAt([0, 138, 12], [0, 1, 0], [0, 0, -1]);
      cube(b, [0, 140, 10], [40, 5, 22], 1.6, slabLook(WHITE));
      patch(b, { ...cap, centre: [0, 142.6, 10] }, [0, 0], [5, 16], METAL.red, 0.3);
      patch(b, { ...cap, centre: [0, 142.6, 10] }, [0, 0], [16, 5], METAL.red, 0.3);
      for (const y of [70, 76]) patch(b, panelAt([31, y - 1, 26.4], [0, 0, 1]), [0, 0], [6, 2.4], y === 70 ? METAL.red : METAL.cyan, 0.3);
      barrel(b, [0, 68, 2], [0, 56, 2], [[0, 22, METAL.black], [0.4, 18, METAL.steel], [0.5, 15, METAL.pink], [0.7, 13, METAL.pinkPale], [1, 6, METAL.black]], { sides: 10, end: METAL.pink });
    });
    b.mirror((side) => {
      on(side === 1 ? 'feelerL' : 'feelerR', () => {
        limb(b, [[9, 137, -6], [20, 156, -9], [side === 1 ? 34 : 27, side === 1 ? 170 : 163, -11]], [1.3, 1, 0.8], METAL.steel, { sides: 4 });
        gem(b, side === 1 ? [34, 171, -11] : [27, 164, -11], [2.4, 2.4, 2.4], METAL.pink, 5);
      });
      on(side === 1 ? 'armL' : 'armR', () => {
        gem(b, [46, 96, 6], [7, 7, 7], crisp(METAL.black));
        limb(b, [[46, 96, 6], [64, 74, 14]], [4, 3.4], crisp(METAL.whiteDeep), { sides: 5 });
      });
      on(side === 1 ? 'foreL' : 'foreR', () => {
        gem(b, [64, 74, 14], [5, 5, 5], crisp(METAL.black));
        limb(b, [[64, 74, 14], [58, 66, 38]], [3.4, 2.8], crisp(METAL.white), { sides: 5 });
        if (side === 1) {
          barrel(b, [58, 66, 38], [56, 65, 62], [[0, 4.6, METAL.black], [0.08, 4.4, METAL.pink], [0.5, 4.4, METAL.pinkPale], [0.62, 4.8, METAL.black], [0.72, 2, METAL.steel], [0.78, 0.9, METAL.steelLight], [1, 0.2, METAL.steelLight]], { sides: 7, flat: true });
          cube(b, [58.4, 66.2, 34], [10, 2.4, 2.4], 0.4, crisp(METAL.steelLight));
        } else for (const bend of [-1, 1]) limb(b, [[58, 66, 38], [58 + bend * 6, 66, 46], [58 + bend * 2, 65, 55]], [2, 1.8, 0.8], crisp(METAL.steel), { sides: 4 });
      });
    });
    for (const [index, name] of MONITOR_LEADS.entries()) on(name, () => {
      const [x, z] = [[-16, -4], [4, -10], [18, 0]][index]! as [number, number];
      const drop = [36, 26, 32][index]!;
      limb(b, [[x, 68, z], [x * 1.2, 68 - drop * 0.5, z - 3], [x * 1.05, 68 - drop, z]], [2, 1.6, 1.4], index === 1 ? METAL.amberDeep : METAL.hose, { sides: 4 });
      gem(b, [x * 1.05, 67 - drop, z], [2.4, 3.2, 2.4], index === 1 ? METAL.cyan : crisp(METAL.steelLight), 5);
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.2)];
    const run = travelled / 1.8;
    knock(act, 'body', { lunge: 10, recoil: 13, sink: 58, roll: 0.5, pitch: 0.45 });
    act.shift('body', 0, 4 * Math.sin(time * 1.6) * (1 - dying), 0);
    act.turn('body', 0.14 * pace - 0.2 * coil + 0.14 * spring, 0.1 * Math.sin(time * 0.7), 0.05 * Math.sin(time * 1.1) + 0.08 * pace * wave(run) + 0.12 * hurt * Math.sin(time * 40));
    const quiver = 0.05 * Math.sin(time * 9) + 0.25 * hurt;
    act.turn('feelerL', quiver - 0.2 * pace, 0, 0).turn('feelerR', -quiver - 0.2 * pace, 0, 0);
    const drift = 0.1 * Math.sin(time * 1.6 - 0.6);
    act.turn('armL', drift + 0.32 * pace * wave(run - 0.1) - 0.5 * coil - 0.35 * spring, 0.35 * spring - 0.3 * coil, 0.1).turn('foreL', -0.15 - drift + 0.35 * spring - 0.6 * coil, 0.15 * spring);
    act.turn('armR', -drift - 0.32 * pace * wave(run - 0.1) - 0.3 * coil, 0, -0.1).turn('foreR', -0.15 + drift, 0.12 * Math.sin(time * 3), 0);
    MONITOR_LEADS.forEach((name, index) => act.turn(name, pace * (0.25 + 0.2 * wave(run - 0.2 - index * 0.13)) + 0.14 * Math.sin(time * 1.9 + index * 1.7) + 0.6 * fallen, 0, 0.1 * Math.sin(time * 1.3 + index)));
  },
});

