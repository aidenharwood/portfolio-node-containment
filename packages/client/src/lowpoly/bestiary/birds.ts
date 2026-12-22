import type { Point } from '../builder.ts';
import { barrel, decal, disc, panelAt, patch, plate, ribbon, stencil, symbol } from '../hardware.ts';
import { card, clear, creature, crisp, cube, gem, knock, limb, loft, shine, spike, tint, wave, type Act } from './kit.ts';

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

function flutter(act: Act<BirdJoint>, startle: number): void {
  const { pace, time, travelled, strike, hurt, dying } = act;
  const hop = travelled / 0.62;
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
  const beat = Math.sin(time * 26);
  act.turn('wingL', 0, 0.95 * spread, spread * (1.25 + 0.55 * beat * (1 - dying)));
  act.turn('wingR', 0, -0.95 * spread, -spread * (1.25 + 0.55 * beat * (1 - dying)));
  const tuck = pace * rise * 0.9 + dying * 1.1;
  act.turn('legL', tuck + pace * 0.3 * wave(hop)).turn('legR', tuck + pace * 0.3 * wave(hop + 0.1));
  act.turn('footL', -tuck * 0.4).turn('footR', -tuck * 0.4);
}

const GULL = {
  back: tint('#8b939d'),
  coat: tint('#c3c8cb'),
  breast: tint('#e2e4e0'),
  head: tint('#d5d9da'),
  throat: tint('#5f5b86'),
  throatLight: tint('#5b8f86'),
  wing: tint('#77818c'),
  wingLight: tint('#a2abb3'),
  tip: tint('#2b3036'),
  beak: tint('#e4b53c'),
  beakTip: tint('#c04a35'),
  leg: tint('#d77a63'),
  legDeep: tint('#a95644'),
  ring: tint('#e2832e'),
  eye: tint('#1b1714'),
  band: shine('#4ff2c0'),
  cuff: tint('#3a434c'),
};

export const pigeon = creature<BirdJoint>({
  height: 0.5,
  reach: 0.7,
  bones: BIRD_BONES,
  build: (b, on, joint) => {
    loft(b, [
      { at: [0, 28, -25], wide: 5, up: 4, joint: joint('body') },
      { at: [0, 28, -14], wide: 11, up: 9, down: 9, joint: joint('body') },
      { at: [0, 28, 0], wide: 14, up: 12, down: 13, joint: joint('body') },
      { at: [0, 31, 11], wide: 12, up: 11, down: 13, joint: joint('body') },
      { at: [0, 37, 17], wide: 8, up: 7, down: 9, joint: joint('neck'), facing: [0, 0.7, 0.7] },
      { at: [0, 45, 18], wide: 6.2, up: 6, down: 6, joint: joint('neck'), facing: [0, 1, 0.3] },
      { at: [0, 51, 18], wide: 6, up: 5, down: 5, joint: joint('head'), facing: [0, 1, 0.1] },
    ], { paint: (band, sector) => (band < 3 ? [GULL.back, GULL.coat, GULL.coat, GULL.breast][sector]! : band === 3 ? [GULL.throat, GULL.throat, GULL.throatLight, GULL.breast][sector]! : [GULL.throatLight, GULL.head, GULL.head, GULL.breast][sector]!) });
    on('head', () => {
      loft(b, [{ at: [0, 53, 10], wide: 4, up: 4 }, { at: [0, 54, 15], wide: 7, up: 7, down: 6 }, { at: [0, 53, 22], wide: 6.5, up: 6.5, down: 5 }, { at: [0, 51.5, 27], wide: 3.4, up: 3.4, down: 3 }], { paint: GULL.head, start: GULL.head });
      loft(b, [{ at: [0, 51.6, 26], wide: 3, up: 3, down: 1.4 }, { at: [0, 51.4, 33], wide: 2, up: 2.4, down: 1 }, { at: [0, 49.6, 38], wide: 0.7, up: 0.8, down: 1.4 }], { paint: (band) => (band ? GULL.beakTip : GULL.beak), sides: 6 });
      b.mirror(() => {
        const eye = panelAt([6.3, 55, 20.5], [1, 0.1, 0.45]);
        disc(b, eye, 3, 7, GULL.ring, 0.5);
        disc(b, eye, 1.6, 6, GULL.eye, 0.9);
      });
    });
    on('beak', () => loft(b, [{ at: [0, 49.8, 25], wide: 2.4, up: 0.8, down: 1.4 }, { at: [0, 49, 34], wide: 1, up: 0.6, down: 0.8 }], { paint: GULL.beak, sides: 6, end: GULL.beakTip }));
    on('tail', () => plate(b, { outline: [[-6, 29, -21], [6, 29, -21], [9, 26, -42], [0, 26, -45], [-9, 26, -42]], lift: [0, 2, 0], bevel: 0.6 }, { face: GULL.back, side: GULL.tip, bevel: GULL.back }));
    b.mirror((side) => {
      on(side === 1 ? 'wingL' : 'wingR', () => {
        plate(b, { outline: [[12, 38, 10], [12, 41, -4], [10, 37, -20], [9, 29, -24], [12, 24, -8], [13, 27, 8]], lift: [2.6, 0.4, 0], bevel: 1 }, { face: GULL.wingLight, side: GULL.wing, bevel: GULL.wing });
        plate(b, { outline: [[11.5, 34, -8], [9.5, 36, -20], [6, 30, -38], [7, 27, -34], [10.5, 26, -14]], lift: [2, 0.4, 0], bevel: 0.6 }, { face: GULL.tip, side: GULL.tip, bevel: GULL.wing });
      });
      on(side === 1 ? 'legL' : 'legR', () => {
        limb(b, [[6, 20, 0], [6, 13, 0]], [4.4, 2.6], GULL.breast, { sides: 5 });
        limb(b, [[6, 13, 0], [6, 2, 1]], [1.2, 1.2], GULL.leg, { sides: 4 });
        if (side === 1) barrel(b, [6, 6, 0.7], [6, 10, 0.4], [[0, 2, GULL.cuff], [0.35, 2.1, GULL.band], [0.65, 2, GULL.cuff], [1, 2, GULL.cuff]], { sides: 6, start: GULL.cuff, end: GULL.cuff, flat: true });
      });
      on(side === 1 ? 'footL' : 'footR', () => {
        for (const spread of [-0.5, 0, 0.5]) limb(b, [[6, 1.4, 0], [6 + Math.sin(spread) * 9, 0.7, Math.cos(spread) * 9]], [1.2, 0.8], GULL.leg, { sides: 3 });
        limb(b, [[6, 1.4, 0], [6, 0.7, -5]], [1, 0.6], GULL.legDeep, { sides: 3 });
      });
    });
  },
  act: (act) => flutter(act, 0.75),
});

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

const MOTH = {
  frame: tint('#24202e'),
  frameLight: tint('#453d58'),
  frameDeep: tint('#120f19'),
  fur: tint('#5b4a78'),
  furLight: tint('#8a74ab'),
  tube: shine('#ff3a9d'),
  tubePale: shine('#ff9fd0'),
  edge: shine('#37dcff'),
  pane: clear('#8a58d8', 0.62),
  paneDeep: clear('#4b2c8c', 0.7),
  wire: tint('#1a1a20'),
};

export const mothLantern = creature({
  height: 0.8,
  reach: 1.1,
  airborne: true,
  accent: 0xef298c,
  muzzle: ['head', [0, 84, 34]],
  bones: {
    body: [null, [0, 82, 0]],
    head: ['body', [0, 86, 17]],
    feelerL: ['head', [3, 92, 24]],
    feelerR: ['head', [-3, 92, 24]],
    tail: ['body', [0, 80, -14]],
    foreL: ['body', [9, 88, 7]],
    foreR: ['body', [-9, 88, 7]],
    hindL: ['body', [8, 86, -8]],
    hindR: ['body', [-8, 86, -8]],
    legs: ['body', [0, 74, 4]],
  },
  build: (b, on) => {
    on('body', () => {
      loft(b, [{ at: [0, 82, -15], wide: 8, up: 7, down: 7 }, { at: [0, 83, 0], wide: 12, up: 10, down: 10 }, { at: [0, 84, 15], wide: 9, up: 8, down: 8 }], { sides: 8, paint: (_, sector) => crisp([MOTH.furLight, MOTH.fur, MOTH.frameLight, MOTH.frame][sector]!), start: MOTH.frame, end: MOTH.frame });
      cube(b, [0, 94.5, 0], [30, 5, 26], 1.5, { front: MOTH.frame, back: MOTH.frame, side: MOTH.frame, top: MOTH.frameDeep, bottom: MOTH.frameDeep, edge: MOTH.frameLight });
      const sign = panelAt([0, 97, 0], [0, 1, 0], [0, 0, -1]);
      ribbon(b, sign, [[-13, -11], [13, -11], [13, 11], [-13, 11]], 1.6, MOTH.tube, { closed: true, lift: 0.4 });
      symbol(b, sign, 'eye', { cell: 2, lift: 0.5 }, MOTH.tubePale);
    });
    on('head', () => {
      loft(b, [{ at: [0, 86, 14], wide: 7, up: 7 }, { at: [0, 86, 22], wide: 8.5, up: 8, down: 7 }, { at: [0, 85, 28], wide: 5, up: 5 }], { sides: 8, paint: (_, sector) => crisp(sector < 2 ? MOTH.furLight : MOTH.fur), end: MOTH.frameDeep });
      b.mirror(() => gem(b, [6.4, 87, 25], [3.4, 4, 3.4], MOTH.edge));
    });
    b.mirror((side) => {
      on(side === 1 ? 'feelerL' : 'feelerR', () => {
        limb(b, [[3, 92, 24], [10, 101, 36], [18, 104, 46]], [0.9, 0.7, 0.4], MOTH.edge, { sides: 3 });
        for (const share of [0.35, 0.6, 0.85]) limb(b, [[3 + 15 * share, 92 + 14 * share, 24 + 22 * share], [9 + 15 * share, 92 + 13 * share, 22 + 20 * share]], [0.6, 0.3], MOTH.edge, { sides: 3 });
      });
      on(side === 1 ? 'foreL' : 'foreR', () => {
        const wing: readonly Point[] = [[8, 88, 9], [30, 93, 24], [54, 97, 26], [50, 94, 4], [28, 89, -4], [9, 87, 0]];
        card(b, wing, [0, 1, 0], MOTH.pane, MOTH.paneDeep);
        limb(b, [[8, 88, 9], [30, 93, 24], [54, 97, 26], [50, 94, 4]], [1.7, 1.4, 1.4, 1], MOTH.edge, { sides: 4 });
        limb(b, [[9, 88, 4], [30, 92, 12], [52, 95.5, 16]], [1, 0.8, 0.6], MOTH.frame, { sides: 3 });
        const spot = panelAt([36, 93.4, 11], [-0.15, 1, -0.05], [0, 0, 1]);
        disc(b, spot, 6, 8, MOTH.tube, 0.8);
        disc(b, spot, 3, 8, MOTH.frameDeep, 1.2);
      });
      on(side === 1 ? 'hindL' : 'hindR', () => {
        const wing: readonly Point[] = [[7, 86, -4], [30, 88, -7], [42, 88, -24], [30, 86, -40], [14, 85, -24]];
        card(b, wing, [0, 1, 0], MOTH.pane, MOTH.paneDeep);
        limb(b, [[30, 88, -7], [42, 88, -24], [30, 86, -40], [14, 85, -24]], [1.1, 1.3, 1.2, 0.8], MOTH.tube, { sides: 4 });
      });
    });
    on('tail', () => {
      barrel(b, [0, 81, -13], [0, 74, -44], [[0, 7, MOTH.frame], [0.12, 7, MOTH.tube], [0.3, 8, MOTH.frame], [0.38, 7.4, MOTH.tubePale], [0.56, 6.6, MOTH.frame], [0.64, 6, MOTH.tube], [0.82, 4.6, MOTH.frame], [1, 1.5, MOTH.frame]], { sides: 8 });
      limb(b, [[0, 74, -43], [2, 66, -50], [-1, 58, -47], [1, 52, -52]], [0.8, 0.7, 0.6, 0.4], MOTH.wire, { sides: 3 });
    });
    on('legs', () => b.mirror(() => {
      for (const z of [10, 2, -6]) limb(b, [[4, 76, z], [10, 68, z + 3], [7, 61, z]], [0.9, 0.7, 0.4], MOTH.wire, { sides: 3 });
    }));
  },
  act: (act) => {
    const { pace, time, strike, hurt, dying } = act;
    knock(act, 'body', { lunge: 16, rise: 8, recoil: 14, sink: 66, roll: 1.1, pitch: 0.5 });
    act.shift('body', 5 * Math.sin(time * 1.1) * (1 - dying), (6 * Math.sin(time * 2.3) + 2.4 * Math.sin(time * 7)) * (1 - dying), 0);
    act.turn('body', 0.12 + 0.2 * pace - 0.55 * Math.max(0, strike), 0.1 * Math.sin(time * 0.8), 0.1 * Math.sin(time * 1.1));
    const beat = Math.sin(time * (17 + pace * 5));
    const open = 0.12 + 0.62 * beat * (1 - dying) + 0.5 * Math.max(0, -strike * 4) - dying * 0.9;
    act.turn('foreL', 0, 0, open).turn('foreR', 0, 0, -open);
    const lag = 0.05 + 0.5 * Math.sin(time * (17 + pace * 5) - 0.7) * (1 - dying) - dying * 0.9;
    act.turn('hindL', 0, 0, lag).turn('hindR', 0, 0, -lag);
    act.turn('tail', -0.1 + 0.12 * Math.sin(time * 2.3 + 1) - 0.7 * Math.max(0, strike), 0.12 * Math.sin(time * 1.3));
    act.turn('head', 0.1 * Math.sin(time * 1.9) + 0.3 * strike, 0.2 * Math.sin(time * 0.7));
    const quiver = 0.12 * Math.sin(time * 6);
    act.turn('feelerL', quiver - hurt * 0.6, 0, 0.1).turn('feelerR', quiver - hurt * 0.6, 0, -0.1);
    act.turn('legs', 0.2 + 0.15 * Math.sin(time * 2.3 + 0.5) + pace * 0.4);
  },
});

