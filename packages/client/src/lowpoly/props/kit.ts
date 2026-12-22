import type { Object3D } from 'three';
import { ModelBuilder, type Point } from '../builder.ts';
import type { ModelData } from '../model.ts';
import { measuresOf, type Measures } from './scale.ts';

export type PropMotion = (part: Object3D, time: number, seed: number, used?: boolean) => void;

export interface PropPart {
  readonly model: ModelData;
  readonly at: Point;
  readonly animate: PropMotion;
}

export interface Prop {
  readonly base: ModelData;
  readonly parts: readonly PropPart[];
  readonly measures: Measures;
}

export type PropDesign = (variant: number) => Prop;

export type Moving = (at: Point, motion: PropMotion, build: (b: ModelBuilder) => void) => void;

export const prop = (build: (b: ModelBuilder, moving: Moving, variant: number) => void): PropDesign => (variant) => {
  const base = new ModelBuilder();
  const parts: PropPart[] = [];
  build(base, (at, motion, shape) => {
    const b = new ModelBuilder();
    shape(b);
    parts.push({
      model: b.build(),
      at,
      animate: (part, time, seed, used) => {
        part.position.set(at[0], at[1], at[2]);
        motion(part, time, seed, used);
      },
    });
  }, variant);
  return { base: base.build(), parts, measures: measuresOf(base) };
};

export type Axis = 'x' | 'y' | 'z';

export const still: PropMotion = () => undefined;
export const blink = (rate: number, phase = 0, above = 0): PropMotion => (part, time, seed) => {
  part.visible = Math.sin(time * rate + seed + phase) > above;
};
export const spin = (rate: number, axis: Axis = 'y'): PropMotion => (part, time, seed) => {
  part.rotation[axis] = time * rate + seed;
};
export const sway = (axis: Axis, reach: number, rate: number, phase = 0): PropMotion => (part, time, seed) => {
  part.rotation[axis] = Math.sin(time * rate + seed + phase) * reach;
};
export const slide = (axis: Axis, reach: number, rate: number, phase = 0): PropMotion => (part, time, seed) => {
  part.position[axis] += Math.sin(time * rate + seed + phase) * reach;
};
export const pump = (axis: Axis, reach: number, rate: number): PropMotion => (part, time, seed) => {
  part.position[axis] += Math.abs(Math.sin(time * rate + seed)) * reach;
};
export const rise = (reach: number, rate: number, phase = 0): PropMotion => (part, time, seed) => {
  const share = (((time * rate + phase + seed * 0.37) % 1) + 1) % 1;
  part.position.y += share * reach;
  part.scale.setScalar(0.35 + Math.sin(share * Math.PI) * 0.85);
};
export const flicker = (rate = 1): PropMotion => (part, time, seed) => {
  const wave = Math.sin(time * 11 * rate + seed) + Math.sin(time * 17.3 * rate + seed * 2.1);
  part.scale.set(1 + wave * 0.04, 1 + wave * 0.09, 1 - wave * 0.04);
};
export const buzz = (rate = 1): PropMotion => (part, time, seed) => {
  const wave = Math.sin(time * 2.3 * rate + seed * 1.7) + Math.sin(time * 5.9 * rate + seed * 3.1);
  part.visible = wave < 1.7 || Math.sin(time * 47) > 0;
};
export const turns = (rate: number, from: number, span = 0.5): PropMotion => (part, time, seed) => {
  const share = (((time * rate + seed * 0.29) % 1) + 1) % 1;
  part.visible = share >= from && share < from + span;
};
export const both = (...motions: readonly PropMotion[]): PropMotion => (part, time, seed, used) => {
  for (const motion of motions) motion(part, time, seed, used);
};
export const unlessUsed = (motion: PropMotion = still): PropMotion => (part, time, seed, used) => {
  part.visible = !used;
  if (!used) motion(part, time, seed, used);
};
export const onceUsed = (motion: PropMotion = still): PropMotion => (part, time, seed, used) => {
  part.visible = Boolean(used);
  if (used) motion(part, time, seed, used);
};

export const uponUse = (seconds: number, motion: (part: Object3D, share: number, time: number) => void): PropMotion => (part, time, _seed, used) => {
  if (!used) part.userData.since = time;
  motion(part, used ? Math.min(1, (time - Number(part.userData.since ?? -Infinity)) / seconds) : 0, time);
};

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
