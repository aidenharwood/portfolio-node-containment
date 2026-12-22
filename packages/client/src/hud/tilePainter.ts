import type { TileKindId, TileLayout, TilePoint } from '@containment/shared';
import { heightShade, shadeHex } from './heightShade.ts';

type Rgb = readonly [number, number, number];

const COLORS = new Map<string, Rgb>();

function rgbOf(hex: string): Rgb {
  const known = COLORS.get(hex);
  if (known) return known;
  const value = Number.parseInt(hex.slice(1), 16);
  const rgb: Rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  COLORS.set(hex, rgb);
  return rgb;
}

export function paintTiles(layout: TileLayout, pixels: Uint8ClampedArray, colorOf: (kind: TileKindId, point: TilePoint) => string, strength = 1): void {
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const point = { x, y };
      const kind = layout.tileAt(point);
      if (kind === 'void') continue;
      const [red, green, blue] = rgbOf(shadeHex(colorOf(kind, point), heightShade(layout, x, y)));
      const at = (y * layout.width + x) * 4;
      pixels[at] = red;
      pixels[at + 1] = green;
      pixels[at + 2] = blue;
      pixels[at + 3] = Math.round(255 * strength);
    }
  }
}
