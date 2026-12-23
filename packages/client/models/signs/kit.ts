import type { BuildingSign } from '@containment/shared';
import { colourOf } from '../../src/lowpoly/colour.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { glyphCells, KANA } from '../kit/glyphs.ts';
import { barrel, curve, patch, pipe, ribbon, slab, slabLook, type Finish, type Outline, type Panel } from '../kit/hardware.ts';
import { cable, DARK, east, glint, LIFT, lit, of, slide, south, STEEL, west, type Neon } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';

export type Build = (b: ModelBuilder) => void;
export type SignParts = Readonly<Partial<Record<0 | 1 | 2 | 3 | 4 | 5, Build>>>;
export type SignBuilds = Readonly<Partial<Record<BuildingSign, SignParts>>>;

export const tinted = (hex: string): Paint => ({ colour: colourOf(hex) });
export const NIGHT: Paint = { colour: colourOf('#0a0d18'), glow: true };

const metal = (face: string, top: string, under: string, side: string): Finish => ({ face: tinted(face), top: tinted(top), under: tinted(under), side: tinted(side) });
export const GOLD = metal('#c9912c', '#ffd774', '#6e4614', '#8d611c');
export const BRASS = metal('#a9793a', '#dcae63', '#5a3c1c', '#7a5528');
export const RED = metal('#b3261e', '#d9473a', '#5c1416', '#7d1a18');

const FRONT: Pick<Panel, 'right' | 'up' | 'out'> = { right: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1] };
const BACK: Pick<Panel, 'right' | 'up' | 'out'> = { right: [-1, 0, 0], up: [0, 1, 0], out: [0, 0, -1] };
export const frontAt = (centre: Point): Panel => ({ centre, ...FRONT });
export const backAt = (centre: Point): Panel => ({ centre, ...BACK });

export const circle = (x: number, y: number, radius: number, steps = 16, from = 0, to = 1): Outline =>
  Array.from({ length: to - from >= 1 ? steps : steps + 1 }, (_, step) => {
    const angle = (from + ((to - from) * step) / steps) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const;
  });

export interface TubeOptions {
  readonly closed?: boolean;
  readonly weight?: number;
  readonly twoSided?: boolean;
}

const GLASS = 0.07;

export function tube(b: ModelBuilder, at: Point, path: Outline, neon: Neon, { closed = false, weight = 0.11, twoSided = false }: TubeOptions = {}): void {
  ribbon(b, frontAt(at), path, weight, lit(neon), { closed, depth: GLASS, side: lit(neon) });
  if (twoSided) ribbon(b, backAt(at), path.map(([x, y]) => [-x, y] as const), weight, lit(neon), { closed, depth: GLASS, side: lit(neon) });
}

export function ball(b: ModelBuilder, [x, y, z]: Point, radius: number, paint: (share: number) => Paint, sides = 12): void {
  const bands = 8;
  const turnings = Array.from({ length: bands + 1 }, (_, band) => {
    const angle = (band / bands) * Math.PI;
    return [(1 - Math.cos(angle)) / 2, Math.max(0.01, Math.sin(angle) * radius), paint(band / bands)] as const;
  });
  barrel(b, [x, y - radius, z], [x, y + radius, z], turnings, { sides });
}

export const shaded = ({ face, top, under }: Finish) => (share: number): Paint => (share > 0.66 ? top : share < 0.3 ? under : face);

export const rod = (b: ModelBuilder, from: Point, to: Point, radius = 0.05, paint: Paint = of('steel')): void => pipe(b, [from, to], { radius, sides: 6, paint });

export function bracket(b: ModelBuilder, x: number, y: number, out: number): void {
  slab(b, [x - 0.16, y - 0.42, 0], [x + 0.16, y + 0.2, 0.1], 0.02, slabLook(DARK));
  rod(b, [x, y, 0.08], [x, y, out], 0.06, of('graphite'));
  pipe(b, curve([[x, y - 0.35, 0.08], [x, y - 0.32, out * 0.4], [x, y - 0.03, out * 0.8]], 6), { radius: 0.035, sides: 5, paint: of('steel') });
}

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

export interface BladeText {
  readonly kana?: readonly number[];
  readonly word?: string;
}

export function blade(b: ModelBuilder, x: number, [y0, y1]: readonly [number, number], neon: Neon, dim: Neon, { kana = [], word }: BladeText): void {
  const [near, far, middle, tall] = [0.25, 1.35, (y0 + y1) / 2, y1 - y0];
  slab(b, [x - 0.14, y0, near], [x + 0.14, y1, far], 0.04, slabLook(DARK));
  for (const y of [y0 + 0.4, y1 - 0.4]) slab(b, [x - 0.06, y - 0.06, 0], [x + 0.06, y + 0.06, near + 0.02], 0, slabLook(STEEL));
  glint(b, south(x, middle, far), [0, 0], [0.1, tall - 0.2], neon);
  for (const panel of [east(x + 0.14, middle, (near + far) / 2), west(x - 0.14, middle, (near + far) / 2)]) {
    patch(b, panel, [0, 0], [far - near - 0.1, tall - 0.12], lit(dim), LIFT);
    patch(b, panel, [0, 0], [far - near - 0.2, tall - 0.22], NIGHT, LIFT * 2);
    const count = word?.length ?? kana.length;
    const pitch = (tall - 0.4) / count;
    for (let index = 0; index < count; index++) {
      const at = slide(panel, 0, ((count - 1) / 2 - index) * pitch);
      if (word) script(b, at, word[index]!, { size: 0.62, weight: 0.12, lift: LIFT * 3 }, lit(neon));
      else for (const cell of glyphCells(KANA[kana[index]! % KANA.length]!)) patch(b, at, [(cell.x - 2) * 0.13, (cell.y - 2) * 0.13], [0.13, 0.13], lit(neon), LIFT * 3);
    }
  }
}

export const hang = (b: ModelBuilder, from: Point, to: Point, paint: Paint = of('steel')): void => cable(b, from, to, 0, 0.03, paint, 2);
