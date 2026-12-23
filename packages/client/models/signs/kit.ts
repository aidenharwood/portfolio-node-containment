import type { BuildingSign } from '@containment/shared';
import { colourOf } from '../../src/lowpoly/colour.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { BEAT, frameOf } from '../../src/lowpoly/neonBeat.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { glyphCells, KANA } from '../kit/glyphs.ts';
import { barrel, patch, pipe, ribbon, slab, slabLook, type Outline, type Panel } from '../kit/hardware.ts';
import { FRAME_LIFT, kanaRow, PICTOGRAMS, moved, TUBE, tubeOf, type Pictogram, type Stroke } from '../kit/neon.ts';
import { DARK, east, LIFT, lit, of, outlined, slide, south, STEEL, west, type Neon } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';

export type Build = (b: ModelBuilder) => void;
export type SignParts = Readonly<Partial<Record<0 | 1 | 2 | 3 | 4 | 5, Build>>>;
export type SignBuilds = Readonly<Partial<Record<BuildingSign, SignParts>>>;

export const NIGHT: Paint = { colour: colourOf('#0a0d18'), glow: true };

const FRONT: Pick<Panel, 'right' | 'up' | 'out'> = { right: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1] };
const BACK: Pick<Panel, 'right' | 'up' | 'out'> = { right: [-1, 0, 0], up: [0, 1, 0], out: [0, 0, -1] };
export const frontAt = (centre: Point): Panel => ({ centre, ...FRONT });
export const backAt = (centre: Point): Panel => ({ centre, ...BACK });

export interface TubeOptions {
  readonly closed?: boolean;
  readonly weight?: number;
  readonly twoSided?: boolean;
  readonly beat?: number;
}

const GLASS = 0.07;

export function tube(b: ModelBuilder, at: Point, path: Outline, neon: Neon, { closed = false, weight = 0.11, twoSided = false, beat = BEAT.hum }: TubeOptions = {}): void {
  const [paint, lift] = [tubeOf({ neon, beat }), frameOf(beat) * FRAME_LIFT];
  ribbon(b, frontAt(at), path, weight * TUBE, paint, { closed, lift, depth: GLASS, side: paint });
  if (twoSided) ribbon(b, backAt(at), path.map(([x, y]) => [-x, y] as const), weight * TUBE, paint, { closed, lift, depth: GLASS, side: paint });
}

export function picture(b: ModelBuilder, at: Point, strokes: readonly Stroke[], twoSided = false): void {
  for (const { neon, path, weight, closed, beat } of strokes) tube(b, at, path, neon, { closed, weight, twoSided, ...(beat === undefined ? {} : { beat }) });
}

const rod = (b: ModelBuilder, from: Point, to: Point, radius: number, paint: Paint): void => pipe(b, [from, to], { radius, sides: 6, paint });

export type Frame = readonly [x0: number, y0: number, x1: number, y1: number];

export function wallFrame(b: ModelBuilder, [x0, y0, x1, y1]: Frame, out: number, posts = 3): void {
  for (const y of [y0, y1]) slab(b, [x0, y - 0.03, out - 0.1], [x1, y + 0.03, out - 0.04], 0, slabLook(STEEL));
  for (let post = 0; post <= posts; post++) {
    const x = x0 + ((x1 - x0) * post) / posts;
    slab(b, [x - 0.025, y0, out - 0.1], [x + 0.025, y1, out - 0.04], 0, slabLook(STEEL));
    for (const y of [y0 + 0.22, y1 - 0.22]) slab(b, [x - 0.03, y - 0.03, 0], [x + 0.03, y + 0.03, out - 0.06], 0, slabLook(DARK));
  }
}

export function roofFrame(b: ModelBuilder, [x0, y0, x1, y1]: Frame, z: number, posts = 3, brace = 1.1): void {
  for (const y of [y0 + 0.3, y1]) slab(b, [x0, y - 0.035, z - 0.1], [x1, y + 0.035, z - 0.03], 0, slabLook(STEEL));
  for (let post = 0; post <= posts; post++) {
    const x = x0 + ((x1 - x0) * post) / posts;
    slab(b, [x - 0.035, y0, z - 0.1], [x + 0.035, y1, z - 0.03], 0, slabLook(STEEL));
    rod(b, [x, y0 + (y1 - y0) * 0.6, z - 0.08], [x, y0 + 0.03, z - brace], 0.03, of('graphite'));
  }
}

export function board(b: ModelBuilder, [x0, y0, x1, y1]: Frame, edge: Neon, out = 0.42, beat: number = BEAT.hum): void {
  const [x, y, wide, tall] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
  slab(b, [x0, y0, out - 0.24], [x1, y1, out - 0.04], 0.03, slabLook(DARK));
  for (const [px, py] of [[x0 + 0.24, y0 + 0.3], [x1 - 0.24, y0 + 0.3], [x0 + 0.24, y1 - 0.3], [x1 - 0.24, y1 - 0.3]] as const) slab(b, [px - 0.05, py - 0.05, 0], [px + 0.05, py + 0.05, out - 0.22], 0, slabLook(STEEL));
  const face = south(x, y, out - 0.04);
  patch(b, face, [0, 0], [wide - 0.08, tall - 0.08], NIGHT, LIFT);
  outlined(b, face, [0, 0], [wide - 0.16, tall - 0.16], Math.min(0.2, wide * 0.14), 0.05, tubeOf({ neon: edge, beat }), LIFT * 2);
}

export interface BladeText {
  readonly kana?: readonly number[];
  readonly word?: string;
  readonly failing?: number;
}

export function blade(b: ModelBuilder, x: number, [y0, y1]: readonly [number, number], neon: Neon, dim: Neon, { kana = [], word, failing }: BladeText): void {
  const [near, far, middle, tall] = [0.25, 1.35, (y0 + y1) / 2, y1 - y0];
  slab(b, [x - 0.14, y0, near], [x + 0.14, y1, far], 0.04, slabLook(DARK));
  for (const y of [y0 + 0.4, y1 - 0.4]) slab(b, [x - 0.06, y - 0.06, 0], [x + 0.06, y + 0.06, near + 0.02], 0, slabLook(STEEL));
  patch(b, south(x, middle, far), [0, 0], [0.1, tall - 0.2], tubeOf({ neon }), LIFT);
  for (const panel of [east(x + 0.14, middle, (near + far) / 2), west(x - 0.14, middle, (near + far) / 2)]) {
    patch(b, panel, [0, 0], [far - near - 0.1, tall - 0.12], lit(dim), LIFT);
    patch(b, panel, [0, 0], [far - near - 0.2, tall - 0.22], NIGHT, LIFT * 2);
    const count = word?.length ?? kana.length;
    const pitch = (tall - 0.4) / count;
    for (let index = 0; index < count; index++) {
      const at = slide(panel, 0, ((count - 1) / 2 - index) * pitch);
      const glass = tubeOf({ neon, beat: index === failing ? BEAT.faulty : BEAT.hum });
      if (word) script(b, at, word[index]!, { size: 0.62, weight: 0.1, lift: LIFT * 3 }, glass);
      else for (const cell of glyphCells(KANA[kana[index]! % KANA.length]!)) patch(b, at, [(cell.x - 2) * 0.13, (cell.y - 2) * 0.13], [0.13, 0.13], glass, LIFT * 3);
    }
  }
}

const PANEL = { amber: '#7a4709', teal: '#0a4a53', pink: '#6e1139', violet: '#3f1f78', cream: '#8a7858' } as const;
const INK: Paint = { colour: colourOf('#141018'), glow: true };

export function lightbox(b: ModelBuilder, [x0, y0, x1, y1]: Frame, face: keyof typeof PANEL, name: Pictogram, kana: readonly number[] = [], out = 0.36): void {
  const [x, y, wide, tall] = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
  slab(b, [x0, y0, 0.06], [x1, y1, out], 0.03, slabLook(DARK));
  const panel = south(x, y, out);
  patch(b, panel, [0, 0], [wide - 0.14, tall - 0.14], { colour: colourOf(PANEL[face]), glow: true, beat: BEAT.hum }, LIFT);
  const across = kana.length > 0 ? -wide / 2 + tall * 0.56 : 0;
  for (const stroke of moved(PICTOGRAMS[name], across, 0, tall * 0.74)) ribbon(b, panel, stroke.path, stroke.weight * tall * 0.8, INK, { closed: stroke.closed, lift: LIFT * 2 });
  if (kana.length > 0) kanaRow(b, slide(panel, tall * 0.5, 0), kana, Math.min(tall * 0.085, (wide - tall * 1.2) / (kana.length * 6.4)), INK, LIFT * 2);
}

export function stack(b: ModelBuilder, x: number, top: number, kana: readonly number[], neon: Neon, failing = -1, size = 0.84): void {
  const foot = top - kana.length * (size + 0.08);
  for (const side of [-1, 1]) slab(b, [x + side * size * 0.3 - 0.03, foot, 0.04], [x + side * size * 0.3 + 0.03, top, 0.14], 0, slabLook(STEEL));
  kana.forEach((letter, place) => {
    const y = top - (place + 0.5) * (size + 0.08);
    const glass = tubeOf({ neon, beat: place === failing ? BEAT.faulty : BEAT.hum });
    slab(b, [x - size / 2, y - size / 2, 0.12], [x + size / 2, y + size / 2, 0.4], 0.03, slabLook(DARK));
    const face = south(x, y, 0.4);
    outlined(b, face, [0, 0], [size - 0.1, size - 0.1], 0.07, 0.035, glass, LIFT);
    kanaRow(b, face, [letter], size * 0.115, glass, LIFT);
  });
}

const [PAPER, PAPER_LIT] = ['#d8301f', '#ff5a36'].map((hex): Paint => ({ colour: colourOf(hex), glow: true, beat: BEAT.hum })) as [Paint, Paint];

export function lanterns(b: ModelBuilder, [x0, x1]: readonly [number, number], y: number, count: number, out = 0.62): void {
  const sagAt = (share: number): number => Math.sin(share * Math.PI * count) ** 2 * -0.1;
  pipe(b, Array.from({ length: count * 4 + 1 }, (_, step): Point => [x0 + ((x1 - x0) * step) / (count * 4), y + sagAt(step / (count * 4)), out]), { radius: 0.018, sides: 3, paint: DARK.face });
  for (const x of [x0, x1]) slab(b, [x - 0.03, y - 0.03, 0], [x + 0.03, y + 0.03, out + 0.03], 0, slabLook(STEEL));
  for (let place = 0; place < count; place++) {
    const share = (place + 0.5) / count;
    const [x, top] = [x0 + (x1 - x0) * share, y + sagAt(share)];
    barrel(b, [x, top - 0.5, out], [x, top, out], [[0, 0.07, DARK.face], [0.09, 0.09, DARK.top], [0.1, 0.13, PAPER], [0.3, 0.22, PAPER], [0.5, 0.25, PAPER_LIT], [0.72, 0.22, PAPER], [0.9, 0.12, PAPER], [0.91, 0.08, DARK.top], [1, 0.03, DARK.face]], { sides: 8 });
  }
}
