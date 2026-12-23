import type { ModelBuilder, Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import type { Row } from '../body/frame.ts';
import { barrel, byFacing, decal, disc, hoop, hull, panelAt, patch, pipe, slab, type Finish } from '../kit/hardware.ts';
import { cable, cuboid, floor, GREY, hatchTape, LIFT, lit, of, RUST, skin, slide, south, STEEL, STONE, type Hue, type Pair } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';
import { diceOf, prop, type Dice, type PropDesign } from './kit.ts';

export type Tones = readonly [light: Hue, middle: Hue, deep: Hue];
type Level = readonly [height: number, spread: number];

export const OAK: Tones = ['leafLight', 'leaf', 'leafDeep'];
const CROWN: readonly Level[] = [[-0.86, 0.42], [-0.34, 0.94], [0.3, 0.92], [0.84, 0.44]];
export const TUFT: readonly Level[] = [[0, 0.72], [0.4, 1], [0.86, 0.5]];

export function lump(dice: Dice, [x, y, z]: Point, [rx, ry, rz]: Point, sides: number, levels: readonly Level[], rough = 0.14, lean: Pair = [0, 0]): Row[] {
  const turn = dice(0, Math.PI);
  return levels.map(([height, spread]) => Array.from({ length: sides }, (_, side): Point => {
    const angle = turn + (side / sides) * Math.PI * 2;
    const reach = spread * (1 + dice(-rough, rough));
    const rise = height === 0 ? 0 : height + dice(-rough, rough) * 0.6;
    return [x + Math.cos(angle) * rx * reach + lean[0] * rise, y + rise * ry, z + Math.sin(angle) * rz * reach + lean[1] * rise];
  }));
}

const foliage = (dice: Dice, [light, middle, deep]: Tones) => (facing: Point): Paint => of(facing[1] > 0.52 ? light : facing[1] < -0.2 ? deep : dice(0, 1) < 0.24 ? light : middle);

export function crown(b: ModelBuilder, dice: Dice, at: Point, size: Point, tones: Tones, sides = 6, levels = CROWN): void {
  hull(b, lump(dice, at, size, sides, levels), foliage(dice, tones), [of(tones[2]), of(tones[0])]);
}

export function rock(b: ModelBuilder, dice: Dice, [x, y, z]: Point, size: Point, look: Finish = STONE, sides = 6, lean: Pair = [0, 0]): void {
  hull(b, lump(dice, [x, y, z], size, sides, [[0, 1], [0.52, 0.92], [1, 0.52]], 0.16, lean), byFacing(look), [null, look.top]);
}

export function spike(b: ModelBuilder, dice: Dice, [x, y, z]: Point, radius: number, tall: number, lean: Pair, paint: (facing: Point) => Paint, sides = 5): void {
  const turn = dice(0, Math.PI);
  const ring = (height: number, half: number): Row => Array.from({ length: sides }, (_, side): Point => {
    const angle = turn + (side / sides) * Math.PI * 2;
    return [x + lean[0] * height + Math.cos(angle) * half, y + height * tall, z + lean[1] * height + Math.sin(angle) * half];
  });
  const apex: Point = [x + lean[0] * 1.02, y + tall, z + lean[1] * 1.02];
  hull(b, [ring(0, radius), ring(0.72, radius * 0.84), Array.from({ length: sides }, () => apex)], paint);
}

export const trunk = (b: ModelBuilder, from: Point, to: Point, radius: number, hue: Hue = 'bark', sides = 6): void =>
  barrel(b, from, to, [[0, radius * 1.7, of('barkDeep')], [0.14, radius * 1.08, of(hue)], [1, radius * 0.72, of(hue)]], { sides, flat: true });

export const limb = (b: ModelBuilder, path: readonly Point[], radius: number, hue: Hue = 'bark'): void =>
  pipe(b, path, { radius: path.map((_, step) => Math.max(0.012, radius * (1 - (step / (path.length - 1)) * 0.75))), sides: 4, paint: of(hue) });

const SHEETS: readonly Finish[] = [RUST, GREY, STEEL, { ...RUST, face: of('hazardDeep') }];

const scrapMound = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 47 + 13);
  hull(b, lump(dice, [0, 0, 0], [0.7, 0.44, 0.62], 8, [[0, 1], [0.5, 0.74], [1, 0.3]], 0.16), byFacing({ face: of('rustDeep'), top: of('rust'), under: of('rustDeep'), side: of('rustDeep') }), [null, of('rust')]);
  for (let sheet = 0; sheet < 6; sheet++) {
    const angle = (sheet / 6) * Math.PI * 2 + dice(-0.3, 0.3);
    b.at({ x: Math.sin(angle) * 0.42, y: dice(0.3, 0.5), z: Math.cos(angle) * 0.38, yaw: angle + dice(-0.3, 0.3) }, () => b.at({ pitch: -dice(0.5, 1.0), roll: dice(-0.4, 0.4) }, () => {
      const [wide, tall] = [dice(0.42, 0.72), dice(0.4, 0.62)];
      const look = SHEETS[(sheet + variant) % SHEETS.length]!;
      slab(b, [-wide / 2, -tall / 2, -0.03], [wide / 2, tall / 2, 0.03], 0, { front: sheet % 3 === 0 ? skin('corrugated', 'steelLight', 1) : look.face, back: look.side, side: look.side, top: look.top });
      if (sheet % 3 === 1) patch(b, south(0, 0, 0.03), [0, tall * 0.28], [wide * 0.8, 0.06], of('hazard'), LIFT);
      if (sheet % 3 === 2) for (const x of [-0.3, 0.3]) disc(b, south(x * wide, tall * 0.3, 0.03), 0.03, 5, of('graphiteDeep'), LIFT);
    }));
  }
  b.at({ x: -0.06, y: 0.36, z: -0.04, yaw: dice(0, 6), roll: 0.62 + dice(-0.12, 0.2) }, () => {
    for (const y of [-0.08, 0.08]) slab(b, [-0.2, y - 0.015, -0.09], [1.0, y + 0.015, 0.09], 0, of('steel'));
    slab(b, [-0.2, -0.08, -0.015], [1.0, 0.08, 0.015], 0, of('graphiteLight'));
  });
  b.at({ x: dice(-0.2, 0.2), y: 0.62, z: 0.2, yaw: dice(-0.6, 0.6), pitch: -0.4 }, () => {
    hoop(b, south(0, 0, 0), [0.12, 0.24], 0.09, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep'), back: of('steel') });
    for (let tooth = 0; tooth < 8; tooth += 2) b.at({ roll: (tooth / 8) * Math.PI * 2 }, () => cuboid(b, [0.25, -0.03, 0.045], [0.07, 0.06, 0.08], 0, STEEL));
  });
  barrel(b, [0.3, 0.3, 0.2], [0.56, 0.72, 0.4], [[0, 0.1, of('graphiteLight')], [0.8, 0.1, of('steel')], [1, 0.1, of('steel')]], { sides: 7, end: of('graphiteDeep'), flat: true });
  cable(b, [-0.56, 0.3, 0.42], [0.34, 0.66, 0.46], 0.2, 0.026, of('hazard'), 5);
});

const tyreHeap = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 53 + 14);
  const tyre = (radius: number): void => hoop(b, floor(0, 0, 0), [radius * 0.54, radius], 0.22, 9, { face: of('graphite'), outer: of('rubber'), inner: of('graphiteDeep'), back: of('rubber') });
  const layers = 3 + (variant % 2);
  for (let layer = 0; layer < layers; layer++) b.at({ x: dice(-0.07, 0.07), y: layer * 0.225, z: dice(-0.07, 0.07), yaw: dice(0, 1) }, () => tyre(0.42));
  b.at({ x: 0.36, y: 0.36, z: 0.22, roll: 1.1, yaw: dice(0.4, 0.9) }, () => b.at({ y: -0.1 }, () => tyre(0.38)));
});

const wreckedPanel = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 59 + 15);
  const [lean, tilt] = [-0.26 - dice(0, 0.14), dice(-0.1, 0.1)];
  const buried = (x: number): number => -x * Math.tan(tilt);
  b.at({ z: -0.12, pitch: lean, roll: tilt }, () => {
    hull(b, [-0.05, 0.05].map((z): Row => [[-1.08, buried(-1.08)], [1.06, buried(1.06)], [1.1, 0.98], [0.72, 1.46], [0.18, 1.26], [-0.4, 1.58], [-1.1, 1.24]].map(([x, y]): Point => [x!, y!, z])), (facing) => of(facing[1] > 0.4 ? 'enamelLight' : 'graphite'), [skin('enamel', 'enamelDark', 1), skin('enamel', 'enamel', 1)]);
    const face = south(0, 0.68, 0.05);
    script(b, slide(face, -0.1, 0.16), 'DO NOT', { size: 0.3, weight: 0.055, lift: LIFT * 2 }, of('crimson'));
    patch(b, face, [0, -0.26], [1.9, 0.09], of('hazard'), LIFT * 2);
    for (const [x, y] of [[-0.9, 0.36], [0.9, 0.12], [-0.9, -0.42], [0.9, -0.42]] as const) disc(b, slide(face, x, y), 0.045, 6, of('graphite'), LIFT * 2);
    decal(b, face, [[0.46, 0.06], [0.72, -0.1], [0.98, 0.02], [0.8, 0.2]], of('graphiteDeep'), LIFT * 2);
  });
  rock(b, dice, [-0.7, 0, 0.2], [0.32, 0.18, 0.2], { face: of('bark'), top: of('bark'), under: of('barkDeep'), side: of('barkDeep') }, 6);
  rock(b, dice, [0.5, 0, 0.16], [0.42, 0.14, 0.22], { face: of('bark'), top: of('bark'), under: of('barkDeep'), side: of('barkDeep') }, 6);
});

const overgrownPlanter = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 61 + 16);
  cuboid(b, [0, 0, 0], [0.96, 0.46, 0.96], 0.05, GREY);
  patch(b, floor(0, 0.46, 0), [0, 0], [0.8, 0.8], of('barkDeep'), LIFT);
  hatchTape(b, south(0, 0.12, 0.48), [0, 0], [0.8, 0.09]);
  crown(b, dice, [0, 0.42, 0], [0.44, 0.6, 0.42], ['pineLight', 'pine', 'pineDeep'], 7, TUFT);
  for (let tendril = 0; tendril < 5; tendril++) {
    const angle = (tendril / 5) * Math.PI * 2 + dice(-0.3, 0.3);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    limb(b, [[cos * 0.34, 0.56, sin * 0.34], [cos * 0.56, 0.5, sin * 0.56], [cos * 0.6, dice(0.02, 0.2), sin * 0.6]], 0.034, tendril % 2 ? 'leaf' : 'pine');
    spike(b, dice, [cos * 0.2, 0.8, sin * 0.2], 0.06, dice(0.24, 0.42), [cos * 0.3, sin * 0.3], (facing) => of(facing[1] > 0 ? 'leafLight' : 'leaf'), 3);
  }
  disc(b, panelAt([0.1, 1.0, 0.16], [0.2, 1, 0.5]), 0.06, 6, lit('pink'), 0.03);
});

const rubbleHeap = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 67 + 17);
  const concrete: Finish = { face: skin('concrete', 'enamelDeep', 1), top: of('enamelDeep'), under: of('enamelDark'), side: of('enamelDark') };
  hull(b, lump(dice, [0, 0, 0], [0.56, 0.36, 0.5], 7, [[0, 1], [0.56, 0.72], [1, 0.3]], 0.16), byFacing(STONE), [null, of('stoneLight')]);
  for (let block = 0; block < 4; block++) {
    const angle = (block / 4) * Math.PI * 2 + dice(-0.4, 0.4);
    b.at({ x: Math.cos(angle) * 0.28, y: dice(0.1, 0.34), z: Math.sin(angle) * 0.26, yaw: dice(0, 3), pitch: dice(-0.5, 0.5), roll: dice(-0.4, 0.4) }, () => cuboid(b, [0, 0, 0], [dice(0.3, 0.46), dice(0.16, 0.24), dice(0.24, 0.36)], 0.02, block === 0 ? concrete : GREY));
  }
  for (let bar = 0; bar < 3; bar++) {
    const x = -0.16 + bar * 0.15;
    pipe(b, [[x, 0.3, 0.04], [x + dice(0, 0.1), 0.66, 0.1], [x + dice(0.12, 0.3), dice(0.74, 0.88), dice(0.1, 0.3)]], { radius: 0.018, sides: 3, paint: of('rustLight') });
  }
});

export const GROWTH = {
  scrapMound, tyreHeap, wreckedPanel, overgrownPlanter, rubbleHeap,
} as const satisfies Readonly<Record<string, PropDesign>>;

