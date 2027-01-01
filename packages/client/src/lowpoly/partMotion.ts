import type { Object3D } from 'three';
import { kinds, list, oneOf, real, record, row, whole, type ValueOf } from '../cache/schema.ts';
import { neonMoves } from './neonBeat.ts';

export const AXES = ['x', 'y', 'z'] as const;
const axis = oneOf(AXES);

export const MOVE = kinds({
  blink: { rate: real, phase: real, above: real },
  buzz: { rate: real },
  turns: { rate: real, from: real, span: real },
  spin: { axis, rate: real },
  sway: { axis, reach: real, rate: real, phase: real },
  drift: { axis, reach: real, rate: real, phase: real },
  pump: { axis, reach: real, rate: real },
  press: { axis, reach: real, rate: real },
  rise: { reach: real, rate: real, phase: real },
  flicker: { rate: real },
  breathe: { axis, reach: real, rate: real, spent: real },
  throb: { reach: real, rate: real },
  wink: { rate: real, above: real, shut: real },
  heartbeat: { rate: real },
  glide: { axis, from: real, seconds: real },
  wind: { axis, reach: real, seconds: real },
});

export type Move = ValueOf<typeof MOVE>;

export const SHOWN = ['always', 'unused', 'used'] as const;

export const MOTION = record({ shown: oneOf(SHOWN), moves: list(MOVE) });
export type Motion = ValueOf<typeof MOTION>;

export const PART = record({ model: whole, at: row(real, real, real), motion: MOTION });
export type Part = ValueOf<typeof PART>;

type Mover<K extends Move['kind']> = (part: Object3D, move: Extract<Move, { readonly kind: K }>, time: number, seed: number, used: boolean) => void;

const fraction = (value: number): number => value - Math.floor(value);
const PRESS_SHARPNESS = 6;
const FALLING_SHUT = 47;

const settled = (part: Object3D, seconds: number, time: number, used: boolean): number =>
  used ? Math.min(1, (time - Number(part.userData.unusedAt ?? -Infinity)) / seconds) : 0;

const MOVERS: { readonly [K in Move['kind']]: Mover<K> } = {
  blink: (part, { rate, phase, above }, time, seed) => {
    part.visible = Math.sin(time * rate + seed + phase) > above;
  },
  buzz: (part, { rate }, time, seed) => {
    if (!neonMoves()) return;
    const wave = Math.sin(time * 2.3 * rate + seed * 1.7) + Math.sin(time * 5.9 * rate + seed * 3.1);
    part.visible = wave < 1.7 || Math.sin(time * FALLING_SHUT) > 0;
  },
  turns: (part, { rate, from, span }, time, seed) => {
    const share = fraction(time * rate + seed * 0.29);
    part.visible = share >= from && share < from + span;
  },
  spin: (part, move, time, seed) => {
    part.rotation[move.axis] = time * move.rate + seed;
  },
  sway: (part, move, time, seed) => {
    part.rotation[move.axis] = Math.sin(time * move.rate + seed + move.phase) * move.reach;
  },
  drift: (part, move, time, seed) => {
    part.position[move.axis] += Math.sin(time * move.rate + seed + move.phase) * move.reach;
  },
  pump: (part, move, time, seed) => {
    part.position[move.axis] += Math.abs(Math.sin(time * move.rate + seed)) * move.reach;
  },
  press: (part, move, time, seed) => {
    part.position[move.axis] += Math.max(0, Math.sin(time * move.rate + seed)) ** PRESS_SHARPNESS * move.reach;
  },
  rise: (part, { reach, rate, phase }, time, seed) => {
    const share = fraction(time * rate + phase + seed * 0.37);
    part.position.y += share * reach;
    part.scale.setScalar(0.35 + Math.sin(share * Math.PI) * 0.85);
  },
  flicker: (part, { rate }, time, seed) => {
    const wave = Math.sin(time * 11 * rate + seed) + Math.sin(time * 17.3 * rate + seed * 2.1);
    part.scale.set(1 + wave * 0.04, 1 + wave * 0.09, 1 - wave * 0.04);
  },
  breathe: (part, move, time, seed, used) => {
    part.scale[move.axis] = used ? move.spent : 1 + Math.sin(time * move.rate + seed) * move.reach;
  },
  throb: (part, { reach, rate }, time, seed) => {
    part.scale.setScalar(1 + Math.max(0, Math.sin(time * rate + seed)) * reach);
  },
  wink: (part, { rate, above, shut }, time, seed) => {
    part.scale.y = Math.sin(time * rate + seed) > above ? shut : 1;
  },
  heartbeat: (part, { rate }, time, seed) => {
    const beat = fraction(time * rate + seed);
    part.rotation.z = 0.5 - 0.7 * Math.exp(-((beat - 0.12) ** 2) * 160) - 0.35 * Math.exp(-((beat - 0.34) ** 2) * 160);
  },
  glide: (part, move, time, _seed, used) => {
    const left = 1 - settled(part, move.seconds, time, used);
    part.position[move.axis] += move.from * left * left;
  },
  wind: (part, move, time, _seed, used) => {
    const share = settled(part, move.seconds, time, used);
    part.rotation[move.axis] = move.reach * share * share * (3 - 2 * share);
  },
};

export function playPart({ at, motion }: Pick<Part, 'at' | 'motion'>, part: Object3D, time: number, seed: number, used = false): void {
  if (!used) part.userData.unusedAt = time;
  part.visible = motion.shown === 'always' || (motion.shown === 'used') === used;
  if (!part.visible) return;
  part.position.set(at[0], at[1], at[2]);
  for (const move of motion.moves) (MOVERS[move.kind] as Mover<typeof move.kind>)(part, move as never, time, seed, used);
}

export interface Leeway {
  readonly travel: number;
  readonly growth: number;
}

const RISE_GROWTH = 1.2;
const FLICKER_GROWTH = 1.18;

export function leewayOf({ moves }: Motion): Leeway {
  let travel = 0;
  let growth = 1;
  for (const move of moves) {
    if (move.kind === 'drift' || move.kind === 'pump' || move.kind === 'press' || move.kind === 'rise') travel += Math.abs(move.reach);
    if (move.kind === 'glide') travel += Math.abs(move.from);
    if (move.kind === 'rise') growth *= RISE_GROWTH;
    if (move.kind === 'flicker') growth *= FLICKER_GROWTH;
    if (move.kind === 'throb') growth *= 1 + Math.max(0, move.reach);
    if (move.kind === 'breathe') growth *= Math.max(1 + Math.abs(move.reach), Math.abs(move.spent));
  }
  return { travel, growth };
}
