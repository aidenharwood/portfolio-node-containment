import { spaced } from '../../lowpoly/lettering.ts';
import { library } from '../../cache/library.ts';
import type { GroundSheets, Paint, Spot } from './surfaceSheet.ts';

export function letter(sheets: GroundSheets, text: string, x: number, z: number, size: number, paint: Paint, lift = 1, weight = 0.16): void {
  const scale = size / library().font.rise;
  const { letters, width } = spaced(text, size);
  const left = x - width / 2;
  for (const { letter: drawn, at } of letters) {
    for (const stroke of drawn?.strokes ?? []) sheets.line(stroke.map(([sx, sy]): Spot => [left + at + sx * scale, z + size / 2 - sy * scale]), size * weight, paint, lift);
  }
}
