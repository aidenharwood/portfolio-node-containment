import type { Point } from '../builder.ts';
import { barrel, panelAt, plate, stencil } from '../hardware.ts';
import { card, clear, creature, crisp, cube, ease, gem, knock, limb, loft, shine, spike, strideAt, tint, wave, type Act } from './kit.ts';

const HOUND_BONES = {
  body: [null, [0, 62, 16]],
  hips: ['body', [0, 62, -8]],
  neck: ['body', [0, 68, 34]],
  head: ['neck', [0, 84, 52]],
  jaw: ['head', [0, 79, 58]],
  earL: ['head', [7, 94, 52]],
  earR: ['head', [-7, 94, 52]],
  tail: ['hips', [0, 68, -44]],
  tailTip: ['tail', [0, 78, -62]],
  shoulderL: ['body', [11, 58, 28]],
  elbowL: ['shoulderL', [12, 34, 20]],
  pawL: ['elbowL', [12, 10, 28]],
  shoulderR: ['body', [-11, 58, 28]],
  elbowR: ['shoulderR', [-12, 34, 20]],
  pawR: ['elbowR', [-12, 10, 28]],
  thighL: ['hips', [11, 60, -34]],
  kneeL: ['thighL', [13, 36, -24]],
  hockL: ['kneeL', [13, 17, -46]],
  thighR: ['hips', [-11, 60, -34]],
  kneeR: ['thighR', [-13, 36, -24]],
  hockR: ['kneeR', [-13, 17, -46]],
} as const satisfies Readonly<Record<string, readonly [string | null, Point]>>;

type HoundJoint = keyof typeof HOUND_BONES;

const GALLOP: readonly (readonly [readonly [HoundJoint, HoundJoint, HoundJoint], number, number])[] = [
  [['shoulderL', 'elbowL', 'pawL'], 0, 62],
  [['shoulderR', 'elbowR', 'pawR'], 0.14, 62],
  [['thighL', 'kneeL', 'hockL'], 0.5, 58],
  [['thighR', 'kneeR', 'hockR'], 0.62, 58],
];

function prowl(act: Act<HoundJoint>): void {
  const { pace, time, travelled, strike, hurt, dying } = act;
  const run = travelled / 1.55;
  const still = 1 - pace;
  const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
  const fallen = ease(dying * 1.2);
  knock(act, 'body', { lunge: 34, rise: 8, recoil: 8, sink: 44, roll: 1.2 });
  const bounce = pace * 5 * wave(run + 0.1);
  act.shift('body', 0, bounce - coil * 9 + still * 0.8 * Math.sin(time * 2.1), 0);
  act.turn('body', pace * 0.13 * wave(run + 0.3) - 0.34 * spring + 0.12 * coil);
  act.turn('hips', -pace * 0.24 * wave(run + 0.35) + 0.16 * spring - 0.1 * coil, still * 0.04 * Math.sin(time * 3));
  act.turn('neck', 0.1 * pace - pace * 0.12 * wave(run + 0.3) + 0.3 * spring + still * 0.16 * Math.sin(time * 0.6) + 0.3 * coil, still * 0.35 * Math.sin(time * 0.5));
  act.turn('head', -0.04 + pace * 0.1 * wave(run) + 0.16 * spring - 0.18 * coil, still * 0.15 * Math.sin(time * 0.5 - 0.6), still * 0.08 * Math.sin(time * 0.9));
  act.turn('jaw', 0.1 + still * 0.05 * Math.sin(time * 5) + pace * 0.1 + 0.62 * Math.max(coil, spring * (strike > 0.97 ? 0.35 : 1)) + 0.3 * hurt + 0.3 * fallen);
  const twitch = 0.2 * Math.max(0, Math.sin(time * 2.3) - 0.8) * 4 - 0.5 * (spring + coil + hurt);
  act.turn('earL', twitch - pace * 0.3).turn('earR', twitch * 0.7 - pace * 0.3);
  act.turn('tail', -0.25 + pace * 0.5 + 0.2 * spring, (still * 0.3 + 0.12) * Math.sin(time * 4.2)).turn('tailTip', pace * 0.3, (still * 0.35 + 0.1) * Math.sin(time * 4.2 - 0.8));
  for (const [joints, lead, reach] of GALLOP) {
    const front = joints[0].startsWith('shoulder');
    const { forward, lift } = strideAt(run + lead, 0.42, reach, front ? 20 : 17);
    const stretch = spring * (front ? 30 : -18) - coil * (front ? -4 : 6);
    act.leg(joints, pace * forward + stretch - fallen * (front ? -24 : 18), pace * lift + spring * (front ? 22 : 0) + fallen * 2);
  }
}

const DOG = {
  back: tint('#5f452f'),
  coat: tint('#866544'),
  mange: tint('#a3835d'),
  belly: tint('#b89a74'),
  dark: tint('#3a2a1d'),
  thorn: tint('#2b2320'),
  thornTip: tint('#cdbb98'),
  nose: tint('#1c1512'),
  gum: tint('#8c3d3b'),
  tooth: tint('#efe6cb'),
  collar: tint('#b3322d'),
  collarDeep: tint('#5c1a1a'),
  tag: tint('#d9dde0'),
  ink: tint('#2a2e33'),
  eye: shine('#ffb52e'),
};

const HIDE = [DOG.back, DOG.coat, DOG.mange, DOG.belly] as const;

export const strayDog = creature<HoundJoint>({
  height: 0.84,
  reach: 1.1,
  bones: HOUND_BONES,
  build: (b, on, joint) => {
    loft(b, [
      { at: [0, 62, -50], wide: 6, up: 6, joint: joint('hips') },
      { at: [0, 62, -42], wide: 13, up: 12, down: 13, joint: joint('hips') },
      { at: [0, 62, -28], wide: 14, up: 13, down: 12, joint: joint('hips') },
      { at: [0, 63, -8], wide: 12, up: 12, down: 9, joint: joint('hips') },
      { at: [0, 62, 8], wide: 14, up: 15, down: 14, joint: joint('body') },
      { at: [0, 62, 24], wide: 16, up: 18, down: 18, joint: joint('body') },
      { at: [0, 65, 36], wide: 12, up: 15, down: 15, joint: joint('body') },
      { at: [0, 74, 43], wide: 10, up: 12, down: 11, joint: joint('neck'), facing: [0, 0.6, 0.8] },
      { at: [0, 84, 50], wide: 9, up: 9, down: 9, joint: joint('head'), facing: [0, 0.5, 0.86] },
    ], { start: DOG.back, paint: (band, sector) => (sector === 1 && band % 3 === 1 ? DOG.mange : HIDE[sector]!) });
    on('head', () => {
      loft(b, [
        { at: [0, 88, 43], wide: 7, up: 6, down: 6 },
        { at: [0, 88, 51], wide: 11, up: 9, down: 8 },
        { at: [0, 87, 60], wide: 10, up: 8, down: 6 },
        { at: [0, 84, 66], wide: 6.5, up: 6, down: 3.4 },
        { at: [0, 83, 80], wide: 5, up: 4.4, down: 2.8 },
        { at: [0, 83, 84], wide: 2.8, up: 3, down: 1.8 },
      ], { start: DOG.back, end: DOG.nose, paint: (band, sector) => (band > 2 ? [DOG.dark, DOG.coat, DOG.mange, DOG.gum][sector]! : HIDE[sector]!) });
      cube(b, [0, 86, 84], [5, 3.6, 3], 0.8, crisp(DOG.nose));
      b.mirror(() => {
        gem(b, [7.6, 90, 62], [2.2, 2, 2], DOG.eye, 5);
        plate(b, { outline: [[3, 94, 63], [11, 92.6, 61], [10, 95.5, 56], [3, 96, 57]], lift: [0, 1.6, 1.2], bevel: 0 }, { face: DOG.dark, side: DOG.dark });
        for (const [x, z, size] of [[4.4, 79, 4.4], [4.8, 74, 2.6], [5.2, 70, 2.6]] as const) spike(b, [x, 81.5, z], [x * 0.96, 81 - size, z + 0.6], 1.1, DOG.tooth, 3);
      });
    });
    on('jaw', () => {
      loft(b, [{ at: [0, 78, 54], wide: 7, up: 1.6, down: 4 }, { at: [0, 77, 66], wide: 5.6, up: 1.4, down: 3.4 }, { at: [0, 77, 79], wide: 3.6, up: 1.4, down: 2 }], { paint: (_, sector) => [DOG.gum, DOG.gum, DOG.coat, DOG.belly][sector]!, end: DOG.dark });
      b.mirror(() => spike(b, [3.6, 78, 76], [4.8, 84, 77], 1.3, DOG.tooth, 3));
    });
    on('earL', () => card(b, [[4, 94, 54], [10.5, 93, 52], [12, 101, 50], [8, 109, 49], [5, 103, 50]], [0.1, 0.1, 1], DOG.gum, DOG.dark));
    on('earR', () => card(b, [[-4, 94, 54], [-10.5, 93, 52], [-14, 98, 55], [-13, 92, 61], [-8, 98, 58]], [-0.1, 0.3, 1], DOG.dark, DOG.gum));
    on('neck', () => {
      barrel(b, [0, 71, 38], [0, 76, 44], [[0, 13.6, DOG.collarDeep], [0.2, 14.4, DOG.collar], [0.85, 13.2, DOG.collarDeep], [1, 12, DOG.collarDeep]], { sides: 8, turn: Math.PI / 8, upward: [0, 1, 0], start: DOG.collarDeep, end: DOG.collarDeep });
      cube(b, [0, 61, 48], [9, 10, 1.6], 0.4, crisp(DOG.tag));
      stencil(b, panelAt([0, 61, 49], [0, 0, 1]), '9', { cell: 1.2, lift: 0.2 }, DOG.ink);
    });
    const thorns: readonly (readonly [HoundJoint, number, number, number])[] = [['neck', 90, 41, 9], ['body', 84, 31, 15], ['body', 80, 20, 17], ['body', 77, 8, 14], ['hips', 74, -6, 13], ['hips', 74, -19, 13], ['hips', 74, -31, 10], ['hips', 72, -42, 7]];
    thorns.forEach(([name, y, z, tall], index) => on(name, () => {
      const lean = index % 2 ? 3 : -3;
      barrel(b, [0, y - 5, z + 4], [lean * 0.7, y + tall * 0.6, z - tall * 0.5], [[0, 5, DOG.thorn], [1, 2.4, DOG.thorn]], { sides: 4, squash: 0.62, upward: [0, 0, 1], flat: true });
      barrel(b, [lean * 0.7, y + tall * 0.6, z - tall * 0.5], [lean, y + tall, z - tall], [[0, 2.4, DOG.thornTip], [1, 0, DOG.thornTip]], { sides: 4, squash: 0.62, upward: [0, 0, 1], flat: true });
    }));
    limb(b, [[0, 66, -46], [0, 70, -54], [0, 78, -62], [0, 90, -68]], [4.4, 3.6, 2.8, 1], (segment) => (segment === 2 ? DOG.dark : DOG.coat), { sides: 5, groups: [joint('hips'), joint('tail'), joint('tailTip'), joint('tailTip')] });
    b.mirror((side) => {
      const [shoulder, elbow, paw, thigh, knee, hock] = side === 1 ? (['shoulderL', 'elbowL', 'pawL', 'thighL', 'kneeL', 'hockL'] as const) : (['shoulderR', 'elbowR', 'pawR', 'thighR', 'kneeR', 'hockR'] as const);
      limb(b, [[10, 62, 27], [12, 48, 25], [12, 34, 20], [12, 22, 24], [12, 10, 28]], [8, 7.6, 4.8, 3.8, 3], (segment) => (segment < 2 ? DOG.coat : segment === 2 ? DOG.mange : DOG.dark), { sides: 6, groups: [joint(shoulder), joint(shoulder), joint(elbow), joint(elbow), joint(paw)] });
      on(paw, () => {
        limb(b, [[12, 11, 28], [12, 4, 29]], [3.2, 3.4], DOG.dark, { sides: 5 });
        loft(b, [{ at: [12, 2.6, 25], wide: 3.4, up: 3, down: 2.6 }, { at: [12, 2.6, 34], wide: 4, up: 2.4, down: 2.6 }], { sides: 6, paint: DOG.dark, start: DOG.dark, end: DOG.dark });
      });
      limb(b, [[10, 62, -36], [13, 48, -31], [13, 36, -24], [13, 26, -37], [13, 17, -46]], [10, 9, 6, 4, 3], (segment) => (segment < 2 ? DOG.coat : segment === 2 ? DOG.mange : DOG.dark), { sides: 6, groups: [joint(thigh), joint(thigh), joint(knee), joint(knee), joint(hock)] });
      on(hock, () => {
        limb(b, [[13, 18, -46], [13, 4, -42]], [3.2, 3], DOG.dark, { sides: 5 });
        loft(b, [{ at: [13, 2.6, -45], wide: 3.4, up: 3, down: 2.6 }, { at: [13, 2.6, -35], wide: 4, up: 2.4, down: 2.6 }], { sides: 6, paint: DOG.dark, start: DOG.dark, end: DOG.dark });
      });
    });
  },
  act: prowl,
});

const PRISM = {
  skin: clear('#9fd2f2', 0.5, { flat: true }),
  skinLight: clear('#dcf2ff', 0.62, { flat: true }),
  skinDeep: clear('#6b7fd6', 0.55, { flat: true }),
  violet: clear('#a779ff', 0.72, { flat: true }),
  bone: tint('#4d4f8f', { flat: true }),
  boneDeep: tint('#2e2f5e', { flat: true }),
  heart: shine('#ffad2b'),
  heartPale: shine('#ffe39a'),
  edge: shine('#5fe6ff'),
  crest: shine('#c46bff'),
  claw: tint('#c9e8f6', { flat: true }),
};

const GLASS = [PRISM.skinLight, PRISM.skin, PRISM.skinDeep] as const;

export const glassHound = creature<HoundJoint>({
  height: 0.84,
  reach: 1.1,
  bones: HOUND_BONES,
  build: (b, on, joint) => {
    const facet = (band: number, sector: number) => ((band + sector) % 4 === 3 ? PRISM.violet : GLASS[sector]!);
    limb(b, [[0, 68, -46], [0, 69, -20], [0, 69, 6], [0, 72, 30], [0, 86, 50]], [2, 2.6, 2.8, 2.6, 2], PRISM.bone, { sides: 4, groups: [joint('hips'), joint('hips'), joint('body'), joint('body'), joint('head')] });
    on('body', () => {
      gem(b, [0, 60, 18], [6.5, 8.5, 7.5], PRISM.heart, 6);
      gem(b, [0, 60, 18], [3.4, 11.5, 3.4], PRISM.heartPale, 4);
      b.mirror(() => {
        for (const z of [28, 10]) limb(b, [[0, 71, z], [9, 65, z + 1], [10, 54, z + 2], [3, 47, z + 3]], [1.4, 1.2, 1, 0.8], PRISM.bone, { sides: 3 });
      });
    });
    loft(b, [
      { at: [0, 62, -52], wide: 5, up: 5, joint: joint('hips') },
      { at: [0, 62, -38], wide: 14, up: 13, down: 13, joint: joint('hips') },
      { at: [0, 62, -14], wide: 11, up: 11, down: 9, joint: joint('hips') },
      { at: [0, 62, 8], wide: 14, up: 15, down: 15, joint: joint('body') },
      { at: [0, 62, 26], wide: 16, up: 18, down: 19, joint: joint('body') },
      { at: [0, 68, 38], wide: 11, up: 13, down: 14, joint: joint('body') },
      { at: [0, 78, 47], wide: 8, up: 9, down: 10, joint: joint('neck'), facing: [0, 0.6, 0.8] },
    ], { sides: 6, start: PRISM.violet, paint: facet });
    on('head', () => {
      loft(b, [
        { at: [0, 87, 42], wide: 6, up: 6, down: 6 },
        { at: [0, 88, 52], wide: 11, up: 9, down: 8 },
        { at: [0, 86, 63], wide: 8, up: 7, down: 4 },
        { at: [0, 83, 85], wide: 2.6, up: 3, down: 1.6 },
      ], { sides: 6, start: PRISM.violet, end: PRISM.claw, paint: facet });
      b.mirror(() => {
        gem(b, [7, 89, 60], [2.4, 2.6, 3], PRISM.heart, 5);
        spike(b, [4, 81, 78], [4, 75, 79], 1.4, PRISM.claw, 3);
      });
    });
    on('jaw', () => loft(b, [{ at: [0, 78, 55], wide: 6, up: 1.4, down: 4 }, { at: [0, 77, 80], wide: 2.4, up: 1.2, down: 1.6 }], { sides: 6, paint: PRISM.skinDeep, end: PRISM.claw }));
    on('earL', () => spike(b, [7, 92, 52], [10, 112, 45], 4, PRISM.violet, 4, 0.6));
    on('earR', () => spike(b, [-7, 92, 52], [-10, 112, 45], 4, PRISM.violet, 4, 0.6));
    const shards: readonly (readonly [HoundJoint, number, number, number])[] = [['neck', 86, 40, 13], ['body', 80, 29, 21], ['body', 77, 16, 24], ['body', 75, 2, 18], ['hips', 72, -14, 15], ['hips', 74, -30, 17], ['hips', 72, -44, 10]];
    shards.forEach(([name, y, z, tall], index) => on(name, () => {
      barrel(b, [0, y - 3, z + 3], [index % 2 ? 4 : -4, y + tall, z - tall * 0.8], [[0, 4.6, PRISM.crest], [0.42, 3.4, PRISM.violet], [1, 0, PRISM.skinLight]], { sides: 4, flat: true });
    }));
    limb(b, [[0, 67, -48], [0, 72, -60], [0, 82, -68], [0, 100, -76]], [4, 4.4, 3, 0.6], (segment) => (segment === 2 ? PRISM.edge : PRISM.violet), { sides: 4, groups: [joint('hips'), joint('tail'), joint('tailTip'), joint('tailTip')] });
    b.mirror((side) => {
      const [shoulder, elbow, paw, thigh, knee, hock] = side === 1 ? (['shoulderL', 'elbowL', 'pawL', 'thighL', 'kneeL', 'hockL'] as const) : (['shoulderR', 'elbowR', 'pawR', 'thighR', 'kneeR', 'hockR'] as const);
      on(shoulder, () => limb(b, [[10, 64, 28], [12, 34, 20]], [8.5, 5], PRISM.skin, { sides: 5 }));
      on(elbow, () => {
        limb(b, [[12, 36, 20], [12, 10, 28]], [5, 3.2], PRISM.skinLight, { sides: 5 });
        gem(b, [12, 34, 20], [3.4, 3.4, 3.4], PRISM.edge, 5);
      });
      on(paw, () => {
        limb(b, [[12, 12, 28], [12, 3, 30]], [3.4, 4], PRISM.skinDeep, { sides: 5 });
        for (const x of [9.6, 14.4]) spike(b, [x, 3, 29], [x, 0.6, 39], 2.4, PRISM.claw, 4);
      });
      on(thigh, () => limb(b, [[10, 63, -36], [13, 36, -24]], [10.5, 6], PRISM.skin, { sides: 5 }));
      on(knee, () => {
        limb(b, [[13, 37, -24], [13, 17, -46]], [5.6, 3.2], PRISM.skinLight, { sides: 5 });
        gem(b, [13, 36, -24], [3.4, 3.4, 3.4], PRISM.edge, 5);
      });
      on(hock, () => {
        limb(b, [[13, 19, -46], [13, 3, -42]], [3.4, 4], PRISM.skinDeep, { sides: 5 });
        for (const x of [10.6, 15.4]) spike(b, [x, 3, -43], [x, 0.6, -33], 2.4, PRISM.claw, 4);
      });
    });
  },
  act: prowl,
});
