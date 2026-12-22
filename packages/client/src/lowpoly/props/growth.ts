import type { ModelBuilder, Paint, Point } from '../builder.ts';
import type { Row } from '../frame.ts';
import { barrel, byFacing, decal, disc, hoop, hull, panelAt, patch, pipe, slab, stencil, type Finish } from '../hardware.ts';
import { bolted, cable, CRIMSON, cuboid, floor, GREY, hatchTape, LIFT, lit, of, RUST, skin, slide, south, STEEL, STONE, type Hue, type Neon, type Pair } from '../scenery.ts';
import { script } from '../signage.ts';
import { diceOf, pick, prop, type Dice, type PropDesign } from './kit.ts';

export type Tones = readonly [light: Hue, middle: Hue, deep: Hue];
type Level = readonly [height: number, spread: number];

export const OAK: Tones = ['leafLight', 'leaf', 'leafDeep'];
const PINE: Tones = ['pineLight', 'pine', 'pineDeep'];
const BRAMBLE: Tones = ['moss', 'leaf', 'leafDeep'];
const GOLD: Tones = ['straw', 'moss', 'leafDeep'];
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

const limb = (b: ModelBuilder, path: readonly Point[], radius: number, hue: Hue = 'bark'): void =>
  pipe(b, path, { radius: path.map((_, step) => Math.max(0.012, radius * (1 - (step / (path.length - 1)) * 0.75))), sides: 4, paint: of(hue) });

function tag(b: ModelBuilder, at: Point, out: Point, text: string, neon: Neon): void {
  const wide = Math.max(0.24, text.length * 0.066);
  const board = bolted(b, panelAt(at, out), [0, 0], [wide, 0.17], 0.03, 0, { face: of('enamel'), top: of('enamelLight'), under: of('enamelDeep'), side: of('enamelDark') });
  stencil(b, slide(board, 0, 0.03), text, { cell: 0.0157, lift: LIFT }, of('graphite'));
  patch(b, board, [0, -0.052], [wide - 0.06, 0.024], lit(neon), LIFT);
}

const broadleafTree = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 7 + 1);
  const [bend, tall] = [dice(-0.14, 0.14), dice(1.12, 1.34)];
  trunk(b, [0, 0, 0], [bend, tall, 0.04], 0.14);
  for (let root = 0; root < 3; root++) {
    const angle = dice(0, 1) + root * 2.1;
    spike(b, dice, [Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2], 0.09, 0.2, [-Math.cos(angle) * 0.1, -Math.sin(angle) * 0.1], () => of('barkDeep'), 4);
  }
  limb(b, [[bend * 0.6, tall * 0.66, 0], [bend + 0.36, tall + 0.16, 0.1]], 0.07);
  limb(b, [[bend * 0.6, tall * 0.74, 0], [bend - 0.36, tall + 0.2, -0.08]], 0.07);
  crown(b, dice, [bend, tall + 0.66, 0], [0.7, 0.66, 0.66], OAK, 7);
  crown(b, dice, [bend + dice(0.36, 0.46), tall + dice(0.18, 0.34), dice(0.1, 0.26)], [0.42, 0.36, 0.4], OAK);
  crown(b, dice, [bend - dice(0.38, 0.48), tall + dice(0.26, 0.42), -dice(0.04, 0.22)], [0.42, 0.38, 0.4], OAK);
  tag(b, [bend * 0.4, 0.78, 0.13], [0.1, 0, 1], 'S-01', 'green');
});

const birchTree = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 5 + 3);
  const stems = 1 + (variant % 3);
  for (let stem = 0; stem < stems; stem++) {
    const [x, z] = stem === 0 ? [0, 0] : [stem === 1 ? 0.26 : -0.2, stem === 1 ? 0.14 : 0.2];
    const [lean, tall] = [dice(-0.12, 0.16) + x * 0.4, stem === 0 ? dice(1.9, 2.1) : dice(1.2, 1.5)];
    const radius = stem === 0 ? 0.085 : 0.06;
    barrel(b, [x, 0, z], [x + lean, tall, z], [[0, radius * 1.5, of('barkDeep')], [0.09, radius, of('birch')], [1, radius * 0.55, of('birch')]], { sides: 6, flat: true });
    for (let band = 0; band < 4; band++) {
      const share = 0.2 + band * 0.18 + dice(-0.05, 0.05);
      const angle = dice(-0.9, 0.9) + (band % 2 ? Math.PI : 0);
      const [px, py, pz] = [x + lean * share, tall * share, z];
      decal(b, panelAt([px + Math.sin(angle) * radius * 0.98, py, pz + Math.cos(angle) * radius * 0.98], [Math.sin(angle), 0, Math.cos(angle)]), [[-0.05, -0.02], [0.05, -0.008], [0.05, 0.02], [-0.05, 0.01]], of('barkDeep'), LIFT);
    }
    const top = tall;
    crown(b, dice, [x + lean, top + 0.12, z], [0.32, 0.44, 0.3], GOLD, 6);
    if (stem > 0) continue;
    limb(b, [[x + lean * 0.7, top * 0.7, z], [x + lean + 0.3, top * 0.86, z + 0.08]], 0.035, 'birch');
    crown(b, dice, [x + lean + 0.34, top * 0.88, z + 0.1], [0.24, 0.26, 0.24], GOLD, 5);
    crown(b, dice, [x + lean - 0.24, top * 0.96, z - 0.08], [0.22, 0.24, 0.22], GOLD, 5);
  }
});

const orchardTree = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 3 + 11);
  const lean = dice(-0.12, 0.12);
  trunk(b, [0, 0, 0], [lean, 0.78, 0], 0.11);
  for (const [dx, dz] of [[0.34, 0.14], [-0.34, 0.06], [0.02, -0.3]] as const) limb(b, [[lean * 0.8, 0.64, 0], [lean + dx * 0.6, 0.94, dz * 0.6], [lean + dx, 1.22, dz]], 0.055);
  crown(b, dice, [lean, 1.42, 0], [0.62, 0.42, 0.58], OAK, 7);
  crown(b, dice, [lean + 0.36, 1.22, 0.16], [0.32, 0.26, 0.32], OAK, 5);
  crown(b, dice, [lean - 0.36, 1.26, 0.04], [0.32, 0.28, 0.32], OAK, 5);
  for (let apple = 0; apple < 7; apple++) {
    const angle = dice(0, Math.PI * 2);
    const [reach, y] = [dice(0.48, 0.62), dice(1.08, 1.42)];
    cuboid(b, [lean + Math.cos(angle) * reach, y, Math.sin(angle) * reach], [0.1, 0.1, 0.1], 0.02, apple === 0 ? { face: of('straw'), top: of('straw'), under: of('strawDeep'), side: of('strawDeep') } : CRIMSON);
  }
  limb(b, [[lean + 0.52, 0, 0.3], [lean + 0.3, 1.1, 0.16]], 0.03, 'bone');
  tag(b, [lean * 0.4, 0.46, 0.115], [0, 0, 1], 'CO-OP', 'amber');
});

const windbentPine = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 11 + 2);
  const spine: Point[] = [[0, 0, 0], [0.08, 0.72, 0], [0.24, 1.44, 0], [0.52, 2.2, 0], [0.92, 2.84, 0]];
  pipe(b, spine, { radius: [0.17, 0.12, 0.1, 0.07, 0.03], sides: 6, paint: (band) => of(band === 0 ? 'barkDeep' : 'bark') });
  const tiers: readonly (readonly [Point, Point])[] = [
    [[0.34, 1.14, 0.06], [0.62, 0.2, 0.52]],
    [[0.5, 1.66, -0.04], [0.56, 0.22, 0.46]],
    [[0.7, 2.14, 0.02], [0.46, 0.22, 0.38]],
    [[0.94, 2.62, 0], [0.32, 0.26, 0.26]],
  ];
  for (const [[x, y, z], size] of tiers) hull(b, lump(dice, [x, y, z], size, 6, [[-0.5, 0.86], [0.1, 1], [1, 0.34]], 0.16, [0.22, 0]), foliage(dice, PINE), [of('pineDeep'), of('pineLight')]);
  limb(b, [[0.06, 0.6, 0], [-0.2, 0.86, 0.1]], 0.04, 'bone');
  if (variant % 3 === 0) hoop(b, floor(0.05, 0.94, 0), [0.1, 0.155], 0.05, 6, { face: of('hazard'), outer: of('hazard'), back: of('hazardDeep') });
});

const deadTree = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 13 + 5);
  const lean = dice(-0.2, 0.2);
  barrel(b, [0, 0, 0], [lean, 1.5, 0], [[0, 0.24, of('barkDeep')], [0.12, 0.14, of('bone')], [0.44, 0.13, of('rust')], [0.56, 0.115, of('bone')], [1, 0.08, of('bone')]], { sides: 6, flat: true });
  const arms = 5;
  for (let arm = 0; arm < arms; arm++) {
    const angle = (arm / arms) * Math.PI * 2 + dice(-0.4, 0.4);
    const [from, reach, rise] = [dice(0.8, 1.45), dice(0.4, 0.74), dice(0.5, 1.1)];
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const base: Point = [lean * (from / 1.5), from, 0];
    const elbow: Point = [base[0] + cos * reach * 0.6, from + rise * 0.35, sin * reach * 0.6];
    const tip: Point = [base[0] + cos * reach, Math.min(2.7, from + rise), sin * reach];
    limb(b, [base, elbow, tip], 0.06, arm % 2 ? 'bone' : 'birch');
    limb(b, [elbow, [elbow[0] + cos * 0.3 - sin * 0.16, elbow[1] + 0.1, elbow[2] + sin * 0.3 + cos * 0.16]], 0.032, 'bone');
  }
  for (let streak = 0; streak < 3; streak++) decal(b, panelAt([lean * 0.3 + (streak - 1) * 0.06, 0.62 + streak * 0.2, 0.135], [(streak - 1) * 0.4, 0, 1]), [[-0.02, -0.2], [0.02, -0.14], [0.03, 0.16], [-0.03, 0.12]], of('rustLight'), LIFT);
});

const bush = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 17 + 4);
  crown(b, dice, [0, 0, 0], [0.5, 0.74, 0.46], BRAMBLE, 7, TUFT);
  crown(b, dice, [0.32, 0, 0.18], [0.3, 0.46, 0.3], BRAMBLE, 5, TUFT);
  crown(b, dice, [-0.32, 0, -0.1], [0.3, 0.52, 0.32], ['pineLight', 'pine', 'pineDeep'], 5, TUFT);
  for (let leaf = 0; leaf < 6; leaf++) {
    const angle = (leaf / 6) * Math.PI * 2 + dice(-0.3, 0.3);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const root: Point = [cos * 0.3, dice(0.3, 0.52), sin * 0.28];
    spike(b, dice, root, 0.045, dice(0.24, 0.42), [cos * 0.26, sin * 0.26], (facing) => (leaf % 3 === 0 ? of('plumLight') : of(facing[1] > 0 ? 'rose' : 'plum')), 3);
  }
  for (let bud = 0; bud < 2; bud++) disc(b, panelAt([dice(-0.2, 0.2), 0.62, dice(-0.1, 0.24)], [dice(-0.4, 0.4), 1, 0.5]), 0.035, 5, lit('violet'), 0.05);
});

const hedgerow = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 19 + 6);
  const across: readonly Pair[] = [[0.25, 0], [0.31, 0.32], [0.27, 0.8], [0.14, 1.06], [-0.14, 1.08], [-0.27, 0.78], [-0.31, 0.3], [-0.25, 0]];
  const steps = 5;
  const rows = Array.from({ length: steps }, (_, step): Row => {
    const end = step === 0 || step === steps - 1;
    return across.map(([z, y]): Point => [-0.58 + (step / (steps - 1)) * 1.16, y === 0 ? 0 : y * (end ? 0.94 : 1 + dice(-0.08, 0.12)), z * (end ? 0.9 : 1 + dice(-0.12, 0.2))]);
  });
  hull(b, rows, foliage(dice, BRAMBLE), [of('leafDeep'), of('leafDeep')]);
  for (const x of [-0.46, 0.02, 0.5]) limb(b, [[x, 0, 0.29], [x + 0.05, 0.44, 0.33]], 0.03, 'barkDeep');
  for (let bloom = 0; bloom < 4; bloom++) disc(b, panelAt([dice(-0.46, 0.46), dice(0.3, 0.86), 0.34], [0, 0.2, 1]), 0.04, 5, of(bloom % 2 ? 'rose' : 'cream'));
});

const fieldWall = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 23 + 7);
  for (const [row, [count, y, tall, deep]] of ([[4, 0, 0.27, 0.42], [3, 0.26, 0.24, 0.36], [4, 0.49, 0.2, 0.3]] as const).entries()) {
    const wide = 1.2 / count;
    for (let index = 0; index < count; index++) {
      const width = wide * dice(0.86, 0.98);
      b.at({ x: -0.6 + wide * (index + 0.5), y, z: dice(-0.03, 0.03), yaw: dice(-0.08, 0.08) }, () => cuboid(b, [0, 0, 0], [width, tall * dice(0.92, 1.1), deep * dice(0.88, 1.06)], row === 2 ? 0.045 : 0, pick(dice, [STONE, STONE, GREY, { ...STONE, face: of('stoneLight') }])));
    }
  }
  if (variant % 2) patch(b, south(0.2, 0.36, 0.2), [0, 0], [0.16, 0.06], of('moss'), LIFT);
  crown(b, dice, [dice(-0.4, 0.4), 0.62, 0.02], [0.16, 0.14, 0.14], ['moss', 'moss', 'leafDeep'], 5, TUFT);
});

const hayBale = prop((b, _moving, variant) => {
  const dice = diceOf(variant + 31);
  b.at({ yaw: dice(-0.2, 0.2) }, () => {
    barrel(b, [-0.4, 0.44, 0], [0.4, 0.44, 0], [[0, 0.4, of('strawDeep')], [0.06, 0.45, of('straw')], [0.26, 0.46, of('strawDeep')], [0.34, 0.46, of('straw')], [0.66, 0.46, of('strawDeep')], [0.74, 0.46, of('straw')], [0.94, 0.45, of('strawDeep')], [1, 0.4, of('strawDeep')]], { sides: 10, start: of('straw'), end: of('straw'), flat: true });
    for (const way of [-1, 1]) {
      const end = panelAt([way * 0.4, 0.44, 0], [way, 0, 0]);
      for (const radius of [0.12, 0.27]) hoop(b, end, [radius, radius + 0.035], LIFT, 8, { face: of('strawDeep') });
    }
    if (variant % 2) tag(b, [0.12, 0.56, 0.45], [0, 0.3, 1], 'Q-31', 'red');
  });
});

const boulder = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 29 + 8);
  rock(b, dice, [0, 0, 0], [dice(0.46, 0.58), dice(0.58, 0.78), dice(0.36, 0.46)], STONE, 7, [dice(-0.08, 0.08), 0]);
  rock(b, dice, [dice(0.34, 0.44), 0, dice(0.16, 0.28)], [0.2, dice(0.2, 0.3), 0.18], STONE, 5);
  if (variant % 2) rock(b, dice, [-0.42, 0, 0.2], [0.14, 0.16, 0.14], STONE, 5);
  if (variant % 4 === 0) crown(b, dice, [-0.1, 0.52, -0.04], [0.26, 0.14, 0.2], ['moss', 'moss', 'moss'], 6, TUFT);
});

const rockOutcrop = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 31 + 9);
  const plates = 4;
  for (let plate = 0; plate < plates; plate++) {
    const [x, tall] = [-0.6 + plate * 0.4, [1.1, 1.9, 1.5, 0.8][(plate + variant) % plates]!];
    hull(b, lump(dice, [x, 0, dice(-0.14, 0.14)], [0.3, tall, dice(0.52, 0.72)], 6, [[0, 1], [0.34, 1.02], [0.38, 0.88], [0.7, 0.84], [1, 0.4]], 0.1, [0.34, 0]), (facing, band) => (facing[1] > 0.45 ? of('stoneLight') : of(band === 1 ? 'stoneDeep' : band % 2 ? 'stone' : 'stoneDeep')), [null, of('stoneLight')]);
  }
  for (let chip = 0; chip < 3; chip++) rock(b, dice, [dice(-0.7, 0.7), 0, dice(0.56, 0.78)], [0.16, 0.18, 0.14], STONE, 5);
});

const obsidianOutcrop = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 37 + 10);
  const glass = (facing: Point): Paint => (facing[1] > 0.5 ? of('plumLight') : dice(0, 1) < 0.22 ? of('obsidianLight') : of('obsidian'));
  const spurs: readonly (readonly [number, number, number, number])[] = [[0, 0, 0.32, 2.2], [0.42, 0.2, 0.24, 1.5], [-0.44, 0.1, 0.25, 1.7], [0.14, -0.46, 0.22, 1.2], [-0.2, 0.52, 0.2, 0.95], [0.6, -0.24, 0.16, 0.8]];
  for (const [x, z, radius, tall] of spurs) spike(b, dice, [x, 0, z], radius, tall * dice(0.86, 1.06), [x * 0.7 + dice(-0.1, 0.1), z * 0.6], glass, 5);
  if (variant % 2 === 0) decal(b, panelAt([0.02, 0.8, 0.34], [0, 0.12, 1]), [[-0.03, -0.4], [0.05, -0.1], [0.0, 0.16], [0.06, 0.46], [-0.04, 0.2], [0.0, -0.1]], lit('violet'), LIFT);
});

const glassCrystals = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 41 + 11);
  const warm = variant % 4 === 3;
  const paint = (facing: Point): Paint => of(facing[1] > 0.5 ? (warm ? 'plumLight' : 'shardLight') : dice(0, 1) < 0.35 ? (warm ? 'plumLight' : 'shardLight') : warm ? 'plum' : 'shard');
  const count = 4 + (variant % 3);
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2 + dice(-0.3, 0.3);
    const reach = index === 0 ? 0 : dice(0.24, 0.4);
    const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const [tall, radius] = index === 0 ? [dice(1.5, 1.9), 0.17] : [dice(0.5, 1.15), dice(0.08, 0.13)];
    const lean: Pair = [x * 0.8, z * 0.8];
    spike(b, dice, [x, 0, z], radius, tall, lean, paint, 5);
    if (index > 2) continue;
    spike(b, dice, [x + lean[0] * 0.72, tall * 0.72, z + lean[1] * 0.72], radius * 0.88, tall * 0.31, [lean[0] * 0.31, lean[1] * 0.31], () => lit(warm ? 'violet' : 'cyan'), 5);
  }
});

const fusedShards = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 43 + 12);
  const paint = (facing: Point): Paint => of(facing[1] > 0.45 ? 'shardLight' : dice(0, 1) < 0.4 ? 'shard' : 'shardDeep');
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2 + dice(-0.4, 0.4);
    const reach = index === 0 ? 0 : dice(0.1, 0.24);
    const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const half = index === 0 ? 0.13 : dice(0.07, 0.12);
    const tip: Point = [x * 1.9 + dice(-0.05, 0.05), index === 0 ? dice(0.42, 0.62) : dice(0.12, 0.34), z * 1.9 + dice(-0.05, 0.05)];
    const base = [0, 2.1, 4.2].map((turn): Point => [x + Math.cos(turn + angle) * half, 0, z + Math.sin(turn + angle) * half]);
    hull(b, [base, base.map(() => tip)], paint);
  }
  decal(b, floor(0, 0, 0), [[-0.34, -0.1], [-0.08, -0.32], [0.3, -0.2], [0.36, 0.12], [0.04, 0.34], [-0.26, 0.24]], of('shardDeep'), LIFT);
});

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

const ruinWall = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 71 + 18);
  const heights = [1.5, 1.86, 1.1, 0.66];
  const order = variant % 2 ? [...heights].reverse() : heights;
  order.forEach((tall, column) => {
    const x = -0.6 + column * 0.4;
    let y = 0;
    for (let course = 0; y < tall - 0.1; course++) {
      const height = Math.min(tall - y, 0.34);
      const slip = dice(-0.03, 0.03);
      cuboid(b, [x + (course % 2 ? 0.05 : -0.03), y, slip], [0.39, height - 0.015, 0.5], y + height >= tall - 0.02 ? 0.05 : 0, pick(dice, [STONE, STONE, { ...STONE, face: of('stoneLight') }]));
      y += height;
    }
  });
  const low = variant % 2 ? 0.2 : -0.2;
  stencil(b, south(low, 0.5, 0.29), String(107 + variant * 31), { cell: 0.035, lift: LIFT }, of('graphiteDeep'));
  crown(b, dice, [low * 2.6, 0, 0.3], [0.22, 0.24, 0.16], BRAMBLE, 5, TUFT);
  limb(b, [[low * 1.8, 0, 0.29], [low * 1.5, 0.6, 0.3], [low * 1.9, 1.05, 0.28]], 0.03, 'leaf');
  rock(b, dice, [-low * 3, 0, 0.44], [0.16, 0.18, 0.14], STONE, 5);
});

const treeStump = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 73 + 19);
  const tall = dice(0.36, 0.5);
  barrel(b, [0, 0, 0], [0, tall, 0], [[0, 0.44, of('barkDeep')], [0.4, 0.31, of('bark')], [1, 0.29, of('bark')]], { sides: 8, end: of('bone'), flat: true });
  for (const [radius, hue] of [[0.21, 'strawDeep'], [0.13, 'strawDeep'], [0.05, 'barkDeep']] as const) hoop(b, floor(0, tall, 0), [radius, radius + 0.022], LIFT, 8, { face: of(hue) });
  for (let root = 0; root < 4; root++) {
    const angle = root * 1.57 + dice(-0.4, 0.4);
    spike(b, dice, [Math.cos(angle) * 0.38, 0, Math.sin(angle) * 0.38], 0.09, 0.2, [-Math.cos(angle) * 0.14, -Math.sin(angle) * 0.14], () => of('barkDeep'), 4);
  }
  if (variant % 3 === 0) crown(b, dice, [0.32, 0, 0.26], [0.16, 0.2, 0.16], BRAMBLE, 5, TUFT);
});

const fallenLog = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 79 + 20);
  b.at({ yaw: dice(-0.16, 0.16) }, () => {
    barrel(b, [-0.86, 0.26, 0], [0.86, 0.22, 0], [[0, 0.27, of('bark')], [0.3, 0.24, of('barkDeep')], [0.36, 0.25, of('bark')], [0.8, 0.22, of('bark')], [1, 0.2, of('bark')]], { sides: 8, start: of('bone'), end: of('bone'), flat: true });
    hoop(b, panelAt([-0.86, 0.26, 0], [-1, 0, 0]), [0.14, 0.17], LIFT, 8, { face: of('strawDeep') });
    disc(b, panelAt([0.86, 0.22, 0], [1, 0, 0]), 0.12, 7, of('barkDeep'), LIFT);
    limb(b, [[0.2, 0.36, 0.06], [0.32, 0.66, 0.16], [0.28, 0.9, 0.2]], 0.06);
    limb(b, [[-0.4, 0.36, -0.08], [-0.56, 0.58, -0.22]], 0.05);
    for (const x of [-0.5, 0.02, 0.5]) crown(b, dice, [x, 0.38, dice(-0.06, 0.08)], [dice(0.16, 0.24), 0.14, 0.18], ['moss', 'moss', 'leafDeep'], 5, TUFT);
    for (let cap = 0; cap < 3; cap++) b.at({ x: -0.62 + cap * 0.1, y: 0.2 + cap * 0.07, z: 0.23, pitch: 0.2 }, () => disc(b, floor(0, 0, 0), 0.07, 6, lit(variant % 2 ? 'dimCyan' : 'dimViolet'), LIFT));
  });
});

const blade = (b: ModelBuilder, dice: Dice, [x, z]: Pair, tall: number, reach: number, angle: number, paint: Paint, half = 0.022): void => {
  const tip: Point = [x + Math.cos(angle) * reach, tall, z + Math.sin(angle) * reach];
  const turn = dice(0, 2);
  const base = [0, 2.1, 4.2].map((step): Point => [x + Math.cos(turn + step) * half, 0, z + Math.sin(turn + step) * half]);
  hull(b, [base, base.map(() => tip)], () => paint);
};

const PETALS: readonly Hue[] = ['rose', 'cream', 'plumLight', 'shardLight', 'straw'];

const wildflowers = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 83 + 21);
  const hue = PETALS[variant % PETALS.length]!;
  for (let stem = 0; stem < 6; stem++) {
    const angle = (stem / 6) * Math.PI * 2 + dice(-0.4, 0.4);
    const reach = dice(0.08, 0.38);
    const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const tall = dice(0.18, 0.36);
    blade(b, dice, [x, z], tall, 0.05, angle, of('leaf'), 0.018);
    const head: Point = [x + Math.cos(angle) * 0.05, tall - 0.01, z + Math.sin(angle) * 0.05];
    const petals = panelAt(head, [Math.cos(angle) * 0.4, 1, Math.sin(angle) * 0.4]);
    disc(b, petals, dice(0.06, 0.085), 5, of(stem === 3 ? 'ink' : hue), LIFT, dice(0, 1));
    disc(b, petals, 0.022, 4, stem % 3 === 0 ? lit('amber') : of('strawDeep'), LIFT * 2);
  }
  for (let leaf = 0; leaf < 4; leaf++) blade(b, dice, [dice(-0.24, 0.24), dice(-0.24, 0.24)], dice(0.1, 0.2), 0.1, dice(0, 6.2), of(leaf % 2 ? 'leafLight' : 'leaf'), 0.026);
});

const tallGrass = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 89 + 22);
  const tones: readonly Hue[] = variant % 3 === 2 ? ['straw', 'strawDeep', 'moss'] : ['moss', 'leaf', 'pine'];
  for (let index = 0; index < 9; index++) {
    const angle = (index / 9) * Math.PI * 2 + dice(-0.3, 0.3);
    const reach = dice(0.02, 0.24);
    blade(b, dice, [Math.cos(angle) * reach, Math.sin(angle) * reach], dice(0.36, 0.76), dice(0.08, 0.26), angle, of(tones[index % tones.length]!), dice(0.024, 0.036));
  }
  if (variant % 2) for (let head = 0; head < 2; head++) blade(b, dice, [dice(-0.1, 0.1), dice(-0.1, 0.1)], dice(0.7, 0.86), 0.12, dice(0, 6), of('straw'), 0.014);
});

export const GROWTH = { broadleafTree, birchTree, orchardTree, windbentPine, deadTree, bush, hedgerow, fieldWall, hayBale, boulder, rockOutcrop, obsidianOutcrop, glassCrystals, fusedShards, scrapMound, tyreHeap, wreckedPanel, overgrownPlanter, rubbleHeap, ruinWall, treeStump, fallenLog, wildflowers, tallGrass } as const satisfies Readonly<Record<string, PropDesign>>;

