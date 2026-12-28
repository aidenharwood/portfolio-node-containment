import { fist, footRow, shaftRow, trouserLegs } from './body.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { ARM, armholeSeam, armRow, LEG, legRow, limbOf, moved, shoulderRing, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row } from './frame.ts';
import { barrel, curve, drawn, louvres, panelAt, patch, plate, spot, stencil } from '../kit/hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, loop, shell, throat, type GearTone } from './plating.ts';
import { armShift, boxRing, BRIGHT, casing, cladLook, CLOTH, FRAME, hose, METAL, mount, OUTWARD, PALE, prism, SHELL, toneBy, turned } from './cladding.ts';

export function scopeMask(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  const wrap: readonly Row[] = [
    line([[0, 189, 10], [6, 189, 9], [11, 192, 4], [12, 193, -4], [9, 193, -11], [0, 193, -13]]),
    line([[0, 194, 18], [7, 194, 16], [13, 197, 7], [14, 198, -4], [11, 198, -14], [0, 198, -17]]),
    line([[0, 207, 20], [8, 207, 17], [14, 208, 8], [15, 208, -4], [12, 208, -15], [0, 208, -18]]),
    line([[0, 220, 19], [9, 220, 16], [15, 220, 7], [16, 220, -5], [12, 220, -16], [0, 220, -19]]),
    line([[0, 230, 15], [8, 230, 13], [13, 230, 5], [14, 230, -5], [10, 229, -14], [0, 229, -17]]),
    line([[0, 236, 7], [5, 236, 6], [8, 236, 2], [9, 236, -4], [6, 235, -9], [0, 235, -10]]),
  ];
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const folds: readonly GearTone[] = ['main', 'main', 'main', 'deep', 'deep'];
      shell(b, [loop(wrap[0]!, 'clothDeep'), loop(wrap[1]!, ['graphite', 'graphite', 'deep', 'deep', 'deep']), loop(wrap[2]!, ['graphiteDeep', 'graphiteDeep', 'graphite', 'deep', 'deep']), loop(wrap[3]!, folds), loop(wrap[4]!, ['light', 'light', 'light', 'main', 'main']), loop(wrap[5]!)], { flat: true });
      b.facet([...wrap[5]!, wrap[5]![0]!], [0, 1, 0], gearPaint('light', { flat: true }));
      b.newSurface();
    });
    barrel(b, point([-6.4, 213, 13]), point([-6.4, 214, 37]), turned([[0, 6, 'graphiteDeep'], [0.2, 6, 'graphiteLight'], [0.24, 4, 'graphite'], [0.62, 4, 'main'], [0.66, 6, 'graphiteLight'], [1, 6.4, 'steel']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('glow'), flat: true });
    mount(b, panelAt(point([-6.4, 219, 20]), [0, 1, 0], [0, 0, 1]), [0, 0], [4, 7], 3.4, 0.8, PALE);
    const lens = mount(b, panelAt(point([6.4, 213, 14]), AHEAD), [0, 0], [11, 8], 6, 1.4, FRAME);
    patch(b, lens, [0, 0], [7, 2.4], gearPaint('glow'), 0.6);
    const filter = mount(b, panelAt(point([0, 200, 14]), AHEAD), [0, 0], [11, 9], 7, 1.8, PALE);
    louvres(b, filter, [0, 0], [6, 5], 2, gearPaint('graphiteDeep'), 0.6);
    const relay = mount(b, panelAt(point([13, 212, -3]), OUTWARD), [0, 0], [12, 14], 5, 1.4, SHELL);
    patch(b, relay, [0, 2], [6, 2], gearPaint('hazard'), 0.6);
    prism(b, [line([[17, 216, -7], [19, 216, -7], [18, 216, -5]]), line([[18, 243, -13], [19, 243, -13], [18.5, 243, -12]])], () => 'graphiteDeep', [null, 'signal']);
  });
}

export function rig(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const slide = armShift(body);
  b.mirror((side) => {
    const vest: readonly GearTone[] = ['graphite', 'main', 'deep', 'deep', 'main', 'graphite'];
    shell(b, [
      loop(on(130, 1), 'cloth', pelvis),
      loop(on(139, 1.8), 'clothDeep', pelvis),
      loop(on(146, 3), vest, chest),
      loop(on(158, 4.2), vest),
      loop(on(170, 4.2), ['light', 'light', 'main', 'main', 'main', 'light']),
      loop(torsoSeam(body, 'yoke', [2.8, 2.8, 1.6, 1.2, 1.6, 2.8, 2.8]), 'graphiteDeep'),
      loop(torsoSeam(body, 'collar', 2)),
    ], { flat: true });
    b.part(chest, () => {
      const low = moved(torsoSeam(body, 'collar', 2), 0, -4, 0);
      const wide = torsoSeam(body, 'collar', 4.4).map(([x, y, z]): Point => [x, y + 3, z]);
      const lip = torsoSeam(body, 'collar', 1.8).map(([x, y, z]): Point => [x, y + 5, z]);
      shell(b, [loop(low, 'clothDeep'), loop(wide, 'cloth'), loop(lip, 'clothDeep'), loop(throat(lip))], { flat: true });
    });
    const { upperArm, forearm, hand } = limbOf(side);
    shell(b, [
      loop(wristSeam(body), 'clothDeep', hand),
      loop(armRow(body, 146, 1.4), 'cloth', forearm),
      loop(armRow(body, 154, 0.8), 'clothDeep', upperArm),
      loop(armRow(body, 158, 2), side === 1 ? 'main' : 'cloth', upperArm),
      loop(armRow(body, 167, 1.6), side === 1 ? 'main' : 'cloth', upperArm),
      loop(shoulderRing(body, 1), side === 1 ? 'light' : 'clothLight', upperArm),
      loop(armholeSeam(body), null, chest),
    ], { closed: true });
  });
  const pouch = (x: number, y: number, tone: 'cloth' | 'clothLight'): void => {
    const [, , z] = torsoFront(body, x, y, 2.4);
    const face = mount(b, panelAt([x, y, z], AHEAD), [0, 0], [7, 13], 6, 1.2, { ...CLOTH, face: tone });
    patch(b, face, [0, 3.4], [7, 2.4], gearPaint('graphiteDeep'), 0.6);
    patch(b, face, [0, -3], [3, 3], gearPaint('steel'), 0.6);
  };
  b.part(chest, () => {
    for (const [x, tone] of [[-12, 'cloth'], [-4, 'clothLight'], [4, 'cloth'], [12, 'clothLight']] as const) pouch(x, 151, tone);
    const stock = mount(b, panelAt(torsoFront(body, -11, 176, 1), AHEAD), [0, 0], [12, 14], 6, 2, PALE);
    louvres(b, stock, [0, 0], [8, 9], 3, gearPaint('graphiteDeep'), 0.6);
    const tag = mount(b, panelAt(torsoFront(body, 9, 173, 2), AHEAD), [0, 0], [9, 8], 4, 1, FRAME);
    patch(b, tag, [0, 1.4], [6, 2], gearPaint('glow'), 0.6);
    patch(b, tag, [0, -1.6], [6, 1.2], gearPaint('hazard'), 0.6);
    const back = mount(b, panelAt([0, 164, on(164, 2)[6]![2]], BEHIND), [0, 0], [21, 27], 5, 2, SHELL);
    stencil(b, back, '31', { cell: 2, y: 5, lift: 0.6 }, gearPaint('graphiteDeep'));
    patch(b, back, [0, -8], [14, 2], gearPaint('hazard'), 0.6);
  });
  b.part(JOINT.upperArmL, () => {
    const profile = [[20, 195], [33, 192], [43, 181], [42, 163], [36, 163], [33, 176]].map(([x, y]) => [x! + slide, y!] as const);
    prism(b, drawn(profile, 12, -14, 2), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(BRIGHT)(facing)), ['light', 'main']);
    patch(b, panelAt([43 + slide, 172, -1], OUTWARD), [0, 0], [14, 2], gearPaint('hazard'), 0.8);
  });
}

export function grips(b: ModelBuilder, body: Frame): void {
  const elbow = armRow(body, 144);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  const k = body.physique === 'male' ? 1 : 0.88;
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('main'), fingers: gearPaint('graphite') }, 0.8);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      mount(b, panelAt([x + 3.4 * k, y + 5, z + 0.6], OUTWARD), [0, 0], [9, 5], 3, 1, METAL);
    });
    b.part(forearm, () => {
      const tones: readonly GearTone[] = ['main', 'cloth', 'clothDeep', 'clothDeep', 'clothDeep', 'cloth', 'main', 'light'];
      casing(b, [boxRing(centre, 125, 0, 4.8 * k, 4.8, 1.8), boxRing(centre, 127, 0, 6.6 * k, 6.6, 2.2), boxRing(centre, 149, -0.5, 8.6 * k, 8.4, 2.6), boxRing(centre, 151, -0.5, 6.6 * k, 6.6, 2)], ['graphiteDeep', tones, 'graphiteLight']);
      const splint = mount(b, panelAt([centre + 6.8 * k, 138, 0], OUTWARD), [0, 0], [7, 21], 3.4, 1.2, side === 1 ? BRIGHT : FRAME);
      if (side === 1) for (const y of [-6, 0, 6]) patch(b, splint, [0, y], [4, 2], gearPaint('glow'), 0.6);
      else louvres(b, splint, [0, 0], [4, 14], 4, gearPaint('graphiteLight'), 0.6);
    });
  });
}

export function braces(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('clothDeep') });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(torsoRow(body, 125, 1), 'graphiteDeep', pelvis), loop(torsoRow(body, 125, 3.4), 'main'), loop(torsoRow(body, 133, 3.4), 'light'), loop(torsoRow(body, 134, 0.8))], { flat: true });
    b.part(thigh, () => {
      const out = legRow(body, 96, 0.8)[LEG.frontOuter]!;
      for (const level of [88, 101]) shell(b, [loop(legRow(body, level, 0.8), 'graphiteDeep'), loop(legRow(body, level, 2), 'graphiteDeep'), loop(legRow(body, level + 3, 2), 'graphiteDeep'), loop(legRow(body, level + 3, 0.8))], { closed: true });
      const quiver = mount(b, panelAt([out[0] - 1, 95, 0], OUTWARD), [0, 0], [15, 19], 5, 1.4, side === 1 ? PALE : CLOTH);
      for (const x of [-4.4, 0, 4.4]) patch(b, quiver, [x, 1], [2.6, 12], gearPaint(side === 1 ? 'glow' : 'graphiteDeep'), 0.6);
    });
    b.part(shin, () => {
      shell(b, [loop(legRow(body, 69, 0.6), 'graphiteDeep'), loop(legRow(body, 71, 1.8), 'graphiteDeep'), loop(legRow(body, 75, 1.8), 'graphiteDeep'), loop(legRow(body, 76, 0.6))], { closed: true });
      if (side === 1) {
        plate(b, { outline: [[5, 67, 6], [17, 67, 6], [18, 79, 6], [15, 84, 6], [7, 84, 6], [4, 79, 6]], lift: [0, 0, 5.6], bevel: 1.6 }, cladLook(FRAME));
        return;
      }
      plate(b, { outline: [[3.6, 63, 4], [18.4, 63, 4], [20, 76, 4], [17, 90, 4], [5, 90, 4], [2, 76, 4]], lift: [0, 0, 12], bevel: 3 }, cladLook(BRIGHT));
      patch(b, panelAt([11, 77, 16], AHEAD), [0, 0], [9, 2.4], gearPaint('hazard'), 0.6);
      plate(b, { outline: [[6, 38, 4], [16, 38, 4], [17, 60, 6], [5, 60, 6]], lift: [0, 0, 5], bevel: 1.4 }, cladLook(SHELL));
      barrel(b, [17, 77, 0], [23, 77, 0], turned([[0, 5, 'graphiteLight'], [1, 3.8, 'graphiteLight']]), { sides: 6, end: gearPaint('glow'), flat: true });
    });
  });
  b.part(pelvis, () => {
    const front = torsoRow(body, 129, 3.4)[0]![2];
    const waist = panelAt([0, 129, front - 1], AHEAD);
    patch(b, mount(b, waist, [0, 0], [10, 7], 3, 1, METAL), [0, 0], [5, 2], gearPaint('glow'), 0.6);
    mount(b, waist, [-12, -3], [9, 13], 4, 1.2, CLOTH);
  });
}

export function striders(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(
      b,
      [
        loop(footRow(body, 0, 1), 'graphiteDeep', foot),
        loop(toe(3, 1.2), 'glow'),
        loop(toe(5, 1.2), 'graphiteDeep'),
        loop(toe(6, 0.8), ['cloth', 'main', 'main', 'cloth', 'main', 'cloth']),
        loop(footRow(body, 2, 0.6, 2), ['graphite', 'main', 'main', 'graphite', 'main', 'graphite']),
        loop(shaftRow(body, 27, 2.2), 'main', shin),
        loop(shaftRow(body, 38, 3.4), 'light', shin),
        loop(shaftRow(body, 41, 3), 'clothDeep', shin),
        loop(shaftRow(body, 41, 0)),
      ],
      { closed: true, flat: true },
    );
    b.part(foot, () => {
      b.polygon([...footRow(body, 0, 1)].reverse(), gearPaint('graphiteDeep'));
      b.newSurface();
      prism(b, [[[7, 12, -13], [15, 12, -13], [15, 16, -13], [7, 16, -13]], [[7, 7, -21], [15, 7, -21], [15, 10, -22], [7, 10, -22]], [[7, 1, -15], [15, 1, -15], [15, 3.4, -16], [7, 3.4, -16]]], () => 'steelLight', ['steel', 'steel']);
      mount(b, panelAt([17, 11, -3], OUTWARD), [0, 0], [9, 7], 3.4, 1, FRAME);
    });
  });
}

export function feeder(b: ModelBuilder, _body: Frame): void {
  b.part(JOINT.chest, () => {
    const profile = [[-12, 153], [12, 153], [14, 157], [14, 184], [10, 188], [-10, 188], [-14, 184], [-14, 157]] as const;
    prism(b, drawn(profile, -13, -22, 1.6), toneBy(FRAME), ['graphiteDeep', 'graphite']);
    barrel(b, [0, 168, -21], [0, 168, -37], turned([[0, 14, 'graphiteDeep'], [0.12, 14.6, 'main'], [0.42, 14.6, 'graphiteDeep'], [0.5, 14.6, 'light'], [0.86, 14.6, 'main'], [1, 12, 'main']]), { sides: 10, end: gearPaint('deep'), flat: true });
    const lid = panelAt([0, 168, -37], BEHIND);
    barrel(b, spot(lid, 0, 0), spot(lid, 0, 0, 3), turned([[0, 5, 'steel'], [1, 3.6, 'steel']]), { sides: 6, end: gearPaint('glow'), flat: true });
    for (let round = 0; round < 5; round++) {
      const turn = (round / 5) * Math.PI * 2 + 0.3;
      patch(b, lid, [Math.cos(turn) * 8, Math.sin(turn) * 8], [2.4, 2.4], gearPaint('hazard'), 0.6);
    }
    hose(b, curve([[-10, 178, -28], [-20, 196, -25], [-22, 201, -10], [-17, 194, 6]], 3), 3, undefined, ['hazard', 'graphiteDeep']);
    prism(b, [[[11, 184, -18], [13, 184, -18], [12, 184, -16]], [[13, 219, -22], [14, 219, -22], [13.5, 219, -21]]], () => 'graphiteDeep', [null, 'signal']);
  });
}
