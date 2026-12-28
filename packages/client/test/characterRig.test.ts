import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUN_CYCLE_TILES, WALK_CYCLE_TILES } from '../src/lowpoly/handling.ts';
import { JOINT } from '../src/lowpoly/joints.ts';
import { SkinnedMesh, Vector3 } from 'three';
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

type Armed = readonly [AttackMotion, string];
const SWUNG: readonly Armed[] = [['strike', 'ferro-shock-baton'], ['slash', 'ferro-monoblade'], ['slam', 'ferro-power-hammer'], ['cleave', 'ferro-arc-cleaver']];
const SIDEARMS: readonly Armed[] = [['snapShot', 'ferro-coil-pistol'], ['burst', 'ferro-needler']];
const LONG_GUNS: readonly Armed[] = [['shoulderShot', 'ferro-pulse-carbine'], ['heavyShot', 'ferro-rail-rifle'], ['blast', 'ferro-scattergun']];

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
  for (const [motion, gear] of SWUNG) {
    const { tip, grip } = tipAndGrip(posed(gear, motion, ATTACK_CONTACT[motion]));
    const reach = tip.clone().sub(grip);
    if (motion === 'slash') assert.ok(reach.z > 0.6 * reach.length(), `${motion} sweeps forward (${reach.z.toFixed(3)} of ${reach.length().toFixed(3)})`);
    else assert.ok(reach.y < 0 && reach.z > 0, `${motion} comes down in front (dy ${reach.y.toFixed(3)}, dz ${reach.z.toFixed(3)})`);
  }
});

test('guns are level when they fire', () => {
  for (const [motion, gear] of [...SIDEARMS, ...LONG_GUNS]) {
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
  for (const [motion, gear] of LONG_GUNS) {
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

test('every weapon is stowed for as long as its owner works', () => {
  for (const weapon of ['ferro-rail-rifle', 'ferro-power-hammer', 'ferro-monoblade']) {
    const rig = new CharacterRig(APPEARANCE, [weapon]);
    const shown = (time: number, pose: Partial<CharacterPose>): boolean => {
      rig.animate({ moving: false, walkPhase: 0, time, ...pose });
      return rig.weaponShown;
    };
    assert.equal(shown(1, {}), true, `${weapon} is in hand at rest`);
    assert.equal(shown(2, { activity: 'work' }), false, `${weapon} is stowed before the first stroke`);
    assert.equal(shown(3, { activity: 'work', attackProgress: 0.45, attackMotion: 'work' }), false, `${weapon} is stowed during a stroke`);
    assert.equal(shown(30, { activity: 'work' }), false, `${weapon} stays stowed through a long wait between strokes`);
    assert.equal(shown(31, { activity: 'work', attackProgress: 0.2, attackMotion: 'slam' }), true, `${weapon} comes back out to fight`);
    assert.equal(shown(40, {}), true, `${weapon} is drawn again when the work is done`);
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

test('a rig lets go of every mesh it drew, and of a tool it puts down', () => {
  const rig = new CharacterRig(APPEARANCE, []);
  const held = new Set<string>();
  const watch = (): void =>
    rig.root.traverse((node) => {
      if (!(node instanceof SkinnedMesh) || held.has(node.uuid)) return;
      held.add(node.uuid);
      node.addEventListener('dispose', () => held.delete(node.uuid));
    });
  steady(rig, { activity: 'sweep' });
  watch();
  const withBroom = held.size;
  steady(rig, { attackProgress: 0.45, attackMotion: 'work' });
  assert.ok(held.size < withBroom, 'the broom is let go when a tool replaces it');
  watch();
  const first = new Set(held);
  rig.setLook({ ...APPEARANCE, hairStyle: 'bun' }, []);
  assert.deepEqual(held, first, 'the last look is kept until the next one has been drawn, so its shaders stay linked');
  watch();
  rig.setLook({ ...APPEARANCE, hairStyle: 'long' }, []);
  assert.ok([...first].every((id) => !held.has(id)), 'the look before that is let go');
  watch();
  rig.dispose();
  assert.equal(held.size, 0);
});
