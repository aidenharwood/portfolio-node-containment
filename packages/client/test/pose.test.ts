import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { UNITS_PER_TILE } from '../src/lowpoly/model.ts';
import { jointMatrices, layPose, mixPose, Pose } from '../src/lowpoly/pose.ts';

const turned = (angle: number, shift = 0): Pose => {
  const pose = new Pose(1);
  pose.turns.set(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angle).toArray());
  pose.shifts.set([shift, 0, 0]);
  return pose;
};
const angleOf = (pose: Pose): number => 2 * Math.asin(pose.turns[0]!);
const close = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);

test('a layer laid on at part weight turns the joint part of the way', () => {
  for (const weight of [0.25, 0.5, 0.99, 1]) {
    const pose = new Pose(1);
    layPose(pose, turned(0.8, 2), weight);
    close(angleOf(pose), 0.8 * weight);
    close(pose.shifts[0]!, 2 * weight);
  }
});

test('mixing goes the short way round, at a steady pace, even into one of its sources', () => {
  const [from, to] = [turned(0.2), turned(1)];
  to.turns.forEach((value, index) => (to.turns[index] = -value));
  mixPose(from, from, to, 0.25);
  close(angleOf(from), 0.4);
});

test('joints turn about their pivots and carry their children', () => {
  const skeleton = { joints: [{ parent: -1, pivot: [0, 64, 0] as const }, { parent: 0, pivot: [0, 128, 0] as const }] };
  const pose = new Pose(2);
  pose.turns.set(turned(0.5).turns, 0);
  pose.turns.set(turned(-0.3).turns, 4);
  pose.shifts.set([0.1, 0.2, 0.3], 3);
  const about = (angle: number, height: number, shift: Vector3): Matrix4 =>
    new Matrix4().makeTranslation(shift.x, shift.y + height, shift.z).multiply(new Matrix4().makeRotationX(angle)).multiply(new Matrix4().makeTranslation(0, -height, 0));
  const root = about(0.5, 64 / UNITS_PER_TILE, new Vector3());
  const child = root.clone().multiply(about(-0.3, 128 / UNITS_PER_TILE, new Vector3(0.1, 0.2, 0.3)));
  jointMatrices(skeleton, pose, []).forEach((matrix, index) => matrix.elements.forEach((value, at) => close(value, [root, child][index]!.elements[at]!)));
});
