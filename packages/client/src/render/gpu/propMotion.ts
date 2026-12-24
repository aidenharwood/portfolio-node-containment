import { Fn, If, float, vec3 } from 'three/tsl';
import { AXES, SHOWN, type Move, type Motion } from '../../lowpoly/partMotion.ts';
import { field } from './fieldNodes.ts';
import type { Bool, Float, Vec3, Vec4 } from './nodes.ts';

const KINDS = ['blink', 'buzz', 'turns', 'spin', 'sway', 'drift', 'pump', 'press', 'rise', 'flicker', 'breathe', 'throb', 'wink', 'heartbeat', 'glide', 'wind'] as const satisfies readonly Move['kind'][];
const PRESS_SHARPNESS = 6;
const FALLING_SHUT = 47;
export const MOVE_FLOATS = 8;

function valuesOf(move: Move): readonly number[] {
  switch (move.kind) {
    case 'blink': return [move.rate, move.phase, move.above];
    case 'buzz': case 'flicker': case 'heartbeat': return [move.rate];
    case 'turns': return [move.rate, move.from, move.span];
    case 'spin': return [move.rate];
    case 'sway': case 'drift': return [move.reach, move.rate, move.phase];
    case 'pump': case 'press': return [move.reach, move.rate];
    case 'rise': return [move.reach, move.rate, move.phase];
    case 'breathe': return [move.reach, move.rate, move.spent];
    case 'throb': return [move.reach, move.rate];
    case 'wink': return [move.rate, move.above, move.shut];
    case 'glide': return [move.from, move.seconds];
    case 'wind': return [move.reach, move.seconds];
  }
}

export function packMove(move: Move): number[] {
  const values = valuesOf(move);
  const axis = 'axis' in move ? AXES.indexOf(move.axis) : 0;
  return [KINDS.indexOf(move.kind), axis, values[0] ?? 0, values[1] ?? 0, values[2] ?? 0, 0, 0, 0];
}

export const shownCode = (motion: Motion): number => SHOWN.indexOf(motion.shown);

export interface PartPose {
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly scale: Vec3;
  readonly shown: Float;
}

const alongAxis = Fn(([axis, amount]: [Float, Float]) => {
  const on = (index: number): Float => axis.sub(index).abs().lessThan(0.5).select(amount, float(0));
  return vec3(on(0), on(1), on(2));
}, { axis: 'float', amount: 'float', return: 'vec3' });

const bell = (value: Float): Float => value.mul(value).mul(-160).exp();

export function playMove(pose: PartPose, first: Vec4, second: Vec4, time: Float, seed: Float, used: Bool, sinceUsed: Float): void {
  const [kind, axis, a, b, c] = [first.x, first.y, first.z, first.w, second.x];
  const { position, rotation, scale, shown } = pose;
  const hideUnless = (kept: Bool): void => {
    shown.assign(kept.select(shown, float(0)));
  };
  const turnTo = (angle: Float): void => {
    rotation.assign(rotation.mul(alongAxis(axis, float(1)).oneMinus()).add(alongAxis(axis, angle)));
  };
  const stretch = (amount: Float): void => {
    scale.assign(scale.mul(alongAxis(axis, float(1)).oneMinus()).add(alongAxis(axis, amount)));
  };
  const settled = (seconds: Float): Float => used.select(sinceUsed.div(seconds).min(1), float(0));
  const MOVES: Readonly<Record<Move['kind'], () => void>> = {
    blink: () => hideUnless(time.mul(a).add(seed).add(b).sin().greaterThan(c)),
    buzz: () => {
      const wave = time.mul(a).mul(2.3).add(seed.mul(1.7)).sin().add(time.mul(a).mul(5.9).add(seed.mul(3.1)).sin());
      hideUnless(field.neonMoves.lessThan(0.5).or(wave.lessThan(1.7)).or(time.mul(FALLING_SHUT).sin().greaterThan(0)));
    },
    turns: () => {
      const share = time.mul(a).add(seed.mul(0.29)).fract().toVar();
      hideUnless(share.greaterThanEqual(b).and(share.lessThan(b.add(c))));
    },
    spin: () => turnTo(time.mul(a).add(seed)),
    sway: () => turnTo(time.mul(b).add(seed).add(c).sin().mul(a)),
    drift: () => {
      position.addAssign(alongAxis(axis, time.mul(b).add(seed).add(c).sin().mul(a)));
    },
    pump: () => {
      position.addAssign(alongAxis(axis, time.mul(b).add(seed).sin().abs().mul(a)));
    },
    press: () => {
      position.addAssign(alongAxis(axis, time.mul(b).add(seed).sin().max(0).pow(PRESS_SHARPNESS).mul(a)));
    },
    rise: () => {
      const share = time.mul(b).add(c).add(seed.mul(0.37)).fract().toVar();
      position.addAssign(vec3(0, share.mul(a), 0));
      scale.assign(vec3(share.mul(Math.PI).sin().mul(0.85).add(0.35)));
    },
    flicker: () => {
      const wave = time.mul(a).mul(11).add(seed).sin().add(time.mul(a).mul(17.3).add(seed.mul(2.1)).sin()).toVar();
      scale.assign(vec3(wave.mul(0.04).add(1), wave.mul(0.09).add(1), wave.mul(-0.04).add(1)));
    },
    breathe: () => stretch(used.select(c, time.mul(b).add(seed).sin().mul(a).add(1))),
    throb: () => {
      scale.assign(vec3(time.mul(b).add(seed).sin().max(0).mul(a).add(1)));
    },
    wink: () => {
      scale.assign(vec3(scale.x, time.mul(a).add(seed).sin().greaterThan(b).select(c, float(1)), scale.z));
    },
    heartbeat: () => {
      const beat = time.mul(a).add(seed).fract().toVar();
      rotation.assign(vec3(rotation.x, rotation.y, float(0.5).sub(bell(beat.sub(0.12)).mul(0.7)).sub(bell(beat.sub(0.34)).mul(0.35))));
    },
    glide: () => {
      const left = settled(b).oneMinus().toVar();
      position.addAssign(alongAxis(axis, left.mul(left).mul(a)));
    },
    wind: () => {
      const share = settled(b).toVar();
      turnTo(share.mul(share).mul(share.mul(-2).add(3)).mul(a));
    },
  };
  KINDS.forEach((name, index) => {
    If(kind.sub(index).abs().lessThan(0.5), MOVES[name]);
  });
}
