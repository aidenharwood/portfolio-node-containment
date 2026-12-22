import type { Point } from './builder.ts';

export type Side = 1 | -1;
export type Physique = 'male' | 'female';

export const SIDES: readonly Side[] = [1, -1];

export const JOINT = {
  pelvis: 0,
  chest: 1,
  head: 2,
  upperArmL: 3,
  forearmL: 4,
  handL: 5,
  upperArmR: 6,
  forearmR: 7,
  handR: 8,
  thighL: 9,
  shinL: 10,
  footL: 11,
  thighR: 12,
  shinR: 13,
  footR: 14,
  drape: 15,
} as const;

export interface Limb {
  readonly upperArm: number;
  readonly forearm: number;
  readonly hand: number;
  readonly thigh: number;
  readonly shin: number;
  readonly foot: number;
}

export const limbOf = (side: Side): Limb =>
  side === 1
    ? { upperArm: JOINT.upperArmL, forearm: JOINT.forearmL, hand: JOINT.handL, thigh: JOINT.thighL, shin: JOINT.shinL, foot: JOINT.footL }
    : { upperArm: JOINT.upperArmR, forearm: JOINT.forearmR, hand: JOINT.handR, thigh: JOINT.thighR, shin: JOINT.shinR, foot: JOINT.footR };

export const PIVOT = {
  pelvis: [0, 120, 0],
  chest: [0, 142, -1],
  head: [0, 197, -2],
  shoulder: [23, 182, -1],
  elbow: [28, 152, -1],
  wrist: [31, 127, 1],
  hip: [10, 113, -1],
  knee: [11, 77, 1],
  ankle: [11, 18, -3],
  drape: [0, 186, -14],
} as const satisfies Readonly<Record<string, Point>>;

export type Row = readonly Point[];
export type Fit = number | readonly number[];

type Heading = readonly [number, number];

export const TORSO = { front: 0, chest: 1, flank: 2, side: 3, rear: 4, blade: 5, spine: 6 } as const;
export const ARM = { outer: 0, backOuter: 1, backInner: 2, inner: 3, frontInner: 4, frontOuter: 5 } as const;
export const LEG = { front: 0, frontOuter: 1, backOuter: 2, back: 3, backInner: 4, frontInner: 5 } as const;

const TORSO_OUT: readonly Heading[] = [[0, 1], [0.3, 0.95], [0.8, 0.6], [1, 0], [0.8, -0.6], [0.3, -0.95], [0, -1]];
const ARM_OUT: readonly Heading[] = [[1, 0], [0.5, -0.87], [-0.5, -0.87], [-1, 0], [-0.5, 0.87], [0.5, 0.87]];
const LEG_OUT: readonly Heading[] = [[0, 1], [0.87, 0.5], [0.87, -0.5], [0, -1], [-0.87, -0.5], [-0.87, 0.5]];

export interface Frame {
  readonly physique: Physique;
  readonly torso: readonly Row[];
  readonly arm: readonly Row[];
  readonly leg: readonly Row[];
}

interface Section {
  readonly at: Point;
  readonly outer: number;
  readonly inner: number;
  readonly front: number;
  readonly back: number;
}

const section = (x: number, y: number, z: number, outer: number, inner: number, front: number, back: number): Section => ({ at: [x, y, z], outer, inner, front, back });

const armRing = ({ at: [x, y, z], outer, inner, front, back }: Section): Row => [
  [x + outer, y, z],
  [x + outer * 0.5, y, z - back],
  [x - inner * 0.5, y, z - back],
  [x - inner, y, z],
  [x - inner * 0.5, y, z + front],
  [x + outer * 0.5, y, z + front],
];

const legRing = ({ at: [x, y, z], outer, inner, front, back }: Section): Row => [
  [x, y, z + front],
  [x + outer, y, z + front * 0.45],
  [x + outer * 0.95, y, z - back * 0.5],
  [x, y, z - back],
  [x - inner * 0.95, y, z - back * 0.5],
  [x - inner, y, z + front * 0.45],
];

const armhole = ([chest, yoke]: readonly [Row, Row]): Row => [yoke[TORSO.side]!, yoke[TORSO.rear]!, chest[TORSO.rear]!, chest[TORSO.side]!, chest[TORSO.flank]!, yoke[TORSO.flank]!];

const thighTop = (crotch: Row): Row => [crotch[TORSO.chest]!, crotch[TORSO.flank]!, crotch[TORSO.rear]!, crotch[TORSO.blade]!, crotch[TORSO.spine]!, crotch[TORSO.front]!];

const TORSO_LEVEL = { crotch: 0, hip: 1, waist: 2, ribs: 3, chest: 4, yoke: 5, collar: 6 } as const;

function frame(physique: Physique, torso: readonly Row[], shoulder: Row, arm: readonly Section[], leg: readonly Section[]): Frame {
  return {
    physique,
    torso,
    arm: [...arm.map(armRing), shoulder, armhole([torso[TORSO_LEVEL.chest]!, torso[TORSO_LEVEL.yoke]!])],
    leg: [...leg.map(legRing), thighTop(torso[TORSO_LEVEL.crotch]!)],
  };
}

export const FRAMES: Readonly<Record<Physique, Frame>> = {
  male: frame(
    'male',
    [
      [[0, 111, 9], [10, 113, 12], [20, 116, 7], [22, 117, -1], [20, 116, -9], [10, 113, -15], [0, 111, -10]],
      [[0, 125, 12], [9, 125, 13], [17, 126, 7], [19, 126, -1], [17, 126, -9], [9, 125, -15], [0, 125, -12]],
      [[0, 141, 11], [8, 141, 11], [15, 142, 6], [17, 142, -1], [15, 142, -7], [8, 141, -10], [0, 141, -8]],
      [[0, 156, 13], [9, 156, 14], [18, 157, 7], [20, 157, -1], [17, 157, -9], [8, 156, -13], [0, 156, -10]],
      [[0, 171, 13], [10, 171, 16], [20, 170, 8], [21, 168, -1], [20, 170, -10], [10, 172, -14], [0, 172, -11]],
      [[0, 186, 9], [10, 188, 10], [20, 187, 6], [20, 192, -1], [20, 187, -8], [10, 190, -11], [0, 190, -10]],
      [[0, 190, 7], [6, 193, 5], [6, 193, 5], [8, 196, -1], [6, 196, -7], [6, 196, -7], [0, 196, -9]],
    ],
    [[34, 184, -1], [30, 180, -10], [23, 167, -8], [21, 165, -1], [23, 167, 6], [30, 180, 8]],
    [section(32, 127, 1, 4, 4, 4, 4), section(31, 144, 0, 7, 6, 6, 6), section(29, 153, -1, 5, 5, 5, 5), section(29, 165, -1, 7, 7, 7, 7)],
    [section(11, 24, -3, 6, 5, 6, 6), section(11, 36, -3, 7, 6, 7, 7), section(11, 59, -3, 10, 9, 9, 11), section(11, 77, 1, 8, 7, 9, 8), section(11, 96, -1, 10, 9, 12, 12)],
  ),
  female: frame(
    'female',
    [
      [[0, 111, 9], [10, 113, 12], [21, 116, 7], [23, 117, -1], [21, 116, -9], [10, 113, -16], [0, 111, -10]],
      [[0, 125, 11], [9, 125, 12], [17, 126, 6], [20, 126, -1], [17, 126, -9], [9, 125, -15], [0, 125, -11]],
      [[0, 143, 9], [7, 143, 9], [12, 144, 5], [14, 144, -1], [12, 144, -6], [7, 143, -8], [0, 143, -7]],
      [[0, 156, 11], [8, 156, 13], [15, 157, 7], [16, 157, -1], [14, 157, -8], [7, 156, -10], [0, 156, -8]],
      [[0, 168, 13], [8, 167, 19], [17, 168, 9], [18, 167, -1], [17, 169, -9], [9, 171, -12], [0, 171, -10]],
      [[0, 185, 8], [9, 187, 8], [17, 186, 5], [18, 189, -1], [17, 186, -7], [9, 188, -10], [0, 188, -9]],
      [[0, 189, 6], [5, 193, 4], [5, 193, 4], [7, 196, -1], [5, 196, -6], [5, 196, -6], [0, 196, -8]],
    ],
    [[29, 182, -1], [26, 178, -9], [20, 166, -7], [18, 164, -1], [20, 166, 5], [26, 178, 7]],
    [section(29, 127, 1, 3, 3, 3, 3), section(28, 144, 0, 5, 5, 5, 5), section(26, 153, -1, 4, 4, 4, 4), section(25, 164, -1, 6, 6, 6, 6)],
    [section(11, 24, -3, 5, 5, 5, 5), section(11, 36, -3, 6, 5, 6, 6), section(11, 59, -3, 9, 8, 8, 11), section(11, 77, 1, 7, 7, 9, 7), section(11, 96, -1, 10, 9, 12, 12)],
  ),
};

const fitAt = (fit: Fit, column: number): number => (typeof fit === 'number' ? fit : (fit[column] ?? fit.at(-1) ?? 0));

function pointAt(rows: readonly Row[], column: number, level: number): Point {
  const first = rows[0]![column]!;
  if (level <= first[1]) return [first[0], level, first[2]];
  for (let row = 1; row < rows.length; row++) {
    const above = rows[row]![column]!;
    if (above[1] < level) continue;
    const below = rows[row - 1]![column]!;
    const t = (level - below[1]) / Math.max(1e-6, above[1] - below[1]);
    return [below[0] + (above[0] - below[0]) * t, level, below[2] + (above[2] - below[2]) * t];
  }
  const last = rows.at(-1)![column]!;
  return [last[0], level, last[2]];
}

const fitted = (rows: readonly Row[], out: readonly Heading[], level: Fit, pad: Fit): Row =>
  out.map(([across, along], column): Point => {
    const [x, y, z] = pointAt(rows, column, fitAt(level, column));
    const grow = fitAt(pad, column);
    return [x + across * grow, y, z + along * grow];
  });

const padded = (row: Row, out: readonly Heading[], pad: Fit): Row => row.map(([x, y, z], column): Point => [x + out[column]![0] * fitAt(pad, column), y, z + out[column]![1] * fitAt(pad, column)]);

export const torsoRow = (body: Frame, level: Fit, pad: Fit = 0): Row => fitted(body.torso, TORSO_OUT, level, pad);
export const armRow = (body: Frame, level: Fit, pad: Fit = 0): Row => fitted(body.arm, ARM_OUT, level, pad);
export const legRow = (body: Frame, level: Fit, pad: Fit = 0): Row => fitted(body.leg, LEG_OUT, level, pad);

export const torsoSeam = (body: Frame, level: keyof typeof TORSO_LEVEL, pad: Fit = 0): Row => padded(body.torso[TORSO_LEVEL[level]]!, TORSO_OUT, pad);
export const shoulderRing = (body: Frame, pad: Fit = 0): Row => padded(body.arm.at(-2)!, ARM_OUT, pad);
export const armholeSeam = (body: Frame): Row => body.arm.at(-1)!;
export const wristSeam = (body: Frame): Row => body.arm[0]!;
export const thighSeam = (body: Frame): Row => body.leg.at(-1)!;

export const moved = (row: Row, x: number, y: number, z: number): Row => row.map((point): Point => [point[0] + x, point[1] + y, point[2] + z]);

export function torsoFront(body: Frame, x: number, level: number, lift = 0): Point {
  const row = torsoRow(body, level);
  const reach = Math.abs(x);
  for (let column = 1; column <= TORSO.side; column++) {
    const outer = row[column]!;
    if (outer[0] < reach && column < TORSO.side) continue;
    const inner = row[column - 1]!;
    const t = Math.min(1, (reach - inner[0]) / Math.max(1e-6, outer[0] - inner[0]));
    return [x, level, inner[2] + (outer[2] - inner[2]) * t + lift];
  }
  return [x, level, lift];
}
