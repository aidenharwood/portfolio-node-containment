import type { ModelBuilder, Paint } from '../builder.ts';
import { colourOf } from '../colour.ts';
import { byFacing, slab, slabLook, type Finish } from '../hardware.ts';
import { glint, LIFT, of, skin, south, type Neon, type Pair } from '../scenery.ts';

export const WALL_TOP = 3;
export const FACE_INSET = 0.06;
export const RIM_WIDTH = 0.2;
export const TRAY_DROP = 0.07;

export interface FaceLayer {
  readonly key: string;
  readonly build: (b: ModelBuilder) => void;
  readonly glow?: number;
}

export type Profile = readonly Pair[];

export function moulding(b: ModelBuilder, profile: Profile, look: Finish | Paint, from = -0.5, to = 0.5): void {
  const paintFor = 'face' in look ? byFacing(look) : null;
  for (let step = 1; step < profile.length; step++) {
    const [z0, y0] = profile[step - 1]!;
    const [z1, y1] = profile[step]!;
    const reach = Math.hypot(z1 - z0, y1 - y0) || 1;
    b.quad([from, y0, z0], [to, y0, z0], [to, y1, z1], [from, y1, z1], { ...(paintFor ? paintFor([0, (z0 - z1) / reach, (y1 - y0) / reach]) : (look as Paint)), flat: true });
  }
}

export interface Opening {
  readonly from: number;
  readonly to: number;
  readonly sill: number;
  readonly head: number;
  readonly cuts: readonly [topLeft: number, topRight: number, lowRight: number, lowLeft: number];
}

export function backing(b: ModelBuilder, from: number, to: number, paint: Paint, opening: Opening | null = null): void {
  if (!opening || opening.head <= from || opening.sill >= to) return moulding(b, [[0, from], [0, to]], paint);
  const sill = Math.max(from, opening.sill);
  const head = Math.min(to, opening.head);
  if (sill > from) moulding(b, [[0, from], [0, sill]], paint);
  if (head < to) moulding(b, [[0, head], [0, to]], paint);
  if (opening.from > -0.5) moulding(b, [[0, sill], [0, head]], paint, -0.5, opening.from);
  if (opening.to < 0.5) moulding(b, [[0, sill], [0, head]], paint, opening.to, 0.5);
}

export const crown = (b: ModelBuilder, from: number, out: number, look: Finish): void => {
  moulding(b, [[0, from], [out, from], [out, WALL_TOP - 0.04], [out - 0.04, WALL_TOP], [out - RIM_WIDTH, WALL_TOP], [out - RIM_WIDTH, WALL_TOP - TRAY_DROP]], look);
};

export const skirt = (b: ModelBuilder, tall: number, out: number, look: Finish): void => moulding(b, [[out, 0], [out, tall - 0.04], [out - 0.04, tall], [0, tall]], look);

export const ledge = (b: ModelBuilder, at: number, tall: number, out: number, look: Finish): void => moulding(b, [[0, at], [out, at], [out, at + tall], [0, at + tall]], look);

export const strip = (b: ModelBuilder, at: number, tall: number, out: number, neon: Neon): void => glint(b, south(0, at, out), [0, 0], [1, tall], neon, LIFT);

export function post(b: ModelBuilder, half: number, look: Finish, base = 0.3, neon: Neon | null = null): void {
  const sides = slabLook(look, { bottom: null });
  slab(b, [-half, 0, -half], [half, WALL_TOP + 0.02, half], 0.02, sides);
  if (base > 0) slab(b, [-half - 0.04, 0, -half - 0.04], [half + 0.04, base, half + 0.04], 0.02, sides);
  if (!neon) return;
  glint(b, south(0, 1.5, half), [0, 0], [half * 0.5, 1.7], neon);
  b.at({ yaw: Math.PI / 2 }, () => glint(b, south(0, 1.5, half), [0, 0], [half * 0.5, 1.7], neon));
}

export const toned = (texture: Parameters<typeof skin>[0], repeat = 1): Paint => skin(texture, 'white', repeat);

export const ink = of('graphiteDeep');

export const SHINE: Paint = { colour: colourOf('#ffffff'), glow: true };
export const GLOWING: Paint = { colour: colourOf('#8c8c8c'), glow: true };
