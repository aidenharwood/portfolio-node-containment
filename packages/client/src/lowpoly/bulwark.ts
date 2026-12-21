import type { ModelBuilder, Point } from './builder.ts';
import { fist, footRow, shaftRow, trouserLegs } from './body.ts';
import { ARM, armholeSeam, armRow, JOINT, legRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row } from './frame.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, inlay, loop, mix, onFront, plus, shell, shoulderRow, solid, strip, stud, type GearTone } from './plating.ts';
import { PLANTED_ROLL } from './stance.ts';

export function helmet(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      shell(b, [
        loop(line([[0, 191, 13], [6, 192, 12], [11, 195, 7], [13, 197, -1], [10, 196, -10], [0, 196, -13]]), 'edge'),
        loop(line([[0, 193, 19], [6, 194, 17], [13, 198, 9], [15, 200, -1], [12, 199, -12], [0, 199, -16]]), ['dark', 'main', 'main', 'deep', 'deep']),
        loop(line([[0, 204, 20], [5, 205, 18], [13, 207, 9], [14, 208, -1], [12, 208, -13], [0, 208, -17]]), ['deep', 'light', 'light', 'deep', 'deep']),
        loop(line([[0, 207, 17], [5, 208, 15], [12, 209, 8], [14, 210, -1], [12, 209, -13], [0, 209, -17]]), ['glow', 'glow', 'dark', 'main', 'main']),
        loop(line([[0, 212, 17], [5, 212, 15], [12, 213, 8], [14, 213, -1], [12, 213, -13], [0, 213, -17]]), ['dark', 'dark', 'dark', 'main', 'main']),
        loop(line([[0, 213, 21], [6, 215, 19], [14, 216, 9], [15, 216, -1], [12, 215, -13], [0, 215, -17]]), ['edge', 'edge', 'edge', 'light', 'light']),
        loop(line([[0, 218, 21], [6, 219, 18], [13, 219, 9], [14, 220, -1], [12, 219, -13], [0, 219, -17]]), ['main', 'main', 'main', 'main', 'deep']),
        loop(line([[0, 229, 12], [5, 229, 10], [10, 228, 5], [11, 228, -1], [8, 227, -9], [0, 228, -11]]), 'light'),
        loop(line([[0, 233, 1], [0, 233, 1], [0, 233, 1], [0, 233, 1], [0, 233, 1], [0, 233, 1]])),
      ]);
      shell(b, [loop(line([[3, 217, 20], [3, 227, 11], [3, 231, 1], [3, 226, -12]]), 'edge'), loop(line([[0, 220, 23], [0, 231, 14], [0, 236, 1], [0, 229, -14]]))]);
      strip(b, line([[1, 197, 20], [1, 199, 20]]), line([[4, 197, 19], [4, 199, 19]]), 'rubber', AHEAD);
      strip(b, line([[1, 201, 21], [1, 203, 21]]), line([[4, 201, 19], [4, 203, 19]]), 'rubber', AHEAD);
      const pod = (x: number, radius: number): Row => line([[x, 206 - radius, 3 - radius * 0.4], [x, 206 - radius * 0.6, 3 - radius], [x, 206 + radius * 0.6, 3 - radius], [x, 206 + radius, 3 - radius * 0.4], [x, 206 + radius * 0.6, 3 + radius * 0.6], [x, 206 - radius * 0.6, 3 + radius * 0.6]]).map(([px, py, pz]): Point => [px, py, pz - 4]);
      const [inner, outer] = [pod(13, 6), pod(17, 4)];
      b.newSurface();
      inner.forEach((corner, index) => {
        const next = (index + 1) % inner.length;
        b.facet([corner, inner[next]!, outer[next]!, outer[index]!], [0.4, corner[1] + inner[next]![1] - 412, corner[2] + inner[next]![2] + 2], gearPaint('steel', { flat: true }));
      });
      b.facet(outer, [1, 0, 0], gearPaint('steelLight', { flat: true }));
    });
  });
}

const BREAST_LOW: Fit = [147, 150, 155, 157, 155, 152, 150];

function pauldron(b: ModelBuilder, body: Frame, side: 1 | -1): void {
  const fit = (row: Row): Row => shoulderRow(body, row);
  const { upperArm } = limbOf(side);
  b.part(upperArm, () => {
    solid(
      b,
      [
        loop(fit([[21, 162, 10], [32, 160, 11], [38, 158, -1], [32, 160, -13], [21, 162, -12]]), 'dark'),
        loop(fit([[20, 161, 12], [33, 158, 13], [42, 156, -1], [33, 158, -15], [20, 161, -14]]), 'edge'),
        loop(fit([[20, 164, 12], [33, 161, 13], [42, 159, -1], [33, 161, -15], [20, 164, -14]]), ['cloth', 'clothLight', 'clothLight', 'cloth']),
        loop(fit([[20, 176, 11], [32, 175, 12], [38, 174, -1], [32, 175, -14], [20, 176, -13]])),
      ],
      'dark',
    );
    solid(
      b,
      [
        loop(fit([[18, 171, 11], [32, 169, 12], [40, 168, -1], [32, 169, -14], [18, 171, -13]]), 'dark'),
        loop(fit([[17, 170, 15], [33, 167, 16], [46, 165, -1], [33, 167, -18], [17, 170, -17]]), 'edge'),
        loop(fit([[17, 174, 15], [33, 171, 16], [46, 169, -1], [33, 171, -18], [17, 174, -17]]), ['main', 'light', 'light', 'main']),
        loop(fit([[16, 185, 13], [31, 185, 15], [42, 184, -1], [31, 185, -17], [16, 185, -15]]), ['light', 'main', 'main', 'deep']),
        loop(fit([[13, 194, 8], [25, 197, 9], [32, 198, -1], [25, 197, -11], [13, 195, -10]]), 'edge'),
        loop(fit([[13, 196, 6], [23, 200, 6], [29, 201, -1], [23, 200, -8], [13, 197, -8]]), 'deep'),
      ],
      'dark',
    );
    if (side === -1) return;
    shell(
      b,
      [
        loop(fit([[13, 195, 8], [22, 198, 8], [27, 199, -1], [22, 198, -10], [13, 196, -9]]), ['main', 'light', 'light', 'main']),
        loop(fit([[14, 203, 9], [24, 209, 9], [29, 211, -1], [24, 208, -11], [14, 203, -10]]), 'edge'),
        loop(fit([[14, 205, 9], [24, 212, 9], [29, 214, -1], [24, 211, -11], [14, 205, -10]])),
      ],
      { lining: 'dark' },
    );
  });
}

export function carapace(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const plate = [
    on(plus(BREAST_LOW, 3.5), 5.2),
    on([158, 163, 163, 163, 163, 162, 162], [4.6, 6, 4, 3, 4, 5, 4.6]),
    on([172, 175, 172, 171, 172, 175, 174], [4.4, 7, 4, 2, 4, 5.6, 4.8]),
    on([184, 187, 187, 192, 187, 189, 188], [4, 5.4, 3, 1, 3, 4.6, 4]),
    torsoSeam(body, 'collar', [3.4, 3.6, 3.6, 3, 3.6, 3.6, 3.4]),
  ] as const;
  b.mirror((side) => {
    shell(b, [loop(on(132, 1), 'cloth', pelvis), loop(on(141, 1), ['cloth', 'cloth', 'clothDeep', 'clothDeep', 'cloth', 'cloth'], pelvis), loop(on(160, 0.5), null, chest)]);
    const lame: Fit = [139, 140, 142, 143, 142, 141, 140];
    shell(b, [loop(on(lame, 1), 'dark', pelvis), loop(on(lame, 4), 'edge', pelvis), loop(on(plus(lame, 2.5), 3.8), ['cloth', 'clothLight', 'cloth', 'clothDeep', 'cloth', 'cloth'], chest), loop(on(152, 2.4), null, chest)]);
    shell(b, [
      loop(on(BREAST_LOW, 1), 'dark', chest),
      loop(on(BREAST_LOW, 5.4), 'edge'),
      loop(plate[0], ['main', 'main', 'deep', 'deep', 'deep', 'cloth']),
      loop(plate[1], ['clothDeep', 'light', 'main', 'deep', 'main', 'cloth']),
      loop(plate[2], ['cloth', 'main', 'main', 'deep', 'main', 'cloth']),
      loop(plate[3], ['cloth', 'light', 'main', 'main', 'main', 'deep']),
      loop(plate[4], 'edge'),
      loop(moved(torsoSeam(body, 'collar', [3, 3.2, 3.2, 2.6, 3.2, 3.2, 3]), 0, 3, 0), 'dark'),
      loop(torsoSeam(body, 'collar', -1)),
    ]);
    b.part(chest, () => {
      const raised = ([x, y, z]: Point): Point => [x, y, z + 0.8];
      strip(b, ...inlay(plate.slice(1), TORSO.chest, 0, 3, 0.8), 'edge', AHEAD);
      const [sill, above] = [plate[1], plate[2]];
      strip(b, [sill[0]!, sill[1]!].map(raised), [mix(sill[0]!, above[0]!, 0.2), mix(sill[1]!, above[1]!, 0.2)].map(raised), 'edge', AHEAD);
      const lamp = (x: number, t: number): Point => mix(onFront(plate[2], x, 1.6), onFront(plate[3], x, 1.6), t);
      strip(b, [lamp(14.4, 0.2), lamp(14.4, 0.8)], [lamp(17.6, 0.2), lamp(17.6, 0.8)], 'glow', AHEAD);
    });
    const { upperArm, forearm, hand } = limbOf(side);
    shell(
      b,
      [
        loop(wristSeam(body), 'clothDeep', hand),
        loop(armRow(body, 144, 0.5), ['cloth', 'clothDeep', 'clothDeep', 'clothDeep', 'cloth', 'cloth'], forearm),
        loop(armRow(body, 153, 1), ['cloth', 'clothDeep', 'clothDeep', 'clothDeep', 'cloth', 'cloth'], upperArm),
        loop(shoulderRing(body, 0.5), 'cloth', upperArm),
        loop(armholeSeam(body), null, chest),
      ],
      { closed: true },
    );
    pauldron(b, body, side);
  });
  b.part(chest, () => stud(b, mix(plate[1][0]!, plate[2][0]!, 0.62), 7, 7, 3.4, 'steelLight', 'glow'));
}

export function gauntlets(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('clothDeep'), fingers: gearPaint('steel') }, 1));
    const tall: Fit = [151, 149, 145, 144, 145, 149];
    const [low, mid, high] = [armRow(body, 129, 3), armRow(body, 140, 3), armRow(body, plus(tall, -3), 4.4)] as const;
    shell(
      b,
      [
        loop(armRow(body, 126, 0), 'dark', forearm),
        loop(armRow(body, 126, 3.4), 'edge'),
        loop(low, ['light', 'main', 'deep', 'deep', 'main', 'light']),
        loop(mid, ['light', 'main', 'main', 'main', 'main', 'light']),
        loop(high, 'edge'),
        loop(armRow(body, tall, 4.8), 'dark'),
        loop(armRow(body, plus(tall, -1), 1)),
      ],
      { closed: true },
    );
    b.part(forearm, () => {
      const raised = [armRow(body, 129, 4.4), armRow(body, 140, 4.4)] as const;
      const lamp = (corner: number, reach: number): Row => raised.map((row) => mix(row[ARM.outer]!, row[corner]!, reach));
      strip(b, lamp(ARM.frontOuter, 0.45), lamp(ARM.outer, 0), 'glow', [1, 0, 0]);
      strip(b, lamp(ARM.outer, 0), lamp(ARM.backOuter, 0.45), 'glow', [1, 0, 0]);
    });
    b.part(hand, () => {
      const [front, crest, back] = [ARM.frontOuter, ARM.outer, ARM.backOuter].map((column) => armRow(body, 127, 1.6)[column]!) as [Point, Point, Point];
      const [inner, , middle] = gripOf(body).map(Math.abs) as [number, number, number];
      const guard = (level: number, out: number, ahead: number, behind: number): Row => [[inner + 2, level, middle + 5], [front[0] + 1, level, front[2] + ahead], [crest[0] + out, level - 2, crest[2]], [back[0] + 1, level, back[2] - behind], [inner + 2, level, middle - 4]];
      const knuckles: Row = [[inner + 2, 112, middle + 5], [inner + 3, 112, middle + 5], [inner + 5, 111, middle + 1], [inner + 3, 112, middle - 4], [inner + 2, 112, middle - 4]];
      shell(b, [loop(knuckles, 'dark'), loop(guard(111, 2.6, 3, 2), 'edge'), loop(guard(114, 3.4, 3.6, 2.6), 'main'), loop([[inner + 2, 127, middle + 4], front, crest, back, [inner + 2, 127, middle - 4]])]);
    });
  });
}

export function legguards(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('cloth') }, { cut: 60 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(on(129, 1), 'dark', pelvis), loop(on(129, 4), 'clothDeep'), loop(on(138, 4), 'edge'), loop(on(140, 3.4), 'dark'), loop(on(140, 1))]);
    const hang = (columns: readonly [number, number, number], bottom: readonly [number, number, number], out: number, spread: number): void => {
      const pick = (level: Fit, pad: Fit): Row => {
        const row = on(level, pad);
        return columns.map((column): Point => row[column]!);
      };
      const top = pick(135, 1.6);
      const levels = [131, 131, 131, 131, 131, 131, 131].map((level, column) => bottom[columns.indexOf(column)] ?? level);
      const flared = (level: Fit, pad: number, fan = spread): Row => pick(level, pad).map(([x, y, z], index): Point => [x + (index - 1) * fan, y, z]);
      shell(b, [loop(flared(levels, out - 3), 'dark', thigh), loop(flared(levels, out), 'edge', thigh), loop(flared(plus(levels, 3.5), out - 0.4), 'main', thigh), loop(flared(117, out - 2, spread / 2), 'main', pelvis), loop(top, null, pelvis)], { lining: 'clothDeep' });
    };
    hang([3, 4, 5], [103, 99, 107], 8, 0);
    hang([1, 2, 3], [103, 99, 104], 9, 1);
    const cop: Fit = [70, 70, 71, 71, 71, 70];
    shell(
      b,
      [
        loop(legRow(body, cop, [1, 1, 0, 0, 0, 1]), 'dark', shin),
        loop(legRow(body, cop, [5, 3.6, 1, 0.6, 1, 3.6]), 'edge'),
        loop(legRow(body, plus(cop, 3), [5.6, 3.8, 1, 0.6, 1, 3.8]), ['light', 'main', 'dark', 'dark', 'main', 'light']),
        loop(legRow(body, [82, 80, 78, 78, 78, 80], [5, 3.2, 1, 0.6, 1, 3.2]), ['edge', 'edge', 'dark', 'dark', 'edge', 'edge']),
        loop(legRow(body, [89, 83, 79, 79, 79, 83], [3.6, 2.8, 1, 0.6, 1, 2.8])),
      ],
      { closed: true },
    );
    shell(
      b,
      [
        loop(legRow(body, 25, 1), 'dark', shin),
        loop(legRow(body, 25, [4.6, 3.2, 2.6, 2.2, 2.6, 3]), 'edge'),
        loop(legRow(body, 29, [4.4, 2.6, 2, 1.8, 2, 2.4]), ['light', 'main', 'clothDeep', 'clothDeep', 'deep', 'main']),
        loop(legRow(body, 50, [5, 4, 3, 2, 2.4, 3.2]), ['light', 'main', 'cloth', 'cloth', 'deep', 'main']),
        loop(legRow(body, [65, 62, 60, 60, 60, 62], [6.4, 5.4, 3.4, 2.6, 2.6, 4]), 'edge'),
        loop(legRow(body, [70, 65.5, 63, 63, 63, 65.5], [6, 5, 3, 2.2, 2.2, 3.6]), 'dark'),
        loop(legRow(body, 66, 0)),
      ],
      { closed: true },
    );
  });
  b.mirror((side) => {
    const { thigh } = limbOf(side);
    const drape = [pelvis, thigh] as const;
    const at = (x: number, y: number): Point => torsoFront(body, x, y, 5.6);
    shell(b, [loop([[0, 92, 21], [6, 100, 19.4]], 'edge', drape), loop([[0, 96, 21], [6, 104, 19.4]], 'clothLight', drape), loop([at(0, 131), at(6, 131)], null, pelvis)], { lining: 'clothDeep' });
    const tail = [thigh, pelvis] as const;
    const tucked = on(131, 1.8).slice(TORSO.blade);
    const behind = (x: number, y: number, clear: number): Point => [x, y, on(117, 0)[TORSO.blade]![2] - clear];
    shell(b, [loop([behind(12, 97, 4), behind(0, 87, 6.5)], 'edge', tail), loop([behind(12, 101, 4), behind(0, 91, 6.5)], 'clothLight', tail), loop([behind(12, 117, 3), behind(0, 117, 5.5)], 'cloth', pelvis), loop(tucked, null, pelvis)], { lining: 'clothDeep' });
  });
  b.part(pelvis, () => stud(b, torsoFront(body, 0, 134, 4), 8, 5, 3, 'edge', 'steel'));
}

export function magBoots(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { foot } = limbOf(side);
    b.part(foot, () => {
      shell(
        b,
        [
          loop(footRow(body, 0, 0.8), 'rubber'),
          loop(moved(footRow(body, 1, 1), 0, 0, 0), ['edge', 'edge', 'steel', 'steel', 'steel', 'edge']),
          loop(moved(footRow(body, 1, 0.9), 0, 3, 0), ['main', 'light', 'main', 'deep', 'deep', 'main']),
          loop(footRow(body, 2, 0.9, 2), ['light', 'main', 'main', 'deep', 'deep', 'main']),
          loop(shaftRow(body, 20, 2.6), 'edge'),
          loop(shaftRow(body, 24, 2.2), 'dark'),
          loop(shaftRow(body, 28, 0.6)),
        ],
        { closed: true },
      );
      b.polygon([...footRow(body, 0, 0.8)].reverse(), gearPaint('rubber'));
      b.newSurface();
      const clamp = (y: number, x: number): Row => [[x, y, 5], [x, y, -3]];
      const reach = footRow(body, 1, 1)[2]![0];
      shell(b, [
        loop([[reach - 1, 5, 6], [reach + 2.6, 5, 4], [reach + 2.6, 5, -4], [reach - 1, 5, -6]], 'steel'),
        loop([[reach - 1, 13, 5], [reach + 2, 12, 3], [reach + 2, 12, -4], [reach - 1, 13, -6]], 'steelLight'),
        loop([[reach - 3, 14, 4], [reach - 2, 14, 3], [reach - 2, 14, -4], [reach - 3, 14, -5]]),
      ]);
      strip(b, clamp(7, reach + 3), clamp(10, reach + 3), 'glow', [1, 0, 0]);
    });
  });
}

export function barrier(b: ModelBuilder, body: Frame): void {
  const back = body.physique === 'male' ? -17 : -15;
  b.part(JOINT.chest, () => {
    b.mirror(() => {
      const row = (y: number, half: number, depth: number): Row => [[half, y, back + 4], [half, y, back - depth + 3], [half - 4, y, back - depth], [0, y, back - depth]];
      const face = [row(156, 10, 8), row(176, 11, 11)] as const;
      shell(b, [
        loop([[0, 152, back + 4], [0, 152, back - 2], [0, 152, back - 2], [0, 152, back - 2]], 'dark'),
        loop(row(152, 9, 6), 'edge'),
        loop(face[0], ['clothDeep', 'main', 'cloth']),
        loop(face[1], ['clothDeep', 'light', 'cloth']),
        loop(row(189, 9, 8), 'edge'),
        loop(row(192, 8, 6), 'light'),
        loop([[0, 192, back + 4], [0, 192, back - 2], [0, 192, back - 2], [0, 192, back - 2]]),
      ]);
      const vent = (t: number): Row => [mix(face[0][3]!, face[1][3]!, t), mix(face[0][2]!, face[1][2]!, t)].map(([x, y, z]): Point => [x, y, z - 0.8]);
      for (const t of [0.15, 0.45, 0.75]) strip(b, vent(t), vent(t + 0.16), 'steel', BEHIND);
      const pylon = (y: number, radius: number): Row => [[15, y, back - 1 + radius], [15 + radius, y, back - 4], [15, y, back - 7 - radius * 0.6], [15 - radius, y, back - 4]];
      shell(b, [loop(pylon(140, 1), 'steel'), loop(pylon(144, 3.4), 'main'), loop(pylon(158, 3.6), 'edge'), loop(pylon(160, 3), 'glow'), loop(pylon(172, 3), 'edge'), loop(pylon(174, 3.6), 'main'), loop(pylon(190, 3.4), 'steelLight'), loop(pylon(198, 1))], { closed: true });
    });
  });
}

export function powerHammer(b: ModelBuilder, body: Frame): void {
  const grip = gripOf(body);
  const across = (z: number, radius: number): Row => Array.from({ length: 6 }, (_, side): Point => {
    const angle = (side / 6) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
  });
  b.part(JOINT.handR, () =>
    b.at({ x: grip[0], y: grip[1], z: grip[2], roll: PLANTED_ROLL }, () => {
      shell(
        b,
        [loop(across(-24, 0.6), 'steelLight'), loop(across(-21, 4), 'steel'), loop(across(-17, 4), 'edge'), loop(across(-15, 2.4), 'strap'), loop(across(6, 2.4), 'edge'), loop(across(9, 3.4), 'edge'), loop(across(12, 2.4), 'cloth'), loop(across(36, 2.4), 'strap'), loop(across(56, 2.4), 'edge'), loop(across(59, 3.6), 'steel'), loop(across(72, 3), 'steelLight'), loop(across(98, 4))],
        { closed: true },
      );
      const block = (y: number, half: number, near: number, far: number): Row => [[half - 3, y, near], [3 - half, y, near], [-half, y, near + 3], [-half, y, far - 3], [3 - half, y, far], [half - 3, y, far], [half, y, far - 3], [half, y, near + 3]];
      const plate: readonly GearTone[] = ['deep', 'deep', 'main', 'light', 'main', 'light', 'main', 'deep'];
      const core: readonly GearTone[] = ['steel', 'rubber', 'rubber', 'rubber', 'steel', 'rubber', 'rubber', 'rubber'];
      shell(
        b,
        [
          loop(block(-27, 6, 95, 121), 'edge'),
          loop(block(-24, 9, 92, 124), 'edge'),
          loop(block(-19, 9, 92, 124), plate),
          loop(block(-10, 7, 95, 121), 'dark'),
          loop(block(-8, 6, 96, 120), core),
          loop(block(8, 6, 96, 120), 'dark'),
          loop(block(10, 7, 95, 121), plate),
          loop(block(19, 9, 92, 124), 'edge'),
          loop(block(24, 9, 92, 124), 'edge'),
          loop(block(27, 6, 95, 121)),
        ],
        { closed: true },
      );
      for (const facing of [1, -1] as const) for (const y of [-4, 4]) strip(b, [[facing * 7.4, y - 1.8, 99], [facing * 7.4, y - 1.8, 117]], [[facing * 7.4, y + 1.8, 99], [facing * 7.4, y + 1.8, 117]], 'glow', [facing, 0, 0]);
      b.polygon(block(27, 6, 95, 121), gearPaint('steelLight', { flat: true }));
      b.newSurface();
      b.polygon([...block(-27, 6, 95, 121)].reverse(), gearPaint('steelLight', { flat: true }));
      b.newSurface();
    }),
  );
}
