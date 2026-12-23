import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, disc, louvres, panelAt, patch, pipe, plate, spot, stencil, symbol, type Outline, type Panel } from '../../kit/hardware.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import { armShift, BRIGHT, clad, cladLook, flushLook, FRAME, METAL, mount, PALE, panelOn, prism, SHELL, shifted, suitFit, toneBy, turned, type Cladding, type Place } from '../cladding.ts';
import { drawn } from '../../kit/hardware.ts';
import type { Tiered } from '../forms.ts';
import { armholeSeam, armRow, limbOf, shoulderRing, torsoFront, torsoRow, wristSeam, type Frame, type Row } from '../frame.ts';
import { cornersOf, fin, GOLD, LIT, rivets, RUBBER, shard, spike } from '../ornament.ts';
import { AHEAD, gearPaint, loop, shell, throat, type GearTone } from '../plating.ts';

interface Collar {
  readonly rise: number;
  readonly flare: number;
  readonly tones: readonly [GearTone, GearTone];
}

const hullOf = (body: Frame): readonly Row[] => {
  const fit = suitFit(body);
  return [
    fit([[0, 151, 12], [9, 151, 12], [16, 152, 8], [19, 153, -1], [16, 153, -10], [9, 152, -12], [0, 152, -11]]),
    fit([[0, 148, 19], [12, 148, 18], [20, 150, 10], [23, 151, -1], [20, 151, -12], [11, 150, -17], [0, 150, -17]]),
    fit([[0, 157, 23], [14, 157, 22], [22, 158, 11], [25, 158, -1], [21, 158, -14], [12, 157, -19], [0, 157, -19]]),
    fit([[0, 177, 22], [14, 178, 21], [21, 179, 10], [22, 180, -1], [20, 180, -13], [12, 180, -19], [0, 180, -19]]),
    fit([[0, 187, 15], [10, 189, 14], [17, 190, 7], [17, 192, -1], [16, 191, -10], [9, 192, -15], [0, 192, -15]]),
    fit([[0, 188, 9], [6, 191, 7], [8, 193, 4], [9, 195, -1], [7, 195, -7], [6, 195, -8], [0, 195, -9]]),
  ];
};

function undersuit(b: ModelBuilder, body: Frame, ribTones: readonly [GearTone, GearTone] = ['cloth', 'clothDeep']): void {
  const { pelvis, chest } = JOINT;
  b.mirror((side) => {
    const ribs = [torsoRow(body, 131, 1), torsoRow(body, 137, 2.6), torsoRow(body, 140, 1), torsoRow(body, 147, 2.6), torsoRow(body, 152, 1)];
    shell(b, ribs.map((row, index) => loop(row, ribTones[index % 2]!, index < 3 ? pelvis : chest)), { flat: true });
    const { upperArm, forearm, hand } = limbOf(side);
    shell(b, [
      loop(wristSeam(body), 'clothDeep', hand),
      loop(armRow(body, 147, 1.6), 'rubber', forearm),
      loop(armRow(body, 151, 0.4), 'rubber', forearm),
      loop(armRow(body, 155, 1.6), 'cloth', upperArm),
      loop(armRow(body, 166, 1), 'cloth', upperArm),
      loop(shoulderRing(body, 0.6), 'cloth', upperArm),
      loop(armholeSeam(body), null, chest),
    ], { closed: true });
  });
}

function breastplate(b: ModelBuilder, body: Frame, hull: readonly Row[], collar: Collar): void {
  const fit = suitFit(body);
  const { rise, flare, tones } = collar;
  b.part(JOINT.chest, () => b.mirror(() => {
    shell(b, [loop(hull[0]!, 'graphiteDeep'), loop(hull[1]!, 'graphite'), loop(hull[2]!, 'graphite'), loop(hull[3]!, 'graphite'), loop(hull[4]!, 'graphiteDeep'), loop(hull[5]!)], { flat: true });
    const neck: readonly Row[] = [
      fit([[0, 184, 14], [9, 185, 12], [14, 187, 6], [15, 189, -2], [13, 189, -10], [8, 189, -15], [0, 189, -17]]),
      fit([[0, 188 + rise * 0.2, 17 + flare], [9 + flare * 0.5, 189 + rise * 0.3, 15 + flare], [15 + flare, 191 + rise * 0.8, 7 + flare * 0.5], [16 + flare, 192 + rise, -2], [14 + flare, 192 + rise, -11 - flare * 0.5], [8 + flare * 0.5, 192 + rise, -17 - flare], [0, 192 + rise, -19 - flare]]),
      fit([[0, 193, 13], [7, 194, 11], [12, 196, 5], [13, 197, -2], [11, 197, -10], [7, 197, -14], [0, 197, -16]]),
    ];
    shell(b, [loop(neck[0]!, tones[0]), loop(neck[1]!, tones[1]), loop(neck[2]!, 'graphiteDeep'), loop(throat(neck[2]!))], { flat: true });
  }));
}

const FIN_PROFILE = [[18, 196], [35, 192], [44, 183], [44, 167], [36, 164], [21, 175]] as const;
const LOW_PROFILE = [[19, 194], [33, 190], [40, 182], [40, 170], [34, 167], [21, 176]] as const;

function shoulderCap(b: ModelBuilder, body: Frame, profile: Outline, cladding: Cladding, ends: GearTone = 'main'): void {
  const slide = armShift(body);
  const rings = drawn(profile.map(([x, y]) => [x + slide, y] as const), 14, -17, 3);
  prism(b, rings, (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(cladding)(facing)), [ends, 'deep']);
}

const FRONT = 1;

function scrap(b: ModelBuilder, body: Frame): void {
  const hull = hullOf(body);
  const slide = armShift(body);
  undersuit(b, body, ['rubber', 'graphiteLight']);
  breastplate(b, body, hull, { rise: 0, flare: 0, tones: ['strap', 'rubber'] });
  let [slab, side]: [Row, Row] = [[], []];
  b.mirror((flank) => {
    b.part(JOINT.chest, () => {
      if (flank === FRONT) {
        slab = clad(b, hull, [[0.02, 2.06], [0.98, 2.02], [0.98, 3.5], [0.06, 3.62]], 4.4, 0.8, SHELL);
        clad(b, hull, [[1.04, 1.5], [1.94, 1.6], [1.9, 2.9], [1.04, 2.9]], 2.6, 0.6, SHELL);
        clad(b, hull, [[0.2, 1.05], [1.1, 1.1], [1.0, 1.66], [0.1, 1.6]], 2, 0.6, FRAME);
      } else side = clad(b, hull, [[0.12, 2.1], [0.98, 2.04], [0.96, 2.96], [0.1, 2.9]], 2.4, 0.6, { ...SHELL, face: 'rust' });
      clad(b, hull, [[4.2, 1.4], [5.9, 1.4], [5.9, 3.2], [4.2, 3.1]], 2.4, 0.8, flank === FRONT ? FRAME : SHELL);
    });
    b.part(limbOf(flank).upperArm, () => {
      if (flank === FRONT) {
        shoulderCap(b, body, LOW_PROFILE, SHELL);
        rivets(b, panelAt([30 + slide, 181, 14], AHEAD), [[-5, 5], [5, 1], [6, -8]], 2.2);
      } else for (const [level, pad] of [[186, 0], [177, 2], [168, 2]] as const) prism(b, drawn([[20 + slide, level - 4], [37 + pad + slide, level - 5], [38 + pad + slide, level + 1], [24 + slide, level + 5]], 12, -14, 1), toneBy(RUBBER), ['rubber', 'rubber']);
    });
  });
  b.part(JOINT.chest, () => {
    const face = panelOn(slab);
    rivets(b, face, cornersOf(13, 17), 2.2, 0.7);
    patch(b, face, [0, -4], [16, 2.6], gearPaint('strap'), 0.8);
    patch(b, face, [1, 4], [8, 6], gearPaint('hazard'), 0.7);
    patch(b, face, [1, 4], [4.4, 3], gearPaint('graphiteDeep', { priority: 2 }), 1);
    const gauge = panelOn(side, -1);
    barrel(b, spot(gauge, 0, 2), spot(gauge, 0, 2, 3.4), turned([[0, 5.4, 'steel'], [1, 4.6, 'steelLight']]), { sides: 8, end: gearPaint('ink'), flat: true });
    patch(b, gauge, [0.8, 2.8], [4.4, 1.2], gearPaint('glow'), 4);
    const over = (x: number, y: number, lift: number) => torsoFront(body, x, y, lift);
    pipe(b, [[17, 190, 10], over(9, 176, 10), over(-3, 162, 11), over(-14, 148, 8), [-21, 139, 2]], { radius: 1.6, sides: 4, paint: gearPaint('strap', { flat: true }) });
  });
}

function ferro(b: ModelBuilder, body: Frame): void {
  const hull = hullOf(body);
  const slide = armShift(body);
  undersuit(b, body);
  breastplate(b, body, hull, { rise: 5, flare: 2.4, tones: ['deep', 'main'] });
  b.mirror((flank) => {
    b.part(JOINT.chest, () => {
      clad(b, hull, [[0, 2.02], [0.98, 2.02], [0.98, 2.98], [0, 2.98]], 4.4, 1.4, SHELL);
      clad(b, hull, [[0, 3.04], [0.98, 3.04], [0.98, 3.8], [0, 3.8]], 4, 1.4, BRIGHT);
      clad(b, hull, [[1.04, 2.02], [1.9, 2.1], [1.9, 2.96], [1.04, 2.96]], 3, 1.2, SHELL);
      clad(b, hull, [[0, 1.1], [1.1, 1.1], [1.1, 1.9], [0, 1.9]], 3, 1, FRAME);
      clad(b, hull, [[2.06, 1.3], [2.9, 1.4], [2.9, 2.9], [2.06, 2.9]], 2.4, 1, FRAME);
      clad(b, hull, [[4.4, 1.3], [6, 1.3], [6, 3.4], [4.4, 3.3]], 4, 1.4, SHELL);
    });
    b.part(limbOf(flank).upperArm, () => {
      shoulderCap(b, body, FIN_PROFILE.map(([x, y]) => [x - 1, y - 1] as const), SHELL);
      const face = mount(b, panelAt([42 + slide, 175, -1.5], [1, 0, 0]), [0, 0], [20, 13], 3, 1.2, FRAME);
      rivets(b, face, cornersOf(14, 8), 2);
    });
  });
  b.part(JOINT.chest, () => {
    const front = panelAt([0, 168, torsoFront(body, 0, 168, 0)[2] + 13.4], AHEAD);
    rivets(b, front, [[-15, 7], [15, 7], [-15, -8], [15, -8], [-6, 8], [6, 8]], 2.4, 0.6);
    patch(b, front, [0, 1], [18, 4.6], gearPaint('hazard'), 0.8);
    for (const x of [-6, 0, 6]) patch(b, front, [x, 1], [2.4, 4.6], gearPaint('graphiteDeep', { priority: 2 }), 1.1);
    for (const x of [-9, 9]) patch(b, front, [x, -5], [7, 2], gearPaint('glow'), 0.8);
  });
}

function plasteel(b: ModelBuilder, body: Frame): void {
  const hull = hullOf(body);
  const slide = armShift(body);
  let [pec, rib, pad]: [Row, Row, Row] = [[], [], []];
  undersuit(b, body);
  breastplate(b, body, hull, { rise: 0, flare: 0, tones: ['rubber', 'graphiteLight'] });
  b.mirror((side) => {
    b.part(JOINT.chest, () => {
      pec = clad(b, hull, [[0.12, 2.12], [0.96, 2.12], [0.96, 2.95], [0.12, 2.95]], 3, 1.2, SHELL);
      clad(b, hull, [[0.14, 3.1], [0.94, 3.1], [0.94, 3.88], [0.14, 3.88]], 2, 1, BRIGHT);
      rib = clad(b, hull, [[0.12, 1.15], [0.94, 1.15], [0.94, 2.02], [0.12, 2.02]], 2, 1, PALE);
      clad(b, hull, [[1.12, 1.3], [1.92, 1.5], [1.92, 2.9], [1.12, 2.9]], 2, 1, SHELL);
    });
    b.part(limbOf(side).upperArm, () => {
      shoulderCap(b, body, FIN_PROFILE, SHELL);
      patch(b, panelAt([32 + slide, 179, 14], AHEAD), [0, 0], [14, 1.6], gearPaint('graphiteDeep'), 0.6);
      const face = plate(b, { outline: shifted([[44, 168, 9], [44, 168, -12], [44, 182, -12], [44, 182, 9]], slide), lift: [2.6, 0, 0], bevel: 1 }, flushLook(BRIGHT));
      if (side === 1) pad = face;
      plate(b, { outline: shifted([[20, 195, 8], [33, 192, 8], [33, 192, -11], [20, 195, -11]], slide), lift: [0.6, 2, 0], bevel: 1 }, flushLook(FRAME));
    });
  });
  b.part(JOINT.upperArmL, () => stencil(b, panelOn(pad), '07', { cell: 2, lift: 0.5 }, gearPaint('graphiteDeep')));
  b.part(JOINT.chest, () => {
    const badge = panelOn(pec);
    symbol(b, badge, 'mcorp', { cell: 1, y: 3, lift: 0.6 }, gearPaint('graphiteDeep'));
    patch(b, badge, [0, -5], [9, 1.4], gearPaint('hazard'), 0.6);
    const status = panelOn(rib);
    patch(b, status, [0, 0.4], [9, 5], gearPaint('graphiteDeep'), 0.6);
    for (const [x, tall] of [[-3, 1.6], [-0.4, 3], [2.4, 2.2]] as const) patch(b, status, [x, -1.4 + tall / 2], [1.6, tall], gearPaint('glow', { priority: 2 }), 1);
    louvres(b, panelOn(pec, -1), [-2, 4], [6, 5], 2, gearPaint('graphiteDeep'), 0.6);
    const port = panelOn(rib, -1);
    barrel(b, spot(port, 0, 0), spot(port, 0, 0, 4), turned([[0, 4.4, 'graphiteLight'], [1, 3.4, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
  });
}

const reactor = (b: ModelBuilder, face: Panel, radius: number, rim: GearTone, lit: GearTone = 'glow'): void => {
  barrel(b, spot(face, 0, 0), spot(face, 0, 0, 3.4), turned([[0, radius * 1.4, rim], [0.6, radius * 1.3, rim], [1, radius, 'graphiteDeep']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('graphiteDeep'), flat: true });
  disc(b, face, radius * 0.74, 8, gearPaint(lit, { priority: 1 }), 3.9, Math.PI / 8);
};

function duralloy(b: ModelBuilder, body: Frame): void {
  const hull = hullOf(body);
  const slide = armShift(body);
  undersuit(b, body, ['clothDeep', 'graphiteDeep']);
  breastplate(b, body, hull, { rise: 4, flare: 1.6, tones: ['graphite', 'light'] });
  const wedge = (places: readonly Place[], depth: number, cladding: Cladding, bevel = 1.2): Row => clad(b, hull, places, depth, bevel, cladding);
  b.mirror((side) => {
    b.part(JOINT.chest, () => {
      wedge([[0.34, 2.5], [0.98, 2.72], [0.98, 2.98], [0.3, 2.98]], 3.6, SHELL);
      wedge([[0.3, 3.04], [0.98, 3.04], [0.98, 3.8], [0.28, 3.86]], 3.4, BRIGHT);
      wedge([[1.04, 2.74], [1.7, 2.96], [1.7, 3.66], [1.04, 3.7]], 2.8, BRIGHT);
      wedge([[0.06, 2.06], [0.98, 2.42], [0.98, 2.66], [0.3, 2.42]], 2.8, SHELL, 0);
      wedge([[1.04, 2.1], [1.9, 2.4], [1.9, 2.8], [1.04, 2.64]], 2.4, SHELL, 0);
      wedge([[0.06, 1.2], [0.98, 1.4], [0.98, 1.96], [0.06, 1.84]], 2.6, SHELL);
      wedge([[1.04, 1.44], [1.9, 1.7], [1.9, 1.98], [1.04, 1.96]], 2.2, SHELL, 0);
      wedge([[2.06, 1.5], [2.8, 1.8], [2.8, 2.9], [2.06, 2.7]], 2, FRAME, 0);
      wedge([[4.4, 1.4], [5.8, 1.8], [5.8, 3.6], [4.3, 3.2]], 2.6, SHELL);
      fin(b, [[7, 160, -18], [8, 188, -16], [14, 206, -34], [10, 174, -30]], 2, METAL, 'glow');
    });
    b.part(limbOf(side).upperArm, () => {
      shoulderCap(b, body, [[18, 197], [34, 194], [45, 184], [43, 170], [36, 166], [21, 175]], BRIGHT, 'light');
      fin(b, shifted([[34, 190, 8], [44, 182, 8], [52, 190, -26], [40, 198, -26]], slide), 2.4, SHELL, 'glow');
    });
  });
  b.part(JOINT.chest, () => reactor(b, panelAt([0, 171, 21], AHEAD), 4.4, 'edge'));
}

function sinter(b: ModelBuilder, body: Frame): void {
  const hull = hullOf(body);
  const slide = armShift(body);
  undersuit(b, body, ['clothDeep', 'cloth']);
  breastplate(b, body, hull, { rise: 6, flare: 3, tones: ['clothDeep', 'main'] });
  b.mirror((side) => {
    b.part(JOINT.chest, () => {
      for (const [index, level] of [1.1, 1.72, 2.4, 3.06].entries()) {
        const next = [1.8, 2.52, 3.16, 3.84][index]!;
        clad(b, hull, [[0.02, level], [1.02, level], [1.02, next], [0.02, next]], 3.4 + index * 0.4, 1, index % 2 ? SHELL : BRIGHT);
        clad(b, hull, [[1.1, level + 0.06], [2.3, level + 0.1], [2.3, next], [1.1, next]], 2.4 + index * 0.4, 0, index % 2 ? BRIGHT : SHELL);
      }
      clad(b, hull, [[4.3, 1.3], [5.96, 1.3], [5.96, 3.6], [4.3, 3.4]], 3, 1.2, SHELL);
      spike(b, [15, 192, 4], [24, 208, 8], 3, ['dark', 'edge']);
      spike(b, [14, 192, -10], [23, 210, -20], 3, ['dark', 'edge']);
    });
    b.part(limbOf(side).upperArm, () => {
      for (const [index, [x, y]] of ([[21, 190], [28, 184], [33, 176]] as const).entries()) prism(b, drawn([[x + slide, y - 9], [x + 11 + slide, y - 13], [x + 14 + slide, y - 3], [x + 1 + slide, y + 6]], 14 - index, -17 + index, 0), toneBy(index === 1 ? SHELL : BRIGHT), ['main', 'main']);
      for (const y of [172, 180]) patch(b, panelAt([39 + slide, y, 13], AHEAD), [0, 0], [5, 1.6], gearPaint('cloth'), 0.6);
    });
  });
  b.part(JOINT.chest, () => {
    const front = panelAt([0, 170, 26], AHEAD);
    reactor(b, front, 4.6, 'gold');
    for (const way of [1, -1]) patch(b, front, [0, way * 11], [2, 6], gearPaint('glow'), 1.4);
    pipe(b, [[-20, 154, 14], [-7, 152.6, 26], [7, 152.6, 26], [20, 154, 14]], { radius: 1.8, sides: 4, paint: gearPaint('cloth', { flat: true }) });
    for (const x of [-4, 4]) plate(b, { outline: [[x - 2, 152, 26], [x + 2, 152, 26], [x + 3, 139, 25], [x - 1, 139, 25]], lift: [0, 0, 1.6] }, cladLook({ face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' }));
  });
}

function vaultGlass(b: ModelBuilder, body: Frame): void {
  const hull = hullOf(body);
  const slide = armShift(body);
  undersuit(b, body, ['graphiteDeep', 'glow']);
  breastplate(b, body, hull, { rise: 9, flare: 4, tones: ['deep', 'light'] });
  b.mirror((side) => {
    b.part(JOINT.chest, () => {
      clad(b, hull, [[0.4, 2.1], [0.98, 2.3], [0.98, 2.98], [0.3, 2.98]], 4, 1.4, SHELL);
      clad(b, hull, [[0.26, 3.04], [0.98, 3.04], [0.98, 3.84], [0.2, 3.9]], 3.6, 1.4, BRIGHT);
      clad(b, hull, [[1.04, 2.36], [1.9, 2.6], [1.9, 2.98], [1.04, 2.98]], 3, 1.2, BRIGHT);
      clad(b, hull, [[0.2, 1.2], [0.98, 1.4], [0.98, 1.98], [0.36, 1.98]], 3, 1.2, SHELL);
      clad(b, hull, [[1.04, 1.46], [1.9, 1.8], [1.9, 2.4], [1.04, 2.2]], 2.4, 1, GOLD);
      clad(b, hull, [[4.4, 1.3], [5.9, 1.4], [5.9, 3.6], [4.4, 3.4]], 3, 1.4, SHELL);
      shard(b, [8, 186, -16], [16, 214, -31], 4);
      shard(b, [14, 178, -14], [28, 196, -34], 3.4);
    });
    b.part(limbOf(side).upperArm, () => {
      shoulderCap(b, body, [[18, 198], [35, 194], [45, 184], [43, 168], [36, 165], [21, 175]], BRIGHT, 'light');
      plate(b, { outline: shifted([[44, 168, 10], [44, 168, -13], [45, 184, -13], [45, 184, 10]], slide), lift: [2, 0, 0], bevel: 1 }, flushLook(GOLD));
      shard(b, [38 + slide, 188, 5], [50 + slide, 210, 6], 4);
      shard(b, [38 + slide, 188, -8], [53 + slide, 204, -16], 3.6);
    });
  });
  b.part(JOINT.chest, () => {
    const front = panelAt([0, 171, 23], AHEAD);
    plate(b, { outline: [[0, -13], [7, 0], [0, 13], [-7, 0]].map(([x, y]) => spot(front, x!, y!)), lift: [0, 0, 3], bevel: 0.8 }, cladLook(GOLD));
    plate(b, { outline: [[0, -9.4], [4.8, 0], [0, 9.4], [-4.8, 0]].map(([x, y]) => spot(front, x!, y!, 2.6)), lift: [0, 0, 5], bevel: 3.6 }, cladLook(LIT));
  });
}

export const CARAPACES: Tiered = { scrap, ferro, plasteel, duralloy, sinter, vaultGlass };
