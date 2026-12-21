import type { ModelBuilder, Point } from './builder.ts';
import { fist, footRow, shaftRow, SLOT, trouserLegs } from './body.ts';
import { ARM, armholeSeam, armRow, JOINT, LEG, legRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Row } from './frame.ts';
import { AHEAD, BEHIND, crate, gearPaint, gripOf, headLine, inlay, loop, mix, plus, rod, shell, solid, strip, stud, type GearTone } from './plating.ts';
import { RIFLE_TILT } from './stance.ts';

export function hood(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const opening = line([[10, 203, 11], [13, 210, 12], [12, 219, 14], [6, 225, 17], [0, 226, 18]]);
      const rim = line([[13, 199, 9], [16, 210, 11], [14, 222, 14], [7, 229, 17], [0, 230, 19]]);
      const crown = line([[16, 195, 0], [17, 210, 1], [15, 224, 2], [8, 233, 3], [0, 235, 3]]);
      const back = line([[14, 193, -13], [15, 209, -14], [13, 222, -13], [7, 231, -11], [0, 233, -12]]);
      const nape = line([[0, 191, -19], [0, 206, -21], [0, 220, -20], [0, 229, -17], [0, 233, -12]]);
      const across = (from: Row, to: Row, tones: readonly GearTone[]): void => {
        for (let step = 0; step + 1 < from.length; step++) {
          const middle = mix(from[step]!, to[step + 1]!, 0.5);
          b.facet([from[step]!, from[step + 1]!, to[step + 1]!, to[step]!], [middle[0], middle[1] - 212, middle[2] + 2], gearPaint(tones[step]!));
        }
      };
      b.newSurface();
      across(opening, rim, ['edge', 'edge', 'edge', 'edge']);
      b.newSurface();
      across(rim, crown, ['deep', 'main', 'main', 'light']);
      across(crown, back, ['deep', 'main', 'main', 'light']);
      across(back, nape, ['deep', 'deep', 'main', 'main']);
      b.newSurface();
      shell(b, [
        loop(line([[0, 213, 16.4], [6, 214, 15.6], [11, 214, 11.4], [12.6, 214, 5]]), 'rubber'),
        loop(line([[0, 214, 19], [6, 214.6, 18.6], [11.6, 215, 12.4], [13, 215, 5]]), ['steel', 'glow', 'rubber']),
        loop(line([[0, 220, 19], [6, 220.4, 18.4], [11.6, 220, 12.4], [13, 220, 5]]), 'rubber'),
        loop(line([[0, 221, 16.4], [6, 221, 15.6], [11, 221, 11.4], [12.6, 221, 5]])),
      ]);
    });
    b.newSurface();
    shell(b, [loop(line([[15, 203, 4], [18, 204, 2], [18, 204, -4], [15, 203, -6]]), 'steel'), loop(line([[15, 214, 4], [19, 213, 2], [19, 213, -4], [15, 214, -6]]), 'steelLight'), loop(line([[14, 216, 2], [15, 216, 1], [15, 216, -3], [14, 216, -4]]))]);
    strip(b, line([[14, 203, 7], [9, 200, 15], [5, 200, 18]]), line([[14, 205, 7], [9, 202, 15], [5, 202, 18]]), 'steel', AHEAD);
    strip(b, line([[6, 199, 18.6], [2.6, 199, 19]]), line([[6, 202, 18.6], [2.6, 202, 19]]), 'rubber', AHEAD);
  });
  const shoulders = torsoRow(body, [181, 185, 188, 191, 188, 186, 185], [6, 5, 4.4, 5, 4.4, 5, 5]);
  const cowl: readonly Row[] = [
    shoulders,
    moved(torsoSeam(body, 'collar', [7, 7.6, 7.6, 5.4, 6, 6, 6]), 0, 1, 0),
    moved(torsoSeam(body, 'collar', [6.6, 6.4, 6.4, 4.4, 3.4, 3.4, 3.4]), 0, 7, 0),
    moved(torsoSeam(body, 'collar', [3, 3, 3, 2, 2, 2, 2]), 0, 6, 0),
  ];
  b.part(JOINT.chest, () =>
    b.mirror(() => shell(b, [loop(cowl[0]!, ['deep', 'main', 'main', 'main', 'main', 'deep']), loop(cowl[1]!, ['light', 'light', 'main', 'main', 'main', 'main']), loop(cowl[2]!, 'dark'), loop(cowl[3]!)])),
  );
}

const VEST_LOW: Fit = [142, 142, 143, 144, 143, 142, 142];

export function jacket(b: ModelBuilder, body: Frame): void {
  const { pelvis, chest } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const vest = [
    on(plus(VEST_LOW, 3), 3.6),
    on(159, [4, 4.4, 3.4, 2.4, 3.4, 4, 3.6]),
    torsoSeam(body, 'chest', [4.6, 4.8, 3.4, 1.8, 3.4, 4.4, 4]),
    on([182, 185, 182, 180, 182, 186, 185], [4.4, 4.6, 2.8, 1.4, 2.8, 4, 3.6]),
  ] as const;
  b.mirror((side) => {
    const hem: Fit = [124, 125, 127, 128, 126, 122, 121];
    shell(b, [
      loop(on(hem, 0), 'clothDeep', pelvis),
      loop(on(hem, 6), 'edge', pelvis),
      loop(on(plus(hem, 3), 5.4), ['main', 'main', 'deep', 'deep', 'main', 'main'], pelvis),
      loop(on(139, 1.8), 'dark', pelvis),
      loop(on(150, 1.4), ['main', 'main', 'deep', 'deep', 'main', 'main'], chest),
      loop(torsoSeam(body, 'chest', [1, 1, 0, 0, 0, 1, 1]), ['main', 'main', null, null, 'main', 'main'], chest),
      loop(torsoSeam(body, 'yoke', [1, 1, 0, 0, 0, 1, 1]), ['light', 'light', 'main', 'main', 'light', 'light'], chest),
      loop(torsoSeam(body, 'collar'), null, chest),
    ]);
    shell(b, [
      loop(on(VEST_LOW, 1), 'clothDeep', chest),
      loop(on(VEST_LOW, 3.8), 'clothLight'),
      loop(vest[0], ['cloth', 'cloth', 'clothDeep', 'clothDeep', 'cloth', 'cloth']),
      loop(vest[1], ['clothLight', 'cloth', 'clothDeep', 'clothDeep', 'cloth', 'clothLight']),
      loop(vest[2], ['cloth', 'clothLight', null, null, 'clothLight', 'cloth']),
      loop(vest[3], 'clothLight'),
      loop(on([184.5, 187.5, 184.5, 182.5, 184.5, 188.5, 187.5], [1, 1, 0.6, 0.4, 0.6, 1, 1])),
    ]);
    const { upperArm, forearm, hand } = limbOf(side);
    const sleeve: readonly GearTone[] = ['main', 'deep', 'deep', 'deep', 'main', 'light'];
    const cuff: Fit = 134;
    shell(
      b,
      [
        loop(wristSeam(body), 'clothDeep', hand),
        loop(armRow(body, 133, 0.4), 'clothDeep', forearm),
        loop(armRow(body, cuff, 2.8), 'edge'),
        loop(armRow(body, 137, 2.6), sleeve),
        loop(armRow(body, 146, 1.6), sleeve),
        loop(armRow(body, 153, 1), sleeve, upperArm),
        loop(armRow(body, 163, 1.2), sleeve),
        loop(shoulderRing(body, 1.2), sleeve),
        loop(armholeSeam(body), null, chest),
      ],
      { closed: true },
    );
    b.part(upperArm, () => {
      const out = body.physique === 'male' ? 0 : -5;
      const cap = (y: number, half: number, reach: number): Row => [[21 + out, y, half], [32 + out, y - 1, half], [reach + out, y - 2, -1], [32 + out, y - 1, -half - 2], [21 + out, y, -half - 2]];
      solid(
        b,
        [
          loop(cap(167, 8, 36), 'clothDeep'),
          loop(cap(166, 11, 41), 'edge'),
          loop(cap(169, 11, 41), ['cloth', 'clothLight', 'clothLight', 'cloth']),
          loop(cap(180, 10.4, 39), ['cloth', 'clothLight', 'clothLight', 'cloth']),
          loop([[22 + out, 187, 7], [30 + out, 187.5, 7], [35 + out, 187, -1], [30 + out, 187.5, -9], [22 + out, 187, -9]], 'cloth'),
        ],
        'clothDeep',
      );
    });
  });
  b.part(chest, () => {
    const pouch = (x: number, y: number, across: number, tall: number, tone: GearTone): void => {
      const face = Math.round(torsoFront(body, x, y + tall / 2, 3.4)[2]);
      crate(b, [x, y, face], [across, tall, 4], { front: tone, side: 'clothDeep', top: 'clothLight' });
      const flap = (level: number): Row => [[x - across / 2, level, face + 4], [x + across / 2, level, face + 4]];
      strip(b, flap(y + tall * 0.6), flap(y + tall), 'deep', AHEAD);
      strip(b, [[x - 1, y + tall * 0.4, face + 4.6], [x - 1, y + tall * 0.75, face + 4.6]], [[x + 1, y + tall * 0.4, face + 4.6], [x + 1, y + tall * 0.75, face + 4.6]], 'strap', AHEAD);
    };
    pouch(-11, 146, 8, 12, 'main');
    pouch(-2, 146, 8, 12, 'main');
    pouch(9, 147, 9, 10, 'light');
    stud(b, inlay([vest[2]], TORSO.chest, -1.9, 0, 1.4)[0][0]!, 4, 4, 2.4, 'steel', 'glow');
    b.mirror(() => {
      strip(b, ...inlay(vest.slice(1), TORSO.chest, -3.6, -0.2, 1), 'strap', AHEAD);
      const buckle = inlay([vest[1], vest[2]], TORSO.chest, -4.4, 0, 1.8).map(([low, high]): Row => [mix(low!, high!, 0.1), mix(low!, high!, 0.4)]) as [Row, Row];
      strip(b, ...buckle, 'steel', AHEAD);
    });
  });
}

export function gloves(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('strap'), back: gearPaint('cloth'), fingers: { colour: SLOT.skin } }, 0.6);
    });
    shell(
      b,
      [loop(armRow(body, 124.5, 0.4), 'clothDeep', forearm), loop(armRow(body, 124.5, 2.4), 'clothLight'), loop(armRow(body, 130, 2.4), 'strap'), loop(armRow(body, 132, 2), 'cloth'), loop(armRow(body, 135, 0.8))],
      { closed: true },
    );
  });
  const top = armRow(body, 133, 3.2);
  b.part(JOINT.forearmL, () => {
    const centre = mix(top[ARM.outer]!, top[ARM.frontOuter]!, 0.5);
    crate(b, [centre[0], 128, centre[2] - 2], [5, 9, 5], { front: 'steel', side: 'rubber', top: 'steelLight' });
    b.facet([[centre[0] - 1.6, 130, centre[2] + 3.6], [centre[0] + 1.6, 130, centre[2] + 3.6], [centre[0] + 1.6, 135, centre[2] + 3.6], [centre[0] - 1.6, 135, centre[2] + 3.6]], AHEAD, gearPaint('glow', { flat: true, priority: 1 }));
  });
}

export function fatigues(b: ModelBuilder, body: Frame): void {
  const { pelvis } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('cloth') }, { tucked: 31 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(on(127, 1), 'clothDeep', pelvis), loop(on(127, 2.2), 'strap'), loop(on(132, 2.2), 'strap'), loop(on(134, 0.8))]);
    const cap: Fit = [70, 71, 73, 73, 73, 71];
    shell(
      b,
      [
        loop(legRow(body, cap, 0.6), 'clothDeep', shin),
        loop(legRow(body, cap, [4.4, 3, 1.4, 1.2, 1.4, 3]), 'edge'),
        loop(legRow(body, plus(cap, 3), [4.8, 3.2, 1.4, 1.2, 1.4, 3.2]), ['light', 'main', 'strap', 'strap', 'main', 'main']),
        loop(legRow(body, [84, 82, 78, 78, 78, 82], [3.6, 2.4, 1.2, 1, 1.2, 2.4]), 'edge'),
        loop(legRow(body, [86, 84, 79, 79, 79, 84], 0.4)),
      ],
      { closed: true },
    );
    const guard = (level: Fit, pad: number, wrap: number): Row => {
      const row = legRow(body, level, [pad, wrap, 0.8, 0.8, 0.8, wrap]);
      return [row[LEG.backInner]!, row[LEG.frontInner]!, row[LEG.front]!, row[LEG.frontOuter]!, row[LEG.backOuter]!];
    };
    shell(b, [loop(guard(33, 1, 0.6), 'clothDeep', shin), loop(guard(33, 4, 2.4), ['deep', 'edge', 'edge', 'deep']), loop(guard(37, 4, 2.4), ['deep', 'main', 'light', 'deep']), loop(guard(56, 4, 2.6), ['deep', 'light', 'main', 'deep']), loop(guard([66, 63, 60, 60, 60, 63], 4, 2.6), 'edge'), loop(guard([69, 65, 61, 61, 61, 65], 0.6, 0.6))]);
    const band = (level: number): void => shell(b, [loop(legRow(body, level, 0.8), 'strap', thigh), loop(legRow(body, level, 1.8), 'strap'), loop(legRow(body, level + 4, 1.8), 'strap'), loop(legRow(body, level + 4, 0.8))], { closed: true });
    if (side === -1) band(99);
  });
  b.part(JOINT.thighR, () => {
    const out = legRow(body, 96, 1.4)[LEG.frontOuter]!;
    const case_ = (y: number, reach: number, half: number): Row => [[-out[0] + 1, y, half], [-out[0] - reach, y, half - 1], [-out[0] - reach, y, -half - 1], [-out[0] + 1, y, -half - 2]];
    b.newSurface();
    const rows = [case_(80, 3, 4), case_(84, 5, 5), case_(103, 6, 6), case_(108, 4.4, 5)];
    const tones: readonly GearTone[] = ['clothDeep', 'deep', 'main'];
    for (let level = 0; level + 1 < rows.length; level++)
      for (let column = 0; column < 3; column++)
        b.facet([rows[level]![column]!, rows[level]![column + 1]!, rows[level + 1]![column + 1]!, rows[level + 1]![column]!], column === 0 ? AHEAD : column === 1 ? [-1, 0, 0] : BEHIND, gearPaint(tones[level]!));
    b.facet(rows[3]!, [0, 1, 0], gearPaint('light'));
    b.facet(rows[0]!, [0, -1, 0], gearPaint('clothDeep'));
  });
  b.part(pelvis, () => {
    const at = (x: number, y: number): Point => torsoFront(body, x, y, 2.2);
    b.newSurface();
    b.mirror(() => b.facet([at(0, 127), at(3.6, 127), at(3.6, 132), at(0, 132)], AHEAD, gearPaint('steelLight', { priority: 1 })));
  });
}

export function treads(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    shell(
      b,
      [
        loop(footRow(body, 0, 0.7), 'rubber', foot),
        loop(footRow(body, 1, 0.7), ['deep', 'cloth', 'clothDeep', 'clothDeep', 'clothDeep', 'cloth']),
        loop(footRow(body, 2, 0.6, 1), ['cloth', 'cloth', 'cloth', 'clothDeep', 'clothDeep', 'cloth']),
        loop(shaftRow(body, 23, 3), 'strap'),
        loop(shaftRow(body, 26, 3.4), 'clothLight'),
        loop(shaftRow(body, 32, 5), 'clothDeep', shin),
        loop(shaftRow(body, 32, 0)),
      ],
      { closed: true },
    );
    b.part(foot, () => b.polygon([...footRow(body, 0, 0.7)].reverse(), gearPaint('rubber')));
    b.newSurface();
  });
}

export function pack(b: ModelBuilder, body: Frame): void {
  const back = body.physique === 'male' ? -14 : -12;
  b.part(JOINT.chest, () => {
    b.mirror(() => {
      const row = (y: number, half: number, depth: number): Row => [[half, y, back + 2], [half, y, back - depth + 3], [half - 3, y, back - depth], [0, y, back - depth]];
      const face = [row(151, 12, 11), row(172, 12, 13)] as const;
      shell(b, [
        loop([[0, 146, back + 2], [0, 146, back - 4], [0, 146, back - 4], [0, 146, back - 4]], 'clothDeep'),
        loop(row(146, 11, 8), 'cloth'),
        loop(face[0], ['clothDeep', 'cloth', 'cloth']),
        loop(face[1], ['deep', 'main', 'main']),
        loop(row(181, 12, 12), ['main', 'light', 'light']),
        loop(row(187, 9, 7), 'main'),
        loop([[0, 188, back + 2], [0, 188, back - 2], [0, 188, back - 2], [0, 188, back - 2]]),
      ]);
      strip(b, [mix(face[0][2]!, face[0][3]!, 0.2), mix(face[1][2]!, face[1][3]!, 0.2)].map(([x, y, z]): Point => [x, y, z - 0.8]), [mix(face[0][2]!, face[0][3]!, 0.5), mix(face[1][2]!, face[1][3]!, 0.5)].map(([x, y, z]): Point => [x, y, z - 0.8]), 'strap', BEHIND);
    });
    const roll = (x: number, radius: number): Row => Array.from({ length: 6 }, (_, side): Point => [x, 143 + Math.sin((side / 6) * Math.PI * 2) * radius, back - 6 + Math.cos((side / 6) * Math.PI * 2) * radius]);
    b.newSurface();
    const [left, right] = [roll(15, 5), roll(-15, 5)];
    left.forEach((corner, index) => {
      const next = (index + 1) % left.length;
      const middle = mix(corner, left[next]!, 0.5);
      b.facet([corner, left[next]!, right[next]!, right[index]!], [0, middle[1] - 143, middle[2] - back + 6], gearPaint('deep'));
    });
    b.facet(left, [1, 0, 0], gearPaint('light'));
    b.facet(right, [-1, 0, 0], gearPaint('light'));
    b.newSurface();
    rod(b, [-10, 180, back - 6], [-12, 214, back - 8], 0.9, 0.5, 'steel');
  });
}

export function railRifle(b: ModelBuilder, body: Frame): void {
  const grip = gripOf(body);
  b.part(JOINT.handR, () =>
    b.at({ x: grip[0], y: grip[1], z: grip[2], pitch: RIFLE_TILT }, () => {
      const row = (z: number, half: number, low: number, high: number): Row => [[half, low, z], [half, high, z], [half * 0.5, high + 1.6, z], [-half * 0.5, high + 1.6, z], [-half, high, z], [-half, low, z], [-half * 0.5, low - 1.4, z], [half * 0.5, low - 1.4, z]];
      const across = (tones: readonly [GearTone, GearTone, GearTone]): readonly GearTone[] => [tones[0], tones[1], tones[1], tones[1], tones[0], tones[2], tones[2], tones[2]];
      const [butt, muzzle] = [row(-28, 2, 0, 7), row(38, 2, 4, 6)];
      shell(
        b,
        [
          loop(butt, 'clothLight'),
          loop(row(-26, 3, -1, 8), across(['cloth', 'clothLight', 'clothDeep'])),
          loop(row(-17, 2.6, 2, 7.4), across(['steel', 'steelLight', 'rubber'])),
          loop(row(-7, 3, 2, 8), 'edge'),
          loop(row(-5, 4, 2, 9), across(['main', 'light', 'deep'])),
          loop(row(12, 4, 2, 9), 'edge'),
          loop(row(14, 2.4, 3.8, 6.8), across(['cloth', 'clothLight', 'clothDeep'])),
          loop(row(34, 2.4, 3.8, 6.8), 'edge'),
          loop(row(36, 2, 4, 6), 'steel'),
          loop(muzzle),
        ],
        { closed: true },
      );
      b.facet(butt, BEHIND, gearPaint('rubber', { flat: true }));
      b.facet(muzzle, AHEAD, gearPaint('steel', { flat: true }));
      b.newSurface();
      for (const lift of [2, 8]) crate(b, [0, lift, 36], [4, 2, 30], { front: 'steelLight', side: 'steel', top: 'steelLight' });
      crate(b, [0, 4, 38], [2, 4, 22], { front: 'glow', side: 'glow', top: 'glow' });
      crate(b, [0, 10.6, -4], [2.4, 2, 16], { front: 'rubber', side: 'rubber', top: 'steel' });
      crate(b, [0, 12.6, -2], [4, 5, 13], { front: 'glow', side: 'steel', top: 'steelLight' });
      crate(b, [0, -8, -3], [3, 10, 5], { front: 'rubber', side: 'rubber', top: 'rubber' });
      crate(b, [0, -9, 6], [3, 11, 6], { front: 'deep', side: 'main', top: 'main' });
    }),
  );
}
