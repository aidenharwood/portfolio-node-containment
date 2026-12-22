import { PART } from '../lowpoly/partMotion.ts';
import { list, maybe, real, record, row, text, whole, type ValueOf } from './schema.ts';

const point = row(real, real, real);

export const GLOW = record({ centre: point, color: whole, size: real });
export type Glow = ValueOf<typeof GLOW>;

const LOOK = record({ base: whole, parts: list(PART), height: real, glow: maybe(GLOW) });
export type PropLook = ValueOf<typeof LOOK>;

export const PROPS = list(record({ name: text, looks: list(LOOK), variants: list(whole) }));
