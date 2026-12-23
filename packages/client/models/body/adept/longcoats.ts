import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, disc, panelAt, patch, pipe, plate, spot, stencil, symbol, type Panel } from '../../kit/hardware.ts';
import { armShift, block, cladLook, FRAME, hose, METAL, mount, OUTWARD, PALE, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { ARM, armholeSeam, armRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row, type Side } from '../frame.ts';
import { fin, GOLD, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, inlay, loop, shell, strip, throat, type GearTone } from '../plating.ts';

export interface Robe {
  readonly body: readonly [front: GearTone, light: GearTone, deep: GearTone];
  readonly yoke: readonly [side: GearTone, high: GearTone];
  readonly skirt: readonly [first: GearTone, second: GearTone, third: GearTone, rear: GearTone, spine: GearTone];
  readonly hem: GearTone;
  readonly edge: GearTone;
  readonly lining: GearTone;
  readonly foot: number;
  readonly spread: number;
  readonly collar: number;
  readonly harness: GearTone | null;
  readonly belt: readonly [GearTone, GearTone];
  readonly cuff: number;
  readonly sleeve: readonly [front: GearTone, back: GearTone, light: GearTone];
  readonly cap: readonly [front: GearTone, back: GearTone, light: GearTone];
  readonly band: (side: Side) => GearTone;
}

export const VIGIL: Robe = {
  body: ['coat', 'coatLight', 'coatDeep'], yoke: ['main', 'light'], skirt: ['coatLight', 'coat', 'coatDeep', 'coat', 'coat'], hem: 'main', edge: 'graphiteDeep', lining: 'cloth',
  foot: 64, spread: 1, collar: 1, harness: 'graphiteDeep', belt: ['graphite', 'graphiteLight'], cuff: 1,
  sleeve: ['coat', 'coatDeep', 'coatLight'], cap: ['main', 'deep', 'light'], band: (side) => (side === 1 ? 'hazard' : 'coat'),
};

const TAILS: readonly Row[] = [
  [[8, 137, 15], [16, 137, 10], [20, 137, -1], [17, 137, -11], [9, 137, -15], [0, 137, -14]],
  [[9, 118, 18], [20, 118, 13], [24, 118, -1], [20.4, 118, -13], [10, 118, -18], [0, 118, -16]],
  [[11, 96, 19.4], [22.6, 96, 14.4], [27, 96, -1], [23, 96, -15], [11, 96, -20.4], [0, 96, -17.4]],
  [[13, 72, 19.4], [24.4, 72, 14.4], [29.4, 72, -2], [24.4, 72, -17], [11.4, 72, -22.4], [1.4, 72, -18.8]],
  [[13.8, 64, 19.4], [25, 64, 14.4], [30, 64, -2], [25, 64, -17.6], [11.8, 64, -23], [2, 64, -19.2]],
];

export function robe(b: ModelBuilder, body: Frame, cut: Robe): void {
  const { pelvis, chest } = JOINT;
  const slim = body.physique === 'female' ? 0.94 : 1;
  const stretch = (137 - cut.foot) / (137 - 64);
  const tails = TAILS.map((row, level) => row.map(([x, y, z]): Point => [x * slim * (1 + (cut.spread - 1) * level * 0.25), 137 - (137 - y) * stretch, z * slim * (1 + (cut.spread - 1) * level * 0.25)]));
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const bodice = [on(137, 2.6), on(157, 3), torsoSeam(body, 'chest', [3, 3, 1, 0.6, 1, 3, 3]), torsoSeam(body, 'yoke', [2.6, 2.6, 1.4, 1, 1.4, 2.6, 2.6]), torsoSeam(body, 'collar', 1.6)] as const;
  const [front, light, deep] = cut.body;
  const [yoke, high] = cut.yoke;
  b.mirror((side) => {
    const { thigh, upperArm, forearm, hand } = limbOf(side);
    shell(b, [loop(on(131, 1), 'cloth', pelvis), loop(bodice[0], [front, front, deep, deep, front, front], chest), loop(bodice[1], [front, light, deep, deep, front, front]), loop(bodice[2], [yoke, yoke, null, null, yoke, yoke]), loop(bodice[3], [high, high, yoke, yoke, high, high]), loop(bodice[4])]);
    b.part(chest, () => {
      const low = torsoSeam(body, 'collar', [4, 6, 7, 7, 7, 7, 7]);
      const tall = [0, 9, 13, 14, 14, 14, 14].map((value) => value * cut.collar);
      const flare = 1.14 + (cut.collar - 1) * 0.16;
      const stand = (grow: number, lift: number): Row => low.map(([x, y, z], column): Point => [x * grow, y + tall[column]! * lift, z * grow]);
      const some = (tone: GearTone): readonly (GearTone | null)[] => [null, tone, tone, tone, tone, tone];
      const top = stand(flare, 1);
      const lip = moved(low, 0, 1, 0).map(([x, y, z]): Point => [x * 0.86, y, z * 0.86]);
      shell(b, [loop(moved(low, 0, -6, 0), some(front)), loop(stand(1 + (flare - 1) * 0.6, 0.76), some(yoke)), loop(top, some('clothDeep')), loop(lip, 'graphiteDeep'), loop(throat(lip))], { flat: true });
    });
    const joints = [pelvis, pelvis, thigh, thigh, thigh] as const;
    const panel = (columns: readonly number[]): void => {
      const pick = (row: Row): Row => columns.map((column) => row[column]!);
      const drop = (row: Row): Row => row.map(([x, y, z]): Point => [x, y - 4, z]);
      shell(b, [loop(drop(pick(tails[4]!)), cut.edge, thigh), ...[4, 3, 2, 1, 0].map((level) => loop(pick(tails[level]!), level === 0 ? null : level === 4 ? cut.hem : columns.slice(0, -1).map((column) => cut.skirt[column]!), joints[level]))], { lining: cut.lining });
    };
    panel([0, 1, 2]);
    panel([2, 3, 4, 5]);
    shell(b, [loop(on(131, 1), 'graphiteDeep', pelvis), loop(on(131, 5), cut.belt[0]), loop(on(139, 4.6), cut.belt[1]), loop(on(140, 1))], { flat: true });
    const banded = ([tone, back, bright]: readonly [GearTone, GearTone, GearTone]): readonly GearTone[] => [tone, back, back, back, tone, bright];
    shell(b, [
      loop(wristSeam(body), 'clothDeep', hand),
      loop(armRow(body, 139, 0.6), 'clothDeep', forearm),
      loop(armRow(body, 139 - (cut.cuff - 1) * 6, 4 * cut.cuff), cut.edge, forearm),
      loop(armRow(body, 143, 3.8 * cut.cuff), banded(cut.sleeve), forearm),
      loop(armRow(body, 154, 2.6), cut.band(side), upperArm),
      loop(armRow(body, 158, 2.6), banded(cut.sleeve), upperArm),
      loop(armRow(body, 166, 2), banded(cut.cap), upperArm),
      loop(shoulderRing(body, 1.4), banded(cut.cap), upperArm),
      loop(armholeSeam(body), null, chest),
    ], { closed: true });
    if (cut.harness) b.part(chest, () => strip(b, ...inlay([bodice[0], bodice[1], bodice[2], bodice[3]], TORSO.chest, 0.6, 4.4, 1), cut.harness!, AHEAD));
  });
}

const frontAt = (body: Frame, x: number, y: number, lift: number): Panel => panelAt([x, y, torsoFront(body, x, y, lift)[2]], AHEAD);
const rearAt = (body: Frame, y: number, lift: number): Panel => panelAt([0, y, torsoRow(body, y, lift)[TORSO.spine]![2]], BEHIND);
const waistAt = (body: Frame): Panel => panelAt([0, 135, torsoRow(body, 135, 4.8)[0]![2] - 1], AHEAD);

const PONCHO: Robe = { ...VIGIL, body: ['strap', 'main', 'clothDeep'], yoke: ['main', 'light'], skirt: ['main', 'strap', 'cloth', 'main', 'strap'], hem: 'cloth', edge: 'strap', foot: 84, spread: 1.1, collar: 0.7, harness: null, belt: ['strap', 'rubber'], sleeve: ['strap', 'clothDeep', 'main'], cap: ['main', 'deep', 'light'], band: (side) => (side === 1 ? 'steelLight' : 'cloth') };

function hoarder(b: ModelBuilder, body: Frame): void {
  robe(b, body, PONCHO);
  b.part(JOINT.chest, () => {
    const radio = mount(b, frontAt(body, -8, 166, 3), [0, 0], [13, 15], 5, 1, { face: 'rust', top: 'steelLight', under: 'steel', side: 'steel' });
    barrel(b, spot(radio, -1, 2.6), spot(radio, -1, 2.6, 2), turned([[0, 4.6, 'steelLight'], [1, 4, 'steelLight']]), { sides: 7, end: gearPaint('graphiteDeep'), flat: true });
    patch(b, radio, [0, -4.6], [9, 2], gearPaint('glow'), 0.6);
    for (const [x, y] of [[9, 172], [10, 160], [8, 149]] as const) barrel(b, frontAt(body, x, y, 2).centre, spot(frontAt(body, x, y, 2), 0, 0, 4), turned([[0, 4.4, 'copper'], [0.6, 3.4, 'copper'], [1, 3, 'steel']]), { sides: 6, end: gearPaint(y === 160 ? 'glow' : 'steelLight'), flat: true });
    hose(b, curve([[-14, 174, 18], [-4, 180, 20], [7, 172, 21], [9, 154, 22]], 2), 1.1, undefined, ['hazard', 'signal']);
    const rear = rearAt(body, 164, 4);
    patch(b, rear, [3, 3], [17, 14], gearPaint('steelLight', { priority: 2 }), 0.8);
    patch(b, rear, [-7, -8], [11, 9], gearPaint('cloth', { priority: 2 }), 0.9);
  });
  b.part(JOINT.pelvis, () => {
    const waist = waistAt(body);
    patch(b, mount(b, waist, [0, 0], [9, 8], 3, 0, METAL), [0, 0], [3, 3], gearPaint('graphiteDeep'), 0.6);
    barrel(b, spot(waist, 13, 2, 1), spot(waist, 13, -10, 2), turned([[0, 3, 'steel'], [0.2, 4, 'hazard'], [1, 4, 'steelLight']]), { sides: 6, end: gearPaint('steel') });
    pipe(b, [spot(waist, -12, 3, 1), spot(waist, -14, -8, 3), spot(waist, -11, -20, 5)], { radius: 1.2, sides: 4, paint: gearPaint('copper') });
  });
}

const QUILT: Robe = { ...VIGIL, body: ['main', 'light', 'deep'], yoke: ['ink', 'ink'], skirt: ['ink', 'coat', 'coatDeep', 'ink', 'coat'], hem: 'glow', edge: 'steelLight', lining: 'main', foot: 74, spread: 1.05, collar: 1.35, harness: null, belt: ['main', 'light'], cuff: 1.1, sleeve: ['ink', 'coatDeep', 'ink'], cap: ['main', 'deep', 'light'], band: () => 'glow' };

function researcher(b: ModelBuilder, body: Frame): void {
  robe(b, body, QUILT);
  b.part(JOINT.chest, () => {
    for (const y of [145, 153, 161]) for (const x of [-7, 7]) mount(b, frontAt(body, x, y, 2), [0, 0], [12, 7], 3, 1.4, { face: 'main', top: 'light', under: 'deep', side: 'dark' });
    patch(b, frontAt(body, 0, 154, 5), [0, 0], [2, 24], gearPaint('graphiteDeep'), 0.9);
    const disk = frontAt(body, 0, 175, 3);
    barrel(b, disk.centre, spot(disk, 0, 0, 3), turned([[0, 8, 'steelLight'], [0.6, 8, 'ink'], [1, 6, 'ink']]), { sides: 10, end: gearPaint('graphiteDeep'), flat: true });
    disc(b, disk, 4, 8, gearPaint('glow'), 3.6);
    const rear = rearAt(body, 166, 4);
    stencil(b, rear, 'NUL', { cell: 1.8, lift: 0.8 }, gearPaint('graphiteDeep'));
    patch(b, rear, [0, -9], [22, 2], gearPaint('glow'), 0.8);
  });
  b.part(JOINT.pelvis, () => {
    const waist = waistAt(body);
    patch(b, mount(b, waist, [0, 0], [14, 9], 3, 1, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' }), [0, 0], [10, 3], gearPaint('glow'), 0.6);
  });
}

function vigil(b: ModelBuilder, body: Frame): void {
  robe(b, body, VIGIL);
  const slide = armShift(body);
  b.part(JOINT.upperArmL, () => {
    const face = mount(b, panelAt([armRow(body, 172, 1.4)[ARM.outer]![0] - 4.2, 172, 0], OUTWARD), [0, 0], [11, 12], 6.4, 1, FRAME);
    patch(b, face, [0, 2.6], [7, 3], gearPaint('glow'), 0.6);
    patch(b, face, [0, -2.6], [7, 2], gearPaint('steelLight'), 0.6);
  });
  b.part(JOINT.chest, () => {
    block(b, [17 + slide, 191, -11], [31 + slide, 199, 5], 1.6, PALE);
    patch(b, panelAt([24 + slide, 195, 5], AHEAD), [0, 0], [8, 3], gearPaint('glow'), 0.6);
    barrel(b, [27 + slide, 198, -8], [27 + slide, 222, -8], turned([[0, 1.4, 'steel'], [0.3, 0.8, 'graphiteDeep'], [0.86, 0.8, 'graphiteDeep'], [0.87, 1.6, 'glow'], [1, 1.6, 'glow']]), { sides: 3, end: gearPaint('glow'), flat: true });
    for (const y of [145, 157, 169]) mount(b, frontAt(body, 0, y, 2.4), [0, 0], [9, 4], 2, 0, METAL);
    const badge = mount(b, frontAt(body, 9, 176, 2.6), [0, 0], [8, 10], 1.6, 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    patch(b, badge, [-1.6, 1.4], [3, 4], gearPaint('graphite'), 0.6);
    patch(b, badge, [0, -3], [6, 1.6], gearPaint('hazard'), 0.6);
    const meter = mount(b, frontAt(body, -10, 163, 2.6), [0, 0], [9, 13], 4, 1.2, FRAME);
    patch(b, meter, [0, 2.4], [5, 4], gearPaint('glow'), 0.6);
    patch(b, meter, [0, -3], [5, 1.6], gearPaint('steelLight'), 0.6);
  });
  b.part(JOINT.pelvis, () => {
    const waist = waistAt(body);
    patch(b, mount(b, waist, [0, 0], [10, 9], 3, 0, METAL), [0, 0], [5, 2], gearPaint('glow'), 0.6);
    for (const x of [-13, 12]) mount(b, waist, [x, -3], [8, 11], 3, 0, FRAME);
  });
}

const DEEP: Robe = { ...VIGIL, body: ['clothDeep', 'main', 'graphiteDeep'], yoke: ['main', 'light'], skirt: ['main', 'deep', 'main', 'deep', 'main'], hem: 'glow', edge: 'glowDeep', lining: 'graphiteDeep', foot: 58, spread: 1.24, collar: 1.7, harness: null, belt: ['graphiteDeep', 'light'], cuff: 1.35, sleeve: ['main', 'deep', 'light'], cap: ['light', 'main', 'edge'], band: () => 'glow' };

function abyssal(b: ModelBuilder, body: Frame): void {
  robe(b, body, DEEP);
  b.part(JOINT.chest, () => {
    b.mirror(() => {
      for (const [index, y] of [147, 155, 163, 171].entries()) plate(b, { outline: [[3, y, 19], [15, y + 6, 13.4], [15, y + 10, 13.4], [3, y + 4, 19]], lift: [0.8, 0, 2], bevel: 0 }, { face: gearPaint(index % 2 ? 'light' : 'glow'), side: gearPaint(index % 2 ? 'deep' : 'glow') });
      for (const [lean, tall] of [[0.5, 17], [0.95, 14], [1.4, 11]] as const) {
        const [out, up] = [Math.sin(lean), Math.cos(lean)];
        fin(b, [[out * 14, 196 + up * 6, -10], [out * 17, 194 + up * 3, -4], [out * (18 + tall), 200 + up * (6 + tall), -13], [out * (13 + tall), 203 + up * (9 + tall), -20]], 2, PALE, 'glow');
      }
    });
    const pearl = frontAt(body, 0, 181, 4);
    barrel(b, pearl.centre, spot(pearl, 0, 0, 5), turned([[0, 5, 'light'], [0.4, 5.4, 'glow'], [1, 2, 'glowLight']]), { sides: 8, end: gearPaint('glowLight'), flat: true });
  });
  b.part(JOINT.pelvis, () => {
    const waist = waistAt(body);
    plate(b, { outline: [[-9, 3], [0, -8], [9, 3], [0, 6]].map(([x, y]) => spot(waist, x!, y!)), lift: [0, 0, 3.4], bevel: 1 }, cladLook(PALE));
    patch(b, waist, [0, 0], [6, 3], gearPaint('glow'), 4);
  });
}

const EXORCIST: Robe = { ...VIGIL, body: ['graphite', 'graphiteLight', 'graphiteDeep'], yoke: ['main', 'light'], skirt: ['graphite', 'main', 'graphiteDeep', 'main', 'graphite'], hem: 'main', edge: 'glow', lining: 'main', foot: 52, spread: 1.16, collar: 1.8, harness: 'gold', belt: ['main', 'light'], cuff: 1.3, sleeve: ['graphite', 'graphiteDeep', 'graphiteLight'], cap: ['main', 'deep', 'light'], band: () => 'gold' };

function talisman(b: ModelBuilder, top: Point, tilt: number, tall = 17): void {
  const [x, y, z] = top;
  const slip: Row = [[x - 3.4, y, z], [x + 3.4, y, z], [x + 3.4 + tilt, y - tall, z + 1.6], [x - 3.4 + tilt, y - tall, z + 1.6]];
  plate(b, { outline: slip, lift: [0, 0, 1] }, { face: gearPaint('ink'), side: gearPaint('bone') });
  const face = panelAt([x + tilt / 2, y - tall / 2, z + 2], AHEAD);
  for (const [up, wide] of [[tall * 0.3, 4], [0, 2], [-tall * 0.14, 4.4], [-tall * 0.32, 3]] as const) patch(b, face, [0, up], [wide, 1.4], gearPaint('glow'), 0.8);
}

function exorcist(b: ModelBuilder, body: Frame): void {
  robe(b, body, EXORCIST);
  b.part(JOINT.chest, () => {
    const seal = frontAt(body, 0, 170, 4);
    barrel(b, seal.centre, spot(seal, 0, 0, 3), turned([[0, 9, 'gold'], [0.7, 9, 'goldLight'], [1, 7.4, 'gold']]), { sides: 10, end: gearPaint('graphiteDeep'), flat: true });
    symbol(b, seal, 'eye', { cell: 1.6, lift: 3.6 }, gearPaint('glow'));
    talisman(b, [-10, 163, 20], -1);
    talisman(b, [11, 160, 20], 1.4, 14);
    b.mirror(() => {
      for (const [x, z, tx, ty, tz] of [[13, 8, 21, 222, 14], [16, -2, 28, 224, -4], [13, -12, 23, 226, -22]] as const) spike(b, [x, 206, z], [tx, ty, tz], 2.6, ['gold', 'edge']);
    });
    symbol(b, rearAt(body, 163, 4), 'eye', { cell: 2.6, lift: 0.8 }, gearPaint('glow'));
  });
  b.part(JOINT.pelvis, () => {
    const waist = waistAt(body);
    mount(b, waist, [0, 0], [11, 9], 3, 1.2, GOLD);
    talisman(b, spot(waist, 0, -5, 3), 0, 24);
    for (const x of [-13, 13]) talisman(b, spot(waist, x, -4, 0.4), x > 0 ? 1 : -1, 16);
  });
}

const HOLLOW: Robe = { ...VIGIL, body: ['edge', 'edge', 'light'], yoke: ['gold', 'goldLight'], skirt: ['edge', 'light', 'edge', 'light', 'edge'], hem: 'gold', edge: 'glow', lining: 'glass', foot: 46, spread: 1.3, collar: 2, harness: 'glow', belt: ['gold', 'goldLight'], cuff: 1.6, sleeve: ['edge', 'light', 'edge'], cap: ['gold', 'gold', 'goldLight'], band: () => 'gold' };

function celestial(b: ModelBuilder, body: Frame): void {
  robe(b, body, HOLLOW);
  b.part(JOINT.chest, () => {
    const star = frontAt(body, 0, 168, 5);
    for (const [turn, long] of [[0, 15], [0.25, 9], [0.5, 15], [0.75, 9], [0.125, 7], [0.375, 7], [0.625, 7], [0.875, 7]] as const) {
      const [x, y] = [Math.sin(turn * Math.PI * 2), Math.cos(turn * Math.PI * 2)];
      shard(b, spot(star, x * 2, y * 2, 1), spot(star, x * long, y * long, 1.4), 2.4, long > 8 ? ['goldLight', 'gold', 'gold'] : ['glowLight', 'glow', 'glowDeep']);
    }
    disc(b, star, 4, 8, gearPaint('glowLight'), 4);
    b.mirror(() => {
      shard(b, [9, 208, -14], [17, 244, -26], 4.4, SOLID_CRYSTAL);
      shard(b, [15, 206, -9], [31, 232, -20], 4);
    });
  });
  b.part(JOINT.pelvis, () => {
    const waist = waistAt(body);
    plate(b, { outline: [[-7, 0], [0, -8], [7, 0], [0, 8]].map(([x, y]) => spot(waist, x!, y!)), lift: [0, 0, 5], bevel: 3 }, cladLook({ face: 'glow', top: 'glowLight', under: 'glowDeep', side: 'glowDeep' }));
    for (const x of [-12, 12]) shard(b, spot(waist, x, 0, 2), spot(waist, x * 1.2, -30, 5), 3.4);
  });
  b.mirror((side) => b.part(limbOf(side).thigh, () => {
    for (const [x, z] of [[33, 14], [40, -4], [32, -23]] as const) shard(b, [x, 66, z], [x * 1.1, 34, z * 1.1], 4, z === -4 ? SOLID_CRYSTAL : undefined);
  }));
}

export const LONGCOATS: Tiered = { scrap: hoarder, ferro: researcher, plasteel: vigil, duralloy: abyssal, sinter: exorcist, vaultGlass: celestial };
