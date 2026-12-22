import type { Facing } from '../../packages/shared/src/world/geometry.ts';

export type Stance = 'backed' | 'seat' | 'free';

export interface Piece {
  readonly object: string;
  readonly stance: Stance;
  readonly facing?: Facing;
  readonly surface?: true;
}

const backed = (object: string): Piece => ({ object, stance: 'backed' });
const free = (object: string): Piece => ({ object, stance: 'free' });
const seat = (object: string): Piece => ({ object, stance: 'seat' });
const surface = (object: string): Piece => ({ object, stance: 'free', surface: true });

export const FURNITURE: Readonly<Record<string, Piece>> = {
  a: backed('arcade-cabinet'),
  b: backed('bed'),
  c: seat('chair'),
  d: surface('desk'),
  e: backed('w1-oven'),
  f: backed('filing-cabinet'),
  g: free('overgrown-planter'),
  h: free('washing-line'),
  i: free('candle-stand'),
  j: free('trash-bags'),
  k: surface('counter'),
  l: surface('lab-bench'),
  m: surface('map-table'),
  n: backed('notice-board'),
  o: seat('bar-stool'),
  p: free('pot-plant'),
  q: backed('security-camera'),
  r: backed('radio-set'),
  s: backed('shelving'),
  t: surface('table'),
  u: free('burn-barrel'),
  v: backed('vending-machine'),
  w: backed('washer'),
  x: free('crate-stack'),
  y: backed('parcel-shelf'),
  z: backed('sofa'),
  A: backed('weapon-rack'),
  E: backed('bread-oven'),
  F: backed('bread-rack'),
  G: free('w1-culture'),
  I: backed('storage-locker'),
  J: free('barricade'),
  M: free('w1-rack'),
  N: backed('bar-back'),
  O: free('litter-bin'),
  P: free('utility-pole'),
  R: backed('ac-unit'),
  T: free('server-rack'),
  U: backed('wall-vent'),
  V: backed('cable-run'),
  X: free('cable-drum'),
  Y: free('fl-bike'),
  Z: backed('street-bench'),
};
