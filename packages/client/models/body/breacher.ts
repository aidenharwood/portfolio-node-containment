import { fist, trouserLegs } from './body.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { bootShell, chestHull, undersuit } from './bulwark.ts';
import { ARM, armRow, limbOf, torsoRow, type Frame, type Row } from './frame.ts';
import { barrel, curve, drawn, louvres, panelAt, patch, plate, spot, stencil } from '../kit/hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, loop, shell, type GearTone } from './plating.ts';
import { armShift, boxed, boxRing, BRIGHT, casing, chevrons, clad, cladLook, flushLook, FRAME, hose, METAL, mount, OUTWARD, PALE, panelOn, prism, SHELL, shifted, toneBy, turned } from './cladding.ts';

export function faceplate(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  const skull: readonly Row[] = [
    line([[0, 191, 12], [6, 191, 11], [11, 193, 5], [13, 194, -4], [9, 194, -12], [0, 194, -14]]),
    line([[0, 194, 19], [8, 194, 17], [14, 196, 7], [15, 197, -5], [11, 197, -15], [0, 197, -18]]),
    line([[0, 212, 20], [10, 212, 18], [16, 212, 8], [17, 212, -5], [13, 212, -16], [0, 212, -19]]),
    line([[0, 227, 19], [9, 227, 17], [15, 226, 7], [16, 225, -5], [12, 224, -16], [0, 224, -18]]),
    line([[0, 236, 11], [6, 236, 10], [10, 236, 3], [11, 236, -5], [7, 235, -11], [0, 235, -13]]),
  ];
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const sides: readonly GearTone[] = ['graphite', 'graphite', 'deep', 'graphiteDeep', 'graphiteDeep'];
      shell(b, [loop(skull[0]!, 'graphiteDeep'), loop(skull[1]!, sides), loop(skull[2]!, ['graphite', 'graphite', 'main', 'main', 'deep']), loop(skull[3]!, ['main', 'main', 'light', 'light', 'main']), loop(skull[4]!)], { flat: true });
      b.facet([...skull[4]!, skull[4]![0]!], [0, 1, 0], gearPaint('light', { flat: true }));
      b.newSurface();
      barrel(b, point([14, 206, -7]), point([20, 206, -9]), turned([[0, 6, 'graphite'], [0.6, 6, 'steel'], [1, 4.4, 'steel']]), { sides: 6, upward: [0, 1, 0], end: gearPaint('graphiteDeep'), flat: true });
      barrel(b, point([17, 208, -10]), point([19, 236, -17]), turned([[0, 2.8, 'graphiteLight'], [0.5, 2.8, 'steel'], [0.8, 3.4, 'graphiteDeep'], [1, 3.4, 'glow']]), { sides: 5, end: gearPaint('glow'), flat: true });
    });
    const mask = mount(b, panelAt(point([0, 209, 16]), AHEAD), [0, 0], [21, 27], 9, 2.4, SHELL);
    patch(b, mask, [0, 5], [15, 2.6], gearPaint('glow'), 0.6);
    patch(b, mask, [0, -4], [2.4, 11], gearPaint('graphiteDeep'), 0.6);
    for (const x of [-5, 5]) louvres(b, mask, [x, -5], [4.6, 9], 3, gearPaint('graphiteDeep'), 0.6);
    for (const x of [-8, 8]) patch(b, mask, [x, 9.4], [2, 2], gearPaint('steelLight'), 0.6);
    const brow = mount(b, panelAt(point([0, 227, 12]), AHEAD), [0, 0], [27, 8], 14, 2, BRIGHT);
    chevrons(b, brow, 3, 7, 2.4, 2.4, 'hazard');
    prism(b, [line([[-2.4, 230, 14], [2.4, 230, 14], [2.4, 230, -14], [-2.4, 230, -14]]), line([[-1.4, 241, 6], [1.4, 241, 6], [1.4, 240, -15], [-1.4, 240, -15]])], toneBy(SHELL), [null, 'edge']);
  });
}

export function harness(b: ModelBuilder, body: Frame): void {
  const { chest } = JOINT;
  const hull = chestHull(body);
  const slide = armShift(body);
  let collar: Row = [];
  b.mirror((side) => {
    undersuit(b, body, side, hull);
    b.part(chest, () => {
      clad(b, hull, [[0.5, 1.2], [0.95, 1.2], [0.95, 3.9], [0.5, 3.9]], 3.4, 1.2, side === 1 ? SHELL : FRAME);
      clad(b, hull, [[1.15, 2.2], [1.9, 2.2], [1.9, 2.9], [1.15, 2.9]], 2.4, 1, PALE);
    });
  });
  b.part(chest, () => {
    const core = panelAt([0, 167, 20], AHEAD);
    const seat = mount(b, core, [0, 0], [19, 19], 6, 2, FRAME);
    barrel(b, spot(seat, 0, 0), spot(seat, 0, 0, 4), turned([[0, 7.4, 'steel'], [0.5, 7.4, 'graphiteDeep'], [1, 5.6, 'graphiteDeep']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('glow'), flat: true });
    patch(b, seat, [0, 0], [2, 13], gearPaint('graphiteDeep'), 4.8);
    patch(b, seat, [0, 0], [13, 2], gearPaint('graphiteDeep'), 4.8);
    for (const x of [-7.6, 7.6]) patch(b, seat, [x, 7.6], [2, 2], gearPaint('steelLight'), 0.6);
    const belt = mount(b, panelAt([0, 152, 17], AHEAD), [0, 0], [24, 7], 6, 1.4, SHELL);
    patch(b, belt, [0, 0], [16, 2], gearPaint('hazard'), 0.6);
    for (const x of [-9, 9]) barrel(b, [x, 150, -19], [x, 184, -21], turned([[0, 3.6, 'graphiteLight'], [0.44, 3.6, 'graphiteDeep'], [0.46, 2.4, 'steelLight'], [1, 2.4, 'steelLight']]), { sides: 5, start: gearPaint('graphiteDeep'), end: gearPaint('steel'), flat: true });
    louvres(b, mount(b, panelAt([0, 168, -17], BEHIND), [0, 0], [11, 22], 5, 1.4, SHELL), [0, 0], [6, 14], 4, gearPaint('glow'), 0.6);
  });
  b.at({ scale: [-1, 1, 1] }, () => {
    b.part(JOINT.upperArmR, () => {
      const profile = [[15, 201], [36, 201], [50, 190], [50, 170], [40, 165], [21, 176]].map(([x, y]) => [x! + slide, y!] as const);
      prism(b, drawn(profile, 18, -20, 3.4), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(SHELL)(facing)), ['main', 'deep']);
      collar = plate(b, { outline: shifted([[50, 171, 12], [50, 171, -14], [50, 188, -14], [50, 188, 12]], slide), lift: [2.6, 0, 0], bevel: 1 }, flushLook(BRIGHT));
      patch(b, panelAt([33 + slide, 184, 18], AHEAD), [0, 0], [16, 2], gearPaint('hazard'), 0.6);
    });
  });
  b.part(JOINT.upperArmR, () => chevrons(b, panelOn(collar, -1), 3, 7, 6, 3, 'hazard'));
  b.part(JOINT.upperArmL, () => {
    const strap = boxed(b, panelAt([32 + slide, 177, -1], OUTWARD), [0, 0], [14, 15], 7, 1.6, FRAME);
    stencil(b, strap, '04', { cell: 1.8, lift: 0.6 }, gearPaint('steelLight'));
  });
}

export function strikers(b: ModelBuilder, body: Frame): void {
  const elbow = armRow(body, 144);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  const k = body.physique === 'male' ? 1 : 0.88;
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('graphite'), fingers: gearPaint('graphiteDeep') }, 1.2);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      const ram = boxed(b, panelAt([x + 2.4 * k, y - 1, z + 0.6], OUTWARD), [0, 0], [16, 13], 8 * k, 2, side === 1 ? SHELL : BRIGHT);
      for (const along of [-4.6, 0, 4.6]) patch(b, ram, [along, 0], [2.4, 8], gearPaint('graphiteDeep'), 0.6);
      patch(b, ram, [0, 5.2], [13, 1.4], gearPaint('glow'), 0.6);
    });
    b.part(forearm, () => {
      const tones: readonly GearTone[] = ['graphite', 'graphite', 'graphite', 'graphiteDeep', 'graphite', 'graphite', 'graphite', 'graphiteLight'];
      casing(b, [boxRing(centre, 125, 0, 5 * k, 5, 2), boxRing(centre, 127, 0, 7 * k, 7, 2.4), boxRing(centre, 143, -0.5, 8.4 * k, 8.4, 2.6), boxRing(centre, 146, -0.5, 6.4 * k, 6.4, 2)], ['graphiteDeep', tones, 'graphiteLight']);
      const x = centre + 9.4 * k;
      barrel(b, [x, 124, 0], [x, 149, -1], turned([[0, 2.2, 'steelLight'], [0.3, 2.2, 'graphiteDeep'], [0.32, 4.2, 'main'], [1, 4.2, 'main']]), { sides: 5, start: gearPaint('steel'), end: gearPaint('graphiteDeep'), flat: true });
      patch(b, panelAt([centre, 135, 7.8], AHEAD), [0, 0], [6 * k, 3], gearPaint('hazard'), 0.8);
    });
  });
}

export function pistons(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  const k = body.physique === 'male' ? 1 : 0.95;
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('rubber') });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(torsoRow(body, 123, 1), 'graphiteDeep', pelvis), loop(torsoRow(body, 123, 4), 'graphite'), loop(torsoRow(body, 132, 4), 'graphiteLight'), loop(torsoRow(body, 133, 1))], { flat: true });
    b.part(thigh, () => {
      barrel(b, [17, 110, -1], [25, 110, -1], turned([[0, 7, 'graphiteLight'], [0.6, 7, 'main'], [1, 5, 'light']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('glow'), flat: true });
      barrel(b, [23, 107, -1], [22, 80, 1], turned([[0, 3.8, 'main'], [0.5, 3.8, 'deep'], [0.52, 2.2, 'steelLight'], [1, 2.2, 'steelLight']]), { sides: 6, start: gearPaint('deep'), end: gearPaint('steel'), flat: true });
      plate(b, { outline: ([[5, 104, 12.6], [15, 105, 11], [16, 93, 10.6], [5, 92, 13]] as const).map(([x, y, z]): Point => [x * k, y, z]), lift: [0.4, 0, 2.6], bevel: 1 }, cladLook(side === 1 ? SHELL : FRAME));
    });
    b.part(shin, () => {
      plate(b, { outline: [[4, 66, 5], [18, 66, 5], [20, 77, 5], [16, 88, 5], [6, 88, 5], [2.6, 77, 5]], lift: [0, 0, 13], bevel: 3 }, cladLook(BRIGHT));
      patch(b, panelAt([11, 77, 18], AHEAD), [0, 0], [8, 2.4], gearPaint('glow'), 0.6);
      barrel(b, [17, 77, 0], [25, 77, 0], turned([[0, 5.6, 'graphiteLight'], [1, 4.4, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
      plate(b, { outline: [[5, 36, 4], [17, 36, 4], [18, 60, 6], [4, 60, 6]], lift: [0, 0, 4.6], bevel: 1.4 }, cladLook(side === 1 ? FRAME : SHELL));
      barrel(b, [21, 74, -4], [19, 42, -6], turned([[0, 2, 'steelLight'], [0.4, 2, 'steelLight'], [0.42, 3.2, 'graphite'], [1, 3.2, 'graphiteDeep']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('graphiteDeep'), flat: true });
    });
  });
  b.part(pelvis, () => {
    const front = torsoRow(body, 128, 4)[0]![2];
    const buckle = mount(b, panelAt([0, 127, front - 1], AHEAD), [0, 0], [17, 11], 4.4, 1.6, METAL);
    chevrons(b, buckle, 2, 6, 3, 2.4, 'hazard');
  });
}

export function stompers(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    b.part(limbOf(side).foot, () => {
      bootShell(b, body);
      prism(b, [[[4, 2, 24], [18, 2, 24], [18, 14, 20], [4, 14, 20]], [[3, 2, 13], [19, 2, 13], [19, 16, 10], [3, 16, 10]]], toneBy(BRIGHT), ['light', 'dark']);
      patch(b, panelAt([11, 8, 23], AHEAD), [0, 0], [10, 2.4], gearPaint('hazard'), 0.8);
      mount(b, panelAt([18, 8, -3], OUTWARD), [0, 0], [13, 12], 3.4, 1.2, SHELL);
      for (const x of [7, 15]) barrel(b, [x, 9, -14], [x, 5, -22], turned([[0, 2.6, 'steel'], [1, 0.6, 'steelLight']]), { sides: 5, end: gearPaint('steelLight'), flat: true });
      patch(b, panelAt([21.4, 8, -3], OUTWARD), [0, 0], [7, 2], gearPaint('glow'), 0.6);
    });
  });
}

export function ramPack(b: ModelBuilder, _body: Frame): void {
  b.part(JOINT.chest, () => {
    const profile = [[-10, 156], [10, 156], [13, 160], [13, 182], [9, 187], [-9, 187], [-13, 182], [-13, 160]] as const;
    prism(b, drawn(profile, -18, -30, 2), toneBy(FRAME), ['graphiteDeep', 'graphite']);
    const rear = panelAt([0, 172, -30], BEHIND);
    const gauge = mount(b, rear, [0, 2], [10, 18], 3, 1.2, SHELL);
    for (const [index, tone] of (['glow', 'glow', 'glow', 'hazard'] as const).entries()) patch(b, gauge, [0, -5 + index * 3.4], [6, 2], gearPaint(tone), 0.6);
    b.mirror(() => {
      barrel(b, [16, 190, -28], [18, 150, -33], turned([[0, 4.6, 'light'], [0.1, 7.4, 'main'], [0.5, 7.4, 'hazard'], [0.62, 7.4, 'graphite'], [0.76, 4.6, 'graphiteDeep'], [1, 7.4, 'steel']]), { sides: 6, start: gearPaint('light'), end: gearPaint('glow'), flat: true });
      hose(b, curve([[11, 184, -24], [18, 197, -22], [17, 196, -12]], 2), 2);
    });
  });
}
