import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, drawn, panelAt, patch, pipe, plate, spot, stencil } from '../../kit/hardware.ts';
import { armShift, boxRing, BRIGHT, casing, chevrons, cladLook, CLOTH, hose, METAL, mount, OUTWARD, PALE, panelOn, prism, SHELL, shifted, toneBy, turned, type Cladding } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { ARM, armholeSeam, armRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row, type Side } from '../frame.ts';
import { fin, GOLD, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, inlay, loop, shell, strip, throat, type GearTone } from '../plating.ts';

type Sleeve = readonly [front: GearTone, back: GearTone, light: GearTone, band: GearTone, puff: number];

interface Cut {
  readonly hem?: number;
  readonly swell?: number;
  readonly collar: number;
  readonly open: boolean;
  readonly edge: GearTone;
  readonly body: GearTone;
  readonly yoke: GearTone;
  readonly bib: GearTone;
  readonly rib: GearTone;
  readonly lining: GearTone;
  readonly sleeve: (side: Side) => Sleeve;
}

function tailored(b: ModelBuilder, body: Frame, cut: Cut): void {
  const { pelvis, chest } = JOINT;
  const { swell = 0, hem = 0, open, collar, lining } = cut;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const s = swell;
  const lift = (row: readonly number[]): number[] => row.map((value) => value + hem);
  const coat = [
    on(lift([137, 137, 138, 139, 137, 135, 135]), 6 + s),
    on(lift([143, 143, 144, 145, 143, 141, 141]), 6.4 + s),
    on(160, [7 + s, 7 + s, 5.4 + s, 4 + s * 0.6, 5.4 + s, 7 + s, 7 + s]),
    torsoSeam(body, 'chest', [5.6 + s, 5.6 + s, 2, 1, 2, 5.4 + s, 5.4 + s]),
    torsoSeam(body, 'yoke', [3.4, 3.4, 2, 1.4, 2, 3.4, 3.4]),
    torsoSeam(body, 'collar', 3),
  ] as const;
  const front = open ? null : cut.body;
  b.mirror((side) => {
    shell(b, [loop(on(130, 1), 'cloth', pelvis), loop(on(139, 1.6), 'clothDeep', pelvis), loop(on(152, 2), [cut.bib, cut.bib, null, null, null, null], chest), loop(on(172, 2.6), [cut.bib, cut.bib, null, null, null, null]), loop(torsoSeam(body, 'yoke', 1.4), ['graphiteDeep', 'graphiteDeep', null, null, null, null]), loop(torsoSeam(body, 'collar', 1))]);
    shell(b, [
      loop(on(140 + hem, 1.4), [open ? null : lining, lining, lining, lining, lining, lining], chest),
      loop(coat[0], [open ? null : cut.rib, cut.rib, cut.rib, cut.rib, cut.rib, cut.rib]),
      loop(coat[1], [front, cut.body, 'deep', 'deep', cut.body, cut.body]),
      loop(coat[2], [front, cut.body, 'deep', 'deep', cut.body, cut.body]),
      loop(coat[3], [open ? null : cut.yoke, cut.yoke, null, null, cut.yoke, cut.yoke]),
      loop(coat[4], [open ? null : cut.yoke, cut.yoke, 'main', 'main', cut.yoke, cut.yoke]),
      loop(coat[5]),
    ], { lining });
    b.part(chest, () => {
      strip(b, ...inlay(coat.slice(0, 5), open ? TORSO.chest : TORSO.front, 0, open ? 1.8 : 1.2, 0.8), cut.edge, AHEAD);
      const low = torsoSeam(body, 'collar', [5, 7, 8, 7, 7, 7, 7]);
      const tall = [open ? 0 : 6, 8, 13, 13, 12, 12, 12].map((value) => value * collar);
      const stand = (grow: number, up: number): Row => low.map(([x, y, z], column): Point => [x * grow, y + tall[column]! * up, z * grow]);
      const [root, top] = [moved(low, 0, -6, 0), stand(1.12 + (collar - 1) * 0.1, 1)];
      const some: readonly (GearTone | null)[] = [open ? null : cut.body, cut.body, 'deep', 'deep', cut.body, cut.body];
      const inner: readonly (GearTone | null)[] = [open ? null : lining, lining, lining, lining, lining, lining];
      shell(b, [loop(root, some), loop(stand(1.06 + (collar - 1) * 0.06, 0.7), inner), loop(top)], { flat: true });
      const lip = moved(low, 0, 1, 0).map(([x, y, z]): Point => [x * 0.86, y, z * 0.86]);
      shell(b, [loop(top, inner), loop(lip, 'graphiteDeep'), loop(throat(lip))], { flat: true });
    });
    const { upperArm, forearm, hand } = limbOf(side);
    const [tone, back, bright, band, puff] = cut.sleeve(side);
    const sleeve: readonly GearTone[] = [tone, back, back, back, tone, bright];
    shell(b, [
      loop(wristSeam(body), 'clothDeep', hand),
      loop(armRow(body, 133, 1 + 1.6 * puff), 'graphite', forearm),
      loop(armRow(body, 137, 1.4 + 1.8 * puff), sleeve, forearm),
      loop(armRow(body, 148, 1 + 1.6 * puff), sleeve, forearm),
      loop(armRow(body, 155, 1 + 2 * puff), band, upperArm),
      loop(armRow(body, 159, 1 + 2 * puff), sleeve, upperArm),
      loop(armRow(body, 167, 1 + 2 * puff), sleeve, upperArm),
      loop(shoulderRing(body, 1.2), sleeve, upperArm),
      loop(armholeSeam(body), null, chest),
    ], { closed: true });
  });
}

const frontAt = (body: Frame, x: number, y: number, lift: number) => panelAt([x, y, torsoFront(body, x, y, lift)[2]], AHEAD);
const rearAt = (body: Frame, y: number, lift: number) => panelAt([0, y, torsoRow(body, y, lift)[TORSO.spine]![2]], BEHIND);

function shoulderPad(b: ModelBuilder, body: Frame, side: Side, cladding: Cladding, depth = 0): void {
  const slide = armShift(body);
  const profile = [[20, 194], [34, 190], [43, 180], [42, 168], [34, 171]].map(([x, y]) => [x! + slide, y!] as const);
  b.at({ scale: [side, 1, 1] }, () => b.part(limbOf(side).upperArm, () => prism(b, drawn(profile, 11 + depth, -14 - depth, 2), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(cladding)(facing)), [cladding.top, cladding.face])));
}

function tails(b: ModelBuilder, body: Frame, foot: number, tones: readonly GearTone[], lining: GearTone, border: GearTone): void {
  const slim = body.physique === 'female' ? 0.94 : 1;
  const levels: readonly (readonly [number, number])[] = [[138, 0], [118, 1], [96, 2], [foot + 5, 2.7], [foot, 2.8]];
  const joints = (side: Side) => [JOINT.pelvis, JOINT.pelvis, limbOf(side).thigh, limbOf(side).thigh, limbOf(side).thigh] as const;
  b.mirror((side) => {
    const rows = levels.map(([y, out]) => ([[14 + out * 2.6, y, 12 + out * 1.6], [19 + out * 3.2, y, 1], [18 + out * 2.4, y, -11 - out * 2], [9 + out, y, -15 - out * 2.6], [1 + out * 1.4, y - out * 1.2, -14 - out * 1.8]] as Row).map(([x, height, z]): Point => [x * slim, height, z]));
    shell(b, [...rows].reverse().map((row, index) => loop(row, index === 0 ? border : index === 4 ? null : tones, joints(side)[4 - index])), { lining, flat: true });
  });
}

const PATCHWORK: Cut = { collar: 0.7, open: true, edge: 'strap', body: 'main', yoke: 'deep', bib: 'clothDeep', rib: 'strap', lining: 'clothDeep', sleeve: (side) => (side === 1 ? ['cloth', 'clothDeep', 'clothLight', 'strap', 0.5] : ['strap', 'rubber', 'strap', 'cloth', 0.2]) };

function scavenged(b: ModelBuilder, body: Frame): void {
  tailored(b, body, PATCHWORK);
  b.part(JOINT.chest, () => {
    for (const [x, y, wide, tall, tone] of [[15, 158, 8, 10, 'cloth'], [-14, 168, 9, 7, 'strap'], [-15, 150, 7, 8, 'light']] as const) patch(b, panelAt([x, y, torsoFront(body, x, y, 7.6)[2] - Math.abs(x) * 0.02], [Math.sign(x) * 0.5, 0, 1]), [0, 0], [wide, tall], gearPaint(tone, { priority: 2 }), 1.2);
    const path = curve([[19, 188, 9], [10, 176, torsoFront(body, 10, 176, 8)[2]], [-4, 162, torsoFront(body, 4, 162, 8)[2]], [-16, 147, torsoFront(body, 14, 147, 8)[2]], [-23, 140, 2]], 2);
    pipe(b, path, { radius: 1.8, sides: 4, paint: gearPaint('strap', { flat: true }) });
    path.slice(2, 7).forEach(([x, y, z], index) => barrel(b, [x - 1, y - 4, z + 2], [x + 1, y + 4, z + 2.4], turned([[0, 1.8, 'copper'], [0.7, 1.8, 'copper'], [0.72, 1.3, 'goldLight'], [1, 0.6, 'goldLight']]), { sides: 4, start: gearPaint(index % 2 ? 'steel' : 'copper'), flat: true }));
    const rear = rearAt(body, 162, 8);
    patch(b, rear, [4, 2], [16, 13], gearPaint('cloth', { priority: 2 }), 0.8);
    patch(b, rear, [-6, -10], [10, 9], gearPaint('strap', { priority: 2 }), 0.9);
  });
  const slide = armShift(body);
  b.part(JOINT.upperArmL, () => {
    barrel(b, [30 + slide, 187, -13], [30 + slide, 187, 11], turned([[0, 9, 'steelLight'], [0.1, 9.6, 'rust'], [0.9, 9.6, 'steelLight'], [1, 9, 'steelLight']]), { sides: 9, start: gearPaint('steel'), end: gearPaint('steel'), flat: true });
    for (const z of [-5, 4]) barrel(b, [30 + slide, 187, z - 1], [30 + slide, 187, z + 1], turned([[0, 10.4, 'strap'], [1, 10.4, 'strap']]), { sides: 9, start: gearPaint('strap'), end: gearPaint('strap') });
  });
}

const BOMBER: Cut = { swell: 2.4, collar: 0.8, open: false, edge: 'ink', body: 'main', yoke: 'light', bib: 'graphite', rib: 'cloth', lining: 'clothDeep', sleeve: () => ['main', 'deep', 'light', 'ink', 1.5] };

function bomber(b: ModelBuilder, body: Frame): void {
  tailored(b, body, BOMBER);
  b.part(JOINT.chest, () => {
    for (const side of [1, -1]) patch(b, panelAt([side * 9, 165, torsoFront(body, 9, 165, 9.6)[2]], AHEAD), [0, 0], [12, 3], gearPaint('ink'), 0.8);
    const strap = [[20, 188, 8], [10, 176, torsoFront(body, 10, 176, 10)[2]], [-4, 160, torsoFront(body, 4, 160, 11)[2]], [-17, 146, torsoFront(body, 15, 146, 10)[2]]] as const;
    pipe(b, strap, { radius: 2.4, sides: 4, paint: gearPaint('graphite', { flat: true }) });
    const buckle = mount(b, panelAt([2, 167, torsoFront(body, 2, 167, 11)[2]], AHEAD), [0, 0], [11, 9], 3.4, 1.2, METAL);
    patch(b, buckle, [0, 0], [7, 4], gearPaint('glow'), 0.6);
    const rear = rearAt(body, 166, 9.4);
    stencil(b, rear, '88', { cell: 2.4, lift: 0.8 }, gearPaint('ink'));
    patch(b, rear, [0, -12], [26, 3], gearPaint('glow'), 0.8);
  });
  shoulderPad(b, body, 1, SHELL);
  shoulderPad(b, body, -1, SHELL);
}

const RIGGER: Cut = { collar: 1, open: true, edge: 'glow', body: 'main', yoke: 'light', bib: 'graphite', rib: 'graphite', lining: 'clothDeep', sleeve: (side) => (side === 1 ? ['main', 'deep', 'light', 'ink', 1] : ['cloth', 'clothDeep', 'clothLight', 'rubber', 0.2]) };

function prosthetic(b: ModelBuilder, body: Frame): void {
  const slide = armShift(body);
  b.at({ scale: [-1, 1, 1] }, () => {
    const elbow = armRow(body, 144);
    const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
    b.part(JOINT.upperArmR, () => {
      barrel(b, [22 + slide, 181, -1], [38 + slide, 178, -1], turned([[0, 10, 'graphite'], [0.7, 10, 'graphiteLight'], [1, 7, 'graphiteLight']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('steel'), flat: true });
      mount(b, panelAt([33 + slide, 163, -1], OUTWARD), [0, 0], [10, 15], 4.4, 1.2, PALE);
    });
    b.part(JOINT.forearmR, () => {
      casing(b, [boxRing(centre, 129, 0, 6.4, 6.4, 2.2), boxRing(centre, 131, 0, 7.4, 7.4, 2.4), boxRing(centre, 145, -0.5, 9, 8.6, 2.6), boxRing(centre, 148, -0.5, 7, 7, 2)], ['graphiteLight', ['light', 'graphite', 'graphite', 'graphite', 'graphite', 'graphite', 'main', 'light'], 'graphiteLight']);
      patch(b, panelAt([centre + 8.4, 138, 0], OUTWARD), [0, 0], [3, 10], gearPaint('glow'), 1);
    });
    pipe(b, [[centre + 3, 168, -8], [centre + 3, 146, -9]], { radius: [2.2, 1.6], sides: 5, paint: gearPaint('steelLight'), groups: [JOINT.upperArmR, JOINT.forearmR] });
  });
}

function rigger(b: ModelBuilder, body: Frame): void {
  tailored(b, body, RIGGER);
  const slide = armShift(body);
  shoulderPad(b, body, 1, BRIGHT);
  b.part(JOINT.upperArmL, () => stencil(b, panelOn(shifted([[42.5, 168, 8], [42.5, 168, -11], [43, 180, -11], [43, 180, 8]], slide)), '24', { cell: 2, lift: 1 }, gearPaint('graphiteDeep')));
  prosthetic(b, body);
  b.part(JOINT.chest, () => {
    for (const [x, tone] of [[-7, 'cloth'], [0, 'clothLight'], [7, 'cloth']] as const) {
      const face = mount(b, frontAt(body, x, 151, 2.4), [0, 0], [6, 13], 4, 1, { ...CLOTH, face: tone });
      patch(b, face, [0, 3], [6, 2], gearPaint('graphiteDeep'), 0.6);
    }
    const tag = mount(b, frontAt(body, 4, 170, 2.6), [0, 0], [6, 8], 1.6, 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    patch(b, tag, [0, 2], [4, 2], gearPaint('hazard'), 0.6);
    patch(b, tag, [0, -1], [4, 1.2], gearPaint('graphite'), 0.6);
    chevrons(b, rearAt(body, 142, 6.4), 3, 6, 3, 2, 'hazard', 1);
  });
}

const WETSUIT: Cut = { swell: -2, collar: 1.2, open: false, edge: 'glow', body: 'main', yoke: 'light', bib: 'graphite', rib: 'graphiteDeep', lining: 'clothDeep', sleeve: () => ['main', 'graphiteDeep', 'light', 'glow', 0.4] };

function smuggler(b: ModelBuilder, body: Frame): void {
  tailored(b, body, WETSUIT);
  const slim = body.physique === 'female' ? 0.9 : 1;
  b.part(JOINT.chest, () => {
    b.mirror(() => {
      for (const [index, y] of [150, 157, 164].entries()) plate(b, { outline: [[8, y, 21], [17 * slim, y + 4, 15], [17 * slim, y + 7, 15], [8, y + 3.4, 21]], lift: [0.8, 0, 1.6], bevel: 0 }, { face: gearPaint(index === 1 ? 'glow' : 'graphiteLight'), side: gearPaint('graphiteDeep') });
      plate(b, { outline: [[2.4, 172, 21], [13 * slim, 176, 19], [13 * slim, 185, 14], [2.4, 184, 16]], lift: [0, 0.6, 2.4], bevel: 1 }, cladLook(BRIGHT));
    });
    const cape: readonly Row[] = [
      [[2, 196, 14], [20 * slim, 199, 12], [28 * slim, 199, -2], [20 * slim, 199, -15], [0, 198, -18]],
      [[4, 182, 20], [30 * slim, 184, 17], [46 * slim, 181, -3], [32 * slim, 182, -22], [-4, 184, -23]],
      [[8, 164, 24], [34 * slim, 160, 20], [51 * slim, 156, -4], [38 * slim, 154, -26], [-8, 160, -27]],
      [[14, 146, 25], [36 * slim, 138, 22], [53 * slim, 132, -5], [40 * slim, 128, -30], [-10, 138, -29]],
    ];
    shell(b, [loop(cape[3]!.map(([x, y, z]): Point => [x, y - 3, z]), 'glow'), loop(cape[3]!, ['deep', 'main', 'deep', 'main']), loop(cape[2]!, ['main', 'light', 'main', 'light']), loop(cape[1]!, 'light'), loop(cape[0]!)], { flat: true, lining: 'clothDeep' });
    hose(b, curve([[-10, 186, 14], [-20, 178, 18], [-20, 164, 17], [-12, 154, 22]], 2), 2, undefined, ['rubber', 'glowDeep']);
  });
  shoulderPad(b, body, -1, BRIGHT);
  b.at({ scale: [-1, 1, 1] }, () => b.part(JOINT.upperArmR, () => {
    fin(b, shifted([[34, 189, 6], [43, 180, 6], [52, 188, -26], [40, 196, -24]], armShift(body)), 2, METAL, 'glow');
  }));
}

const ASSASSIN: Cut = { collar: 1.7, open: false, edge: 'glow', body: 'main', yoke: 'cloth', bib: 'graphite', rib: 'graphiteDeep', lining: 'clothDeep', sleeve: () => ['cloth', 'clothDeep', 'clothLight', 'main', 0.6] };

function enforcer(b: ModelBuilder, body: Frame): void {
  tailored(b, body, ASSASSIN);
  tails(b, body, 62, ['main', 'deep', 'main', 'deep'], 'clothDeep', 'glow');
  b.part(JOINT.chest, () => {
    for (const side of [1, -1]) {
      const path = [[side * 19, 188, 8], [side * 9, 176, torsoFront(body, 9, 176, 8)[2]], [side * -8, 157, torsoFront(body, 8, 157, 9)[2]], [side * -18, 146, torsoFront(body, 16, 146, 8)[2]]] as const;
      pipe(b, path, { radius: 2, sides: 4, paint: gearPaint('graphiteDeep', { flat: true }) });
    }
    const clasp = mount(b, frontAt(body, 0, 167, 9), [0, 0], [11, 11], 3.4, 1.6, METAL);
    patch(b, clasp, [0, 0], [6, 6], gearPaint('glow'), 0.6);
    for (const [index, x] of [-13, -9.6, 9.6, 13].entries()) fin(b, [[x - 1.6, 158, 23.4 - Math.abs(x) * 0.3], [x + 1.6, 158, 23.4 - Math.abs(x) * 0.3], [x + 1.8, 149, 24 - Math.abs(x) * 0.3], [x, 141 - (index % 2) * 2, 24 - Math.abs(x) * 0.3], [x - 1.8, 149, 24 - Math.abs(x) * 0.3]], 1.6, METAL, 'steelLight');
    b.mirror(() => {
      for (const [x, z, tx, tz] of [[15, 6, 24, 12], [17, -4, 28, -6], [12, -14, 20, -26]] as const) spike(b, [x, 204, z], [tx, 217, tz], 2.4, ['dark', 'edge']);
    });
  });
  for (const side of [1, -1] as const) shoulderPad(b, body, side, SHELL, 1);
}

const SPECTRE: Cut = { collar: 1.5, open: true, edge: 'goldLight', body: 'main', yoke: 'edge', bib: 'glass', rib: 'gold', lining: 'graphiteDeep', sleeve: () => ['main', 'deep', 'light', 'gold', 0.6] };

function spectre(b: ModelBuilder, body: Frame): void {
  tailored(b, body, SPECTRE);
  tails(b, body, 70, ['light', 'main', 'light', 'main'], 'graphiteDeep', 'goldLight');
  b.part(JOINT.chest, () => {
    const at = (y: number) => frontAt(body, 0, y, 3);
    for (const [y, wide] of [[178, 12], [170, 8], [162, 11], [154, 6]] as const) patch(b, at(y), [0, 0], [wide, 1.6], gearPaint('glow'), 0.8);
    patch(b, at(165), [0, 0], [1.6, 30], gearPaint('glow'), 0.9);
    const clasp = frontAt(body, 0, 184, 5);
    plate(b, { outline: [[0, -7], [6, 0], [0, 7], [-6, 0]].map(([x, y]) => spot(clasp, x!, y!)), lift: [0, 0, 5], bevel: 3.6 }, cladLook({ face: 'glow', top: 'glowLight', under: 'glowDeep', side: 'goldLight' }));
    b.mirror(() => {
      for (const [index, [x, z, tx, ty, tz]] of ([[8, 15, 15, 171, 26], [15, 11, 27, 168, 21], [19, 5, 35, 170, 10], [20, -4, 37, 170, -8], [17, -13, 30, 166, -24], [9, -18, 14, 160, -30]] as const).entries()) shard(b, [x, 194, z], [tx, ty, tz], 4.8, index % 2 ? SOLID_CRYSTAL : undefined);
    });
  });
  for (const side of [1, -1] as const) shoulderPad(b, body, side, GOLD);
}

export const JACKETS: Tiered = { scrap: scavenged, ferro: bomber, plasteel: rigger, duralloy: smuggler, sinter: enforcer, vaultGlass: spectre };
