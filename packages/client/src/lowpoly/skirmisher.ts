import { fist, footRow, shaftRow, SLOT, trouserLegs } from './body.ts';
import type { ModelBuilder, Point } from './builder.ts';
import { ARM, armholeSeam, armRow, JOINT, LEG, legRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row } from './frame.ts';
import { barrel, curve, drawn, louvres, panelAt, patch, pipe, plate, stencil } from './hardware.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, inlay, loop, mix, shell, strip, type GearTone } from './plating.ts';
import { RIFLE_TILT } from './stance.ts';
import { armShift, block, boxRing, BRIGHT, toneBy, casing, chevrons, CLOTH, FRAME, hose, METAL, mount, OUTWARD, PALE, panelOn, cladLook, prism, SHELL, shifted, turned } from './cladding.ts';

export function hood(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  const point = (at: Point): Point => line([at])[0]!;
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const opening = line([[9, 196, 11], [13, 206, 12], [13, 219, 14], [8, 226, 17], [0, 227, 18]]);
      const rim = line([[12, 195, 9], [17, 206, 11], [17, 221, 13], [10, 230, 18], [0, 231, 20]]);
      const middle = line([[15, 194, -1], [18, 208, 0], [18, 226, 0], [11, 236, 2], [0, 237, 3]]);
      const back = line([[13, 193, -13], [16, 208, -15], [16, 224, -14], [10, 233, -11], [0, 234, -11]]);
      const nape = line([[0, 192, -18], [0, 207, -22], [0, 222, -20], [0, 230, -16], [0, 234, -11]]);
      const across = (from: Row, to: Row, tones: readonly GearTone[]): void => {
        for (let step = 0; step + 1 < from.length; step++) {
          const centre = mix(from[step]!, to[step + 1]!, 0.5);
          b.facet([from[step]!, from[step + 1]!, to[step + 1]!, to[step]!], [centre[0], centre[1] - 212, centre[2] + 2], gearPaint(tones[step]!, { flat: true }));
        }
      };
      b.newSurface();
      across(opening, rim, ['clothDeep', 'clothDeep', 'clothDeep', 'clothDeep']);
      across(rim, middle, ['deep', 'main', 'main', 'light']);
      across(middle, back, ['deep', 'main', 'main', 'light']);
      across(back, nape, ['deep', 'deep', 'main', 'main']);
      b.newSurface();
      shell(
        b,
        [
          loop(line([[0, 189, 10], [6, 189, 9], [11, 192, 4], [12, 195, -3]]), 'graphiteDeep'),
          loop(line([[0, 192, 19], [6, 192, 17], [12, 195, 7], [13, 198, -3]]), ['graphite', 'graphite', 'graphiteDeep']),
          loop(line([[0, 203, 21], [6, 203, 18], [12, 205, 8], [13, 206, -3]]), ['graphiteLight', 'graphiteLight', 'graphite']),
          loop(line([[0, 208, 18], [5, 208, 16], [11, 209, 8], [12, 209, -3]])),
        ],
        { flat: true },
      );
    });
    const brow = plate(b, { outline: line([[-10, 229, 19], [10, 229, 19], [9, 236, 4], [-9, 236, 4]]), lift: [0, 2, 1.6], bevel: 1 }, cladLook(FRAME));
    patch(b, panelOn(brow), [0, -3], [10, 2], gearPaint('hazard'), 0.6);
    barrel(b, point([-6, 214, 14]), point([-6.6, 214, 25]), turned([[0, 5.4, 'graphiteDeep'], [0.4, 7, 'graphiteLight'], [0.85, 7, 'steel'], [1, 5.4, 'steel']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('glow') });
    mount(b, panelAt(point([-7, 224, 18]), AHEAD), [0, 0], [6, 9], 4, 1, PALE);
    const unit = mount(b, panelAt(point([17, 213, -1]), OUTWARD), [0, 0], [13, 15], 4.4, 1.2, FRAME);
    patch(b, unit, [0, 3], [7, 2], gearPaint('glow'), 0.6);
    louvres(b, unit, [0, -2.6], [7, 4], 2, gearPaint('graphiteLight'), 0.6);
    barrel(b, point([8, 199, 14]), point([13, 196, 22]), turned([[0, 4.6, 'graphiteLight'], [0.7, 4.6, 'hazard'], [1, 4.2, 'hazard']]), { sides: 6, end: gearPaint('graphiteDeep') });
    patch(b, panelAt(point([-1, 198, 20]), AHEAD), [0, 0], [7, 2], gearPaint('glow'), 1);
  });
}

export function jacket(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const slide = armShift(body);
  const coat = [
    on([137, 137, 138, 139, 137, 135, 135], 6),
    on([143, 143, 144, 145, 143, 141, 141], 6.4),
    on(160, [7, 7, 5.4, 4, 5.4, 7, 7]),
    torsoSeam(body, 'chest', [5.6, 5.6, 2, 1, 2, 5.4, 5.4]),
    torsoSeam(body, 'yoke', [3.4, 3.4, 2, 1.4, 2, 3.4, 3.4]),
    torsoSeam(body, 'collar', [3, 3, 3, 3, 3, 3, 3]),
  ] as const;
  let pad: Row = [];
  b.mirror((side) => {
    shell(b, [loop(on(130, 1), 'cloth', pelvis), loop(on(139, 1.6), 'clothDeep', pelvis), loop(on(152, 2), ['graphite', 'graphite', null, null, null, null], chest), loop(on(172, 2.6), ['graphite', 'graphite', null, null, null, null]), loop(torsoSeam(body, 'yoke', 1.4), ['graphiteDeep', 'graphiteDeep', null, null, null, null]), loop(torsoSeam(body, 'collar', 1))]);
    const open: readonly (GearTone | null)[] = [null, 'main', 'deep', 'deep', 'main', 'main'];
    shell(b, [
      loop(on(140, 1.4), [null, 'clothDeep', 'clothDeep', 'clothDeep', 'clothDeep', 'clothDeep'], chest),
      loop(coat[0], [null, 'graphite', 'graphite', 'graphite', 'graphite', 'graphite']),
      loop(coat[1], open),
      loop(coat[2], open),
      loop(coat[3], [null, 'light', null, null, 'light', 'light']),
      loop(coat[4], [null, 'light', 'main', 'main', 'light', 'light']),
      loop(coat[5]),
    ]);
    b.part(chest, () => {
      strip(b, ...inlay(coat.slice(0, 5), TORSO.chest, 0, 1.8, 0.8), 'glow', AHEAD);
      const low = torsoSeam(body, 'collar', [5, 7, 8, 7, 7, 7, 7]);
      const tall: readonly number[] = [0, 8, 13, 13, 12, 12, 12];
      const stand = (grow: number, lift: number): Row => low.map(([x, y, z], column): Point => [x * grow, y + tall[column]! * lift, z * grow]);
      const [root, top] = [moved(low, 0, -6, 0), stand(1.12, 1)];
      const some: readonly (GearTone | null)[] = [null, 'main', 'deep', 'deep', 'main', 'main'];
      shell(b, [loop(root, some), loop(stand(1.06, 0.7), [null, 'clothDeep', 'clothDeep', 'clothDeep', 'clothDeep', 'clothDeep']), loop(top)], { flat: true });
      shell(b, [loop(top, [null, 'clothDeep', 'clothDeep', 'clothDeep', 'clothDeep', 'clothDeep']), loop(moved(low, 0, 1, 0).map(([x, y, z]): Point => [x * 0.86, y, z * 0.86]))], { flat: true });
    });
    const { upperArm, forearm, hand } = limbOf(side);
    const sleeve: readonly GearTone[] = side === 1 ? ['main', 'deep', 'deep', 'deep', 'main', 'light'] : ['cloth', 'clothDeep', 'clothDeep', 'clothDeep', 'cloth', 'clothLight'];
    const puff = side === 1 ? 1 : 0.2;
    shell(
      b,
      [
        loop(wristSeam(body), 'clothDeep', hand),
        loop(armRow(body, 133, 1 + 1.6 * puff), 'graphite', forearm),
        loop(armRow(body, 137, 1.4 + 1.8 * puff), sleeve, forearm),
        loop(armRow(body, 148, 1 + 1.6 * puff), sleeve, forearm),
        loop(armRow(body, 155, 1 + 2 * puff), side === 1 ? 'ink' : 'rubber', upperArm),
        loop(armRow(body, 159, 1 + 2 * puff), sleeve, upperArm),
        loop(armRow(body, 167, 1 + 2 * puff), sleeve, upperArm),
        loop(shoulderRing(body, 1.2), sleeve, upperArm),
        loop(armholeSeam(body), null, chest),
      ],
      { closed: true },
    );
  });
  b.part(JOINT.upperArmL, () => {
    const profile = [[20, 194], [34, 190], [43, 180], [42, 168], [34, 171]].map(([x, y]) => [x! + slide, y!] as const);
    prism(b, drawn(profile, 11, -14, 2), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(BRIGHT)(facing)), ['light', 'main']);
    pad = shifted([[42.5, 168, 8], [42.5, 168, -11], [43, 180, -11], [43, 180, 8]], slide);
    stencil(b, panelOn(pad), '24', { cell: 2, lift: 1 }, gearPaint('graphiteDeep'));
  });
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
  b.part(chest, () => {
    for (const [x, tone] of [[-7, 'cloth'], [0, 'clothLight'], [7, 'cloth']] as const) {
      const face = mount(b, panelAt([x, 151, torsoFront(body, x, 151, 2.4)[2]], AHEAD), [0, 0], [6, 13], 4, 1, { ...CLOTH, face: tone });
      patch(b, face, [0, 3], [6, 2], gearPaint('graphiteDeep'), 0.6);
    }
    const tag = mount(b, panelAt([4, 170, torsoFront(body, 4, 170, 2.6)[2]], AHEAD), [0, 0], [6, 8], 1.6, 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    patch(b, tag, [0, 2], [4, 2], gearPaint('hazard'), 0.6);
    patch(b, tag, [0, -1], [4, 1.2], gearPaint('graphite'), 0.6);
  });
  b.part(chest, () => {
    const rear = panelAt([0, 142, torsoRow(body, 142, 6.4)[TORSO.spine]![2]], BEHIND);
    chevrons(b, rear, 3, 6, 3, 2, 'hazard', 1);
  });
}

export function gloves(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('graphite'), fingers: { colour: SLOT.skin } }, 0.6);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      mount(b, panelAt([x + 3.6, y + 3, z + 0.6], OUTWARD), [0, 0], [10, 6], 2.6, 1, SHELL);
    });
    shell(b, [loop(armRow(body, 124.5, 0.4), 'graphiteDeep', forearm), loop(armRow(body, 124.5, 2.4), 'graphiteLight'), loop(armRow(body, 131, 2.6), 'graphiteDeep'), loop(armRow(body, 132, 0.8))], { closed: true });
  });
  const top = armRow(body, 139, 3.4);
  b.part(JOINT.forearmL, () => {
    const face = mount(b, panelAt([top[ARM.outer]![0] - 1.6, 140, 0.4], OUTWARD), [0, 0], [11, 13], 4, 1.2, FRAME);
    patch(b, face, [0, 1.6], [7, 6], gearPaint('glow'), 0.6);
    patch(b, face, [0, -3.6], [7, 1.6], gearPaint('steelLight'), 0.6);
  });
}

export function fatigues(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('clothLight') }, { tucked: 31 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(on(126, 1), 'graphiteDeep', pelvis), loop(on(126, 3), 'graphite'), loop(on(133, 3), 'graphiteLight'), loop(on(134, 0.8))], { flat: true });
    b.part(shin, () => {
      plate(b, { outline: [[5, 68, 6], [17, 68, 6], [18, 80, 6], [15, 85, 6], [7, 85, 6], [4, 80, 6]], lift: [0, 0, 7], bevel: 2 }, cladLook(side === 1 ? BRIGHT : FRAME));
      shell(b, [loop(legRow(body, 72, 0.6), 'graphiteDeep'), loop(legRow(body, 74, 1.8), 'graphiteDeep'), loop(legRow(body, 78, 1.8), 'graphiteDeep'), loop(legRow(body, 79, 0.6))], { closed: true });
      shell(b, [loop(legRow(body, 43, 1), 'ink'), loop(legRow(body, 47, 1.2), 'ink'), loop(legRow(body, 48, 0.4))], { closed: true });
    });
    b.part(thigh, () => {
      const out = legRow(body, 96, 0.8)[LEG.frontOuter]!;
      if (side === 1) {
        const cargo = mount(b, panelAt([out[0] - 1.4, 93, -1], OUTWARD), [0, 0], [13, 15], 4.6, 1.2, CLOTH);
        patch(b, cargo, [0, 4], [12, 2], gearPaint('graphiteDeep'), 0.6);
        return;
      }
      for (const level of [90, 103]) shell(b, [loop(legRow(body, level, 0.8), 'graphiteDeep'), loop(legRow(body, level, 1.8), 'graphiteDeep'), loop(legRow(body, level + 3, 1.8), 'graphiteDeep'), loop(legRow(body, level + 3, 0.8))], { closed: true });
      const holster = mount(b, panelAt([out[0] - 0.6, 95, 0], OUTWARD), [0, 0], [9, 22], 5, 1.4, FRAME);
      patch(b, holster, [0, -7], [5, 2], gearPaint('hazard'), 0.6);
      mount(b, panelAt([out[0] + 1, 110, -1], OUTWARD), [0, 0], [6, 9], 3, 0.8, METAL);
    });
  });
  b.part(pelvis, () => {
    const front = on(129, 3)[0]![2];
    const waist = panelAt([0, 129.5, front - 1], AHEAD);
    patch(b, mount(b, waist, [0, 0], [9, 8], 3, 1, METAL), [0, 0], [4, 2], gearPaint('glow'), 0.6);
    mount(b, waist, [12, -1], [9, 10], 3, 1, CLOTH);
    const tail = [[-11, 126, front], [-7, 126, front], [-8, 100, front + 7], [-12, 100, front + 7]] as const satisfies Row;
    b.newSurface();
    b.facet(tail, AHEAD, gearPaint('graphiteDeep', { flat: true }));
    b.facet(tail, BEHIND, gearPaint('graphiteDeep', { flat: true }));
    b.newSurface();
  });
}

export function treads(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(
      b,
      [
        loop(footRow(body, 0, 1.2), 'graphiteDeep', foot),
        loop(toe(2, 1.4), 'ink'),
        loop(toe(5, 1.4), ['ink', 'glow', 'glow', 'ink', 'ink', 'ink']),
        loop(toe(7, 1.2), 'graphiteDeep'),
        loop(toe(8, 0.8), ['main', 'main', 'cloth', 'main', 'cloth', 'cloth']),
        loop(footRow(body, 2, 0.8, 2), ['cloth', 'graphite', 'graphite', 'main', 'graphite', 'graphite']),
        loop(shaftRow(body, 24, 2.6), 'graphiteDeep', shin),
        loop(shaftRow(body, 29, 3.4), 'graphite', shin),
        loop(shaftRow(body, 35, 4), 'clothDeep', shin),
        loop(shaftRow(body, 35, 0)),
      ],
      { closed: true, flat: true },
    );
    b.part(foot, () => b.polygon([...footRow(body, 0, 1.2)].reverse(), gearPaint('graphiteDeep')));
    b.newSurface();
  });
}

export function pack(b: ModelBuilder, _body: Frame): void {
  b.part(JOINT.chest, () => {
    const profile = [[-12, 148], [12, 148], [14, 152], [14, 181], [10, 187], [-10, 187], [-14, 181], [-14, 152]] as const;
    prism(b, drawn(profile, -13, -21, 0), () => 'graphite');
    prism(b, [...drawn(profile, -21, -29, 0), drawn(profile, -33, -34, 4)[0]!], toneBy(SHELL), [null, 'main']);
    const rear = panelAt([0, 168, -33], BEHIND);
    const bay = mount(b, rear, [0, 3], [17, 17], 2, 1, FRAME);
    for (const [x, tall] of [[-5, 12], [0, 12], [5, 7]] as const) patch(b, bay, [x, tall / 2 - 6], [3, tall], gearPaint('glow'), 0.6);
    patch(b, rear, [0, -11], [16, 2], gearPaint('hazard'), 0.6);
    barrel(b, [-15, 143, -24], [15, 143, -24], turned([[0, 5, 'clothLight'], [0.2, 5, 'graphiteDeep'], [0.26, 5, 'cloth'], [0.74, 5, 'graphiteDeep'], [0.8, 5, 'clothLight'], [1, 5, 'clothLight']]), { sides: 6, start: gearPaint('clothDeep'), end: gearPaint('clothDeep') });
    prism(b, [[[-12, 184, -26], [-10, 184, -26], [-11, 184, -24]], [[-15, 226, -30], [-14, 226, -30], [-14.5, 226, -29]]], () => 'graphiteDeep', [null, 'signal']);
    mount(b, panelAt([13, 166, -22], OUTWARD), [0, 0], [9, 20], 5, 1.2, PALE);
    hose(b, curve([[12, 184, -24], [17, 193, -22], [15, 199, -15]], 2), 1.8);
  });
}

export function railRifle(b: ModelBuilder, body: Frame): void {
  const grip = gripOf(body);
  b.part(JOINT.handR, () =>
    b.at({ x: grip[0], y: grip[1], z: grip[2], pitch: RIFLE_TILT }, () => {
      const receiver = [[-4, 1], [4, 1], [4.6, 9], [2.6, 13], [-2.6, 13], [-4.6, 9]] as const;
      prism(b, drawn(receiver, -24, 14, 1.6), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : facing[1] < -0.4 ? 'graphiteDeep' : 'main'), ['graphite', 'graphite']);
      block(b, [-3, -2, -31], [3, 12, -24], 0, { face: 'rubber', top: 'graphiteLight', under: 'rubber', side: 'rubber' });
      const guard = [[-3, 2], [3, 2], [3.4, 8], [-3.4, 8]] as const;
      prism(b, drawn(guard, 13, 36, 0), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : 'graphite'), [null, 'graphiteDeep']);
      block(b, [-2.4, 8, 14], [2.4, 11.6, 70], 0, METAL);
      block(b, [-2.4, -0.6, 30], [2.4, 3, 70], 0, METAL);
      block(b, [-1, 4, 36], [1, 7.4, 70], 0, { face: 'glow', top: 'glow', under: 'glow', side: 'glow' });
      block(b, [-3.4, -1.6, 68], [3.4, 12.6, 73], 0, FRAME);
      block(b, [-2.6, 15, -12], [2.6, 21, 9], 0, FRAME);
      block(b, [-1.4, 12, -6], [1.4, 15, 3], 0, PALE);
      patch(b, panelAt([0, 18, 9], AHEAD), [0, 0], [4, 4], gearPaint('glow'), 0.6);
      block(b, [-1.8, -9, -4], [1.8, 2, 2], 0, { face: 'rubber', top: 'rubber', under: 'rubber', side: 'rubber' });
      block(b, [-2.4, -10, 7], [2.4, 1, 14], 0, PALE);
      for (const side of [1, -1] as const) {
        const face = panelAt([side * 4.6, 5, -4], [side, 0, 0]);
        patch(b, face, [side * 6, 0], [3, 6], gearPaint('hazard'), 0.6);
        patch(b, face, [side * -4, 1], [12, 2], gearPaint('graphiteDeep'), 0.6);
        patch(b, panelAt([side * 2.4, -4, 10.5], [side, 0, 0]), [0, 0], [3, 6], gearPaint('glow'), 0.6);
      }
      b.newSurface();
    }),
  );
}
