import type { Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, panelAt, patch, plate, slabLook, stencil, type Finish } from '../kit/hardware.ts';
import { card, creature, crisp, cube, each, ease, gem, knock, limb, loft, shine, spike, strideAt, tint, wave, type Act, type CreatureDesign } from './kit.ts';
import { finishOf, plated } from './plates.ts';

const HOUND_BONES = {
  body: [null, [0, 62, 16]],
  hips: ['body', [0, 62, -8]],
  neck: ['body', [0, 68, 34]],
  head: ['neck', [0, 84, 52]],
  jaw: ['head', [0, 79, 56]],
  earL: ['head', [8, 94, 50]],
  earR: ['head', [-8, 94, 50]],
  tail: ['hips', [0, 70, -46]],
  tailTip: ['tail', [0, 80, -64]],
  shoulderL: ['body', [13, 60, 28]],
  elbowL: ['shoulderL', [14, 34, 20]],
  pawL: ['elbowL', [14, 10, 28]],
  shoulderR: ['body', [-13, 60, 28]],
  elbowR: ['shoulderR', [-14, 34, 20]],
  pawR: ['elbowR', [-14, 10, 28]],
  thighL: ['hips', [12, 60, -34]],
  kneeL: ['thighL', [14, 36, -24]],
  hockL: ['kneeL', [14, 17, -46]],
  thighR: ['hips', [-12, 60, -34]],
  kneeR: ['thighR', [-14, 36, -24]],
  hockR: ['kneeR', [-14, 17, -46]],
} as const satisfies Readonly<Record<string, readonly [string | null, Point]>>;

type HoundJoint = keyof typeof HOUND_BONES;

const GALLOP: readonly (readonly [readonly [HoundJoint, HoundJoint, HoundJoint], number, number])[] = [
  [['shoulderL', 'elbowL', 'pawL'], 0, 62],
  [['shoulderR', 'elbowR', 'pawR'], 0.14, 62],
  [['thighL', 'kneeL', 'hockL'], 0.5, 58],
  [['thighR', 'kneeR', 'hockR'], 0.62, 58],
];

const HOUND_STRIDE = 1.55;

function prowl(act: Act<HoundJoint>): void {
  const { pace, time, travelled, strike, hurt, dying } = act;
  const run = travelled / HOUND_STRIDE;
  const still = 1 - pace;
  const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
  const fallen = ease(dying * 1.2);
  knock(act, 'body', { lunge: 34, rise: 8, recoil: 8, sink: 44, roll: 1.2 });
  act.shift('body', 0, pace * 5 * wave(run + 0.1) - coil * 9 + still * 0.8 * Math.sin(time * 2.1), 0);
  act.turn('body', pace * 0.13 * wave(run + 0.3) - 0.34 * spring + 0.12 * coil);
  act.turn('hips', -pace * 0.24 * wave(run + 0.35) + 0.16 * spring - 0.1 * coil, still * 0.04 * Math.sin(time * 3));
  act.turn('neck', 0.1 * pace - pace * 0.12 * wave(run + 0.3) + 0.3 * spring + still * 0.16 * Math.sin(time * 0.6) + 0.3 * coil, still * 0.35 * Math.sin(time * 0.5));
  act.turn('head', -0.04 + pace * 0.1 * wave(run) + 0.16 * spring - 0.18 * coil, still * 0.15 * Math.sin(time * 0.5 - 0.6), still * 0.08 * Math.sin(time * 0.9));
  act.turn('jaw', 0.08 + pace * 0.1 + 0.6 * Math.max(coil, spring * (strike > 0.97 ? 0.35 : 1)) + 0.3 * hurt + 0.3 * fallen);
  const twitch = 0.2 * Math.max(0, Math.sin(time * 2.3) - 0.8) * 4 - 0.5 * (spring + coil + hurt);
  act.turn('earL', twitch - pace * 0.3).turn('earR', twitch * 0.7 - pace * 0.3);
  act.turn('tail', -0.2 + pace * 0.5 + 0.2 * spring, (still * 0.3 + 0.12) * Math.sin(time * 4.2)).turn('tailTip', pace * 0.3, (still * 0.35 + 0.1) * Math.sin(time * 4.2 - 0.8));
  for (const [joints, lead, reach] of GALLOP) {
    const front = joints[0].startsWith('shoulder');
    const { forward, lift } = strideAt(run + lead, 0.42, reach, front ? 20 : 17);
    const stretch = spring * (front ? 30 : -18) - coil * (front ? -4 : 6);
    act.leg(joints, pace * forward + stretch - fallen * (front ? -24 : 18), pace * lift + spring * (front ? 22 : 0) + fallen * 2);
  }
}

interface HoundLook {
  readonly plate: Finish;
  readonly trim: Finish;
  readonly frame: Finish;
  readonly piston: Paint;
  readonly hose: Paint;
  readonly eye: Paint;
  readonly strip: Paint;
  readonly ink: Paint;
  readonly mark: string;
  readonly worn: boolean;
}

const houndOf = (look: HoundLook, accent: number): CreatureDesign => creature<HoundJoint>({
  stride: HOUND_STRIDE,
  height: 0.86,
  reach: 1.1,
  accent,
  bones: HOUND_BONES,
  build: (b, on, joint) => {
    const [shell, trim, frame] = [slabLook(look.plate), slabLook(look.trim), slabLook(look.frame)];
    on('body', () => {
      cube(b, [0, 61, 21], [27, 27, 40], 6, frame);
      plate(b, { outline: [[-15, 74, 0], [15, 74, 0], [17, 76, 24], [11, 77, 42], [-11, 77, 42], [-17, 76, 24]], lift: [0, 6, 0], bevel: 3 }, plated(look.plate));
      patch(b, panelAt([0, 82.4, 18], [0, 1, 0], [0, 0, 1]), [0, 0], [4, 28], look.strip, 0.3);
      b.mirror(() => {
        plate(b, { outline: [[14, 46, 8], [14, 72, 4], [14, 76, 30], [14, 62, 42], [14, 46, 34]], lift: [5, 0, 0], bevel: 2 }, plated(look.plate));
        patch(b, panelAt([19.1, 60, 30], [1, 0, 0]), [0, 0], [3, 12], look.strip, 0.3);
      });
      stencil(b, panelAt([19.2, 60, 16], [1, 0, 0]), look.mark, { cell: 1.9, lift: 0.4 }, look.ink);
      stencil(b, panelAt([-19.2, 60, 16], [-1, 0, 0]), look.mark, { cell: 1.9, lift: 0.4 }, look.ink);
      cube(b, [0, 47, 30], [16, 6, 18], 2, trim);
    });
    limb(b, [[0, 60, 4], [0, 60, -6], [0, 60, -16]], [10, 9, 10], crisp(look.hose), { sides: 8, groups: [joint('body'), joint('hips'), joint('hips')] });
    for (const x of [-6, 6]) limb(b, [[x, 68, 6], [x * 1.2, 70, -6], [x, 68, -18]], [2, 2, 2], crisp(look.piston), { sides: 5, groups: [joint('body'), joint('hips'), joint('hips')] });
    on('hips', () => {
      cube(b, [0, 62, -31], [24, 23, 30], 5, frame);
      plate(b, { outline: [[-13, 73, -16], [13, 73, -16], [15, 73, -34], [9, 72, -48], [-9, 72, -48], [-15, 73, -34]], lift: [0, 5, 0], bevel: 2.5 }, plated(look.worn ? look.trim : look.plate));
      patch(b, panelAt([0, 78.2, -31], [0, 1, 0], [0, 0, 1]), [0, 0], [4, look.worn ? 9 : 22], look.strip, 0.3);
      if (look.worn) for (const [x, z] of [[-8, -22], [9, -38]] as const) limb(b, [[x, 74, z], [x * 1.5, 82, z - 4], [x * 1.9, 76, z - 12]], [1.4, 1.2, 1], look.hose, { sides: 4 });
      b.mirror(() => cube(b, [13, 62, -34], [6, 18, 20], 2, look.worn ? trim : shell));
    });
    on('neck', () => {
      limb(b, [[0, 68, 36], [0, 78, 45], [0, 86, 52]], [8, 7, 6], crisp(look.hose), { sides: 7 });
      b.mirror(() => limb(b, [[8, 66, 36], [7, 84, 48]], [2.2, 1.6], crisp(look.piston), { sides: 5 }));
    });
    on('head', () => {
      loft(b, [
        { at: [0, 88, 42], wide: 8, up: 6, down: 5 },
        { at: [0, 89, 50], wide: 12, up: 9, down: 7 },
        { at: [0, 88, 63], wide: 11, up: 7, down: 6 },
        { at: [0, 85, 84], wide: 6.5, up: 4, down: 4 },
      ], { sides: 6, turn: 0.5, square: 0.8, start: look.frame.face, end: look.frame.under, paint: (band, sector) => crisp(sector === 0 ? look.plate.top : sector === 2 ? look.frame.under : band === 2 ? look.trim.face : look.plate.face) });
      cube(b, [0, 92, 66], [21, 5, 7], 1, { front: look.eye, side: look.eye, top: look.eye, bottom: look.frame.under, back: look.frame.under, edge: look.eye });
      cube(b, [0, 95.6, 63], [22, 3, 13], 1, slabLook(look.trim));
      cube(b, [0, 84, 87], [9, 5, 5], 1, frame);
    });
    on('jaw', () => {
      plate(b, { outline: [[-7, 74, 54], [7, 74, 54], [6, 75, 84], [-6, 75, 84]], lift: [0, 4.5, 0], bevel: 1 }, plated(look.frame));
      b.mirror(() => {
        for (const z of [82, 75, 68]) spike(b, [5, 79, z], [5.4, 85, z + 0.6], 1.5, crisp(look.piston), 4);
      });
    });
    on('earL', () => card(b, [[5, 94, 53], [11, 94, 51], [13, 110, 43], [10, 112, 42]], [0.2, 0.3, 1], look.trim.face, look.frame.face));
    on('earR', () => card(b, look.worn ? [[-5, 94, 53], [-11, 94, 51], [-12, 101, 48], [-7, 99, 50]] : [[-5, 94, 53], [-11, 94, 51], [-13, 110, 43], [-10, 112, 42]], [-0.2, 0.3, 1], look.trim.face, look.frame.face));
    limb(b, [[0, 68, -46], [0, 73, -56], [0, 80, -64], [0, 96, -72]], [3.6, 3, 2.4, 1.8], crisp(look.hose), { sides: 5, groups: [joint('hips'), joint('tail'), joint('tailTip'), joint('tailTip')] });
    on('tailTip', () => {
      cube(b, [0, 97, -72.5], [6, 7, 5], 1, trim);
      gem(b, [0, 102, -73], [2.4, 2.4, 2.4], look.strip, 5);
    });
    b.mirror((side) => {
      const [shoulder, elbow, paw, thigh, knee, hock] = side === 1 ? (['shoulderL', 'elbowL', 'pawL', 'thighL', 'kneeL', 'hockL'] as const) : (['shoulderR', 'elbowR', 'pawR', 'thighR', 'kneeR', 'hockR'] as const);
      on(shoulder, () => {
        limb(b, [[14, 61, 28], [14, 34, 20]], [7, 5], crisp(look.frame.face), { sides: 6 });
        plate(b, { outline: [[17, 66, 36], [17, 66, 20], [17, 42, 15], [17, 42, 28]], lift: [5, 0, 0], bevel: 1.5 }, plated(look.plate));
      });
      on(elbow, () => {
        gem(b, [14, 34, 20], [5.4, 5.4, 5.4], crisp(look.trim.face));
        limb(b, [[14, 33, 20], [14, 10, 28]], [3.6, 3], crisp(look.piston), { sides: 6 });
        limb(b, [[14, 30, 14], [14, 14, 23]], [2, 2], crisp(look.hose), { sides: 5 });
      });
      on(paw, () => {
        cube(b, [14, 6, 30], [11, 11, 14], 2, frame);
        for (const x of [10.5, 14, 17.5]) spike(b, [x, 3, 36], [x, 0.6, 43], 2, crisp(look.piston), 4);
      });
      on(thigh, () => {
        limb(b, [[13, 61, -36], [14, 36, -24]], [9, 6], crisp(look.frame.face), { sides: 6 });
        plate(b, { outline: [[18, 70, -30], [18, 66, -44], [18, 40, -32], [18, 42, -18]], lift: [4, 0, 0], bevel: 1.5 }, plated(look.plate));
      });
      on(knee, () => {
        gem(b, [14, 36, -24], [5.4, 5.4, 5.4], crisp(look.trim.face));
        limb(b, [[14, 35, -25], [14, 17, -46]], [4, 3], crisp(look.piston), { sides: 6 });
      });
      on(hock, () => {
        limb(b, [[14, 18, -46], [14, 5, -42]], [3.4, 3.6], crisp(look.hose), { sides: 5 });
        cube(b, [14, 5, -40], [11, 10, 13], 2, frame);
        for (const x of [10.5, 14, 17.5]) spike(b, [x, 3, -34], [x, 0.6, -28], 2, crisp(look.piston), 4);
      });
    });
  },
  act: prowl,
});

export const strayHound = houndOf({
  plate: finishOf('#8a5a3c', '#b07a52', '#533423'),
  trim: finishOf('#6f7a80', '#98a3a8', '#3e464b'),
  frame: finishOf('#2b3036', '#454c54', '#14171b'),
  piston: tint('#a3aab0'),
  hose: tint('#1b1e23'),
  eye: shine('#ffb52e'),
  strip: shine('#ff8a2a'),
  ink: tint('#e3d8c2'),
  mark: '9',
  worn: true,
}, 0xffb52e);

export const repoHound = houndOf({
  plate: finishOf('#22262e', '#3a4150', '#0f1216'),
  trim: finishOf('#e0a11f', '#f5c14a', '#8a5f10'),
  frame: finishOf('#4b545e', '#6e7984', '#262c33'),
  piston: tint('#c9d0d6'),
  hose: tint('#15181d'),
  eye: shine('#ff3344'),
  strip: shine('#ff3344'),
  ink: tint('#f5c14a'),
  mark: 'M',
  worn: false,
}, 0xff3344);

const RAT_LEGS = ['fl', 'fr', 'bl', 'br'] as const;
type RatLeg = (typeof RAT_LEGS)[number];
const RAT_HIP: Readonly<Record<RatLeg, Point>> = { fl: [11, 20, 18], fr: [-11, 20, 18], bl: [13, 20, -20], br: [-13, 20, -20] };

const RAT = {
  coat: tint('#3f4350'),
  back: tint('#5a5f70'),
  belly: tint('#8b7d84'),
  skin: tint('#c98a92'),
  dark: tint('#1c1e26'),
  chrome: tint('#cdd6dc'),
  chromeDeep: tint('#77828b'),
  rubber: tint('#15171b'),
  brass: tint('#c79a45'),
  led: shine('#38f0c0'),
  eye: shine('#ff4a5c'),
};

const FUR = [RAT.back, RAT.coat, RAT.coat, RAT.belly] as const;

export const ductRat = creature({
  stride: 0.62,
  height: 0.4,
  reach: 0.7,
  accent: 0x38f0c0,
  bones: {
    body: [null, [0, 24, 0]],
    head: ['body', [0, 30, 26]],
    jaw: ['head', [0, 23, 34]],
    tailA: ['body', [0, 26, -32]],
    tailB: ['tailA', [0, 22, -52]],
    tailC: ['tailB', [0, 24, -72]],
    ...each(RAT_LEGS, (name) => ['body', RAT_HIP[name]] as const),
  },
  build: (b, on, joint) => {
    on('body', () => {
      loft(b, [
        { at: [0, 26, -36], wide: 6, up: 6, down: 5 },
        { at: [0, 27, -26], wide: 15, up: 15, down: 13 },
        { at: [0, 27, -8], wide: 17, up: 18, down: 14 },
        { at: [0, 27, 12], wide: 14, up: 15, down: 13 },
        { at: [0, 29, 26], wide: 10, up: 10, down: 9 },
      ], { sides: 8, start: RAT.back, end: RAT.coat, paint: (_, sector) => FUR[sector]! });
      plate(b, { outline: [[-8, 43, -22], [8, 43, -22], [9, 45, -4], [6, 42, 14], [-6, 42, 14], [-9, 45, -4]], lift: [0, 4, 0], bevel: 1.6 }, { face: RAT.chrome, side: RAT.chromeDeep, bevel: () => RAT.chromeDeep });
      for (const z of [-16, -6, 4]) patch(b, panelAt([0, 48.6, z], [0, 1, 0], [0, 0, 1]), [0, 0], [7, 4], RAT.led, 0.4);
      barrel(b, [0, 29, 18], [0, 30, 23], [[0, 13.4, RAT.brass], [1, 12.4, RAT.brass]], { sides: 8, start: RAT.brass, end: RAT.brass, flat: true });
      b.mirror(() => limb(b, [[7, 45, -14], [15, 36, -6], [12, 30, 16]], [1.5, 1.5, 1.4], RAT.rubber, { sides: 4 }));
    });
    on('head', () => {
      loft(b, [
        { at: [0, 31, 22], wide: 9, up: 9, down: 8 },
        { at: [0, 31, 32], wide: 10, up: 9, down: 7 },
        { at: [0, 28, 44], wide: 6, up: 6, down: 4 },
        { at: [0, 26, 54], wide: 2.6, up: 2.6, down: 1.8 },
      ], { sides: 8, start: RAT.coat, end: RAT.skin, paint: (band, sector) => (band === 2 && sector > 1 ? RAT.skin : FUR[sector]!) });
      b.mirror(() => {
        gem(b, [6.6, 34, 41], [2.4, 2.4, 2.4], RAT.eye, 5);
        barrel(b, [8, 38, 27], [12, 47, 25], [[0, 3, RAT.dark], [0.6, 6.4, RAT.skin], [1, 5.4, RAT.dark]], { sides: 6, end: RAT.skin, squash: 0.5, flat: true });
      });
    });
    on('jaw', () => {
      cube(b, [0, 22, 42], [8, 4, 16], 1.2, slabLook({ face: RAT.chrome, top: RAT.chromeDeep, under: RAT.chromeDeep, side: RAT.chrome }));
      b.mirror(() => {
        for (const z of [48, 43, 38]) spike(b, [3, 23, z], [3, 27.4, z + 0.8], 1.2, RAT.chrome, 4);
      });
    });
    limb(b, [[0, 26, -34], [0, 23, -44], [0, 22, -54], [0, 22, -64], [0, 24, -74], [0, 28, -84]], [3, 2.6, 2.4, 2.2, 2, 1.8], RAT.rubber, { sides: 5, groups: [joint('body'), joint('tailA'), joint('tailB'), joint('tailB'), joint('tailC'), joint('tailC')] });
    on('tailC', () => {
      cube(b, [0, 29, -87], [7, 6, 8], 1.2, slabLook({ face: RAT.brass, top: RAT.brass, under: RAT.dark, side: RAT.brass }));
      for (const x of [-1.8, 1.8]) limb(b, [[x, 30, -90], [x, 31, -97]], [0.9, 0.9], RAT.chrome, { sides: 4 });
    });
    for (const name of RAT_LEGS) {
      const [x, y, z] = RAT_HIP[name];
      on(name, () => {
        limb(b, [[x, y + 3, z], [x * 1.25, 10, z + (z > 0 ? 3 : -5)], [x * 1.25, 3, z + 2]], [z > 0 ? 4 : 6.4, 3, 2.2], RAT.coat, { sides: 5 });
        cube(b, [x * 1.25, 1.8, z + 5], [6, 3.6, 10], 1, RAT.skin);
      });
    }
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 0.62;
    const still = 1 - pace;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 26, rise: 12, recoil: 9, sink: 12, roll: 1.5, tilt: 0.5 });
    act.shift('body', 0, pace * 2.4 * Math.abs(wave(run)), 0).turn('body', -0.26 * spring + 0.1 * coil + pace * 0.08 * wave(run + 0.25), pace * 0.1 * wave(run));
    act.turn('head', 0.12 * coil - 0.2 * spring + still * 0.12 * Math.sin(time * 2.6), still * 0.4 * Math.sin(time * 0.8) - pace * 0.1 * wave(run));
    act.turn('jaw', 0.05 + 0.5 * Math.max(coil, spring * 0.6) + still * 0.06 * Math.max(0, Math.sin(time * 7)));
    act.turn('tailA', 0, 0.3 * Math.sin(time * 2.2) + pace * 0.25 * wave(run)).turn('tailB', 0.1, 0.35 * Math.sin(time * 2.2 - 0.9) + pace * 0.25 * wave(run - 0.15)).turn('tailC', -0.2 * spring, 0.35 * Math.sin(time * 2.2 - 1.8));
    RAT_LEGS.forEach((name, index) => {
      const step = strideAt(run + [0, 0.5, 0.55, 0.05][index]!, 0.5, 1, 1);
      act.turn(name, -pace * 0.95 * step.forward - spring * (index < 2 ? 0.8 : -0.5) + ease(dying) * (index % 2 ? 0.6 : -0.6)).shift(name, 0, pace * 4 * step.lift, 0);
    });
  },
});
