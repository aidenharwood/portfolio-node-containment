import type { ModelBuilder, Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, decal, disc, hoop, panelAt, patch, plate, slabLook, stencil, type Finish } from '../kit/hardware.ts';
import { card, clear, creature, crisp, cube, ease, gem, knock, limb, loft, over, shine, spike, strideAt, tint, turning, wave, type Act, type CreatureDesign, type Slice } from './kit.ts';
import { finishOf, hazard, plated } from './plates.ts';

const BIPED = ['hips', 'torso', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'] as const;
type BipedJoint = (typeof BIPED)[number];
type BipedBones = Record<BipedJoint, readonly [BipedJoint | null, Point]>;

interface Frame {
  readonly hip: Point;
  readonly knee: Point;
  readonly ankle: Point;
  readonly waist: number;
  readonly neck: Point;
  readonly shoulder: Point;
  readonly elbow: Point;
}

const flipped = ([x, y, z]: Point): Point => [-x, y, z];

const bipedBones = ({ hip, knee, ankle, waist, neck, shoulder, elbow }: Frame): BipedBones => ({
  hips: [null, [0, hip[1], 0]],
  torso: ['hips', [0, waist, 0]],
  head: ['torso', neck],
  armL: ['torso', shoulder],
  foreL: ['armL', elbow],
  armR: ['torso', flipped(shoulder)],
  foreR: ['armR', flipped(elbow)],
  thighL: ['hips', hip],
  shinL: ['thighL', knee],
  footL: ['shinL', ankle],
  thighR: ['hips', flipped(hip)],
  shinR: ['thighR', flipped(knee)],
  footR: ['shinR', flipped(ankle)],
});

interface Gait {
  readonly stride: number;
  readonly step: number;
  readonly lift: number;
  readonly swing: number;
  readonly hunch?: number;
  readonly smash: 'right' | 'both' | 'grasp' | 'aim';
  readonly fall: number;
  readonly heavy?: number;
}

const LEGS = [[['thighL', 'shinL', 'footL'], 0], [['thighR', 'shinR', 'footR'], 0.5]] as const;

function stroll(act: Act<BipedJoint>, { stride, step, lift, swing, hunch = 0, smash, fall, heavy = 1 }: Gait): void {
  const { pace, time, travelled, strike, dying } = act;
  const run = travelled / stride;
  const still = 1 - pace;
  const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
  const fallen = ease(dying * 1.2);
  const aims = smash === 'aim';
  knock(act, 'hips', { lunge: aims ? -9 : 16, recoil: 9, sink: fall, pitch: -1.45, tilt: 0.6 });
  act.shift('hips', 0, -pace * 3 * heavy * Math.abs(wave(run)) - coil * 4, 0).turn('hips', 0, pace * 0.1 * wave(run), pace * 0.03 * heavy * wave(run));
  act.turn('torso', hunch + 0.06 * pace + still * 0.018 * Math.sin(turning(time, 3)) + (aims ? 0.06 * coil - 0.12 * spring : 0.4 * spring - 0.26 * coil), -pace * 0.16 * wave(run) + (smash === 'right' ? -0.35 * coil + 0.3 * spring : 0));
  act.turn('head', -hunch * 0.7 + 0.12 * coil - 0.18 * spring + 0.2 * act.hurt, still * 0.4 * Math.sin(turning(time, 1)) * (1 - Math.min(1, coil + spring)), still * 0.05 * Math.sin(turning(time, 2)));
  const arm = (name: 'armL' | 'armR', fore: 'foreL' | 'foreR', side: 1 | -1, strikes: boolean): void => {
    const swung = side * pace * swing * wave(run);
    const raised = strikes ? (aims ? -1.42 * coil - 1.46 * spring : smash === 'grasp' ? -1.0 * coil - 1.5 * spring : -2.5 * coil - 0.95 * spring) : (aims ? -0.7 : 0.3) * coil;
    act.turn(name, swung + raised - 0.5 * fallen, 0, side * (0.018 * still * Math.sin(turning(time, 3)) + (smash === 'grasp' && strikes ? 0.5 * coil - 0.12 * spring : 0.1 * (coil + spring)) + 0.7 * fallen));
    act.turn(fore, -0.12 - pace * 0.2 - (strikes ? (aims ? 0 : 0.5 * coil + 0.1 * spring) : 0.2 * coil));
  };
  arm('armL', 'foreL', 1, smash === 'both' || smash === 'grasp');
  arm('armR', 'foreR', -1, true);
  for (const [joints, lead] of LEGS) {
    const { forward, lift: raised } = strideAt(run + lead, 0.6, step, lift);
    act.leg(joints, pace * forward + (lead ? -8 : 10) * spring, pace * raised + fallen * 2);
  }
}

const FORWARD: Point = [0, 0, 1];
const upright = (y: number, wide: number, front: number, back = front, z = 0): Slice => ({ at: [0, y, z], wide, up: front, down: back });

const COAT = {
  coat: tint('#2c4a52'),
  coatLight: tint('#45707a'),
  coatDeep: tint('#16272d'),
  lining: tint('#0c1114'),
  boot: tint('#17181c'),
  bootLight: tint('#33363e'),
  void: tint('#050608'),
  strap: tint('#c7a13d'),
  glove: tint('#0f1418'),
  key: tint('#d9d2b8'),
  wet: tint('#6fa0a8'),
  digits: shine('#ff4f7a'),
  eye: shine('#ffd9e4'),
};

const TENANT: Frame = { hip: [10, 104, 0], knee: [11, 58, 3], ankle: [11, 12, -2], waist: 112, neck: [0, 186, 2], shoulder: [25, 172, 0], elbow: [30, 134, 0] };

export const hollowTenant = creature<BipedJoint>({
  stride: 1.1,
  height: 1.76,
  reach: 0.9,
  accent: 0xff4f7a,
  muzzle: ['head', [0, 204, 18]],
  bones: bipedBones(TENANT),
  build: (b, on, joint) => {
    loft(b, [
      { ...upright(50, 27, 23, 25), joint: joint('hips') },
      { ...upright(82, 23, 18, 21), joint: joint('hips') },
      { ...upright(112, 20, 15, 17), joint: joint('hips') },
      { ...upright(140, 23, 16, 18), joint: joint('torso') },
      { ...upright(166, 28, 17, 18), joint: joint('torso') },
      { ...upright(180, 20, 13, 15), joint: joint('torso') },
    ], { sides: 10, upward: FORWARD, start: COAT.lining, end: COAT.coatDeep, paint: (band, sector, side) => (sector === 0 && band < 5 ? COAT.coatDeep : side === 3 && band === 1 ? COAT.wet : sector < 3 ? COAT.coat : COAT.coatLight) });
    on('hips', () => {
      cube(b, [0, 112, 2], [44, 7, 36], 1.6, slabLook({ face: COAT.strap, top: COAT.strap, under: COAT.coatDeep, side: COAT.strap }));
      for (const [x, y] of [[13, 104], [16, 100], [19, 104]] as const) {
        limb(b, [[x, y + 6, 20], [x, y - 4, 21]], [0.9, 0.9], COAT.key, { sides: 4 });
        cube(b, [x + 1.4, y - 5, 21], [3.4, 3, 1], 0, COAT.key);
      }
    });
    on('torso', () => {
      patch(b, panelAt([0, 146, 17.2], [0, 0.06, 1]), [0, 0], [2, 52], COAT.lining, 0.5);
      for (const y of [164, 148, 132]) gem(b, [5, y, 17.6], [1.6, 1.6, 1.2], COAT.strap, 5);
      const badge = panelAt([-12, 160, 16.4], [-0.3, 0, 1]);
      patch(b, badge, [0, 0], [10, 7], COAT.key, 0.7);
      stencil(b, badge, '13', { cell: 0.8, lift: 1.2 }, COAT.coatDeep);
      b.mirror(() => plate(b, { outline: [[8, 178, 12], [30, 173, 8], [32, 170, -8], [8, 178, -13]], lift: [0, 4, 0], bevel: 1.2 }, { face: COAT.coatLight, side: COAT.coatDeep, bevel: COAT.coat }));
    });
    on('head', () => {
      loft(b, [upright(182, 13, 12, 13), upright(196, 17, 15, 16), upright(212, 17, 16, 17), upright(224, 9, 10, 13, -2)], { sides: 10, upward: FORWARD, end: COAT.coatLight, paint: (band, sector) => (sector < 2 && band < 2 ? COAT.void : sector < 2 ? COAT.coatDeep : COAT.coat) });
      const face = panelAt([0, 203, 16.4], [0, 0.04, 1]);
      decal(b, face, [[-11, -11], [11, -11], [12, 6], [7, 13], [-7, 13], [-12, 6]], COAT.void, 0.2);
      stencil(b, face, '13', { y: 0, cell: 2.1, lift: 0.8 }, COAT.digits);
      patch(b, face, [0, -8.4], [12, 1.4], over(COAT.eye, 1), 0.8);
      card(b, [[-14, 214, 14], [14, 214, 14], [11, 216, 26], [-11, 216, 26]], [0, 1, 0.1], COAT.coatLight, COAT.lining);
      patch(b, panelAt([0, 224.6, -3], [0, 1, 0], [0, 0, 1]), [0, 0], [3, 12], COAT.digits, 0.6);
    });
    b.mirror((side) => {
      const [arm, fore, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => limb(b, [[24, 174, 0], [28, 154, 0], [30, 134, 0]], [9, 8, 7.4], COAT.coat, { sides: 7 }));
      on(fore, () => {
        limb(b, [[30, 136, 0], [31, 112, 3], [31, 102, 4]], [7.4, 8, 9], COAT.coatLight, { sides: 7, caps: COAT.lining });
        cube(b, [31, 95, 5], [8, 12, 9], 2, COAT.glove);
        for (const z of [1, 5, 9]) limb(b, [[31, 91, z], [32, 82, z + 1], [31, 75, z + 3]], [1.8, 1.5, 0.8], COAT.glove, { sides: 4 });
      });
      on(thigh, () => limb(b, [[10, 104, 0], [11, 58, 3]], [9, 7], COAT.boot, { sides: 6 }));
      on(shin, () => limb(b, [[11, 60, 3], [11, 12, -2]], [7.4, 7], COAT.boot, { sides: 6 }));
      on(foot, () => cube(b, [11, 6, 4], [15, 12, 28], 2.4, slabLook({ face: COAT.boot, top: COAT.bootLight, under: COAT.void, side: COAT.boot })));
    });
  },
  act: (act) => stroll(act, { stride: 1.1, step: 62, lift: 9, swing: 0.34, hunch: 0.05, smash: 'grasp', fall: 86 }),
});

const LAW = {
  plate: finishOf('#20252e', '#39414f', '#0e1116'),
  cloth: finishOf('#5a1d2a', '#7d2c3c', '#2f0e16'),
  steel: finishOf('#7c868f', '#a9b3bb', '#474f57'),
  collar: tint('#e9e6dc'),
  tie: tint('#d23b4a'),
  brass: tint('#c9a24a'),
  paper: tint('#efeadc'),
  ink: tint('#c22334'),
  lens: shine('#ff2f45'),
  lamp: shine('#ff8c1f'),
  pad: shine('#4fe0ff'),
};

const LAWMAN: Frame = { hip: [15, 126, 0], knee: [17, 70, 4], ankle: [17, 14, -3], waist: 136, neck: [0, 226, 4], shoulder: [42, 214, 0], elbow: [48, 162, 0] };

export const bailiff = creature<BipedJoint>({
  stride: 1.4,
  height: 2.12,
  reach: 1.2,
  accent: 0xff2f45,
  bones: bipedBones(LAWMAN),
  build: (b, on) => {
    on('hips', () => {
      cube(b, [0, 128, 0], [40, 22, 30], 4, slabLook(LAW.plate));
      hazard(b, panelAt([0, 130, 15.4], [0, 0, 1]), [32, 7], 6);
      for (const [x, wide] of [[-16, 13], [0, 15], [16, 13]] as const) plate(b, { outline: [[x - wide / 2, 120, 15], [x + wide / 2, 120, 15], [x + wide / 2 + 1, 84, 19], [x - wide / 2 - 1, 84, 19]], lift: [0, 0.6, 3], bevel: 1 }, plated(LAW.cloth));
      plate(b, { outline: [[-20, 120, -15], [20, 120, -15], [23, 80, -21], [-23, 80, -21]], lift: [0, 0.6, -3], bevel: 1 }, plated(LAW.cloth));
    });
    on('torso', () => {
      loft(b, [upright(138, 21, 15, 15), upright(168, 32, 20, 19), upright(204, 40, 21, 21), upright(220, 26, 15, 16)], { sides: 8, turn: 0.5, upward: FORWARD, start: LAW.plate.under, end: LAW.plate.top, paint: (band, sector) => crisp(band === 2 ? LAW.plate.top : sector < 2 ? LAW.plate.face : LAW.plate.under) });
      const chest = panelAt([0, 190, 20.6], [0, 0.02, 1]);
      decal(b, chest, [[-9, 26], [9, 26], [0, -14]], LAW.collar, 0.6);
      decal(b, chest, [[-3, 22], [3, 22], [4.6, -8], [0, -15], [-4.6, -8]], over(LAW.tie, 2), 1);
      patch(b, chest, [18, 4], [12, 8], LAW.brass, 0.8);
      stencil(b, { ...chest, centre: [18, 194, 21.6] }, 'M', { cell: 1.1, lift: 0.6 }, LAW.plate.under);
      b.mirror(() => {
        cube(b, [43, 218, 0], [32, 18, 38], 5, slabLook(LAW.plate));
        patch(b, panelAt([43, 227.4, 0], [0, 1, 0], [0, 0, 1]), [0, 0], [20, 5], LAW.lens, 0.4);
        hazard(b, panelAt([59.4, 217, 0], [1, 0, 0]), [30, 8], 5);
        barrel(b, [15, 200, -22], [15, 236, -26], [[0, 6, LAW.steel.face], [0.8, 6, LAW.steel.face], [0.82, 8, LAW.steel.under], [1, 8, LAW.steel.under]], { sides: 7, end: LAW.plate.under, flat: true });
      });
    });
    on('head', () => {
      cube(b, [0, 230, 3], [15, 10, 16], 2, slabLook(LAW.steel));
      loft(b, [upright(234, 11, 12, 11, 3), upright(246, 14, 15, 14, 3), upright(260, 13, 13, 13, 3), upright(266, 8, 8, 8, 3)], { sides: 8, turn: 0.5, upward: FORWARD, start: LAW.plate.under, end: LAW.plate.top, paint: (_, sector) => crisp(sector < 1 ? LAW.steel.face : LAW.plate.face) });
      const face = panelAt([0, 250, 17], [0, 0, 1]);
      disc(b, { ...face, centre: [4, 251, 17] }, 6, 10, LAW.plate.under, 0.6);
      disc(b, { ...face, centre: [4, 251, 17] }, 4.2, 10, LAW.lens, 1);
      patch(b, face, [-6, 1.4], [6, 1.8], LAW.lens, 0.8);
      patch(b, face, [0, -9], [14, 2.4], LAW.plate.under, 0.8);
      barrel(b, [0, 266, 3], [0, 274, 3], [[0, 7, LAW.steel.under], [0.3, 5.4, LAW.lamp], [1, 4, LAW.lamp]], { sides: 7, end: LAW.lamp, flat: true });
    });
    b.mirror((side) => {
      const [arm, fore, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => {
        limb(b, [[42, 212, 0], [48, 162, 0]], [8, 7], crisp(LAW.steel.face), { sides: 6 });
        cube(b, [47, 188, 0], [18, 28, 20], 3, slabLook(LAW.cloth));
      });
      on(fore, () => {
        gem(b, [48, 162, 0], [9, 9, 9], crisp(LAW.steel.under));
        if (side === -1) {
          limb(b, [[48, 160, 0], [49, 116, 6]], [7, 8], crisp(LAW.steel.face), { sides: 6 });
          cube(b, [49, 104, 7], [30, 26, 30], 3, slabLook(LAW.steel));
          cube(b, [49, 88, 7], [36, 8, 36], 1.6, slabLook({ face: LAW.ink, top: LAW.steel.under, under: LAW.ink, side: LAW.ink }));
          hazard(b, panelAt([49, 106, 22.4], [0, 0, 1]), [26, 8], 4);
        } else {
          limb(b, [[48, 160, 0], [49, 122, 8]], [7, 6], crisp(LAW.steel.face), { sides: 6 });
          plate(b, { outline: [[36, 130, 14], [62, 130, 14], [62, 98, 20], [36, 98, 20]], lift: [0, 0.6, 3.4], bevel: 1 }, plated(LAW.plate));
          const board = panelAt([49, 114, 21], [0, 0.16, 1]);
          patch(b, board, [0, -1], [20, 24], LAW.paper, 0.6);
          for (let line = 0; line < 4; line++) patch(b, board, [-1.6, 6 - line * 4.4], [line % 2 ? 11 : 15, 1.4], LAW.plate.under, 1);
          patch(b, board, [5, -10], [7, 3], LAW.ink, 1);
          patch(b, board, [0, 13.6], [12, 2.6], LAW.pad, 0.8);
          for (const x of [40, 58]) limb(b, [[x, 118, 10], [x, 108, 24]], [2, 1.6], LAW.steel.under, { sides: 4 });
        }
      });
      on(thigh, () => {
        limb(b, [[15, 126, 0], [17, 70, 4]], [10, 8], crisp(LAW.plate.face), { sides: 6 });
        cube(b, [17, 98, 5], [18, 34, 16], 3, slabLook(LAW.plate));
      });
      on(shin, () => {
        gem(b, [17, 70, 5], [9, 9, 9], crisp(LAW.steel.face));
        limb(b, [[17, 68, 4], [17, 14, -3]], [7, 6], crisp(LAW.steel.under), { sides: 6 });
        cube(b, [17, 40, 5], [16, 36, 12], 3, slabLook(LAW.plate));
      });
      on(foot, () => cube(b, [17, 7, 6], [22, 14, 38], 3, slabLook(LAW.plate)));
    });
  },
  act: (act) => stroll(act, { stride: 1.4, step: 78, lift: 13, swing: 0.26, smash: 'right', fall: 108, heavy: 1.4 }),
});

const WRIT = {
  shell: finishOf('#8f9aa3', '#bcc6cd', '#545d66'),
  coat: finishOf('#2b3b5c', '#435a88', '#161f33'),
  joint: finishOf('#2a2f38', '#454c58', '#14171c'),
  sash: tint('#d9a01e'),
  paper: tint('#f1ecdf'),
  print: tint('#2a2f38'),
  seal: tint('#c22334'),
  brass: tint('#c9a24a'),
  eye: shine('#ffb52e'),
  ready: shine('#ff5a1f'),
};

const SERVER: Frame = { hip: [12, 118, 0], knee: [13, 64, 3], ankle: [13, 12, -2], waist: 126, neck: [0, 206, 3], shoulder: [33, 194, 0], elbow: [39, 148, 0] };

export const processServer = creature<BipedJoint>({
  stride: 1.25,
  height: 1.96,
  reach: 1,
  accent: 0xffb52e,
  muzzle: ['foreR', [-39, 74, 9]],
  bones: bipedBones(SERVER),
  build: (b, on) => {
    on('hips', () => {
      cube(b, [0, 120, 0], [32, 18, 24], 3, slabLook(WRIT.joint));
      for (const [x, wide] of [[-13, 12], [13, 12]] as const) plate(b, { outline: [[x - wide / 2, 118, 12], [x + wide / 2, 118, 12], [x + wide / 2 + 3, 70, 17], [x - wide / 2 - 3, 70, 17]], lift: [0, 0.6, 3], bevel: 1 }, plated(WRIT.coat));
      plate(b, { outline: [[-18, 118, -12], [18, 118, -12], [22, 62, -20], [-22, 62, -20]], lift: [0, 0.6, -3], bevel: 1 }, plated(WRIT.coat));
    });
    on('torso', () => {
      loft(b, [upright(126, 17, 12, 13), upright(154, 24, 15, 16), upright(186, 31, 17, 18), upright(202, 18, 12, 13)], { sides: 8, turn: 0.5, upward: FORWARD, start: WRIT.coat.under, end: WRIT.coat.top, paint: (band, sector) => crisp(band === 2 ? WRIT.coat.top : sector < 2 ? WRIT.coat.face : WRIT.coat.under) });
      const chest = panelAt([0, 170, 17], [0, 0.06, 1]);
      decal(b, chest, [[-22, 16], [-14, 20], [20, -22], [12, -26]], WRIT.sash, 0.8);
      stencil(b, { ...chest, centre: [13, 184, 17.4] }, 'R', { cell: 1.3, lift: 0.8 }, WRIT.paper);
      cube(b, [0, 168, -24], [34, 40, 14], 3, slabLook(WRIT.shell));
      for (const y of [156, 166, 176]) patch(b, panelAt([0, y, -31], [0, 0, -1]), [0, 0], [24, 4], WRIT.paper, 0.6);
      b.mirror(() => cube(b, [33, 197, 0], [22, 12, 26], 3.4, slabLook(WRIT.shell)));
      patch(b, panelAt([-33, 203, 0], [0, 1, 0], [0, 0, 1]), [0, 0], [12, 4], WRIT.ready, 0.4);
    });
    on('head', () => {
      cube(b, [0, 209, 2], [12, 9, 12], 1.6, slabLook(WRIT.joint));
      cube(b, [0, 225, 3], [36, 24, 26], 4, slabLook(WRIT.shell));
      const face = panelAt([0, 225, 16], [0, 0, 1]);
      patch(b, face, [0, 5], [26, 6], WRIT.print, 0.6);
      for (const x of [-7, 7]) patch(b, face, [x, 5], [7, 3], over(WRIT.eye, 1), 1);
      patch(b, face, [0, -5], [22, 3], WRIT.print, 0.6);
      plate(b, { outline: [[-9, 219, 17], [9, 219, 17], [9, 198, 25], [-9, 198, 25]], lift: [0, 0.2, 1.4], bevel: 0 }, { face: WRIT.paper, side: WRIT.paper, back: WRIT.paper });
      for (const [y, wide] of [[213, 12], [209, 8]] as const) patch(b, panelAt([0, y, 21.4 + (213 - y) * 0.38], [0, 0.36, 1]), [0, 0], [wide, 1.6], WRIT.print, 1);
      barrel(b, [0, 236, 3], [0, 246, 3], [[0, 8, WRIT.joint.face], [0.3, 6, WRIT.eye], [1, 4.4, WRIT.eye]], { sides: 7, end: WRIT.eye, flat: true });
    });
    b.mirror((side) => {
      const [arm, fore, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => {
        limb(b, [[33, 194, 0], [39, 148, 0]], [6.4, 5.4], crisp(WRIT.joint.face), { sides: 6 });
        cube(b, [36, 172, 0], [14, 24, 16], 2.4, slabLook(WRIT.coat));
      });
      on(fore, () => {
        gem(b, [39, 148, 0], [7, 7, 7], crisp(WRIT.joint.top));
        if (side === -1) {
          cube(b, [39, 130, 3], [16, 30, 18], 3, slabLook(WRIT.shell));
          barrel(b, [30, 128, 14], [48, 128, 14], [[0, 9, WRIT.joint.top], [0.2, 10, WRIT.brass], [0.8, 10, WRIT.brass], [1, 9, WRIT.joint.top]], { sides: 8, start: WRIT.joint.face, end: WRIT.joint.face, flat: true });
          barrel(b, [39, 118, 6], [39, 76, 9], [[0, 6, WRIT.joint.face], [0.4, 6, WRIT.joint.top], [0.42, 4, WRIT.joint.face], [0.84, 4, WRIT.joint.face], [0.86, 5.6, WRIT.sash], [1, 5.6, WRIT.sash]], { sides: 6, end: WRIT.ready, flat: true });
        } else {
          limb(b, [[39, 146, 0], [40, 112, 7]], [5.4, 4.6], crisp(WRIT.joint.top), { sides: 6 });
          cube(b, [40, 106, 9], [12, 12, 12], 2, slabLook(WRIT.shell));
          for (const [lift, tilt] of [[0, 0], [2, 2.4]] as const) plate(b, { outline: [[28 + tilt, 92 + lift, 16 + lift], [52 + tilt, 92 + lift, 16 + lift], [52 + tilt, 124 + lift, 18 + lift], [28 + tilt, 124 + lift, 18 + lift]], lift: [0, 0, 1.4], bevel: 0 }, { face: WRIT.paper, side: WRIT.paper, back: WRIT.paper });
          const sheet = panelAt([42.4, 110, 20.6], [0, -0.06, 1]);
          for (let line = 0; line < 4; line++) patch(b, sheet, [-1.6, 9 - line * 4.6], [line % 2 ? 11 : 16, 1.4], WRIT.print, 0.6);
          disc(b, { ...sheet, centre: [48, 100, 19.6] }, 3.4, 8, WRIT.seal, 1);
        }
      });
      on(thigh, () => limb(b, [[12, 118, 0], [13, 64, 3]], [8, 6.4], crisp(WRIT.joint.face), { sides: 6 }));
      on(shin, () => {
        gem(b, [13, 64, 4], [7.4, 7.4, 7.4], crisp(WRIT.shell.face));
        limb(b, [[13, 62, 3], [13, 12, -2]], [5.4, 4.6], crisp(WRIT.joint.top), { sides: 6 });
        cube(b, [13, 36, 4], [13, 30, 10], 2.4, slabLook(WRIT.shell));
      });
      on(foot, () => cube(b, [13, 6, 5], [17, 12, 32], 2.6, slabLook(WRIT.joint)));
    });
  },
  act: (act) => stroll(act, { stride: 1.25, step: 70, lift: 11, swing: 0.24, smash: 'aim', fall: 98 }),
});

const SLAB = {
  concrete: finishOf('#8a8f92', '#b3b8ba', '#565b5f', '#6e7376'),
  dark: finishOf('#5c6165', '#7b8185', '#34383b'),
  rebar: tint('#8f4a2c'),
  rebarLight: tint('#bd6a41'),
  tar: tint('#1f2124'),
  tape: tint('#e0a11f'),
  graffiti: tint('#e2508c'),
  lamp: shine('#ffb52e'),
  ember: shine('#ff7a2f'),
};

const HEAVY: Frame = { hip: [24, 92, 0], knee: [27, 50, 6], ankle: [27, 16, -2], waist: 104, neck: [0, 188, 18], shoulder: [56, 176, 2], elbow: [70, 118, 4] };

const block = (b: ModelBuilder, at: Point, size: Point, [pitch, yaw, roll]: Point, look: Finish = SLAB.concrete, bevel = 5): void =>
  void b.at({ x: at[0], y: at[1], z: at[2], pitch, yaw, roll }, () => cube(b, [0, 0, 0], size, bevel, slabLook(look)));

const bars = (b: ModelBuilder, from: Point, to: Point, count: number, spread: number, paint: Paint = SLAB.rebar): void => {
  for (let bar = 0; bar < count; bar++) {
    const offset = (bar - (count - 1) / 2) * spread;
    limb(b, [[from[0] + offset, from[1], from[2]], [to[0] + offset * 1.3, to[1], to[2] + (bar % 2 ? 3 : -3)]], [2, 1.7], bar % 2 ? paint : SLAB.rebarLight, { sides: 4 });
  }
};

export const rebarBrute = creature<BipedJoint>({
  stride: 1.5,
  height: 1.78,
  reach: 1.5,
  accent: 0xffb52e,
  bones: bipedBones(HEAVY),
  build: (b, on) => {
    on('hips', () => {
      block(b, [0, 96, 0], [58, 30, 44], [0.06, 0.1, 0], SLAB.dark);
      bars(b, [0, 108, 0], [0, 126, 2], 5, 8);
      hazard(b, panelAt([0, 98, 22.6], [0, 0, 1]), [44, 9], 7);
    });
    on('torso', () => {
      block(b, [0, 158, 0], [92, 62, 56], [0.16, 0.05, 0.03]);
      block(b, [26, 194, -8], [48, 22, 46], [0.1, -0.2, -0.16], SLAB.dark);
      block(b, [-30, 190, -6], [40, 24, 44], [0.05, 0.25, 0.2]);
      const chest = panelAt([0, 156, 29.4], [0.05, -0.16, 1]);
      stencil(b, chest, 'B7', { x: -20, y: 4, cell: 3.4, lift: 0.6 }, SLAB.graffiti);
      decal(b, chest, [[4, -26], [12, -4], [6, 4], [18, 26], [14, 26], [1, 5], [7, -4], [0, -26]], SLAB.tar, 0.5);
      decal(b, chest, [[24, 26], [30, 8], [26, 0], [34, -22], [31, -22], [22, 1], [26, 8], [20, 26]], SLAB.ember, 0.5);
      bars(b, [-34, 200, -14], [-46, 236, -24], 3, 9);
      bars(b, [36, 202, -14], [44, 226, -20], 2, 10);
      limb(b, [[30, 200, 14], [30, 224, 16]], [2.4, 2.2], SLAB.tar, { sides: 5 });
      barrel(b, [30, 222, 16], [30, 236, 16], [[0, 8, SLAB.tar], [0.2, 7, SLAB.lamp], [0.8, 7, SLAB.lamp], [1, 4, SLAB.lamp]], { sides: 8, end: SLAB.lamp, flat: true });
    });
    on('head', () => {
      block(b, [0, 196, 24], [34, 28, 30], [0.1, 0, 0.05], SLAB.dark, 4);
      const face = panelAt([0, 196, 39.6], [0, -0.1, 1]);
      for (const x of [-8, 8]) patch(b, face, [x, 3], [8, 5], SLAB.lamp, 0.6);
      patch(b, face, [0, -8], [20, 3], SLAB.tar, 0.6);
      for (const x of [-6, 0, 6]) limb(b, [[x, 192, 40], [x, 184, 41]], [1.2, 1.2], SLAB.rebarLight, { sides: 4 });
    });
    b.mirror((side) => {
      const [arm, fore, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => {
        bars(b, [56, 176, 2], [68, 122, 4], 3, 6);
        block(b, [62, 158, 2], [32, 32, 34], [0, 0.1, 0.24], side === 1 ? SLAB.concrete : SLAB.dark);
      });
      on(fore, () => {
        bars(b, [70, 120, 4], [72, 84, 10], 3, 6);
        block(b, [72, 98, 9], [side === 1 ? 32 : 40, 34, 36], [-0.1, 0, 0.06]);
        block(b, [72, 66, 12], [side === 1 ? 38 : 50, 34, side === 1 ? 40 : 48], [-0.12, 0.08, 0], side === 1 ? SLAB.dark : SLAB.concrete, 7);
        for (const x of [60, 72, 84]) spike(b, [x, 58, 34], [x, 48, 46], 2.4, SLAB.rebarLight, 4);
      });
      on(thigh, () => {
        bars(b, [24, 94, 0], [27, 52, 6], 2, 9);
        block(b, [25, 74, 3], [28, 28, 32], [0, 0, 0.04], SLAB.dark);
      });
      on(shin, () => block(b, [27, 38, 3], [28, 30, 30], [0.06, 0, 0]));
      on(foot, () => cube(b, [27, 11, 6], [38, 22, 48], 5, slabLook(SLAB.dark)));
    });
  },
  act: (act) => stroll(act, { stride: 1.5, step: 74, lift: 14, swing: 0.3, hunch: 0.1, smash: 'both', fall: 66, heavy: 2 }),
});

const LORD = {
  coat: finishOf('#1c1724', '#332a44', '#0d0a12'),
  door: finishOf('#4d3a63', '#6f558c', '#2a1f38'),
  brass: finishOf('#c79a45', '#ecc673', '#7a5a22'),
  bone: tint('#d8cfe6'),
  screen: tint('#07060a'),
  ink: tint('#0d0a12'),
  cable: tint('#241c30'),
  eye: shine('#ff2f6d'),
  digits: shine('#ffd27a'),
  neon: shine('#c45cff'),
};

const TOWER: Frame = { hip: [22, 150, 0], knee: [24, 84, 5], ankle: [24, 16, -4], waist: 164, neck: [0, 296, 8], shoulder: [56, 276, 0], elbow: [72, 206, 4] };
const DOORS: readonly (readonly [x: number, y: number, unit: string])[] = [[-19, 246, '1'], [1, 246, '4'], [21, 246, '7'], [-19, 212, '9'], [1, 212, '12'], [21, 212, '13']];

export const landlord = creature<BipedJoint>({
  stride: 1.7,
  height: 2.86,
  reach: 1.8,
  accent: 0xff2f6d,
  muzzle: ['head', [0, 322, 34]],
  bones: bipedBones(TOWER),
  build: (b, on, joint) => {
    loft(b, [
      { ...upright(60, 46, 38, 42), joint: joint('hips') },
      { ...upright(110, 38, 30, 34), joint: joint('hips') },
      { ...upright(160, 32, 23, 26), joint: joint('hips') },
      { ...upright(200, 38, 24, 26), joint: joint('torso') },
      { ...upright(262, 52, 26, 28), joint: joint('torso') },
      { ...upright(288, 34, 19, 22), joint: joint('torso') },
    ], { sides: 12, turn: 0.5, upward: FORWARD, start: LORD.coat.under, end: LORD.coat.top, paint: (band, sector) => crisp(sector === 0 && band < 2 ? LORD.coat.under : sector % 2 ? LORD.coat.face : LORD.coat.top) });
    on('hips', () => {
      cube(b, [0, 164, 1], [70, 12, 54], 3, slabLook(LORD.brass));
      hoop(b, panelAt([-24, 150, 29], [0, 0, 1]), [11, 14], 3, 12, { face: LORD.brass.top, outer: LORD.brass.face, inner: LORD.brass.under });
      for (let key = 0; key < 6; key++) {
        const angle = -0.5 - key * 0.44;
        const [x, y] = [-24 + Math.cos(angle) * 13, 150 + Math.sin(angle) * 13];
        limb(b, [[x, y, 31], [x + Math.cos(angle) * 14, y + Math.sin(angle) * 14, 32]], [1.6, 1.4], LORD.brass.top, { sides: 4 });
        cube(b, [x + Math.cos(angle) * 14, y + Math.sin(angle) * 14, 32], [6, 5, 2], 0, LORD.brass.face);
      }
    });
    on('torso', () => {
      for (const [x, y, unit] of DOORS) {
        const panel = panelAt([x, y, 25 + (y - 212) * 0.04], [x * 0.006, 0, 1]);
        plate(b, { outline: [[-8.6, -15], [8.6, -15], [8.6, 15], [-8.6, 15]].map(([u, v]): Point => [x + u!, y + v!, 25.4 + (y - 212) * 0.04]), lift: [0, 0, 3], bevel: 0.8 }, plated(LORD.door));
        const front = { ...panel, centre: [x, y, 28.6 + (y - 212) * 0.04] as Point };
        stencil(b, front, unit, { y: 7, cell: 1.2, lift: 0.4 }, LORD.digits);
        patch(b, front, [0, -3.4], [10, 7], unit === '13' ? LORD.eye : LORD.screen, 0.4);
        gem(b, [x + 6, y - 9, 29.6], [1.3, 1.3, 1.3], LORD.brass.top, 5);
      }
      b.mirror(() => {
        cube(b, [56, 282, 0], [42, 24, 48], 7, slabLook(LORD.coat));
        patch(b, panelAt([56, 294.4, 0], [0, 1, 0], [0, 0, 1]), [0, 0], [30, 5], LORD.neon, 0.4);
        for (const z of [-12, 4]) barrel(b, [60, 290, z], [68, 320 - z, z - 6], [[0, 6, LORD.brass.under], [0.86, 5, LORD.brass.face], [1, 7, LORD.brass.top]], { sides: 7, end: LORD.coat.under, flat: true });
      });
      const sign = panelAt([0, 252, -30], [0, 0, -1]);
      cube(b, [0, 252, -30], [62, 34, 4], 1, slabLook(LORD.brass));
      patch(b, sign, [0, 0], [56, 28], LORD.screen, 2.6);
      stencil(b, sign, 'TO', { x: -13, cell: 2.6, lift: 3 }, LORD.neon);
      stencil(b, sign, 'LET', { x: 12, cell: 2.6, lift: 3 }, LORD.neon);
    });
    on('head', () => {
      limb(b, [[0, 288, 4], [0, 304, 10]], [9, 8], crisp(LORD.cable), { sides: 8 });
      for (const [x, y, z, size, yaw] of [[0, 326, 12, 34, 0], [-28, 316, 4, 24, -0.6], [28, 316, 4, 24, 0.6]] as const) b.at({ x, y, z, yaw }, () => {
        cube(b, [0, 0, 0], [size, size * 0.86, size * 0.8], 3, slabLook(x === 0 ? LORD.brass : LORD.coat));
        const lens = panelAt([0, 0, size * 0.4 + 0.2], [0, 0, 1]);
        disc(b, lens, size * 0.36, 12, LORD.screen, 0.4);
        disc(b, lens, size * 0.24, 10, LORD.eye, 0.9);
        disc(b, lens, size * 0.09, 6, over(LORD.bone, 2), 1.2);
        cube(b, [0, size * 0.48, size * 0.14], [size * 1.1, 3, size * 1.0], 0.8, slabLook(LORD.coat));
      });
      for (const [x, tall] of [[-14, 354], [0, 366], [14, 354]] as const) {
        limb(b, [[x, 338, 6], [x * 1.3, tall, 0]], [1.6, 1], LORD.brass.face, { sides: 4 });
        gem(b, [x * 1.3, tall + 1, 0], [2.6, 2.6, 2.6], LORD.neon, 5);
      }
    });
    b.mirror((side) => {
      const [arm, fore, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => {
        limb(b, [[56, 276, 0], [66, 240, 2], [72, 206, 4]], [15, 13, 11], crisp(LORD.coat.face), { sides: 7 });
        patch(b, panelAt([78, 244, 2], [1, 0.2, 0]), [0, 0], [6, 36], LORD.neon, 0.5);
      });
      on(fore, () => {
        gem(b, [72, 206, 4], [12, 12, 12], crisp(LORD.brass.face));
        limb(b, [[72, 204, 4], [76, 164, 12], [76, 144, 16]], [10, 12, 14], crisp(LORD.coat.top), { sides: 8, caps: LORD.coat.under });
        cube(b, [76, 134, 18], [18, 20, 20], 3, slabLook(LORD.brass));
        for (const [x, z] of [[68, 26], [76, 30], [84, 26], [76, 8]] as const) {
          limb(b, [[x, 126, z], [x + (x - 76) * 0.3, 104, z + 4]], [3, 2.4], LORD.brass.face, { sides: 4 });
          cube(b, [x + (x - 76) * 0.3 + 2.4, 98, z + 4], [9, 7, 2.6], 0, LORD.brass.top);
        }
      });
      on(thigh, () => limb(b, [[22, 150, 0], [24, 84, 5]], [14, 11], LORD.coat.under, { sides: 6 }));
      on(shin, () => limb(b, [[24, 86, 5], [24, 16, -4]], [11, 9], LORD.coat.under, { sides: 6 }));
      on(foot, () => cube(b, [24, 8, 8], [28, 16, 46], 3.4, slabLook(LORD.brass)));
    });
  },
  act: (act) => stroll(act, { stride: 1.7, step: 88, lift: 12, swing: 0.24, smash: 'both', fall: 126, heavy: 1.8 }),
});

const STEAM = {
  veil: clear('#cfe9f2', 0.34),
  veilDeep: clear('#7fb4c9', 0.42),
  core: clear('#f2fbff', 0.5),
  pipe: finishOf('#8a5a34', '#b97f4d', '#4d3019'),
  gauge: tint('#ece7d6'),
  ink: tint('#22262c'),
  valve: tint('#c93a45'),
  hot: shine('#ff8a3a'),
  hotPale: shine('#ffe0b0'),
  eye: shine('#ff8a3a'),
};

const WISPS = ['trailA', 'trailB', 'trailC'] as const;

export const steamWraith: CreatureDesign = creature({
  stride: 1.3,
  height: 1.72,
  reach: 1.2,
  airborne: true,
  spirit: true,
  accent: 0xff8a3a,
  muzzle: ['handR', [-36, 118, 34]],
  bones: {
    body: [null, [0, 120, 0]],
    head: ['body', [0, 180, 4]],
    armL: ['body', [28, 160, 0]],
    handL: ['armL', [38, 126, 14]],
    armR: ['body', [-28, 160, 0]],
    handR: ['armR', [-38, 126, 14]],
    trailA: ['body', [0, 96, 0]],
    trailB: ['trailA', [0, 62, -6]],
    trailC: ['trailB', [0, 34, -14]],
  },
  build: (b, on, joint) => {
    loft(b, [
      { at: [0, 14, -22], wide: 5, up: 5, joint: joint('trailC') },
      { at: [0, 38, -14], wide: 13, up: 12, joint: joint('trailC') },
      { at: [0, 66, -6], wide: 20, up: 17, joint: joint('trailB') },
      { at: [0, 98, 0], wide: 19, up: 15, joint: joint('trailA') },
      { at: [0, 132, 2], wide: 27, up: 18, joint: joint('body') },
      { at: [0, 162, 2], wide: 32, up: 18, joint: joint('body') },
      { at: [0, 178, 2], wide: 15, up: 12, joint: joint('body') },
    ], { sides: 9, upward: FORWARD, start: STEAM.veilDeep, end: STEAM.veil, paint: (band, sector) => (band < 2 ? STEAM.veilDeep : (band + sector) % 3 === 0 ? STEAM.core : STEAM.veil) });
    on('body', () => {
      barrel(b, [0, 142, 8], [0, 142, 21], [[0, 11, STEAM.pipe.under], [0.4, 13, STEAM.pipe.face], [1, 13, STEAM.pipe.top]], { sides: 12, start: STEAM.pipe.under, end: STEAM.gauge, flat: true });
      const dial = panelAt([0, 142, 21], [0, 0, 1]);
      for (let mark = 0; mark < 7; mark++) {
        const angle = Math.PI * (1.15 - mark * 0.216);
        patch(b, dial, [Math.cos(angle) * 9.4, Math.sin(angle) * 9.4], [1.4, 2.4], mark > 4 ? STEAM.valve : STEAM.ink, 0.4);
      }
      decal(b, dial, [[-1.2, -1], [1.2, -1], [6.4, 6.6], [5.2, 7.4]], STEAM.valve, 0.7);
      gem(b, [0, 142, -2], [12, 16, 9], STEAM.hot, 7);
      b.mirror(() => {
        limb(b, [[6, 128, 6], [16, 118, 8], [18, 142, 10], [12, 166, 6]], [3, 3, 3, 3], crisp(STEAM.pipe.face), { sides: 6 });
        limb(b, [[14, 166, 2], [28, 162, 0]], [4.4, 4.4], crisp(STEAM.pipe.top), { sides: 6 });
        for (const y of [156, 130]) barrel(b, [16.6, y, 10], [17.4, y + 5, 10], [[0, 4.6, STEAM.pipe.under], [1, 4.6, STEAM.pipe.under]], { sides: 6, start: STEAM.pipe.under, end: STEAM.pipe.under, flat: true });
      });
    });
    on('head', () => {
      loft(b, [upright(178, 8, 9, 9, 4), upright(192, 15, 15, 14, 4), upright(206, 13, 13, 13, 3), upright(220, 5, 5, 8, -3)], { sides: 9, upward: FORWARD, end: STEAM.veil, paint: (band) => (band === 1 ? STEAM.core : STEAM.veil) });
      b.mirror(() => gem(b, [6, 196, 16], [3, 4, 2.4], STEAM.eye, 6));
      decal(b, panelAt([0, 184, 17.6], [0, -0.1, 1]), [[-7, 2], [7, 2], [4, -5], [-4, -5]], STEAM.hot, 0.6);
    });
    b.mirror((side) => {
      on(side === 1 ? 'armL' : 'armR', () => {
        limb(b, [[28, 162, 0], [38, 126, 14]], [5, 4.4], crisp(STEAM.pipe.face), { sides: 6 });
        limb(b, [[28, 164, 0], [36, 146, 6], [38, 126, 14]], [11, 9, 6], STEAM.veil, { sides: 7 });
      });
      on(side === 1 ? 'handL' : 'handR', () => {
        gem(b, [38, 126, 14], [6, 6, 6], crisp(STEAM.pipe.under));
        limb(b, [[38, 124, 15], [37, 118, 26]], [4, 5.4], crisp(STEAM.pipe.top), { sides: 6, caps: STEAM.hot });
        hoop(b, panelAt([38, 126, 21], [0, 0.4, 1]), [6.4, 8.8], 2.4, 10, { face: STEAM.valve, outer: STEAM.valve, inner: STEAM.pipe.under });
        for (let claw = 0; claw < 3; claw++) spike(b, [34 + claw * 3.4, 116, 28], [33 + claw * 4.4, 104, 38], 2.2, STEAM.core, 4);
      });
    });
    WISPS.forEach((name, index) => on(name, () => {
      const y = [92, 58, 28][index]!;
      for (const side of [1, -1]) gem(b, [side * (22 - index * 4), y, -4 - index * 6], [7 - index, 6 - index, 7 - index], STEAM.veil, 6);
    }));
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const surge = pace * wave(travelled / 1.3);
    const fallen = ease(dying);
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 26, rise: 6, recoil: 14, sink: 40, tilt: 1.4 });
    act.shift('body', 0, 5 * Math.sin(turning(time, 3)), 0).turn('body', pace * 0.24 - 0.2 * coil + 0.35 * spring + 0.5 * fallen, 0.1 * Math.sin(turning(time, 2)));
    act.turn('head', -0.1 * pace + 0.2 * coil - 0.2 * spring, 0.3 * Math.sin(turning(time, 1)), 0.08 * Math.sin(turning(time, 3)));
    for (const [arm, hand, side] of [['armL', 'handL', 1], ['armR', 'handR', -1]] as const) {
      act.turn(arm, -0.3 - 1.5 * coil - 0.8 * spring + 0.14 * Math.sin(turning(time, 3) + side) + side * 0.4 * surge, 0, side * (0.2 * Math.sin(turning(time, 2)) + 0.6 * coil + 0.5 * fallen));
      act.turn(hand, -0.4 * coil + 0.3 * spring, 0, side * 0.2 * Math.sin(turning(time, 4)));
    }
    act.turn('trailA', pace * 0.35 + 0.1 * Math.sin(turning(time, 3)), 0, 0.08 * Math.sin(turning(time, 2)) + 0.16 * surge);
    act.turn('trailB', pace * 0.35 + 0.16 * Math.sin(turning(time, 3) - 0.9), 0, 0.14 * Math.sin(turning(time, 2) - 0.8) + 0.22 * surge);
    act.turn('trailC', pace * 0.3 + 0.24 * Math.sin(turning(time, 3) - 1.8), 0, 0.2 * Math.sin(turning(time, 2) - 1.6));
  },
});

const LIFT = {
  car: finishOf('#59646f', '#7f8b96', '#2e353c'),
  door: finishOf('#a7b0b8', '#ced5da', '#6b747c'),
  arm: finishOf('#e0a11f', '#f5c14a', '#8a5f10'),
  joint: finishOf('#23282f', '#3f4650', '#101317'),
  weld: shine('#ff6a2a'),
  screen: tint('#090b0e'),
  digits: shine('#ff4a4a'),
  inside: tint('#0b0d12'),
  lamp: shine('#cfeaff'),
  cable: tint('#1a1d22'),
};

const CAR_ARMS = ['armL', 'armR'] as const;

export const liftKnocker = creature({
  stride: 1.5,
  height: 1.94,
  reach: 1.7,
  accent: 0xff4a4a,
  bones: {
    body: [null, [0, 60, 0]],
    doorL: ['body', [2, 100, 40]],
    doorR: ['body', [-2, 100, 40]],
    crown: ['body', [0, 206, 0]],
    armL: ['body', [54, 168, 0]],
    foreL: ['armL', [92, 118, 18]],
    armR: ['body', [-54, 168, 0]],
    foreR: ['armR', [-92, 118, 18]],
  },
  build: (b, on) => {
    on('body', () => {
      for (const x of [-46, 46]) cube(b, [x, 106, 0], [12, 180, 82], 3, slabLook(LIFT.car));
      cube(b, [0, 106, -38], [84, 180, 8], 2, slabLook(LIFT.car));
      cube(b, [0, 192, 0], [104, 16, 86], 4, slabLook(LIFT.car));
      cube(b, [0, 14, 0], [104, 16, 86], 4, slabLook(LIFT.joint));
      patch(b, panelAt([0, 184, 0], [0, -1, 0], [0, 0, 1]), [0, 0], [50, 30], LIFT.lamp, 0.3);
      patch(b, panelAt([0, 106, -33.6], [0, 0, 1]), [0, 0], [80, 156], LIFT.inside, 0.3);
      hazard(b, panelAt([0, 14, 43.4], [0, 0, 1]), [88, 10], 9);
      const lintel = panelAt([0, 191, 43.4], [0, 0, 1]);
      patch(b, lintel, [0, 0], [44, 13], LIFT.screen, 0.4);
      stencil(b, lintel, '13', { x: -8, cell: 2.1, lift: 0.8 }, LIFT.digits);
      decal(b, lintel, [[8, -4], [18, -4], [13, 5]], LIFT.digits, 0.8);
      b.mirror(() => {
        for (const y of [150, 60]) for (const z of [-26, 26]) gem(b, [52.6, y, z], [2.4, 2.4, 2.4], LIFT.joint.top, 5);
        patch(b, panelAt([52.4, 106, 0], [1, 0, 0]), [0, 0], [6, 120], LIFT.weld, 0.3);
        cube(b, [54, 168, 0], [18, 34, 36], 4, slabLook(LIFT.joint));
      });
    });
    b.mirror((side) => {
      on(side === 1 ? 'doorL' : 'doorR', () => {
        cube(b, [20.5, 102, 40], [37, 156, 5], 1.2, slabLook(LIFT.door));
        patch(b, panelAt([20.5, 116, 42.6], [0, 0, 1]), [0, 0], [26, 100], LIFT.door.under, 0.3);
        for (const y of [84, 128]) gem(b, [22, y, 43], [11, 8, 4], crisp(LIFT.door.top), 6);
        patch(b, panelAt([2.6, 102, 42.8], [0, 0, 1]), [0, 0], [3, 154], LIFT.weld, 0.4);
      });
    });
    on('crown', () => {
      barrel(b, [-22, 212, 0], [22, 212, 0], [[0, 12, LIFT.joint.face], [0.1, 15, LIFT.arm.face], [0.2, 11, LIFT.joint.top], [0.8, 11, LIFT.joint.top], [0.9, 15, LIFT.arm.face], [1, 12, LIFT.joint.face]], { sides: 10, start: LIFT.joint.under, end: LIFT.joint.under, flat: true });
      for (const x of [-8, 0, 8]) limb(b, [[x, 222, 0], [x * 1.6, 240, -14], [x * 3, 232, -34], [x * 3.4, 206, -46]], [1.8, 1.8, 1.6, 1.4], LIFT.cable, { sides: 4 });
      gem(b, [32, 212, 14], [6, 6, 6], LIFT.digits, 7);
    });
    CAR_ARMS.forEach((name) => {
      const way = name === 'armL' ? 1 : -1;
      b.at({ scale: [way, 1, 1] }, () => {
        on(name, () => {
          limb(b, [[54, 168, 0], [92, 118, 18]], [11, 9], crisp(LIFT.arm.face), { sides: 6 });
          limb(b, [[56, 156, 8], [88, 112, 24]], [4, 3.4], crisp(LIFT.door.face), { sides: 6 });
          hazard(b, panelAt([78, 148, 13], [0.4, 0.5, 0.8]), [16, 10], 3, 1);
        });
        on(name === 'armL' ? 'foreL' : 'foreR', () => {
          gem(b, [92, 118, 18], [13, 13, 13], crisp(LIFT.joint.top), 8);
          limb(b, [[92, 116, 18], [84, 44, 44]], [9, 8], crisp(LIFT.arm.top), { sides: 6 });
          cube(b, [84, 28, 46], [34, 30, 30], 6, slabLook(LIFT.joint));
          for (const x of [73, 84, 95]) limb(b, [[x, 20, 58], [x, 10, 72], [x, 5, 74]], [5, 4.4, 3.4], crisp(LIFT.arm.face), { sides: 5 });
        });
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 1.5;
    const still = 1 - pace;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    const fallen = ease(dying * 1.2);
    knock(act, 'body', { lunge: 22, rise: 4, recoil: 10, sink: 0, pitch: -0.5, tilt: 0.4 });
    act.shift('body', 0, pace * (2 + 7 * Math.abs(wave(run))) + 7 * coil + 8 * fallen, pace * 5 * wave(run * 2)).turn('body', 0.05 * pace + 0.14 * spring - 0.14 * coil, pace * 0.05 * wave(run), pace * 0.035 * wave(run));
    const gape = still * 3 * Math.max(0, Math.sin(turning(time, 3))) + 16 * coil + 6 * spring + 18 * fallen;
    act.shift('doorL', gape, 0, 0).shift('doorR', -gape, 0, 0);
    act.turn('crown', turning(time, 2) + act.travelled * 2);
    for (const [arm, fore, side] of [['armL', 'foreL', 1], ['armR', 'foreR', -1]] as const) {
      const step = strideAt(run + (side === 1 ? 0 : 0.5), 0.6, 1, 1);
      act.turn(arm, -pace * 0.5 * step.forward - pace * 0.3 * step.lift - 1.7 * coil - 0.5 * spring + still * 0.04 * Math.sin(turning(time, 2) + side), 0, side * (0.3 * coil + 0.5 * fallen));
      act.turn(fore, pace * 0.25 * step.lift - 0.7 * coil - 0.2 * spring);
    }
  },
});
