import { BEAT, chase, frameOf, pose, swap } from '../../src/lowpoly/neonBeat.ts';
import type { ModelBuilder, Paint } from './builder.ts';
import { bolted, DARK, LIFT, lit, of, outlined, slide, type Neon, type Pair } from './scenery.ts';
import { glyphCells, KANA } from './glyphs.ts';
import { chamfered, decal, patch, ribbon, type Outline, type Panel } from './hardware.ts';

export interface Stroke {
  readonly neon: Neon;
  readonly path: Outline;
  readonly weight: number;
  readonly closed: boolean;
  readonly beat?: number;
}

export const circle = (x: number, y: number, radius: number, steps = 16, from = 0, to = 1): Outline =>
  Array.from({ length: to - from >= 1 ? steps : steps + 1 }, (_, step) => {
    const angle = (from + ((to - from) * step) / steps) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const;
  });

export const line = (neon: Neon, path: Outline, weight = 0.1): Stroke => ({ neon, path, weight, closed: false });
export const loop = (neon: Neon, path: Outline, weight = 0.12): Stroke => ({ neon, path, weight, closed: true });
export const ring = (neon: Neon, x: number, y: number, radius: number, weight = 0.12, steps = 16): Stroke => loop(neon, circle(x, y, radius, steps), weight);
export const arc = (neon: Neon, [x, y]: Pair, radius: number, [from, to]: Pair, weight = 0.1, steps = 8): Stroke => line(neon, circle(x, y, radius, steps, from, to), weight);

export const beating = (beat: number, ...strokes: readonly Stroke[]): readonly Stroke[] => strokes.map((stroke) => ({ ...stroke, beat }));

export const moved = (strokes: readonly Stroke[], x: number, y: number, size = 1): readonly Stroke[] =>
  strokes.map((stroke) => ({ ...stroke, path: stroke.path.map(([u, v]) => [x + u * size, y + v * size] as const) }));

export const turned = (strokes: readonly Stroke[], angle: number): readonly Stroke[] => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return strokes.map((stroke) => ({ ...stroke, path: stroke.path.map(([u, v]) => [u * cos - v * sin, u * sin + v * cos] as const) }));
};

export const swapped = (...frames: readonly [readonly Stroke[], readonly Stroke[]]): readonly Stroke[] => frames.flatMap((strokes, frame) => beating(swap(frame as 0 | 1), ...strokes));
export const posed = (...frames: readonly [readonly Stroke[], readonly Stroke[]]): readonly Stroke[] => frames.flatMap((strokes, frame) => beating(pose(frame as 0 | 1), ...strokes));

export function cut(path: Outline, pieces: number): readonly Outline[] {
  const steps = path.length - 1;
  return Array.from({ length: pieces }, (_, piece) => path.slice(Math.round((piece * steps) / pieces), Math.round(((piece + 1) * steps) / pieces) + 1));
}

export const running = (stroke: Stroke, pieces = 8, beat: (place: number) => number = chase): readonly Stroke[] => cut(stroke.path, pieces).map((path, place) => ({ ...stroke, path, closed: false, beat: beat(place) }));

export const TUBE = 0.62;

export const tubeOf = ({ neon, beat = BEAT.hum }: Pick<Stroke, 'neon' | 'beat'>): Paint => ({ ...lit(neon), beat });
export const FRAME_LIFT = 0.014;

export function traced(b: ModelBuilder, panel: Panel, strokes: readonly Stroke[], lift: number): void {
  for (const stroke of strokes) ribbon(b, panel, stroke.path, stroke.weight * TUBE, tubeOf(stroke), { closed: stroke.closed, lift: lift + frameOf(stroke.beat ?? 0) * FRAME_LIFT });
}

export function kanaRow(b: ModelBuilder, panel: Panel, letters: readonly number[], cell: number, paint: Paint, lift: number): void {
  const pitch = cell * 6.4;
  letters.forEach((letter, place) => {
    const at = slide(panel, (place - (letters.length - 1) / 2) * pitch, 0);
    for (const { x, y } of glyphCells(KANA[letter % KANA.length]!)) patch(b, at, [(x - 2) * cell, (y - 2) * cell], [cell, cell], paint, lift);
  });
}

const [T, S] = [0.075, 0.055] as const;
const WAVES: Outline = Array.from({ length: 9 }, (_, step) => [-0.48 + step * 0.12, Math.sin(step * 1.4) * 0.05] as const);
const STEAM: Outline = [[0, 0], [0.07, 0.1], [-0.03, 0.2], [0.05, 0.3]];

export const PICTOGRAMS = {
  eel: [
    line('cyan', [[-0.62, -0.18], [-0.44, 0.02], [-0.22, 0.06], [0, -0.12], [0.2, -0.16], [0.4, 0.04], [0.6, 0.2]], 0.13),
    line('cyan', [[0.6, 0.2], [0.72, 0.1]], S),
    ...[-0.34, 0, 0.34].map((x) => line('orange', [[x - 0.09, -0.4], [x, -0.24], [x + 0.09, -0.4]], S)),
    ...[-0.3, 0.12].flatMap((x, place) => beating(chase(place * 3), line('cold', STEAM.map(([u, v]) => [x + u, 0.18 + v * 0.8] as const), 0.04))),
  ],
  cup: [
    line('red', [[-0.34, 0.12], [-0.24, -0.42], [0.24, -0.42], [0.34, 0.12]], T),
    line('amber', [[-0.42, 0.12], [0.42, 0.12]], T),
    line('amber', [[-0.26, -0.14], [-0.1, -0.24], [0.06, -0.12], [0.24, -0.22]], S),
    line('amber', [[0.02, 0.18], [0.44, 0.48]], S),
    line('amber', [[0.16, 0.16], [0.54, 0.38]], S),
    ...[-0.26, -0.08].flatMap((x, place) => beating(chase(place * 3), line('cold', STEAM.map(([u, v]) => [x + u, 0.19 + v] as const), 0.045))),
  ],
  bolt: [
    loop('amber', circle(-0.18, 0, 0.4, 6), T),
    ring('amber', -0.18, 0, 0.17, S, 10),
    line('cyan', [[0.5, 0.42], [0.28, 0.02], [0.52, 0.02], [0.3, -0.42]], T),
  ],
  button: [
    ring('green', -0.1, -0.02, 0.38, T),
    ...[[-0.2, 0.08], [0, 0.08], [-0.2, -0.12], [0, -0.12]].map(([x, y]) => ring('lime', x!, y!, 0.035, 0.045, 6)),
    line('cold', [[0.16, -0.44], [0.56, 0.42]], S),
    line('pink', [[0.56, 0.42], [0.34, 0.48], [0.12, 0.34], [-0.02, 0.46]], 0.04),
  ],
  eye: [
    loop('pink', [[-0.62, 0], [-0.3, 0.3], [0, 0.38], [0.3, 0.3], [0.62, 0], [0.3, -0.3], [0, -0.38], [-0.3, -0.3]], T),
    ...beating(BEAT.breathe, ring('cold', 0, 0, 0.19, S, 12)),
    ring('pink', 0, 0, 0.05, 0.07, 6),
  ],
  loops: [
    arc('green', [0, 0], 0.42, [-0.36, 0.42], T, 12),
    arc('green', [0, 0], 0.24, [-0.3, 0.36], S, 9),
    ring('cold', 0, 0, 0.07, S, 8),
    line('cold', [[-0.62, 0.16], [-0.62, -0.16]], S),
  ],
  night: [
    loop('violet', [...circle(-0.14, 0, 0.42, 12, 0.14, 0.86), ...[...circle(0.04, 0, 0.32, 9, 0.2, 0.8)].reverse()], S),
    line('cold', [[0.16, 0], [0.52, 0]], T),
    line('cold', [[0.34, -0.18], [0.34, 0.18]], T),
  ],
  boat: [
    loop('cyan', [[-0.62, -0.06], [-0.46, -0.32], [0.46, -0.32], [0.64, -0.06]], T),
    line('cyan', [[-0.36, 0], [-0.3, 0.26], [0.26, 0.26], [0.38, 0]], S),
    line('amber', [[-0.16, 0.12], [0.14, 0.12]], S),
    line('cyan', WAVES.map(([x, y]) => [x * 1.3, y - 0.46] as const), S),
  ],
  bowl: [
    line('orange', [[-0.52, 0.02], [0.52, 0.02]], T),
    line('orange', [[-0.44, -0.04], [-0.28, -0.36], [0.28, -0.36], [0.44, -0.04]], T),
    line('red', [[0.06, 0.1], [0.56, 0.42]], S),
    ...[-0.3, -0.08].flatMap((x, place) => beating(chase(place * 3), line('cold', STEAM.map(([u, v]) => [x + u, 0.12 + v] as const), 0.045))),
  ],
  cherries: [
    ring('red', -0.24, -0.2, 0.2, T, 12),
    ring('red', 0.24, -0.26, 0.2, T, 12),
    line('green', [[-0.2, 0.02], [0.06, 0.42], [0.24, -0.04]], S),
    loop('green', [[0.06, 0.42], [0.3, 0.46], [0.46, 0.3], [0.22, 0.28]], S),
  ],
  chip: [
    loop('cyan', [[-0.28, -0.28], [-0.28, 0.28], [0.28, 0.28], [0.28, -0.28]], T),
    ring('pink', 0, 0, 0.09, S, 8),
    ...[-0.16, 0, 0.16].flatMap((at) => [line('cyan', [[at, 0.36], [at, 0.48]], S), line('cyan', [[at, -0.36], [at, -0.48]], S), line('cyan', [[0.36, at], [0.48, at]], S), line('cyan', [[-0.36, at], [-0.48, at]], S)]),
  ],
  pot: [
    line('amber', [[-0.4, 0.06], [-0.36, -0.36], [0.36, -0.36], [0.4, 0.06]], T),
    line('amber', [[-0.54, 0.06], [0.54, 0.06]], T),
    ...[-0.22, 0, 0.22].flatMap((x, place) => beating(chase(place * 3), line('cold', STEAM.map(([u, v]) => [x + u, 0.15 + v] as const), 0.045))),
  ],
} as const satisfies Readonly<Record<string, readonly Stroke[]>>;

export type Pictogram = keyof typeof PICTOGRAMS;

export interface SignboardLook {
  readonly picture: Pictogram;
  readonly kana: readonly number[];
  readonly neon: Neon;
  readonly dim: Neon;
}

export function signboard(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, depth: number, { picture, kana, neon, dim }: SignboardLook): void {
  const face = bolted(b, panel, [0, 0], [wide, tall], depth, 0.03, DARK);
  decal(b, face, chamfered([0, 0], [wide - 0.08, tall - 0.08], 0.05), of('glass'), LIFT);
  outlined(b, face, [0, 0], [wide - 0.1, tall - 0.1], 0.06, 0.028, tubeOf({ neon }), LIFT * 2);
  const cell = tall * 0.092;
  const row = kana.length * cell * 6.4;
  const left = -(row + tall * 1.2) / 2;
  traced(b, slide(face, left + tall * 0.52, 0), moved(PICTOGRAMS[picture], 0, 0, tall * 0.76).map((stroke) => ({ ...stroke, weight: stroke.weight * tall * 0.86 })), LIFT * 3);
  kanaRow(b, slide(face, left + tall * 1.24 + row / 2, 0), kana, cell, tubeOf({ neon: dim === 'dimWarm' ? 'warm' : neon }), LIFT * 3);
}
