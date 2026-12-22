import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { ANGLE_STEPS, type Animation, type JointPose, type Keyframe, type Skeleton } from './animation.ts';
import type { Point } from './builder.ts';
import { JOINT, limbOf, PIVOT, SIDES, type Side } from './frame.ts';

export const SKELETON_HUMANOID = 0;

export const sided = (side: Side, [x, y, z]: Point): Point => [side * x, y, z];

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
    { parent: JOINT.chest, pivot: PIVOT.drape, groups: [JOINT.drape] },
  ],
};

interface Placed {
  readonly turn: Quaternion;
  readonly move: Vector3;
}

export const vector = ([x, y, z]: Point): Vector3 => new Vector3(x, y, z);
const pivotOf = (joint: number): Vector3 => vector(HUMANOID.joints[joint]!.pivot);
const REST: Placed = { turn: new Quaternion(), move: new Vector3() };
const GRIP_REACH = 16;
const FOREARM_TWIST = 0.6;
export const RIFLE_TILT = 1.72;
export const PLANTED_ROLL = -Math.PI / 4;
export const FULL_TURN = Math.PI * 2;

function basis(along: Vector3, hinge: Vector3): Quaternion {
  const y = along.clone().normalize().negate();
  const x = hinge.clone().addScaledVector(y, -hinge.dot(y)).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)));
}

const SIDEWAYS = new Vector3(1, 0, 0);
export const turned = (rx: number, ry = 0, rz = 0): Quaternion => new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ'));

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

interface Bent {
  readonly joint: Vector3;
  readonly forward: Vector3;
  readonly side: Vector3;
  readonly along: Vector3;
}

function bentAt(start: Vector3, end: Vector3, a: number, b: number, bend: Vector3): Bent {
  const line = end.clone().sub(start);
  const distance = Math.min(a + b - 0.05, Math.max(Math.abs(a - b) + 0.05, line.length()));
  const along = line.normalize();
  const side = bend.clone().addScaledVector(along, -bend.dot(along)).normalize();
  const cos = (a * a + distance * distance - b * b) / (2 * a * distance);
  const joint = along.clone().multiplyScalar(a * cos).addScaledVector(side, a * Math.sqrt(Math.max(0, 1 - cos * cos)));
  return { joint, forward: along.clone().multiplyScalar(distance).sub(joint), side, along };
}

export class Figure {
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

  private bones([upper, lower, last]: readonly [number, number, number]): { readonly start: Vector3; readonly upperRest: Vector3; readonly lowerRest: Vector3 } {
    const [root, middle, wrist] = [pivotOf(upper), pivotOf(lower), pivotOf(last)];
    const parent = this.world(HUMANOID.joints[upper]!.parent);
    return { start: root.clone().applyQuaternion(parent.turn).add(parent.move), upperRest: middle.clone().sub(root), lowerRest: wrist.clone().sub(middle) };
  }

  private reach(joints: readonly [number, number, number], end: Vector3, bend: Vector3, tip: Quaternion, rolling: boolean): void {
    const [upper, lower, last] = joints;
    const { start, upperRest, lowerRest } = this.bones(joints);
    const parent = this.world(HUMANOID.joints[upper]!.parent);
    const { joint, forward, side, along } = bentAt(start, end, upperRest.length(), lowerRest.length(), bend);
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

  wield(side: Side, at: Point, along: Point, elbow: Point): this {
    const { upperArm, forearm, hand } = limbOf(side);
    const { start, upperRest, lowerRest } = this.bones([upperArm, forearm, hand]);
    const [grip, shaft] = [vector(at), vector(along).normalize()];
    const across = (toward: Vector3): Vector3 => toward.addScaledVector(shaft, -toward.dot(shaft)).normalize();
    let wrist = across(start.clone().sub(grip));
    for (let pass = 0; pass < 4; pass++) {
      const { joint } = bentAt(start, grip.clone().addScaledVector(wrist, GRIP_REACH), upperRest.length(), lowerRest.length(), vector(elbow));
      wrist = across(start.clone().add(joint).sub(grip));
    }
    return this.grip(side, grip, shaft, [wrist.x, wrist.y, wrist.z], elbow);
  }

  aimGun(grip: Point, barrel: Point, upward: Point = [0, 1, 0], elbow: Point = [-0.6, -1, -0.4]): { readonly along: Vector3; readonly top: Vector3; readonly at: (forward: number, up: number, left?: number) => Point } {
    const along = vector(barrel).normalize();
    const top = vector(upward).addScaledVector(along, -vector(upward).dot(along)).normalize();
    const left = new Vector3().crossVectors(top, along);
    const fist = along.clone().multiplyScalar(Math.cos(RIFLE_TILT)).addScaledVector(top, Math.sin(RIFLE_TILT));
    const wrist = top.clone().multiplyScalar(Math.cos(RIFLE_TILT)).addScaledVector(along, -Math.sin(RIFLE_TILT));
    this.grip(-1, vector(grip), fist, [wrist.x, wrist.y, wrist.z], elbow);
    const at = (forward: number, up: number, across = 0): Point => {
      const point = vector(grip).addScaledVector(along, forward).addScaledVector(top, up).addScaledVector(left, across);
      return [point.x, point.y, point.z];
    };
    return { along, top, at };
  }

  swing(side: Side, forward: number, out: number, bend: number, turn = 0): this {
    const { upperArm, forearm, hand } = limbOf(side);
    this.turn(upperArm, turned(-forward, -side * turn, side * out));
    this.turn(forearm, turned(-bend, -side * 0.2, 0));
    this.turn(hand, turned(-0.08, 0, -side * 0.06));
    return this;
  }
}

export const LEFT: Side = 1;
export const RIGHT: Side = -1;

export function cycle(count: number, duration: number, build: (figure: Figure, frame: number) => void): Animation {
  const frames: Keyframe[] = [];
  for (let frame = 0; frame < count; frame++) {
    const figure = new Figure(frames.at(-1)?.joints);
    build(figure, frame);
    frames.push({ duration, joints: figure.poses });
  }
  return { skeleton: SKELETON_HUMANOID, loop: true, frames };
}

export type Key = readonly [at: number, build: (figure: Figure) => void];

export const TRACK_SPAN = 1000;

export function track(keys: readonly Key[]): Animation {
  const frames: Keyframe[] = [];
  keys.forEach(([at, build], index) => {
    const figure = new Figure(frames.at(-1)?.joints);
    build(figure);
    frames.push({ duration: Math.round(((keys[index + 1]?.[0] ?? at) - at) * TRACK_SPAN), joints: figure.poses });
  });
  return { skeleton: SKELETON_HUMANOID, loop: false, frames };
}
