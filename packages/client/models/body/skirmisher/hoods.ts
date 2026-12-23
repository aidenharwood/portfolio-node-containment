import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, disc, hoop, louvres, panelAt, patch, pipe, plate, spot } from '../../kit/hardware.ts';
import { BRIGHT, cladLook, FRAME, METAL, mount, OUTWARD, PALE, panelOn, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import type { Frame, Row } from '../frame.ts';
import { fin, GOLD, shard, spike } from '../ornament.ts';
import { AHEAD, gearPaint, headFit, headLine, loop, mix, shell, sweptBack, type GearTone, type Shade } from '../plating.ts';

interface Cowl {
  readonly forward?: number;
  readonly lift?: number;
  readonly tail?: number;
  readonly flare?: number;
  readonly lip: GearTone;
  readonly tones: readonly [low: GearTone, side: GearTone, high: GearTone, top: GearTone];
}

function cowl(b: ModelBuilder, body: Frame, { forward = 0, lift = 0, tail = 0, flare = 0, lip, tones }: Cowl): void {
  const line = (row: Row): Row => headLine(body, row);
  const [low, side, high, top] = tones;
  b.mirror(() => {
    const rows = [
      line([[9 + flare, 196, 11 + forward * 0.5], [13 + flare, 206, 12 + forward], [13 + flare, 219, 14 + forward], [8, 226 + lift * 0.4, 17 + forward], [0, 227 + lift * 0.5, 18 + forward]]),
      line([[12 + flare, 194, 9 + forward * 0.5], [17 + flare, 206, 11 + forward], [17 + flare, 221, 13 + forward], [10, 230 + lift * 0.4, 18 + forward], [0, 231 + lift * 0.6, 21 + forward]]),
      line([[15 + flare, 193, -1], [18 + flare, 208, 0], [18 + flare, 226, 0], [11, 236 + lift, 2], [0, 237 + lift, 3]]),
      line([[13 + flare, 191, -13], [16 + flare, 208, -15], [16, 224, -14 - tail * 0.4], [10, 233 + lift, -11 - tail * 0.6], [0, 234 + lift, -11 - tail * 0.8]]),
      line([[0, 189, -18], [0, 207, -22], [0, 222, -20 - tail * 0.5], [0, 230 + lift * 0.4, -16 - tail], [0, 234 + lift, -11 - tail * 0.8]]),
    ];
    const paints: readonly (readonly GearTone[])[] = [[lip, lip, lip, lip], [low, side, high, top], [low, side, high, top], [low, low, side, high]];
    b.newSurface();
    for (let across = 0; across + 1 < rows.length; across++) {
      const [from, to] = [rows[across]!, rows[across + 1]!];
      for (let step = 0; step + 1 < from.length; step++) {
        const centre = mix(from[step]!, to[step + 1]!, 0.5);
        b.facet([from[step]!, from[step + 1]!, to[step + 1]!, to[step]!], [centre[0], centre[1] - 212, centre[2] + 2], gearPaint(paints[across]![step]!, { flat: true }));
      }
    }
    b.newSurface();
  });
}

export function muzzle(b: ModelBuilder, body: Frame, low: Shade, high: Shade, reach = 0): void {
  const line = (row: Row): Row => headLine(body, row);
  b.mirror(() => shell(b, [
    loop(line([[0, 189, 10], [6, 189, 9], [11, 192, 4], [12, 195, -3]]), 'graphiteDeep'),
    loop(line([[0, 192, 19 + reach], [6, 192, 17], [12, 195, 7], [13, 198, -3]]), low),
    loop(line([[0, 203, 21 + reach], [6, 203, 18], [12, 205, 8], [13, 206, -3]]), high),
    loop(line([[0, 208, 18], [5, 208, 16], [11, 209, 8], [12, 209, -3]])),
  ], { flat: true }));
}

function facePlate(b: ModelBuilder, body: Frame, shades: readonly [Shade, Shade, Shade], reach = 0): void {
  const line = (row: Row): Row => headLine(body, row);
  b.mirror(() => shell(b, [
    loop(line([[0, 189, 10], [5, 189, 9], [10, 192, 5], [12, 195, -3]]), 'graphiteDeep'),
    loop(line([[0, 190, 20 + reach], [5, 193, 17], [11, 197, 8], [13, 199, -3]]), shades[0]),
    loop(line([[0, 206, 23 + reach], [8, 208, 18], [13, 210, 10], [14, 210, -3]]), shades[1]),
    loop(line([[0, 216, 21 + reach], [8, 217, 18], [13, 217, 11], [14, 217, -3]]), shades[2]),
    loop(line([[0, 228, 15], [7, 227, 14], [11, 225, 10], [12, 223, -3]])),
  ], { flat: true }));
}

const fitted = (body: Frame) => (x: number, y: number, z: number): Point => sweptBack(headFit(body)([x, y, z]));

export function lensAt(b: ModelBuilder, from: Point, to: Point, radius: number, rim: GearTone, sides = 8): void {
  barrel(b, from, to, turned([[0, radius * 0.8, 'graphiteDeep'], [0.4, radius, rim], [0.85, radius, 'steel'], [1, radius * 0.76, 'steel']]), { sides, turn: Math.PI / sides, end: gearPaint('glow') });
}

const inHead = (build: (b: ModelBuilder, body: Frame, at: ReturnType<typeof fitted>) => void) => (b: ModelBuilder, body: Frame): void => {
  b.part(JOINT.head, () => build(b, body, fitted(body)));
};

const rags = inHead((b, body, at) => {
  cowl(b, body, { flare: 1, lip: 'strap', tones: ['strap', 'main', 'main', 'deep'] });
  const strap = [[0, 214, 18.6], [9, 213, 16], [14, 212, 9]] as const;
  b.mirror(() => plate(b, { outline: headLine(body, [strap[0], strap[1], strap[2], [14, 208, 9], [9, 209, 16], [0, 210, 18.6]]), lift: [0.4, 0, 0.8] }, { face: gearPaint('rubber'), side: gearPaint('rubber') }));
  lensAt(b, at(6, 212, 14), at(6.4, 212, 23), 6, 'rust');
  lensAt(b, at(-6, 212, 15), at(-6.4, 212, 21), 4.6, 'steelLight', 6);
  const scarf = (y: number, grow: number): Row => headLine(body, [[0, y, 17 + grow], [8 + grow * 0.6, y, 14 + grow], [15 + grow, y + 1, 3], [14 + grow, y + 1, -11], [0, y + 2, -19 - grow]]);
  b.mirror(() => shell(b, [loop(scarf(185, 1), 'clothDeep'), loop(scarf(188, 6), 'cloth'), loop(scarf(196, 6), 'clothLight'), loop(scarf(201, 1), 'cloth'), loop(scarf(200, -4))], { flat: true }));
  for (const [x, y, z, out, tone] of [[13, 222, 8, [1, 0.3, 0.3], 'cloth'], [-15, 226, -4, [-1, 0.5, 0], 'strap'], [-6, 235, -4, [-0.3, 1, 0], 'cloth']] as const) patch(b, panelAt(at(x, y, z), out), [0, 0], [8, 7], gearPaint(tone, { priority: 2 }), 4);
  pipe(b, [at(12, 190, 14), at(15, 183, 20), at(13, 174, 23)], { radius: [3, 3.6, 1], sides: 4, paint: gearPaint('cloth', { flat: true }) });
});

const courier = inHead((b, body, at) => {
  cowl(b, body, { forward: 1, lip: 'ink', tones: ['main', 'main', 'main', 'light'] });
  muzzle(b, body, ['cloth', 'cloth', 'clothDeep'], ['clothLight', 'clothLight', 'cloth']);
  b.mirror(() => {
    shell(b, [
      loop(headLine(body, [[0, 209, 19], [8, 209, 16], [13, 210, 8]]), 'graphite'),
      loop(headLine(body, [[0, 210, 22], [9, 210, 19], [14.6, 211, 9]]), 'glow'),
      loop(headLine(body, [[0, 215, 22.6], [9, 215, 19.4], [14.6, 215, 9]]), 'graphite'),
      loop(headLine(body, [[0, 217, 19], [8, 217, 16], [13, 217, 8]])),
    ], { flat: true });
    barrel(b, at(16, 211, -3), at(23, 211, -3), turned([[0, 7.6, 'graphite'], [0.5, 8, 'ink'], [0.75, 8, 'graphiteLight'], [1, 5.6, 'graphiteLight']]), { sides: 8, end: gearPaint('glow'), flat: true });
  });
  pipe(b, curve([at(-20, 214, -3), at(-14, 237, -2), at(0, 243, -2), at(14, 237, -2), at(20, 214, -3)], 2), { radius: 1.8, sides: 4, paint: gearPaint('graphiteLight', { flat: true }) });
  patch(b, panelAt(at(0, 198, 20.6), AHEAD), [0, 0], [9, 2], gearPaint('ink'), 0.8);
});

const recon = inHead((b, body, at) => {
  cowl(b, body, { lip: 'clothDeep', tones: ['deep', 'main', 'main', 'light'] });
  muzzle(b, body, ['graphite', 'graphite', 'graphiteDeep'], ['graphiteLight', 'graphiteLight', 'graphite']);
  const brow = plate(b, { outline: headLine(body, [[-10, 229, 19], [10, 229, 19], [9, 236, 4], [-9, 236, 4]]), lift: [0, 2, 1.6], bevel: 1 }, cladLook(FRAME));
  patch(b, panelOn(brow), [0, -3], [10, 2], gearPaint('hazard'), 0.6);
  lensAt(b, at(-6, 214, 14), at(-6.6, 214, 25), 7, 'graphiteLight');
  mount(b, panelAt(at(-7, 224, 18), AHEAD), [0, 0], [6, 9], 4, 1, PALE);
  const unit = mount(b, panelAt(at(17, 213, -1), OUTWARD), [0, 0], [13, 15], 4.4, 1.2, FRAME);
  patch(b, unit, [0, 3], [7, 2], gearPaint('glow'), 0.6);
  louvres(b, unit, [0, -2.6], [7, 4], 2, gearPaint('graphiteLight'), 0.6);
  barrel(b, at(8, 199, 14), at(13, 196, 22), turned([[0, 4.6, 'graphiteLight'], [0.7, 4.6, 'hazard'], [1, 4.2, 'hazard']]), { sides: 6, end: gearPaint('graphiteDeep') });
  patch(b, panelAt(at(-1, 198, 20), AHEAD), [0, 0], [7, 2], gearPaint('glow'), 1);
});

const diver = inHead((b, body, at) => {
  cowl(b, body, { forward: 2, lift: 3, tail: 14, lip: 'graphiteDeep', tones: ['deep', 'main', 'main', 'light'] });
  facePlate(b, body, [['graphite', 'graphiteLight', 'graphite'], 'graphiteDeep', 'graphiteDeep']);
  for (const [x, y] of [[-6, 210], [6, 210], [0, 219]] as const) lensAt(b, at(x, y, 17), at(x * 1.1, y, 25.4), 4.4, 'graphiteLight', 6);
  b.mirror(() => {
    for (const [index, y] of [203, 199, 195].entries()) plate(b, { outline: headLine(body, [[8 - index, y, 18.6], [13 - index, y + 2, 9], [13 - index, y + 4.4, 9], [8 - index, y + 2.2, 18.6]]), lift: [1.4, 0, 0.8] }, { face: gearPaint(index === 1 ? 'glow' : 'graphiteLight'), side: gearPaint('graphiteDeep') });
    fin(b, [at(17, 222, 6), at(17, 210, -6), at(24, 222, -34), at(22, 230, -20)], 2, BRIGHT, 'glow');
  });
  fin(b, [at(0, 236, 12), at(0, 238, -20), at(0, 256, -38), at(0, 248, -4)], 2.4, METAL, 'glow');
});

const reaper = inHead((b, body, at) => {
  cowl(b, body, { forward: 4, lift: 4, tail: 6, flare: 2, lip: 'graphiteDeep', tones: ['deep', 'main', 'main', 'main'] });
  facePlate(b, body, [['bone', 'bone', 'graphiteDeep'], ['bone', 'bone', 'boneDeep'], ['bone', 'boneDeep', 'graphiteDeep']], 1);
  const face = panelAt(at(0, 209, 23.6), AHEAD);
  for (const side of [1, -1]) {
    plate(b, { outline: [[2.4, 0], [8.4, 3], [9, 8], [3, 6]].map(([x, y]) => spot(face, side * x!, y!, -3 - x! * 0.36)), lift: [0, 0, 3] }, { face: gearPaint('graphiteDeep'), side: gearPaint('graphiteDeep') });
    patch(b, face, [side * 5.6, 4.6], [4, 2.4], gearPaint('glow'), -0.6);
  }
  plate(b, { outline: [[-1.6, -3], [1.6, -3], [0, 2]].map(([x, y]) => spot(face, x!, y!, 0)), lift: [0, 0, 1.4] }, { face: gearPaint('graphiteDeep'), side: gearPaint('graphiteDeep') });
  for (const x of [-4.5, -1.5, 1.5, 4.5]) patch(b, face, [x, -11], [1, 7], gearPaint('graphiteDeep'), 0.6 - Math.abs(x) * 0.3);
  patch(b, face, [0, -10.6], [12, 1], gearPaint('graphiteDeep'), 0.2);
  b.mirror(() => {
    spike(b, at(11, 231, 18), at(17, 246, 22), 2.6, ['dark', 'edge']);
    spike(b, at(16, 224, 12), at(26, 236, 10), 2.6, ['dark', 'edge']);
    const drape = (y: number, grow: number): Row => headLine(body, [[7 + grow * 0.4, y, 15 + grow], [16 + grow, y, 5 + grow * 0.3], [16 + grow, y, -13 - grow * 0.4], [0, y - grow * 0.4, -22 - grow]]);
    shell(b, [loop(drape(182, 5), 'clothDeep'), loop(drape(184, 8), 'main'), loop(drape(194, 3), 'deep'), loop(drape(200, -2))], { flat: true, lining: 'clothDeep' });
  });
});

const phantom = inHead((b, body, at) => {
  cowl(b, body, { forward: 5, lift: 6, tail: 10, flare: 2, lip: 'goldLight', tones: ['deep', 'main', 'light', 'edge'] });
  facePlate(b, body, ['glass', 'glass', 'glass']);
  const face = panelAt(at(0, 210, 23), AHEAD);
  for (const [x, y, size, lift] of [[-6, 4, 3, -1.4], [6, 4, 3, -1.4], [0, 9, 2, 0], [-3.4, -4, 1.4, 0.4], [4, -7, 1.6, 0], [0, -11, 1.2, 0], [8, -1, 1.2, -2.6], [-8, -8, 1.2, -2.6]] as const) disc(b, { ...face, centre: spot(face, x, y) }, size, 4, gearPaint(size > 2.4 ? 'glowLight' : 'glow', { priority: 1 }), lift + 1);
  b.mirror(() => {
    plate(b, { outline: headLine(body, [[11, 232, 22], [19, 221, 18], [19, 208, 15], [15, 218, 20]]), lift: [1.6, 0, 1.4], bevel: 0.8 }, cladLook(GOLD));
    shard(b, at(14, 236, 14), at(24, 256, 10), 3.4);
    shard(b, at(19, 226, 4), at(32, 240, -4), 3);
  });
  shard(b, at(0, 242, 18), at(0, 272, 14), 4);
  const ring = panelAt([0, 230, -14], [0, 0.72, 0.7], [0, 0, 1]);
  hoop(b, ring, [22, 24.4], 1.4, 12, { face: gearPaint('glow'), back: gearPaint('glow'), outer: gearPaint('glowLight'), inner: gearPaint('glowDeep') });
  plate(b, { outline: headLine(body, [[-6, 229, 24], [0, 224, 26], [6, 229, 24], [0, 236, 23]]), lift: [0, 0.4, 2.4], bevel: 1 }, cladLook({ face: 'glow', top: 'glowLight', under: 'glowDeep', side: 'glowDeep' }));
});

export const HOODS: Tiered = { scrap: rags, ferro: courier, plasteel: recon, duralloy: diver, sinter: reaper, vaultGlass: phantom };
