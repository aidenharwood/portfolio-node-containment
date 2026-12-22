import type { ModelBuilder, Paint, Point } from '../builder.ts';
import { barrel, decal, disc, hoop, panelAt, patch, plate, ribbon, slabLook, stencil, symbol, type Finish, type Panel } from '../hardware.ts';
import { card, clear, creature, crisp, cube, each, ease, gem, limb, loft, over, shine, strideAt, tint, wave, type Slice } from './kit.ts';

const FORWARD: Point = [0, 0, 1];
const upright = (y: number, wide: number, front: number, back = front, z = 0, x = 0): Slice => ({ at: [x, y, z], wide, up: front, down: back });
const finish = (face: Paint, top: Paint, under: Paint, side: Paint): Finish => ({ face, top, under, side });
const plated = (look: Finish) => ({ face: look.face, side: look.side, bevel: (facing: Point) => (facing[1] > 0.4 ? look.top : facing[1] < -0.4 ? look.under : look.face) });

const HULK = {
  rust: tint('#94532f'),
  rustLight: tint('#bd7a4a'),
  rustDeep: tint('#573022'),
  hull: tint('#4b6170'),
  hullLight: tint('#73909f'),
  hullDeep: tint('#2b3a45'),
  iron: tint('#33383d'),
  ironLight: tint('#5b636a'),
  ironDeep: tint('#17191c'),
  paint: tint('#c98a2e'),
  ink: tint('#d8d3c4'),
  lamp: shine('#ffd94a'),
  lampPale: shine('#fff5cf'),
  ember: shine('#ff7a2a'),
};
const RUSTED = finish(HULK.rust, HULK.rustLight, HULK.rustDeep, HULK.rustDeep);
const HULLED = finish(HULK.hull, HULK.hullLight, HULK.hullDeep, HULK.hullDeep);
const IRON = finish(HULK.iron, HULK.ironLight, HULK.ironDeep, HULK.ironDeep);

type Scrap = readonly [at: Point, size: Point, turn: Point, look: Finish];
const HEAP: readonly Scrap[] = [
  [[0, 58, 22], [40, 34, 6], [-0.12, 0.05, 0.06], HULLED],
  [[-22, 72, 18], [28, 30, 5], [0.1, -0.5, -0.22], RUSTED],
  [[24, 70, 18], [26, 26, 5], [0.05, 0.55, 0.2], RUSTED],
  [[-32, 60, -2], [5, 40, 34], [0, 0.1, 0.12], HULLED],
  [[33, 58, -4], [5, 36, 36], [0, -0.12, -0.14], IRON],
  [[4, 70, -24], [48, 40, 6], [0.14, 0.04, -0.08], RUSTED],
  [[-16, 48, -24], [28, 26, 5], [0.2, 0.3, 0.2], HULLED],
  [[0, 40, 18], [34, 12, 10], [0.3, 0, 0.05], RUSTED],
  [[14, 44, -20], [22, 18, 8], [0.1, -0.3, -0.3], IRON],
];
const ROOF: readonly Scrap[] = [
  [[-2, 92, -2], [58, 7, 44], [0.05, 0.16, 0.1], RUSTED],
  [[8, 100, 2], [38, 7, 34], [-0.08, -0.3, -0.12], HULLED],
  [[-14, 107, -4], [26, 6, 26], [0.12, 0.5, 0.24], RUSTED],
];

const pile = (b: ModelBuilder, scraps: readonly Scrap[]): void => {
  for (const [[x, y, z], size, [pitch, yaw, roll], look] of scraps) b.at({ x, y, z, pitch, yaw, roll }, () => cube(b, [0, 0, 0], size, 1.6, slabLook(look)));
};

export const rustling = creature({
  height: 1.06,
  reach: 1.2,
  bones: {
    body: [null, [0, 40, 0]],
    crown: ['body', [0, 88, 0]],
    eye: ['body', [2, 74, 26]],
    armL: ['body', [36, 82, 2]],
    foreL: ['armL', [56, 54, 6]],
    armR: ['body', [-36, 78, 2]],
    foreR: ['armR', [-54, 50, 8]],
    hook: ['foreR', [-55, 26, 20]],
    legL: ['body', [16, 36, 0]],
    shinL: ['legL', [18, 20, 4]],
    legR: ['body', [-16, 36, 0]],
    shinR: ['legR', [-18, 20, 4]],
  },
  build: (b, on) => {
    on('body', () => {
      loft(b, [upright(30, 20, 14, 16), upright(50, 28, 20, 22), upright(76, 29, 18, 21), upright(90, 18, 12, 14)], { sides: 8, upward: FORWARD, paint: crisp(HULK.ironDeep) });
      pile(b, HEAP);
      const chest = panelAt([-1, 56, 25.6], [-0.05, 0.1, 1]);
      stencil(b, chest, 'BOW', { x: 1, y: -3, cell: 1.6, lift: 0.4 }, HULK.ink);
      limb(b, [[-28, 84, 12], [-34, 66, 22], [-26, 44, 22], [-12, 34, 22]], [2, 2, 2], HULK.paint, { sides: 5 });
      limb(b, [[26, 86, -16], [40, 74, -26], [30, 50, -28]], [3.2, 3.2, 3], crisp(HULK.ironLight), { sides: 6 });
      for (const [x, y, z] of [[-12, 62, 27], [14, 66, 27], [-32, 78, 24], [12, 46, 26]] as const) gem(b, [x, y, z], [1.8, 1.8, 1.4], crisp(HULK.hullLight), 5);
      gem(b, [4, 40, 22], [3, 2, 2], HULK.ember, 5);
    });
    on('crown', () => {
      pile(b, ROOF);
      limb(b, [[14, 100, -10], [18, 120, -14], [28, 126, -12]], [3.4, 3.4, 3.4], crisp(HULK.ironLight), { sides: 6, caps: HULK.ironDeep });
      limb(b, [[-18, 108, 4], [-24, 126, 8]], [1.2, 0.8], HULK.iron, { sides: 4 });
      const roof = panelAt([8, 104, 2], [0, 1, 0], [0.3, 0, -1]);
      symbol(b, roof, 'trefoil', { cell: 2.2, lift: 0.6 }, HULK.paint);
    });
    on('eye', () => {
      barrel(b, [2, 76, 20], [2, 75, 34], [[0, 9, HULK.iron], [0.6, 12, HULK.ironLight], [0.62, 13.4, HULK.rustLight], [1, 12.4, HULK.rust]], { sides: 10, end: HULK.lamp, flat: true });
      const lens = panelAt([2, 75, 34], [0, -0.07, 1]);
      disc(b, lens, 6, 8, over(HULK.lampPale, 1));
      for (const y of [-6, 0, 6]) patch(b, lens, [0, y], [25, 1.6], over(HULK.ironDeep, 2), 1);
    });
    on('armL', () => {
      gem(b, [36, 82, 2], [9, 9, 9], crisp(HULK.ironDeep));
      b.at({ x: 46, y: 69, z: 4, roll: 0.62 }, () => {
        cube(b, [0, 0, 5], [12, 36, 3], 0.6, slabLook(HULLED));
        cube(b, [0, 0, -5], [12, 36, 3], 0.6, slabLook(HULLED));
        cube(b, [0, 0, 0], [4, 36, 8], 0, slabLook(IRON));
      });
      b.at({ x: 42, y: 88, z: 2, roll: -0.5 }, () => cube(b, [0, 0, 0], [24, 6, 28], 1.6, slabLook(RUSTED)));
    });
    on('foreL', () => {
      gem(b, [56, 54, 6], [7, 7, 7], crisp(HULK.iron));
      limb(b, [[56, 54, 6], [58, 32, 14]], [5, 6], crisp(HULK.ironLight), { sides: 6 });
      b.at({ x: 58, y: 20, z: 17, pitch: -0.25 }, () => {
        cube(b, [0, 0, 0], [24, 22, 24], 3, slabLook(RUSTED));
        patch(b, panelAt([0, 0, 12], [0, 0, 1]), [0, 0], [16, 5], HULK.paint, 0.6);
      });
    });
    on('armR', () => {
      gem(b, [-36, 78, 2], [8, 8, 8], crisp(HULK.ironDeep));
      limb(b, [[-36, 78, 2], [-54, 50, 8]], [5.6, 5], crisp(HULK.rust), { sides: 6 });
      b.at({ x: -42, y: 84, z: 2, roll: 0.45 }, () => cube(b, [0, 0, 0], [20, 5, 24], 1.4, slabLook(HULLED)));
    });
    on('foreR', () => {
      gem(b, [-54, 50, 8], [6.6, 6.6, 6.6], crisp(HULK.iron));
      limb(b, [[-54, 50, 8], [-55, 28, 20]], [4.6, 4], crisp(HULK.ironLight), { sides: 6 });
      cube(b, [-55, 27, 20], [10, 8, 10], 1.6, slabLook(IRON));
    });
    on('hook', () => {
      limb(b, [[-55, 24, 20], [-55, 14, 20], [-55, 7, 24], [-55, 5, 32], [-55, 11, 37], [-55, 17, 35]], [2.6, 2.8, 3, 2.8, 2, 0.6], crisp(HULK.paint), { sides: 5 });
    });
    b.mirror((side) => {
      on(side === 1 ? 'legL' : 'legR', () => limb(b, [[16, 40, 0], [18, 20, 4]], [9, 8], crisp(HULK.ironDeep), { sides: 6 }));
      on(side === 1 ? 'shinL' : 'shinR', () => {
        barrel(b, [18, 22, 4], [18, 0, 5], [[0, 9, HULK.ironLight], [0.12, 11, HULK.rust], [0.45, 11, HULK.rustLight], [0.55, 11, HULK.rustDeep], [0.9, 12, HULK.ironDeep], [1, 12, HULK.ironDeep]], { sides: 8, start: HULK.ironLight, end: HULK.ironDeep, flat: true });
        cube(b, [18, 4, 15], [18, 8, 10], 2, slabLook(side === 1 ? HULLED : IRON));
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.2)];
    const run = travelled / 1.1;
    const jolt = Math.abs(wave(run));
    act.shift('body', 0, pace * 3 * jolt - 3 * spring - 24 * fallen, 12 * spring - 5 * hurt).turn('body', 0.08 * pace + 0.2 * spring - 0.14 * coil - 0.12 * hurt, 0.25 * coil - 0.3 * spring, pace * 0.12 * wave(run) + 0.02 * Math.sin(time * 1.3) + 0.24 * fallen);
    act.shift('crown', 0, pace * 2.4 * Math.abs(wave(run - 0.12)) + 3 * hurt - 6 * fallen, 0).turn('crown', 0.03 * Math.sin(time * 1.8) + 0.1 * spring, 0.06 * Math.sin(time * 0.7) + 0.4 * fallen, -pace * 0.1 * wave(run - 0.1) - 0.12 * hurt - 0.3 * fallen);
    act.turn('eye', 0.12 * Math.sin(time * 0.9) + 0.3 * fallen, 0.4 * Math.sin(time * 0.6) * (1 - pace) * (1 - coil));
    act.turn('armL', -0.1 + 0.4 * pace * wave(run) - 1.7 * coil - 0.5 * spring + 0.3 * fallen, 0, 0.08 + 0.35 * coil).turn('foreL', -0.15 - 0.3 * pace - 0.5 * coil + 0.2 * spring);
    act.turn('armR', -0.05 - 0.4 * pace * wave(run) - 0.4 * spring + 0.3 * fallen, 0, -0.08 - 0.2 * coil).turn('foreR', -0.2 - 0.2 * pace - 0.2 * coil);
    act.turn('hook', 0.25 * Math.sin(time * 2.1) + 0.4 * pace * wave(run - 0.2), 0, 0.15 * Math.sin(time * 1.6));
    for (const [leg, shin, lead] of [['legL', 'shinL', 0], ['legR', 'shinR', 0.5]] as const) {
      const step = strideAt(run + lead, 0.55, 1, 1);
      act.turn(leg, -pace * 0.85 * step.forward - 0.35 * pace * step.lift - 0.7 * fallen).turn(shin, pace * 0.7 * step.lift + pace * 0.4 * step.forward + 0.9 * fallen);
    }
  },
});

const DOOR = {
  steel: tint('#6b3436'),
  steelLight: tint('#935053'),
  steelDeep: tint('#3f1f24'),
  frame: tint('#3a3240'),
  frameLight: tint('#5f5568'),
  frameDeep: tint('#1d1922'),
  white: tint('#d0cfca'),
  whiteLight: tint('#ecebe5'),
  whiteDeep: tint('#8f8d8c'),
  amber: tint('#dc8120'),
  ink: tint('#231c2c'),
  slot: shine('#ff4334'),
  slotPale: shine('#ffb8a0'),
  limb: tint('#4c262b'),
  limbLight: tint('#6f3a40'),
  bolt: tint('#a9a7a4'),
};
const DOORED = finish(DOOR.steel, DOOR.steelLight, DOOR.steelDeep, DOOR.steelDeep);
const FRAMED = finish(DOOR.frame, DOOR.frameLight, DOOR.frameDeep, DOOR.frameDeep);
const PALED = finish(DOOR.white, DOOR.whiteLight, DOOR.whiteDeep, DOOR.whiteDeep);

const taped = (b: ModelBuilder, panel: Panel, [wide, tall]: readonly [number, number], count: number, light: Paint, dark: Paint, lift = 0.6): void => {
  patch(b, panel, [0, 0], [wide, tall], over(dark, 1), lift);
  const pitch = wide / count;
  for (let index = 0; index < count; index++) {
    const left = -wide / 2 + index * pitch;
    decal(b, panel, [[left, -tall / 2], [left + pitch * 0.5, -tall / 2], [left + pitch, tall / 2], [left + pitch * 0.5, tall / 2]], over(light, 2), lift);
  }
};

export const cellBreaker = creature({
  height: 1.36,
  reach: 1.5,
  bones: {
    body: [null, [0, 58, 0]],
    armL: ['body', [54, 136, 0]],
    foreL: ['armL', [70, 96, 4]],
    fistL: ['foreL', [74, 60, 14]],
    armR: ['body', [-54, 136, 0]],
    foreR: ['armR', [-70, 96, 4]],
    fistR: ['foreR', [-74, 60, 14]],
    wheel: ['body', [0, 90, 16]],
    thighL: ['body', [22, 58, 0]],
    shinL: ['thighL', [24, 32, 6]],
    footL: ['shinL', [25, 10, -2]],
    thighR: ['body', [-22, 58, 0]],
    shinR: ['thighR', [-24, 32, 6]],
    footR: ['shinR', [-25, 10, -2]],
  },
  build: (b, on) => {
    on('body', () => {
      cube(b, [0, 107, -3], [100, 118, 22], 4, slabLook(FRAMED));
      const leaf: readonly Point[] = [[-40, 56, 7], [40, 56, 7], [42, 62, 7], [42, 146, 7], [-42, 146, 7], [-42, 62, 7]];
      plate(b, { outline: leaf, lift: [0, 0, 7], bevel: 3 }, plated(DOORED));
      plate(b, { outline: [[-33, 62, 14], [33, 62, 14], [33, 112, 14], [-33, 112, 14]], lift: [0, 0, 2], bevel: 1 }, { face: DOOR.steelDeep, side: DOOR.steelLight });
      const front = panelAt([0, 0, 14], FORWARD);
      cube(b, [0, 128, 15], [52, 16, 6], 2, slabLook(FRAMED));
      patch(b, { ...front, centre: [0, 128, 18] }, [0, 0], [42, 6], over(DOOR.slot, 1), 0.6);
      for (const x of [-11, 11]) patch(b, { ...front, centre: [x, 128, 18] }, [0, 0], [7, 3], over(DOOR.slotPale, 2), 0.6);
      cube(b, [0, 160, 0], [108, 15, 30], 3, slabLook(finish(DOOR.amber, DOOR.amber, DOOR.frameDeep, DOOR.frame)));
      taped(b, panelAt([0, 160, 15], FORWARD), [98, 11], 7, DOOR.amber, DOOR.ink);
      taped(b, panelAt([0, 167.6, 0], [0, 1, 0], [0, 0, -1]), [98, 22], 7, DOOR.amber, DOOR.ink);
      b.mirror((side) => {
        for (const y of [72, 104, 138]) {
          if (side === 1) barrel(b, [45, y - 6, 12], [45, y + 6, 12], [[0, 4.6, DOOR.bolt], [1, 4.6, DOOR.bolt]], { sides: 7, start: DOOR.bolt, end: DOOR.bolt, flat: true });
          else cube(b, [45, y, 13], [9, 7, 8], 1.4, slabLook(PALED));
        }
        cube(b, [44, 176, 0], [14, 14, 18], 3, slabLook(PALED));
        patch(b, panelAt([44, 176, 9], FORWARD), [0, 0], [8, 7], DOOR.slot, 0.6);
        cube(b, [30, 107, -18], [26, 84, 10], 3, slabLook(DOORED));
      });
      stencil(b, panelAt([0, 70, 16], FORWARD), 'CELL-31', { cell: 1.7, lift: 0.4 }, DOOR.whiteLight);
      stencil(b, panelAt([0, 116, -14], [0, 0, -1]), '31', { cell: 3, lift: 0.6 }, DOOR.whiteDeep);
      cube(b, [0, 52, 0], [64, 14, 22], 3, slabLook(FRAMED));
    });
    on('wheel', () => {
      const hub = panelAt([0, 92, 17], FORWARD);
      hoop(b, hub, [9, 13], 4, 10, { face: DOOR.whiteLight, outer: DOOR.white, inner: DOOR.whiteDeep });
      for (let spoke = 0; spoke < 3; spoke++) {
        const turn = (spoke / 3) * Math.PI;
        limb(b, [[Math.cos(turn) * 11, 92 + Math.sin(turn) * 11, 19], [-Math.cos(turn) * 11, 92 - Math.sin(turn) * 11, 19]], [1.6, 1.6], DOOR.white, { sides: 4 });
      }
      gem(b, [0, 92, 20], [4, 4, 3], crisp(DOOR.amber), 6);
    });
    b.mirror((side) => {
      const [arm, fore, fist, thigh, shin, foot] = side === 1 ? (['armL', 'foreL', 'fistL', 'thighL', 'shinL', 'footL'] as const) : (['armR', 'foreR', 'fistR', 'thighR', 'shinR', 'footR'] as const);
      on(arm, () => {
        gem(b, [56, 136, 0], [15, 15, 14], crisp(DOOR.frame), 7);
        limb(b, [[56, 136, 0], [70, 96, 4]], [13, 11], (segment) => crisp(segment ? DOOR.limb : DOOR.limbLight), { sides: 6 });
        plate(b, { outline: [[52, 150, 15], [70, 146, 13], [82, 126, 10], [82, 126, -10], [70, 146, -13], [52, 150, -15]], lift: [6, 9, 0], bevel: 3 }, plated(DOORED));
      });
      on(fore, () => {
        gem(b, [70, 96, 4], [11, 11, 11], crisp(DOOR.frameDeep), 6);
        limb(b, [[70, 96, 4], [74, 58, 14]], [13, 15], crisp(DOOR.limbLight), { sides: 6 });
        cube(b, [78, 78, 10], [22, 24, 26], 4, slabLook(FRAMED));
        patch(b, panelAt([89, 78, 10], [1, 0, 0]), [0, 0], [16, 4], DOOR.slot, 0.6);
      });
      on(fist, () => {
        cube(b, [74, 46, 17], [27, 25, 28], 5, slabLook(PALED));
        for (const x of [65, 74, 83]) cube(b, [x, 42, 32], [7.4, 17, 8], 2, slabLook(PALED));
        cube(b, [59, 46, 22], [8, 12, 15], 2, slabLook(PALED));
      });
      on(thigh, () => limb(b, [[22, 58, 0], [24, 32, 6]], [14, 12], crisp(DOOR.limb), { sides: 6 }));
      on(shin, () => {
        limb(b, [[24, 32, 6], [25, 10, -2]], [12, 11], crisp(DOOR.limbLight), { sides: 6 });
        cube(b, [24, 28, 15], [20, 20, 7], 2.4, slabLook(FRAMED));
      });
      on(foot, () => cube(b, [26, 7, 4], [30, 14, 40], 4, slabLook(FRAMED)));
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.1)];
    const run = travelled / 1.45;
    const sunk = pace * 4 * Math.abs(wave(run)) + 7 * spring + 3 * coil;
    act.shift('body', 0, -sunk + 1.2 * Math.sin(time * 1.5) - 40 * fallen, 18 * spring - 5 * hurt).turn('body', 0.1 * pace + 0.22 * spring - 0.12 * coil - 0.08 * hurt + 0.75 * fallen, pace * 0.1 * wave(run), pace * 0.07 * wave(run) + 0.02 * Math.sin(time * 0.9));
    act.turn('wheel', 0, 0, 0.2 * Math.sin(time * 0.7) + 2.6 * spring + 1.2 * coil);
    for (const [hand, side] of [['L', 1], ['R', -1]] as const) {
      const beat = wave(run + (side === 1 ? 0 : 0.5));
      act.turn(`arm${hand}`, 0.05 * Math.sin(time * 1.5 + side) + 0.5 * pace * beat - 2.1 * coil - 0.95 * spring - 0.4 * fallen, 0, side * (0.06 + 0.24 * coil - 0.12 * spring));
      act.turn(`fore${hand}`, -0.15 - 0.35 * pace - 0.7 * coil + 0.1 * spring, -side * 0.35 * spring).turn(`fist${hand}`, 0.2 * coil - 0.3 * spring);
    }
    for (const [joints, lead] of [[['thighL', 'shinL', 'footL'], 0], [['thighR', 'shinR', 'footR'], 0.5]] as const) {
      const step = strideAt(run + lead, 0.54, 58, 13);
      act.leg(joints, pace * step.forward + spring * (lead ? -12 : 14) - 16 * fallen, pace * step.lift + fallen * 4);
    }
  },
});

const POLE = {
  pole: tint('#7d868e'),
  poleLight: tint('#a9b2b9'),
  poleDeep: tint('#474f57'),
  clamp: tint('#dd7a2a'),
  clampDeep: tint('#8a4715'),
  white: tint('#d9dbd8'),
  whiteLight: tint('#f0f1ee'),
  whiteDeep: tint('#93979a'),
  board: tint('#7a5a3a'),
  boardDeep: tint('#4a3623'),
  ink: tint('#1f2328'),
  tape: tint('#e08423'),
  dark: tint('#262b31'),
  darkDeep: tint('#121518'),
  eye: shine('#ff3528'),
  eyePale: shine('#ffc2a8'),
  strip: shine('#5fe9ff'),
};
const TABLE = finish(POLE.white, POLE.whiteLight, POLE.whiteDeep, POLE.whiteDeep);
const SCAFFOLD = finish(POLE.dark, POLE.poleDeep, POLE.darkDeep, POLE.darkDeep);

const STILTS = ['fl', 'fr', 'bl', 'br'] as const;
type Stilt = (typeof STILTS)[number];
const stiltAt = (name: string, [x, y, z]: Point): Point => [name[1] === 'l' ? x : -x, y, name.startsWith('f') ? z : -z];
const STREAMERS = ['streamA', 'streamB', 'streamC'] as const;

export const cordonStalker = creature({
  height: 2.42,
  reach: 2,
  accent: 0xff3528,
  muzzle: ['head', [0, 284, 66]],
  bones: {
    body: [null, [0, 216, 0]],
    neck: ['body', [0, 228, 34]],
    head: ['neck', [0, 276, 50]],
    ...each(STREAMERS, (_, index) => ['body', [[34, -34, 0][index]!, 206, [-8, 12, -46][index]!]] as const),
    ...each(STILTS, (name) => ['body', stiltAt(name, [28, 212, 32])] as const),
    ...each(STILTS.map((name) => `${name}Knee` as const), (name) => [name.slice(0, 2) as Stilt, stiltAt(name, [38, 116, 48])] as const),
    ...each(STILTS.map((name) => `${name}Foot` as const), (name) => [`${name.slice(0, 2)}Knee` as `${Stilt}Knee`, stiltAt(name, [46, 8, 42])] as const),
  },
  build: (b, on) => {
    on('body', () => {
      cube(b, [0, 218, 0], [64, 20, 88], 4, slabLook(TABLE));
      cube(b, [0, 206, 0], [50, 10, 72], 2, slabLook(SCAFFOLD));
      taped(b, panelAt([0, 228, 0], [0, 1, 0], [0, 0, -1]), [54, 76], 5, POLE.tape, POLE.ink);
      b.mirror(() => {
        taped(b, panelAt([32, 218, 0], [1, 0, 0]), [76, 11], 7, POLE.tape, POLE.ink);
        patch(b, panelAt([25, 206, 0], [1, 0, 0]), [0, 0], [60, 3], POLE.strip, 0.6);
      });
      patch(b, panelAt([0, 218, 44], FORWARD), [0, 0], [44, 5], POLE.strip, 0.6);
      cube(b, [0, 234, -26], [30, 10, 24], 2.4, slabLook(SCAFFOLD));
      gem(b, [0, 243, -26], [5, 6, 5], POLE.eye, 7);
    });
    on('neck', () => {
      for (const x of [-7, 7]) limb(b, [[x, 224, 32], [x * 0.7, 278, 50]], [3, 2.6], crisp(POLE.poleLight), { sides: 5 });
      for (const share of [0.3, 0.6]) limb(b, [[-8, 224 + 54 * share, 32 + 18 * share], [8, 224 + 54 * share, 32 + 18 * share]], [2, 2], crisp(POLE.clamp), { sides: 4 });
      limb(b, [[4, 226, 28], [12, 250, 30], [3, 276, 44]], [1.4, 1.4], POLE.darkDeep, { sides: 4 });
    });
    on('head', () => {
      b.at({ x: 0, y: 284, z: 52, pitch: 0.12 }, () => {
        cube(b, [0, 0, 0], [40, 50, 5], 1.6, slabLook(finish(POLE.board, POLE.board, POLE.boardDeep, POLE.boardDeep)));
        cube(b, [0, -2, 3.4], [33, 40, 2], 0.4, slabLook(finish(POLE.whiteLight, POLE.whiteLight, POLE.white, POLE.white)));
        cube(b, [0, 23, 4], [22, 8, 7], 1.6, slabLook(finish(POLE.pole, POLE.poleLight, POLE.poleDeep, POLE.poleDeep)));
        const sheet = panelAt([0, 0, 4.4], FORWARD);
        for (const [x, y, wide] of [[-3, 13, 22], [-6, -13, 16], [-2, -18, 24]] as const) patch(b, sheet, [x, y], [wide, 2], over(POLE.ink, 1), 0.6);
        for (const y of [13, -13, -18]) patch(b, sheet, [12, y], [3, 3], over(y === 13 ? POLE.eye : POLE.ink, 2), 0.6);
        barrel(b, [0, 0, 3], [0, 0, 12], [[0, 10.6, POLE.dark], [0.6, 11.4, POLE.pole], [1, 9.4, POLE.dark]], { sides: 10, end: POLE.eye, flat: true });
        disc(b, panelAt([0, 0, 12], FORWARD), 4, 8, over(POLE.eyePale, 1));
        cube(b, [0, 0, -7], [20, 22, 10], 2, slabLook(SCAFFOLD));
      });
    });
    STREAMERS.forEach((name, index) => on(name, () => {
      const [x, z] = [[34, -34, 0][index]!, [-8, 12, -46][index]!];
      const drop = [66, 44, 58][index]!;
      const across: Point = index === 2 ? [1, 0, 0] : [0, 0, 1];
      const outward: Point = index === 2 ? [0, 0, -1] : [Math.sign(x), 0, 0];
      const links = 6;
      for (let link = 0; link < links; link++) {
        const at = (share: number, way: number): Point => [x + across[0] * way * 4 + outward[0] * Math.sin(share * 5) * 2, 208 - drop * share, z + across[2] * way * 4 + outward[2] * Math.sin(share * 5) * 2];
        const [from, to] = [link / links, (link + 1) / links];
        card(b, [at(from, -1), at(from, 1), at(to, 1), at(to, -1)], outward, link % 2 ? POLE.ink : POLE.tape);
      }
    }));
    for (const name of STILTS) {
      const [hip, knee, foot] = [stiltAt(name, [28, 212, 32]), stiltAt(name, [38, 116, 48]), stiltAt(name, [46, 8, 42])];
      on(name, () => {
        limb(b, [hip, knee], [4.4, 4], crisp(POLE.pole), { sides: 6 });
        cube(b, [hip[0], hip[1] - 2, hip[2]], [15, 13, 15], 2.6, slabLook(finish(POLE.clamp, POLE.clamp, POLE.clampDeep, POLE.clampDeep)));
      });
      on(`${name}Knee`, () => {
        cube(b, knee, [13, 14, 13], 2.4, slabLook(finish(POLE.clamp, POLE.clamp, POLE.clampDeep, POLE.clampDeep)));
        limb(b, [knee, [foot[0], 8, foot[2]]], [3.8, 3.4], crisp(POLE.poleLight), { sides: 6 });
        const low: Point = [(knee[0] + foot[0] * 2) / 3, 46, (knee[2] + foot[2] * 2) / 3];
        limb(b, [[low[0], low[1] + 9, low[2]], [low[0], low[1] - 9, low[2]]], [4.8, 4.8], crisp(POLE.tape), { sides: 6, caps: POLE.clampDeep });
      });
      on(`${name}Foot`, () => {
        barrel(b, [foot[0], 12, foot[2]], [foot[0], 0, foot[2]], [[0, 5, POLE.clamp], [0.5, 6, POLE.clamp], [0.55, 10, POLE.dark], [1, 11, POLE.dark]], { sides: 8, end: POLE.darkDeep, flat: true });
      });
    }
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.1)];
    const run = travelled / 2.4;
    const still = 1 - pace;
    const sunk = pace * 6 * Math.abs(wave(run)) + 16 * spring + 6 * coil + 3 * Math.sin(time * 1.1) * still + 120 * fallen;
    act.shift('body', 0, -sunk, 16 * spring - 9 * hurt).turn('body', 0.04 * wave(run) * pace + 0.12 * spring - 0.08 * coil - 0.07 * hurt, pace * 0.05 * wave(run), 0.03 * Math.sin(time * 0.8) * still + 0.16 * fallen);
    act.turn('neck', 0.1 * pace + 0.04 * Math.sin(time * 1.1) + 0.85 * spring - 0.5 * coil - 0.3 * hurt + 0.7 * fallen, still * 0.3 * Math.sin(time * 0.5));
    act.turn('head', -0.06 + 0.07 * Math.sin(time * 0.9) - 0.35 * spring + 0.4 * coil + 0.3 * hurt, still * 0.35 * Math.sign(Math.sin(time * 0.7)) * Math.min(1, Math.abs(Math.sin(time * 0.7)) * 3), still * 0.2 * Math.sin(time * 0.43));
    STREAMERS.forEach((name, index) => act.turn(name, 0.35 * pace + 0.12 * Math.sin(time * 1.9 + index * 1.7), 0, 0.12 * Math.sin(time * 1.6 + index * 2.3)));
    STILTS.forEach((name, index) => {
      const lead = [0, 0.5, 0.75, 0.25][index]!;
      const step = strideAt(run + lead, 0.62, 118, 30);
      const front = name.startsWith('f');
      const stab = spring * (name === 'fr' ? 60 : 0) - coil * (name === 'fr' ? 26 : 0);
      act.leg([name, `${name}Knee`, `${name}Foot`], pace * step.forward + stab + (front ? 34 : -34) * fallen, pace * step.lift + (name === 'fr' ? 60 * coil + 14 * spring : 0));
    });
  },
});

const WARD = {
  glass: tint('#1b2636'),
  glassLight: tint('#34506c'),
  glassDeep: tint('#0c121c'),
  sheen: tint('#4f7ea0'),
  pane: clear('#2f6f9c', 0.55),
  seam: shine('#2fd4ff'),
  seamPale: shine('#c8f6ff'),
  violet: tint('#5b4f9c'),
  violetLight: tint('#8a7cd0'),
  violetDeep: tint('#332b60'),
  crown: shine('#ff5cf0'),
  key: tint('#b3262c'),
  keyLight: tint('#e2524c'),
  keyDeep: tint('#651418'),
  keyGlow: shine('#ff6a4a'),
  gold: tint('#c89a3a'),
};
const DARKGLASS = finish(WARD.glass, WARD.glassLight, WARD.glassDeep, WARD.glassDeep);
const VIOLET = finish(WARD.violet, WARD.violetLight, WARD.violetDeep, WARD.violetDeep);
const KEYED = finish(WARD.key, WARD.keyLight, WARD.keyDeep, WARD.keyDeep);
const ROBE = ['robe0', 'robe1', 'robe2', 'robe3', 'robe4'] as const;
const ROBE_TIERS: readonly (readonly [low: number, high: number, wide: number, deep: number])[] = [[160, 198, 58, 40], [122, 158, 68, 48], [86, 120, 78, 56], [50, 84, 88, 64], [5, 48, 98, 72]];

const facets = (light: Paint, mid: Paint, deep: Paint) => (_: number, sector: number, side: number): Paint => crisp(sector === 0 ? light : side % 2 ? mid : deep);

export const warden = creature({
  height: 4.2,
  reach: 3.4,
  accent: 0x20a8ef,
  muzzle: ['head', [0, 438, 44]],
  bones: {
    body: [null, [0, 200, 0]],
    chest: ['body', [0, 262, 0]],
    head: ['chest', [0, 398, 6]],
    crown: ['head', [0, 470, 0]],
    armL: ['chest', [104, 366, 0]],
    foreL: ['armL', [140, 262, 8]],
    handL: ['foreL', [146, 178, 34]],
    armR: ['chest', [-104, 366, 0]],
    foreR: ['armR', [-140, 262, 8]],
    handR: ['foreR', [-146, 178, 34]],
    robe0: ['body', [0, 200, 0]],
    robe1: ['robe0', [0, 158, 0]],
    robe2: ['robe1', [0, 118, 0]],
    robe3: ['robe2', [0, 80, 0]],
    robe4: ['robe3', [0, 42, 0]],
  },
  build: (b, on) => {
    const tier = (low: number, high: number, wide: number, deep: number, shrink = 0.9): void => {
      loft(b, [upright(low, wide, deep), upright(low + 5, wide, deep), upright(high, wide * shrink, deep * shrink)], { sides: 10, upward: FORWARD, square: 0.86, start: WARD.glassDeep, end: WARD.glassLight, paint: (band, sector, side) => (band === 0 ? (sector < 3 ? WARD.seam : crisp(WARD.glassDeep)) : facets(WARD.sheen, WARD.glass, WARD.glassLight)(band, sector, side)) });
    };
    ROBE.forEach((name, index) => on(name, () => {
      const [low, high, wide, deep] = ROBE_TIERS[index]!;
      tier(low, high, wide, deep);
      patch(b, panelAt([0, (low + high) / 2, deep * 0.985], FORWARD), [0, 0], [6, 18], WARD.seamPale, 1);
      b.mirror(() => patch(b, panelAt([wide * 0.52, (low + high) / 2 + 2, deep * 0.94], [0.32, 0, 1]), [0, 0], [index % 2 ? 22 : 12, 4], WARD.seam, 1));
    }));
    on('body', () => {
      loft(b, [upright(192, 34, 26), upright(230, 32, 25), upright(266, 42, 30)], { sides: 8, upward: FORWARD, paint: crisp(WARD.glassDeep) });
      for (const y of [206, 220, 234, 248]) hoop(b, panelAt([0, y, 0], [0, 1, 0], [0, 0, 1]), [30, 36], 5, 10, { face: WARD.glassLight, outer: y % 28 === 10 ? WARD.seam : WARD.violet, back: WARD.glassDeep });
    });
    on('chest', () => {
      loft(b, [upright(262, 46, 32), upright(300, 66, 42), upright(350, 86, 46, 44), upright(378, 78, 38, 40), upright(396, 34, 26, 28)], { sides: 10, upward: FORWARD, square: 0.88, end: WARD.glassLight, paint: facets(WARD.sheen, WARD.glass, WARD.glassLight) });
      const heart: readonly Point[] = [[0, 286, 42], [16, 318, 46], [16, 350, 48], [0, 372, 44], [-16, 350, 48], [-16, 318, 46]];
      plate(b, { outline: heart, lift: [0, 0, 8], bevel: 4 }, { face: WARD.seam, side: WARD.glassDeep, bevel: WARD.violetLight });
      symbol(b, panelAt([0, 332, 56], FORWARD), 'eye', { cell: 3, lift: 1 }, WARD.glassDeep);
      b.mirror(() => {
        for (const [y, reach] of [[300, 50], [318, 60], [336, 66]] as const) limb(b, [[20, y, 48], [reach, y + 10, 34], [reach + 12, y + 14, 4]], [3, 2.6, 2], WARD.seam, { sides: 4 });
        plate(b, { outline: [[20, 356, 48], [70, 360, 38], [78, 380, 24], [34, 392, 26]], lift: [2, 6, 9], bevel: 4 }, plated(VIOLET));
        plate(b, { outline: [[8, 300, -44], [52, 306, -40], [66, 366, -36], [8, 384, -40]], lift: [0, 2, -10], bevel: 4 }, plated(DARKGLASS));
      });
      patch(b, panelAt([0, 338, -50], [0, 0, -1]), [0, 0], [8, 76], WARD.seam, 1);
    });
    on('head', () => {
      limb(b, [[0, 388, 2], [0, 410, 6]], [22, 18], crisp(WARD.glassDeep), { sides: 8 });
      loft(b, [upright(404, 22, 24, 20, 6), upright(424, 30, 32, 26, 4), upright(456, 30, 30, 27, 2), upright(478, 20, 18, 20, 0)], { sides: 8, turn: 0.5, upward: FORWARD, end: WARD.glassLight, start: WARD.glassDeep, paint: facets(WARD.glassLight, WARD.glass, WARD.glassLight) });
      plate(b, { outline: [[-25, 430, 32], [25, 430, 32], [27, 448, 31], [-27, 448, 31]], lift: [0, 0, 7], bevel: 2 }, { face: WARD.glassDeep, side: WARD.violet });
      const visor = panelAt([0, 439, 39], FORWARD);
      patch(b, visor, [0, 0], [42, 7], over(WARD.seam, 1), 1);
      for (const x of [-12, 12]) patch(b, visor, [x, 0], [8, 4], over(WARD.seamPale, 2), 1);
      b.mirror(() => plate(b, { outline: [[30, 412, 16], [32, 452, 14], [30, 452, -16], [28, 412, -14]], lift: [8, 0, 0], bevel: 3 }, plated(VIOLET)));
    });
    on('crown', () => {
      hoop(b, panelAt([0, 478, 0], [0, 1, 0], [0, 0, 1]), [26, 33], 7, 12, { face: WARD.violetLight, outer: WARD.violet, inner: WARD.crown, back: WARD.violetDeep });
      for (let point = 0; point < 6; point++) {
        const turn = (point / 6) * Math.PI * 2;
        const [x, z] = [Math.sin(turn) * 30, Math.cos(turn) * 30];
        const tall = point % 3 === 0 ? 46 : 28;
        limb(b, [[x, 482, z], [x * 1.12, 482 + tall * 0.6, z * 1.12], [x * 1.06, 482 + tall, z * 1.06]], [4.4, 3, 0.6], point % 2 ? WARD.crown : WARD.seam, { sides: 4 });
      }
    });
    b.mirror((side) => {
      const [arm, fore, hand] = side === 1 ? (['armL', 'foreL', 'handL'] as const) : (['armR', 'foreR', 'handR'] as const);
      on(arm, () => {
        gem(b, [104, 366, 0], [26, 26, 26], crisp(WARD.glassDeep), 7);
        cube(b, [122, 378, 0], [58, 44, 66], 10, slabLook(VIOLET));
        ribbon(b, panelAt([122, 400, 0], [0, 1, 0], [0, 0, -1]), [[-20, -24], [20, -24], [20, 24], [-20, 24]], 5, WARD.seam, { closed: true, lift: 1 });
        patch(b, panelAt([151, 378, 0], [1, 0, 0]), [0, 0], [40, 7], WARD.seam, 1);
        limb(b, [[116, 356, 0], [140, 262, 8]], [23, 18], crisp(WARD.glass), { sides: 6 });
        for (const share of [0.35, 0.6]) hoop(b, panelAt([116 + 24 * share, 356 - 94 * share, 8 * share], [0.25, -1, 0.08], [0, 0, 1]), [18, 26 - share * 5], 6, 8, { face: WARD.glassLight, outer: share < 0.5 ? WARD.seam : WARD.violet, back: WARD.glassDeep });
      });
      on(fore, () => {
        gem(b, [140, 262, 8], [20, 20, 20], crisp(WARD.violet), 7);
        loft(b, [{ at: [140, 252, 10], wide: 20, up: 20 }, { at: [143, 220, 18], wide: 27, up: 27 }, { at: [146, 188, 30], wide: 23, up: 23 }], { sides: 6, upward: FORWARD, start: WARD.glassLight, end: WARD.glassDeep, paint: facets(WARD.sheen, WARD.glass, WARD.glassLight) });
        patch(b, panelAt([170, 218, 20], [1, 0, 0.1]), [0, 0], [26, 6], WARD.seam, 1);
        hoop(b, panelAt([146, 188, 30], [0.05, -1, 0.35], [0, 0, 1]), [18, 28], 7, 8, { face: WARD.glassDeep, outer: WARD.seam, back: WARD.glassLight });
      });
      on(hand, () => {
        cube(b, [147, 168, 36], [32, 26, 30], 6, slabLook(DARKGLASS));
        for (const x of [136, 147, 158]) limb(b, [[x, 160, 46], [x, 146, 50], [x, 136, 42]], [5.4, 4.6, 2.4], crisp(WARD.glassLight), { sides: 5 });
        limb(b, [[130, 168, 40], [124, 156, 50], [130, 146, 54]], [5.4, 4.6, 2.4], crisp(WARD.glassLight), { sides: 5 });
      });
      if (side === -1) on(hand, () => {
        const shaft = (z: number): Point => [147, 150, z];
        barrel(b, shaft(-34), shaft(150), [[0, 8, WARD.keyDeep], [0.06, 9, WARD.key], [0.3, 9, WARD.gold], [0.36, 9, WARD.key], [0.94, 8, WARD.keyLight], [1, 6, WARD.keyLight]], { sides: 6, start: WARD.keyDeep, end: WARD.keyGlow, flat: true });
        hoop(b, panelAt([143, 150, -62], [1, 0, 0]), [18, 32], 9, 8, { face: WARD.key, outer: WARD.keyLight, inner: WARD.keyGlow, back: WARD.keyDeep });
        for (const [z, drop] of [[136, 44], [116, 28], [98, 40]] as const) cube(b, [147, 150 - drop / 2, z], [9, drop, 13], 2, slabLook(KEYED));
        patch(b, panelAt([147, 160, 50], [0, 1, 0], [0, 0, 1]), [0, 0], [4, 120], WARD.keyGlow, 0);
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, hurt, dying } = act;
    const [spring, coil, fallen] = [Math.max(0, strike), Math.max(0, -strike * 4), ease(dying * 1.1)];
    const run = travelled / 3;
    const breath = Math.sin(time * 1.1);
    act.shift('body', 0, 3 * breath * (1 - dying) + pace * 6 * Math.abs(wave(run)) - 150 * fallen, 26 * spring - 12 * hurt).turn('body', 0.02 * pace, 0.06 * pace * wave(run), 0.02 * pace * wave(run));
    act.turn('chest', 0.03 * breath + 0.24 * spring - 0.18 * coil - 0.14 * hurt + 0.5 * fallen, 0.06 * Math.sin(time * 0.6) - 0.45 * coil + 0.4 * spring, 0);
    act.turn('head', 0.1 + 0.04 * breath - 0.1 * spring + 0.18 * hurt + 0.35 * fallen, 0.28 * Math.sin(time * 0.45) * (1 - coil), 0.04 * Math.sin(time * 0.7));
    act.shift('crown', 0, 6 + 3 * Math.sin(time * 1.4) + 14 * spring - 6 * fallen, 0).turn('crown', 0, time * 0.4 + 1.6 * spring, 0);
    ROBE.forEach((name, index) => act.shift(name, 0, 27 * fallen, 0).turn(name, 0.02 * Math.sin(time * 1.1 - index * 0.7) + 0.022 * pace * (1 + 0.6 * wave(run - index * 0.12)), 0.05 * Math.sin(time * 0.8 - index * 0.8), 0.014 * Math.sin(time * 0.9 - index * 0.8) + 0.02 * pace * wave(run - index * 0.14)));
    act.turn('armR', 0.05 * breath - 0.3 * pace * wave(run) - 1.75 * coil - 0.85 * spring, 0, -0.06 - 0.3 * coil).turn('foreR', -0.25 - 0.55 * coil + 0.1 * spring).turn('handR', 0.05 + 0.3 * coil - 0.1 * spring);
    act.turn('armL', -0.05 * breath + 0.3 * pace * wave(run) + 0.3 * coil - 0.35 * spring, 0, 0.08 + 0.35 * coil).turn('foreL', -0.3 - 0.15 * breath - 0.4 * coil).turn('handL', -0.1);
  },
});
