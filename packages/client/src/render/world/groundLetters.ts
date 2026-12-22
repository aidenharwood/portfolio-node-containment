import { lettersOf, scriptWidth } from '../../lowpoly/signage.ts';
import type { GroundSheets, Paint, Spot } from './surfaceSheet.ts';

const RISE = 6;

export function letter(sheets: GroundSheets, text: string, x: number, z: number, size: number, paint: Paint, lift = 1, weight = 0.16): void {
  const scale = size / RISE;
  let pen = x - scriptWidth(text, size) / 2;
  for (const { strokes, advance } of lettersOf(text)) {
    for (const stroke of strokes) sheets.line(stroke.map(([sx, sy]): Spot => [pen + sx * scale, z + size / 2 - sy * scale]), size * weight, paint, lift);
    pen += advance * scale;
  }
}
