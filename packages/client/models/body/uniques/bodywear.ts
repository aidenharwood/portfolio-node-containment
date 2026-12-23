import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import { barrel, chamfered, curve, disc, drawn, hoop, louvres, panelAt, patch, pipe, plate, spot, stencil, symbol, type Panel } from '../../kit/hardware.ts';
import { fist, footRow, shaftRow } from '../body.ts';
import { armShift, block, boxRing, casing, chevrons, cladLook, FRAME, hose, METAL, mount, OUTWARD, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Build } from '../forms.ts';
import { ARM, armRow, limbOf, moved, torsoFront, torsoRow, type Row } from '../frame.ts';
import { fin, GOLD, rivets, spike, STRAP } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, loop, shell } from '../plating.ts';
import { robe, VIGIL } from '../adept/longcoats.ts';

const bittenGloves: Build = (b, body) => {
  const arm = (level: number, pad: number): Row => armRow(body, level, pad);
  b.mirror((side) => {
    const { hand, forearm } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('strap'), back: gearPaint('main'), fingers: gearPaint('light') }, 1.6);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      const back = panelAt([x + 4.6, y + 2, z + 0.6], OUTWARD);
      for (const [u, v] of [[-3, 3], [0, 4.4], [3, 3], [-2, -2], [2, -2]] as const) patch(b, back, [u, v], [1.6, 2.4], gearPaint('graphiteDeep'), 0.9);
      if (side === 1) spike(b, spot(back, 4, -4, 0), spot(back, 6, -7, 8), 1.6, ['bone', 'bone']);
    });
    b.part(forearm, () => {
      shell(b, [loop(arm(125, 0.4), 'deep'), loop(arm(125, 3.4), 'main'), loop(arm(141, 5), 'strap'), loop(arm(144, 5), 'deep'), loop(arm(144, 0.8))], { closed: true, flat: true });
      const centre = (arm(134, 0)[ARM.outer]![0] + arm(134, 0)[ARM.inner]![0]) / 2;
      for (const y of [129, 134]) barrel(b, [centre, y, 0.4], [centre, y + 2.4, 0.4], turned([[0, 10, 'copper'], [1, 10, 'copper']]), { sides: 8, start: gearPaint('copper'), end: gearPaint('copper') });
    });
  });
};

const bellhopFists: Build = (b, body) => {
  const outer = (armRow(body, 134)[ARM.outer]![0] + armRow(body, 134)[ARM.inner]![0]) / 2;
  b.mirror((side) => {
    const { hand, forearm } = limbOf(side);
    b.part(hand, () => {
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      block(b, [x - 9, y - 11, z - 11], [x + 9, y + 9, z + 12], 3, SHELL);
      for (const lane of [-6, 0, 6]) block(b, [x - 8, y - 15, z + lane - 2.6], [x + 9, y - 9, z + lane + 2.6], 1, FRAME);
      const face = panelAt([x + 9, y - 1, z], OUTWARD);
      chevrons(b, { ...face, right: face.up, up: face.right }, 3, 6, 6, 3, 'graphiteDeep');
    });
    b.part(forearm, () => {
      casing(b, [boxRing(outer, 122, 0, 7, 7, 2), boxRing(outer, 124, 0, 9.6, 9.6, 3), boxRing(outer, 144, 0, 11.4, 11, 3), boxRing(outer, 147, 0, 8, 8, 2)], ['graphiteDeep', ['main', 'graphite', 'graphite', 'graphiteDeep', 'graphite', 'graphite', 'main', 'light'], 'light']);
      const panel = mount(b, panelAt([outer + 10, 134, 0], OUTWARD), [0, 0], [14, 16], 3, 1.2, { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'steel' });
      for (const [index, [u, v]] of ([[-3, 4.6], [3, 4.6], [-3, 0], [3, 0], [-3, -4.6], [3, -4.6]] as const).entries()) disc(b, { ...panel, centre: spot(panel, u, v) }, 1.9, 6, gearPaint(index === (side === 1 ? 1 : 4) ? 'glow' : 'ink'), 0.8);
    });
  });
};

const skateBoots: Build = (b, body) => {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(b, [
      loop(footRow(body, 0, 1, 5), 'steel', foot),
      loop(toe(8, 1.2), 'main'),
      loop(toe(12, 0.8), ['light', 'main', 'strap', 'main', 'strap', 'light']),
      loop(footRow(body, 2, 0.8, 4), ['ink', 'main', 'main', 'strap', 'main', 'main']),
      loop(shaftRow(body, 26, 2.8), 'main', shin),
      loop(shaftRow(body, 39, 4), 'ink', shin),
      loop(shaftRow(body, 42, 4), 'main', shin),
      loop(shaftRow(body, 40, 0.4)),
    ], { closed: true, flat: true });
    b.part(foot, () => {
      b.polygon([...footRow(body, 0, 1, 5)].reverse(), gearPaint('steel'));
      b.newSurface();
      for (const z of [-7, 11]) for (const x of [6, 16]) barrel(b, [x - 2.6, 3.4, z], [x + 2.6, 3.4, z], turned([[0, 3.4, 'graphiteDeep'], [0.3, 4, 'rubber'], [1, 4, 'graphite']]), { sides: 8, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
      block(b, [7, 3, 20], [15, 9, 24], 1, STRAP);
      const tag = panelAt([18.6, 24, -4], OUTWARD);
      patch(b, tag, [0, 0], [8, 5], gearPaint('ink'), 2);
      patch(b, tag, [0, 0], [5, 1.4], gearPaint('graphiteDeep', { priority: 2 }), 2.4);
    });
  });
};

const linemansTreads: Build = (b, body) => {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(b, [
      loop(footRow(body, 0, 3), 'rubber', foot),
      loop(toe(7, 3.4), 'graphiteLight'),
      loop(toe(8, 1.4), ['main', 'main', 'main', 'deep', 'main', 'main']),
      loop(footRow(body, 2, 1.4, 3), ['light', 'main', 'main', 'deep', 'main', 'main']),
      loop(shaftRow(body, 26, 3), 'main', shin),
      loop(shaftRow(body, 46, 4.6), 'light', shin),
      loop(shaftRow(body, 50, 4.6), 'deep', shin),
      loop(shaftRow(body, 48, 0.4)),
    ], { closed: true, flat: true });
    b.part(foot, () => {
      b.polygon([...footRow(body, 0, 3)].reverse(), gearPaint('rubber'));
      b.newSurface();
      for (const z of [-10, -2, 6, 14]) block(b, [19, 0, z - 1.6], [22.4, 6, z + 1.6], 0, { face: 'rubber', top: 'graphite', under: 'rubber', side: 'rubber' });
      patch(b, panelAt([20, 5, 2], OUTWARD), [0, 0], [16, 1.4], gearPaint('glow'), 3);
    });
    b.part(shin, () => {
      for (const y of [27, 33, 39]) pipe(b, [[5, y, 6], [11, y + 2, 9.6], [17, y, 6]], { radius: 1.1, sides: 4, paint: gearPaint('copper') });
      barrel(b, [19, 34, -4], [26, 34, -4], turned([[0, 4.4, 'ink'], [0.4, 3, 'ink'], [0.5, 5, 'ink'], [0.8, 3, 'ink'], [1, 4, 'ink']]), { sides: 7, end: gearPaint('glow'), flat: true });
    });
  });
};

const mothWings: Build = (b, body) => {
  const slim = body.physique === 'female' ? 0.92 : 1;
  b.part(JOINT.chest, () => {
    for (const [y, grow] of [[193, 0], [187, 2]] as const) for (let step = 0; step < 9; step++) {
      const turn = ((step - 4) / 4.4) * 1.9;
      const [x, z] = [Math.sin(turn) * (17 + grow) * slim, -Math.cos(turn) * (17 + grow) - 2];
      spike(b, [x * 0.8, y + 3, z * 0.8], [x * 1.35, y - 6, z * 1.35], 4.4, ['edge', step % 2 ? 'light' : 'edge'], 4);
    }
  });
  b.part(JOINT.drape, () => b.mirror(() => {
    const wing = (points: Row, tones: readonly ['main' | 'light' | 'deep', 'main' | 'light' | 'deep'], eye: Point, size: number): void => {
      const root = points[0]!;
      for (let step = 1; step + 1 < points.length; step++) plate(b, { outline: [root, points[step]!, points[step + 1]!], lift: [0, 0, -1.4] }, { face: gearPaint(tones[step % 2]!), back: gearPaint(tones[(step + 1) % 2]!), side: gearPaint('edge') });
      for (const [out, lift] of [[BEHIND, 2.4], [AHEAD, 1]] as const) {
        const spotOn = panelAt(eye, out);
        disc(b, spotOn, size, 8, gearPaint('cloth', { priority: 1 }), lift);
        disc(b, spotOn, size * 0.62, 7, gearPaint('glow', { priority: 2 }), lift + 0.4);
        disc(b, spotOn, size * 0.26, 6, gearPaint('graphiteDeep', { priority: 3 }), lift + 0.8);
      }
    };
    wing(([[4, 184, -25], [16, 200, -28], [42, 218, -36], [62, 208, -42], [60, 182, -42], [40, 164, -36], [14, 164, -28]] as const).map(([x, y, z]): Point => [x * slim, y, z]), ['main', 'light'], [42 * slim, 193, -37], 8);
    wing(([[4, 172, -25], [30, 166, -33], [48, 144, -38], [44, 116, -38], [28, 98, -35], [14, 118, -30], [6, 142, -26]] as const).map(([x, y, z]): Point => [x * slim, y, z]), ['deep', 'main'], [31 * slim, 132, -35.4], 7);
    pipe(b, [[5, 180, -26], [30, 198, -34], [60, 206, -43]].map(([x, y, z]): Point => [x! * slim, y!, z!]), { radius: [1.8, 1.2, 0.5], sides: 4, paint: gearPaint('edge') });
  }));
  b.part(JOINT.chest, () => prism(b, drawn([[-5, 158], [5, 158], [7, 174], [4, 192], [-4, 192], [-7, 174]], -17, -28, 3), toneBy({ face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' }), ['clothDeep', 'cloth']));
};

const tenantsCoat: Build = (b, body) => {
  robe(b, body, { ...VIGIL, body: ['main', 'light', 'deep'], yoke: ['light', 'light'], skirt: ['main', 'main', 'deep', 'main', 'main'], hem: 'deep', edge: 'glow', lining: 'cloth', foot: 48, spread: 1.1, collar: 1.3, harness: null, belt: ['strap', 'rubber'], cuff: 1.2, sleeve: ['main', 'deep', 'light'], cap: ['light', 'main', 'edge'], band: () => 'gold' });
  const key = (panel: Panel, size: number, swing: number): void => {
    pipe(b, [spot(panel, 0, 0, 1), spot(panel, swing, -size * 1.6, 1.4)], { radius: 0.9, sides: 4, paint: gearPaint('goldLight') });
    hoop(b, { ...panel, centre: spot(panel, 0, size * 0.5, 0.6) }, [size * 0.24, size * 0.56], 0, 5, { face: gearPaint('goldLight'), back: gearPaint('gold') });
    patch(b, panel, [swing + size * 0.2, -size * 1.4], [size * 0.5, size * 0.4], gearPaint('gold'), 2.4);
  };
  const front = (x: number, y: number): Panel => panelAt([x, y, torsoFront(body, x, y, 4)[2]], AHEAD);
  b.part(JOINT.chest, () => {
    const badge = mount(b, front(9, 174), [0, 0], [13, 11], 2, 0.8, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    stencil(b, badge, '13', { cell: 1.3, lift: 0.6 }, gearPaint('signal'));
    for (const [x, y, size] of [[-12, 176, 6], [-6, 169, 6], [-12, 158, 6], [8, 160, 6]] as const) key(front(x, y), size, (x % 3) * 0.4);
  });
  b.part(JOINT.pelvis, () => {
    const waist = torsoRow(body, 135, 5)[0]![2];
    hoop(b, panelAt([-15, 128, waist - 2], AHEAD), [5, 6.4], 0, 7, { face: gearPaint('steelLight'), back: gearPaint('steelLight') });
    for (const x of [-20, -15, -10]) key(panelAt([x, 120, waist], AHEAD), 5, (x + 15) * 0.5);
    mount(b, panelAt([0, 135, waist - 1], AHEAD), [0, 0], [10, 9], 3, 1, GOLD);
  });
};

const goodBoy: Build = (b, body) => {
  const slide = armShift(body);
  b.mirror((side) => b.part(limbOf(side).upperArm, () => {
    const at = (x: number, y: number, z: number): Point => [x + slide, y, z];
    prism(b, drawn([[17, 198], [35, 195], [47, 184], [46, 167], [38, 164], [24, 176]].map(([x, y]) => [x! + slide, y!] as const), 14, -16, 2.6), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(SHELL)(facing)), ['main', 'deep']);
    if (side === -1) return rivets(b, panelAt(at(46, 176, -1), OUTWARD), [[-8, 4], [8, 4], [-8, -4], [8, -4]], 2.4);
    block(b, at(27, 190, -9), at(50, 209, 11), 4, SHELL);
    block(b, at(31, 190, 9), at(46, 201, 27), 2.4, { face: 'light', top: 'edge', under: 'deep', side: 'deep' });
    block(b, at(32, 185, 9), at(45, 189.6, 23), 1, FRAME);
    block(b, at(35, 197, 25), at(42, 202, 29), 1, { face: 'graphiteDeep', top: 'graphite', under: 'graphiteDeep', side: 'graphiteDeep' });
    for (const x of [30, 47]) {
      fin(b, [at(x - 4, 207, 0), at(x + 4, 207, 0), at(x + (x - 38) * 0.4, 224, -5)], 3, SHELL);
      patch(b, panelAt(at(x < 38 ? 32 : 45, 204, 11), AHEAD), [0, 0], [4, 3], gearPaint('glow'), 0.8);
    }
    for (const x of [33, 36.4, 40, 43.4]) spike(b, at(x, 190.4, 26), at(x, 185.6, 26.4), 1.3, ['bone', 'bone'], 3);
    pipe(b, [at(38, 189, 16), at(38.6, 184, 26), at(39, 179, 26)], { radius: [2, 2.4, 1.6], sides: 4, paint: gearPaint('signal', { flat: true }) });
  }));
};

const wetFloor: Build = (b) => {
  b.part(JOINT.chest, () => {
    for (const [z, lean] of [[-21, 0], [-31, 6]] as const) prism(b, [0, 3].map((deep) => ([[-24, 126, z - lean], [24, 126, z - lean], [13, 206, z], [-13, 206, z]] as const).map(([x, y, depth]): Point => [x, y, depth - deep])), () => 'hazard', ['hazard', 'hazard']);
    const rear = panelAt([0, 166, -36.6], [0, 0.06, -1]);
    plate(b, { outline: [[-14, -11], [14, -11], [0, 14]].map(([x, y]) => spot(rear, x!, y! + 6)), lift: [0, 0, -1.4] }, { face: gearPaint('graphiteDeep'), side: gearPaint('graphiteDeep') });
    patch(b, rear, [0, 7], [3, 9], gearPaint('hazard'), 2);
    patch(b, rear, [0, -1], [3, 3], gearPaint('hazard'), 2);
    stencil(b, rear, 'WET', { cell: 2, y: -16, lift: 1.4 }, gearPaint('graphiteDeep'));
    stencil(b, rear, 'FLOOR', { cell: 1.6, y: -28, lift: 2 }, gearPaint('graphiteDeep'));
    block(b, [-7, 203, -35], [7, 210, -21], 1.4, { face: 'hazard', top: 'hazard', under: 'graphiteDeep', side: 'graphiteDeep' });
  });
};

const boilerPack: Build = (b) => {
  b.part(JOINT.chest, () => {
    prism(b, drawn([[-13, 148], [13, 148], [14, 186], [-14, 186]], -15, -22, 0), () => 'graphite', ['graphiteDeep', 'graphiteDeep']);
    b.mirror((side) => {
      barrel(b, [12, 138, -33], [12, 200, -33], turned([[0, 6, 'steel'], [0.06, 11, 'main'], [0.3, 11.6, 'goldLight'], [0.36, 11.6, 'main'], [0.62, 11.6, 'goldLight'], [0.68, 11.6, 'light'], [0.9, 10, 'light'], [1, 5, 'light']]), { sides: 9, start: gearPaint('steel'), end: gearPaint('goldLight'), flat: true });
      pipe(b, [[12, 199, -33], [13, 212, -33], [side === 1 ? 24 : 17, 219, -35], [side === 1 ? 26 : 19, 240, -36]], { radius: 3, sides: 6, paint: (segment) => gearPaint(segment === 1 ? 'goldLight' : 'graphiteLight') });
      barrel(b, side === 1 ? [26, 238, -36] : [19, 238, -36], side === 1 ? [26, 248, -36] : [19, 248, -36], turned([[0, 4, 'steelLight'], [0.5, 5.4, 'steelLight'], [1, 5, 'steelLight']]), { sides: 7, start: gearPaint('steel'), end: gearPaint('glow'), flat: true });
      hose(b, curve([[20, 150, -32], [29, 152, -22], [28, 166, -8], [19, 172, 6]], 2), 2.2, undefined, ['copper', 'gold']);
    });
    const gauge = panelAt([0, 180, -44], BEHIND);
    block(b, [-5, 150, -43], [5, 190, -24], 1, FRAME);
    barrel(b, gauge.centre, spot(gauge, 0, 0, 3), turned([[0, 8, 'gold'], [1, 7, 'goldLight']]), { sides: 10, end: gearPaint('ink'), flat: true });
    patch(b, gauge, [1.4, 1.4], [5, 1.2], gearPaint('signal'), 3.8);
    louvres(b, panelAt([0, 160, -43], BEHIND), [0, 0], [8, 12], 3, gearPaint('glow'), 0.8);
  });
};

const spareHands: Build = (b) => {
  b.part(JOINT.chest, () => {
    prism(b, drawn(chamfered([0, 172], [26, 34], 6), -15, -30, 3), toneBy(SHELL), ['graphiteDeep', 'main']);
    const hub = panelAt([0, 172, -30], BEHIND);
    disc(b, hub, 7, 8, gearPaint('graphiteDeep'), 0.6);
    disc(b, hub, 4.6, 8, gearPaint('glow'), 1.2);
    b.mirror(() => {
      const arms: readonly Row[] = [[[10, 184, -26], [34, 214, -36], [54, 226, -14], [52, 214, 18]], [[11, 164, -26], [40, 172, -38], [60, 158, -18], [58, 146, 12]]];
      for (const path of arms) {
        const [, elbow, wrist, tip] = path as readonly [Point, Point, Point, Point];
        pipe(b, path, { radius: [4, 3.2, 3, 2.4], sides: 6, paint: (segment) => gearPaint(segment === 1 ? 'light' : 'main', { flat: true }) });
        for (const joint of [elbow, wrist]) barrel(b, [joint[0], joint[1] - 5, joint[2]], [joint[0], joint[1] + 5, joint[2]], turned([[0, 5, 'graphiteLight'], [1, 5, 'graphiteLight']]), { sides: 7, start: gearPaint('steel'), end: gearPaint('glow'), flat: true });
        for (const [dx, dy] of [[-4, 4], [4, 4], [0, -5]] as const) pipe(b, [tip, [tip[0] + dx * 1.6, tip[1] + dy * 1.4, tip[2] + 8], [tip[0] + dx * 0.6, tip[1] + dy * 0.5, tip[2] + 17]], { radius: [2, 1.6, 0.6], sides: 4, paint: (segment) => gearPaint(segment ? 'steelLight' : 'graphiteLight', { flat: true }) });
      }
    });
  });
};

const pocketRat: Build = (b, body) => {
  const slide = armShift(body);
  b.part(JOINT.chest, () => b.at({ x: 24 + slide, y: 197, z: 0, yaw: 0.34 }, () => {
    barrel(b, [0, 5, -9], [0, 6, 7], turned([[0, 3, 'deep'], [0.3, 6, 'main'], [0.7, 5.4, 'main'], [1, 3.6, 'light']]), { sides: 7, start: gearPaint('deep'), end: gearPaint('light'), flat: true });
    barrel(b, [0, 10, 5], [0, 8.4, 16], turned([[0, 3.6, 'main'], [0.4, 4.4, 'main'], [1, 1.2, 'light']]), { sides: 6, start: gearPaint('main'), end: gearPaint('signal'), flat: true });
    for (const side of [1, -1]) {
      disc(b, panelAt([side * 3.6, 14.6, 6.4], AHEAD), 2.8, 6, gearPaint('light'), 0.6);
      disc(b, panelAt([side * 3.6, 14.6, 6.4], BEHIND), 2.8, 6, gearPaint('main'), 0);
      patch(b, panelAt([side * 3, 10.6, 11], [side, 0.2, 0.8]), [0, 0], [1.6, 1.6], gearPaint('glow'), 0.8);
      block(b, [side * 4 - 1.4, -0.6, 1], [side * 4 + 1.4, 2, 6], 0, { face: 'light', top: 'light', under: 'main', side: 'main' });
    }
    pipe(b, [[0, 4, -9], [-5, 2, -16], [-10, -6, -17], [-7, -15, -18]], { radius: [1.4, 1.1, 0.8, 0.5], sides: 4, paint: gearPaint('clothLight') });
    barrel(b, [0, 7.4, -1], [0, 8, 2.4], turned([[0, 6.6, 'cloth'], [1, 6.2, 'cloth']]), { sides: 7, start: gearPaint('cloth'), end: gearPaint('cloth') });
  }));
};

const luckyCat: Build = (b, body) => {
  const slide = armShift(body);
  b.part(JOINT.chest, () => b.at({ x: 25 + slide, y: 196, z: -1, yaw: 0.2 }, () => {
    barrel(b, [0, 0, 0], [0, 13, 0], turned([[0, 6.4, 'light'], [0.4, 7.4, 'edge'], [1, 4.6, 'edge']]), { sides: 8, start: gearPaint('main'), end: gearPaint('edge'), flat: true });
    barrel(b, [0, 12, 0], [0, 23, 1], turned([[0, 5.4, 'signal'], [0.12, 5.6, 'edge'], [0.5, 7.2, 'edge'], [1, 4.4, 'edge']]), { sides: 8, end: gearPaint('edge'), flat: true });
    for (const side of [1, -1]) {
      fin(b, [[side * 2, 21, 1], [side * 6.4, 20, 1], [side * 5.4, 27, 0]], 2, { face: 'edge', top: 'edge', under: 'light', side: 'glow' });
      patch(b, panelAt([side * 2.8, 18, 8], AHEAD), [0, 0], [2.4, 1.4], gearPaint('graphiteDeep'), 0.6);
    }
    pipe(b, [[6, 9, 3], [10, 15, 4], [9, 24, 5]], { radius: [2.4, 2.4, 2.8], sides: 5, paint: gearPaint('edge', { flat: true }) });
    barrel(b, [0, 5, 6], [0, 5, 9.4], turned([[0, 4.6, 'gold'], [1, 4.2, 'goldLight']]), { sides: 8, end: gearPaint('goldLight'), flat: true });
    symbol(b, panelAt([0, 5, 9.4], AHEAD), 'heart', { cell: 0.8, lift: 0.8 }, gearPaint('signal'));
  }));
};

const nightLight: Build = (b, body) => {
  const [x, , z] = torsoRow(body, 128, 6)[2]!;
  b.part(JOINT.pelvis, () => {
    const at = (dx: number, y: number, dz: number): Point => [x + 5 + dx, y, z + 3 + dz];
    pipe(b, [at(-8, 132, -2), at(-1, 131, 0), at(1, 124, 0)], { radius: 0.9, sides: 4, paint: gearPaint('gold') });
    const moon: readonly (readonly [number, number])[] = [[2, 124], [-8, 119], [-13, 108], [-9, 96], [2, 90], [-3, 98], [-5, 107], [-3, 116]];
    for (const [first, second, third, fourth] of [[0, 1, 6, 7], [1, 2, 6, 6], [2, 3, 5, 6], [3, 4, 5, 5]] as const) fin(b, [first, second, third, fourth].filter((point, index, all) => all.indexOf(point) === index).map((point) => at(moon[point]![0], moon[point]![1], 0)), 5, { face: 'glow', top: 'glow', under: 'glow', side: 'glowLight' });
    for (const [dx, y] of [[2, 112], [6, 102], [0, 104]] as const) barrel(b, at(dx, y - 2, 0), at(dx, y + 2, 0), turned([[0, 0.6, 'glowLight'], [0.5, 2.4, 'glowLight'], [1, 0.6, 'glowLight']]), { sides: 4, start: gearPaint('glowLight'), end: gearPaint('glowLight') });
  });
};

const masterKey: Build = (b, body) => {
  const [x, , z] = torsoRow(body, 128, 6)[2]!;
  b.part(JOINT.pelvis, () => {
    const face = panelAt([x + 6, 104, z + 3], [0.5, 0, 1]);
    pipe(b, [[x - 5, 132, z], [x + 2, 131, z + 2], [x + 6, 125, z + 3]], { radius: 1.2, sides: 4, paint: gearPaint('steelLight') });
    hoop(b, { ...face, centre: spot(face, 0, 15) }, [4, 8], 3, 10, { face: gearPaint('main'), back: gearPaint('main'), outer: gearPaint('light'), inner: gearPaint('deep') });
    disc(b, face, 3, 6, gearPaint('glow'), 2.4);
    for (const turn of [0, 0.25, 0.5, 0.75]) spike(b, spot(face, Math.sin(turn * Math.PI * 2) * 7, 15 + Math.cos(turn * Math.PI * 2) * 7, 1.5), spot(face, Math.sin(turn * Math.PI * 2) * 13, 15 + Math.cos(turn * Math.PI * 2) * 13, 1.5), 2, ['main', 'edge']);
    pipe(b, [spot(face, 0, 8, 1.5), spot(face, 0, -26, 1.5)], { radius: 2, sides: 6, paint: gearPaint('light', { flat: true }) });
    for (const [y, wide] of [[-24, 11], [-17, 8], [-11, 5]] as const) plate(b, { outline: [[0, y - 2.4], [wide, y - 2.4], [wide, y + 2.4], [0, y + 2.4]].map(([u, v]) => spot(face, u!, v!)), lift: spot({ ...face, centre: [0, 0, 0] }, 0, 0, 3), bevel: 0.6 }, cladLook(SHELL));
  });
};

const liftDoor: Build = (b, body) => {
  const outer = armRow(body, 137, 3)[ARM.outer]!;
  b.part(JOINT.forearmL, () => {
    const face = panelAt([outer[0], 137, outer[2]], OUTWARD);
    for (const y of [-6, 6]) block(b, [outer[0] - 2, 137 + y - 1.6, outer[2] - 5], [outer[0] + 5, 137 + y + 1.6, outer[2] + 5], 0, FRAME);
    const leaf = (x: number): Panel => mount(b, { ...face, centre: spot(face, 0, -4, 4) }, [x, 0], [19, 66], 5, 1.4, METAL);
    const [left, right] = [leaf(-10), leaf(10)];
    patch(b, { ...face, centre: spot(face, 0, -4, 4) }, [0, 0], [1.6, 60], gearPaint('graphiteDeep'), 4.4);
    for (const panel of [left, right]) mount(b, panel, [0, 9], [11, 24], 1.2, 0.6, SHELL);
    stencil(b, { ...left, centre: spot(left, 10, 9, 1) }, '13', { cell: 3.4, lift: 1 }, gearPaint('signal'));
    chevrons(b, { ...left, centre: spot(left, 10, -23) }, 4, 9, 5, 4, 'hazard', 0.8);
    patch(b, right, [0, -10], [4, 8], gearPaint('graphiteDeep'), 0.8);
    disc(b, { ...right, centre: spot(right, 0, -8) }, 1.4, 6, gearPaint('glow'), 1.4);
  });
};

export const UNIQUE_BODYWEAR = {
  'ratcatchers-gloves': { slot: 'hands', hides: ['hands'], build: bittenGloves },
  'knockers-gauntlets': { slot: 'hands', hides: ['hands'], build: bellhopFists },
  'luggage-wheels': { slot: 'feet', hides: ['feet'], build: skateBoots },
  'linemans-treads': { slot: 'feet', hides: ['feet'], build: linemansTreads },
  'moth-wing-cloak': { slot: 'back', hides: [], build: mothWings },
  'tenants-coat': { slot: 'torso', hides: ['torso', 'arms'], build: tenantsCoat },
  'good-boy': { slot: 'shoulders', hides: [], build: goodBoy },
  'wet-floor-board': { slot: 'back', hides: [], build: wetFloor },
  'boiler-pack': { slot: 'back', hides: [], build: boilerPack },
  'spare-hands': { slot: 'back', hides: [], build: spareHands },
  'pocket-rat': { slot: 'utility', hides: [], build: pocketRat },
  'past-due-cat': { slot: 'utility', hides: [], build: luckyCat },
  'night-light': { slot: 'utility', hides: [], build: nightLight },
  'master-key': { slot: 'utility', hides: [], build: masterKey },
  'door-thirteen': { slot: 'secondary', hides: [], build: liftDoor },
} as const;
