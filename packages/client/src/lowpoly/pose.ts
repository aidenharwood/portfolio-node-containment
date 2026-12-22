import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { ANGLE_STEPS, type Animation, type Skeleton } from './animation.ts';
import { UNITS_PER_TILE } from './model.ts';

const TURN = 4;
const SHIFT = 3;
const MATRIX = 16;

export class Pose {
  readonly turns: Float32Array;
  readonly shifts: Float32Array;

  constructor(joints: number) {
    this.turns = new Float32Array(joints * TURN);
    this.shifts = new Float32Array(joints * SHIFT);
    this.rest();
  }

  get joints(): number {
    return this.shifts.length / SHIFT;
  }

  rest(): this {
    this.turns.fill(0);
    for (let joint = 0; joint < this.joints; joint++) this.turns[joint * TURN + 3] = 1;
    this.shifts.fill(0);
    return this;
  }

  copy(from: Pose): this {
    this.turns.set(from.turns);
    this.shifts.set(from.shifts);
    return this;
  }
}

export interface Clip {
  readonly length: number;
  readonly loop: boolean;
  readonly starts: readonly number[];
  readonly durations: readonly number[];
  readonly poses: readonly Pose[];
}

const euler = new Euler(0, 0, 0, 'YXZ');
const turn = new Quaternion();
const other = new Quaternion();
const STILL = new Quaternion();
const radians = (steps: number): number => (steps / ANGLE_STEPS) * Math.PI * 2;

export function clipOf(animation: Animation, skeleton: Skeleton): Clip {
  let length = 0;
  const starts = animation.frames.map(({ duration }) => (length += duration) - duration);
  const poses = animation.frames.map(({ joints }) => {
    const pose = new Pose(skeleton.joints.length);
    for (const [joint, [rx, ry, rz, x, y, z]] of joints) {
      turn.setFromEuler(euler.set(radians(rx), radians(ry), radians(rz), 'YXZ')).toArray(pose.turns, joint * TURN);
      pose.shifts.set([x / UNITS_PER_TILE, y / UNITS_PER_TILE, z / UNITS_PER_TILE], joint * SHIFT);
    }
    return pose;
  });
  return { length, loop: animation.loop, starts, durations: animation.frames.map(({ duration }) => duration), poses };
}

export type Weights = number | Readonly<Float32Array>;

export function mixPose(into: Pose, from: Pose, to: Pose, weight: Weights): void {
  for (let joint = 0; joint < into.joints; joint++) {
    const share = typeof weight === 'number' ? weight : weight[joint]!;
    const at = joint * TURN;
    turn.fromArray(from.turns, at);
    if (share > 0) turn.slerp(other.fromArray(to.turns, at), share);
    turn.toArray(into.turns, at);
    for (let axis = 0; axis < SHIFT; axis++) {
      const slot = joint * SHIFT + axis;
      into.shifts[slot] = from.shifts[slot]! + (to.shifts[slot]! - from.shifts[slot]!) * share;
    }
  }
}

export function layPose(into: Pose, layer: Pose, weight = 1): void {
  if (weight <= 0) return;
  for (let joint = 0; joint < into.joints; joint++) {
    const at = joint * TURN;
    other.fromArray(layer.turns, at);
    if (weight < 1) other.slerpQuaternions(STILL, other, weight);
    turn.fromArray(into.turns, at).multiply(other).toArray(into.turns, at);
    for (let axis = 0; axis < SHIFT; axis++) into.shifts[joint * SHIFT + axis]! += layer.shifts[joint * SHIFT + axis]! * weight;
  }
}

export function sampleClip(clip: Clip, milliseconds: number, into: Pose): Pose {
  const { length, loop, starts, durations, poses } = clip;
  if (poses.length === 0) return into.rest();
  const at = length <= 0 ? 0 : loop ? ((milliseconds % length) + length) % length : Math.min(Math.max(0, milliseconds), length);
  let frame = 0;
  while (frame + 1 < poses.length && at >= starts[frame + 1]!) frame++;
  const next = loop ? (frame + 1) % poses.length : Math.min(frame + 1, poses.length - 1);
  const share = durations[frame]! > 0 ? Math.min(1, (at - starts[frame]!) / durations[frame]!) : 0;
  mixPose(into, poses[frame]!, poses[next]!, share);
  return into;
}

export function addTurn(pose: Pose, joint: number, rx: number, ry = 0, rz = 0): void {
  const at = joint * TURN;
  turn.fromArray(pose.turns, at).multiply(other.setFromEuler(euler.set(rx, ry, rz, 'YXZ'))).toArray(pose.turns, at);
}

export function addShift(pose: Pose, joint: number, x: number, y: number, z: number): void {
  const at = joint * SHIFT;
  pose.shifts[at]! += x / UNITS_PER_TILE;
  pose.shifts[at + 1]! += y / UNITS_PER_TILE;
  pose.shifts[at + 2]! += z / UNITS_PER_TILE;
}

const ONE = new Vector3(1, 1, 1);
const position = new Vector3();
const pivot = new Vector3();
const local = new Matrix4();

export function jointMatrix(skeleton: Skeleton, pose: Pose, index: number, into: Matrix4): Matrix4 {
  const joint = skeleton.joints[index]!;
  turn.fromArray(pose.turns, index * TURN);
  pivot.set(joint.pivot[0], joint.pivot[1], joint.pivot[2]).divideScalar(UNITS_PER_TILE);
  position.copy(pivot).negate().applyQuaternion(turn).add(pivot);
  position.x += pose.shifts[index * SHIFT]!;
  position.y += pose.shifts[index * SHIFT + 1]!;
  position.z += pose.shifts[index * SHIFT + 2]!;
  return into.compose(position, turn, ONE);
}

export function jointMatrices(skeleton: Skeleton, pose: Pose, into: Matrix4[]): Matrix4[] {
  skeleton.joints.forEach((joint, index) => {
    jointMatrix(skeleton, pose, index, local);
    const matrix = into[index] ?? (into[index] = new Matrix4());
    if (joint.parent >= 0) matrix.multiplyMatrices(into[joint.parent]!, local);
    else matrix.copy(local);
  });
  return into;
}

export function writeMatrices(matrices: readonly Matrix4[], into: Float32Array): void {
  matrices.forEach((matrix, index) => matrix.toArray(into, index * MATRIX));
}
