import type { ModelBuilder } from '../builder.ts';
import { chamfered, decal, louvres, patch, pipe, slab, type Finish } from '../hardware.ts';
import { paper } from '../props/parts.ts';
import { bolted, cuboid, DARK, glint, GREY, LIFT, lit, of, outlined, screen, slide, SOFT, south, STEEL, under, WOOD, type Hue, type Neon } from '../scenery.ts';
import { script } from '../signage.ts';
import { backing, crown, ink, ledge, post, skirt, toned, type FaceLayer } from './face.ts';

type Build = (b: ModelBuilder) => void;
export type RoomKind = 'home' | 'shop';

const GOODS: readonly (readonly [number, number, number, Hue])[] = [[-0.36, 0.14, 0.22, 'crimson'], [-0.2, 0.1, 0.16, 'enamelDeep'], [-0.02, 0.18, 0.13, 'tealLight'], [0.18, 0.09, 0.24, 'hazardDeep'], [0.34, 0.14, 0.18, 'blueLight']];

const shelfOf = (b: ModelBuilder, y: number, look: Finish, turned: boolean, shift = 0): void => {
  slab(b, [-0.46, y, 0], [0.46, y + 0.04, 0.22], 0, { front: look.face, top: look.top, bottom: look.under, side: look.side });
  for (const [x, wide, tall, hue] of GOODS) {
    const at = (turned ? -x : x) + shift;
    slab(b, [at - wide / 2, y + 0.04, 0.04], [at + wide / 2, y + 0.04 + tall, 0.17], 0, { front: of(hue), top: of(hue), side: ink });
  }
};

const HOME: Readonly<Record<string, Build>> = {
  frames: (b) => {
    for (const [x, y, wide, tall, hue] of [[-0.2, 1.66, 0.36, 0.46, 'blueDeep'], [0.24, 1.56, 0.28, 0.3, 'rustDeep']] as const) {
      const frame = bolted(b, south(x, y, 0), [0, 0], [wide, tall], 0.035, 0.012, WOOD);
      patch(b, frame, [0, 0], [wide - 0.08, tall - 0.08], of(hue), LIFT);
      decal(b, frame, [[-wide * 0.36, -tall * 0.36], [wide * 0.36, -tall * 0.36], [wide * 0.1, tall * 0.1]], of('straw'), LIFT * 2);
    }
  },
  shelf: (b) => {
    shelfOf(b, 1.36, WOOD, false);
    shelfOf(b, 1.84, WOOD, true);
  },
  switch: (b) => {
    const plate = bolted(b, south(0.22, 1.22, 0), [0, 0], [0.13, 0.17], 0.02, 0.006, STEEL);
    glint(b, plate, [0, 0.03], [0.05, 0.03], 'green');
    pipe(b, [[0.22, 1.32, 0.02], [0.22, 2.3, 0.02]], { radius: 0.014, sides: 3, paint: of('steel') });
  },
  notices: (b) => {
    const board = bolted(b, south(0, 1.62, 0), [0, 0], [0.82, 0.6], 0.03, 0.012, WOOD);
    paper(b, board, [-0.22, 0.06], [0.24, 0.32], 4);
    paper(b, board, [0.08, 0.1], [0.2, 0.26], 3, 'crimson');
    paper(b, board, [0.28, -0.08], [0.18, 0.24], 3);
    patch(b, board, [0.06, -0.16], [0.16, 0.12], of('hazard'), LIFT);
  },
  cupboard: (b) => {
    const box = bolted(b, south(0, 1.86, 0), [0, 0], [0.86, 0.62], 0.24, 0.02, WOOD);
    patch(b, box, [0, 0], [0.02, 0.58], ink, LIFT);
    for (const x of [-0.07, 0.07]) patch(b, box, [x, -0.16], [0.03, 0.12], of('steelLight'), LIFT);
  },
  radiator: (b) => {
    const box = bolted(b, south(0, 0.52, 0), [0, 0], [0.8, 0.6], 0.12, 0.02, GREY);
    for (let fin = 0; fin < 6; fin++) patch(b, box, [-0.3 + fin * 0.12, 0], [0.03, 0.5], ink, LIFT);
    pipe(b, [[0.36, 0.05, 0.05], [0.36, 0.3, 0.05]], { radius: 0.02, sides: 4, paint: of('steel') });
  },
  feed: (b) => {
    const frame = bolted(b, south(0, 1.62, 0), [0, 0], [0.72, 0.5], 0.06, 0.02, DARK);
    screen(b, frame, [0.62, 0.4], 'cyan', 4);
  },
};

const SHOP: Readonly<Record<string, Build>> = {
  rack: (b) => {
    shelfOf(b, 1.1, STEEL, false);
    shelfOf(b, 1.52, STEEL, true);
    shelfOf(b, 1.94, STEEL, false);
    for (const x of [-0.45, 0.45]) cuboid(b, [x, 0.34, 0.11], [0.04, 1.9, 0.2], 0, DARK);
  },
  ad: (b) => {
    const frame = bolted(b, south(0, 1.56, 0), [0, 0], [0.7, 1.0], 0.05, 0.02, DARK);
    patch(b, frame, [0, 0], [0.62, 0.92], lit('dimPink'), LIFT);
    decal(b, frame, chamfered([0, 0.12], [0.36, 0.36], 0.12), lit('amber'), LIFT * 2);
    for (const y of [-0.2, -0.3]) patch(b, frame, [0, y], [0.42, 0.05], lit('warm'), LIFT * 2);
  },
  feeds: (b) => {
    for (const [x, y, wide, tall, neon] of [[-0.24, 1.74, 0.42, 0.34, 'cyan'], [0.24, 1.7, 0.36, 0.42, 'green'], [-0.2, 1.36, 0.5, 0.28, 'amber']] as const) {
      const frame = bolted(b, south(x, y, 0), [0, 0], [wide, tall], 0.05, 0.015, DARK);
      screen(b, frame, [wide - 0.08, tall - 0.08], neon, Math.round(x * 20) + 9);
    }
  },
  pegs: (b) => {
    const wall = bolted(b, south(0, 1.52, 0), [0, 0], [0.92, 1.0], 0.025, 0.01, SOFT);
    for (const [x, y, wide, tall, hue] of [[-0.32, 0.28, 0.08, 0.3, 'steelLight'], [-0.14, 0.24, 0.14, 0.2, 'hazard'], [0.1, 0.3, 0.22, 0.1, 'steelLight'], [0.32, 0.2, 0.08, 0.36, 'crimson'], [-0.24, -0.24, 0.26, 0.12, 'blueLight'], [0.14, -0.2, 0.1, 0.28, 'steelLight']] as const) patch(b, wall, [x, y], [wide, tall], of(hue), LIFT);
  },
  menu: (b) => {
    const wall = south(0, 1.7, 0);
    outlined(b, wall, [0, 0], [0.8, 0.5], 0.1, 0.03, lit('cyan'));
    script(b, slide(wall, 0, 0.06), 'BUY', { size: 0.22, weight: 0.045, lift: LIFT }, lit('pink'));
    patch(b, wall, [0, -0.14], [0.5, 0.03], lit('cyan'), LIFT);
  },
  vents: (b) => louvres(b, bolted(b, south(0, 1.9, 0), [0, 0], [0.76, 0.44], 0.05, 0.02, DARK), [0, 0], [0.62, 0.32], 4, of('graphiteLight'), LIFT),
};

const pictureRail: Build = (b) => {
  skirt(b, 0.18, 0.035, WOOD);
  const panel: Finish = { face: of('graphiteLight'), top: of('steel'), under: ink, side: ink };
  backing(b, 0.18, 0.98, of('graphite'));
  for (const x of [-0.25, 0.25]) bolted(b, south(x, 0.58, 0), [0, 0], [0.43, 0.66], 0.025, 0.02, panel);
  ledge(b, 0.98, 0.07, 0.05, WOOD);
  backing(b, 1.05, 2.8, toned('plaster'));
  ledge(b, 2.42, 0.05, 0.03, WOOD);
  crown(b, 2.8, 0.06, SOFT);
};

const shopfit: Build = (b) => {
  skirt(b, 0.2, 0.05, DARK);
  backing(b, 0.2, 2.8, toned('paintwork'));
  for (const x of [-0.5, 0]) patch(b, south(x + 0.02, 1.3, 0), [0, 0], [0.035, 2.2], ink, LIFT);
  ledge(b, 1.0, 0.05, 0.03, STEEL);
  ledge(b, 2.36, 0.06, 0.08, DARK);
  patch(b, under(0, 2.36, 0.05), [0, 0], [1, 0.05], lit('pink'), LIFT);
  glint(b, south(0, 2.47, 0.04), [0, 0], [1, 0.05], 'pink', LIFT);
  crown(b, 2.8, 0.06, SOFT);
};

const nightWindow = (kind: RoomKind): Build => (b) => {
  const [y, wide, tall] = kind === 'home' ? [1.58, 0.6, 1.14] : [1.52, 0.88, 1.28];
  const frame = bolted(b, south(0, y, 0), [0, 0], [wide + 0.14, tall + 0.14], 0.045, 0.015, kind === 'home' ? WOOD : DARK);
  patch(b, frame, [0, 0], [wide, tall], lit('night'), LIFT);
  for (const [x, at, size, neon] of [[-0.16, -0.36, 0.1, 'dimPink'], [0.06, -0.3, 0.07, 'dimCyan'], [0.18, -0.42, 0.08, 'dimWarm']] as const) patch(b, frame, [x, at], [size, size * 1.6], lit(neon as Neon), LIFT * 2);
  patch(b, frame, [0, 0.14], [wide, 0.04], of('graphite'), LIFT * 3);
  patch(b, frame, [0, 0], [0.035, tall], of('graphite'), LIFT * 3);
};

export interface RoomSpot {
  readonly pick: number;
  readonly detail: number;
  readonly windowed: boolean;
}

export function roomFace(kind: RoomKind, { pick, detail, windowed }: RoomSpot): FaceLayer[] {
  const layers: FaceLayer[] = [{ key: `room:${kind}`, build: kind === 'home' ? pictureRail : shopfit }];
  const sets = kind === 'home' ? HOME : SHOP;
  const names = Object.keys(sets);
  if (windowed) layers.push({ key: `room:${kind}:window`, build: nightWindow(kind) });
  else if (pick < (kind === 'home' ? 0.5 : 0.7)) {
    const name = names[Math.min(names.length - 1, Math.floor(detail * names.length))]!;
    layers.push({ key: `room:${kind}:${name}`, build: sets[name]! });
  }
  return layers;
}

export const ROOM_POSTS: Readonly<Record<RoomKind, Build>> = {
  home: (b) => post(b, 0.09, WOOD, 0.2),
  shop: (b) => post(b, 0.1, DARK, 0.24, 'pink'),
};
