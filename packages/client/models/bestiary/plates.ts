import type { ModelBuilder, Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { decal, patch, type Finish, type Outline, type Panel } from '../kit/hardware.ts';
import { over, shine, tint } from './kit.ts';

export const METAL = {
  white: tint('#c9ced0'),
  whiteLight: tint('#e6e9ea'),
  whiteDeep: tint('#8b949a'),
  navy: tint('#34456b'),
  navyLight: tint('#5068a0'),
  navyDeep: tint('#1c2742'),
  black: tint('#1a1e25'),
  blackLight: tint('#363d48'),
  blackDeep: tint('#0d1015'),
  steel: tint('#66717b'),
  steelLight: tint('#97a2ab'),
  amber: tint('#dd8420'),
  amberDeep: tint('#8d4d12'),
  red: shine('#ff3344'),
  yellow: shine('#ffd53a'),
  cyan: shine('#3fe4ff'),
  pink: shine('#ff5edc'),
  pinkPale: shine('#ffc0f2'),
  ink: tint('#252b33'),
  hose: tint('#20242b'),
};

export const metal = (face: keyof typeof METAL, top: keyof typeof METAL, under: keyof typeof METAL, side: keyof typeof METAL): Finish => ({ face: METAL[face], top: METAL[top], under: METAL[under], side: METAL[side] });
export const WHITE = metal('white', 'whiteLight', 'whiteDeep', 'whiteDeep');
export const NAVY = metal('navy', 'navyLight', 'navyDeep', 'navyDeep');
export const BLACK = metal('black', 'blackLight', 'blackDeep', 'blackDeep');
export const GREY = metal('steel', 'steelLight', 'blackLight', 'blackLight');
export const plated = (look: Finish) => ({ face: look.face, side: look.side, bevel: (facing: Point) => (facing[1] > 0.4 ? look.top : facing[1] < -0.4 ? look.under : look.face) });

export const hazard = (b: ModelBuilder, panel: Panel, [wide, tall]: readonly [number, number], count: number, lift = 0.4): void => {
  patch(b, panel, [0, 0], [wide, tall], METAL.ink, lift);
  const pitch = wide / count;
  for (let index = 0; index < count; index++) {
    const left = -wide / 2 + index * pitch;
    const stripe: Outline = [[left, -tall / 2], [left + pitch * 0.5, -tall / 2], [left + pitch, tall / 2], [left + pitch * 0.5, tall / 2]];
    decal(b, panel, stripe, over(METAL.amber, 2), lift);
  }
};

export const finishOf = (face: string, top: string, under: string, side = under): Finish => ({ face: tint(face), top: tint(top), under: tint(under), side: tint(side) });

export const crisply = ({ face, top, under, side }: Finish): Finish => {
  const flat = (paint: Paint): Paint => ({ ...paint, flat: true });
  return { face: flat(face), top: flat(top), under: flat(under), side: flat(side) };
};
