import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUN_CYCLE_TILES, WALK_CYCLE_TILES } from '../src/lowpoly/handling.ts';
import { JOINT } from '../src/lowpoly/joints.ts';
import { Vector3 } from 'three';
import { GAME_CONTENT, type AttackMotion, type CharacterAppearance } from '@containment/shared';
import { footRow } from '../models/body/body.ts';
import { FRAMES } from '../models/body/frame.ts';
import { CharacterRig, type CharacterPose } from '../src/render/actors/characterRig.ts';
import { STEP_PHASE_PER_TILE } from '../src/render/actors/entityRig.ts';
import { ATTACK_CONTACT } from '../src/state/attackTiming.ts';
import './support/cache.ts';

const APPEARANCE = { physique: 'male', bodyType: 'average', height: 1, skinTone: '#c48a62', hairStyle: 'crop', hairColor: '#3b2618', eyeColor: '#3d6e9c', faceMark: 'none', augment: 'none' } as CharacterAppearance;
const MOTIONS = Object.keys(ATTACK_CONTACT) as AttackMotion[];
const GROUND_SLACK = 0.035;
const FRAME_SECONDS = 1 / 60;
const BORE_ABOVE_GRIP = 0.05;

const SOLE = footRow(FRAMES.male, 0);

function lowestFoot(rig: CharacterRig): number {
  const at = new Vector3();
  let lowest = Infinity;
  for (const [joint, side] of [[JOINT.footL, 1], [JOINT.footR, -1]] as const) for (const [x, y, z] of SOLE) lowest = Math.min(lowest, rig.joint(joint, [x * side, y, z], at).y);
  return lowest;
}

const steady = (rig: CharacterRig, pose: Partial<CharacterPose>): void => {
  rig.animate({ moving: false, walkPhase: 0, time: 10, ...pose });
  rig.animate({ moving: false, walkPhase: 0, time: 11, ...pose });
};

test('a planted foot stays on the ground through every attack motion', () => {
  const rig = new CharacterRig(APPEARANCE, []);
  for (const motion of MOTIONS) {
    for (let progress = 0; progress <= 1.0001; progress += 0.05) {
      steady(rig, { attackProgress: progress, attackMotion: motion });
      const foot = lowestFoot(rig);
      assert.ok(Math.abs(foot) <= GROUND_SLACK, `${motion} at ${progress.toFixed(2)}: lowest foot at ${foot.toFixed(3)}`);
    }
  }
});

function travel(rig: CharacterRig, tilesPerSecond: number, tiles: number): number[] {
  const feet: number[] = [];
  const step = tilesPerSecond * FRAME_SECONDS;
  for (let gone = 0, time = 0; gone < tiles; gone += step, time += FRAME_SECONDS) {
    rig.animate({ moving: true, walkPhase: gone * STEP_PHASE_PER_TILE, time });
    feet.push(lowestFoot(rig));
  }
  return feet;
}

test('a walking operative keeps one foot on the ground', () => {
  const feet = travel(new CharacterRig(APPEARANCE, []), 1.2, WALK_CYCLE_TILES * 4).slice(20);
  for (const foot of feet) assert.ok(Math.abs(foot) <= GROUND_SLACK, `lowest foot at ${foot.toFixed(3)}`);
});

test('a running operative lands on the ground every stride and never sinks through it', () => {
  const feet = travel(new CharacterRig(APPEARANCE, []), 3.4, RUN_CYCLE_TILES * 4).slice(20);
  assert.ok(Math.min(...feet) >= -GROUND_SLACK, `sinks to ${Math.min(...feet).toFixed(3)}`);
  assert.ok(feet.filter((foot) => foot <= GROUND_SLACK).length > feet.length * 0.4, 'touches down');
  assert.ok(Math.max(...feet) <= 0.16, `leaps to ${Math.max(...feet).toFixed(3)}`);
});

test('the torso stays seated on the hips through every attack motion', () => {
  const rig = new CharacterRig(APPEARANCE, []);
  const [waist, hips] = [new Vector3(), new Vector3()];
  for (const motion of MOTIONS) {
    for (let progress = 0; progress <= 1.0001; progress += 0.05) {
      steady(rig, { attackProgress: progress, attackMotion: motion });
      const gap = rig.joint(JOINT.chest, [0, 138, 0], waist).distanceTo(rig.joint(JOINT.pelvis, [0, 138, 0], hips));
      assert.ok(gap <= 0.05, `${motion} at ${progress.toFixed(2)}: torso slid ${gap.toFixed(3)} off the hips`);
    }
  }
});

test('a felled operative ends flat on the ground', () => {
  const rig = new CharacterRig(APPEARANCE, []);
  rig.animate({ moving: false, walkPhase: 0, time: 1, dying: 0.01 });
  rig.animate({ moving: false, walkPhase: 0, time: 2, dying: 1 });
  const at = new Vector3();
  for (const [joint, point] of [[JOINT.head, [0, 210, 0]], [JOINT.chest, [0, 170, 0]], [JOINT.pelvis, [0, 125, 0]], [JOINT.footL, [11, 10, 4]]] as const) {
    const { y } = rig.joint(joint, point, at);
    assert.ok(y > -0.05 && y < 0.35, `joint ${joint} ends at ${y.toFixed(3)}`);
  }
});

const ARMED: readonly [AttackMotion, string][] = [['strike', 'ferro-shock-baton'], ['slash', 'ferro-monoblade'], ['slam', 'ferro-power-hammer'], ['snapShot', 'ferro-coil-pistol'], ['shoulderShot', 'ferro-pulse-carbine'], ['heavyShot', 'ferro-rail-rifle']];

const posed = (gear: string, motion: AttackMotion, progress: number | null): CharacterRig => {
  const rig = new CharacterRig(APPEARANCE, [gear]);
  steady(rig, { attackProgress: progress, attackMotion: motion });
  return rig;
};

const tipAndGrip = (rig: CharacterRig): { tip: Vector3; grip: Vector3 } => {
  const [tip, grip] = [new Vector3(), new Vector3()];
  assert.ok(rig.muzzle(tip) && rig.hand('right', grip));
  return { tip, grip };
};

test('melee weapons meet the target forward and downward at contact', () => {
  for (const [motion, gear] of ARMED.slice(0, 3)) {
    const { tip, grip } = tipAndGrip(posed(gear, motion, ATTACK_CONTACT[motion]));
    const reach = tip.clone().sub(grip);
    if (motion === 'slash') assert.ok(reach.z > 0.6 * reach.length(), `${motion} sweeps forward (${reach.z.toFixed(3)} of ${reach.length().toFixed(3)})`);
    else assert.ok(reach.y < 0 && reach.z > 0, `${motion} comes down in front (dy ${reach.y.toFixed(3)}, dz ${reach.z.toFixed(3)})`);
  }
});

test('guns are level when they fire', () => {
  for (const [motion, gear] of ARMED.slice(3)) {
    const { tip, grip } = tipAndGrip(posed(gear, motion, ATTACK_CONTACT[motion]));
    const reach = tip.clone().sub(grip);
    const pitch = Math.atan2(reach.y - BORE_ABOVE_GRIP, Math.hypot(reach.x, reach.z));
    assert.ok(Math.abs(pitch) <= 0.12, `${motion} fires at a pitch of ${pitch.toFixed(3)}`);
  }
});

const distanceToSegment = (point: Vector3, a: Vector3, b: Vector3): number => {
  const ab = b.clone().sub(a);
  const t = Math.max(0, Math.min(1, point.clone().sub(a).dot(ab) / ab.lengthSq()));
  return point.distanceTo(a.clone().addScaledVector(ab, t));
};

test('the left hand rests on the barrel of a two-handed gun', () => {
  for (const [motion, gear] of ARMED.slice(4)) {
    for (const progress of [null, ATTACK_CONTACT[motion]]) {
      const rig = posed(gear, motion, progress);
      const { tip, grip } = tipAndGrip(rig);
      const hand = new Vector3();
      assert.ok(rig.hand('left', hand));
      const gap = distanceToSegment(hand, grip, tip);
      assert.ok(gap <= 0.09, `${gear} ${progress === null ? 'at rest' : 'firing'}: left hand is ${gap.toFixed(3)} tiles off the barrel`);
    }
  }
});

test('gathering swaps a gun for a service tool and keeps a hammer in hand', () => {
  const rifle = new CharacterRig(APPEARANCE, ['ferro-rail-rifle']);
  rifle.animate({ moving: false, walkPhase: 0, time: 1, attackProgress: 0.45, attackMotion: 'work' });
  assert.equal(rifle.weaponShown, false);
  rifle.animate({ moving: false, walkPhase: 0, time: 1.5, attackProgress: null });
  assert.equal(rifle.weaponShown, false, 'the tool stays out between strokes');
  rifle.animate({ moving: false, walkPhase: 0, time: 4, attackProgress: null });
  assert.equal(rifle.weaponShown, true);
  const hammer = new CharacterRig(APPEARANCE, ['ferro-power-hammer']);
  hammer.animate({ moving: false, walkPhase: 0, time: 1, attackProgress: 0.45, attackMotion: 'work' });
  assert.equal(hammer.weaponShown, true);
});

test('studying holds a probe out at the subject, whatever the operative carries', () => {
  for (const gear of [[], ['ferro-rail-rifle'], ['ferro-power-hammer']]) {
    const rig = new CharacterRig(APPEARANCE, gear);
    const [probe, hand] = [new Vector3(), new Vector3()];
    for (let time = 10; time < 12; time += 0.1) {
      rig.animate({ moving: false, walkPhase: 0, time: 1, studying: true });
      rig.animate({ moving: false, walkPhase: 0, time, studying: true });
      assert.equal(rig.weaponShown, false);
      rig.probe(probe);
      rig.hand('right', hand);
      const reach = probe.clone().sub(hand).normalize();
      assert.ok(reach.z > 0.9, `the probe points ${reach.z.toFixed(2)} forward`);
      assert.ok(probe.y > 1 && probe.y < 1.6 && probe.z > 0.5, `the probe is at ${probe.y.toFixed(2)}, ${probe.z.toFixed(2)}`);
      assert.ok(Math.abs(lowestFoot(rig)) <= GROUND_SLACK);
    }
    rig.animate({ moving: false, walkPhase: 0, time: 14 });
    assert.equal(rig.weaponShown, gear.length > 0);
  }
});

test('a rig keeps its height and frees its look when it is disposed', () => {
  const rig = new CharacterRig({ ...APPEARANCE, height: 1.1 }, ['ferro-helmet', 'ferro-carapace']);
  assert.ok(Math.abs(rig.height - (230 / 128) * 1.1) < 1e-9);
  rig.setLook({ ...APPEARANCE, height: 0.9 }, []);
  assert.ok(Math.abs(rig.height - (230 / 128) * 0.9) < 1e-9);
  rig.dispose();
  rig.dispose();
});

test('every operative and local can be dressed', () => {
  for (const { appearance, gear } of GAME_CONTENT.npcs.values()) new CharacterRig(appearance, gear).dispose();
});

test('every person in the city has a uniform', () => {
  for (const npc of GAME_CONTENT.npcs.values()) assert.ok(npc.appearance.uniform, npc.name);
});
