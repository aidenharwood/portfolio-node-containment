import { BEAT, pose } from '../src/lowpoly/neonBeat.ts';
import { SHORE_BAY } from '../src/lowpoly/wallSet.ts';
import type { Point } from '../src/lowpoly/model.ts';
import type { ModelBuilder, Paint } from './kit/builder.ts';
import { barrel, chamfered, hoop, hull, patch, pipe, plate, plateLook, slab, slabLook, type Finish } from './kit/hardware.ts';
import { diceOf } from './props/kit.ts';
import { AMBER, BLUE, CRIMSON, cuboid, DARK, east, ENAMEL, floor, glint, GREY, LIFT, lit, moulded, NEON, north, OBSIDIAN, of, pane, PLUM, RUST, skin, slide, SOFT, south, STEEL, STONE, TEAL, under, west, type Hue, type Neon } from './kit/scenery.ts';
import { beating, kanaRow, moved, PICTOGRAMS, traced, tubeOf, type Pictogram } from './kit/neon.ts';
import { script } from './kit/signage.ts';

type Build = (b: ModelBuilder) => void;

const BOTH = [-1, 1] as const;

export const channelBuoy = (neon: 'green' | 'red'): Build => (b) => {
  const look = neon === 'red' ? CRIMSON : TEAL;
  barrel(b, [0, -0.34, 0], [0, 0.36, 0], [[0, 0.42, of('graphiteDeep')], [0.3, 0.66, look.face], [0.76, 0.66, look.top], [0.9, 0.56, of('steel')], [1, 0.46, of('steel')]], { sides: 10, flat: true, end: of('graphite') });
  for (const x of BOTH) for (const z of BOTH) pipe(b, [[x * 0.32, 0.34, z * 0.32], [x * 0.13, 1.72, z * 0.13]], { radius: 0.036, sides: 4, paint: of('steelLight') });
  for (const [y, half] of [[0.86, 0.27], [1.36, 0.19]] as const) hoop(b, floor(0, y, 0), [half * 1.24, half * 1.5], 0.05, 8, { face: of('steel'), outer: of('graphite'), inner: of('graphite') });
  for (const facing of [south(0, 1.08, 0.24), north(0, 1.08, -0.24)]) {
    patch(b, facing, [0, 0], [0.4, 0.44], look.face);
    script(b, facing, neon === 'red' ? '7' : '4', { size: 0.26, lift: LIFT }, of('ink'));
  }
  barrel(b, [0, 1.7, 0], [0, 1.78, 0], [[0, 0.22, of('graphite')], [1, 0.22, of('graphite')]], { sides: 8, flat: true, start: of('graphite'), end: of('graphiteLight') });
  barrel(b, [0, 1.78, 0], [0, 2.06, 0], [[0, 0.13, lit(neon)], [1, 0.13, lit(neon)]], { sides: 8, flat: true });
  barrel(b, [0, 2.06, 0], [0, 2.16, 0], [[0, 0.2, of('graphite')], [1, 0.1, of('graphiteLight')]], { sides: 8, flat: true, start: of('graphite'), end: of('graphiteLight') });
};

const DECK = 0.52;
const CABIN = { back: -3.7, front: -1.3, half: 0.9, sill: 1.5, head: 2.5, roof: 2.86 } as const;

const rib = (x: number, half: number, deck: number, keel: number): Point[] => [
  [x, deck, -half], [x, 0.04, -half * 0.9], [x, keel, -half * 0.35], [x, keel, half * 0.35], [x, 0.04, half * 0.9], [x, deck, half],
];
const RIBS = [rib(-4.4, 1.04, DECK, -0.24), rib(-4, 1.24, DECK, -0.32), rib(1.8, 1.24, DECK, -0.32), rib(3.5, 0.8, 0.7, -0.28), rib(4.7, 0.1, 0.98, 0.02)];

function cabin(b: ModelBuilder, neon: Neon): void {
  const { back, front, half, sill, head, roof } = CABIN;
  const wall = slabLook(ENAMEL);
  for (const side of BOTH) {
    slab(b, [back, DECK, side * half - 0.04], [front, sill, side * half + 0.04], 0, wall);
    slab(b, [back, head, side * half - 0.05], [front + 0.24, roof, side * half + 0.05], 0, wall);
    for (const x of [back, (back + front) / 2, front]) slab(b, [x - 0.05, sill, side * half - 0.05], [x + 0.05, head, side * half + 0.05], 0, slabLook(DARK));
    slab(b, [back - 0.04, DECK, side * (half + 0.42) / 2 - (half - 0.42) / 2], [back + 0.04, roof, side * (half + 0.42) / 2 + (half - 0.42) / 2], 0, wall);
    const face = side > 0 ? south : north;
    for (const x of [back + 0.6, front - 0.6]) patch(b, face(x, (sill + head) / 2, side * (half + 0.01)), [0, 0], [1.1, head - sill], pane('tint', 0.24));
    patch(b, face((back + front) / 2, 1.06, side * (half + 0.045)), [0, 0], [2.1, 0.12], lit(neon), LIFT);
  }
  slab(b, [back - 0.04, 2.8, -0.42], [back + 0.04, roof, 0.42], 0, wall);
  slab(b, [front - 0.04, DECK, -half], [front + 0.04, sill, half], 0, wall);
  slab(b, [front + 0.02, head, -half], [front + 0.3, roof, half], 0, wall);
  patch(b, east(front + 0.05, (sill + head) / 2, 0), [0, 0], [half * 2, head - sill], pane('tint', 0.24));
  plate(b, { outline: chamfered([(back + front) / 2 + 0.1, 0], [front - back + 0.9, half * 2 + 0.5], 0.3).map(([x, z]): Point => [x, roof, -z]), lift: [0, 0.14, 0], bevel: 0.06 }, plateLook(SOFT));
  patch(b, under((back + front) / 2, roof - 0.01, 0), [0, 0], [1.4, 0.24], lit('warm'));
  cuboid(b, [front - 0.26, DECK, 0], [0.4, 0.96, 1.3], 0.04, DARK);
  patch(b, west(front - 0.47, 1.28, 0), [0, 0], [0.7, 0.26], lit('dimCyan'), LIFT);
  cuboid(b, [front - 1.1, DECK, 0], [0.42, 0.52, 0.46], 0.05, PLUM);
  pipe(b, [[back + 0.6, roof + 0.12, 0], [back + 0.6, 4, 0]], { radius: 0.05, sides: 5, paint: of('steel') });
  slab(b, [back + 0.52, 3.5, -0.52], [back + 0.68, 3.62, 0.52], 0, slabLook(ENAMEL));
  barrel(b, [back + 0.6, 4, 0], [back + 0.6, 4.14, 0], [[0, 0.07, lit('red')], [1, 0.07, lit('red')]], { sides: 6, flat: true, end: lit('red') });
}

function container(b: ModelBuilder, at: Point, [long, tall, deep]: Point, hue: Hue): void {
  const side = skin('corrugated', hue);
  slab(b, [at[0] - long / 2, at[1], at[2] - deep / 2], [at[0] + long / 2, at[1] + tall, at[2] + deep / 2], 0, { front: side, back: side, left: side, right: side, top: of(hue) });
  for (const x of BOTH) for (const z of BOTH) slab(b, [at[0] + x * (long / 2) - 0.05, at[1], at[2] + z * (deep / 2) - 0.05], [at[0] + x * (long / 2) + 0.05, at[1] + tall + 0.03, at[2] + z * (deep / 2) + 0.05], 0, slabLook(DARK));
}

export const cargoLaunch = (neon: Neon, hues: readonly [Hue, Hue]): Build => (b) => {
  hull(b, RIBS, (facing) => (facing[1] > 0.6 ? of('steel') : facing[1] < -0.35 ? of('rustDeep') : of('blueDeep')), [of('graphite'), of('graphite')]);
  for (const side of BOTH) {
    const rail = RIBS.map(([edge]): Point => [edge![0], edge![1], edge![2] * -side]);
    pipe(b, rail, { radius: 0.075, sides: 5, paint: of('graphiteDeep'), caps: of('graphiteDeep') });
    pipe(b, rail.map(([x, y, z]): Point => [x, y - 0.2, z * 1.01 + side * 0.015]), { radius: 0.03, sides: 4, paint: lit(neon) });
    for (const x of [-3, -0.8, 1.4]) barrel(b, [x, 0.04, side * 1.32], [x, 0.44, side * 1.32], [[0, 0.1, of('rubber')], [1, 0.1, of('rubber')]], { sides: 7, flat: true, start: of('graphite'), end: of('graphite') });
    glint(b, side > 0 ? south(3.9, 0.98, 0.52) : north(3.9, 0.98, -0.52), [0, 0], [0.16, 0.1], side > 0 ? 'green' : 'red');
    b.facet([[-4.3, 0.012, side * 0.7], [-10, 0.012, side * 2.5], [-10, 0.012, side * 1.5]], [0, 1, 0], { colour: NEON.cold, opacity: 0.16, flat: true });
    b.facet([[4.3, 0.014, side * 0.2], [1.6, 0.014, side * 2.1], [1.4, 0.014, side * 1.4]], [0, 1, 0], { colour: NEON.cold, opacity: 0.2, flat: true });
  }
  cabin(b, neon);
  container(b, [0.36, DECK, 0], [2.5, 1.3, 1.7], hues[0]);
  container(b, [2.4, 0.56, 0], [1.2, 0.9, 1.1], hues[1]);
  slab(b, [-0.1, DECK + 1.3, -0.88], [0, DECK + 1.34, 0.88], 0, slabLook(AMBER));
  slab(b, [0.75, DECK + 1.3, -0.88], [0.85, DECK + 1.34, 0.88], 0, slabLook(AMBER));
  cuboid(b, [3.7, 0.76, 0], [0.3, 0.26, 0.3], 0.03, STEEL);
};


export const shoreQuay: Build = (b) => {
  const half = SHORE_BAY / 2;
  slab(b, [-half, -0.6, -9], [half, 1.5, 0], 0, { front: of('graphite'), top: of('stoneDeep') });
  slab(b, [-half, 1.5, -0.7], [half, 1.8, 0.12], 0, { front: of('graphiteLight'), top: of('steel'), back: of('graphite') });
  for (const x of [-5.2, -1.7, 1.8, 5.3]) {
    glint(b, south(x, 1.62, 0.12), [0, 0], [1.5, 0.07], 'dimWarm');
    slab(b, [x - 0.3, -0.4, 0], [x + 0.3, 1.2, 0.3], 0.06, slabLook(DARK));
  }
  for (const x of [-3.5, 3.5]) {
    pipe(b, [[x, 1.8, -1], [x, 5.6, -1], [x, 5.9, -0.2]], { radius: 0.09, sides: 5, paint: of('steel') });
    slab(b, [x - 0.2, 5.78, -0.6], [x + 0.2, 5.94, 0.5], 0.04, slabLook(DARK));
    patch(b, under(x, 5.77, 0), [0, 0], [0.26, 0.8], lit('warm'));
  }
};

export const dockCrane: Build = (b) => {
  const beam = { face: of('hazardDeep'), top: of('hazard'), under: of('rustDeep'), side: of('hazardDeep') } as const;
  for (const x of BOTH) for (const z of [-6.2, -1.8]) slab(b, [x * 2.6 - 0.3, 1.5, z - 0.3], [x * 2.6 + 0.3, 11, z + 0.3], 0, slabLook(beam));
  for (const x of BOTH) {
    pipe(b, [[x * 2.6, 2, -6.2], [x * 2.6, 10.6, -1.8]], { radius: 0.14, sides: 4, paint: beam.side });
    slab(b, [x * 2.6 - 0.24, 10.6, -7], [x * 2.6 + 0.24, 11.3, -1.2], 0, slabLook(beam));
  }
  for (const y of [4.4, 11.2]) slab(b, [-2.6, y, -6.4], [2.6, y + 0.5, -6], 0, slabLook(beam));
  slab(b, [-1.5, 11.3, -8.6], [1.5, 13.2, -4.6], 0.2, slabLook(GREY));
  slab(b, [-0.5, 11.4, -5], [0.5, 12.2, 7.4], 0.08, slabLook(beam));
  for (const x of BOTH) pipe(b, [[x * 1.2, 11.3, -3.4], [0, 17, -3]], { radius: 0.16, sides: 4, paint: beam.face });
  for (const z of [7, 2.4]) pipe(b, [[0, 16.8, -3], [0, 12.2, z]], { radius: 0.06, sides: 4, paint: of('steel') });
  pipe(b, [[0, 16.8, -3], [0, 13.2, -8]], { radius: 0.06, sides: 4, paint: of('steel') });
  glint(b, slide(under(0, 11.39, 1.4), 0, 0), [0, 0], [0.12, 9.6], 'cyan');
  slab(b, [-0.7, 10.6, 3.6], [0.7, 11.4, 4.8], 0.1, slabLook(DARK));
  for (const x of BOTH) pipe(b, [[x * 0.4, 10.6, 4.2], [x * 0.9, 7.2, 4.2]], { radius: 0.04, sides: 4, paint: of('rubber') });
  container(b, [0, 5, 4.2], [4.6, 2.2, 2], 'rose');
  for (const [y, z] of [[17, -3], [12.4, 7.2]] as const) barrel(b, [0, y, z], [0, y + 0.4, z], [[0, 0.16, lit('red')], [1, 0.16, lit('red')]], { sides: 6, flat: true, end: lit('red') });
};

const FREIGHT: readonly Hue[] = ['blue', 'rust', 'teal', 'rose', 'plum', 'hazardDeep', 'navy'];

export const freightStack = (seed: number): Build => (b) => {
  const dice = diceOf(seed * 37 + 5);
  for (const x of BOTH) {
    for (const [row, z] of [-6.6, -3.6].entries()) {
      const high = 1 + Math.floor(dice(row ? 0.4 : 1.6, row ? 2.8 : 4));
      for (let level = 0; level < high; level++) container(b, [x * 3.3 + dice(-0.2, 0.2), 1.5 + level * 2.5, z], [5.8, 2.5, 2.3], FREIGHT[Math.floor(dice(0, FREIGHT.length))]!);
    }
  }
};

export const tankFarm: Build = (b) => {
  for (const [x, z, radius, tall] of [[-3.3, -4.6, 2.8, 8.4], [3, -4.2, 2.3, 6.2]] as const) {
    const rise = (share: number): number => 1.5 + tall * share;
    barrel(b, [x, 1.5, z], [x, rise(1), z], [[0, radius, of('enamelDark')], [0.62, radius, of('enamelDark')], [0.62, radius * 1.02, of('hazardDeep')], [0.72, radius * 1.02, of('enamelDark')], [0.94, radius, of('graphiteLight')], [1, radius * 0.8, of('graphiteLight')]], { sides: 12, flat: true, end: of('graphite') });
    hoop(b, floor(x, rise(0.94), z), [radius * 1.02, radius * 1.07], 0.14, 12, { face: lit('dimCyan'), outer: lit('dimCyan') });
    pipe(b, [[x + radius * 0.4, 1.5, z + radius], [x + radius * 0.4, rise(1.06), z + radius * 0.94], [x, rise(1.06), z]], { radius: 0.14, sides: 5, paint: of('rust') });
    barrel(b, [x, rise(1), z], [x, rise(1) + 1.4, z], [[0, 0.09, of('steel')], [0.8, 0.09, lit('red')], [1, 0.09, lit('red')]], { sides: 5, flat: true, end: lit('red') });
  }
  pipe(b, [[-7, 3, -1.4], [7, 3, -1.4]], { radius: 0.2, sides: 6, paint: of('rustDeep') });
  pipe(b, [[-7, 3.6, -1.4], [7, 3.6, -1.4]], { radius: 0.14, sides: 6, paint: of('hazardDeep') });
  for (const x of [-5.4, 0, 5.4]) slab(b, [x - 0.1, 1.5, -1.6], [x + 0.1, 3.8, -1.2], 0, slabLook(DARK));
};

export const coolingTower: Build = (b) => {
  const profile = [[0, 4.6], [0.16, 3.8], [0.4, 3.1], [0.66, 2.8], [0.86, 2.95], [1, 3.3]] as const;
  barrel(b, [0, 1.5, -5], [0, 16.5, -5], profile.map(([share, radius], band) => [share, radius, of(band % 2 ? 'stoneDeep' : 'stone')] as const), { sides: 14, flat: true, end: of('graphiteDeep') });
  hoop(b, floor(0, 16.5, -5), [3.2, 3.42], 0.16, 14, { face: lit('red'), outer: lit('red') });
  for (const angle of [0.4, 1.2, 1.94, 2.74]) pipe(b, [[Math.cos(angle) * 5, 1.5, Math.sin(angle) * 5 - 5], [Math.cos(angle) * 3.5, 6.2, Math.sin(angle) * 3.5 - 5]], { radius: 0.16, sides: 4, paint: of('graphite') });
};

const SLABS: readonly Finish[] = [OBSIDIAN, BLUE, PLUM, DARK, STONE, RUST];

const LETTER = { cell: 0.36, pitch: 2.3, count: 3 } as const;
const SCREEN = { wide: 5.2, tall: 6.4, size: 4.4, weight: 5.4 } as const;
const CAMPAIGNS: readonly (readonly [Pictogram, Pictogram])[] = [['bowl', 'cup'], ['eye', 'loops'], ['night', 'button'], ['cherries', 'pot']];

function advert(b: ModelBuilder, seed: number, [x, y, z]: Point, neon: Neon): void {
  if (seed % 2 === 0) {
    const tall = LETTER.count * LETTER.pitch + 0.7;
    slab(b, [x - 1.35, y - tall / 2, z], [x + 1.35, y + tall / 2, z + 0.5], 0, slabLook(DARK));
    const face = south(x, y, z + 0.5);
    for (let place = 0; place < LETTER.count; place++) kanaRow(b, slide(face, 0, ((LETTER.count - 1) / 2 - place) * LETTER.pitch), [seed + place * 3], LETTER.cell, tubeOf({ neon, beat: place === seed % 3 ? BEAT.faulty : BEAT.hum }), 0.03);
    for (const side of BOTH) patch(b, face, [side * 1.24, 0], [0.09, tall - 0.2], tubeOf({ neon }), 0.03);
    return;
  }
  slab(b, [x - SCREEN.wide / 2 - 0.2, y - SCREEN.tall / 2 - 0.2, z], [x + SCREEN.wide / 2 + 0.2, y + SCREEN.tall / 2 + 0.2, z + 0.4], 0, slabLook(DARK));
  const screen = south(x, y, z + 0.4);
  patch(b, screen, [0, 0], [SCREEN.wide, SCREEN.tall], tubeOf({ neon: 'night' }), 0.03);
  CAMPAIGNS[(seed >> 1) % CAMPAIGNS.length]!.forEach((name, frame) => {
    const art = moved(PICTOGRAMS[name], 0, 0.7, SCREEN.size).map((stroke) => ({ ...stroke, weight: stroke.weight * SCREEN.weight }));
    traced(b, screen, beating(pose(frame as 0 | 1), ...art), 0.06);
  });
  kanaRow(b, slide(screen, 0, -SCREEN.tall / 2 + 0.95), [seed, seed + 2, seed + 5], 0.19, tubeOf({ neon }), 0.06);
}

export const arcology = (seed: number): Build => (b) => {
  const dice = diceOf(seed * 101 + 17);
  const neon = (['cyan', 'pink', 'amber', 'violet'] as const)[seed % 4]!;
  let [x, wide, deep, foot] = [dice(-1, 1), dice(9, 12.4), dice(7, 9), 0];
  const tiers = 2 + (seed % 2);
  for (let tier = 0; tier < tiers; tier++) {
    const tall = dice(9, 15) * (1 - tier * 0.18);
    const look = SLABS[Math.floor(dice(0, SLABS.length))]!;
    plate(b, { outline: chamfered([x, 5], [wide, deep], 1.5).map(([u, v]): Point => [u, foot, -v]), lift: [0, tall, 0], bevel: 0.35 }, plateLook(look));
    const front = -5 + deep / 2;
    for (const side of BOTH) slab(b, [x + side * (wide / 2 - 1.9) - 0.35, foot, front], [x + side * (wide / 2 - 1.9) + 0.35, foot + tall + 0.9, front + 0.5], 0, slabLook(DARK));
    if (tier === seed % tiers) glint(b, south(x + (seed % 2 ? 1 : -1) * (wide / 2 - 1.9), foot + tall * 0.5, front + 0.5), [0, 0], [0.2, tall * 0.8], neon, 0.02);
    if (tier === 0) advert(b, seed, [x + (seed % 2 ? 0.16 : -0.16) * wide, foot + tall * 0.54, front + 0.1], neon);
    for (let y = foot + 2.4; y < foot + tall - 1.2; y += 2.75) {
      if (dice(0, 1) < 0.34) continue;
      const [from, to] = [dice(-0.5, 0.1), dice(0.14, 0.5)].map((share) => x + share * (wide - 5.6)) as [number, number];
      glint(b, south((from + to) / 2, y, front), [0, 0], [to - from, 0.34], dice(0, 1) < 0.6 ? 'dimWarm' : 'dimCyan', 0.02);
    }
    foot += tall;
    x += dice(-0.12, 0.12) * wide;
    [wide, deep] = [wide * dice(0.56, 0.78), deep * dice(0.66, 0.86)];
  }
  const roof: readonly Paint[] = [of('graphite'), lit('red')];
  for (const [dx, tall] of [[-0.9, dice(3, 5.5)], [0.8, dice(1.4, 2.6)]] as const) {
    pipe(b, [[x + dx, foot, -5], [x + dx, foot + tall, -5]], { radius: 0.12, sides: 4, paint: roof[0]! });
    barrel(b, [x + dx, foot + tall, -5], [x + dx, foot + tall + 0.4, -5], [[0, 0.17, roof[1]!], [1, 0.17, roof[1]!]], { sides: 6, flat: true, end: roof[1]! });
  }
  moulded(b, chamfered([x, foot + 0.5], [2.6, 1], 0.2), -6, -4.2, 0.1, GREY);
};
