import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, decal, disc, panelAt, patch, plate, slabLook, stencil } from '../kit/hardware.ts';
import { card, clear, creature, crisp, cube, each, ease, FULL, gem, knock, limb, loft, shine, spike, tint, turning, wave } from './kit.ts';
import { finishOf, plated } from './plates.ts';
import { crawl, crawlBones, CRAWL_LEGS, crawlPoints, type CrawlLimb } from './vermin.ts';

const MITE = {
  shell: finishOf('#3a3f4c', '#5b6273', '#1f232b'),
  band: finishOf('#d4581f', '#f17a35', '#7d3010'),
  rubber: tint('#17191e'),
  rubberLight: tint('#30343d'),
  copper: tint('#c17a3f'),
  copperLight: tint('#e5a35f'),
  chrome: tint('#b9c2c9'),
  port: tint('#0b0d11'),
  spark: shine('#58c8ff'),
  hot: shine('#ff7a2f'),
};

const MITE_LIMBS: CrawlLimb = { hip: [17, 38, [15, 0, -15]], knee: [38, 62, [30, 2, -28]], foot: [54, [44, 2, -42]] };
const WIRES = [MITE.copper, tint('#3f7fd8'), tint('#c9b23c'), tint('#c94a5c')] as const;

export const cableMite = creature({
  stride: 0.72,
  height: 0.66,
  reach: 0.85,
  accent: 0x58c8ff,
  bones: { body: [null, [0, 40, 0]], plugL: ['body', [9, 34, 24]], plugR: ['body', [-9, 34, 24]], coil: ['body', [0, 58, -10]], ...crawlBones(MITE_LIMBS) },
  build: (b, on) => {
    on('body', () => {
      barrel(b, [0, 26, -2], [0, 60, -6], [[0, 14, MITE.shell.under], [0.12, 21, MITE.shell.face], [0.42, 23, MITE.shell.face], [0.46, 24.4, MITE.band.face], [0.6, 24.4, MITE.band.face], [0.64, 23, MITE.shell.face], [0.9, 19, MITE.shell.top], [1, 13, MITE.shell.top]], { sides: 10, start: MITE.shell.under, end: MITE.shell.top, flat: true });
      const face = panelAt([0, 44, 21], [0, 0.12, 1]);
      for (const x of [-7, 7]) {
        disc(b, { ...face, centre: [x, 48, 20.4] }, 4.6, 8, MITE.port, 0.5);
        disc(b, { ...face, centre: [x, 48, 20.4] }, 2.8, 8, MITE.spark, 0.9);
      }
      for (const x of [-3, 3]) patch(b, face, [x, -5], [2.4, 6], MITE.port, 0.8);
      disc(b, { ...face, centre: [0, 35.5, 20.6] }, 2, 6, MITE.port, 0.6);
      for (let vent = 0; vent < 3; vent++) patch(b, panelAt([0, 44 + vent * 4, -28], [0, 0.1, -1]), [0, 0], [16, 1.8], MITE.port, 0.8);
    });
    on('coil', () => {
      for (let turn = 0; turn < 3; turn++) barrel(b, [0, 59 + turn * 5, -8], [0, 63 + turn * 5, -8], [[0, 14 - turn * 2.6, MITE.rubber], [0.5, 15.6 - turn * 2.6, MITE.rubberLight], [1, 14 - turn * 2.6, MITE.rubber]], { sides: 10, start: MITE.rubber, end: MITE.rubberLight, flat: true });
      gem(b, [0, 77, -8], [4.4, 4, 4.4], MITE.spark, 6);
      for (let wire = 0; wire < 4; wire++) {
        const angle = (wire / 4) * FULL + 0.4;
        const [x, z] = [Math.cos(angle), Math.sin(angle)];
        limb(b, [[x * 12, 62, z * 12 - 8], [x * 19, 72, z * 19 - 8], [x * 24, 62 - wire * 2, z * 24 - 8]], [1.5, 1.4, 1], WIRES[wire]!, { sides: 4 });
      }
    });
    b.mirror((side) => on(side === 1 ? 'plugL' : 'plugR', () => {
      limb(b, [[9, 35, 18], [13, 30, 30], [10, 30, 40]], [3, 2.6, 2.8], MITE.rubber, { sides: 6 });
      cube(b, [10, 30, 44], [8, 7, 9], 1.4, slabLook(MITE.band));
      for (const x of [8, 12]) limb(b, [[x, 30, 48], [x, 30, 55]], [1, 0.8], MITE.chrome, { sides: 4 });
    }));
    CRAWL_LEGS.forEach((name) => {
      const [hip, knee, foot] = crawlPoints(MITE_LIMBS, name);
      const wire = WIRES[CRAWL_LEGS.indexOf(name) % WIRES.length]!;
      on(name, () => {
        gem(b, hip, [5, 5, 5], crisp(MITE.shell.under));
        limb(b, [hip, [(hip[0] + knee[0]) / 2, knee[1] + 3, (hip[2] + knee[2]) / 2], knee], [3.6, 3.2, 2.8], crisp(MITE.rubberLight), { sides: 5 });
        limb(b, [[hip[0], hip[1] + 4, hip[2] + 2], [(hip[0] + knee[0]) / 2, knee[1] + 8, (hip[2] + knee[2]) / 2 + 2], [knee[0], knee[1] + 2, knee[2] + 2]], [1, 1, 1], wire, { sides: 3 });
      });
      on(`${name}Shin`, () => {
        gem(b, knee, [4.4, 4.4, 4.4], crisp(MITE.band.face));
        const ankle: Point = [foot[0] * 0.97, 12, foot[2] * 0.96];
        limb(b, [knee, ankle], [3, 2.6], crisp(MITE.rubber), { sides: 5 });
        spike(b, ankle, foot, 3, crisp(MITE.chrome), 4);
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike } = act;
    const run = travelled / 0.72;
    knock(act, 'body', { lunge: 26, rise: 12, recoil: 10, sink: 24, roll: 0.35, tilt: 0.3 });
    act.shift('body', 0, pace * 2 * Math.abs(wave(run)) + (1 - pace) * 1.2 * Math.sin(time * 2.2), 0).turn('body', -0.3 * strike, pace * 0.06 * wave(run), pace * 0.05 * wave(run));
    const reach = Math.max(0, strike);
    act.turn('plugL', 0.12 * Math.sin(time * 3) - 0.5 * reach, 0.2 * Math.sin(time * 1.7)).turn('plugR', 0.12 * Math.sin(time * 3 + 1) - 0.5 * reach, -0.2 * Math.sin(time * 1.7 + 0.5));
    act.turn('coil', 0.08 * Math.sin(time * 2.6) - 0.2 * strike - 0.4 * act.hurt, 0, 0.08 * Math.sin(time * 1.9));
    crawl(act, run, 0.9, 0.42);
  },
});

const MOTH = {
  fur: tint('#4a3b63'),
  furLight: tint('#7a64a0'),
  furDeep: tint('#261d38'),
  wing: clear('#7b3fd0', 0.62, { flat: true }),
  wingLight: clear('#c56bff', 0.55, { flat: true }),
  brass: tint('#8f7a4a'),
  brassDeep: tint('#4d3f24'),
  tube: shine('#ff5fd2'),
  tubeCool: shine('#4fe0ff'),
  bulb: shine('#ffd27a'),
  bulbPale: shine('#fff3cf'),
  eye: shine('#4fe0ff'),
};

const FORE: readonly Point[] = [[6, 122, 10], [30, 134, 24], [66, 140, 16], [74, 128, -6], [46, 118, -14], [8, 116, -4]];
const HIND: readonly Point[] = [[6, 116, -4], [38, 116, -14], [56, 108, -34], [40, 100, -50], [16, 104, -34], [6, 110, -14]];

const NEON = 1.5;

export const lampMoth = creature({
  stride: 1.2,
  height: 1.12,
  reach: 1.2,
  airborne: true,
  accent: 0xff5fd2,
  muzzle: ['body', [0, 112, 24]],
  bones: { body: [null, [0, 112, 0]], abdomen: ['body', [0, 108, -10]], foreL: ['body', [6, 120, 4]], foreR: ['body', [-6, 120, 4]], hindL: ['body', [6, 114, -6]], hindR: ['body', [-6, 114, -6]], feelers: ['body', [0, 122, 16]] },
  build: (b, on) => {
    on('body', () => {
      loft(b, [{ at: [0, 112, -12], wide: 7, up: 7 }, { at: [0, 114, 0], wide: 11, up: 11 }, { at: [0, 116, 10], wide: 10, up: 10 }, { at: [0, 115, 20], wide: 7, up: 7 }], { sides: 8, start: MOTH.furDeep, end: MOTH.fur, paint: (_, sector) => [MOTH.furLight, MOTH.furLight, MOTH.fur, MOTH.furDeep][sector]! });
      b.mirror(() => {
        gem(b, [5.5, 117, 20], [4, 4.6, 4], MOTH.eye, 6);
        for (const z of [10, 2, -6]) limb(b, [[5, 108, z], [11, 100, z + 5], [9, 90, z + 2]], [1.3, 1, 0.7], MOTH.brassDeep, { sides: 4 });
      });
    });
    on('abdomen', () => {
      barrel(b, [0, 110, -12], [0, 98, -34], [[0, 6, MOTH.brass], [0.12, 8, MOTH.brassDeep], [0.2, 8, MOTH.brassDeep], [0.24, 9.4, MOTH.bulb], [0.62, 11, MOTH.bulb], [0.9, 6, MOTH.bulb], [1, 2, MOTH.bulbPale]], { sides: 8, start: MOTH.brassDeep, end: MOTH.bulbPale, flat: true });
      for (let bar = 0; bar < 4; bar++) {
        const angle = (bar / 4) * FULL + 0.4;
        const [x, y] = [Math.cos(angle) * 12, Math.sin(angle) * 10];
        limb(b, [[x * 0.7, 108 + y * 0.8, -15], [x, 104 + y, -25], [x * 0.4, 97 + y * 0.5, -36]], [0.8, 0.8, 0.8], MOTH.brass, { sides: 3 });
      }
    });
    b.mirror((side) => {
      const wing = (outline: readonly Point[], tube: typeof MOTH.tube): void => {
        card(b, outline, [0, 1, 0], MOTH.wing, MOTH.wingLight);
        limb(b, outline.map(([x, y, z]): Point => [x, y + 0.6, z]), outline.map(() => NEON), tube, { sides: 4 });
      };
      on(side === 1 ? 'foreL' : 'foreR', () => {
        wing(FORE, MOTH.tube);
        limb(b, [[8, 121, 4], [44, 130, 6], [70, 134, 4]], [1.8, 1.3, 0.8], MOTH.brass, { sides: 4 });
        gem(b, [48, 131.5, 6], [6, 1.6, 6], MOTH.tubeCool, 6);
      });
      on(side === 1 ? 'hindL' : 'hindR', () => {
        wing(HIND, MOTH.tubeCool);
        limb(b, [[8, 113, -8], [34, 110, -28], [42, 104, -44]], [1.5, 1.1, 0.7], MOTH.brass, { sides: 4 });
      });
    });
    on('feelers', () => b.mirror(() => {
      limb(b, [[3, 122, 18], [9, 132, 30], [16, 134, 40]], [1.1, 0.9, 0.6], MOTH.furLight, { sides: 4 });
      gem(b, [16.5, 134.4, 41], [2, 2, 2], MOTH.tube, 5);
    }));
  },
  act: (act) => {
    const { pace, time, strike, dying } = act;
    const fallen = ease(dying);
    const beat = Math.sin(turning(time, 18)) * (1 - fallen);
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 26, rise: -14, recoil: 12, sink: 92, roll: 2.4, tilt: 1.6 });
    act.shift('body', 0, 6 * Math.sin(turning(time, 4)) - 2.4 * beat, 0).turn('body', pace * 0.22 + 0.35 * spring - 0.3 * coil, 0, 0.08 * Math.sin(turning(time, 3)));
    act.turn('foreL', 0, 0.12 * pace, 0.62 * beat + 0.5 * coil - 0.4 * spring - fallen * 0.9).turn('foreR', 0, -0.12 * pace, -0.62 * beat - 0.5 * coil + 0.4 * spring + fallen * 0.9);
    const late = Math.sin(turning(time, 18) - 0.7) * (1 - fallen);
    act.turn('hindL', 0, 0, 0.48 * late + 0.3 * coil - fallen * 0.7).turn('hindR', 0, 0, -0.48 * late - 0.3 * coil + fallen * 0.7);
    act.turn('abdomen', 0.16 * Math.sin(turning(time, 5)) - 0.9 * spring + 0.3 * coil).turn('feelers', 0.14 * Math.sin(turning(time, 9)) - 0.4 * act.hurt);
  },
});

const PARCEL = {
  card: finishOf('#b98b57', '#d3a771', '#7d5a34', '#8f683e'),
  inside: tint('#4a331d'),
  tape: tint('#e3ddcf'),
  label: tint('#f2efe6'),
  ink: tint('#22262c'),
  red: tint('#c93a45'),
  glow: shine('#8f6bff'),
  pale: shine('#e2d6ff'),
  strand: clear('#a98bff', 0.6),
  mote: shine('#c9b4ff'),
};

const STRANDS = ['strandA', 'strandB', 'strandC', 'strandD'] as const;
const STRAND_AT = STRANDS.map((_, index): Point => [Math.round(Math.cos((index / 4) * FULL + 0.8) * 11), 88, Math.round(Math.sin((index / 4) * FULL + 0.8) * 9)]);

export const parcelWisp = creature({
  stride: 1.1,
  height: 1.16,
  reach: 0.9,
  airborne: true,
  accent: 0x8f6bff,
  bones: {
    body: [null, [0, 104, 0]],
    core: ['body', [0, 122, 0]],
    flapL: ['body', [19, 122, 0]],
    flapR: ['body', [-19, 122, 0]],
    ...each(STRANDS, (_, index) => ['body', STRAND_AT[index]!] as const),
  },
  build: (b, on) => {
    on('body', () => {
      cube(b, [0, 104, 0], [38, 34, 30], 1.5, { ...slabLook(PARCEL.card), top: null });
      patch(b, panelAt([0, 120.6, 0], [0, 1, 0], [0, 0, -1]), [0, 0], [38, 30], PARCEL.glow, 0);
      patch(b, panelAt([0, 104, -15.2], [0, 0, -1]), [0, 0], [7, 34], PARCEL.tape, 0.3);
      const label = panelAt([0, 104, 15.2], [0, 0, 1]);
      patch(b, label, [-9, 3], [15, 12], PARCEL.label, 0.6);
      for (let bar = 0; bar < 6; bar++) patch(b, label, [-14.4 + bar * 2, 1], [bar % 2 ? 0.7 : 1.3, 5], PARCEL.ink, 1);
      patch(b, label, [-9, 6.8], [10, 1.4], PARCEL.red, 1);
      stencil(b, panelAt([19.2, 104, 0], [1, 0, 0]), '13', { cell: 2, lift: 0.5 }, PARCEL.red);
      b.mirror(() => {
        gem(b, [6, 99, 16], [3, 3.6, 1.6], PARCEL.pale, 6);
      });
      decal(b, label, [[-6, -10], [6, -10], [3, -12.6], [-3, -12.6]], PARCEL.glow, 0.8);
    });
    on('core', () => {
      gem(b, [0, 130, 0], [9, 12, 9], PARCEL.pale, 7);
      gem(b, [0, 128, 0], [14, 8, 11], clear('#8f6bff', 0.42, { glow: true }), 8);
      for (let mote = 0; mote < 5; mote++) {
        const angle = (mote / 5) * FULL;
        gem(b, [Math.cos(angle) * 17, 136 + (mote % 3) * 4, Math.sin(angle) * 14], [1.8, 1.8, 1.8], PARCEL.mote, 5);
      }
    });
    b.mirror((side) => on(side === 1 ? 'flapL' : 'flapR', () => {
      plate(b, { outline: [[19, 121, -14], [19, 121, 14], [33, 129, 13], [33, 129, -13]], lift: [-0.8, 1.6, 0], bevel: 0 }, plated(PARCEL.card));
      patch(b, panelAt([26, 126.6, 0], [-0.5, 0.86, 0], [0, 0, 1]), [0, 0], [16, 5], PARCEL.tape, 0.5);
    }));
    STRANDS.forEach((name, index) => on(name, () => {
      const [x, y, z] = STRAND_AT[index]!;
      limb(b, [[x, y + 2, z], [x * 1.3, y - 12, z * 1.3], [x * 0.9, y - 26, z * 1.1], [x * 1.2, y - 40, z]], [2.6, 2, 1.4, 0.5], PARCEL.strand, { sides: 5 });
      gem(b, [x * 1.2, y - 41, z], [2, 2, 2], PARCEL.mote, 5);
    }));
  },
  act: (act) => {
    const { pace, time, strike, dying } = act;
    const fallen = ease(dying);
    const [spring, coil] = [Math.max(0, strike), Math.max(0, -strike * 4)];
    knock(act, 'body', { lunge: 24, rise: 10, recoil: 12, sink: 86, roll: 1.1, tilt: 1.4 });
    act.shift('body', 0, 5 * Math.sin(turning(time, 3)), 0).turn('body', pace * 0.2 - 0.3 * spring + 0.2 * coil, 0.16 * Math.sin(turning(time, 2)), 0.1 * Math.sin(turning(time, 3)));
    const open = 0.18 * Math.sin(turning(time, 6)) + 0.9 * coil - 0.6 * spring + fallen;
    act.turn('flapL', 0, 0, -open).turn('flapR', 0, 0, open);
    act.shift('core', 0, 3 * Math.sin(turning(time, 5)) + 10 * spring - 9 * coil - 14 * fallen, 0).turn('core', 0, turning(time, 2));
    STRANDS.forEach((name, index) => act.turn(name, 0.24 * Math.sin(turning(time, 4) + index * 1.6) + pace * 0.5 - 0.9 * spring, 0, 0.2 * Math.sin(turning(time, 3) + index)));
  },
});
