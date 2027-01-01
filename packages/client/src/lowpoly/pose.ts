import { Euler, Matrix4, Quaternion } from 'three';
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

const NEARLY_SAME = 0.9995;

function writeTurn(into: Float32Array, at: number, x: number, y: number, z: number, w: number): void {
  into[at] = x;
  into[at + 1] = y;
  into[at + 2] = z;
  into[at + 3] = w;
}

function blendTurn(into: Float32Array, at: number, x: number, y: number, z: number, w: number, toX: number, toY: number, toZ: number, toW: number, share: number): void {
  const dot = x * toX + y * toY + z * toZ + w * toW;
  const near = Math.abs(dot);
  let keep = 1 - share;
  let take = share;
  if (near < NEARLY_SAME) {
    const angle = Math.acos(near);
    const sine = Math.sin(angle);
    keep = Math.sin(keep * angle) / sine;
    take = Math.sin(take * angle) / sine;
  }
  if (dot < 0) take = -take;
  const mixedX = x * keep + toX * take;
  const mixedY = y * keep + toY * take;
  const mixedZ = z * keep + toZ * take;
  const mixedW = w * keep + toW * take;
  const size = near < NEARLY_SAME ? 1 : Math.sqrt(mixedX * mixedX + mixedY * mixedY + mixedZ * mixedZ + mixedW * mixedW) || 1;
  writeTurn(into, at, mixedX / size, mixedY / size, mixedZ / size, mixedW / size);
}

function layTurn(into: Float32Array, at: number, x: number, y: number, z: number, w: number): void {
  const ax = into[at]!;
  const ay = into[at + 1]!;
  const az = into[at + 2]!;
  const aw = into[at + 3]!;
  writeTurn(into, at, ax * w + aw * x + ay * z - az * y, ay * w + aw * y + az * x - ax * z, az * w + aw * z + ax * y - ay * x, aw * w - ax * x - ay * y - az * z);
}

export function mixPose(into: Pose, from: Pose, to: Pose, weight: Weights): void {
  if (typeof weight === 'number' && weight <= 0) {
    if (into !== from) into.copy(from);
    return;
  }
  const { turns: fromTurns, shifts: fromShifts } = from;
  const { turns: toTurns, shifts: toShifts } = to;
  const { turns, shifts } = into;
  const { length } = shifts;
  for (let slot = 0, at = 0; slot < length; slot += SHIFT, at += TURN) {
    const share = typeof weight === 'number' ? weight : weight[slot / SHIFT]!;
    const x = fromTurns[at]!;
    const y = fromTurns[at + 1]!;
    const z = fromTurns[at + 2]!;
    const w = fromTurns[at + 3]!;
    const toX = toTurns[at]!;
    const toY = toTurns[at + 1]!;
    const toZ = toTurns[at + 2]!;
    const toW = toTurns[at + 3]!;
    if (share <= 0 || (x === toX && y === toY && z === toZ && w === toW)) writeTurn(turns, at, x, y, z, w);
    else blendTurn(turns, at, x, y, z, w, toX, toY, toZ, toW, share);
    for (let axis = slot; axis < slot + SHIFT; axis++) {
      const start = fromShifts[axis]!;
      shifts[axis] = start + (toShifts[axis]! - start) * share;
    }
  }
}

const partTurn = new Float32Array(TURN);

export function layPose(into: Pose, layer: Pose, weight = 1): void {
  if (weight <= 0) return;
  const { turns: layerTurns, shifts: layerShifts } = layer;
  const { turns, shifts } = into;
  const { length } = shifts;
  for (let slot = 0, at = 0; slot < length; slot += SHIFT, at += TURN) {
    const x = layerTurns[at]!;
    const y = layerTurns[at + 1]!;
    const z = layerTurns[at + 2]!;
    const w = layerTurns[at + 3]!;
    if (x !== 0 || y !== 0 || z !== 0) {
      if (weight < 1) {
        blendTurn(partTurn, 0, 0, 0, 0, 1, x, y, z, w, weight);
        layTurn(turns, at, partTurn[0]!, partTurn[1]!, partTurn[2]!, partTurn[3]!);
      } else layTurn(turns, at, x, y, z, w);
    }
    for (let axis = slot; axis < slot + SHIFT; axis++) shifts[axis]! += layerShifts[axis]! * weight;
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

const alone = { joints: [{ parent: -1, pivot: [0, 0, 0] as Skeleton['joints'][number]['pivot'] }] };
const single = new Pose(1);

export function jointMatrix(skeleton: Skeleton, pose: Pose, index: number, into: Matrix4): Matrix4 {
  alone.joints[0]!.pivot = skeleton.joints[index]!.pivot;
  single.turns.set(pose.turns.subarray(index * TURN, (index + 1) * TURN));
  single.shifts.set(pose.shifts.subarray(index * SHIFT, (index + 1) * SHIFT));
  return jointMatrices(alone, single, [into.identity()])[0]!;
}

export function jointMatrices({ joints }: Skeleton, { turns, shifts }: Pose, into: Matrix4[]): Matrix4[] {
  for (let index = 0; index < joints.length; index++) {
    const { parent, pivot } = joints[index]!;
    const at = index * TURN;
    const x = turns[at]!;
    const y = turns[at + 1]!;
    const z = turns[at + 2]!;
    const w = turns[at + 3]!;
    const twiceX = x + x;
    const twiceY = y + y;
    const twiceZ = z + z;
    const xx = x * twiceX;
    const xy = x * twiceY;
    const xz = x * twiceZ;
    const yy = y * twiceY;
    const yz = y * twiceZ;
    const zz = z * twiceZ;
    const wx = w * twiceX;
    const wy = w * twiceY;
    const wz = w * twiceZ;
    const a0 = 1 - (yy + zz);
    const a1 = xy + wz;
    const a2 = xz - wy;
    const b0 = xy - wz;
    const b1 = 1 - (xx + zz);
    const b2 = yz + wx;
    const c0 = xz + wy;
    const c1 = yz - wx;
    const c2 = 1 - (xx + yy);
    const pivotX = pivot[0] / UNITS_PER_TILE;
    const pivotY = pivot[1] / UNITS_PER_TILE;
    const pivotZ = pivot[2] / UNITS_PER_TILE;
    const slot = index * SHIFT;
    const d0 = pivotX - (a0 * pivotX + b0 * pivotY + c0 * pivotZ) + shifts[slot]!;
    const d1 = pivotY - (a1 * pivotX + b1 * pivotY + c1 * pivotZ) + shifts[slot + 1]!;
    const d2 = pivotZ - (a2 * pivotX + b2 * pivotY + c2 * pivotZ) + shifts[slot + 2]!;
    const { elements } = into[index] ?? (into[index] = new Matrix4());
    if (parent < 0) {
      elements[0] = a0;
      elements[1] = a1;
      elements[2] = a2;
      elements[4] = b0;
      elements[5] = b1;
      elements[6] = b2;
      elements[8] = c0;
      elements[9] = c1;
      elements[10] = c2;
      elements[12] = d0;
      elements[13] = d1;
      elements[14] = d2;
      continue;
    }
    const above = into[parent]!.elements;
    for (let row = 0; row < 3; row++) {
      const p = above[row]!;
      const q = above[row + 4]!;
      const r = above[row + 8]!;
      elements[row] = p * a0 + q * a1 + r * a2;
      elements[row + 4] = p * b0 + q * b1 + r * b2;
      elements[row + 8] = p * c0 + q * c1 + r * c2;
      elements[row + 12] = p * d0 + q * d1 + r * d2 + above[row + 12]!;
    }
  }
  return into;
}

export function writeMatrices(matrices: readonly Matrix4[], into: Float32Array): void {
  for (let index = 0; index < matrices.length; index++) into.set(matrices[index]!.elements, index * MATRIX);
}
