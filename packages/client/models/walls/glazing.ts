import { ALONE, type HAB_WINDOWS, type OpeningName, type SCENES, type SHOP_WINDOWS, type WindowRun } from '../../src/lowpoly/wallSet.ts';
import type { ModelBuilder, Paint } from '../kit/builder.ts';
import { colourOf } from '../../src/lowpoly/colour.ts';
import { glyphCells, KANA } from '../kit/glyphs.ts';
import { decal, patch, pipe, slab, slabLook, type Finish, type Outline } from '../kit/hardware.ts';
import { cooler, cuboid, DARK, floor, LIFT, of, outlined, pane, SOFT, south, STEEL, under, type Hue, type Pair } from '../kit/scenery.ts';
import { mark, script } from '../kit/signage.ts';
import { ink, SHINE, type Opening } from './face.ts';

type Build = (b: ModelBuilder) => void;

interface Shape {
  readonly half: number;
  readonly sill: number;
  readonly head: number;
  readonly cuts: Opening['cuts'];
}

const SHAPES: Readonly<Record<OpeningName, Shape>> = {
  shop: { half: 0.43, sill: 0.82, head: 2.2, cuts: [0, 0.26, 0, 0.26] },
  hab: { half: 0.34, sill: 1.02, head: 2.12, cuts: [0.15, 0.15, 0.15, 0.15] },
  ribbon: { half: 0.44, sill: 1.31, head: 2.3, cuts: [0, 0, 0.2, 0.2] },
};

export function openingOf(name: OpeningName, { left, right }: WindowRun = ALONE, seenFromInside = false): Opening {
  const { half, sill, head, cuts } = SHAPES[name];
  const [topLeft, topRight, lowRight, lowLeft] = seenFromInside ? [cuts[1], cuts[0], cuts[3], cuts[2]] : cuts;
  return { from: left ? -0.5 : -half, to: right ? 0.5 : half, sill, head, cuts: [left ? 0 : topLeft, right ? 0 : topRight, right ? 0 : lowRight, left ? 0 : lowLeft] };
}

export const WALL_HALF = 0.44;
const PANE_AT = -0.1;
const CUT_GROWTH = 2 - Math.SQRT2;

const LIT_GLASS = pane('white', 0.16);
const HAZE = pane('white', 0.13);
const DARK_GLASS = pane('tint', 0.2);
const STREAK = pane('steelLight', 0.14);
const FROST = pane('white', 0.42);
const BEAM = pane('white', 0.16);

const grey = (hex: string): Paint => ({ colour: colourOf(hex), glow: true });
const flat = (paint: Paint): Paint => ({ ...paint, flat: true });

function shapeOf({ from, to, sill, head, cuts }: Opening, grow = 0): Pair[] {
  const left = from <= -0.5 ? -0.5 : from - grow;
  const right = to >= 0.5 ? 0.5 : to + grow;
  const [low, high] = [sill - grow, head + grow];
  const [topLeft, topRight, lowRight, lowLeft] = cuts.map((cut) => (cut > 0 ? cut + grow * CUT_GROWTH : 0)) as [number, number, number, number];
  const corner = (cut: number, before: Pair, after: Pair, sharp: Pair): readonly Pair[] => (cut > 0 ? [before, after] : [sharp]);
  return [
    ...corner(lowLeft, [left, low + lowLeft], [left + lowLeft, low], [left, low]),
    ...corner(lowRight, [right - lowRight, low], [right, low + lowRight], [right, low]),
    ...corner(topRight, [right, high - topRight], [right - topRight, high], [right, high]),
    ...corner(topLeft, [left + topLeft, high], [left, high - topLeft], [left, high]),
  ];
}

function edgesOf(outline: readonly Pair[]): number[] {
  return outline.flatMap((at, index) => {
    const next = outline[(index + 1) % outline.length]!;
    return at[0] === next[0] && Math.abs(at[0]) >= 0.5 ? [] : [index];
  });
}

function ringFace(b: ModelBuilder, inner: readonly Pair[], outer: readonly Pair[], z: number, paint: Paint, keep: (inward: Pair) => boolean = () => true): void {
  for (const index of edgesOf(inner)) {
    const next = (index + 1) % inner.length;
    const [a, c, d, e] = [outer[index]!, outer[next]!, inner[next]!, inner[index]!];
    const [dx, dy] = [d[0] - e[0], d[1] - e[1]];
    const reach = Math.hypot(dx, dy) || 1;
    if (keep([-dy / reach, dx / reach])) b.quad([a[0], a[1], z], [c[0], c[1], z], [d[0], d[1], z], [e[0], e[1], z], flat(paint));
  }
}

function sleeve(b: ModelBuilder, outline: readonly Pair[], front: number, back: number, look: Finish): void {
  for (const index of edgesOf(outline)) {
    const [a, c] = [outline[index]!, outline[(index + 1) % outline.length]!];
    const rise = ((c[0] - a[0]) * Math.sign(front - back)) / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1);
    b.quad([a[0], a[1], front], [c[0], c[1], front], [c[0], c[1], back], [a[0], a[1], back], flat(rise > 0.45 ? look.top : rise < -0.45 ? look.under : look.side));
  }
}

const below = (outline: readonly Pair[], limit: number): Outline =>
  outline.flatMap((at, index): Pair[] => {
    const next = outline[(index + 1) % outline.length]!;
    const kept = at[1] <= limit ? [at] : [];
    if (at[1] <= limit === next[1] <= limit) return kept;
    return [...kept, [at[0] + ((next[0] - at[0]) * (limit - at[1])) / (next[1] - at[1]), limit]];
  });

const above = (outline: readonly Pair[], limit: number): Outline => below(outline.map(([x, y]): Pair => [x, -y]), -limit).map(([x, y]): Pair => [x, -y]).reverse();

export type LightTrim = 'ring' | 'sill' | 'cuts';

const TRIMS: Readonly<Record<LightTrim, (inward: Pair) => boolean>> = {
  ring: () => true,
  sill: ([, rise]) => rise > 0.45,
  cuts: ([across, rise]) => Math.abs(across) > 0.3 && Math.abs(rise) > 0.3,
};

export interface Housing {
  readonly look: Finish;
  readonly width?: number;
  readonly out?: number;
  readonly depth?: number;
  readonly trim?: LightTrim;
  readonly light?: Paint;
}

export function housing(b: ModelBuilder, opening: Opening, { look, width = 0.09, out = 0.06, depth = WALL_HALF, trim, light = SHINE }: Housing): void {
  const [inner, outer] = [shapeOf(opening), shapeOf(opening, width)];
  ringFace(b, inner, outer, out, look.face);
  sleeve(b, outer, 0, out, look);
  sleeve(b, inner, out, -depth, look);
  const { from, to, sill, head, cuts } = opening;
  const corners: readonly (readonly [Pair, 1 | -1, 1 | -1])[] = [[[from, head], 1, -1], [[to, head], -1, -1], [[to, sill], -1, 1], [[from, sill], 1, 1]];
  corners.forEach(([[x, y], across, along], corner) => {
    const cut = cuts[corner]!;
    if (cut > 0) decal(b, south(0, 0, 0), [[x, y], [x + across * cut, y], [x, y + along * cut]], look.side);
  });
  if (trim) ringFace(b, shapeOf(opening, width * 0.3), shapeOf(opening, width * 0.68), out + LIFT, light, TRIMS[trim]);
}

export function glaze(b: ModelBuilder, opening: Opening, { awake, inside = false }: { readonly awake: boolean; readonly inside?: boolean }): void {
  const panel = south(0, 0, inside ? -2 * WALL_HALF - PANE_AT : PANE_AT);
  const outline = shapeOf(opening);
  const { from, to, sill, head } = opening;
  const tall = head - sill;
  decal(b, panel, outline, awake ? LIT_GLASS : DARK_GLASS);
  if (awake) for (const [step, share] of [0.5, 0.24].entries()) decal(b, panel, below(outline, sill + tall * share), HAZE, LIFT * (step + 1));
  const [middle, lean] = [(from + to) / 2, tall * 0.16];
  for (const [x, wide] of [[-0.1, 0.12], [0.06, 0.05]] as const) decal(b, panel, [[middle + x - wide / 2 - lean, sill], [middle + x + wide / 2 - lean, sill], [middle + x + wide / 2 + lean, head], [middle + x - wide / 2 + lean, head]], STREAK, LIFT * 3);
}

function hood(b: ModelBuilder, { from, to, head }: Opening, look: Finish, out: number, light: Paint | null = SHINE): void {
  const y = head + 0.1;
  slab(b, [from - 0.05, y, 0], [to + 0.05, y + 0.1, out], 0.03, slabLook(look, { back: null }));
  if (light) patch(b, under((from + to) / 2, y, out - 0.05), [0, 0], [to - from, 0.05], light, LIFT);
  if (light) patch(b, south((from + to) / 2, y + 0.035, out), [0, 0], [to - from - 0.1, 0.03], light, LIFT);
}

function readout(b: ModelBuilder, x: number, y: number, light: Paint = SHINE): void {
  const panel = south(x, y, PANE_AT + LIFT * 5);
  for (const [row, wide] of [0.2, 0.12, 0.16].entries()) patch(b, panel, [wide / 2 - 0.1, -row * 0.055], [wide, 0.024], light);
  patch(b, panel, [-0.13, -0.055], [0.022, 0.15], light);
}

function advert(b: ModelBuilder, x: number, top: number, seed: number, light: Paint = SHINE): void {
  const cell = 0.034;
  const panel = south(x, top, PANE_AT + LIFT * 5);
  for (let place = 0; place < 4; place++) {
    for (const { x: column, y: row } of glyphCells(KANA[(seed + place * 3) % KANA.length]!)) patch(b, panel, [(column - 2) * cell, (row - 4) * cell - place * 0.235], [cell, cell], light);
  }
}

const GOODS: readonly (readonly [x: number, wide: number, tall: number, deep: number, look: Finish])[] = [
  [-0.3, 0.16, 0.16, 0.16, { face: of('crimson'), top: of('scarletLight'), under: ink, side: ink }],
  [-0.1, 0.11, 0.3, 0.12, { face: of('enamelDark'), top: of('enamel'), under: ink, side: ink }],
  [0.11, 0.2, 0.12, 0.2, { face: of('hazardDeep'), top: of('hazard'), under: ink, side: ink }],
  [0.31, 0.1, 0.24, 0.12, { face: of('teal'), top: of('tealLight'), under: ink, side: ink }],
];

function goodsOn(b: ModelBuilder, y: number, turned: boolean): void {
  for (const [x, wide, tall, deep, look] of GOODS) {
    cuboid(b, [turned ? -x : x, y, -0.3], [wide, tall, deep], 0, look);
    if (tall > 0.14) patch(b, south(turned ? -x : x, y + tall * 0.6, -0.3 + deep / 2), [0, 0], [wide * 0.7, 0.025], SHINE, LIFT);
  }
}

function shelf(b: ModelBuilder, y: number): void {
  slab(b, [-0.43, y - 0.035, -0.42], [0.43, y, -0.18], 0, { front: of('steelLight'), top: of('steel'), bottom: ink, side: ink });
  patch(b, south(0, y - 0.017, -0.18), [0, 0], [0.86, 0.02], SHINE, LIFT);
}

const HOLOGRAMS = ['bolt', 'wave', 'eel'] as const;

const hologram = (name: (typeof HOLOGRAMS)[number]): Build => (b) => {
  const { sill, head } = openingOf('shop');
  slab(b, [-0.17, sill, -0.42], [0.17, sill + 0.08, -0.16], 0.025, slabLook(SOFT, { bottom: null }));
  patch(b, floor(0, sill + 0.08, -0.29), [0, 0], [0.22, 0.14], SHINE, LIFT);
  decal(b, south(0, 0, -0.29), [[-0.09, sill + 0.09], [0.09, sill + 0.09], [0.34, head - 0.24], [-0.34, head - 0.24]], BEAM);
  const face = south(0, sill + 0.74, -0.27);
  mark(b, face, name, { size: 0.44, weight: 0.055 }, SHINE);
  outlined(b, face, [0, 0], [0.66, 0.66], 0.2, 0.022, SHINE, 0);
};

const shop = (b: ModelBuilder, awake: boolean, trim: LightTrim = 'ring'): void => {
  const opening = openingOf('shop');
  housing(b, opening, { look: DARK, trim, light: awake ? SHINE : of('graphiteLight') });
  glaze(b, opening, { awake });
};

const SILL = SHAPES.shop.sill;

export const SHOP_WINDOW_BUILDS: Readonly<Record<(typeof SHOP_WINDOWS)[number], (b: ModelBuilder, awake: boolean) => void>> = {
  goods: (b, awake) => {
    shop(b, awake);
    goodsOn(b, SILL, false);
    shelf(b, 1.5);
    goodsOn(b, 1.5, true);
  },
  hologram: (b, awake) => {
    shop(b, awake);
    if (awake) hologram('bolt')(b);
    else goodsOn(b, SILL, true);
  },
  advert: (b, awake) => {
    shop(b, awake, 'cuts');
    if (awake) advert(b, -0.26, 2.06, 1);
    goodsOn(b, SILL, true);
  },
  tubes: (b, awake) => {
    shop(b, awake, 'sill');
    for (const [x, low, high] of [[-0.3, 1.3, 2.1], [-0.18, 1.06, 1.86], [0.24, 1.2, 2.0]] as const) pipe(b, [[x, low, -0.34], [x, high, -0.34]], { radius: 0.022, sides: 4, paint: awake ? SHINE : of('enamelDark') });
    goodsOn(b, SILL, false);
  },
  shutter: (b, awake) => {
    shop(b, awake, 'cuts');
    for (let blade = 0; blade < 4; blade++) slab(b, [-0.42, 1.99 - blade * 0.155, -0.05], [0.42, 2.13 - blade * 0.155, 0.015], 0.02, slabLook(blade === 3 ? { face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: ink } : STEEL, { back: null }));
    if (awake) readout(b, 0.16, 1.3);
  },
  open: (b, awake) => {
    shop(b, awake, 'cuts');
    goodsOn(b, SILL, false);
    const sign = south(0, 1.72, -0.05);
    outlined(b, sign, [0, 0], [0.76, 0.34], 0.1, 0.035, awake ? SHINE : of('graphiteLight'), 0);
    script(b, sign, 'OPEN', { size: 0.17, weight: 0.036 }, awake ? { colour: colourOf('#fff1d8'), glow: true } : of('graphiteLight'));
    for (const x of [-0.3, 0.3]) slab(b, [x - 0.006, 1.88, -0.06], [x + 0.006, 2.2, -0.05], 0, ink);
  },
};

const hab = (b: ModelBuilder, look: Finish, awake: boolean, trim: LightTrim | 'none' = 'cuts'): Opening => {
  const opening = openingOf('hab');
  housing(b, opening, { look, width: 0.1, out: 0.09, ...(trim === 'none' ? {} : { trim }), light: awake ? SHINE : of('graphiteLight') });
  glaze(b, opening, { awake });
  return opening;
};

const CLOTH_AT = PANE_AT - 0.1;

function braced(b: ModelBuilder, { from, to, sill, head }: Opening, look: Finish): void {
  const vent = head - 0.27;
  slab(b, [from, vent - 0.016, PANE_AT], [to, vent + 0.016, PANE_AT + 0.05], 0, slabLook(look, { back: null }));
  slab(b, [to - 0.21, sill, PANE_AT], [to - 0.182, vent, PANE_AT + 0.05], 0, slabLook(look, { back: null }));
  slab(b, [to - 0.17, (sill + head) / 2 - 0.12, PANE_AT], [to - 0.13, (sill + head) / 2 + 0.04, PANE_AT + 0.07], 0, slabLook(STEEL, { back: null }));
}

function drapes(b: ModelBuilder, { from, to, sill, head }: Opening, share: number, light: Hue, dark: Hue): void {
  const [folds, wide] = [3, (to - from) * share];
  for (const [edge, way] of [[from, 1], [to, -1]] as const) {
    for (let fold = 0; fold < folds; fold++) {
      const [near, far] = [edge + (way * wide * fold) / folds, edge + (way * wide * (fold + 1)) / folds];
      b.lined(flat(of(dark)), () => b.facet([[near, sill, CLOTH_AT], [far, sill, CLOTH_AT - 0.03], [far, head, CLOTH_AT - 0.03], [near, head, CLOTH_AT]], [0, 0, 1], flat(of(fold % 2 ? dark : light))));
    }
  }
}

export const HAB_WINDOW_BUILDS: Readonly<Record<(typeof HAB_WINDOWS)[number], (b: ModelBuilder, look: Finish, awake: boolean) => void>> = {
  plain: (b, look, awake) => braced(b, hab(b, look, awake, 'none'), look),
  blind: (b, look, awake) => {
    const opening = hab(b, look, awake, 'none');
    const { from, to, head } = opening;
    b.lined(flat(of('barkDeep')), () => b.facet([[from, 1.5, CLOTH_AT], [to, 1.5, CLOTH_AT], [to, head, CLOTH_AT], [from, head, CLOTH_AT]], [0, 0, 1], flat(of(awake ? 'cream' : 'strawDeep'))));
    slab(b, [from, 1.47, CLOTH_AT - 0.01], [to, 1.51, CLOTH_AT + 0.015], 0, slabLook(look, { back: null }));
    braced(b, opening, look);
  },
  curtain: (b, look, awake) => {
    const opening = hab(b, look, awake, 'none');
    drapes(b, opening, awake ? 0.3 : 0.5, awake ? 'rose' : 'plum', awake ? 'crimson' : 'plumDeep');
    braced(b, opening, look);
  },
  slats: (b, look, awake) => {
    const { from, to, sill, head } = hab(b, look, awake, 'none');
    for (let y = sill + 0.05; y < head - 0.03; y += 0.1) slab(b, [from, y, CLOTH_AT - 0.02], [to, y + 0.052, CLOTH_AT + 0.01], 0, slabLook(awake ? SOFT : DARK));
    for (const x of [-0.2, 0.2]) slab(b, [x - 0.006, sill, CLOTH_AT + 0.01], [x + 0.006, head, CLOTH_AT + 0.016], 0, of('enamelDark'));
  },
  hood: (b, look, awake) => {
    const opening = hab(b, look, awake, 'sill');
    hood(b, opening, DARK, 0.2, awake ? SHINE : null);
    if (awake) readout(b, 0.12, 1.92);
  },
  louvre: (b, look, awake) => {
    const { from, to } = hab(b, look, awake);
    for (let blade = 0; blade < 5; blade++) {
      const y = 1.98 - blade * 0.15;
      b.quad([from, y - 0.09, 0.05], [to, y - 0.09, 0.05], [to, y, -0.04], [from, y, -0.04], flat(of(blade % 2 ? 'steel' : 'steelLight')));
      b.quad([from, y, -0.05], [to, y, -0.05], [to, y - 0.09, 0.04], [from, y - 0.09, 0.04], flat(of('graphiteDeep')));
    }
  },
  frost: (b, look, awake) => {
    const opening = hab(b, look, awake, 'ring');
    const outline = shapeOf(opening);
    decal(b, south(0, 0, PANE_AT), above(outline, 1.6), awake ? FROST : pane('tint', 0.34), LIFT * 5);
    for (const y of [1.66, 1.76, 1.86, 1.96]) patch(b, south(0, y, PANE_AT), [0, 0], [0.56, 0.025], awake ? HAZE : pane('ink', 0.3), LIFT * 6);
  },
  growing: (b, look, awake) => {
    const { from, to, sill } = hab(b, look, awake, 'sill');
    slab(b, [from + 0.04, sill + 0.02, -0.38], [to - 0.04, sill + 0.12, -0.2], 0.02, slabLook(SOFT, { bottom: null }));
    slab(b, [from + 0.04, 1.86, -0.36], [to - 0.04, 1.9, -0.22], 0, { front: ink, top: ink, side: ink, bottom: { colour: colourOf('#d06bff'), glow: true } });
    for (const [x, tall, hue] of [[-0.2, 0.36, 'leafLight'], [-0.06, 0.5, 'leaf'], [0.09, 0.32, 'leafLight'], [0.21, 0.44, 'leaf']] as const) decal(b, south(x, sill + 0.12, -0.28), [[-0.02, 0], [0.02, 0], [0.09, tall * 0.55], [0.02, tall], [-0.08, tall * 0.7]], of(hue));
  },
  cooler: (b, look, awake) => {
    hab(b, look, awake);
    cooler(b, south(0, 0.68, 0), [0.62, 0.36], 0.22);
    pipe(b, [[0.31, 0.7, 0.08], [0.42, 0.7, 0.08], [0.42, 2.3, 0.08]], { radius: 0.024, sides: 4, paint: of('rubber') });
  },
  caged: (b, look, awake) => {
    const { from, to } = hab(b, look, awake, 'ring');
    for (const y of [1.28, 1.56, 1.84]) pipe(b, [[from - 0.06, y, 0.08], [from - 0.06, y, 0.16], [to + 0.06, y, 0.16], [to + 0.06, y, 0.08]], { radius: 0.018, sides: 4, paint: of('steelLight') });
  },
};

const armour = (b: ModelBuilder, opening: Opening): void => {
  const { from, to, head } = opening;
  b.quad([from, head + 0.03, 0.15], [to, head + 0.03, 0.15], [to, head + 0.14, 0.06], [from, head + 0.14, 0.06], flat(of('enamelDark')));
  b.quad([from, head, 0.14], [to, head, 0.14], [to, head + 0.03, 0.15], [from, head + 0.03, 0.15], flat(of('hazard')));
  b.quad([from, head + 0.06, 0.04], [to, head + 0.06, 0.04], [to, head, 0.14], [from, head, 0.14], flat(ink));
};

export const ribbonWindow = (run: WindowRun, inside: boolean, look: Finish, awake: boolean): Build => (b) => {
  const opening = openingOf('ribbon', run);
  housing(b, opening, { look, width: 0.08, out: 0.055, trim: 'sill', light: awake ? SHINE : { colour: colourOf('#4ec9ff'), glow: true } });
  glaze(b, opening, { awake, inside });
  if (!inside) armour(b, opening);
  if (!inside && awake && run.left !== run.right) readout(b, run.left ? 0.1 : -0.1, 2.02);
};

export const casement = (name: OpeningName, look: Finish): Build => (b) => {
  const opening = openingOf(name, ALONE, true);
  housing(b, opening, { look, width: 0.08, out: 0.05, trim: 'sill', light: { colour: colourOf('#2f9fc4'), glow: true } });
  glaze(b, opening, { awake: false, inside: true });
};

const WARM: Paint = SHINE;
const [BRIGHT, MIDDLE, DIM, SHADE, NEAR]: readonly Paint[] = ['#8e8e8e', '#5c5c5c', '#454545', '#2e2e2e', '#1d1d1d'].map(grey);

const box = (b: ModelBuilder, [x0, y0, z0]: readonly [number, number, number], [x1, y1, z1]: readonly [number, number, number], front: Paint, top: Paint = front): void =>
  slab(b, [x0, y0, z0], [x1, y1, z1], 0, { front, top, side: NEAR!, back: null, bottom: null });

const BACK = -1.7;

const SCENE_BUILDS: Readonly<Record<(typeof SCENES)[number], Build>> = {
  screens: (b) => {
    for (const [x, y, wide, tall, look] of [[-0.8, 1.5, 0.5, 0.42, BRIGHT], [-0.24, 1.42, 0.62, 0.54, WARM], [0.44, 1.56, 0.36, 0.3, MIDDLE], [0.44, 1.2, 0.36, 0.3, BRIGHT], [-0.8, 1.14, 0.5, 0.28, MIDDLE]] as const) box(b, [x, y, BACK + 0.04], [x + wide, y + tall, BACK + 0.1], look!, SHADE);
    box(b, [-0.8, 0.62, BACK + 0.1], [0.8, 0.74, BACK + 0.66], NEAR!, DIM);
  },
  racks: (b) => {
    for (const x of [-0.84, -0.28, 0.28]) {
      box(b, [x, 0.02, BACK + 0.04], [x + 0.5, 2.3, BACK + 0.5], NEAR!, SHADE);
      for (let unit = 0; unit < 6; unit++) box(b, [x + 0.08, 0.5 + unit * 0.29, BACK + 0.5], [x + (unit % 3 === 1 ? 0.42 : 0.26), 0.56 + unit * 0.29, BACK + 0.51], unit % 2 ? WARM : BRIGHT!);
    }
  },
  pod: (b) => {
    box(b, [-0.8, 0.5, BACK + 0.04], [0.8, 1.34, BACK + 0.3], WARM, SHADE);
    box(b, [-0.86, 0.36, BACK + 0.04], [0.86, 0.52, BACK + 0.8], NEAR!, MIDDLE);
    box(b, [-0.86, 1.32, BACK + 0.04], [0.86, 1.46, BACK + 0.8], NEAR!, DIM);
    box(b, [-0.72, 0.52, BACK + 0.3], [-0.36, 0.64, BACK + 0.7], BRIGHT!, BRIGHT);
  },
  bar: (b) => {
    for (const y of [1.02, 1.5]) {
      box(b, [-0.8, y, BACK], [0.8, y + 0.05, BACK + 0.34], WARM, SHADE);
      for (const [x, tall, look] of [[-0.66, 0.3, BRIGHT], [-0.44, 0.22, DIM], [-0.2, 0.32, MIDDLE], [0.06, 0.26, BRIGHT], [0.3, 0.32, DIM], [0.56, 0.24, MIDDLE]] as const) box(b, [x, y + 0.05, BACK + 0.08], [x + 0.12, y + 0.05 + tall, BACK + 0.2], look!);
    }
    box(b, [-0.86, 0.02, BACK + 0.5], [0.86, 0.86, BACK + 0.9], NEAR!, MIDDLE);
  },
  tank: (b) => {
    box(b, [-0.3, 0.02, BACK + 0.2], [0.3, 0.4, BACK + 0.8], NEAR!, SHADE);
    box(b, [-0.22, 0.4, BACK + 0.28], [0.22, 1.9, BACK + 0.72], WARM, WARM);
    box(b, [-0.3, 1.9, BACK + 0.2], [0.3, 2.16, BACK + 0.8], NEAR!, SHADE);
    for (const x of [-0.8, 0.58]) box(b, [x, 0.02, BACK + 0.04], [x + 0.22, 1.5, BACK + 0.3], SHADE!, DIM);
  },
  lounge: (b) => {
    box(b, [-0.7, 0.02, BACK + 0.1], [0.24, 0.44, BACK + 0.62], SHADE!, MIDDLE);
    box(b, [-0.7, 0.44, BACK + 0.06], [0.24, 0.86, BACK + 0.24], DIM!, MIDDLE);
    box(b, [0.52, 0.3, BACK + 0.06], [0.58, 2.1, BACK + 0.12], WARM, WARM);
  },
  bedroom: (b) => {
    box(b, [-0.84, 0.02, BACK + 0.06], [0.2, 0.5, BACK + 0.9], NEAR!, MIDDLE);
    box(b, [-0.84, 0.5, BACK + 0.06], [-0.76, 1.02, BACK + 0.9], SHADE!, DIM);
    box(b, [-0.72, 0.5, BACK + 0.14], [-0.36, 0.62, BACK + 0.82], BRIGHT!, BRIGHT);
    box(b, [0.42, 0.02, BACK + 0.06], [0.84, 0.62, BACK + 0.42], SHADE!, DIM);
    box(b, [0.54, 0.62, BACK + 0.16], [0.72, 0.98, BACK + 0.32], WARM, WARM);
    box(b, [0.08, 1.24, BACK + 0.02], [0.5, 1.7, BACK + 0.05], DIM!, SHADE);
  },
  desk: (b) => {
    box(b, [-0.8, 0.62, BACK + 0.1], [0.5, 0.7, BACK + 0.66], NEAR!, DIM);
    box(b, [-0.36, 0.76, BACK + 0.2], [0.14, 1.12, BACK + 0.26], BRIGHT!, SHADE);
    box(b, [-0.66, 0.7, BACK + 0.2], [-0.56, 1.2, BACK + 0.3], WARM, WARM);
    box(b, [0.58, 0.02, BACK + 0.06], [0.86, 1.5, BACK + 0.5], SHADE!, DIM);
  },
};

export const backroom = (scene: (typeof SCENES)[number] | null): Build => (b) => {
  const [front, wide, low, high] = [-WALL_HALF, 0.94, 0.02, 2.7];
  const [back, side, ground] = scene ? [MIDDLE!, DIM!, SHADE!] : [of('blueDeep'), of('graphiteDeep'), ink];
  b.quad([-wide, low, BACK], [wide, low, BACK], [wide, high, BACK], [-wide, high, BACK], flat(back));
  b.quad([-wide, low, front], [wide, low, front], [wide, low, BACK], [-wide, low, BACK], flat(ground));
  b.quad([-wide, low, front], [-wide, low, BACK], [-wide, high, BACK], [-wide, high, front], flat(side));
  b.quad([wide, low, BACK], [wide, low, front], [wide, high, front], [wide, high, BACK], flat(side));
  if (scene) SCENE_BUILDS[scene](b);
};
