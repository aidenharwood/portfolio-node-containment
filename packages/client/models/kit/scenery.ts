import type { ModelBuilder, Paint } from './builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { TEXTURE } from '../../src/lowpoly/textureIds.ts';
import { colourOf } from '../../src/lowpoly/colour.ts';
import type { Row } from '../body/frame.ts';
import { barrel, byFacing, chamfered, decal, drawn, fitting, hoop, hull, panelAt, patch, pipe, plateLook, ribbon, sag, slab, slabLook, spot, sum, times, type Finish, type Outline, type Panel, type SlabLook } from './hardware.ts';

export const HUE = {
  enamel: colourOf('#bcc5c9'),
  enamelLight: colourOf('#dfe5e7'),
  enamelDeep: colourOf('#87929a'),
  enamelDark: colourOf('#525c64'),
  graphite: colourOf('#2b3036'),
  graphiteLight: colourOf('#414951'),
  graphiteDeep: colourOf('#16191d'),
  steel: colourOf('#5c646c'),
  steelLight: colourOf('#868e96'),
  rubber: colourOf('#1d1f23'),
  glass: colourOf('#0b1016'),
  sheen: colourOf('#33475a'),
  ink: colourOf('#dfe4e6'),
  hazard: colourOf('#e08a12'),
  hazardDeep: colourOf('#8a5412'),
  plum: colourOf('#4b3462'),
  plumLight: colourOf('#6a4c86'),
  plumDeep: colourOf('#2c1e3c'),
  blue: colourOf('#2a4d6b'),
  blueLight: colourOf('#3f6c90'),
  blueDeep: colourOf('#182c3f'),
  rust: colourOf('#7a4532'),
  rustLight: colourOf('#9c6044'),
  rustDeep: colourOf('#46271e'),
  crimson: colourOf('#7d1f35'),
  scarlet: colourOf('#a8221c'),
  scarletLight: colourOf('#cf3f2c'),
  scarletDeep: colourOf('#5c1416'),
  teal: colourOf('#1f5c5a'),
  tealLight: colourOf('#2f817b'),
  tealDeep: colourOf('#123634'),
  ochre: colourOf('#b3782a'),
  cream: colourOf('#cbbf9e'),
  rose: colourOf('#a83a62'),
  navy: colourOf('#1d2c4c'),
  leaf: colourOf('#2f7d4f'),
  leafDeep: colourOf('#1c4c33'),
  leafLight: colourOf('#58a65c'),
  pine: colourOf('#23655a'),
  pineLight: colourOf('#3b8a74'),
  pineDeep: colourOf('#143d3a'),
  moss: colourOf('#5b7a38'),
  straw: colourOf('#b59a55'),
  strawDeep: colourOf('#78643a'),
  bark: colourOf('#5a4338'),
  barkDeep: colourOf('#35272a'),
  birch: colourOf('#c3beb0'),
  bone: colourOf('#9a8f80'),
  stone: colourOf('#6a6d72'),
  stoneLight: colourOf('#8b8d8e'),
  stoneDeep: colourOf('#44474f'),
  obsidian: colourOf('#1c1b2c'),
  obsidianLight: colourOf('#3d3a5c'),
  shard: colourOf('#3a5f86'),
  shardLight: colourOf('#79b4d6'),
  shardDeep: colourOf('#22304f'),
  white: colourOf('#ffffff'),
  tint: colourOf('#8fd8e6'),
} as const;

export const NEON = {
  pink: colourOf('#ff288f'),
  cyan: colourOf('#35d6ff'),
  orange: colourOf('#ff661e'),
  amber: colourOf('#ffae2e'),
  red: colourOf('#ff2438'),
  green: colourOf('#38f59a'),
  violet: colourOf('#a45bff'),
  warm: colourOf('#ffcf8a'),
  cold: colourOf('#d6f0ff'),
  lime: colourOf('#c2f53a'),
  night: colourOf('#14304a'),
  dimWarm: colourOf('#9c6428'),
  dimCyan: colourOf('#1a6a80'),
  dimPink: colourOf('#8a2456'),
  dimGreen: colourOf('#1c7a52'),
  dimViolet: colourOf('#5a2ea0'),
} as const;

export type Hue = keyof typeof HUE;
export type Neon = keyof typeof NEON;

export const of = (hue: Hue, extra: Omit<Paint, 'colour'> = {}): Paint => ({ colour: HUE[hue], ...extra });
export const lit = (neon: Neon): Paint => ({ colour: NEON[neon], glow: true });
export const skin = (texture: keyof typeof TEXTURE, hue: Hue = 'white', repeat = 1): Paint => ({ colour: HUE[hue], texture: TEXTURE[texture], repeat });
export const pane = (hue: Hue, opacity: number): Paint => ({ colour: HUE[hue], opacity, flat: true });

const finish = (face: Hue, top: Hue, under: Hue, side: Hue): Finish => ({ face: of(face), top: of(top), under: of(under), side: of(side) });

export const ENAMEL = finish('enamel', 'enamelLight', 'enamelDeep', 'enamelDark');
export const GREY = finish('enamelDark', 'enamelDeep', 'graphiteLight', 'graphite');
export const DARK = finish('graphite', 'graphiteLight', 'graphiteDeep', 'graphiteDeep');
export const SOFT = finish('graphiteLight', 'steel', 'graphite', 'graphiteDeep');
export const STEEL = finish('steel', 'steelLight', 'graphiteLight', 'graphiteLight');
export const AMBER = finish('hazard', 'hazard', 'hazardDeep', 'graphiteDeep');
export const PLUM = finish('plum', 'plumLight', 'plumDeep', 'plumDeep');
export const BLUE = finish('blue', 'blueLight', 'blueDeep', 'blueDeep');
export const RUST = finish('rust', 'rustLight', 'rustDeep', 'rustDeep');
export const CRIMSON = finish('crimson', 'crimson', 'graphiteDeep', 'graphiteDeep');
export const TEAL = finish('teal', 'tealLight', 'tealDeep', 'tealDeep');
export const STONE = finish('stone', 'stoneLight', 'stoneDeep', 'stoneDeep');
export const OBSIDIAN = finish('obsidian', 'obsidianLight', 'graphiteDeep', 'obsidian');
export const WOOD = finish('bark', 'bone', 'barkDeep', 'barkDeep');

export const SOUTH: Point = [0, 0, 1];
export const NORTH: Point = [0, 0, -1];
export const EAST: Point = [1, 0, 0];
export const WEST: Point = [-1, 0, 0];
export const UP: Point = [0, 1, 0];

export const LIFT = 0.008;

export const south = (x: number, y: number, z: number): Panel => panelAt([x, y, z], SOUTH);
export const north = (x: number, y: number, z: number): Panel => panelAt([x, y, z], NORTH);
export const east = (x: number, y: number, z: number): Panel => panelAt([x, y, z], EAST);
export const west = (x: number, y: number, z: number): Panel => panelAt([x, y, z], WEST);
export const floor = (x: number, y: number, z: number): Panel => panelAt([x, y, z], UP, NORTH);
export const under = (x: number, y: number, z: number): Panel => panelAt([x, y, z], [0, -1, 0], NORTH);
export const quarter = (panel: Panel): Panel => ({ ...panel, right: panel.up, up: times(panel.right, -1) });
export const ringAt = (x: number, y: number, z: number, half: number, cut = half * 0.4, squash = 1): Row => chamfered([0, 0], [half * 2, half * 2 * squash], cut).map(([u, v]): Point => [x + u, y, z + v]);
export const slide = (panel: Panel, x: number, y: number, lift = 0): Panel => ({ ...panel, centre: spot(panel, x, y, lift) });

export type Pair = readonly [number, number];

export const cuboid = (b: ModelBuilder, [x, y, z]: Point, [wide, tall, deep]: Point, bevel: number, look: Finish, extra?: SlabLook): void =>
  slab(b, [x - wide / 2, y, z - deep / 2], [x + wide / 2, y + tall, z + deep / 2], bevel, slabLook(look, extra));

export const bolted = (b: ModelBuilder, panel: Panel, at: Pair, size: Pair, depth: number, bevel: number, look: Finish): Panel => fitting(b, panel, at, size, depth, bevel, plateLook(look));

export function moulded(b: ModelBuilder, profile: Outline, from: number, to: number, bevel: number, look: Finish, caps: readonly [Paint | null, Paint | null] = [look.side, look.face]): void {
  hull(b, drawn(profile, from, to, bevel), byFacing(look), caps);
}

export function turnedProfile(b: ModelBuilder, profile: Outline, from: number, to: number, bevel: number, look: Finish, caps?: readonly [Paint | null, Paint | null]): void {
  b.at({ yaw: Math.PI / 2 }, () => moulded(b, profile, from, to, bevel, look, caps));
}

export const glint = (b: ModelBuilder, panel: Panel, at: Pair, size: Pair, neon: Neon, lift = LIFT): void => patch(b, panel, at, size, lit(neon), lift);

export function outlined(b: ModelBuilder, panel: Panel, [x, y]: Pair, [wide, tall]: Pair, cut: number, weight: number, paint: Paint, lift = LIFT): void {
  ribbon(b, panel, cut > 0 ? chamfered([x, y], [wide, tall], cut) : [[x + wide / 2, y - tall / 2], [x + wide / 2, y + tall / 2], [x - wide / 2, y + tall / 2], [x - wide / 2, y - tall / 2]], weight, paint, { closed: true, lift });
}

export function cable(b: ModelBuilder, from: Point, to: Point, drop: number, radius = 0.018, paint: Paint = of('rubber'), steps = 6): void {
  pipe(b, sag(from, to, drop, steps), { radius, sides: 3, paint });
}

export function run(b: ModelBuilder, path: readonly Point[], radius: number, look: Hue, collar?: Hue): void {
  pipe(b, path, { radius, sides: 6, paint: of(look) });
  if (!collar) return;
  for (const [index, point] of path.entries()) {
    const next = path[index + 1];
    if (!next) continue;
    const way = [next[0] - point[0], next[1] - point[1], next[2] - point[2]] as const;
    const reach = Math.hypot(...way);
    const middle = sum(point, times(way, 0.5));
    const half = times(way, 0.04 / reach);
    barrel(b, sum(middle, times(half, -1)), sum(middle, half), [[0, radius * 1.45, of(collar)], [1, radius * 1.45, of(collar)]], { sides: 6, start: of('graphiteLight'), end: of('graphiteLight'), flat: true });
  }
}

export function fan(b: ModelBuilder, panel: Panel, radius: number, turn = 0): void {
  hoop(b, panel, [radius * 0.84, radius], radius * 0.18, 8, { face: of('steel'), outer: of('graphiteLight'), inner: of('graphiteDeep') });
  decal(b, panel, chamfered([0, 0], [radius * 1.7, radius * 1.7], radius * 0.5), of('graphiteDeep'), LIFT);
  for (let blade = 0; blade < 4; blade++) {
    const angle = turn + (blade / 4) * Math.PI * 2;
    const point = (reach: number, swing: number): Pair => [Math.cos(angle + swing) * reach * radius, Math.sin(angle + swing) * reach * radius];
    decal(b, panel, [point(0.12, -0.6), point(0.78, -0.24), point(0.78, 0.24), point(0.12, 0.6)], of('graphiteLight'), LIFT * 2);
  }
}

export function cooler(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, depth: number, look: Finish = SOFT): Panel {
  const face = bolted(b, panel, [0, 0], [wide, tall], depth, 0.03, look);
  fan(b, slide(face, -wide * 0.18, 0), Math.min(tall * 0.4, wide * 0.28), wide);
  for (let slot = 0; slot < 4; slot++) patch(b, face, [wide * 0.32, (slot - 1.5) * tall * 0.17], [wide * 0.2, tall * 0.07], of('graphiteDeep'), LIFT);
  return face;
}

export function screen(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, neon: Neon, seed: number): void {
  patch(b, panel, [0, 0], [wide, tall], of('glass'), LIFT);
  outlined(b, panel, [0, 0], [wide - 0.03, tall - 0.03], 0, 0.014, lit(neon), LIFT * 2);
  const rows = Math.max(2, Math.floor(tall / 0.075));
  for (let row = 0; row < rows - 1; row++) {
    const share = 0.25 + (((seed * 37 + row * 53) % 61) / 61) * 0.6;
    const y = tall / 2 - 0.06 - row * ((tall - 0.09) / (rows - 1));
    patch(b, panel, [-wide / 2 + 0.045 + ((wide - 0.09) * share) / 2, y], [(wide - 0.09) * share, 0.022], lit((seed + row) % 4 === 0 ? 'cold' : neon), LIFT * 2);
  }
}

export function chevronRow(b: ModelBuilder, panel: Panel, [x, y]: Pair, count: number, [wide, tall]: Pair, paint: Paint, lift = LIFT): void {
  for (let index = 0; index < count; index++) {
    const left = x + (index - count / 2) * wide;
    decal(b, panel, [[left, y - tall / 2], [left + wide * 0.5, y - tall / 2], [left + wide, y + tall / 2], [left + wide * 0.5, y + tall / 2]], paint, lift);
  }
}

export function cross(b: ModelBuilder, panel: Panel, [x, y]: Pair, size: number, paint: Paint, lift = LIFT): void {
  patch(b, panel, [x, y], [size, size * 0.34], paint, lift);
  for (const way of [1, -1]) patch(b, panel, [x, y + way * size * 0.335], [size * 0.34, size * 0.33], paint, lift);
}

export function hatchTape(b: ModelBuilder, panel: Panel, [x, y]: Pair, [wide, tall]: Pair): void {
  patch(b, panel, [x, y], [wide, tall], of('graphiteDeep'), LIFT);
  chevronRow(b, panel, [x, y], Math.max(2, Math.round(wide / (tall * 1.5))), [wide / Math.max(2, Math.round(wide / (tall * 1.5))), tall], of('hazard'), LIFT * 2);
}
