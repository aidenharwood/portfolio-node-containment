import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { ByteReader, ByteWriter } from './bytes.ts';
import { UNITS_PER_TILE } from './model.ts';

export const ANGLE_STEPS = 4096;
export const CHANNELS = 6;

export interface Joint {
  readonly parent: number;
  readonly pivot: readonly [number, number, number];
  readonly groups: readonly number[];
}

export interface Skeleton {
  readonly joints: readonly Joint[];
}

export type JointPose = readonly [number, number, number, number, number, number];

export interface Keyframe {
  readonly duration: number;
  readonly joints: ReadonlyMap<number, JointPose>;
}

export interface Animation {
  readonly skeleton: number;
  readonly loop: boolean;
  readonly frames: readonly Keyframe[];
}

const SKELETON_MAGIC = [0x4c, 0x53] as const;
const ANIMATION_MAGIC = [0x4c, 0x41] as const;
const VERSION = 1;
const LOOPING = 1;

export const turnsToSteps = (turns: number): number => Math.round(turns * ANGLE_STEPS);

export function encodeSkeleton(skeleton: Skeleton): Uint8Array {
  const writer = new ByteWriter();
  for (const value of SKELETON_MAGIC) writer.byte(value);
  writer.byte(VERSION);
  writer.varint(skeleton.joints.length);
  skeleton.joints.forEach((joint, index) => {
    if (joint.parent >= index) throw new Error(`joint ${index} must come after its parent ${joint.parent}`);
    writer.varint(joint.parent + 1);
    for (const axis of joint.pivot) writer.signed(axis);
    writer.byte(joint.groups.length);
    for (const group of joint.groups) writer.byte(group);
  });
  return writer.finish();
}

export function decodeSkeleton(bytes: Uint8Array): Skeleton {
  const reader = new ByteReader(bytes);
  if (reader.byte() !== SKELETON_MAGIC[0] || reader.byte() !== SKELETON_MAGIC[1]) throw new Error('not a skeleton');
  if (reader.byte() !== VERSION) throw new Error('unsupported skeleton version');
  const joints = Array.from({ length: reader.varint() }, (): Joint => ({
    parent: reader.varint() - 1,
    pivot: [reader.signed(), reader.signed(), reader.signed()],
    groups: Array.from({ length: reader.byte() }, () => reader.byte()),
  }));
  if (reader.remaining !== 0) throw new Error(`skeleton has ${reader.remaining} unread bytes`);
  return { joints };
}

export function encodeAnimation(animation: Animation): Uint8Array {
  const writer = new ByteWriter();
  for (const value of ANIMATION_MAGIC) writer.byte(value);
  writer.byte(VERSION);
  writer.varint(animation.skeleton);
  writer.byte(animation.loop ? LOOPING : 0);
  writer.varint(animation.frames.length);
  for (const frame of animation.frames) {
    writer.varint(frame.duration);
    const moved = [...frame.joints].filter(([, pose]) => pose.some((value) => value !== 0)).sort(([left], [right]) => left - right);
    writer.varint(moved.reduce((mask, [joint]) => mask + 2 ** joint, 0));
    for (const [, pose] of moved) {
      writer.byte(pose.reduce((mask, value, channel) => mask | (value !== 0 ? 1 << channel : 0), 0));
      for (const value of pose) if (value !== 0) writer.signed(value);
    }
  }
  return writer.finish();
}

export function decodeAnimation(bytes: Uint8Array): Animation {
  const reader = new ByteReader(bytes);
  if (reader.byte() !== ANIMATION_MAGIC[0] || reader.byte() !== ANIMATION_MAGIC[1]) throw new Error('not an animation');
  if (reader.byte() !== VERSION) throw new Error('unsupported animation version');
  const skeleton = reader.varint();
  const loop = (reader.byte() & LOOPING) !== 0;
  const frames = Array.from({ length: reader.varint() }, (): Keyframe => {
    const duration = reader.varint();
    let mask = reader.varint();
    const joints = new Map<number, JointPose>();
    for (let joint = 0; mask > 0; joint++, mask = Math.floor(mask / 2)) {
      if (mask % 2 === 0) continue;
      const channels = reader.byte();
      const read = (channel: number) => ((channels >> channel) & 1 ? reader.signed() : 0);
      joints.set(joint, [read(0), read(1), read(2), read(3), read(4), read(5)]);
    }
    return { duration, joints };
  });
  if (reader.remaining !== 0) throw new Error(`animation has ${reader.remaining} unread bytes`);
  return { skeleton, loop, frames };
}

export const animationLength = (animation: Animation): number => animation.frames.reduce((sum, frame) => sum + frame.duration, 0);

const NO_POSE: JointPose = [0, 0, 0, 0, 0, 0];
const euler = new Euler(0, 0, 0, 'YXZ');
const rotation = new Quaternion();
const offset = new Vector3();
const local = new Matrix4();
const toPivot = new Matrix4();
const fromPivot = new Matrix4();
const turning = new Matrix4();

export function sampleAnimation(animation: Animation, skeleton: Skeleton, milliseconds: number, into: Matrix4[]): void {
  const total = animationLength(animation);
  const count = animation.frames.length;
  let at = total > 0 ? (animation.loop ? ((milliseconds % total) + total) % total : Math.min(milliseconds, total)) : 0;
  let frame = 0;
  while (frame < count - 1 && at >= animation.frames[frame]!.duration) {
    at -= animation.frames[frame]!.duration;
    frame++;
  }
  const current = animation.frames[frame];
  const next = animation.frames[animation.loop ? (frame + 1) % count : Math.min(frame + 1, count - 1)];
  const blend = current && current.duration > 0 ? Math.min(1, at / current.duration) : 0;
  skeleton.joints.forEach((joint, index) => {
    const from = current?.joints.get(index) ?? NO_POSE;
    const to = next?.joints.get(index) ?? NO_POSE;
    const channel = (slot: number) => from[slot]! + (to[slot]! - from[slot]!) * blend;
    const radians = (slot: number) => (channel(slot) / ANGLE_STEPS) * Math.PI * 2;
    rotation.setFromEuler(euler.set(radians(0), radians(1), radians(2), 'YXZ'));
    offset.set(channel(3), channel(4), channel(5)).divideScalar(UNITS_PER_TILE);
    toPivot.makeTranslation(joint.pivot[0] / UNITS_PER_TILE + offset.x, joint.pivot[1] / UNITS_PER_TILE + offset.y, joint.pivot[2] / UNITS_PER_TILE + offset.z);
    fromPivot.makeTranslation(-joint.pivot[0] / UNITS_PER_TILE, -joint.pivot[1] / UNITS_PER_TILE, -joint.pivot[2] / UNITS_PER_TILE);
    turning.makeRotationFromQuaternion(rotation);
    local.copy(toPivot).multiply(turning).multiply(fromPivot);
    const matrix = into[index] ?? (into[index] = new Matrix4());
    if (joint.parent >= 0 && into[joint.parent]) matrix.copy(into[joint.parent]!).multiply(local);
    else matrix.copy(local);
  });
}

export function posesByGroup(skeleton: Skeleton, joints: readonly Matrix4[]): (Matrix4 | undefined)[] {
  const poses: (Matrix4 | undefined)[] = [];
  skeleton.joints.forEach((joint, index) => {
    for (const group of joint.groups) poses[group] = joints[index];
  });
  return poses;
}
