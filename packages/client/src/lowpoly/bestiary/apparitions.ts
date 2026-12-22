import type { ModelBuilder, Point } from '../builder.ts';
import { barrel, decal, disc, hoop, panelAt, patch, plate, ribbon, slabLook, stencil, symbol } from '../hardware.ts';
import { card, clear, creature, crisp, cube, each, ease, gem, knock, limb, loft, over, shine, tint, wave, type Slice } from './kit.ts';

const upright = (y: number, wide: number, front: number, back = front, z = 0, x = 0): Slice => ({ at: [x, y, z], wide, up: front, down: back });
const FORWARD: Point = [0, 0, 1];

const WISP = {
  core: shine('#b6ff4a'),
  coreDeep: shine('#6ddb38'),
  halo: clear('#c4ff72', 0.42),
  eye: tint('#182210'),
  frame: tint('#2c3344'),
  frameLight: tint('#56617c'),
  frameDeep: tint('#151a26'),
  violet: shine('#d45cff'),
  violetDeep: tint('#4a2c74'),
  wood: tint('#6f5a3c'),
  ink: tint('#dfe6ee'),
};

const SHARDS = ['shardA', 'shardB', 'shardC', 'shardD'] as const;

export const crateWisp = creature({
  height: 0.95,
  reach: 1,
  airborne: true,
  spirit: true,
  accent: 0x6ddb38,
  muzzle: ['core', [0, 74, 20]],
  bones: {
    body: [null, [0, 74, 0]],
    core: ['body', [0, 74, 0]],
    lid: ['body', [0, 96, -14]],
    base: ['body', [0, 52, 0]],
    wisp: ['core', [0, 62, 0]],
    ...each(SHARDS, () => ['body', [0, 74, 0]] as const),
  },
  build: (b, on) => {
    on('core', () => {
      gem(b, [0, 74, 0], [15, 17, 14], WISP.core, 8);
      loft(b, [upright(56, 8, 8), upright(66, 19, 18), upright(80, 20, 19), upright(92, 11, 11)], { sides: 8, upward: FORWARD, paint: crisp(WISP.halo), end: WISP.halo });
      b.mirror(() => gem(b, [6.4, 77, 13], [3.4, 5, 3], crisp(WISP.eye), 6));
      cube(b, [0, 66, 14], [7, 3, 3], 0, crisp(WISP.eye));
    });
    on('wisp', () => loft(b, [upright(60, 9, 9), upright(48, 7, 7, 7, -2), upright(37, 4, 4, 4, 2), upright(26, 0.6, 0.6, 0.6, -1)], { sides: 6, upward: FORWARD, paint: (band) => crisp(band ? WISP.coreDeep : WISP.core) }));
    on('lid', () => {
      plate(b, { outline: [[-22, 98, -21], [22, 98, -21], [22, 98, 19], [6, 98, 21], [-22, 98, 15]], lift: [0, 6, 0], bevel: 2 }, { face: WISP.frame, side: WISP.frameDeep, bevel: WISP.frameLight });
      const top = panelAt([0, 104, -1], [0, 1, 0], [0, 0, -1]);
      ribbon(b, top, [[-17, -15], [17, -15], [17, 15], [-17, 15]], 2, WISP.violet, { closed: true });
      symbol(b, top, 'arrow', { cell: 2.2 }, WISP.ink);
    });
    on('base', () => {
      b.mirror((side) => {
        for (const z of [17, -17]) {
          const tall = side === 1 ? (z > 0 ? 34 : 20) : z > 0 ? 14 : 38;
          cube(b, [20, 50 + tall / 2, z], [6, tall, 6], 1, slabLook({ face: WISP.frameLight, top: WISP.violet, under: WISP.frameDeep, side: WISP.frame }));
        }
        plate(b, { outline: [[24, 48, 20], [24, 48, -20], [24, side === 1 ? 74 : 60, -20], [24, side === 1 ? 62 : 80, 20]], lift: [-3, 0, 0], bevel: 0.6 }, { face: WISP.violetDeep, side: WISP.frameLight });
      });
      plate(b, { outline: [[-22, 47, 20], [22, 47, 20], [22, 47, -20], [-22, 47, -20]], lift: [0, -5, 0], bevel: 1.6 }, { face: WISP.frameDeep, side: WISP.frame, bevel: WISP.frameLight });
    });
    SHARDS.forEach((name, index) => on(name, () => {
      const turn = (index / SHARDS.length) * Math.PI * 2;
      const [x, z] = [Math.cos(turn) * 34, Math.sin(turn) * 34];
      const y = 62 + index * 9;
      b.at({ x, y, z, yaw: -turn, roll: index, pitch: index * 0.7 }, () => cube(b, [0, 0, 0], [9 - index, 7, 3], 1, index % 2 ? WISP.violet : slabLook({ face: WISP.frameLight, top: WISP.frameLight, under: WISP.frameDeep, side: WISP.frame })));
    }));
  },
  act: (act) => {
    const { pace, time, strike, dying } = act;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 12, recoil: 12 });
    act.shift('body', 0, 5 * Math.sin(time * 2), 0).turn('body', 0.16 * pace, 0.25 * Math.sin(time * 0.8), 0.08 * Math.sin(time * 1.4));
    act.shift('core', 0, 2 * Math.sin(time * 3.1), 6 * spring - 4 * coil).turn('core', 0.1 * Math.sin(time * 2.1) - 0.3 * coil);
    act.turn('wisp', 0.25 * Math.sin(time * 4) + 0.5 * pace, 0, 0.25 * Math.sin(time * 3.3));
    act.shift('lid', 0, 3 + 2.5 * Math.sin(time * 2 - 0.7) + 9 * spring + 26 * dying, 0).turn('lid', -0.1 - 0.5 * spring, 0.2 * Math.sin(time * 1.1), 0.1 * Math.sin(time * 1.7));
    act.shift('base', 0, -1.5 * Math.sin(time * 2 - 1.2) - 4 * coil, 0).turn('base', 0, -0.3 * Math.sin(time * 0.8));
    SHARDS.forEach((name, index) => act.turn(name, 0, time * (1.1 + index * 0.17) + spring * 2.2, 0).shift(name, 0, 3 * Math.sin(time * 2.6 + index * 1.6), 0));
  },
});

const COAT = {
  cloth: tint('#565066'),
  clothLight: tint('#767088'),
  clothDeep: tint('#363145'),
  lining: tint('#17141f'),
  liningLight: tint('#2a2438'),
  band: tint('#c8cf5a'),
  bandLight: tint('#e9ecb6'),
  button: tint('#e2b531'),
  hanger: tint('#9ba4ad'),
  hangerDeep: tint('#626b74'),
  tie: tint('#e4ddcb'),
  tag: tint('#ded6c2'),
  red: tint('#b0433c'),
  blue: tint('#3c6db0'),
  sole: tint('#1b1a1f'),
  eye: shine('#fff3c4'),
};

export const lineMimic = creature({
  height: 1.16,
  reach: 1.1,
  airborne: true,
  bones: {
    hook: [null, [0, 146, 0]],
    coat: ['hook', [0, 130, 0]],
    skirt: ['coat', [0, 82, 0]],
    hem: ['skirt', [0, 58, 0]],
    armL: ['coat', [24, 122, 0]],
    cuffL: ['armL', [33, 92, 2]],
    armR: ['coat', [-24, 122, 0]],
    cuffR: ['armR', [-33, 92, 2]],
    shoeL: ['hem', [8, 42, 0]],
    shoeR: ['hem', [-8, 42, 0]],
  },
  build: (b, on, joint) => {
    on('hook', () => {
      limb(b, [[0, 133, 0], [0, 140, 0], [-5, 144, 0], [-5, 149, 0], [0, 151, 0], [4, 148, 0]], [1.4, 1.4], COAT.hanger, { sides: 4 });
      limb(b, [[-25, 127, 0], [0, 134, 0], [25, 127, 0]], [2, 2.2, 2], COAT.hangerDeep, { sides: 5 });
    });
    const rows = [
      { y: 133, wide: 9, front: 7, back: 9, joint: 'coat' as const },
      { y: 129, wide: 22, front: 9, back: 11, joint: 'coat' as const },
      { y: 118, wide: 27, front: 12, back: 13, joint: 'coat' as const },
      { y: 100, wide: 24, front: 13, back: 13, joint: 'coat' as const },
      { y: 84, wide: 23, front: 13, back: 13, joint: 'skirt' as const },
      { y: 66, wide: 26, front: 15, back: 15, joint: 'skirt' as const },
      { y: 46, wide: 30, front: 18, back: 18, joint: 'hem' as const },
    ];
    const ring = ({ y, wide, front, back }: (typeof rows)[number]): Point[] => Array.from({ length: 13 }, (_, index): Point => {
      const angle = 0.16 + (index / 12) * (Math.PI * 2 - 0.32);
      const depth = Math.cos(angle);
      return [Math.sin(angle) * wide, y, depth * (depth > 0 ? front : back)];
    });
    b.newSurface();
    b.sheet({ rows: rows.map(ring).reverse(), groups: rows.map((row) => joint(row.joint)).reverse(), lining: COAT.lining, paint: (band, column) => (band === 2 ? COAT.band : crisp(column % 4 === 1 ? COAT.clothDeep : column % 4 === 3 ? COAT.clothLight : COAT.cloth)) });
    b.newSurface();
    on('coat', () => {
      loft(b, [upright(124, 8, 6), upright(132, 9, 7, 9)], { sides: 8, upward: FORWARD, paint: COAT.lining, end: COAT.lining });
      b.mirror((side) => {
        gem(b, [4.5, 137, 3], [1.9, 1.5, 1.4], COAT.eye, 5);
        plate(b, { outline: [[1, 100, 13], [2, 126, 9], [9, 135, 6], [14, 122, 11]], lift: [0, 0.6, 2.4], bevel: 0.4 }, { face: side === 1 ? COAT.clothLight : COAT.cloth, side: COAT.clothDeep });
        plate(b, { outline: [[7, 134, 6], [11, 130, -2], [9, 131, -9], [0, 132, -12], [0, 139, -11], [9, 139, -7], [12, 138, -1]], lift: [0, 3, 0], bevel: 0 }, { face: COAT.clothLight, side: COAT.clothLight });
      });
      for (const y of [96, 104, 112]) gem(b, [-1.6, y, 14.6], [1.8, 1.8, 1.4], COAT.button, 6);
      plate(b, { outline: [[-2.4, 126, 8.4], [2.4, 126, 8.4], [1.4, 104, 13.4], [0, 100, 13.6], [-1.6, 104, 13.4]], lift: [0, 0, 1], bevel: 0 }, { face: COAT.tie, side: COAT.tie });
      decal(b, panelAt([13, 110, 13.4], [0.18, 0, 1]), [[-4, -3], [4, -3], [4, 3], [-4, 3]], COAT.bandLight, 1);
      const back = panelAt([0, 112, -13.6], [0, 0, -1]);
      patch(b, back, [0, 0], [26, 8], COAT.band, 0.8);
      stencil(b, back, 'NULL', { cell: 1.2, lift: 1 }, over(COAT.lining, 2));
      limb(b, [[23, 124, 6], [30, 114, 13]], [0.5, 0.5], COAT.hanger, { sides: 3 });
      cube(b, [31, 109, 14], [7, 9, 1], 0, crisp(COAT.tag));
    });
    b.mirror((side) => {
      const [arm, cuff, shoe] = side === 1 ? (['armL', 'cuffL', 'shoeL'] as const) : (['armR', 'cuffR', 'shoeR'] as const);
      loft(b, [
        { at: [20, 125, 0], wide: 6, up: 9, joint: joint(arm) },
        { at: [28, 114, 0], wide: 7, up: 9, joint: joint(arm) },
        { at: [32, 98, 1], wide: 6.4, up: 8, joint: joint(arm) },
        { at: [34, 84, 3], wide: 6.6, up: 8, joint: joint(cuff) },
        { at: [36, 68, 6], wide: 7.4, up: 9, joint: joint(cuff) },
      ], { sides: 7, upward: FORWARD, end: COAT.lining, paint: (band, sector) => (band === 2 ? COAT.band : crisp(sector % 2 ? COAT.cloth : COAT.clothLight)) });
      on(cuff, () => {
        for (const x of [-2.6, 0, 2.6]) limb(b, [[36 + x, 68, 7], [36.4 + x * 1.4, 58, 10 + Math.abs(x)]], [0.9, 0.3], COAT.lining, { sides: 3 });
      });
      on(shoe, () => {
        limb(b, [[8, 54, 0], [9, 34, 0]], [0.7, 0.7], COAT.tie, { sides: 3 });
        const look = side === 1 ? COAT.blue : COAT.red;
        loft(b, [{ at: [9, 30, -7], wide: 4, up: 6, down: 4 }, { at: [9, 29, 0], wide: 5, up: 6, down: 4 }, { at: [9, 27.6, 9], wide: 5, up: 3.6, down: 3 }, { at: [9, 27, 13], wide: 3, up: 2, down: 2 }], { sides: 6, paint: look, start: look, end: look });
        plate(b, { outline: [[4.4, 25, -11], [13.6, 25, -11], [14, 25, 10], [11, 25, 15], [7, 25, 15], [4, 25, 10]], lift: [0, -2.4, 0], bevel: 0 }, { face: COAT.sole, side: COAT.tie });
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.2)];
    knock(act, 'hook', { lunge: 16, recoil: 9, sink: 34, pitch: 0.7, roll: 0.35 });
    const swing = Math.sin(time * 1.7);
    act.shift('hook', 0, 3 * Math.sin(time * 2.1) * (1 - dying) + pace * 4 * Math.abs(wave(travelled / 1.4)), 0);
    act.turn('hook', 0.12 * pace, 0.12 * Math.sin(time * 0.6), 0.06 * swing);
    act.turn('coat', 0.1 * pace + 0.03 * swing - 0.25 * spring + 0.15 * coil, 0, 0.05 * Math.sin(time * 1.7 - 0.5));
    act.turn('skirt', 0.22 * pace + 0.06 * Math.sin(time * 1.9 - 0.8) + 0.3 * hurt + 0.3 * fallen, 0.05 * swing, 0.05 * Math.sin(time * 1.7 - 1));
    act.turn('hem', 0.22 * pace + 0.09 * Math.sin(time * 2.2 - 1.5) + 0.35 * spring + 0.4 * fallen, 0, 0.07 * Math.sin(time * 1.7 - 1.6));
    for (const [hand, side] of [['L', 1], ['R', -1]] as const) {
      const sway = Math.sin(time * 1.5 + (side === 1 ? 0 : 1.7));
      act.turn(`arm${hand}`, -0.12 * sway - 1.75 * spring - 0.5 * coil + 0.35 * pace, 0, side * (0.12 + 0.06 * sway + 0.9 * coil + 0.25 * hurt));
      act.turn(`cuff${hand}`, -0.2 - 0.12 * Math.sin(time * 1.5 - 0.9) - 0.25 * spring + 0.5 * pace, -side * 0.35 * spring, side * 0.1 * sway);
      act.turn(`shoe${hand}`, 0.4 * pace + 0.16 * Math.sin(time * 2.4 + side) + 0.3 * spring, 0.3 * Math.sin(time * 0.9 + side), 0.1 * sway);
    }
  },
});

const KEEPER = {
  robe: tint('#2b3f41'),
  robeLight: tint('#466264'),
  robeDeep: tint('#182628'),
  hem: tint('#5a4a34'),
  iron: tint('#23272b'),
  ironLight: tint('#4d565d'),
  ironDeep: tint('#111417'),
  bone: tint('#a8b2ad'),
  slit: shine('#ffe0a8'),
  flame: shine('#ffb35a'),
  flamePale: shine('#fff0c9'),
  pane: clear('#ffd694', 0.4),
  cord: tint('#7f6a48'),
};

const ROBES = ['robe', 'robeMid', 'robeHem'] as const;

export const lamplighter = creature({
  height: 2.14,
  reach: 1.8,
  airborne: true,
  spirit: true,
  accent: 0xffb35a,
  muzzle: ['lamp', [36, 92, 58]],
  bones: {
    body: [null, [0, 150, 0]],
    chest: ['body', [0, 186, 0]],
    head: ['chest', [0, 232, 6]],
    robe: ['body', [0, 146, 0]],
    robeMid: ['robe', [0, 100, 0]],
    robeHem: ['robeMid', [0, 56, 0]],
    armL: ['chest', [24, 216, 2]],
    foreL: ['armL', [36, 176, 12]],
    lamp: ['foreL', [36, 146, 50]],
    armR: ['chest', [-24, 216, 2]],
    foreR: ['armR', [-33, 172, 4]],
  },
  build: (b, on, joint) => {
    const fold = (_: number, sector: number, side: number) => crisp(sector === 0 ? KEEPER.robeLight : side % 3 === 1 ? KEEPER.robeDeep : KEEPER.robe);
    loft(b, [
      { ...upright(14, 34, 26, 32, -4), joint: joint('robeHem') },
      { ...upright(38, 30, 23, 27, -2), joint: joint('robeHem') },
      { ...upright(74, 24, 19, 21), joint: joint('robeMid') },
      { ...upright(112, 18, 15, 16), joint: joint('robe') },
      { ...upright(148, 15, 12, 13), joint: joint('body') },
      { ...upright(186, 20, 14, 15), joint: joint('chest') },
      { ...upright(212, 23, 13, 15), joint: joint('chest') },
      { ...upright(224, 13, 9, 12), joint: joint('chest') },
    ], { sides: 10, upward: FORWARD, start: KEEPER.ironDeep, end: KEEPER.robeDeep, paint: (band, sector, side) => (band === 0 ? crisp(side % 2 ? KEEPER.hem : KEEPER.robeDeep) : fold(band, sector, side)) });
    for (const [index, x] of [-26, -12, 4, 18, 28].entries()) on('robeHem', () => card(b, [[x - 6, 16, 18 - Math.abs(x) * 0.6], [x + 6, 16, 18 - Math.abs(x) * 0.6], [x + 1, 2 + (index % 2) * 5, 20 - Math.abs(x) * 0.6]], [0, 0, 1], KEEPER.robeDeep, KEEPER.ironDeep));
    on('body', () => {
      hoop(b, panelAt([0, 148, 0], [0, 1, 0], [0, 0, 1]), [12, 17], 5, 8, { face: KEEPER.cord, outer: KEEPER.cord, back: KEEPER.robeDeep });
      limb(b, [[6, 148, 14], [8, 118, 18], [7, 96, 20]], [1.6, 1.4, 2], KEEPER.cord, { sides: 4 });
    });
    on('chest', () => {
      b.mirror(() => {
        plate(b, { outline: [[4, 226, 10], [28, 219, 8], [34, 208, 2], [28, 212, -13], [6, 224, -14]], lift: [0, 5, 0], bevel: 2 }, { face: KEEPER.robeLight, side: KEEPER.robeDeep, bevel: KEEPER.robe });
        for (const y of [168, 180, 192]) limb(b, [[1.5, y, 14], [13, y + 2, 10], [18, y + 3, 0]], [1.4, 1.1, 0.8], KEEPER.bone, { sides: 3 });
      });
      limb(b, [[0, 160, 13], [0, 206, 13]], [1.6, 1.6], KEEPER.bone, { sides: 4 });
    });
    on('head', () => {
      loft(b, [upright(224, 7, 6, 8, 4), upright(236, 14, 13, 14, 4), upright(252, 15, 14, 16, 3), upright(264, 9, 7, 12, 0), upright(272, 2, 2, 5, -6)], { sides: 8, turn: 0.5, upward: FORWARD, paint: (band, sector) => crisp(sector === 0 && band < 3 ? KEEPER.ironDeep : sector % 2 ? KEEPER.robeLight : KEEPER.robe) });
      patch(b, panelAt([0, 245, 18.4], [0, 0, 1]), [0, 0], [15, 3], KEEPER.slit, 1);
      patch(b, panelAt([0, 238, 18], [0, -0.1, 1]), [0, 0], [3, 7], KEEPER.ironLight, 1);
      plate(b, { outline: [[-15, 254, 16], [15, 254, 16], [18, 251, -2], [-18, 251, -2]], lift: [0, 4, 0], bevel: 1 }, { face: KEEPER.ironLight, side: KEEPER.iron, bevel: KEEPER.iron });
    });
    b.mirror((side) => {
      const [arm, fore] = side === 1 ? (['armL', 'foreL'] as const) : (['armR', 'foreR'] as const);
      const [elbow, hand]: readonly [Point, Point] = side === 1 ? [[36, 176, 12], [36, 158, 48]] : [[33, 172, 4], [34, 134, 10]];
      on(arm, () => loft(b, [{ at: [22, 218, 1], wide: 7, up: 8 }, { at: elbow, wide: 7, up: 7 }], { sides: 6, upward: FORWARD, paint: (_, sector) => crisp(sector ? KEEPER.robe : KEEPER.robeLight) }));
      on(fore, () => {
        const middle: Point = [(elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2, (elbow[2] + hand[2]) / 2];
        loft(b, [{ at: elbow, wide: 7, up: 7 }, { at: middle, wide: 8, up: 9 }, { at: [hand[0], hand[1] + (side === 1 ? 2 : 6), hand[2] - (side === 1 ? 6 : 1)], wide: 9, up: 12 }], { sides: 6, upward: side === 1 ? [0, 1, 0] : FORWARD, end: KEEPER.ironDeep, paint: (_, sector) => crisp(sector ? KEEPER.robe : KEEPER.robeLight) });
        for (const spread of [-3, 0, 3]) limb(b, [hand, [hand[0] + spread, hand[1] - (side === 1 ? 5 : 10), hand[2] + (side === 1 ? 4 : 2)], [hand[0] + spread * 0.8, hand[1] - (side === 1 ? 9 : 18), hand[2] + (side === 1 ? 1 : 5)]], [1.8, 1.4, 0.7], KEEPER.bone, { sides: 4 });
      });
    });
    on('lamp', () => {
      limb(b, [[36, 150, 50], [36, 142, 58], [36, 130, 58]], [1.4, 1.4], KEEPER.ironLight, { sides: 4 });
      loft(b, [upright(130, 3, 3, 3, 58, 36), upright(124, 13, 13, 13, 58, 36), upright(120, 15, 15, 15, 58, 36)], { sides: 6, upward: FORWARD, paint: (band) => crisp(band ? KEEPER.ironLight : KEEPER.iron), end: KEEPER.ironDeep });
      loft(b, [upright(118, 12, 12, 12, 58, 36), upright(86, 10, 10, 10, 58, 36)], { sides: 6, upward: FORWARD, paint: crisp(KEEPER.pane) });
      gem(b, [36, 102, 58], [6.5, 11, 6.5], KEEPER.flame, 6);
      gem(b, [36, 100, 58], [3.6, 13, 3.6], KEEPER.flamePale, 5);
      for (let post = 0; post < 6; post++) {
        const turn = (post / 6) * Math.PI * 2;
        limb(b, [[36 + Math.sin(turn) * 12.6, 121, 58 + Math.cos(turn) * 12.6], [36 + Math.sin(turn) * 10.6, 84, 58 + Math.cos(turn) * 10.6]], [1.3, 1.3], KEEPER.iron, { sides: 3 });
      }
      loft(b, [upright(86, 13, 13, 13, 58, 36), upright(80, 13, 13, 13, 58, 36), upright(74, 5, 5, 5, 58, 36)], { sides: 6, upward: FORWARD, paint: (band) => crisp(band ? KEEPER.ironDeep : KEEPER.ironLight), start: KEEPER.ironLight, end: KEEPER.ironDeep });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    const run = travelled / 2.2;
    knock(act, 'body', { lunge: 12, recoil: 9 });
    act.shift('body', 0, 4 * Math.sin(time * 1.2) + 3 * pace * wave(run * 2), 0).turn('body', 0.1 * pace + 0.1 * spring, 0.07 * pace * wave(run), 0.02 * Math.sin(time * 0.9) + 0.04 * pace * wave(run));
    act.turn('chest', 0.06 + 0.02 * Math.sin(time * 1.2) - 0.12 * coil + 0.14 * spring + 0.5 * dying, 0.1 * Math.sin(time * 0.5) - 0.3 * coil + 0.25 * spring);
    act.turn('head', 0.14 + 0.05 * Math.sin(time * 0.9) + 0.2 * hurt + 0.4 * dying, 0.25 * Math.sin(time * 0.4), 0.06 * Math.sin(time * 0.7));
    ROBES.forEach((name, index) => act.turn(name, pace * (0.09 * (index + 1) + 0.08 * wave(run * 2 - 0.15 - index * 0.14)) + 0.03 * Math.sin(time * 1.5 - index * 0.8) - 0.05 * spring, 0, 0.03 * Math.sin(time * 1.1 - index * 0.9) + 0.06 * pace * wave(run - 0.1 - index * 0.12)));
    act.turn('armL', -0.1 - 0.06 * Math.sin(time * 1.2) - 0.5 * coil - 0.55 * spring, 0, 0.06 + 0.1 * coil).turn('foreL', 0.05 * Math.sin(time * 1.2 - 0.5) - 0.7 * coil + 0.15 * spring);
    act.turn('lamp', 0.06 * Math.sin(time * 1.9) + pace * (0.12 + 0.34 * wave(run - 0.15)) + 0.6 * coil + 0.1 * spring + 0.35 * hurt, 0.2 * Math.sin(time * 0.8), 0.08 * Math.sin(time * 1.6));
    act.turn('armR', 0.1 * Math.sin(time * 1.2) + pace * (0.12 + 0.22 * wave(run)) + 0.3 * spring, 0, -0.08 - 0.3 * coil).turn('foreR', -0.3 - 0.08 * Math.sin(time * 1.2 - 0.6) - 0.4 * coil);
  },
});

const TIDE = {
  water: clear('#3aa6b0', 0.5),
  waterLight: clear('#8fe6e0', 0.55),
  waterDeep: clear('#1f5f86', 0.6),
  weed: tint('#2f5b3c'),
  weedLight: tint('#4e8050'),
  weedDeep: tint('#1b3626'),
  node: shine('#e06bff'),
  core: shine('#b249ff'),
  eye: shine('#ffd0ff'),
  silt: tint('#3a4a44'),
};

const FRONDS = ['frondA', 'frondB', 'frondC', 'frondD', 'frondE'] as const;

export const tideWraith = creature({
  height: 1.42,
  reach: 1.2,
  airborne: true,
  spirit: true,
  accent: 0xb249ff,
  muzzle: ['chest', [0, 122, 26]],
  bones: {
    body: [null, [0, 74, 0]],
    base: ['body', [0, 60, 0]],
    chest: ['body', [0, 96, 0]],
    head: ['chest', [0, 138, 4]],
    armL: ['chest', [22, 126, 0]],
    foreL: ['armL', [36, 98, 6]],
    armR: ['chest', [-22, 126, 0]],
    foreR: ['armR', [-36, 98, 6]],
    ...each(FRONDS, (_, index) => ['base', [Math.sin((index / 5) * Math.PI * 2) * 16, 34, Math.cos((index / 5) * Math.PI * 2) * 14]] as const),
  },
  build: (b, on, joint) => {
    limb(b, [[0, 6, 0], [3, 40, 2], [-2, 74, -1], [2, 104, 1], [0, 140, 4]], [1.5, 5, 6, 6.5, 3], (segment) => (segment % 2 ? TIDE.weed : TIDE.weedDeep), { sides: 5, groups: [joint('base'), joint('base'), joint('body'), joint('chest'), joint('head')] });
    loft(b, [
      { ...upright(4, 26, 22), joint: joint('base') },
      { ...upright(14, 20, 17), joint: joint('base') },
      { ...upright(38, 13, 12), joint: joint('base') },
      { ...upright(64, 12, 11), joint: joint('body') },
      { ...upright(92, 17, 13), joint: joint('body') },
      { ...upright(120, 23, 15), joint: joint('chest') },
      { ...upright(134, 13, 10, 11, 2), joint: joint('chest') },
    ], { sides: 9, upward: FORWARD, paint: (band, _, side) => ((band * 2 + side) % 5 === 0 ? TIDE.waterLight : (band + side) % 4 === 0 ? TIDE.waterDeep : TIDE.water) });
    on('body', () => {
      gem(b, [1, 82, 3], [4, 5, 4], TIDE.node, 6);
    });
    on('chest', () => {
      gem(b, [0, 116, 6], [7, 9, 6], TIDE.core, 7);
      gem(b, [9, 104, 5], [3, 3.6, 3], TIDE.node, 5);
      b.mirror((side) => {
        card(b, [[6, 132, 9], [22, 128, 6], [26, 104, 10], [16, 84, 14], [12, 108, 14]], [side * 0.2, 0.1, 1], TIDE.weed, TIDE.weedDeep);
        card(b, [[10, 134, -6], [26, 126, -4], [22, 96, -13], [10, 80, -16]], [0.2, 0.2, -1], TIDE.weedLight, TIDE.weedDeep);
      });
    });
    on('head', () => {
      loft(b, [upright(134, 8, 8, 8, 4), upright(144, 13, 12, 13, 4), upright(156, 12, 11, 13, 3), upright(166, 6, 5, 8, 0)], { sides: 8, upward: FORWARD, paint: (band, sector) => ((band + sector) % 3 ? TIDE.water : TIDE.waterLight), end: TIDE.waterLight });
      b.mirror((side) => {
        gem(b, [5, 150, 14], [2.6, 3.4, 2], TIDE.eye, 6);
        for (const [x, z, drop] of [[10, 8, 30], [13, -2, 40], [8, -11, 46]] as const) card(b, [[x * 0.5, 169, z * 0.4], [x, 160, z], [x * 1.5, 160 - drop * 0.6, z * 1.3], [x * 1.3, 160 - drop, z * 1.5], [x * 0.95, 160 - drop * 0.5, z * 1.2]], [side * x, 2, z], drop === 40 ? TIDE.weedLight : TIDE.weed, TIDE.weedDeep);
      });
    });
    b.mirror((side) => {
      const [arm, fore] = side === 1 ? (['armL', 'foreL'] as const) : (['armR', 'foreR'] as const);
      loft(b, [{ at: [20, 127, 0], wide: 7, up: 7, joint: joint(arm) }, { at: [31, 110, 3], wide: 6, up: 6, joint: joint(arm) }, { at: [37, 95, 6], wide: 5, up: 5, joint: joint(fore) }, { at: [38, 70, 14], wide: 6, up: 7, joint: joint(fore) }, { at: [37, 58, 18], wide: 1, up: 1, joint: joint(fore) }], { sides: 6, upward: FORWARD, paint: (band) => (band % 2 ? TIDE.waterLight : TIDE.water) });
      on(fore, () => {
        gem(b, [38, 74, 13], [3.4, 3.4, 3.4], TIDE.node, 6);
        for (const [x, z] of [[34, 14], [39, 18], [42, 12]] as const) limb(b, [[38, 70, 14], [x, 54, z + 4], [x - 1, 40, z + 7]], [1.8, 1.2, 0.4], TIDE.weedLight, { sides: 3 });
      });
    });
    FRONDS.forEach((name, index) => on(name, () => {
      const turn = (index / FRONDS.length) * Math.PI * 2;
      const at = (reach: number, y: number, aside: number): Point => [Math.sin(turn) * reach + Math.cos(turn) * aside, y, Math.cos(turn) * reach - Math.sin(turn) * aside];
      card(b, [at(14, 44, -4), at(14, 44, 4), at(24, 24, 5), at(30, 8, 1), at(23, 22, -5)], [Math.sin(turn), 0.4, Math.cos(turn)], index % 2 ? TIDE.weed : TIDE.weedLight, TIDE.weedDeep);
      if (index % 2) gem(b, at(26, 18, 0), [2.2, 2.2, 2.2], TIDE.node, 5);
    }));
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    const run = travelled / 1.9;
    knock(act, 'body', { lunge: 15, recoil: 10 });
    const sway = (lag: number): number => Math.sin(time * 1.5 - lag);
    act.shift('body', 3 * sway(0), 3 * Math.sin(time * 2.1), 0).turn('body', 0.1 * pace, 0.1 * sway(1), 0.06 * sway(0.4));
    act.turn('base', 0.2 * pace - 0.12 * spring, 0.4 * Math.sin(time * 0.9), -0.08 * sway(0));
    act.turn('chest', -0.04 - 0.2 * coil + 0.3 * spring - 0.2 * hurt, 0.12 * sway(0.8) + 0.16 * pace * wave(run), 0.07 * sway(1.1));
    act.turn('head', 0.05 + 0.2 * hurt - 0.15 * spring, 0.3 * Math.sin(time * 0.6), 0.1 * sway(1.7));
    for (const [hand, side] of [['L', 1], ['R', -1]] as const) {
      act.turn(`arm${hand}`, -0.15 * sway(side) - pace * (0.25 + 0.45 * wave(run + (side === 1 ? 0 : 0.5))) - 1.5 * spring - 0.8 * coil, 0, side * (0.16 + 0.1 * sway(1.4) + 0.75 * coil - 0.1 * spring + 0.5 * dying));
      act.turn(`fore${hand}`, -0.25 - 0.14 * sway(1.8 + side) - 0.2 * spring - 0.4 * coil, 0, side * 0.12 * sway(2));
    }
    FRONDS.forEach((name, index) => act.turn(name, 0.16 * Math.sin(time * 1.9 + index * 1.25) + 0.25 * pace, 0, 0.16 * Math.sin(time * 1.6 + index * 2.1)));
  },
});

const TWIN = {
  suit: tint('#2a2535'),
  suitLight: tint('#453d56'),
  suitDeep: tint('#15121c'),
  red: tint('#c02a26'),
  redDeep: tint('#741614'),
  shirt: tint('#d8d5cf'),
  skin: tint('#e2dedb'),
  skinDeep: tint('#a9a2a6'),
  grin: shine('#ff4236'),
  mouth: tint('#2b0a0c'),
  tooth: tint('#f6f0e4'),
  eye: tint('#1d0f14'),
  spark: shine('#ff5a48'),
  shoe: tint('#0f0d13'),
  hair: tint('#3b1210'),
};

const TWIN_LEGS = ['outerL', 'innerL', 'innerR', 'outerR'] as const;
const TWIN_HIPS: readonly number[] = [22, 8, -8, -22];

export const redTwin = creature({
  height: 1.46,
  reach: 1.2,
  accent: 0xd8322a,
  muzzle: ['chest', [0, 112, 24]],
  bones: {
    body: [null, [0, 82, 0]],
    chest: ['body', [0, 96, 0]],
    neckL: ['chest', [16, 138, 1]],
    headL: ['neckL', [17, 150, 2]],
    jawL: ['headL', [17, 153, 6]],
    neckR: ['chest', [-16, 138, 1]],
    headR: ['neckR', [-17, 150, 2]],
    jawR: ['headR', [-17, 153, 6]],
    armL: ['chest', [40, 128, 0]],
    foreL: ['armL', [49, 98, 3]],
    armR: ['chest', [-40, 128, 0]],
    foreR: ['armR', [-49, 98, 3]],
    ...each(TWIN_LEGS, (_, index) => ['body', [TWIN_HIPS[index]!, 78, 0]] as const),
    ...each(TWIN_LEGS.map((name) => `${name}Shin` as const), (name, index) => [name.slice(0, 6) as (typeof TWIN_LEGS)[number], [TWIN_HIPS[index]! * 1.04, 42, 3]] as const),
    ...each(TWIN_LEGS.map((name) => `${name}Foot` as const), (name, index) => [`${name.slice(0, 6)}Shin` as `${(typeof TWIN_LEGS)[number]}Shin`, [TWIN_HIPS[index]! * 1.06, 8, 0]] as const),
  },
  build: (b, on, joint) => {
    loft(b, [
      { ...upright(74, 30, 11), joint: joint('body') },
      { ...upright(88, 31, 12), joint: joint('body') },
      { ...upright(100, 33, 13), joint: joint('chest') },
      { ...upright(126, 41, 14), joint: joint('chest') },
      { ...upright(136, 34, 10), joint: joint('chest') },
    ], { sides: 10, upward: FORWARD, square: 0.8, end: TWIN.suitDeep, start: TWIN.suitDeep, paint: (_, sector) => crisp(sector === 2 ? TWIN.suitDeep : sector % 2 ? TWIN.suit : TWIN.suitLight) });
    on('chest', () => {
      b.mirror(() => {
        const front = (points: readonly (readonly [number, number])[], look: Parameters<typeof decal>[3], order: number): void => {
          b.newSurface();
          b.facet(points.map(([x, y]): Point => [x, y, 15 - Math.max(0, y - 126) * 0.4]), [0, 0, 1], { flat: true, ...look, priority: order });
          b.newSurface();
        };
        front([[10, 134], [22, 134], [17, 100]], TWIN.shirt, 1);
        front([[14, 134], [19, 134], [18, 122], [17, 104], [15, 122]], TWIN.red, 2);
        front([[4, 136], [10, 135], [17, 100], [6, 112]], TWIN.red, 3);
        front([[22, 135], [30, 134], [27, 114], [17, 100]], TWIN.red, 3);
        gem(b, [17, 93, 13.6], [1.8, 1.8, 1.2], TWIN.spark, 6);
      });
      ribbon(b, panelAt([0, 118, 15], [0, 0, 1]), [[0, -22], [0, -8], [0, 6], [0, 18]], 1.6, over(TWIN.redDeep, 1));
      for (const y of [102, 110, 118, 126]) patch(b, panelAt([0, y, 15], [0, 0, 1]), [0, 0], [6, 1.6], over(TWIN.spark, 2));
      patch(b, panelAt([0, 116, -14.4], [0, 0, -1]), [0, 0], [2, 40], TWIN.redDeep, 0.6);
    });
    for (const [neck, head, jaw, x, tilt] of [['neckL', 'headL', 'jawL', 17, 1], ['neckR', 'headR', 'jawR', -17, -1]] as const) {
      on(neck, () => {
        limb(b, [[x, 132, 0], [x, 152, 1]], [6.4, 5.4], TWIN.skinDeep, { sides: 6 });
        hoop(b, panelAt([x, 135, 0], [0, 1, 0], [0, 0, 1]), [6, 9.4], 5, 8, { face: TWIN.shirt, outer: TWIN.shirt, inner: TWIN.skinDeep });
      });
      on(head, () => {
        loft(b, [upright(150, 8, 9, 7, 2, x), upright(158, 12, 13, 11, 2, x), upright(170, 13, 13, 13, 1, x), upright(179, 10, 9, 11, 0, x), upright(183, 4, 4, 5, -1, x)], { sides: 8, turn: 0.5, upward: FORWARD, paint: (band, sector) => (band === 3 ? TWIN.hair : sector > 2 ? (band > 1 ? TWIN.hair : TWIN.skinDeep) : TWIN.skin), end: TWIN.hair });
        const face = panelAt([x, 164, 14.6], [0, 0, 1]);
        for (const side of [1, -1]) {
          disc(b, { ...face, centre: [x + side * 5, 168, 14.4] }, 2.8, 6, over(TWIN.eye, 1), 0.6);
          patch(b, face, [side * 5 + tilt, 4], [1.4, 1.4], over(TWIN.spark, 2), 0.6);
        }
        ribbon(b, face, [[-9.6, -1], [-6, -5.4], [0, -7], [6, -5.4], [9.6, -1]], 3.6, over(TWIN.grin, 1), { lift: 0.6 });
        for (const at of [-6, -3, 0, 3, 6]) patch(b, face, [at, -6.4 + Math.abs(at) * 0.18], [1.4, 2.4], over(TWIN.tooth, 2), 0.6);
      });
      on(jaw, () => loft(b, [upright(151, 7, 10, 2, 2, x), upright(156, 9, 13, 2, 2, x)], { sides: 6, upward: FORWARD, paint: TWIN.skin, start: TWIN.skinDeep, end: TWIN.mouth }));
    }
    b.mirror((side) => {
      const [arm, fore] = side === 1 ? (['armL', 'foreL'] as const) : (['armR', 'foreR'] as const);
      loft(b, [{ at: [36, 130, 0], wide: 8, up: 9, joint: joint(arm) }, { at: [44, 118, 0], wide: 8, up: 8, joint: joint(arm) }, { at: [49, 98, 3], wide: 6, up: 6, joint: joint(arm) }, { at: [50, 78, 9], wide: 5, up: 5.6, joint: joint(fore) }], { sides: 7, upward: FORWARD, paint: (_, sector) => crisp(sector % 2 ? TWIN.suit : TWIN.suitLight) });
      on(fore, () => {
        barrel(b, [50, 79, 8.6], [50, 73, 10.4], [[0, 6, TWIN.shirt], [1, 5.6, TWIN.shirt]], { sides: 7, end: TWIN.shirt });
        cube(b, [50, 68, 12], [6, 9, 7], 1.6, crisp(TWIN.skin));
        for (const z of [9, 12, 15]) limb(b, [[50, 65, z], [50, 56, z + 1.4], [49, 48, z + 3]], [1.5, 1.2, 0.4], TWIN.skin, { sides: 4 });
      });
    });
    TWIN_LEGS.forEach((name, index) => {
      const x = TWIN_HIPS[index]!;
      limb(b, [[x, 80, 0], [x * 1.04, 42, 3], [x * 1.06, 8, 0]], [7.6, 5.4, 4.4], crisp(index % 2 ? TWIN.suit : TWIN.suitLight), { sides: 6, groups: [joint(name), joint(`${name}Shin`), joint(`${name}Shin`)] });
      on(`${name}Foot`, () => {
        barrel(b, [x * 1.06, 12, 0], [x * 1.06, 6, 0], [[0, 5, TWIN.shirt], [1, 5, TWIN.shirt]], { sides: 6 });
        loft(b, [{ at: [x * 1.06, 4, -6], wide: 4.4, up: 5, down: 4 }, { at: [x * 1.06, 4, 5], wide: 4.8, up: 4, down: 4 }, { at: [x * 1.06, 3, 15], wide: 3, up: 2, down: 3 }], { sides: 6, paint: TWIN.shoe, start: TWIN.shoe, end: TWIN.shoe });
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.15)];
    const run = travelled / 1.25;
    const still = 1 - pace;
    const sunk = pace * 2.4 * Math.abs(wave(run)) + 4 * spring + fallen * 56;
    act.shift('body', 0, -sunk, 16 * spring - 6 * hurt - 6 * fallen).turn('body', 0.1 * pace + 0.12 * spring - 0.1 * hurt + 0.4 * fallen, pace * 0.1 * wave(run), 0.03 * Math.sin(time * 1.1) * still);
    act.turn('chest', 0.03 * Math.sin(time * 1.4) + 0.15 * spring - 0.16 * coil + 0.5 * fallen, -pace * 0.14 * wave(run), 0);
    for (const [hand, side] of [['L', 1], ['R', -1]] as const) {
      const own = side === 1 ? 0 : 1.9;
      act.turn(`neck${hand}`, 0.05 * Math.sin(time * 0.9 + own) + 0.35 * spring - 0.2 * coil, 0, -side * 0.06 * Math.sin(time * 0.8));
      act.turn(`head${hand}`, 0.06 * Math.sin(time * 1.2 + own) + 0.3 * hurt + 0.2 * fallen, side * -0.24 * Math.max(0, Math.sin(time * 0.45)) + 0.2 * Math.sin(time * 0.7 + own), side * (0.14 * Math.sin(time * 0.6 + own) + 0.35 * fallen));
      act.turn(`jaw${hand}`, 0.05 + 0.35 * Math.max(coil, spring) + 0.03 * Math.sin(time * 9 + own));
      const beat = wave(run + (side === 1 ? 0 : 0.5));
      act.turn(`arm${hand}`, 0.4 * pace * beat - 1.35 * spring - 0.9 * coil + 0.05 * Math.sin(time * 1.3 + own), 0, side * (0.08 + 0.7 * coil - 0.2 * spring));
      act.turn(`fore${hand}`, -0.18 - 0.35 * pace - 0.5 * coil + 0.1 * spring, -side * 0.5 * spring, 0);
    }
    TWIN_LEGS.forEach((name, index) => {
      const step = [0, 0.5, 0, 0.5][index]! + (index > 1 ? 0.06 : 0);
      const phase = run + step - Math.floor(run + step);
      const share = 0.55;
      const [forward, lift] = phase < share ? [0.5 - phase / share, 0] : [ease((phase - share) / (1 - share)) - 0.5, Math.sin(((phase - share) / (1 - share)) * Math.PI)];
      act.leg([name, `${name}Shin`, `${name}Foot`], pace * 60 * forward + (index % 2 ? 1 : -1) * (10 * spring + 22 * fallen), pace * 14 * lift);
    });
  },
});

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
      loft(b, [upright(low, wide, front, back), upright(high, wide + 1, front + 0.6, back)], { sides: 10, upward: FORWARD, square: 0.9, start: VEIL.noise, end: VEIL.noiseLight, paint: (_, __, side) => crisp(side < 2 || side > 7 ? (side === 0 || side === 9 ? VEIL.bandLight : VEIL.band) : side < 5 ? ((side + index) % 2 ? VEIL.noise : VEIL.noiseLight) : (side + index) % 2 ? VEIL.bandDeep : VEIL.noise) });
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
        b.facet([outer[step]!, outer[step + 1]!, inner[step + 1]!, inner[step]!], [outer[step]![0], (outer[step]![1] - 84) * 1.2, 12], crisp(step % 2 ? VOID.black : VOID.blackLight));
        b.facet([outer[step]!, outer[step + 1]!, [outer[step + 1]![0] * 0.5, outer[step + 1]![1] * 0.5 + 42, -16], [outer[step]![0] * 0.5, outer[step]![1] * 0.5 + 42, -16]], [outer[step]![0], outer[step]![1] - 84, -8], crisp(VOID.blackDeep));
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
    act.turn('ringA', 0.35 * Math.sin(time * 0.9), 0.4 * Math.sin(time * 0.7), time * 0.5 + spring * 1.1 + travelled * 1.1).turn('ringB', 0.3 * Math.sin(time * 0.6 + 1), -0.35 * Math.sin(time * 0.8), -time * 0.34 - spring * 1.4 - travelled * 0.8);
    BARS.forEach((name, index) => {
      const way = index % 2 ? 1 : -1;
      act.shift(name, way * (5 * Math.sin(time * (0.7 + index * 0.13) + index) + 14 * spring - 6 * coil + 30 * dying), 2 * Math.sin(time * 1.3 + index * 1.4), -pace * (7 + 5 * Math.sin(time * 6 - index * 1.3))).turn(name, 0, 0.08 * Math.sin(time * 0.9 + index), way * 0.2 * hurt);
    });
  },
});

const ECHO = {
  body: clear('#6a5ad8', 0.5),
  bodyLight: clear('#9b8cff', 0.6),
  bodyDeep: clear('#4430a8', 0.6),
  rim: shine('#e25cff'),
  rimCold: shine('#43e4ff'),
  eye: shine('#ffffff'),
  shade: tint('#3a2c78'),
  shadeLight: tint('#6250b4'),
  ray: clear('#8a6cff', 0.16),
};

interface Band {
  readonly low: number;
  readonly high: number;
  readonly joint: EchoJoint;
  readonly slices: readonly Slice[];
}

const ECHO_BONES = {
  body: [null, [0, 110, 0]],
  legs: ['body', [0, 60, 0]],
  hips: ['body', [0, 98, 0]],
  waist: ['body', [0, 118, 0]],
  chest: ['body', [0, 142, 0]],
  shoulders: ['chest', [0, 166, 0]],
  head: ['shoulders', [0, 198, 2]],
  armL: ['shoulders', [30, 164, 0]],
  foreL: ['armL', [38, 128, 4]],
  armR: ['shoulders', [-30, 164, 0]],
  foreR: ['armR', [-38, 128, 4]],
} as const satisfies Readonly<Record<string, readonly [string | null, Point]>>;

type EchoJoint = keyof typeof ECHO_BONES;

const ECHO_BANDS: readonly Band[] = [
  { low: 88, high: 104, joint: 'hips', slices: [upright(88, 20, 13), upright(104, 18, 12)] },
  { low: 109, high: 124, joint: 'waist', slices: [upright(109, 16, 11), upright(124, 18, 12)] },
  { low: 129, high: 146, joint: 'chest', slices: [upright(129, 20, 13), upright(146, 25, 15)] },
  { low: 151, high: 170, joint: 'shoulders', slices: [upright(151, 27, 15), upright(164, 27, 14), upright(170, 14, 10)] },
  { low: 178, high: 192, joint: 'head', slices: [upright(178, 9, 9, 9, 2), upright(192, 14, 14, 14, 2)] },
  { low: 197, high: 226, joint: 'head', slices: [upright(197, 15, 14, 15, 2), upright(212, 14, 13, 15, 1), upright(226, 6, 5, 7, -1)] },
];

function slab(b: ModelBuilder, slices: readonly Slice[], rim: Parameters<typeof disc>[4], core: number): void {
  loft(b, slices, { sides: 8, upward: FORWARD, paint: (_, sector) => crisp(sector === 0 ? ECHO.bodyLight : sector === 3 ? ECHO.bodyDeep : ECHO.body), start: ECHO.shade });
  loft(b, slices.map((slice) => ({ ...slice, wide: slice.wide * core, up: slice.up * core, down: (slice.down ?? slice.up) * core })), { sides: 6, upward: FORWARD, paint: ECHO.shadeLight, end: ECHO.shade });
  const top = slices.at(-1)!;
  const path = Array.from({ length: 8 }, (_, side): readonly [number, number] => {
    const turn = (side / 8) * Math.PI * 2;
    return [Math.sin(turn) * top.wide, Math.cos(turn) * (Math.cos(turn) > 0 ? top.up : top.down ?? top.up)];
  });
  ribbon(b, panelAt(top.at, [0, 1, 0], [0, 0, 1]), path.map(([x, y]) => [-x, y] as const), 2.6, rim, { closed: true, lift: 0, depth: 1, side: rim });
}

export const vaultEcho = creature<EchoJoint>({
  height: 1.8,
  reach: 1.5,
  airborne: true,
  spirit: true,
  accent: 0x943de8,
  muzzle: ['chest', [0, 150, 26]],
  bones: ECHO_BONES,
  build: (b, on) => {
    ECHO_BANDS.forEach(({ joint, slices }, index) => on(joint, () => slab(b, slices, index % 2 ? ECHO.rim : ECHO.rimCold, 0.62)));
    on('legs', () => b.mirror(() => {
      const levels: readonly (readonly [number, number])[] = [[16, 28], [33, 45], [50, 62], [67, 82]];
      levels.forEach(([low, high], index) => slab(b, [upright(low, 5.6 + index * 0.9, 6 + index * 0.8, 6 + index * 0.8, 0, 9), upright(high, 6.2 + index * 1.1, 6.6 + index, 6.6 + index, 0, 9.6)], index % 2 ? ECHO.rimCold : ECHO.rim, 0.55));
    }));
    on('head', () => b.mirror(() => {
      gem(b, [5.4, 205, 15.4], [2.6, 2.6, 1.8], ECHO.eye, 6);
    }));
    b.mirror((side) => {
      const [arm, fore] = side === 1 ? (['armL', 'foreL'] as const) : (['armR', 'foreR'] as const);
      on(arm, () => {
        slab(b, [upright(149, 7, 8, 8, 0, 34), upright(168, 6, 7, 7, 0, 31)], ECHO.rim, 0.55);
        slab(b, [upright(130, 6, 7, 7, 2, 37), upright(144, 6.6, 7.4, 7.4, 1, 35)], ECHO.rimCold, 0.55);
      });
      on(fore, () => {
        slab(b, [upright(108, 5, 6, 6, 6, 39), upright(125, 6, 6.6, 6.6, 4, 38)], ECHO.rim, 0.55);
        slab(b, [upright(90, 4, 5, 5, 8, 39), upright(103, 5, 6, 6, 7, 39)], ECHO.rimCold, 0.55);
      });
    });
    on('body', () => {
      hoop(b, panelAt([0, 6, 0], [0, 1, 0], [0, 0, 1]), [15, 20], 2, 12, { face: ECHO.rim, outer: ECHO.rim, inner: ECHO.shade });
      hoop(b, panelAt([0, 4, 0], [0, 1, 0], [0, 0, 1]), [23, 25], 1, 16, { face: ECHO.rimCold, outer: ECHO.rimCold });
      loft(b, [upright(8, 17, 17), upright(86, 27, 20)], { sides: 8, upward: FORWARD, paint: crisp(ECHO.ray) });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    const run = travelled / 1.8;
    knock(act, 'body', { lunge: 11, recoil: 8 });
    act.shift('body', 0, 2.4 * Math.sin(time * 1.5), 0).turn('body', 0.05 * pace, 0, 0);
    const tick = Math.floor(time * 7);
    const flick = Math.sin(tick * 78.233) > 0.86 || hurt > 0.2 ? 1 : 0;
    const spin = (lag: number): number => Math.sin(time * 1.2 - lag);
    const order = ['legs', 'hips', 'waist', 'chest', 'shoulders', 'head'] as const;
    order.forEach((name, index) => {
      const slip = flick * 6 * Math.sin((tick + index * 3) * 12.9);
      act.shift(name, 1.4 * spin(index * 0.8) + slip + 3.4 * pace * wave(run - index * 0.18), (index - 2) * (2.6 * spring - 1.2 * coil - 3.4 * dying), pace * (index - 2) * 2.2).turn(name, 0, 0.12 * spin(index * 0.7) + (index - 2) * (0.1 * spring + 0.25 * dying), 0);
    });
    act.turn('chest', -0.12 * coil + 0.16 * spring).turn('head', 0.1 * spin(2) + 0.15 * hurt, 0.25 * Math.sin(time * 0.5));
    for (const [hand, side] of [['L', 1], ['R', -1]] as const) {
      act.turn(`arm${hand}`, -0.1 * spin(side) - 1.15 * coil - 1.4 * spring + pace * (0.1 + 0.4 * wave(run + (side === 1 ? 0 : 0.5))), 0, side * (0.14 + 0.06 * spin(1) + 0.7 * coil));
      act.turn(`fore${hand}`, -0.28 - 0.1 * spin(1.6) - 0.35 * coil + 0.1 * spring);
    }
  },
});

