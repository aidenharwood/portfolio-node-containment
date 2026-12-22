import { ModelBuilder } from '../kit/builder.ts';
import type { ModelData, Point } from '../../src/lowpoly/model.ts';
import type { Motion, Move } from '../../src/lowpoly/partMotion.ts';
import { measuresOf, type Measures } from './scale.ts';

export interface PropPart {
  readonly model: ModelData;
  readonly at: Point;
  readonly motion: Motion;
}

export interface Prop {
  readonly base: ModelData;
  readonly parts: readonly PropPart[];
  readonly measures: Measures;
}

export type PropDesign = (variant: number) => Prop;

export type Moving = (at: Point, motion: Motion, build: (b: ModelBuilder) => void) => void;

export const prop = (build: (b: ModelBuilder, moving: Moving, variant: number) => void): PropDesign => (variant) => {
  const base = new ModelBuilder();
  const parts: PropPart[] = [];
  build(base, (at, motion, shape) => {
    const b = new ModelBuilder();
    shape(b);
    parts.push({ model: b.build(), at, motion });
  }, variant);
  return { base: base.build(), parts, measures: measuresOf(base) };
};

export type Axis = 'x' | 'y' | 'z';

const moves = (...all: readonly Move[]): Motion => ({ shown: 'always', moves: all });

export const still = moves();
export const blink = (rate: number, phase = 0, above = 0): Motion => moves({ kind: 'blink', rate, phase, above });
export const buzz = (rate = 1): Motion => moves({ kind: 'buzz', rate });
export const turns = (rate: number, from: number, span = 0.5): Motion => moves({ kind: 'turns', rate, from, span });
export const spin = (rate: number, axis: Axis = 'y'): Motion => moves({ kind: 'spin', axis, rate });
export const sway = (axis: Axis, reach: number, rate: number, phase = 0): Motion => moves({ kind: 'sway', axis, reach, rate, phase });
export const drift = (axis: Axis, reach: number, rate: number, phase = 0): Motion => moves({ kind: 'drift', axis, reach, rate, phase });
export const pump = (axis: Axis, reach: number, rate: number): Motion => moves({ kind: 'pump', axis, reach, rate });
export const press = (axis: Axis, reach: number, rate: number): Motion => moves({ kind: 'press', axis, reach, rate });
export const rise = (reach: number, rate: number, phase = 0): Motion => moves({ kind: 'rise', reach, rate, phase });
export const flicker = (rate = 1): Motion => moves({ kind: 'flicker', rate });
export const breathe = (axis: Axis, reach: number, rate: number, spent: number): Motion => moves({ kind: 'breathe', axis, reach, rate, spent });
export const throb = (reach: number, rate: number): Motion => moves({ kind: 'throb', reach, rate });
export const wink = (rate: number, above: number, shut: number): Motion => moves({ kind: 'wink', rate, above, shut });
export const heartbeat = (rate: number): Motion => moves({ kind: 'heartbeat', rate });
export const glideIn = (axis: Axis, from: number, seconds: number): Motion => moves({ kind: 'glide', axis, from, seconds });
export const windUp = (axis: Axis, reach: number, seconds: number): Motion => moves({ kind: 'wind', axis, reach, seconds });
export const both = (...motions: readonly Motion[]): Motion => moves(...motions.flatMap((motion) => motion.moves));
export const unlessUsed = (motion: Motion = still): Motion => ({ ...motion, shown: 'unused' });
export const onceUsed = (motion: Motion = still): Motion => ({ ...motion, shown: 'used' });

export type Dice = (from: number, to: number) => number;

export function diceOf(seed: number): Dice {
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
  return (from, to) => {
    state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) >>> 0;
    state = (state + 0x6d2b79f5) >>> 0;
    const value = Math.imul(state ^ (state >>> 12), 0x297a2d39);
    return from + (((value ^ (value >>> 15)) >>> 0) / 0xffffffff) * (to - from);
  };
}

export const pick = <T>(dice: Dice, options: readonly T[]): T => options[Math.min(options.length - 1, Math.floor(dice(0, options.length)))]!;
