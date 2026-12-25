import type { NpcActivity } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { Animation } from '../../src/lowpoly/animation.ts';
import { cycle, LEFT, RIGHT, turned, type Figure } from './figure.ts';
import { PIVOT, SIDES } from './frame.ts';
import { workCycle } from './motions.ts';

const [, ANKLE, HEEL] = PIVOT.ankle;
const ELBOW_OUT: Point = [-0.8, -0.8, -0.3];
const ELBOW_LEFT: Point = [0.8, -0.8, -0.3];

const plant = (figure: Figure, apart: number, lead = 4): void => {
  figure.step(LEFT, [apart, ANKLE, HEEL + lead], 0.3, 0);
  figure.step(RIGHT, [apart, ANKLE, HEEL - lead], 0.36, 0);
};

const GLANCES = [0.05, 0.3, 0.34, 0.05, -0.28, -0.2] as const;

interface Seat {
  readonly drop: number;
  readonly forward: number;
  readonly foot: Point;
}

const BENCH: Seat = { drop: 43, forward: 14, foot: [13, ANKLE, 58] };
const STOOL: Seat = { drop: 3, forward: 8, foot: [12, 52, 38] };
const CROSS_LEGGED = 9;

const seated = ({ drop, forward, foot }: Seat): Animation =>
  cycle(GLANCES.length, 1500, (figure, frame) => {
    const breath = frame % 2;
    figure.turn(JOINT.pelvis, turned(-0.1, 0, 0), [0, -drop, forward]);
    figure.turn(JOINT.chest, turned(0.16 + 0.02 * breath, GLANCES[frame]! * 0.25, 0));
    figure.turn(JOINT.head, turned(frame === 3 ? 0.22 : 0.02, GLANCES[frame]!, 0));
    figure.step(LEFT, foot, 0.12, 0);
    figure.step(RIGHT, [foot[0], foot[1], foot[2] - CROSS_LEGGED], 0.2, 0);
    for (const side of SIDES) figure.swing(side, 0.42, 0.1, 0.62 + 0.03 * breath, 0.22);
  });

const BROOM_REACH = 21;
export const BROOM_LENGTH = 148;
const STROKES: readonly { readonly x: number; readonly z: number }[] = [
  { x: -46, z: 66 },
  { x: -18, z: 82 },
  { x: 16, z: 84 },
  { x: 40, z: 70 },
  { x: 14, z: 72 },
  { x: -22, z: 66 },
];

function sweepingAt(figure: Figure, { x, z }: { readonly x: number; readonly z: number }, lift: number): void {
  const twist = x * 0.007;
  figure.turn(JOINT.pelvis, turned(0.1, twist * 0.4, 0), [0, -5, 0]);
  figure.turn(JOINT.chest, turned(0.2, twist * 0.7, 0));
  figure.turn(JOINT.head, turned(0.12, -twist * 0.4, 0));
  plant(figure, 15, 9);
  const top: Point = [-15 + x * 0.12, 0, 27];
  const across = Math.hypot(x - top[0], z - top[2]);
  const height = Math.sqrt(BROOM_LENGTH * BROOM_LENGTH - across * across) + lift;
  const along: Point = [(x - top[0]) / BROOM_LENGTH, -(height - lift) / BROOM_LENGTH, (z - top[2]) / BROOM_LENGTH];
  const upper: Point = [top[0], height, top[2]];
  const lower: Point = [upper[0] + along[0] * BROOM_REACH, upper[1] + along[1] * BROOM_REACH, upper[2] + along[2] * BROOM_REACH];
  figure.wield(RIGHT, upper, along, ELBOW_OUT);
  figure.wield(LEFT, lower, along, ELBOW_LEFT);
}

const sweeping = (): Animation => cycle(STROKES.length, 260, (figure, frame) => sweepingAt(figure, STROKES[frame]!, frame > 3 ? 7 : 2));

const TAPS: readonly Point[] = [[-10, 152, 47], [-4, 158, 51], [-8, 149, 46], [-13, 156, 50], [-10, 146, 42]];

const browsing = (): Animation =>
  cycle(TAPS.length, 640, (figure, frame) => {
    figure.turn(JOINT.pelvis, turned(0.03, 0.05, 0), [1, -2, 0]);
    figure.turn(JOINT.chest, turned(0.1, 0.12, 0));
    figure.turn(JOINT.head, turned(frame === 4 ? 0.02 : 0.2, frame === 4 ? 0.3 : -0.08, 0));
    plant(figure, 13);
    figure.wield(RIGHT, TAPS[frame]!, [0.1, 0.5, 0.86], ELBOW_OUT);
    figure.swing(LEFT, 0.1, 0.14, 0.5, 0.1);
  });

interface Remark {
  readonly nod: number;
  readonly tilt: number;
  readonly hand: Point | null;
}

const REMARKS: readonly Remark[] = [
  { nod: 0.02, tilt: 0.04, hand: null },
  { nod: 0.12, tilt: 0, hand: [-24, 146, 34] },
  { nod: -0.04, tilt: -0.06, hand: [-31, 158, 36] },
  { nod: 0.08, tilt: 0.03, hand: [-20, 150, 40] },
  { nod: 0, tilt: 0.1, hand: null },
  { nod: 0.16, tilt: 0.02, hand: null },
  { nod: 0.02, tilt: -0.08, hand: null },
];

const chatting = (): Animation =>
  cycle(REMARKS.length, 560, (figure, frame) => {
    const { nod, tilt, hand } = REMARKS[frame]!;
    figure.turn(JOINT.pelvis, turned(0, 0.05, 0.03), [2, -2, 0]);
    figure.turn(JOINT.chest, turned(hand ? 0.05 : -0.02, hand ? 0.1 : 0, -0.02));
    figure.turn(JOINT.head, turned(nod, 0, tilt));
    plant(figure, 14);
    figure.swing(LEFT, -0.05, 0.2, 0.5, 0.14);
    if (hand) figure.wield(RIGHT, hand, [-0.3, 0.85, 0.4], ELBOW_OUT);
    else figure.swing(RIGHT, 0.02, 0.16, 0.46, 0.12);
  });

const WALL_BEHIND = -36;

const leaning = (): Animation =>
  cycle(GLANCES.length, 1700, (figure, frame) => {
    const breath = frame % 2;
    figure.turn(JOINT.pelvis, turned(-0.16, 0, 0), [0, -8, WALL_BEHIND + 12]);
    figure.turn(JOINT.chest, turned(0.02 + 0.02 * breath, 0, 0));
    figure.turn(JOINT.head, turned(0.16, GLANCES[frame]! * 1.3, 0));
    figure.step(LEFT, [11, ANKLE, HEEL + 2], 0.2, 0);
    figure.step(RIGHT, [9, 46, WALL_BEHIND - 6], 0.1, 0.5);
    figure.wield(LEFT, [-9, 152 + breath, 2], [-0.9, 0.35, 0.1], [0.9, -0.6, 0.2]);
    figure.wield(RIGHT, [10, 146 + breath, 6], [0.9, 0.3, 0.1], [-0.9, -0.6, 0.2]);
  });

const warming = (): Animation =>
  cycle(4, 900, (figure, frame) => {
    const rub = [0, 3, 0, -3][frame]!;
    figure.turn(JOINT.pelvis, turned(0.06, 0, 0), [0, -3, 0]);
    figure.turn(JOINT.chest, turned(0.14, 0, 0));
    figure.turn(JOINT.head, turned(0.16, rub * 0.03, 0));
    plant(figure, 13);
    figure.wield(RIGHT, [-9, 139 + rub * 0.4, 46 + rub], [0.35, 0.3, 0.9], ELBOW_OUT);
    figure.wield(LEFT, [9, 139 - rub * 0.4, 46 - rub], [-0.35, 0.3, 0.9], ELBOW_LEFT);
  });

export const PASTIMES: Readonly<Record<NpcActivity, () => Animation>> = {
  sit: () => seated(BENCH),
  perch: () => seated(STOOL),
  sweep: sweeping,
  browse: browsing,
  tend: workCycle,
  chat: chatting,
  lean: leaning,
  warm: warming,
};
