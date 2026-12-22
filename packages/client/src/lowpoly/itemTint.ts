import { colourOf, packColour, shade } from './colour.ts';
import type { ColourSwaps } from './gearColours.ts';

export interface TintSlots {
  readonly face: number;
  readonly top: number;
  readonly under: number;
  readonly side: number;
}

const RESERVED_SATURATION = 1;
const RESERVED_LIGHTNESS = 1;
const reserved = (index: number): number => packColour(index / 8 + 1 / 16, RESERVED_SATURATION, RESERVED_LIGHTNESS);

export const ITEM_SLOTS: { readonly body: TintSlots; readonly trim: TintSlots } = {
  body: { face: reserved(0), top: reserved(1), under: reserved(2), side: reserved(3) },
  trim: { face: reserved(4), top: reserved(5), under: reserved(6), side: reserved(7) },
};

function shades(slots: TintSlots, hex: string): ColourSwaps {
  const colour = colourOf(hex);
  return [[slots.face, colour], [slots.top, shade(colour, 0.07)], [slots.under, shade(colour, -0.11)], [slots.side, shade(colour, -0.06)]];
}

export const itemSwaps = (primary: string, secondary: string): ColourSwaps => [...shades(ITEM_SLOTS.body, primary), ...shades(ITEM_SLOTS.trim, secondary)];
