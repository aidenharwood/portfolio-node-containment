import type { Physique } from '@containment/shared';
import { PART } from '../lowpoly/partMotion.ts';
import { COVERED } from '../lowpoly/wearing.ts';
import { byte, bytes, flag, list, maybe, nibbles, oneOf, real, record, row, text, whole, type Codec, type ValueOf } from './schema.ts';

const point = row(real, real, real);
export type Place = ValueOf<typeof point>;

const perPhysique = <T>(item: Codec<T>): Codec<Readonly<Record<Physique, T>>> => record({ male: item, female: item });

const GLOW = record({ centre: point, color: whole, size: real });
export type Glow = ValueOf<typeof GLOW>;

const LOOK = record({ base: whole, parts: list(PART), height: real, glow: maybe(GLOW) });
export type PropLook = ValueOf<typeof LOOK>;

const WEARABLE = record({ key: text, hides: list(oneOf(COVERED)), motif: maybe(text), form: maybe(text), slot: maybe(text), weapon: maybe(text), models: perPhysique(whole) });
export type Wearable = ValueOf<typeof WEARABLE>;

const CREATURE = record({
  name: text,
  model: whole,
  height: real,
  reach: real,
  airborne: flag,
  spirit: flag,
  accent: maybe(whole),
  muzzle: maybe(record({ joint: whole, at: point })),
  stride: real,
});
export type Creature = ValueOf<typeof CREATURE>;

export const TEXTURE_IMAGE = record({
  tilesPerRepeat: real,
  scroll: maybe(row(real, real)),
  ramp: list(row(byte, byte, byte)),
  levels: nibbles,
  heights: bytes,
});
export type TextureImage = ValueOf<typeof TEXTURE_IMAGE>;

const LETTER = record({ char: text, width: real, strokes: list(list(row(real, real))) });
export type Letter = ValueOf<typeof LETTER>;

export const CONFIG = {
  props: list(record({ name: text, looks: list(LOOK), variants: list(whole) })),
  creatures: list(CREATURE),
  wearables: list(WEARABLE),
  hands: record({ grip: perPhysique(point), tips: list(record({ weapon: maybe(text), at: perPhysique(point) })) }),
  font: record({ rise: real, gap: real, space: real, letters: list(LETTER) }),
} as const;
