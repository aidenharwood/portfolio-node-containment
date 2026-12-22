import type { ModelBuilder, Paint } from '../builder.ts';
import { colourOf } from '../colour.ts';
import { byFacing, decal, patch, slab, slabLook, type Finish, type Panel } from '../hardware.ts';
import { bolted, DARK, glint, LIFT, of, skin, south, type Neon, type Pair } from '../scenery.ts';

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
    b.quad([from, y0, z0], [to, y0, z0], [to, y1, z1], [from, y1, z1], paintFor ? paintFor([0, (z0 - z1) / reach, (y1 - y0) / reach]) : (look as Paint));
  }
}

export const backing = (b: ModelBuilder, from: number, to: number, paint: Paint): void => moulding(b, [[0, from], [0, to]], paint);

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

export const sheeted = (texture: Parameters<typeof skin>[0], look: Finish = DARK): Finish => ({ ...look, face: toned(texture) });

export const board = (b: ModelBuilder, at: Pair, size: Pair, out = 0.05, look: Finish = DARK, lift = 0) => bolted(b, south(at[0], at[1], lift), [0, 0], size, out, Math.min(0.025, out / 2), look);

export const ink = of('graphiteDeep');

export const SHINE: Paint = { colour: colourOf('#ffffff'), glow: true };
export const GLOWING: Paint = { colour: colourOf('#8c8c8c'), glow: true };

export function window(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, awake: boolean): void {
  patch(b, panel, [0, 0], [wide, tall], awake ? GLOWING : of('glass'), LIFT);
  if (awake) patch(b, panel, [0, tall / 2 - 0.05], [wide, 0.1], SHINE, LIFT * 2);
  else decal(b, panel, [[-wide * 0.34, -tall * 0.5], [-wide * 0.12, -tall * 0.5], [wide * 0.34, tall * 0.5], [wide * 0.12, tall * 0.5]], of('sheen'), LIFT * 2);
}

export function slats(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, count: number, paint: Paint = ink): void {
  for (let slat = 0; slat < count; slat++) patch(b, panel, [0, tall / 2 - 0.05 - slat * 0.1], [wide, 0.045], paint, LIFT * 3);
}
