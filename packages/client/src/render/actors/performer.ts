import type { WeaponKind } from '@containment/shared';
import { JOINT } from '../../lowpoly/frame.ts';
import { HUMANOID } from '../../lowpoly/figure.ts';
import { attackAnimation, deathAnimation, FAMILY_OF, readyCycle, workAnimation, workCycle, type Family } from '../../lowpoly/motions.ts';
import { addShift, addTurn, clipOf, mixPose, Pose, sampleClip, type Clip } from '../../lowpoly/pose.ts';
import { idleCycle, RUN_CYCLE_TILES, runCycle, WALK_CYCLE_TILES, walkCycle, type Grip } from '../../lowpoly/stance.ts';
import { motionFor, type PoseMotion } from '../../state/attackTiming.ts';
import { swingCurve } from './entityRig.ts';

const GRIP_OF: Readonly<Record<Family, Grip>> = { none: 'none', light: 'none', pistol: 'none', focus: 'none', rifle: 'rifle', heavy: 'heavy', staff: 'staff' };
const FADE = { attack: 0.06, work: 0.12, move: 0.12, idle: 0.2, ready: 0.16, stoop: 0.14, death: 0.05 } as const;
const READY_SECONDS = 3.5;
const STOOP_SECONDS = 1.3;
const WALK_PACE = 1.5;
const RUN_PACE = 2.5;
const PACE_EASE = 9;
const LONGEST_STEP = 0.25;

const UPPER = new Float32Array(HUMANOID.joints.length);
for (const joint of [JOINT.chest, JOINT.head, JOINT.upperArmL, JOINT.forearmL, JOINT.handL, JOINT.upperArmR, JOINT.forearmR, JOINT.handR, JOINT.drape]) UPPER[joint] = 1;

const clips = new Map<string, Clip>();

function clip(key: string, build: () => Parameters<typeof clipOf>[0]): Clip {
  let found = clips.get(key);
  if (!found) clips.set(key, (found = clipOf(build(), HUMANOID)));
  return found;
}

export const gripOfWeapon = (weapon: WeaponKind | null): Grip => (weapon === 'blade' ? 'blade' : GRIP_OF[FAMILY_OF[weapon ?? 'unarmed']]);

export const idleClip = (grip: Grip): Clip => clip(`idle ${grip}`, () => idleCycle(grip));

export interface Cue {
  readonly time: number;
  readonly moving: boolean;
  readonly travelled: number;
  readonly attackProgress: number | null;
  readonly attackMotion: PoseMotion | null;
  readonly hurtProgress: number | null;
  readonly dying: number;
}

type Mode = keyof typeof FADE;

const smooth = (share: number): number => share * share * (3 - 2 * share);
const clamp = (value: number): number => Math.min(1, Math.max(0, value));

export class Performer {
  readonly shown = new Pose(HUMANOID.joints.length);
  private readonly target = new Pose(HUMANOID.joints.length);
  private readonly legs = new Pose(HUMANOID.joints.length);
  private readonly before = new Pose(HUMANOID.joints.length);
  private readonly settled = new Pose(HUMANOID.joints.length);
  private weapon: WeaponKind | null = null;
  private mode: Mode | null = null;
  private changedAt = -Infinity;
  private lastTime: number | null = null;
  private lastAttack: number | null = null;
  private foughtAt = -Infinity;
  private workedAt = -Infinity;
  private pace = 0;
  private stride = 0;

  arm(weapon: WeaponKind | null): void {
    this.weapon = weapon;
    this.mode = null;
  }

  get working(): boolean {
    return this.mode === 'work' || this.mode === 'stoop';
  }

  perform(cue: Cue): Pose {
    const elapsed = this.lastTime === null ? 0 : Math.max(0, cue.time - this.lastTime);
    this.lastTime = cue.time;
    this.advanceStride(cue, elapsed);
    const mode = this.modeFor(cue);
    const restarted = cue.attackProgress !== null && this.lastAttack !== null && cue.attackProgress < this.lastAttack;
    this.lastAttack = cue.attackProgress;
    if (mode !== this.mode || restarted) {
      this.before.copy(this.settled);
      this.changedAt = this.mode === null ? -Infinity : cue.time;
      this.mode = mode;
    }
    this.aim(mode, cue);
    mixPose(this.settled, this.before, this.target, smooth(clamp((cue.time - this.changedAt) / FADE[mode])));
    this.shown.copy(this.settled);
    this.flinch(cue);
    this.sway(cue);
    return this.shown;
  }

  private advanceStride(cue: Cue, elapsed: number): void {
    const travelled = cue.travelled >= 0 && cue.travelled < 1 ? cue.travelled : 0;
    const pace = elapsed > 0 && elapsed < LONGEST_STEP ? travelled / elapsed : this.pace;
    this.pace = cue.moving ? (this.pace === 0 ? pace : this.pace + (pace - this.pace) * Math.min(1, elapsed * PACE_EASE)) : 0;
    const cycle = WALK_CYCLE_TILES + (RUN_CYCLE_TILES - WALK_CYCLE_TILES) * this.running;
    this.stride = (this.stride + travelled / cycle) % 1;
  }

  private get running(): number {
    return smooth(clamp((this.pace - WALK_PACE) / (RUN_PACE - WALK_PACE)));
  }

  private modeFor(cue: Cue): Mode {
    if (cue.dying > 0) return 'death';
    if (cue.attackProgress !== null && cue.attackMotion === 'work') {
      this.workedAt = cue.time;
      return 'work';
    }
    if (cue.attackProgress !== null) {
      this.foughtAt = cue.time;
      return 'attack';
    }
    if (cue.moving) {
      this.workedAt = -Infinity;
      return 'move';
    }
    if (cue.time - this.workedAt < STOOP_SECONDS && this.family !== 'heavy') return 'stoop';
    return cue.time - this.foughtAt < READY_SECONDS ? 'ready' : 'idle';
  }

  private get family(): Family {
    return FAMILY_OF[this.weapon ?? 'unarmed'];
  }

  private aim(mode: Mode, cue: Cue): void {
    const { family } = this;
    const [grip, millis] = [gripOfWeapon(this.weapon), cue.time * 1000];
    switch (mode) {
      case 'death':
        sampleClip(clip('death', deathAnimation), cue.dying * 1000, this.target);
        return;
      case 'work':
        sampleClip(clip(`work ${family === 'heavy'}`, () => workAnimation(family === 'heavy')), clamp(cue.attackProgress ?? 0) * 1000, this.target);
        return;
      case 'stoop':
        sampleClip(clip('stoop', workCycle), millis, this.target);
        return;
      case 'ready':
        sampleClip(clip(`ready ${family}`, () => readyCycle(family)), millis, this.target);
        return;
      case 'idle':
        sampleClip(idleClip(grip), millis, this.target);
        return;
      case 'move':
        this.travel(grip, this.target);
        return;
      case 'attack': {
        const motion = cue.attackMotion === null || cue.attackMotion === 'work' ? motionFor(this.weapon) : cue.attackMotion;
        const swing = clip(`attack ${motion}`, () => attackAnimation(motion));
        sampleClip(swing, clamp(cue.attackProgress ?? 0) * swing.length, this.target);
        if (!cue.moving) return;
        this.travel(grip, this.legs);
        mixPose(this.target, this.legs, this.target, UPPER);
      }
    }
  }

  private readonly walking = new Pose(HUMANOID.joints.length);

  private travel(grip: Grip, into: Pose): void {
    const running = this.running;
    const run = clip(`run ${grip}`, () => runCycle(grip));
    const walk = clip(`walk ${grip}`, () => walkCycle(grip));
    if (running > 0) sampleClip(run, this.stride * run.length, into);
    if (running >= 1) return;
    sampleClip(walk, this.stride * walk.length, this.walking);
    if (running <= 0) into.copy(this.walking);
    else mixPose(into, this.walking, into, running);
  }

  private flinch({ hurtProgress, dying }: Cue): void {
    const jolt = dying > 0 ? 0 : swingCurve(hurtProgress);
    if (jolt === 0) return;
    addTurn(this.shown, JOINT.chest, -0.24 * jolt, 0.12 * jolt, 0);
    addTurn(this.shown, JOINT.head, 0.26 * jolt, -0.1 * jolt, 0.05 * jolt);
    addShift(this.shown, JOINT.pelvis, 0, -3 * jolt, -4 * jolt);
  }

  private sway({ time, dying }: Cue): void {
    const wind = 0.02 * Math.sin(time * 1.7);
    const trail = Math.min(1, this.pace / RUN_PACE);
    const lift = trail * (0.3 + 0.07 * Math.sin(this.stride * Math.PI * 4));
    addTurn(this.shown, JOINT.drape, (0.04 + wind + lift) * (1 - dying), 0, trail * 0.04 * Math.sin(this.stride * Math.PI * 2));
  }
}
