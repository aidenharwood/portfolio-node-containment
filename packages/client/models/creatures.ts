import { Euler, Quaternion } from 'three';
import type { ArchiveWriter } from '../src/cache/archive.ts';
import { CONFIG, type Creature } from '../src/cache/records.ts';
import { encode } from '../src/cache/schema.ts';
import { ANGLE_STEPS, ANIMATION, SHIFT_STEPS, SKELETON, type Animation, type JointPose, type Keyframe } from '../src/lowpoly/animation.ts';
import { BESTIARY } from '../src/lowpoly/bestiary/index.ts';
import { ease, IDLE_SECONDS, strikeAt, type CreatureDesign, type Moment } from '../src/lowpoly/bestiary/kit.ts';
import { UNITS_PER_TILE } from '../src/lowpoly/model.ts';
import { mixPose, Pose } from '../src/lowpoly/pose.ts';
import type { ModelShelf } from './shelf.ts';

const STILL: Moment = { time: 0, travelled: 0, pace: 0, strike: 0, hurt: 0, dying: 0 };
const CLIP_LENGTH = 1000;
const TURN_SLACK = 0.014;
const SHIFT_SLACK = 0.3 / UNITS_PER_TILE;
const CLOSING_SECONDS = 1.5;
const LASTS = { strike: 0.9, hurt: 0.35, death: 0.9 } as const;
const SAMPLES = { idle: 360, walk: 72, strike: 60, hurt: 24, death: 48 } as const;

const euler = new Euler(0, 0, 0, 'YXZ');
const [first, second] = [new Quaternion(), new Quaternion()];

const turnsOf = (pose: Pose, joint: number, into: Quaternion): Quaternion => into.fromArray(pose.turns, joint * 4);

function layerOver(base: Pose, pose: Pose): Pose {
  const layer = new Pose(pose.joints);
  for (let joint = 0; joint < pose.joints; joint++) turnsOf(base, joint, first).invert().multiply(turnsOf(pose, joint, second)).toArray(layer.turns, joint * 4);
  layer.shifts.forEach((_, slot) => (layer.shifts[slot] = pose.shifts[slot]! - base.shifts[slot]!));
  return layer;
}

function near(left: Pose, right: Pose): boolean {
  for (let joint = 0; joint < left.joints; joint++) if (turnsOf(left, joint, first).angleTo(turnsOf(right, joint, second)) > TURN_SLACK) return false;
  return left.shifts.every((shift, slot) => Math.abs(shift - right.shifts[slot]!) <= SHIFT_SLACK);
}

function keysOf(poses: readonly Pose[]): number[] {
  const between = new Pose(poses[0]!.joints);
  const spans = (from: number, to: number): boolean => {
    for (let at = from + 1; at < to; at++) {
      mixPose(between, poses[from]!, poses[to]!, (at - from) / (to - from));
      if (!near(between, poses[at]!)) return false;
    }
    return true;
  };
  const keys = [0];
  while (keys.at(-1)! < poses.length - 1) {
    const from = keys.at(-1)!;
    let to = from + 1;
    while (to + 1 < poses.length && spans(from, to + 1)) to++;
    keys.push(to);
  }
  return keys;
}

const steps = (radians: number): number => Math.round((radians / (Math.PI * 2)) * ANGLE_STEPS);
const units = (tiles: number): number => Math.round(tiles * UNITS_PER_TILE * SHIFT_STEPS) / SHIFT_STEPS;

function jointsOf(pose: Pose): Keyframe['joints'] {
  return new Map(Array.from({ length: pose.joints }, (_, joint): readonly [number, JointPose] => {
    euler.setFromQuaternion(turnsOf(pose, joint, first), 'YXZ');
    const [x, y, z] = pose.shifts.subarray(joint * 3, joint * 3 + 3);
    return [joint, [steps(euler.x), steps(euler.y), steps(euler.z), units(x!), units(y!), units(z!)]];
  }));
}

function sampled(count: number, length: number, loop: boolean, at: (share: number) => Pose): Animation {
  const poses = Array.from({ length: count + 1 }, (_, index) => at(index / count));
  const keys = keysOf(poses);
  const time = (key: number): number => Math.round((key / count) * length);
  return { loop, frames: keys.map((key, index) => ({ duration: index + 1 < keys.length ? time(keys[index + 1]!) - time(key) : 1, joints: jointsOf(poses[key]!) })) };
}

export type CreatureClip = 'idle' | 'walk' | 'strike' | 'hurt' | 'death';

export function clipsOf(design: CreatureDesign): Readonly<Record<CreatureClip, Animation>> {
  const joints = design.skeleton.joints.length;
  const posed = (moment: Partial<Moment>): Pose => {
    const pose = new Pose(joints);
    design.pose(pose, { ...STILL, ...moment });
    return pose;
  };
  const layered = (moment: Partial<Moment>): Pose => layerOver(posed({ time: moment.time ?? 0 }), posed(moment));
  const idle = (share: number): Pose => {
    const time = share * IDLE_SECONDS;
    const closing = (time - IDLE_SECONDS + CLOSING_SECONDS) / CLOSING_SECONDS;
    const pose = posed({ time });
    if (closing > 0) mixPose(pose, pose, posed({ time: time - IDLE_SECONDS }), ease(closing));
    return pose;
  };
  return {
    idle: sampled(SAMPLES.idle, IDLE_SECONDS * 1000, true, idle),
    walk: sampled(SAMPLES.walk, CLIP_LENGTH, true, (share) => layered({ pace: 1, travelled: share * design.stride, time: share * design.stride * design.tempo })),
    strike: sampled(SAMPLES.strike, CLIP_LENGTH, false, (share) => layered({ strike: strikeAt(share), time: share * LASTS.strike })),
    hurt: sampled(SAMPLES.hurt, CLIP_LENGTH, false, (share) => layered({ hurt: Math.sin(share * Math.PI), time: share * LASTS.hurt })),
    death: sampled(SAMPLES.death, CLIP_LENGTH, false, (share) => layered({ dying: share, time: share * LASTS.death })),
  };
}

export function bakeCreatures(archive: ArchiveWriter, shelf: ModelShelf): void {
  const creatures = Object.entries(BESTIARY).map(([name, design]): Creature => {
    const { height, reach, airborne, spirit, accent, muzzle, stride } = design;
    archive.add('skeletons', name, encode(SKELETON, design.skeleton));
    for (const [clip, animation] of Object.entries(clipsOf(design))) archive.add('animations', `${name}/${clip}`, encode(ANIMATION, animation));
    return { name, model: shelf.put(`creature/${name}`, design.model()), height, reach, airborne, spirit, accent, muzzle, stride };
  });
  archive.add('config', 'creatures', encode(CONFIG.creatures, creatures));
}
