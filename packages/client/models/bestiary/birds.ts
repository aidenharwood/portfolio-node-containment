import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, panelAt, patch, plate, stencil } from '../kit/hardware.ts';
import { creature, crisp, FULL, gem, knock, limb, loft, shine, tint, wave, type Act } from './kit.ts';

type BirdJoint = 'body' | 'neck' | 'head' | 'beak' | 'tail' | 'wingL' | 'wingR' | 'legL' | 'legR' | 'footL' | 'footR';

const BIRD_BONES = {
  body: [null, [0, 26, -2]],
  neck: ['body', [0, 35, 11]],
  head: ['neck', [0, 49, 16]],
  beak: ['head', [0, 49, 25]],
  tail: ['body', [0, 27, -22]],
  wingL: ['body', [12, 38, 8]],
  wingR: ['body', [-12, 38, 8]],
  legL: ['body', [6, 17, 0]],
  legR: ['body', [-6, 17, 0]],
  footL: ['legL', [6, 2.5, 1]],
  footR: ['legR', [-6, 2.5, 1]],
} as const satisfies Readonly<Record<BirdJoint, readonly [BirdJoint | null, Point]>>;

const HOP = 0.62;
const BEAT = 26;

function flutter(act: Act<BirdJoint>, startle: number): void {
  const { pace, time, travelled, strike, hurt, dying } = act;
  const hop = travelled / HOP;
  const rise = Math.abs(wave(hop / 2));
  knock(act, 'body', { lunge: 26, rise: 12, recoil: 9, sink: 15, roll: 1.25 });
  act.shift('body', 0, pace * 13 * rise, 0);
  act.turn('body', pace * (0.16 - 0.3 * rise) + 0.35 * strike, 0, 0);
  const still = 1 - pace;
  const peck = still * Math.max(0, Math.sin(time * 0.9) - 0.75) * 4;
  act.turn('neck', 0.9 * peck + 0.35 * strike + pace * 0.24 * wave(hop), still * 0.3 * Math.sin(time * 0.6));
  act.turn('head', 0.35 * peck - 0.25 * strike, still * 0.5 * Math.sign(Math.sin(time * 1.3)) * Math.min(1, Math.abs(Math.sin(time * 1.3)) * 4), still * 0.12 * Math.sin(time * 0.8));
  act.turn('beak', 0.05 + 0.45 * Math.max(0, strike) + 0.35 * hurt);
  act.turn('tail', -0.12 * rise * pace + 0.06 * Math.sin(time * 2.7) - 0.3 * Math.max(0, strike));
  const spread = Math.min(1, pace * startle * (0.35 + 0.65 * rise) + Math.max(0, strike) + Math.max(0, -strike * 3) + hurt * 0.8 + dying);
  const beat = Math.sin(time * BEAT);
  act.turn('wingL', 0, 0.95 * spread, spread * (1.25 + 0.55 * beat * (1 - dying)));
  act.turn('wingR', 0, -0.95 * spread, -spread * (1.25 + 0.55 * beat * (1 - dying)));
  const tuck = pace * rise * 0.9 + dying * 1.1;
  act.turn('legL', tuck + pace * 0.3 * wave(hop)).turn('legR', tuck + pace * 0.3 * wave(hop + 0.1));
  act.turn('footL', -tuck * 0.4).turn('footR', -tuck * 0.4);
}

const JAY = {
  body: tint('#1f262e'),
  bodyLight: tint('#39434e'),
  bodyDeep: tint('#10141a'),
  breast: tint('#d6dadd'),
  breastDeep: tint('#9aa3aa'),
  panel: tint('#24508c'),
  panelLight: tint('#3f79c4'),
  panelDeep: tint('#152f58'),
  frame: tint('#8d979f'),
  steel: tint('#626c75'),
  beak: tint('#e3ac2c'),
  lens: shine('#ffd83a'),
  lensDeep: tint('#3a2c08'),
  beacon: shine('#ff3440'),
  tape: tint('#cf8a2a'),
};

export const scrapMagpie = creature<BirdJoint>({
  stride: HOP * 2,
  tempo: (FULL * 2) / (BEAT * HOP * 2),
  height: 0.52,
  reach: 0.8,
  bones: BIRD_BONES,
  build: (b, on) => {
    on('body', () => {
      loft(b, [
        { at: [0, 29, -24], wide: 5, up: 4, down: 4 },
        { at: [0, 29, -12], wide: 10, up: 9, down: 9 },
        { at: [0, 29, 4], wide: 12, up: 11, down: 13 },
        { at: [0, 33, 16], wide: 9, up: 9, down: 10 },
      ], { sides: 8, turn: 0.5, start: JAY.bodyDeep, end: JAY.steel, paint: (band, _, side) => crisp(side === 7 ? JAY.bodyLight : side === 0 || side === 6 ? JAY.body : side === 1 || side === 5 ? (band === 1 ? JAY.steel : JAY.body) : side === 3 || side === 2 || side === 4 ? (band ? JAY.breast : JAY.breastDeep) : JAY.body) });
      const back = panelAt([0, 40, -3], [0, 1, -0.06], [0, 0, 1]);
      patch(b, back, [0, 0], [9, 14], JAY.bodyDeep, 0.6);
      patch(b, back, [-1.5, 1], [2, 8], JAY.lens, 1);
      patch(b, back, [2, -2], [2.4, 3], JAY.beacon, 1);
      barrel(b, [7, 20, 10], [7, 19, 18], [[0, 2.4, JAY.steel], [1, 2.4, JAY.steel]], { sides: 6, end: JAY.bodyDeep, flat: true });
    });
    on('neck', () => {
      limb(b, [[0, 34, 11], [0, 48, 16]], [6, 4.6], (segment) => crisp(segment ? JAY.steel : JAY.bodyDeep), { sides: 6 });
      limb(b, [[4, 34, 15], [6.5, 41, 17], [3.5, 48, 18]], [0.9, 0.9], JAY.tape, { sides: 3 });
    });
    on('head', () => {
      loft(b, [{ at: [0, 53, 7], wide: 5, up: 5, down: 4 }, { at: [0, 54, 13], wide: 7.6, up: 8, down: 6 }, { at: [0, 53, 23], wide: 6.4, up: 6, down: 5 }], { sides: 6, start: JAY.bodyDeep, end: JAY.bodyLight, paint: (band, sector) => crisp(sector === 0 ? JAY.bodyLight : sector === 1 ? JAY.body : band ? JAY.breast : JAY.bodyDeep) });
      barrel(b, [4.5, 55, 17], [11, 56, 22], [[0, 5, JAY.steel], [0.7, 5.6, JAY.frame], [1, 4.6, JAY.bodyDeep]], { sides: 8, end: JAY.lens, flat: true });
      gem(b, [-6, 55.5, 19], [1.7, 2, 2], JAY.beacon, 5);
      loft(b, [{ at: [0, 52, 22], wide: 3.4, up: 3.4, down: 1.4 }, { at: [0, 50.4, 39], wide: 0.8, up: 1, down: 1.2 }], { sides: 4, turn: 0.5, paint: crisp(JAY.beak) });
      limb(b, [[-3, 60, 10], [-4.5, 71, 4]], [0.7, 0.4], JAY.steel, { sides: 3 });
    });
    on('beak', () => loft(b, [{ at: [0, 49.6, 22], wide: 2.6, up: 0.6, down: 1.6 }, { at: [0, 48.8, 35], wide: 0.7, up: 0.5, down: 0.8 }], { sides: 4, turn: 0.5, paint: crisp(JAY.tape) }));
    on('tail', () => {
      for (const [x, reach, tone] of [[-4.5, 44, JAY.panelDeep], [4.5, 48, JAY.panelDeep], [0, 54, JAY.panel]] as const) plate(b, { outline: [[x - 2.4, 29, -20], [x + 2.4, 29, -20], [x * 1.7 + 3.4, 30, -reach], [x * 1.7 - 2.4, 30, -reach - 4]], lift: [0, 1.6, 0], bevel: 0.4 }, { face: tone, side: JAY.frame, bevel: JAY.panelLight });
      gem(b, [1, 32.4, -52], [1.5, 1.5, 1.5], JAY.beacon, 5);
    });
    b.mirror((side) => {
      on(side === 1 ? 'wingL' : 'wingR', () => {
        const wing = plate(b, { outline: [[11, 40, 10], [11, 43, -2], [8, 36, -36], [9, 30, -34], [12, 25, -6], [12, 29, 8]], lift: [2.4, 0.4, 0], bevel: 0.6 }, { face: JAY.panel, side: JAY.frame, bevel: JAY.frame });
        const face = panelAt([14.6, 34, -8], [1, 0.16, 0.02]);
        for (const x of [-13, -4, 6]) patch(b, face, [x, 1 + x * 0.12], [0.8, 11], JAY.frame, wing.length ? 0.2 : 0);
        patch(b, face, [4, 5.4], [9, 2], JAY.panelLight, 0.25);
        if (side === 1) stencil(b, face, '7', { x: 1.4, y: -1.5, cell: 1.3, lift: 0.3 }, JAY.breast);
      });
      on(side === 1 ? 'legL' : 'legR', () => limb(b, [[6, 20, 0], [8, 11, -4], [6, 2, 1]], [1.7, 1.3, 1.1], JAY.steel, { sides: 4 }));
      on(side === 1 ? 'footL' : 'footR', () => {
        for (const spread of [-0.45, 0.45]) limb(b, [[6, 1.4, 0], [6 + Math.sin(spread) * 9, 0.6, Math.cos(spread) * 9]], [1.2, 0.5], JAY.frame, { sides: 3 });
        limb(b, [[6, 1.4, 0], [6, 0.6, -6]], [1.2, 0.5], JAY.frame, { sides: 3 });
      });
    });
  },
  act: (act) => flutter(act, 0.95),
});

