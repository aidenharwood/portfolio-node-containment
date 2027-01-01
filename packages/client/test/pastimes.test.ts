import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, NPC_ACTIVITIES, PHYSIQUES, type CharacterAppearance, type NpcActivity } from '@containment/shared';
import { Vector3 } from 'three';
import { broom } from '../models/body/keepsakes.ts';
import { sculpt } from '../models/body/body.ts';
import { HUMANOID } from '../models/body/figure.ts';
import { FRAMES } from '../models/body/frame.ts';
import { PASTIMES } from '../models/body/pastimes.ts';
import { gripOf } from '../models/body/plating.ts';
import { actionsForTarget, type ActionContext } from '../src/input/worldActions.ts';
import { JOINT } from '../src/lowpoly/joints.ts';
import { UNITS_PER_TILE, type ModelData } from '../src/lowpoly/model.ts';
import { clipOf, jointMatrices, Pose, sampleClip } from '../src/lowpoly/pose.ts';
import { attireFor } from '../src/lowpoly/wardrobe.ts';
import { CharacterRig } from '../src/render/actors/characterRig.ts';
import { crowdReachFor, poseIntervalFor } from '../src/render/actors/crowdDetail.ts';
import type { ClientEntity } from '../src/state/worldState.ts';
import './support/cache.ts';

const APPEARANCE = { uniform: 'civic', physique: 'male', bodyType: 'average', height: 1, skinTone: '#c48a62', hairStyle: 'crop', hairColor: '#3b2618', eyeColor: '#3d6e9c', faceMark: 'none', augment: 'none' } as CharacterAppearance;
const SAMPLES = 24;
const ON_THE_GROUND = 3;

const framesOf = (activity: NpcActivity) => {
  const clip = clipOf(PASTIMES[activity](), HUMANOID);
  return Array.from({ length: SAMPLES }, (_, step) => jointMatrices(HUMANOID, sampleClip(clip, (step / SAMPLES) * clip.length, new Pose(HUMANOID.joints.length)), []));
};

const lowest = (model: ModelData, joints: ReturnType<typeof framesOf>[number], groups?: readonly number[]): number =>
  model.x.reduce((low, x, vertex) => {
    const group = model.group[vertex]!;
    if (groups && !groups.includes(group)) return low;
    return Math.min(low, new Vector3(x, model.y[vertex], model.z[vertex]).divideScalar(UNITS_PER_TILE).applyMatrix4(joints[group]!).y * UNITS_PER_TILE);
  }, Infinity);

test('everyone doing something keeps a foot on the ground, except on a bar stool', () => {
  const { body } = attireFor(APPEARANCE, []);
  for (const activity of NPC_ACTIVITIES) {
    if (activity === 'perch') continue;
    for (const joints of framesOf(activity)) {
      const foot = lowest(body, joints);
      assert.ok(Math.abs(foot) <= ON_THE_GROUND, `${activity}: the lowest point is ${foot.toFixed(1)} units off the ground`);
    }
  }
});

test('a sitter rests on the seat, on a bench, a chair, a sofa or a bar stool', () => {
  const { body } = attireFor(APPEARANCE, []);
  for (const [activity, seats] of [['sit', [0.44, 0.51]], ['perch', [0.8, 0.8]]] as const) {
    for (const joints of framesOf(activity)) {
      const hips = lowest(body, joints, [JOINT.pelvis]) / UNITS_PER_TILE;
      assert.ok(hips >= seats[0] - 0.06 && hips <= seats[1] + 0.06, `${activity}: hips at ${hips.toFixed(2)} on a seat of ${seats.join(' to ')}`);
    }
  }
});

test('a sweeper has both hands on the broom and its bristles on the floor', () => {
  for (const physique of PHYSIQUES) {
    const tool = sculpt((b) => broom(b, FRAMES[physique]));
    const [x, y, z] = gripOf(FRAMES[physique]);
    for (const joints of framesOf('sweep')) {
      const world = (point: Vector3, joint: number): Vector3 => point.divideScalar(UNITS_PER_TILE).applyMatrix4(joints[joint]!).multiplyScalar(UNITS_PER_TILE);
      const from = world(new Vector3(x, y, z), JOINT.handR);
      const along = world(new Vector3(x, y, z + 1), JOINT.handR).sub(from).normalize();
      const reach = world(new Vector3(-x, y, z), JOINT.handL).sub(from);
      const off = reach.addScaledVector(along, -reach.dot(along)).length();
      assert.ok(off <= 5, `the ${physique} left hand is ${off.toFixed(1)} units off the handle`);
      const bristles = lowest(tool, joints);
      assert.ok(Math.abs(bristles) <= 6, `the bristles are ${bristles.toFixed(1)} units off the floor`);
    }
  }
});

test('walking comes before whatever somebody was doing', () => {
  const [busy, walking] = [new CharacterRig(APPEARANCE, []), new CharacterRig(APPEARANCE, [])];
  const heightOfHead = (rig: CharacterRig): number => rig.joint(JOINT.head, [0, 200, 0], new Vector3()).y;
  for (const time of [10, 11]) {
    busy.animate({ moving: false, walkPhase: 0, time, activity: 'sit' });
    walking.animate({ moving: true, walkPhase: 0, time, activity: 'sit' });
  }
  assert.ok(heightOfHead(walking) - heightOfHead(busy) > 0.25);
});

test('a distant passer-by is posed less often, and a phone draws fewer of them', () => {
  assert.equal(poseIntervalFor(5), 0);
  assert.equal(poseIntervalFor(5, true), 0);
  for (const distance of [10, 20, 50]) assert.ok(poseIntervalFor(distance, true) > poseIntervalFor(distance));
  assert.ok(poseIntervalFor(20) > 0 && poseIntervalFor(50) > poseIntervalFor(20));
  assert.ok(crowdReachFor(true).drawn < crowdReachFor(false).drawn);
});

test('a passer-by can be greeted and examined, and nothing more', () => {
  const sent: unknown[] = [];
  const context = { connection: { send: (message: unknown) => sent.push(message) }, selfEntityId: null, examine: () => {}, markClick: () => {} } as unknown as ActionContext;
  const { name } = GAME_CONTENT.npcs.get('commuter-1')!;
  const entity = { id: 'npc:somebody', kind: 'npc', npcId: 'commuter-1', name, to: { x: 1, y: 1 } } as unknown as ClientEntity;
  const actions = actionsForTarget({ kind: 'entity', entity }, context);
  assert.deepEqual(actions.map(({ verb }) => verb), ['Greet', 'Examine']);
  actions[0]!.run();
  assert.deepEqual(sent, [{ type: 'world.interact', targetKind: 'npc', instanceId: 'somebody', interactionIndex: 0 }]);
});
