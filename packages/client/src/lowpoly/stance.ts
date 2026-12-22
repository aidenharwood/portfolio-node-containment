import { Vector3 } from 'three';
import type { Animation } from './animation.ts';
import { cycle, Figure, FULL_TURN, LEFT, RIFLE_TILT, RIGHT, turned } from './figure.ts';
import { JOINT, PIVOT, SIDES } from './frame.ts';

export type Grip = 'none' | 'blade' | 'heavy' | 'staff' | 'rifle';

export const ANIMATION = { walk: 0, idle: 1, walkHeavy: 2, idleHeavy: 3, walkRifle: 4, idleRifle: 5, walkStaff: 6, idleStaff: 7, run: 8, runHeavy: 9, runRifle: 10, runStaff: 11, walkBlade: 12, runBlade: 13 } as const;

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

function shoulderBlade(figure: Figure, sway: number): void {
  figure.wield(RIGHT, [-24, 144 + sway, 26], [-0.1, 0.72, -0.68], [-0.7, -1, -0.3]);
}

function plantStaff(figure: Figure, lean: number, lift: number): void {
  figure.grip(RIGHT, new Vector3(-43, 138 + lift, 25), new Vector3(0.03, 1, lean), [0.45, 0, -1], [-0.7, -0.6, -0.8]);
}

function hold(figure: Figure, grip: Grip, walking: boolean, sway: number): void {
  if (grip === 'heavy' && walking) shoulderHammer(figure, sway);
  if (grip === 'heavy' && !walking) plantHammer(figure);
  if (grip === 'rifle') carryRifle(figure, sway);
  if (grip === 'blade' && walking) shoulderBlade(figure, sway);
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

export const walkCycle = (grip: Grip): Animation =>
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

const RUN: readonly Stride[] = [
  { z: 36, lift: 3, pitch: -0.18 },
  { z: 6, lift: 0, pitch: 0 },
  { z: -24, lift: 2, pitch: 0.16 },
  { z: -48, lift: 14, pitch: 0.95 },
  { z: -58, lift: 36, pitch: 1.4 },
  { z: -32, lift: 48, pitch: 1.15 },
  { z: 8, lift: 38, pitch: 0.5 },
  { z: 36, lift: 17, pitch: -0.08 },
];

const RUN_BOB = [-9, -13, -9, -2, -9, -13, -9, -2] as const;

export const WALK_CYCLE_TILES = 0.92;
export const RUN_CYCLE_TILES = 1.9;

function trailStaff(figure: Figure, lift: number): void {
  figure.wield(RIGHT, [-38, 128 + lift, 8], [0.06, 0.48, 0.87], [-0.6, -0.4, -1]);
}

export const runCycle = (grip: Grip): Animation =>
  cycle(RUN.length, 72, (figure, frame) => {
    const phase = (frame / RUN.length) * FULL_TURN;
    const lead = Math.cos(phase);
    const both = grip === 'heavy' || grip === 'rifle';
    const loose = both ? 0.4 : 1;
    figure.turn(JOINT.pelvis, turned(0.08, -0.2 * lead, 0.04 * Math.sin(phase)), [Math.round(1.4 * Math.sin(phase)), RUN_BOB[frame]!, 2]);
    figure.turn(JOINT.chest, turned(0.17, 0.42 * lead * loose, -0.04 * Math.sin(phase)));
    figure.turn(JOINT.head, turned(-0.19, -0.2 * lead * loose, 0));
    for (const side of SIDES) {
      const stride = RUN[side === LEFT ? frame : (frame + RUN.length / 2) % RUN.length]!;
      figure.step(side, [8, PIVOT.ankle[1] + stride.lift, PIVOT.ankle[2] + stride.z], 0.06, stride.pitch);
      const forward = -side * lead;
      figure.swing(side, 0.78 * forward - 0.12, 0.2, 1.35 + 0.25 * forward, 0.16);
    }
    const sway = Math.round(2 * Math.sin(phase * 2));
    if (grip === 'staff') trailStaff(figure, sway);
    else hold(figure, grip, true, sway);
  });

const GLANCE = [0, 0.2, 0.24, 0.04, -0.2, -0.16] as const;

export const idleCycle = (grip: Grip): Animation =>
  cycle(GLANCE.length, 620, (figure, frame) => {
    const breath = frame % 2;
    const wide = grip === 'heavy' ? 5 : grip === 'none' || grip === 'blade' ? 0 : 2;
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
  { id: ANIMATION.run, name: 'run', build: () => runCycle('none') },
  { id: ANIMATION.runHeavy, name: 'run (heavy weapon)', build: () => runCycle('heavy') },
  { id: ANIMATION.runRifle, name: 'run (rifle)', build: () => runCycle('rifle') },
  { id: ANIMATION.runStaff, name: 'run (staff)', build: () => runCycle('staff') },
  { id: ANIMATION.walkBlade, name: 'walk (blade)', build: () => walkCycle('blade') },
  { id: ANIMATION.runBlade, name: 'run (blade)', build: () => runCycle('blade') },
];
