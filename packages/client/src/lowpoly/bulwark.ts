import { fist, footRow, shaftRow, trouserLegs } from './body.ts';
import type { ModelBuilder, Point } from './builder.ts';
import { ARM, armholeSeam, armRow, JOINT, limbOf, moved, shoulderRing, torsoRow, wristSeam, type Frame, type Row } from './frame.ts';
import { barrel, curve, drawn, louvres, panelAt, panelOf, patch, plate, spot, stencil, symbol } from './hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, loop, mix, shell, type GearTone } from './plating.ts';
import { PLANTED_ROLL } from './stance.ts';
import { armShift, block, boxRing, BRIGHT, toneBy, casing, chevrons, clad, FRAME, hose, METAL, mount, OUTWARD, PALE, panelOn, cladLook, prism, SHELL, shifted, suitFit, turned } from './cladding.ts';

export function helmet(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  const jaw: readonly Row[] = [
    line([[0, 191, 12], [6, 191, 11], [11, 193, 5], [13, 194, -4], [9, 194, -12], [0, 194, -14]]),
    line([[0, 194, 19], [8, 194, 17], [14, 196, 7], [15, 197, -5], [11, 197, -15], [0, 197, -18]]),
    line([[0, 205, 20], [9, 205, 18], [15, 206, 8], [16, 206, -5], [12, 206, -16], [0, 206, -19]]),
  ];
  const crown: readonly Row[] = [
    line([[0, 223, 20], [9, 223, 18], [15, 222, 8], [16, 221, -5], [12, 220, -16], [0, 220, -19]]),
    line([[0, 226, 23], [10, 226, 20], [16, 225, 8], [17, 224, -5], [13, 223, -17], [0, 223, -20]]),
    line([[0, 235, 18], [8, 235, 16], [14, 234, 6], [15, 234, -6], [11, 233, -16], [0, 233, -18]]),
    line([[0, 239, 10], [6, 239, 9], [9, 239, 3], [10, 239, -5], [7, 238, -11], [0, 238, -12]]),
  ];
  b.part(JOINT.head, () => {
    b.mirror((side) => {
      shell(
        b,
        [
          loop(jaw[0]!, 'graphiteDeep'),
          loop(jaw[1]!, ['graphite', 'graphite', 'main', 'main', 'main']),
          loop(jaw[2]!, [null, null, 'main', 'main', 'main']),
          loop(crown[0]!, ['edge', 'edge', 'light', 'light', 'light']),
          loop(crown[1]!, 'main'),
          loop(crown[2]!, 'light'),
          loop(crown[3]!),
        ],
        { flat: true },
      );
      b.facet([...crown[3]!, crown[3]![0]!], [0, 1, 0], gearPaint('edge', { flat: true }));
      shell(
        b,
        [
          loop(line([[0, 205, 20], [9, 205, 18], [15, 206, 8], [16, 209, 0]]), 'graphiteDeep'),
          loop(line([[0, 207, 24], [10, 207, 21], [17, 208, 9], [18, 210, 0]]), 'glass'),
          loop(line([[0, 211, 25], [11, 211, 22], [18, 212, 9], [18, 212, 0]]), 'glow'),
          loop(line([[0, 216, 25], [11, 216, 22], [18, 216, 9], [18, 215, 0]]), ['sheen', 'glass', 'glass']),
          loop(line([[0, 223, 21], [9, 223, 19], [16, 222, 9], [17, 219, 0]])),
        ],
        { flat: true },
      );
      const ridge = [...crown.slice(1).map((row) => mix(row[0]!, row[1]!, 3.4 / row[1]![0])), ...[...crown].reverse().map((row) => mix(row[5]!, row[4]!, 3.4 / row[4]![0]))].map(([x, y, z]): Point => [x, 212 + (y - 212) * 1.03, -2 + (z + 2) * 1.04]);
      b.newSurface();
      for (let step = 0; step + 1 < ridge.length; step++) {
        const [from, to] = [ridge[step]!, ridge[step + 1]!];
        b.facet([[0, from[1], from[2]], from, to, [0, to[1], to[2]]], [0, (from[1] + to[1]) / 2 - 212, (from[2] + to[2]) / 2 + 2], gearPaint('graphiteDeep', { flat: true, priority: 1 }));
      }
      b.newSurface();
      barrel(b, point([8, 200, 14]), point([14, 197, 23]), turned([[0, 5.4, 'graphiteLight'], [0.7, 5.4, 'hazard'], [1, 5, 'hazard']]), { sides: 6, end: gearPaint('graphiteDeep') });
      barrel(b, point([15, 213, -6]), point([21, 213, -6]), turned([[0, 7, 'graphite'], [0.6, 7, 'graphiteLight'], [1, 4.6, 'graphiteLight']]), { sides: 6, upward: [0, 1, 0], end: gearPaint(side === 1 ? 'glow' : 'steel'), flat: true });
    });
    const mask = mount(b, panelAt(point([0, 199.5, 17]), AHEAD), [0, 0], [14, 11], 10, 2, FRAME);
    louvres(b, mask, [0, 0], [8, 7], 2, gearPaint('graphiteDeep'), 0.6);
    const lamp = mount(b, panelAt(point([10, 229, 15]), AHEAD), [0, 0], [8, 6], 8, 0, FRAME);
    patch(b, lamp, [0, 0], [5, 3], gearPaint('ink', { glow: true }), 0.6);
    prism(b, [boxRing(...point([19, 216, -8]), 1, 1, 0), boxRing(...point([20, 247, -10]), 1, 1, 0)].map((ring) => [ring[0]!, ring[1]!, ring[4]!, ring[5]!]), () => 'graphiteDeep', [null, 'signal']);
    mount(b, panelAt(point([0, 204, -17]), BEHIND), [0, 0], [12, 12], 8, 1.6, FRAME);
  });
  hose(b, curve([point([-12, 196, 18]), [-19, 188, 21], [-19, 176, 25], [-13, 163, 25]], 2), 2.4, [JOINT.head, JOINT.head, JOINT.chest, JOINT.chest, JOINT.chest, JOINT.chest, JOINT.chest]);
}

export function carapace(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const fit = suitFit(body);
  const hull: readonly Row[] = [
    fit([[0, 151, 12], [9, 151, 12], [16, 152, 8], [19, 153, -1], [16, 153, -10], [9, 152, -12], [0, 152, -11]]),
    fit([[0, 148, 19], [12, 148, 18], [20, 150, 10], [23, 151, -1], [20, 151, -12], [11, 150, -17], [0, 150, -17]]),
    fit([[0, 157, 23], [14, 157, 22], [22, 158, 11], [25, 158, -1], [21, 158, -14], [12, 157, -19], [0, 157, -19]]),
    fit([[0, 177, 22], [14, 178, 21], [21, 179, 10], [22, 180, -1], [20, 180, -13], [12, 180, -19], [0, 180, -19]]),
    fit([[0, 187, 15], [10, 189, 14], [17, 190, 7], [17, 192, -1], [16, 191, -10], [9, 192, -15], [0, 192, -15]]),
    fit([[0, 188, 9], [6, 191, 7], [8, 193, 4], [9, 195, -1], [7, 195, -7], [6, 195, -8], [0, 195, -9]]),
  ];
  const slide = armShift(body);
  let [pec, rib, pad]: [Row, Row, Row] = [[], [], []];
  b.mirror((side) => {
    const ribs = [torsoRow(body, 131, 1), torsoRow(body, 137, 2.6), torsoRow(body, 140, 1), torsoRow(body, 147, 2.6), torsoRow(body, 152, 1)];
    shell(b, ribs.map((row, index) => loop(row, index % 2 === 0 ? 'cloth' : 'clothDeep', index < 3 ? pelvis : chest)), { flat: true });
    b.part(chest, () => {
      shell(b, [loop(hull[0]!, 'graphiteDeep'), loop(hull[1]!, 'graphite'), loop(hull[2]!, 'graphite'), loop(hull[3]!, 'graphite'), loop(hull[4]!, 'graphiteDeep'), loop(hull[5]!)], { flat: true });
      pec = clad(b, hull, [[0.12, 2.12], [0.96, 2.12], [0.96, 2.95], [0.12, 2.95]], 3, 1.2, SHELL);
      clad(b, hull, [[0.14, 3.1], [0.94, 3.1], [0.94, 3.88], [0.14, 3.88]], 2, 1, BRIGHT);
      rib = clad(b, hull, [[0.12, 1.15], [0.94, 1.15], [0.94, 2.02], [0.12, 2.02]], 2, 1, PALE);
      clad(b, hull, [[1.12, 1.3], [1.92, 1.5], [1.92, 2.9], [1.12, 2.9]], 2, 1, SHELL);
      const neck: readonly Row[] = [
        fit([[0, 184, 14], [9, 185, 12], [14, 187, 6], [15, 189, -2], [13, 189, -10], [8, 189, -15], [0, 189, -17]]),
        fit([[0, 188, 17], [9, 189, 15], [15, 191, 7], [16, 192, -2], [14, 192, -11], [8, 192, -17], [0, 192, -19]]),
        fit([[0, 193, 13], [7, 194, 11], [12, 196, 5], [13, 197, -2], [11, 197, -10], [7, 197, -14], [0, 197, -16]]),
      ];
      shell(b, [loop(neck[0]!, 'rubber'), loop(neck[1]!, 'graphiteLight'), loop(neck[2]!)], { flat: true });
    });
    const { upperArm, forearm, hand } = limbOf(side);
    shell(
      b,
      [
        loop(wristSeam(body), 'clothDeep', hand),
        loop(armRow(body, 147, 1.6), 'rubber', forearm),
        loop(armRow(body, 151, 0.4), 'rubber', forearm),
        loop(armRow(body, 155, 1.6), 'cloth', upperArm),
        loop(armRow(body, 166, 1), 'cloth', upperArm),
        loop(shoulderRing(body, 0.6), 'cloth', upperArm),
        loop(armholeSeam(body), null, chest),
      ],
      { closed: true },
    );
    b.part(upperArm, () => {
      const profile = [[18, 196], [35, 192], [44, 183], [44, 167], [36, 164], [21, 175]].map(([x, y]) => [x! + slide, y!] as const);
      const rings = drawn(profile, 14, -17, 3);
      prism(b, rings, (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(SHELL)(facing)), ['main', 'deep']);
      patch(b, panelAt([32 + slide, 179, 14], AHEAD), [0, 0], [14, 1.6], gearPaint('graphiteDeep'), 0.6);
      const face = plate(b, { outline: shifted([[44, 168, 9], [44, 168, -12], [44, 182, -12], [44, 182, 9]], slide), lift: [2.6, 0, 0], bevel: 1 }, cladLook(BRIGHT));
      if (side === 1) pad = face;
      plate(b, { outline: shifted([[20, 195, 8], [33, 192, 8], [33, 192, -11], [20, 195, -11]], slide), lift: [0.6, 2, 0], bevel: 1 }, cladLook(FRAME));
    });
  });
  b.part(JOINT.upperArmL, () => stencil(b, panelOn(pad), '07', { cell: 2, lift: 0.5 }, gearPaint('graphiteDeep')));
  b.part(JOINT.upperArmR, () => chevrons(b, panelOn(pad, -1), 3, 6, 5, 3, 'hazard'));
  b.part(chest, () => {
    const badge = panelOn(pec);
    symbol(b, badge, 'directorate', { cell: 1, y: 3, lift: 0.6 }, gearPaint('graphiteDeep'));
    patch(b, badge, [0, -5], [9, 1.4], gearPaint('hazard'), 0.6);
    const status = panelOn(rib);
    patch(b, status, [0, 0.4], [9, 5], gearPaint('graphiteDeep'), 0.6);
    for (const [x, tall] of [[-3, 1.6], [-0.4, 3], [2.4, 2.2]] as const) patch(b, status, [x, -1.4 + tall / 2], [1.6, tall], gearPaint('glow', { priority: 2 }), 1);
    const slots = panelOn(pec, -1);
    louvres(b, slots, [-2, 4], [6, 5], 2, gearPaint('graphiteDeep'), 0.6);
    const port = panelOn(rib, -1);
    barrel(b, spot(port, 0, 0), spot(port, 0, 0, 4), turned([[0, 4.4, 'graphiteLight'], [1, 3.4, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
  });
}

export function gauntlets(b: ModelBuilder, body: Frame): void {
  const elbow = armRow(body, 144);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  const k = body.physique === 'male' ? 1 : 0.88;
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('graphite'), fingers: gearPaint('graphiteLight') }, 1.2);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      mount(b, panelAt([x + 4 * k, y + 1, z + 0.6], OUTWARD), [0, 0], [13, 13], 4.6 * k, 1.6, SHELL);
    });
    b.part(forearm, () => {
      const tones: readonly GearTone[] = ['main', 'graphite', 'graphite', 'graphiteDeep', 'graphite', 'graphite', 'main', 'light'];
      const cuffs: readonly GearTone[] = ['edge', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'light', 'edge'];
      casing(b, [boxRing(centre, 125, 0, 5 * k, 5, 2), boxRing(centre, 126, 0, 7.6 * k, 7.6, 2.6), boxRing(centre, 146, -0.5, 10 * k, 9.6, 3), boxRing(centre, 149, -0.5, 7 * k, 7, 2)], ['graphiteDeep', tones, cuffs]);
      const [low, high] = [boxRing(centre, 129, 0, 8 * k, 8, 2.6), boxRing(centre, 144, -0.4, 9.8 * k, 9.4, 3)];
      const face = panelOf(plate(b, { outline: [low[0]!, low[1]!, high[1]!, high[0]!], lift: [2, 0, 0], bevel: 0.9 }, cladLook(side === 1 ? FRAME : BRIGHT)));
      if (side === 1) {
        patch(b, face, [0, 2.6], [7, 2], gearPaint('glow'), 0.6);
        patch(b, face, [-1.4, -1], [4, 2], gearPaint('glow'), 0.6);
      } else louvres(b, face, [0, 0], [7, 8], 3, gearPaint('graphiteDeep'), 0.6);
    });
  });
}

export function legguards(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  const k = body.physique === 'male' ? 1 : 0.95;
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('rubber') }, { cut: 60 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(torsoRow(body, 123, 1), 'graphiteDeep', pelvis), loop(torsoRow(body, 123, 4.4), 'graphite'), loop(torsoRow(body, 133, 4.4), 'graphiteLight'), loop(torsoRow(body, 134, 1))], { flat: true });
    b.part(thigh, () => {
      plate(b, { outline: ([[4, 107, 13], [15, 109, 11], [17, 87, 10], [5, 85, 13]] as const).map(([x, y, z]): Point => [x * k, y, z]), lift: [0.6, 0, 3], bevel: 1.2 }, cladLook(SHELL));
      barrel(b, [18, 109, -1], [24, 109, -1], turned([[0, 6, 'graphiteLight'], [1, 4.6, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
      mount(b, panelAt([18, 94, -1], OUTWARD), [0, 0], [7, 26], 4.4, 1, PALE);
    });
    b.part(shin, () => {
      const ring = (y: number, halfX: number, halfZ: number, cut: number, z: number): Row => boxRing(11, y, z, halfX * k, halfZ, cut);
      casing(b, [ring(25, 6, 7, 2, -3), ring(26, 8, 9, 3, -3), ring(62, 10.6, 11.4, 3.6, -2.4), ring(66, 8.4, 9, 3, -2.4)], ['graphiteDeep', ['graphiteLight', 'graphite', 'graphite', 'graphite', 'graphite', 'graphite', 'graphite', 'graphiteLight'], 'graphiteLight']);
      const guard = panelOf(plate(b, { outline: [[5, 30, 6], [17, 30, 6], [20, 58, 8.6], [15, 63, 8.8], [7, 63, 8.8], [2.4, 58, 8.6]], lift: [0, 0, 3.4], bevel: 1.4 }, cladLook(SHELL)));
      louvres(b, guard, [0, 7], [7, 5], 2, gearPaint('graphiteDeep'), 0.6);
      plate(b, { outline: [[5, 69, 5], [17, 69, 5], [18.4, 76, 5], [16, 85, 5], [6, 85, 5], [3.6, 76, 5]], lift: [0, 0, 11], bevel: 2.6 }, cladLook(BRIGHT));
      barrel(b, [17, 77, 0], [23.4, 77, 0], turned([[0, 5.6, 'graphiteLight'], [1, 4.2, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
      mount(b, panelAt([20, 50, -2.4], OUTWARD), [0, 0], [7, 34], 3.4, 1, PALE);
    });
  });
  b.part(pelvis, () => {
    const front = torsoRow(body, 128, 4.4)[0]![2];
    const waist = panelAt([0, 128, front - 1], AHEAD);
    patch(b, mount(b, waist, [0, 0], [12, 14], 4.4, 1.6, SHELL), [0, 0], [6, 2], gearPaint('glow'), 0.6);
    for (const x of [-12, 12]) mount(b, waist, [x, -1], [8, 13], 3.4, 1, FRAME);
    barrel(b, [-25, 118, 5], [-25, 138, 5], turned([[0, 4, 'steelLight'], [0.2, 3.4, 'glow'], [0.8, 4, 'steelLight'], [1, 4, 'steel']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steelLight'), flat: true });
  });
}

export function magBoots(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    b.part(limbOf(side).foot, () => {
      const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
      const ankle = footRow(body, 2, 1.4).map(([x, , z], column): Point => [x, column < 2 ? 15 : 17, z]);
      shell(
        b,
        [
          loop(footRow(body, 0, 1.6), 'rubber'),
          loop(toe(5, 1.6), 'graphiteLight'),
          loop(toe(6, 1), ['main', 'main', 'graphite', 'graphite', 'graphite', 'main']),
          loop(toe(11, 0.8), ['light', 'graphite', 'graphite', 'graphite', 'graphite', 'graphite']),
          loop(ankle, ['graphite', 'graphite', 'graphite', 'graphite', 'graphite', 'graphite']),
          loop(shaftRow(body, 28, 2.6), 'graphiteDeep'),
          loop(shaftRow(body, 29, 0.6)),
        ],
        { closed: true, flat: true },
      );
      b.polygon([...footRow(body, 0, 1.6)].reverse(), gearPaint('rubber'));
      b.newSurface();
      const clamp = mount(b, panelAt([18, 7, -2], OUTWARD), [0, 0], [12, 10], 4.4, 1.4, PALE);
      patch(b, clamp, [0, 0], [6, 2.4], gearPaint('glow'), 0.6);
    });
  });
}

export function barrier(b: ModelBuilder, _body: Frame): void {
  b.part(JOINT.chest, () => {
    const profile = [[-11, 152], [11, 152], [15, 157], [15, 185], [10, 190], [-10, 190], [-15, 185], [-15, 157]] as const;
    prism(b, drawn(profile, -18, -24, 0), () => 'graphite');
    prism(b, [...drawn(profile, -24, -36, 0), drawn(profile, -40, -41, 4)[0]!], toneBy(SHELL), [null, 'main']);
    const rear = panelAt([0, 171, -40], BEHIND);
    barrel(b, spot(rear, 0, 4), spot(rear, 0, 4, 4), turned([[0, 8, 'graphiteLight'], [0.7, 7, 'glow'], [0.7, 4.4, 'graphiteDeep'], [1, 3, 'graphiteDeep']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('steel'), flat: true });
    louvres(b, rear, [0, -11], [14, 5], 2, gearPaint('graphiteDeep'), 0.6);
    b.mirror(() => {
      barrel(b, [13, 184, -30], [21, 221, -34], turned([[0, 4, 'graphiteLight'], [0.3, 2.8, 'graphiteDeep'], [0.62, 2.8, 'glow'], [0.9, 2.8, 'graphiteLight'], [1, 1.6, 'graphiteLight']]), { sides: 5, end: gearPaint('steel') });
      hose(b, curve([[12, 158, -32], [21, 154, -26], [22, 158, -13]], 2), 2);
    });
  });
}

export function powerHammer(b: ModelBuilder, body: Frame): void {
  const grip = gripOf(body);
  b.part(JOINT.handR, () =>
    b.at({ x: grip[0], y: grip[1], z: grip[2], roll: PLANTED_ROLL }, () => {
      barrel(b, [0, 0, -26], [0, 0, 92], turned([[0, 3, 'graphiteLight'], [0.08, 2.4, 'rubber'], [0.33, 3.6, 'graphiteLight'], [0.37, 2.4, 'rubber'], [0.64, 3.2, 'steel'], [1, 3.2, 'steel']]), { sides: 6, start: gearPaint('steel') });
      block(b, [-5, -5, 56], [5, 5, 76], 0, FRAME);
      const profile = [[-9, -15], [9, -15], [9, 12], [6, 17], [-6, 17], [-9, 12]] as const;
      prism(b, drawn(profile, 90, 122, 3), (facing) => (facing[1] > 0.5 ? 'deep' : facing[2] < -0.3 ? 'light' : 'main'), ['light', 'dark']);
      block(b, [-7, 16, 94], [7, 24, 118], 0, FRAME);
      for (const z of [98, 114]) barrel(b, [0, -13, z], [0, -24, z], turned([[0, 4, 'steelLight'], [1, 4, 'steelLight']]), { sides: 6 });
      block(b, [-12, -32, 87], [12, -23, 125], 2.4, METAL, { bottom: gearPaint('steelLight') });
      for (const side of [1, -1] as const) {
        const down: Point = [0, 0, -1];
        const face = panelAt([side * 9, -1.5, 106], [side, 0, 0], down);
        stencil(b, face, '07', { cell: 3, y: 1.5, lift: 0.6 }, gearPaint('graphiteDeep'));
        patch(b, face, [0, -9], [22, 2], gearPaint('hazard'), 0.6);
        patch(b, panelAt([side * 5, 0, 66], [side, 0, 0], down), [0, 0], [5, 12], gearPaint('glow'), 0.6);
        const rim = panelAt([side * 12, -27.5, 106], [side, 0, 0], down);
        chevrons(b, { ...rim, right: rim.up, up: rim.right }, 4, 8, 3.4, 2, 'hazard');
        louvres(b, panelAt([side * 7, 20, 106], [side, 0, 0], [0, 1, 0]), [0, 0], [18, 5], 2, gearPaint('glow'), 0.6);
      }
      hose(b, curve([[0, 5, 62], [0, 14, 74], [0, 14, 92]], 2), 2);
    }),
  );
}
