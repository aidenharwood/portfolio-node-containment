import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { ANGLE_STEPS, type Animation, type JointPose, type Keyframe, type Skeleton } from './animation.ts';
import type { Point } from './builder.ts';
import { JOINT, limbOf, PIVOT, SIDES, type Side } from './frame.ts';

export const SKELETON_HUMANOID = 0;

const sided = (side: Side, [x, y, z]: Point): Point => [side * x, y, z];

export const HUMANOID: Skeleton = {
  joints: [
    { parent: -1, pivot: PIVOT.pelvis, groups: [JOINT.pelvis] },
    { parent: JOINT.pelvis, pivot: PIVOT.chest, groups: [JOINT.chest] },
    { parent: JOINT.chest, pivot: PIVOT.head, groups: [JOINT.head] },
    ...SIDES.flatMap((side) => {
      const limb = limbOf(side);
      return [
        { parent: JOINT.chest, pivot: sided(side, PIVOT.shoulder), groups: [limb.upperArm] },
        { parent: limb.upperArm, pivot: sided(side, PIVOT.elbow), groups: [limb.forearm] },
        { parent: limb.forearm, pivot: sided(side, PIVOT.wrist), groups: [limb.hand] },
      ];
    }),
    ...SIDES.flatMap((side) => {
      const limb = limbOf(side);
      return [
        { parent: JOINT.pelvis, pivot: sided(side, PIVOT.hip), groups: [limb.thigh] },
        { parent: limb.thigh, pivot: sided(side, PIVOT.knee), groups: [limb.shin] },
        { parent: limb.shin, pivot: sided(side, PIVOT.ankle), groups: [limb.foot] },
      ];
    }),
  ],
};

interface Placed {
  readonly turn: Quaternion;
  readonly move: Vector3;
}

const vector = ([x, y, z]: Point): Vector3 => new Vector3(x, y, z);
const pivotOf = (joint: number): Vector3 => vector(HUMANOID.joints[joint]!.pivot);
const REST: Placed = { turn: new Quaternion(), move: new Vector3() };
const GRIP_REACH = 16;
const FOREARM_TWIST = 0.6;
const FULL_TURN = Math.PI * 2;

function basis(along: Vector3, hinge: Vector3): Quaternion {
  const y = along.clone().normalize().negate();
  const x = hinge.clone().addScaledVector(y, -hinge.dot(y)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)));
}

const SIDEWAYS = new Vector3(1, 0, 0);
const turned = (rx: number, ry = 0, rz = 0): Quaternion => new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ'));

const swung = (from: Quaternion, rest: Vector3, toward: Vector3): Quaternion => new Quaternion().setFromUnitVectors(rest.clone().applyQuaternion(from).normalize(), toward.clone().normalize()).multiply(from);

function nearestSteps(angles: readonly [number, number, number], previous: JointPose | undefined): readonly [number, number, number] {
  const [x, y, z] = angles;
  const options = [
    [x, y, z],
    [Math.PI - x, y + Math.PI, z + Math.PI],
  ].map((option) =>
    option.map((angle, axis) => {
      const steps = Math.round((angle / FULL_TURN) * ANGLE_STEPS);
      return steps - Math.round((steps - (previous?.[axis] ?? 0)) / ANGLE_STEPS) * ANGLE_STEPS;
    }),
  );
  const cost = (option: readonly number[]): number => option.reduce((sum, steps, axis) => sum + Math.abs(steps - (previous?.[axis] ?? 0)), 0);
  const [plain, flipped] = options as [number[], number[]];
  const chosen = cost(plain) <= cost(flipped) ? plain : flipped;
  return [chosen[0]!, chosen[1]!, chosen[2]!];
}

class Figure {
  readonly poses = new Map<number, JointPose>();
  private readonly placed = new Map<number, Placed>();
  private readonly before: ReadonlyMap<number, JointPose> | undefined;

  constructor(before?: ReadonlyMap<number, JointPose>) {
    this.before = before;
  }

  private world(joint: number): Placed {
    if (joint < 0) return REST;
    const found = this.placed.get(joint);
    if (found) return found;
    this.turn(joint, new Quaternion());
    return this.placed.get(joint)!;
  }

  turn(joint: number, local: Quaternion, shift: Point = [0, 0, 0]): this {
    const parent = this.world(HUMANOID.joints[joint]!.parent);
    const pivot = pivotOf(joint);
    const turn = parent.turn.clone().multiply(local);
    const move = pivot.clone().add(vector(shift)).applyQuaternion(parent.turn).add(parent.move).sub(pivot.clone().applyQuaternion(turn));
    this.placed.set(joint, { turn, move });
    const angles = new Euler().setFromQuaternion(local, 'YXZ');
    this.poses.set(joint, [...nearestSteps([angles.x, angles.y, angles.z], this.before?.get(joint)), Math.round(shift[0]), Math.round(shift[1]), Math.round(shift[2])]);
    return this;
  }

  private aim(joint: number, world: Quaternion): void {
    this.turn(joint, this.world(HUMANOID.joints[joint]!.parent).turn.clone().invert().multiply(world));
  }

  private reach(joints: readonly [number, number, number], end: Vector3, bend: Vector3, tip: Quaternion, rolling: boolean): void {
    const [upper, lower, last] = joints;
    const [root, middle, wrist] = [pivotOf(upper), pivotOf(lower), pivotOf(last)];
    const parent = this.world(HUMANOID.joints[upper]!.parent);
    const start = root.clone().applyQuaternion(parent.turn).add(parent.move);
    const [upperRest, lowerRest] = [middle.clone().sub(root), wrist.clone().sub(middle)];
    const [a, b] = [upperRest.length(), lowerRest.length()];
    const line = end.clone().sub(start);
    const distance = Math.min(a + b - 0.05, Math.max(Math.abs(a - b) + 0.05, line.length()));
    const along = line.normalize();
    const side = bend.clone().addScaledVector(along, -bend.dot(along)).normalize();
    const cos = (a * a + distance * distance - b * b) / (2 * a * distance);
    const joint = along.clone().multiplyScalar(a * cos).addScaledVector(side, a * Math.sqrt(Math.max(0, 1 - cos * cos)));
    const forward = along.clone().multiplyScalar(distance).sub(joint);
    const hinge = new Vector3().crossVectors(side, along);
    const upperTurn = rolling ? swung(parent.turn, upperRest, joint) : basis(joint, hinge).multiply(basis(upperRest, SIDEWAYS).invert());
    this.aim(upper, upperTurn);
    const straight = rolling ? swung(upperTurn, lowerRest, forward) : basis(forward, hinge).multiply(basis(lowerRest, SIDEWAYS).invert());
    const inner = straight.clone().invert().multiply(tip);
    const axis = lowerRest.clone().normalize();
    let twist = 2 * Math.atan2(axis.x * inner.x + axis.y * inner.y + axis.z * inner.z, inner.w);
    if (twist > Math.PI) twist -= FULL_TURN;
    if (twist < -Math.PI) twist += FULL_TURN;
    this.aim(lower, new Quaternion().setFromAxisAngle(forward.normalize(), twist * (rolling ? FOREARM_TWIST : 0)).multiply(straight));
    this.aim(last, tip);
  }

  step(side: Side, ankle: Point, yaw: number, pitch: number): this {
    const { thigh, shin, foot } = limbOf(side);
    const knee = new Vector3(Math.sin(yaw * 0.7) * side, 0, Math.cos(yaw * 0.7));
    this.reach([thigh, shin, foot], vector(sided(side, ankle)), knee, turned(pitch, yaw * side), false);
    return this;
  }

  grip(side: Side, at: Vector3, along: Vector3, towardWrist: Point, elbow: Point): this {
    const { upperArm, forearm, hand } = limbOf(side);
    const z = along.clone().normalize();
    const y = vector(towardWrist).addScaledVector(z, -vector(towardWrist).dot(z)).normalize();
    const tip = basis(y.clone().negate(), new Vector3().crossVectors(y, z));
    this.reach([upperArm, forearm, hand], at.clone().addScaledVector(y, GRIP_REACH), vector(elbow), tip, true);
    return this;
  }

  swing(side: Side, forward: number, out: number, bend: number, turn = 0): this {
    const { upperArm, forearm, hand } = limbOf(side);
    this.turn(upperArm, turned(-forward, -side * turn, side * out));
    this.turn(forearm, turned(-bend, -side * 0.2, 0));
    this.turn(hand, turned(-0.08, 0, -side * 0.06));
    return this;
  }
}

export type Grip = 'none' | 'heavy' | 'staff' | 'rifle';

export const ANIMATION = { walk: 0, idle: 1, walkHeavy: 2, idleHeavy: 3, walkRifle: 4, idleRifle: 5, walkStaff: 6, idleStaff: 7 } as const;

export const RIFLE_TILT = 1.72;
export const PLANTED_ROLL = -Math.PI / 4;

const LEFT: Side = 1;
const RIGHT: Side = -1;

function shoulderHammer(figure: Figure, lift: number): void {
  const shaft = new Vector3(-0.35, 0.9, -0.3).normalize();
  const hands = new Vector3(-18, 148 + lift, 40);
  figure.grip(RIGHT, hands, shaft, [-0.5, -0.3, -0.8], [-0.7, -1, -0.2]);
  figure.grip(LEFT, hands.clone().addScaledVector(shaft, -11), shaft, [0.9, 0.1, -0.35], [0.6, -1, 0.1]);
}

function plantHammer(figure: Figure): void {
  const shaft = new Vector3(0, -1, 0.07).normalize();
  const hands = new Vector3(0, 127, 31);
  figure.grip(RIGHT, hands, shaft, [-1, 0, -1], [-1, -0.2, -0.35]);
  figure.grip(LEFT, hands.clone().addScaledVector(shaft, -11), shaft, [1, 0, -1], [1, -0.2, -0.35]);
}

function carryRifle(figure: Figure, lift: number): void {
  const barrel = new Vector3(0.62, -0.62, 0.48).normalize();
  const upward = new Vector3(0.45, 0.85, 0.2);
  const top = upward.clone().addScaledVector(barrel, -upward.dot(barrel)).normalize();
  const grip = new Vector3(-15, 145 + lift, 28);
  const fist = barrel.clone().multiplyScalar(Math.cos(RIFLE_TILT)).addScaledVector(top, Math.sin(RIFLE_TILT));
  const wrist = top.clone().multiplyScalar(Math.cos(RIFLE_TILT)).addScaledVector(barrel, -Math.sin(RIFLE_TILT));
  figure.grip(RIGHT, grip, fist, [wrist.x, wrist.y, wrist.z], [-0.6, -1, -0.6]);
  figure.grip(LEFT, grip.clone().addScaledVector(barrel, 24).addScaledVector(top, 5), barrel, [0.5, -0.45, -0.6], [0.6, -1, -0.3]);
}

function plantStaff(figure: Figure, lean: number, lift: number): void {
  figure.grip(RIGHT, new Vector3(-43, 138 + lift, 25), new Vector3(0.03, 1, lean), [0.45, 0, -1], [-0.7, -0.6, -0.8]);
}

function hold(figure: Figure, grip: Grip, walking: boolean, sway: number): void {
  if (grip === 'heavy' && walking) shoulderHammer(figure, sway);
  if (grip === 'heavy' && !walking) plantHammer(figure);
  if (grip === 'rifle') carryRifle(figure, sway);
  if (grip === 'staff') plantStaff(figure, walking ? 0.12 : 0, walking ? 4 + sway : 0);
}

interface Stride {
  readonly z: number;
  readonly lift: number;
  readonly pitch: number;
}

const STRIDE: readonly Stride[] = [
  { z: 29, lift: 3, pitch: -0.3 },
  { z: 15, lift: 0, pitch: 0 },
  { z: 0, lift: 0, pitch: 0 },
  { z: -15, lift: 1, pitch: 0.06 },
  { z: -29, lift: 7, pitch: 0.42 },
  { z: -32, lift: 17, pitch: 0.85 },
  { z: -8, lift: 18, pitch: 0.5 },
  { z: 18, lift: 9, pitch: -0.1 },
];

const BOB = [-6, -5, -2, -2, -6, -5, -2, -2] as const;

function cycle(count: number, duration: number, build: (figure: Figure, frame: number) => void): Animation {
  const frames: Keyframe[] = [];
  for (let frame = 0; frame < count; frame++) {
    const figure = new Figure(frames.at(-1)?.joints);
    build(figure, frame);
    frames.push({ duration, joints: figure.poses });
  }
  return { skeleton: SKELETON_HUMANOID, loop: true, frames };
}

const walkCycle = (grip: Grip): Animation =>
  cycle(STRIDE.length, grip === 'heavy' ? 150 : 132, (figure, frame) => {
    const phase = (frame / STRIDE.length) * FULL_TURN;
    const lead = Math.cos(phase);
    const both = grip === 'heavy' || grip === 'rifle';
    const loose = both ? 0.45 : 1;
    figure.turn(JOINT.pelvis, turned(0.03, -0.12 * lead, 0.03 * Math.sin(phase)), [Math.round(1.6 * Math.sin(phase)), BOB[frame]!, 0]);
    figure.turn(JOINT.chest, turned(grip === 'heavy' ? 0.09 : 0.05, 0.24 * lead * loose, -0.03 * Math.sin(phase)));
    figure.turn(JOINT.head, turned(-0.05, -0.12 * lead * loose, 0));
    for (const side of SIDES) {
      const stride = STRIDE[side === LEFT ? frame : (frame + STRIDE.length / 2) % STRIDE.length]!;
      figure.step(side, [9, PIVOT.ankle[1] + stride.lift, PIVOT.ankle[2] + stride.z], 0.12, stride.pitch);
      const forward = -side * lead;
      figure.swing(side, 0.44 * forward - 0.06, 0.13, 0.34 + 0.2 * Math.max(0, forward), 0.06);
    }
    hold(figure, grip, true, Math.round(1.5 * Math.sin(phase * 2)));
  });

const GLANCE = [0, 0.2, 0.24, 0.04, -0.2, -0.16] as const;

const idleCycle = (grip: Grip): Animation =>
  cycle(GLANCE.length, 620, (figure, frame) => {
    const breath = frame % 2;
    const wide = grip === 'heavy' ? 5 : grip === 'none' ? 0 : 2;
    figure.turn(JOINT.pelvis, turned(0, 0.06, 0), [grip === 'heavy' ? 0 : 1, -2 - Math.round(wide / 4), 0]);
    figure.turn(JOINT.chest, turned(-0.02 * breath, grip === 'rifle' ? -0.2 : -0.05, 0));
    figure.turn(JOINT.head, turned(frame === 3 ? 0.07 : 0.03, GLANCE[frame]! + (grip === 'rifle' ? 0.12 : 0), 0));
    figure.step(LEFT, [14 + wide, PIVOT.ankle[1], PIVOT.ankle[2] + 6], 0.34, 0);
    figure.step(RIGHT, [13 + wide, PIVOT.ankle[1], PIVOT.ankle[2] - 5], 0.44, 0);
    figure.swing(LEFT, 0.0, 0.18 + 0.02 * breath, 0.42 + 0.03 * breath, 0.12);
    figure.swing(RIGHT, -0.08, 0.18 + 0.02 * breath, 0.36 + 0.03 * breath, 0.12);
    hold(figure, grip, false, breath);
  });

export interface AnimationSample {
  readonly id: number;
  readonly name: string;
  readonly build: () => Animation;
}

export const ANIMATION_SAMPLES: readonly AnimationSample[] = [
  { id: ANIMATION.walk, name: 'walk', build: () => walkCycle('none') },
  { id: ANIMATION.idle, name: 'idle', build: () => idleCycle('none') },
  { id: ANIMATION.walkHeavy, name: 'walk (heavy weapon)', build: () => walkCycle('heavy') },
  { id: ANIMATION.idleHeavy, name: 'idle (heavy weapon)', build: () => idleCycle('heavy') },
  { id: ANIMATION.walkRifle, name: 'walk (rifle)', build: () => walkCycle('rifle') },
  { id: ANIMATION.idleRifle, name: 'idle (rifle)', build: () => idleCycle('rifle') },
  { id: ANIMATION.walkStaff, name: 'walk (staff)', build: () => walkCycle('staff') },
  { id: ANIMATION.idleStaff, name: 'idle (staff)', build: () => idleCycle('staff') },
];
