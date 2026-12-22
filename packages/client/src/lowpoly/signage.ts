import type { ModelBuilder, Paint } from './builder.ts';
import { ribbon, type Outline, type Panel } from './hardware.ts';

type Stroke = Outline;

const LOOP: Stroke = [[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]];
const BOWL: Stroke = [[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]];

const STROKES: Readonly<Record<string, readonly Stroke[]>> = {
  A: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]], [[0, 2.6], [4, 2.6]]],
  B: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 4], [3, 3.1], [4, 2.2], [4, 1], [3, 0], [0, 0]], [[0, 3.1], [3, 3.1]]],
  C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
  D: [[[0, 0], [0, 6], [2.6, 6], [4, 4.6], [4, 1.4], [2.6, 0], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3.2, 3]]],
  F: [[[0, 0], [0, 6], [4, 6]], [[0, 3], [3.2, 3]]],
  G: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.8], [2, 2.8]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[0, 0], [0, 6]]],
  J: [[[0, 1.4], [1, 0], [3, 0], [4, 1], [4, 6]]],
  K: [[[0, 0], [0, 6]], [[4, 6], [1.2, 3], [4, 0]], [[0, 3], [1.2, 3]]],
  L: [[[0, 6], [0, 0], [3.8, 0]]],
  M: [[[0, 0], [0, 6], [2.5, 2.6], [5, 6], [5, 0]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  O: [LOOP],
  P: [BOWL],
  Q: [LOOP, [[2.2, 1.8], [4.2, -0.2]]],
  R: [BOWL, [[2, 3], [4, 0]]],
  S: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2.1], [3, 3], [1, 3], [0, 3.9], [0, 5], [1, 6], [3, 6], [4, 5]]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  U: [[[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]],
  V: [[[0, 6], [0, 3], [2, 0], [4, 3], [4, 6]]],
  W: [[[0, 6], [0, 0], [2.5, 3.4], [5, 0], [5, 6]]],
  X: [[[0, 0], [4, 6]], [[0, 6], [4, 0]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  Z: [[[0, 6], [4, 6], [0, 0], [4, 0]]],
  '0': [LOOP],
  '1': [[[0, 4.8], [1.2, 6], [1.2, 0]]],
  '2': [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [0, 0], [4, 0]]],
  '3': [[[0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3.1], [4, 2.2], [4, 1], [3, 0], [1, 0], [0, 1]], [[1.4, 3.1], [3, 3.1]]],
  '4': [[[3, 0], [3, 6], [0, 2], [4.2, 2]]],
  '5': [[[4, 6], [0, 6], [0, 3.2], [3, 3.2], [4, 2.2], [4, 1], [3, 0], [0, 0]]],
  '6': [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.2], [3, 3.2], [0, 3.2]]],
  '7': [[[0, 6], [4, 6], [4, 5], [1.4, 0]]],
  '8': [[[1, 3.1], [0, 2.2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.2], [3, 3.1], [1, 3.1], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3.1]]],
  '9': [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 3.8], [1, 2.8], [4, 2.8]]],
  '-': [[[0.4, 3], [3.4, 3]]],
  '/': [[[0, 0], [3, 6]]],
};

const RISE = 6;
const GAP = 1.9;
const SPACE = 2.4;

const widthOf = (strokes: readonly Stroke[]): number => Math.max(0, ...strokes.flatMap((stroke) => stroke.map(([x]) => x)));

export interface ScriptOptions {
  readonly x?: number;
  readonly y?: number;
  readonly size: number;
  readonly weight?: number;
  readonly stacked?: boolean;
  readonly lift?: number;
  readonly depth?: number;
  readonly side?: Paint;
}

export function scriptWidth(text: string, size: number): number {
  const advance = [...text].reduce((total, letter) => total + (letter === ' ' ? SPACE : widthOf(strokesOf(letter)) + GAP), 0);
  return ((advance - GAP) * size) / RISE;
}

export const fitted = (text: string, wide: number, tall: number): number => Math.min(tall, wide / scriptWidth(text, 1));

function strokesOf(letter: string): readonly Stroke[] {
  const strokes = STROKES[letter];
  if (!strokes) throw new Error(`no lettering for ${letter}`);
  return strokes;
}

export interface Letter {
  readonly strokes: readonly Outline[];
  readonly advance: number;
}

export const lettersOf = (text: string): readonly Letter[] =>
  [...text].map((letter) => (letter === ' ' ? { strokes: [], advance: SPACE } : { strokes: strokesOf(letter), advance: widthOf(strokesOf(letter)) + GAP }));

export function script(b: ModelBuilder, panel: Panel, text: string, options: ScriptOptions, paint: Paint): void {
  const { x = 0, y = 0, size, weight = size * 0.17, stacked = false, lift = 0, depth = 0, side } = options;
  const scale = size / RISE;
  const letters = [...text];
  const pitch = size * 1.32;
  let cursor = x - scriptWidth(text, size) / 2;
  letters.forEach((letter, index) => {
    if (letter === ' ') {
      cursor += SPACE * scale;
      return;
    }
    const strokes = strokesOf(letter);
    const wide = widthOf(strokes) * scale;
    const left = stacked ? x - wide / 2 : cursor;
    const foot = stacked ? y + ((letters.length - 1) / 2 - index) * pitch - size / 2 : y - size / 2;
    for (const stroke of strokes) {
      const closed = stroke.length > 3 && stroke[0]![0] === stroke.at(-1)![0] && stroke[0]![1] === stroke.at(-1)![1];
      const path = (closed ? stroke.slice(0, -1) : stroke).map(([u, v]) => [left + u * scale, foot + v * scale] as const);
      ribbon(b, panel, path, weight, paint, { closed, lift, depth, ...(side ? { side } : {}) });
    }
    cursor += wide + GAP * scale;
  });
}

export const MARKS = {
  directorate: [[[0, 0], [0, 6], [2, 3.4]], [[6, 0], [6, 6], [4, 3.4]]],
  eel: [[[0, 1.2], [1.2, 2.2], [2.6, 1], [4.2, 2.6], [5.8, 1.6], [7, 3.2]], [[7, 3.2], [8.2, 3.8], [7.6, 2.4], [7, 3.2]]],
  wave: [[[0, 1], [1, 2], [2, 1], [3, 2], [4, 1], [5, 2], [6, 1]]],
  bolt: [[[2.6, 6], [0.6, 3], [2.8, 3], [1, 0]]],
  chevron: [[[0, 3], [2, 0], [4, 3]]],
  arrow: [[[0, 1.5], [4, 1.5]], [[2.6, 3], [4, 1.5], [2.6, 0]]],
} as const satisfies Readonly<Record<string, readonly Stroke[]>>;

export function mark(b: ModelBuilder, panel: Panel, name: keyof typeof MARKS, options: ScriptOptions, paint: Paint): void {
  const { x = 0, y = 0, size, weight = size * 0.17, lift = 0, depth = 0, side } = options;
  const strokes: readonly Stroke[] = MARKS[name];
  const tall = Math.max(...strokes.flatMap((stroke) => stroke.map(([, v]) => v)));
  const wide = widthOf(strokes);
  const scale = size / tall;
  for (const stroke of strokes) ribbon(b, panel, stroke.map(([u, v]) => [x + (u - wide / 2) * scale, y + (v - tall / 2) * scale] as const), weight, paint, { lift, depth, ...(side ? { side } : {}) });
}
