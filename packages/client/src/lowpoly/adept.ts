import { fist, footRow, shaftRow, trouserLegs } from './body.ts';
import type { ModelBuilder, Point } from './builder.ts';
import { ARM, armholeSeam, armRow, JOINT, legRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row } from './frame.ts';
import { barrel, curve, drawn, louvres, panelAt, patch, pipe, plate, symbol } from './hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, inlay, loop, shell, strip, type GearTone } from './plating.ts';
import { armShift, block, boxRing, toneBy, casing, FRAME, hose, METAL, mount, OUTWARD, PALE, cladLook, prism, turned } from './cladding.ts';

const NODES: readonly Point[] = [[0, 229, 13], [9, 227, 7], [13, 220, -4], [8, 229, -8]];

export function crown(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  b.part(JOINT.head, () => {
    b.mirror((side) => {
      const dome: readonly Row[] = [
        line([[0, 218, 18], [7, 218, 16], [13, 216, 9], [15, 208, -1], [12, 203, -13], [0, 201, -17]]),
        line([[0, 221, 18], [7, 221, 16], [13, 219, 9], [15, 214, -1], [13, 211, -14], [0, 210, -19]]),
        line([[0, 229, 13], [6, 229, 11], [11, 227, 6], [13, 225, -2], [10, 224, -13], [0, 224, -17]]),
        line([[0, 234, 3], [4, 234, 2], [7, 233, 0], [8, 232, -4], [6, 231, -9], [0, 231, -11]]),
        line([[0, 235, -3], [0, 235, -3], [0, 235, -3], [0, 235, -3], [0, 235, -3], [0, 235, -3]]),
      ];
      shell(b, [loop(dome[0]!, 'graphiteLight'), loop(dome[1]!, ['graphite', 'graphite', 'graphite', 'graphite', 'graphiteDeep']), loop(dome[2]!, 'graphite'), loop(dome[3]!, 'graphiteLight'), loop(dome[4]!)], { flat: true });
      for (const [index, [x, y, z]] of NODES.entries()) {
        if (index === 0) continue;
        const out: Point = [x, (y - 214) * 1.1, z + 2];
        const at = point([x, y, z]);
        const size = Math.hypot(...out);
        barrel(b, at, [at[0] + (out[0] / size) * 3.6, at[1] + (out[1] / size) * 3.6, at[2] + (out[2] / size) * 3.6], turned([[0, 3.2, 'steel'], [1, 2.4, 'steel']]), { sides: 6, end: gearPaint('glow'), flat: true });
      }
      const pod = mount(b, panelAt(point([13, 208, -2]), OUTWARD), [0, 0], [10, 13], 4.6, 1.2, side === 1 ? PALE : FRAME);
      patch(b, pod, [0, 3], [5, 2], gearPaint('glow'), 0.6);
    });
    const front = mount(b, panelAt(point([0, 224, 15]), [0, 0.35, 1]), [0, 0], [9, 7], 3.4, 1, PALE);
    patch(b, front, [0, 0], [5, 2.6], gearPaint('glow'), 0.6);
    plate(b, { outline: line([[1, 209, 20], [12, 210, 14], [13, 216, 14], [1, 216, 20]]), lift: [0.5, 0, 0.8], bevel: 0 }, { face: gearPaint('glow'), side: gearPaint('graphiteDeep') });
    prism(b, [line([[13, 211, 13], [14.4, 211, 13], [14.4, 215, 13], [13, 215, 13]]), line([[15, 209, 1], [16.4, 209, 1], [16.4, 213, 1], [15, 213, 1]])], () => 'graphiteDeep');
    prism(b, [line([[-13, 204, 6], [-15, 204, 6], [-15, 202, 6], [-13, 202, 6]]), line([[-5, 199, 20], [-6, 198, 20], [-6, 197, 20], [-5, 197, 20]])], () => 'graphiteDeep', [null, 'steel']);
  });
  const braid = (x: number, tone: GearTone): void => hose(b, curve([point([x, 226, -14]), point([x * 1.3, 214, -24]), [x * 1.4, 196, -26], [x, 178, -20]], 2), 1.8, [JOINT.head, JOINT.head, JOINT.head, JOINT.head, JOINT.chest, JOINT.chest, JOINT.chest], [tone, 'graphiteDeep']);
  braid(-5, 'hazard');
  braid(0, 'graphiteLight');
  braid(5, 'signal');
}

const TAILS: readonly Row[] = [
  [[8, 137, 15], [16, 137, 10], [20, 137, -1], [17, 137, -11], [9, 137, -15], [0, 137, -14]],
  [[9, 118, 19], [21, 118, 14], [26, 118, -1], [22, 118, -14], [11, 118, -20], [0, 118, -17]],
  [[12, 92, 21], [25, 92, 16], [31, 92, -1], [26, 92, -17], [12, 92, -23], [0, 92, -19]],
  [[15, 66, 21], [28, 66, 16], [34, 66, -2], [28, 66, -20], [13, 66, -26], [1.4, 66, -21]],
  [[17, 44, 21], [30, 50, 15], [36, 58, -2], [30, 42, -22], [14, 36, -28], [3, 34, -22]],
];

export function longcoat(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const slim = body.physique === 'female' ? 0.94 : 1;
  const slide = armShift(body);
  const tails = TAILS.map((row) => row.map(([x, y, z]): Point => [x * slim, y, z * slim]));
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const bodice = [on(137, 2.6), on(157, 3), torsoSeam(body, 'chest', [3, 3, 1, 0.6, 1, 3, 3]), torsoSeam(body, 'yoke', [2.6, 2.6, 1.4, 1, 1.4, 2.6, 2.6]), torsoSeam(body, 'collar', 1.6)] as const;
  b.mirror((side) => {
    const { thigh, upperArm, forearm, hand } = limbOf(side);
    shell(b, [loop(on(131, 1), 'cloth', pelvis), loop(bodice[0], ['main', 'main', 'deep', 'deep', 'main', 'main'], chest), loop(bodice[1], ['main', 'light', 'deep', 'deep', 'main', 'main']), loop(bodice[2], ['light', 'light', null, null, 'light', 'light']), loop(bodice[3], ['light', 'light', 'main', 'main', 'light', 'light']), loop(bodice[4])]);
    b.part(chest, () => {
      const low = torsoSeam(body, 'collar', [4, 6, 7, 7, 7, 7, 7]);
      const tall: readonly number[] = [0, 9, 13, 14, 14, 14, 14];
      const stand = (grow: number, lift: number): Row => low.map(([x, y, z], column): Point => [x * grow, y + tall[column]! * lift, z * grow]);
      const some = (tone: GearTone): readonly (GearTone | null)[] => [null, tone, tone, tone, tone, tone];
      const top = stand(1.14, 1);
      shell(b, [loop(moved(low, 0, -6, 0), some('main')), loop(stand(1.08, 0.76), some('graphiteDeep')), loop(top, some('clothDeep')), loop(moved(low, 0, 1, 0).map(([x, y, z]): Point => [x * 0.86, y, z * 0.86]))], { flat: true });
    });
    const tones: readonly GearTone[] = ['light', 'main', 'deep', 'main', 'main'];
    const joints = [pelvis, pelvis, thigh, thigh, thigh] as const;
    const panel = (columns: readonly number[]): void => {
      const pick = (row: Row): Row => columns.map((column) => row[column]!);
      const drop = (row: Row): Row => row.map(([x, y, z]): Point => [x, y - 4, z]);
      shell(b, [loop(drop(pick(tails[4]!)), 'graphiteDeep', thigh), ...[4, 3, 2, 1, 0].map((level) => loop(pick(tails[level]!), level === 0 ? null : columns.slice(0, -1).map((column) => tones[column]!), joints[level]))], { lining: 'clothDeep' });
    };
    panel([0, 1, 2]);
    panel([2, 3, 4, 5]);
    shell(b, [loop(on(131, 1), 'graphiteDeep', pelvis), loop(on(131, 5), 'graphite'), loop(on(139, 4.6), 'graphiteLight'), loop(on(140, 1))], { flat: true });
    const sleeve: readonly GearTone[] = ['main', 'deep', 'deep', 'deep', 'main', 'light'];
    shell(
      b,
      [
        loop(wristSeam(body), 'clothDeep', hand),
        loop(armRow(body, 139, 0.6), 'clothDeep', forearm),
        loop(armRow(body, 139, 4), 'graphiteDeep', forearm),
        loop(armRow(body, 143, 3.8), sleeve, forearm),
        loop(armRow(body, 154, 2.6), side === 1 ? 'hazard' : sleeve, upperArm),
        loop(armRow(body, 158, 2.6), sleeve, upperArm),
        loop(armRow(body, 166, 2), sleeve, upperArm),
        loop(shoulderRing(body, 1.4), sleeve, upperArm),
        loop(armholeSeam(body), null, chest),
      ],
      { closed: true },
    );
    b.part(upperArm, () => {
      const profile = [[20, 193], [33, 190], [40, 182], [39, 176], [31, 178]].map(([x, y]) => [x! + slide, y!] as const);
      prism(b, drawn(profile, 9, -12, 1.6), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(PALE)(facing)), ['graphite', 'graphiteDeep']);
      patch(b, panelAt([39.6 + slide, 179, -1.5], OUTWARD), [0, 0], [10, 2], gearPaint('glow'), 1);
    });
    b.part(chest, () => {
      const harness = inlay([bodice[0], bodice[1], bodice[2], bodice[3]], TORSO.chest, 0.6, 4.4, 1);
      strip(b, ...harness, 'graphiteDeep', AHEAD);
    });
  });
  b.part(chest, () => {
    const at = (x: number, y: number, lift: number): Point => [x, y, torsoFront(body, x, y, lift)[2]];
    for (const y of [145, 157, 169]) mount(b, panelAt(at(0, y, 2.4), AHEAD), [0, 0], [9, 4], 2.4, 0.8, METAL);
    const badge = mount(b, panelAt(at(9, 176, 2.6), AHEAD), [0, 0], [8, 10], 1.6, 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    patch(b, badge, [-1.6, 1.4], [3, 4], gearPaint('graphite'), 0.6);
    patch(b, badge, [0, -3], [6, 1.6], gearPaint('hazard'), 0.6);
    const meter = mount(b, panelAt(at(-10, 163, 2.6), AHEAD), [0, 0], [9, 13], 4, 1.2, FRAME);
    patch(b, meter, [0, 2.4], [5, 4], gearPaint('glow'), 0.6);
    patch(b, meter, [0, -3], [5, 1.6], gearPaint('steelLight'), 0.6);
  });
  b.part(pelvis, () => {
    const front = on(135, 4.8)[0]![2];
    const waist = panelAt([0, 135, front - 1], AHEAD);
    patch(b, mount(b, waist, [0, 0], [10, 9], 3, 1, METAL), [0, 0], [5, 2], gearPaint('glow'), 0.6);
    for (const x of [-13, 12]) mount(b, waist, [x, -3], [8, 11], 3, 1, FRAME);
  });
}

export function conduits(b: ModelBuilder, body: Frame): void {
  const elbow = armRow(body, 134);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('hazard'), fingers: gearPaint('hazard') }, 0.8);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      patch(b, mount(b, panelAt([x + 4, y + 2, z + 0.6], OUTWARD), [0, 0], [8, 8], 2.4, 1, FRAME), [0, 0], [4, 4], gearPaint('glow'), 0.6);
    });
    b.part(forearm, () => {
      const ring = (y: number, radius: number): Row => boxRing(centre, y, 0.4, radius, radius, radius * 0.58);
      casing(b, [ring(124, 5), ring(125, 7), ring(128, 7), ring(129, 5.4), ring(132, 5.4), ring(133, 7.6), ring(136, 7.6), ring(137, 6)], ['steelLight', 'steel', 'steel', 'glow', 'steelLight', 'steel', 'steel']);
    });
  });
}

export function leggings(b: ModelBuilder, body: Frame): void {
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('clothLight') }, { tucked: 36 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    b.part(shin, () => {
      plate(b, { outline: [[6, 68, 7], [16, 68, 7], [16, 82, 7], [14, 85, 7], [8, 85, 7], [6, 82, 7]], lift: [0, 0, 4], bevel: 1.4 }, cladLook(FRAME));
      shell(b, [loop(legRow(body, 50, 0.8), 'graphiteDeep'), loop(legRow(body, 50, 1.8), 'graphiteDeep'), loop(legRow(body, 54, 1.8), 'graphiteDeep'), loop(legRow(body, 54, 0.8))], { closed: true });
    });
    pipe(b, [[21, 112, 2], [21.4, 96, 2], [19.4, 77, 3], [21, 58, 0], [19, 38, 0]], { radius: 1.2, sides: 4, paint: (segment) => gearPaint(segment % 2 === 0 ? 'steelLight' : 'hazard'), groups: [JOINT.pelvis, thigh, shin, shin, shin] });
  });
}

export function boots(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(
      b,
      [
        loop(footRow(body, 0, 0.9), 'rubber', foot),
        loop(toe(4, 1), 'hazard'),
        loop(toe(5.4, 0.8), ['graphite', 'graphite', 'graphiteDeep', 'graphite', 'graphiteDeep', 'graphite']),
        loop(footRow(body, 2, 0.6, 1), ['graphiteLight', 'graphite', 'graphite', 'graphite', 'graphite', 'graphite']),
        loop(shaftRow(body, 24, 2.8), ['graphiteLight', 'graphite', 'graphiteDeep', 'graphiteDeep', 'graphiteDeep', 'graphite'], shin),
        loop(shaftRow(body, 38, 4.6), 'graphiteLight', shin),
        loop(shaftRow(body, 40, 4.6), 'graphiteDeep', shin),
        loop(shaftRow(body, 38, 0.4)),
      ],
      { closed: true, flat: true },
    );
    b.part(foot, () => b.polygon([...footRow(body, 0, 0.9)].reverse(), gearPaint('rubber')));
    b.newSurface();
  });
}

const SLAT = { face: 'graphiteLight', top: 'steel', under: 'graphiteDeep', side: 'graphite' } as const;
const SLATS: readonly (readonly [x: number, wide: number, foot: number, lean: number])[] = [[-25, 11, 104, -3], [-12.5, 11, 88, -1.5], [0, 11, 80, 0], [12.5, 11, 88, 1.5], [25, 11, 104, 3]];

export function cloak(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const slim = body.physique === 'female' ? 0.9 : 1;
  b.part(chest, () => {
    block(b, [-9, 156, -30], [9, 192, -13], 2.4, FRAME);
    const rear = panelAt([0, 174, -30], BEHIND);
    symbol(b, rear, 'eye', { cell: 2, y: 8, lift: 0.8 }, gearPaint('glow'));
    louvres(b, rear, [0, -9], [11, 8], 3, gearPaint('graphiteLight'), 0.6);
    b.mirror(() => prism(b, [[[8, 184, -19], [8, 190, -19], [8, 190, -26], [8, 184, -26]], [[34 * slim, 182, -14], [34 * slim, 188, -14], [34 * slim, 188, -20], [34 * slim, 182, -20]]], toneBy(PALE), [null, 'steel']));
  });
  for (const [x, wide, foot, lean] of SLATS) {
    const back = -32 + Math.abs(x) * 0.3;
    const at = (y: number, drift: number, push: number, depth: number): Row => {
      const [left, right, z] = [(x - wide / 2) * slim + drift, (x + wide / 2) * slim + drift, back - push];
      return [[left, y, z], [right, y, z], [right, y, z - depth], [left, y, z - depth]];
    };
    const middle = (184 + foot) / 2 - 4;
    b.part(chest, () => prism(b, [at(middle + 4, lean * 0.5, 3, 3), at(184, 0, 0, 3)], toneBy(SLAT), ['graphiteDeep', 'graphiteLight']));
    b.part(pelvis, () => prism(b, [at(foot, lean, 7, 3), at(middle, lean * 0.5, 3.4, 3)], toneBy(SLAT), ['graphiteDeep', 'graphiteLight']));
    const face = (y: number, push: number, drift: number): ReturnType<typeof panelAt> => panelAt([x * slim + drift, y, back - push - 3], BEHIND);
    b.part(chest, () => louvres(b, face((middle + 184) / 2 + 2, 1.6, lean * 0.25), [0, 0], [wide * slim - 4, 16], 3, gearPaint('graphiteDeep'), 1.2));
    b.part(pelvis, () => patch(b, face(foot + 7, 6.6, lean * 0.9), [0, 0], [wide * slim - 4, 3], gearPaint('glow'), 1.4));
  }
}

export function resonator(b: ModelBuilder, body: Frame): void {
  const grip = gripOf(body);
  b.part(JOINT.handR, () =>
    b.at({ x: grip[0], y: grip[1], z: grip[2] }, () => {
      barrel(b, [0, 0, -138], [0, 0, 60], turned([[0, 4.4, 'rubber'], [0.05, 3, 'graphiteLight'], [0.08, 2.4, 'graphite'], [0.52, 3.4, 'graphiteLight'], [0.55, 2.6, 'rubber'], [0.84, 3.4, 'graphiteLight'], [0.87, 2.4, 'graphite'], [1, 2.4, 'graphite']]), { sides: 6, start: gearPaint('rubber') });
      const cell = panelAt([4, 0, 38], OUTWARD, [0, 0, 1]);
      block(b, [-4.6, -4.6, 28], [4.6, 4.6, 48], 1.2, FRAME);
      patch(b, { ...cell, centre: [4.6, 0, 38] }, [0, 0], [4, 12], gearPaint('glow'), 0.6);
      patch(b, panelAt([0, 4.6, 38], [0, 1, 0], [0, 0, 1]), [0, 0], [5, 3], gearPaint('hazard'), 0.6);
      for (const [index, radius] of [6.4, 6, 5.4].entries()) barrel(b, [0, 0, 52 + index * 5], [0, 0, 55 + index * 5], turned([[0, radius, 'ink'], [1, radius * 0.7, 'ink']]), { sides: 8, start: gearPaint('steelLight'), end: gearPaint('steelLight'), flat: true });
      for (const side of [1, -1] as const) {
        const path: readonly (readonly [number, number, number])[] = [[2, 66, 4], [11, 74, 4], [13, 104, 3.4], [9, 116, 2]];
        const rings = path.map(([x, z, half]): Row => [[side * (x - half * 0.7), -half, z], [side * (x + half * 0.7), -half, z], [side * (x + half * 0.7), half, z], [side * (x - half * 0.7), half, z]]);
        prism(b, rings, (facing) => (Math.abs(facing[1]) > 0.5 ? 'main' : facing[0] * side > 0 ? 'light' : 'graphiteDeep'), [null, 'steelLight']);
        patch(b, panelAt([side * 10.2, 0, 90], [-side, 0, 0], [0, 0, 1]), [0, 0], [3, 24], gearPaint('glow'), 0.8);
      }
      const shard = (z: number, radius: number): Row => Array.from({ length: 4 }, (_, corner): Point => [Math.cos((corner / 4) * Math.PI * 2) * radius, Math.sin((corner / 4) * Math.PI * 2) * radius, z]);
      prism(b, [shard(80, 0.6), shard(88, 3.4), shard(96, 0.6)], () => 'glow');
      for (const [z, radius] of [[84, 19], [96, 16]] as const)
        for (const [from, to] of [[0.12, 0.38], [0.62, 0.88]] as const) {
          const steps = 3;
          const arc = Array.from({ length: steps + 1 }, (_, step): Point => {
            const angle = (from + ((to - from) * step) / steps) * Math.PI * 2;
            return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
          });
          pipe(b, arc, { radius: 1.8, sides: 4, paint: gearPaint(z === 84 ? 'steelLight' : 'glow'), caps: gearPaint('steel') });
        }
      hose(b, curve([[0, -4, 30], [0, -9, 16], [0, -7, -2], [0, -2, -14]], 2), 1.4);
      b.newSurface();
    }),
  );
}
