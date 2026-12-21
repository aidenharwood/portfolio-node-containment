import type { ModelBuilder, Point } from './builder.ts';
import { fist, footRow, shaftRow, trouserLegs } from './body.ts';
import { ARM, armholeSeam, armRow, JOINT, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row } from './frame.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, headLine, inlay, loop, mix, plus, shell, shoulderRow, solid, strip, stud, type GearTone } from './plating.ts';

export function crown(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      shell(b, [
        loop(line([[10, 202, 8], [12, 199, -1], [9, 196, -10], [0, 195, -13]]), 'cloth'),
        loop(line([[12, 209, 9], [14, 208, -1], [12, 207, -12], [0, 207, -16]]), ['clothLight', 'cloth', 'clothDeep']),
        loop(line([[12, 215, 10], [14, 215, -1], [12, 215, -12], [0, 215, -16]])),
      ]);
      const dome: readonly Row[] = [
        line([[0, 219, 17], [6, 219, 15], [12, 219, 9], [14, 219, -1], [12, 218, -12], [0, 218, -16]]),
        line([[0, 228, 12], [5, 228, 10], [9, 227, 5], [10, 227, -1], [8, 226, -10], [0, 227, -12]]),
        line([[0, 231, 0], [0, 231, 0], [0, 231, 0], [0, 231, 0], [0, 231, 0], [0, 231, 0]]),
      ];
      shell(b, [loop(dome[0]!, ['clothLight', 'cloth', 'cloth', 'clothDeep', 'clothDeep']), loop(dome[1]!, ['clothLight', 'clothLight', 'cloth', 'cloth', 'clothDeep']), loop(dome[2]!)]);
      shell(b, [
        loop(line([[0, 212, 16], [6, 214, 15], [12, 214, 10], [14, 214, -1], [12, 214, -13], [0, 214, -17]]), 'dark'),
        loop(line([[0, 211, 20], [6, 214, 18], [13, 215, 11], [16, 215, -1], [13, 214, -14], [0, 214, -18]]), 'edge'),
        loop(line([[0, 214, 21], [6, 216, 19], [13, 217, 11], [16, 217, -1], [13, 216, -14], [0, 216, -18]]), ['main', 'main', 'deep', 'deep', 'main']),
        loop(line([[0, 224, 20], [6, 220, 18], [13, 221, 11], [16, 222, -1], [13, 220, -14], [0, 219, -18]]), 'edge'),
        loop(line([[0, 230, 18], [6, 223, 16], [12, 223, 10], [15, 225, -1], [12, 222, -13], [0, 221, -17]])),
      ]);
      shell(b, [loop(line([[15, 211, 4], [18, 212, 1], [18, 212, -5], [15, 211, -8]]), 'deep'), loop(line([[15, 221, 5], [19, 221, 1], [19, 221, -6], [15, 221, -9]]), 'edge'), loop(line([[15, 225, 2], [17, 225, 0], [17, 225, -5], [15, 225, -7]]))]);
      const [front, side, rear, tip] = line([[16, 220, 1], [19, 220, -3], [16, 220, -8], [25, 243, -15]]) as [Point, Point, Point, Point];
      b.facet([front, side, tip], [1, 0, 1], gearPaint('edge', { flat: true }));
      b.facet([side, rear, tip], [1, 0, -1], gearPaint('main', { flat: true }));
      b.facet([rear, front, tip], [-1, 0, 0], gearPaint('light', { flat: true }));
      const steps = 5;
      const arc = (radius: number, depth: number): Row => Array.from({ length: steps + 1 }, (_, step): Point => {
        const angle = (90 - (step / steps) * 118) * (Math.PI / 180);
        return [Math.cos(angle) * radius, 214 + Math.sin(angle) * radius, depth];
      });
      const [inner, middle, outer] = [line(arc(20, -20)), line(arc(22, -20)), line(arc(26, -21))];
      const ring = (from: Row, to: Row, tone: GearTone): void => shell(b, [loop(from, tone), loop(to)], { lining: tone });
      ring(inner, middle, 'glow');
      ring(middle, outer, 'main');
    });
    stud(b, line([[0, 219, 20.4]])[0]!, 3, 4, 2.6, 'edge', 'glow');
  });
}

const BODICE = (body: Frame): readonly Row[] => [torsoRow(body, 139, 1.4), torsoRow(body, 157, 1.2), torsoSeam(body, 'chest', [1.4, 1.2, 0, 0, 0, 1, 1]), torsoSeam(body, 'yoke', [1.4, 1.2, 0, 0, 0, 1, 1]), torsoSeam(body, 'collar')];

const TAILS: readonly Row[] = [
  [[8, 135, 15], [17, 135, 10], [21, 135, -1], [18, 135, -11], [10, 135, -16], [0, 135, -15]],
  [[8, 118, 18], [21, 118, 12], [25, 118, -1], [22, 118, -13], [11, 118, -20], [0, 118, -18]],
  [[10, 90, 20], [24, 90, 14], [30, 90, -1], [25, 90, -16], [12, 90, -23], [0, 90, -21]],
  [[13, 62, 21], [27, 62, 15], [33, 62, -2], [28, 62, -19], [13, 62, -26], [0, 62, -23]],
  [[15, 35, 22], [30, 40, 16], [36, 44, -3], [30, 41, -21], [15, 37, -29], [0, 34, -25]],
  [[15, 31, 22], [30, 36, 16], [37, 40, -3], [31, 37, -21], [15, 33, -30], [0, 30, -26]],
];

export function longcoat(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const rows = BODICE(body);
  const slim = body.physique === 'female' ? 0.94 : 1;
  const tails = TAILS.map((row) => row.map(([x, y, z]): Point => [x * slim, y, z * slim]));
  b.mirror((side) => {
    const { thigh, shin, upperArm, forearm, hand } = limbOf(side);
    shell(b, [
      loop(rows[0]!, ['cloth', 'main', 'deep', 'deep', 'main', 'main'], chest),
      loop(rows[1]!, ['cloth', 'main', 'deep', 'deep', 'main', 'main']),
      loop(rows[2]!, ['clothLight', 'light', null, null, 'light', 'main']),
      loop(rows[3]!, ['clothLight', 'light', 'main', 'main', 'light', 'light']),
      loop(rows[4]!),
    ]);
    b.part(chest, () => {
      strip(b, ...inlay(rows, TORSO.chest, -3, -0.2, 1), 'edge', AHEAD);
      strip(b, ...inlay(rows.slice(0, 4), TORSO.chest, 0.3, 2, 1), 'glow', AHEAD);
      const low = torsoSeam(body, 'collar', [4, 5, 5, 5.4, 7, 7, 7]);
      const tall = [2, 7, 9, 12, 12, 12, 12];
      const stand = (grow: number, lift: number): Row => low.map(([x, y, z], column): Point => [x * grow, y + tall[column]! * lift, z * grow]);
      shell(b, [loop(moved(low, 0, -5, 0), 'main'), loop(stand(1.04, 0.72), 'edge'), loop(stand(1.1, 1))], { lining: 'clothDeep' });
    });
    const band = (level: number, pad: number): Row => torsoRow(body, level, pad);
    shell(b, [loop(band(131, 1), 'clothDeep', pelvis), loop(band(131, 4.4), 'edge'), loop(band(133, 4.4), ['clothDeep', 'cloth', 'clothDeep', 'clothDeep', 'cloth', 'clothDeep']), loop(band(140, 3.6), 'edge'), loop(band(142, 3), 'clothDeep'), loop(band(142, 0.6))]);
    const tones: readonly GearTone[] = ['main', 'deep', 'deep', 'main', 'main'];
    shell(
      b,
      [loop(tails[5]!, 'edge', shin), loop(tails[4]!, tones, shin), loop(tails[3]!, tones, shin), loop(tails[2]!, tones, thigh), loop(tails[1]!, tones, pelvis), loop(tails[0]!, null, pelvis)],
      { lining: 'dark' },
    );
    b.newSurface();
    const hangs = [pelvis, pelvis, thigh, shin, shin] as const;
    for (let level = 0; level < 4; level++) {
      const border = (from: number, to: number): Row => [mix(tails[level]![0]!, tails[level]![1]!, from), mix(tails[level]![0]!, tails[level]![1]!, to), mix(tails[level + 1]![0]!, tails[level + 1]![1]!, to), mix(tails[level + 1]![0]!, tails[level + 1]![1]!, from)].map(([x, y, z]): Point => [x, y, z + 0.8]);
      const lay = (corners: Row, tone: GearTone): void => {
        const [topIn, topOut, lowOut, lowIn] = corners as [Point, Point, Point, Point];
        shell(b, [loop([lowIn, lowOut], tone, hangs[level + 1]), loop([topIn, topOut], null, hangs[level])]);
      };
      lay(border(0, 0.16), 'edge');
      if (level > 0) lay(border(0.2, 0.3), 'glow');
    }
    const under: readonly GearTone[] = ['clothLight', 'cloth', 'clothDeep', 'clothDeep', 'cloth', 'clothLight'];
    shell(
      b,
      [loop(wristSeam(body), 'clothDeep', hand), loop(armRow(body, 134, 0.6), under, forearm), loop(armRow(body, 144, 0.4), under, forearm), loop(armRow(body, 154, 0.4), null, upperArm)],
      { closed: true },
    );
    const bell: Fit = [139, 135, 137, 141, 143, 142];
    const over: readonly GearTone[] = ['main', 'deep', 'deep', 'deep', 'main', 'light'];
    shell(
      b,
      [
        loop(armRow(body, plus(bell, 4), 0.6), 'clothDeep', forearm),
        loop(armRow(body, plus(bell, 0.6), [6, 7, 5, 3.4, 4, 5]), 'clothDeep'),
        loop(armRow(body, bell, [6.8, 8, 6, 4.2, 4.8, 6]), 'edge'),
        loop(armRow(body, plus(bell, 3), [5.6, 6.6, 5, 3.6, 4, 5]), over),
        loop(armRow(body, 154, 2.4), over, upperArm),
        loop(armRow(body, 164, 1.4), over, upperArm),
        loop(shoulderRing(body, 1), over, upperArm),
        loop(armholeSeam(body), null, chest),
      ],
      { closed: true },
    );
    b.part(upperArm, () => {
      const fit = (row: Row): Row => shoulderRow(body, row);
      solid(
        b,
        [
          loop(fit([[18, 178, 11], [32, 177, 11], [42, 180, -1], [32, 177, -13], [18, 178, -13]]), 'dark'),
          loop(fit([[17, 176, 13], [33, 174, 13], [48, 181, -1], [33, 174, -15], [17, 176, -15]]), 'edge'),
          loop(fit([[17, 179, 13], [33, 178, 13], [48, 184, -1], [33, 178, -15], [17, 179, -15]]), ['main', 'light', 'main', 'main']),
          loop(fit([[14, 191, 9], [25, 191, 9], [33, 193, -1], [25, 191, -11], [14, 192, -11]]), 'light'),
        ],
        'dark',
      );
    });
  });
  b.part(pelvis, () => stud(b, torsoFront(body, 0, 136.5, 4.4), 6, 6, 3, 'edge', 'glow'));
}

export function conduits(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => fist(b, body, { palm: gearPaint('clothDeep'), back: gearPaint('deep'), fingers: gearPaint('clothDeep') }, 0.6));
    const [low, high] = [armRow(body, 127, 2.2), armRow(body, 134, 2.4)] as const;
    shell(b, [loop(armRow(body, 123, 0.6), 'dark', forearm), loop(armRow(body, 122, [3.4, 2.6, 2, 2, 2, 2.6]), 'edge'), loop(low, ['light', 'main', 'deep', 'deep', 'main', 'light']), loop(high, 'edge'), loop(armRow(body, 136, 2), 'dark'), loop(armRow(body, 136, 0))], { closed: true });
    b.part(forearm, () => {
      const rail = (corner: number, reach: number): Row => [mix(low[ARM.outer]!, low[corner]!, reach), mix(high[ARM.outer]!, high[corner]!, reach)].map(([x, y, z]): Point => [x + 1, y, z]);
      strip(b, rail(ARM.frontOuter, 0.35), rail(ARM.outer, 0), 'glow', [1, 0, 0]);
      strip(b, rail(ARM.outer, 0), rail(ARM.backOuter, 0.35), 'glow', [1, 0, 0]);
    });
  });
}

export function leggings(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('cloth') }, { tucked: 36 });
  b.mirror((side) => {
    const { thigh } = limbOf(side);
    const drape = [pelvis, thigh] as const;
    const [top, middle, low, tip] = [[torsoFront(body, 0, 131, 4), torsoFront(body, 7, 131, 4)], [[0, 100, 20], [7, 100, 19]], [[0, 68, 22], [8, 76, 20.4]], [[0, 62, 22], [8, 71, 20.4]]] as const satisfies readonly Row[];
    shell(b, [loop(tip, 'edge', drape), loop(low, 'clothLight', drape), loop(middle, 'cloth', drape), loop(top, null, pelvis)], { lining: 'clothDeep' });
    const seam = ([inner, outer]: readonly [Point, Point], share: number): Row => [mix(inner, outer, share), outer].map(([x, y, z]): Point => [x, y, z + 0.8]);
    shell(b, [loop(seam(low, 0.76), 'edge', thigh), loop(seam(middle, 0.76), 'edge', thigh), loop(seam(top, 0.76), null, pelvis)]);
  });
}

export function boots(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    shell(
      b,
      [
        loop(footRow(body, 0, 0.3), 'dark', foot),
        loop(moved(footRow(body, 1, 0.3), 0, -2, 0), ['edge', 'main', 'deep', 'deep', 'deep', 'main']),
        loop(footRow(body, 2, 0.3, 1), ['light', 'main', 'deep', 'deep', 'deep', 'main']),
        loop(shaftRow(body, 23, 2.8), ['light', 'main', 'deep', 'deep', 'deep', 'main']),
        loop(shaftRow(body, [38, 34, 33, 34, 33, 34], 5), 'edge', shin),
        loop(shaftRow(body, [42, 37, 36, 37, 36, 37], 5.4), 'dark'),
        loop(shaftRow(body, 34, 0.2)),
      ],
      { closed: true },
    );
    b.part(foot, () => b.polygon([...footRow(body, 0, 0.3)].reverse(), gearPaint('dark')));
    b.newSurface();
  });
}

const CLOAK: readonly Row[] = [
  [[36, 186, -4], [28, 191, -15], [15, 194, -15], [0, 194, -15]],
  [[38, 168, -12], [29, 168, -20], [15, 170, -22], [0, 170, -20]],
  [[35, 132, -20], [27, 132, -27], [14, 132, -25], [0, 132, -28]],
  [[38, 90, -26], [29, 90, -34], [15, 90, -31], [0, 90, -35]],
  [[41, 48, -31], [31, 46, -41], [16, 44, -37], [0, 42, -42]],
  [[42, 17, -34], [32, 11, -46], [17, 14, -41], [0, 8, -47]],
  [[42, 13, -34], [32, 7, -46], [17, 10, -41], [0, 4, -47]],
];

export function cloak(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const slim = body.physique === 'female' ? 0.88 : 1;
  const rows = CLOAK.map((row) => row.map(([x, y, z]): Point => [x * slim, y, z]));
  const folds: readonly GearTone[] = ['deep', 'main', 'main'];
  b.mirror(() => {
    shell(b, [loop(rows[6]!, 'edge', pelvis), loop(rows[5]!, folds, pelvis), loop(rows[4]!, folds, pelvis), loop(rows[3]!, folds, pelvis), loop(rows[2]!, folds, pelvis), loop(rows[1]!, ['main', 'light', 'light'], chest), loop(rows[0]!, null, chest)], { lining: 'deep' });
    b.part(chest, () => {
      const hem = (t: number, lift: number): Row => [0, 1].map((column): Point => {
        const [x, y, z] = mix(rows[1]![3 - column]!, rows[0]![3 - column]!, t);
        return [x, y, z - lift];
      });
      const sigil: Row = [[0, 158, rows[1]![3]![2] - 4.4], [6, 166, rows[1]![2]![2] - 2], [0, 176, rows[1]![3]![2] - 0.4]];
      b.newSurface();
      b.facet(sigil, BEHIND, gearPaint('edge', { priority: 1 }));
      const heart: Row = [[0, 162, rows[1]![3]![2] - 4.2], [3, 166.4, rows[1]![3]![2] - 3], [0, 172, rows[1]![3]![2] - 1]];
      b.facet(heart, BEHIND, gearPaint('glow', { priority: 2 }));
      strip(b, hem(0.82, 0.8), hem(1, 0.8), 'edge', BEHIND);
      b.newSurface();
    });
  });
}

export function resonator(b: ModelBuilder, body: Frame): void {
  const grip = gripOf(body);
  b.part(JOINT.handR, () =>
    b.at({ x: grip[0], y: grip[1], z: grip[2] }, () => {
      const ring = (z: number, radius: number): Row => Array.from({ length: 6 }, (_, side): Point => {
        const angle = -(side / 6) * Math.PI * 2;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
      });
      const tapered = (parts: readonly (readonly [number, number, GearTone])[]): void => shell(b, parts.map(([z, radius, tone]) => loop([...ring(z, radius)].reverse(), tone)), { closed: true });
      tapered([[-138, 0.4, 'steel'], [-128, 2.6, 'edge'], [-124, 2.2, 'dark'], [-30, 2, 'edge'], [-27, 3, 'edge'], [-24, 2, 'clothDeep'], [20, 2, 'edge'], [23, 3, 'edge'], [26, 2, 'dark'], [58, 2, 'edge'], [61, 3.8, 'main'], [68, 4.6, 'edge'], [71, 3, 'dark'], [73, 0.6, 'dark']]);
      tapered([[76, 0.4, 'glow'], [86, 5, 'glow'], [100, 0.4, 'glow']]);
      for (let prong = 0; prong < 3; prong++) {
        const turn = (prong / 3) * Math.PI * 2 + Math.PI / 2;
        const [cx, cy] = [Math.cos(turn), Math.sin(turn)];
        const [tx, ty] = [-cy, cx];
        const at = (radius: number, z: number, wide: number): Point => [cx * radius + tx * wide, cy * radius + ty * wide, z];
        const path = [[4.4, 65, 2.4], [12, 78, 2.4], [12.6, 93, 2], [6, 109, 0.3]] as const;
        const ribs = path.map(([radius, z, wide]): Row => [at(radius, z, wide), at(radius, z, -wide), at(radius - wide * 1.6, z, 0)]);
        for (let step = 0; step + 1 < ribs.length; step++) {
          const [from, to] = [ribs[step]!, ribs[step + 1]!];
          b.facet([from[0]!, from[1]!, to[1]!, to[0]!], [cx, cy, 0], gearPaint(step === 1 ? 'light' : 'main'));
          b.facet([from[0]!, from[2]!, to[2]!, to[0]!], [tx - cx * 0.4, ty - cy * 0.4, 0], gearPaint('edge'));
          b.facet([from[1]!, from[2]!, to[2]!, to[1]!], [-tx - cx * 0.4, -ty - cy * 0.4, 0], gearPaint('deep'));
        }
      }
      b.newSurface();
    }),
  );
}
