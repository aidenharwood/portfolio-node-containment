import type { ModelBuilder, Paint, Point } from '../builder.ts';
import { byFacing, decal, disc, hull, louvres, patch, pipe, slab, type Panel } from '../hardware.ts';
import { BLUE, bolted, cable, cooler, cuboid, DARK, east, floor, glint, GREY, hatchTape, LIFT, lit, north, of, outlined, run, RUST, skin, slide, SOFT, south, STEEL, under, west, type Hue, type Neon, type Pair } from '../scenery.ts';
import { script } from '../signage.ts';
import { pod, roller } from '../street.ts';
import { blink, diceOf, pick, prop, sway, type Dice, type PropDesign } from './kit.ts';
import { aerial, beacon, boots, paper, roofUnit, stack, tank } from './parts.ts';

export function carcass(b: ModelBuilder, min: Point, max: Point, bevel: number, wall: Paint, edge: Hue, roof: Paint = of('graphite')): void {
  slab(b, min, max, bevel, { front: wall, back: wall, side: wall, top: roof, edge: of(edge) });
}

export function parapet(b: ModelBuilder, [x0, z0]: Pair, [x1, z1]: Pair, y: number, tall: number, look: Hue = 'graphite'): void {
  const paint = { front: of(look), back: of(look), side: of(look), top: of('graphiteLight') };
  slab(b, [x0, y, z1 - 0.16], [x1, y + tall, z1], 0.03, paint);
  slab(b, [x0, y, z0], [x1, y + tall, z0 + 0.16], 0.03, paint);
  slab(b, [x0, y, z0 + 0.14], [x0 + 0.16, y + tall, z1 - 0.14], 0.03, paint);
  slab(b, [x1 - 0.16, y, z0 + 0.14], [x1, y + tall, z1 - 0.14], 0.03, paint);
}

const GLOWS: readonly (Neon | null)[] = ['dimWarm', 'dimWarm', 'dimCyan', 'dimPink', null, null, null];

export function windowOf(b: ModelBuilder, panel: Panel, at: Pair, size: Pair, dice: Dice, glow: Neon | null = pick(dice, GLOWS)): void {
  const frame = bolted(b, panel, at, size, 0.05, 0.02, DARK);
  patch(b, frame, [0, 0], [size[0] - 0.14, size[1] - 0.14], glow ? lit(glow) : of('glass'), LIFT);
  if (glow && dice(0, 1) < 0.5) for (let slat = 0; slat < 3; slat++) patch(b, frame, [0, size[1] * 0.28 - slat * size[1] * 0.17], [size[0] - 0.14, 0.05], of('graphiteDeep'), LIFT * 2);
  patch(b, frame, [0, 0], [0.04, size[1] - 0.14], of('graphiteDeep'), LIFT * 2);
}

export function stairs(b: ModelBuilder, at: Point, { levels, rise, run: reach, deep, look = 'rust' }: { readonly levels: number; readonly rise: number; readonly run: number; readonly deep: number; readonly look?: Hue }): void {
  const [x, y, z] = at;
  for (let level = 0; level < levels; level++) {
    const base = y + level * rise;
    const way = level % 2 ? -1 : 1;
    slab(b, [x - reach / 2 - 0.3, base - 0.06, z - deep / 2], [x + reach / 2 + 0.3, base, z + deep / 2], 0, { front: of(look), back: of(look), side: of(look), top: skin('grating', 'steelLight', 2), bottom: of('graphiteDeep') });
    for (const side of [-1, 1]) {
      pipe(b, [[x - reach / 2 - 0.3, base + 0.46, z + (side * deep) / 2], [x + reach / 2 + 0.3, base + 0.46, z + (side * deep) / 2]], { radius: 0.022, sides: 3, paint: of('hazard') });
      for (let post = 0; post < 3; post++) slab(b, [x + (post - 1) * (reach / 2 + 0.28) - 0.02, base, z + (side * deep) / 2 - 0.02], [x + (post - 1) * (reach / 2 + 0.28) + 0.02, base + 0.46, z + (side * deep) / 2 + 0.02], 0, of(look));
    }
    if (level === levels - 1) continue;
    const [from, to]: [Point, Point] = [[x - (way * reach) / 2, base, z], [x + (way * reach) / 2, base + rise - 0.06, z]];
    const steps = 6;
    for (let step = 0; step < steps; step++) {
      const share = (step + 0.5) / steps;
      slab(b, [from[0] + (to[0] - from[0]) * share - 0.09, from[1] + (to[1] - from[1]) * share, z - deep * 0.32], [from[0] + (to[0] - from[0]) * share + 0.09, from[1] + (to[1] - from[1]) * share + 0.035, z + deep * 0.32], 0, of('steel'));
    }
  }
}

const POD_GLOWS: readonly (Neon | null)[] = ['dimWarm', 'dimWarm', 'dimCyan', 'dimPink', null, null];
const WALLS: readonly Hue[] = ['blueLight', 'plumLight', 'enamelDeep', 'tealLight'];

export const tenement = prop((b, moving, variant) => {
  const dice = diceOf(variant * 7 + 3);
  const [right, back, front, top] = [3.3, -2.8, 2.36, 9.5];
  carcass(b, [-right, 0, back], [right, top, front], 0.12, skin('concrete', WALLS[variant % 4], 0.5), 'graphite');
  const face = south(0, 0, front);
  bolted(b, face, [0, 0.18], [6.66, 0.36], 0.16, 0.04, DARK);
  const porch = bolted(b, face, [-2.1, 1.26], [1.7, 2.5], 0.24, 0.07, SOFT);
  patch(b, porch, [0, -0.1], [1.3, 2.2], of('graphiteDeep'), LIFT);
  for (const side of [-1, 1]) {
    const leaf = bolted(b, porch, [side * 0.32, -0.14], [0.61, 2.12], 0.05, 0.02, BLUE);
    patch(b, leaf, [side * -0.08, 0.35], [0.18, 0.8], lit('dimCyan'), LIFT);
    patch(b, leaf, [side * -0.22, -0.24], [0.05, 0.3], of('steelLight'), LIFT);
  }
  glint(b, porch, [0, 1.09], [1.3, 0.06], 'cyan');
  const call = bolted(b, face, [-0.98, 1.4], [0.34, 0.72], 0.1, 0.03, DARK);
  for (let bell = 0; bell < 12; bell++) glint(b, call, [-0.06 + (bell % 2) * 0.12, 0.25 - Math.floor(bell / 2) * 0.095], [0.08, 0.05], bell === 9 ? 'red' : bell % 5 === 2 ? 'amber' : 'dimWarm');
  const garage = bolted(b, face, [1.16, 1.3], [3.3, 2.56], 0.1, 0.05, DARK);
  roller(b, slide(garage, 0, -0.14), [2.94, 2.16], variant % 2 ? 'rustLight' : 'plumLight');
  script(b, slide(garage, 0.7, -0.1, LIFT), `B${(variant % 8) + 1}`, { size: 0.66, weight: 0.12, lift: LIFT }, of('enamelDeep'));
  hatchTape(b, slide(garage, 0, -1.16), [0, 0], [2.94, 0.15]);
  cuboid(b, [0, 2.62, 2.74], [6.74, 0.17, 0.86], 0.05, DARK);
  const trim: Neon = variant % 3 === 1 ? 'amber' : 'pink';
  glint(b, south(0, 2.705, 3.17), [0, 0], [6.5, 0.05], trim);
  for (const [panel, x] of [[east, 3.37], [west, -3.37]] as const) glint(b, panel(x, 2.705, 2.74), [0, 0], [0.7, 0.05], trim);
  for (const x of [-2.2, 0, 2.2]) patch(b, under(x, 2.62, 2.82), [0, 0], [1.3, 0.13], lit(x === 0 ? 'cold' : 'warm'), LIFT);
  for (let level = 0; level < 5; level++) for (let column = 0; column < 4; column++) pod(b, [-1.62 + column * 1.16, 3.5 + level * 1.18], front - 0.04, pick(dice, POD_GLOWS), level * 5 + column * 2 + variant);
  for (const [index, x] of [2.66, 2.82, 2.98].entries()) run(b, [[x, 2.8, front + 0.08], [x, 9.2, front + 0.08], [x, 9.6, front - 0.2]], 0.05, index === 1 ? 'hazard' : 'steel', 'graphiteLight');
  const blade = -2.78;
  const board = bolted(b, slide(face, blade, 6.0), [0, 0], [0.86, 5.9], 0.34, 0.06, DARK);
  outlined(b, board, [0, 0], [0.7, 5.72], 0.08, 0.035, lit('cyan'));
  script(b, board, 'PODS', { size: 0.62, weight: 0.105, stacked: true, lift: LIFT }, lit('pink'));
  script(b, west(blade - 0.43, 6.0, front + 0.17), 'PODS', { size: 0.26, stacked: true, lift: LIFT }, lit('pink'));
  for (const way of [1, -1] as const) {
    const wall = way === 1 ? east(right, 0, -0.2) : west(-right, 0, -0.2);
    for (let level = 0; level < 5; level++) {
      const y = 3.4 + level * 1.2;
      windowOf(b, wall, [way * -1.3, y], [0.86, 0.72], dice);
      windowOf(b, wall, [way * 0.2, y], [0.86, 0.72], dice);
      if ((level + variant) % 2 === 0) cooler(b, slide(wall, way * 1.5, y - 0.06), [0.84, 0.56], 0.3);
      else windowOf(b, wall, [way * 1.5, y], [0.86, 0.72], dice, null);
    }
    run(b, [[way * (right + 0.1), 0.2, 2.0], [way * (right + 0.1), 9.3, 2.0]], 0.08, 'steel', 'graphiteLight');
    bolted(b, wall, [0, 0.18], [5.0, 0.36], 0.08, 0.03, DARK);
    louvres(b, wall, [way * 1.4, 1.5], [1.2, 0.8], 5, of('graphiteDeep'), LIFT);
  }
  paper(b, east(right, 1.5, -0.5), [0, 0], [0.5, 0.7], 4, 'crimson');
  const rear = north(0, 0, back);
  bolted(b, rear, [0, 0.18], [6.4, 0.36], 0.08, 0.03, DARK);
  for (let level = 0; level < 5; level++) for (const x of [-2.3, 2.3]) windowOf(b, rear, [x, 3.4 + level * 1.2], [0.8, 0.7], dice);
  stairs(b, [0, 2.6, back - 0.28], { levels: 6, rise: 1.2, run: 2.0, deep: 0.52 });
  const service = bolted(b, rear, [-1.8, 1.16], [1.1, 2.2], 0.06, 0.03, GREY);
  script(b, slide(service, 0, 0.5), 'LIFT 13', { size: 0.16, lift: LIFT }, of('ink'));
  bolted(b, face, [0, top], [6.66, 0.5], 0.12, 0.05, DARK);
  glint(b, slide(face, 0, top, 0.12), [0, 0], [6.3, 0.04], 'cyan');
  parapet(b, [-right - 0.06, back - 0.06], [right + 0.06, front + 0.06], top, 0.32);
  tank(b, [-2.3, top, -1.7], 0.52, 1.36);
  tank(b, [-1.1, top, -1.7], 0.52, 1.36, variant % 2 ? 'crimson' : 'hazard');
  roofUnit(b, [0.9, top, -0.5], [1.7, 0.72, 1.2]);
  roofUnit(b, [-1.6, top, 0.7], [1.2, 0.5, 1.0], GREY);
  run(b, [[1.75, top + 0.4, -0.5], [2.5, top + 0.4, -0.5], [2.5, top + 0.4, 1.2], [2.5, top, 1.2]], 0.12, 'steel', 'graphiteLight');
  aerial(b, [2.6, top, -1.9], 2.3, 'red', 3);
  aerial(b, [2.1, top, -2.3], 1.3, 'red', 1);
  cable(b, [-2.3, top + 1.3, -1.7], [2.6, top + 1.7, -1.9], 0.5, 0.02);
  moving([blade, 8.98, front + 0.2], blink(1.1), (part) => beacon(part, [0, 0, 0], 'pink', 0.07));
});

const CLOTHS: readonly Hue[] = ['crimson', 'navy', 'cream', 'teal', 'rose', 'ochre'];

export const hotBunks = prop((b, moving, variant) => {
  const dice = diceOf(variant * 5 + 11);
  const [right, back, front] = [2.86, -1.86, 1.0];
  const wall = skin('corrugated', 'rust', 1);
  slab(b, [-2.96, 0, -1.96], [2.96, 0.2, 1.94], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('concrete', 'enamelDark', 1), edge: of('graphiteLight') });
  slab(b, [-right, 0.2, back], [right, 6.1, front], 0.06, { front: of('rustDeep'), back: wall, side: wall, top: of('graphite'), edge: of('rustDeep') });
  for (let tier = 0; tier < 5; tier++) {
    const y = 0.24 + tier * 1.18;
    if (tier > 0) {
      slab(b, [-2.94, y - 0.1, front - 0.02], [2.94, y, 1.8], 0.02, { front: of('rust'), back: of('rust'), side: of('rust'), top: skin('grating', 'steelLight', 1), bottom: of('graphiteDeep') });
      pipe(b, [[-2.9, y + 0.44, 1.76], [2.9, y + 0.44, 1.76]], { radius: 0.024, sides: 4, paint: of('hazard') });
      pipe(b, [[-2.9, y + 0.23, 1.76], [2.9, y + 0.23, 1.76]], { radius: 0.014, sides: 3, paint: of('steelLight') });
      glint(b, south(0, y - 0.05, 1.8), [0, 0], [5.8, 0.03], tier % 2 ? 'amber' : 'dimWarm', 0.004);
    }
    for (let bay = 0; bay < 5; bay++) {
      const x = -2.24 + bay * 1.12;
      const face = south(x, y + 0.54, front);
      const frame = bolted(b, face, [0, 0], [1.02, 0.98], 0.09, 0.03, tier % 2 ? RUST : DARK);
      const roll = dice(0, 1);
      const glow: Neon | null = roll < 0.4 ? 'dimWarm' : roll < 0.55 ? 'amber' : roll < 0.68 ? 'dimPink' : null;
      patch(b, frame, [0, 0], [0.86, 0.82], glow ? lit(glow) : of('graphiteDeep'), LIFT);
      patch(b, frame, [0, -0.26], [0.86, 0.12], of('cream'), LIFT * 2);
      patch(b, frame, [-0.29, -0.16], [0.2, 0.1], of('ink'), LIFT * 2);
      if (roll < 0.75) decal(b, frame, [[-0.2, -0.2], [0.38, -0.2], [0.36, -0.08], [0.12, 0.0], [-0.12, -0.06]], of(pick(dice, CLOTHS)), LIFT * 3);
      if (dice(0, 1) < 0.5) patch(b, frame, [dice(0, 1) < 0.5 ? -0.3 : 0.3, 0.04], [0.24, 0.8], of(pick(dice, CLOTHS)), LIFT * 4);
      const lamp = slide(frame, 0.34, 0.33);
      glint(b, lamp, [0, 0], [0.1, 0.05], glow ? 'green' : 'red', LIFT * 5);
      if (tier > 0 && dice(0, 1) < 0.34) {
        const cloth = pick(dice, CLOTHS);
        const hang = x + dice(-0.2, 0.2);
        slab(b, [hang - 0.2, y + 0.02, 1.775], [hang + 0.2, y + 0.46, 1.795], 0, { front: of(cloth), back: of(cloth), side: of(cloth), top: of(cloth) });
      }
    }
  }
  for (const x of [-2.88, -0.96, 0.96, 2.88]) {
    cuboid(b, [x, 0.2, 1.7], [0.13, 5.9, 0.13], 0.02, RUST);
    hatchTape(b, south(x, 0.6, 1.765), [0, 0], [0.12, 0.5]);
  }
  slab(b, [-3.0, 6.08, -1.98], [3.0, 6.22, 1.96], 0.04, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('corrugated', 'rustDeep', 1), bottom: of('graphiteDeep'), edge: of('rust') });
  glint(b, south(0, 6.15, 1.96), [0, 0], [5.8, 0.05], 'amber');
  const board = bolted(b, south(-1.3, 6.62, 1.6), [0, 0], [2.7, 0.7], 0.18, 0.05, DARK);
  outlined(b, board, [0, 0], [2.5, 0.52], 0.07, 0.035, lit('dimWarm'));
  script(b, board, '8H BEDS', { size: 0.36, weight: 0.06, lift: LIFT }, lit('amber'));
  for (const x of [-2.4, -0.2]) cuboid(b, [x, 6.2, 1.5], [0.1, 0.5, 0.1], 0.01, STEEL);
  for (let pair = 0; pair < 4; pair++) boots(b, [-2.3 + pair * 0.52, 0.2, 1.42], pick(dice, ['graphiteDeep', 'rustDeep', 'navy'] as const));
  roofUnit(b, [1.3, 6.2, -0.4], [1.5, 0.62, 1.1]);
  tank(b, [-1.9, 6.2, -1.1], 0.44, 1.1, 'crimson', 'rust');
  stack(b, [-0.5, 6.2, -1.2], 0.14, 0.8);
  aerial(b, [2.4, 6.2, -1.3], 1.5, 'red', 2);
  stairs(b, [0, 1.42, back - 0.2], { levels: 5, rise: 1.18, run: 2.2, deep: 0.4 });
  for (const way of [1, -1] as const) {
    const flank = way === 1 ? east(right, 0, -0.4) : west(-right, 0, -0.4);
    for (let tier = 0; tier < 4; tier++) {
      if ((tier + (way > 0 ? 0 : 1)) % 2) cooler(b, slide(flank, 0.4 * way, 1.5 + tier * 1.2), [0.8, 0.54], 0.24, tier % 3 ? SOFT : RUST);
      else windowOf(b, flank, [0.3 * way, 1.5 + tier * 1.2], [0.9, 0.6], dice);
    }
    run(b, [[way * (right + 0.08), 0.3, 0.7], [way * (right + 0.08), 5.9, 0.7]], 0.07, way > 0 ? 'hazard' : 'steel', 'graphiteLight');
  }
  moving([2.3, 1.82, 1.76], sway('x', 0.12, 1.5, variant), (part) => {
    slab(part, [-0.26, -0.62, -0.012], [0.26, 0, 0.012], 0, { front: of('cream'), back: of('cream'), side: of('cream') });
    patch(part, south(0, -0.44, 0.012), [0, 0], [0.52, 0.07], of('teal'), LIFT);
  });
});

function carriage(b: ModelBuilder, y: number, z: number, long: number, dice: Dice, first: number, stripe: Neon): void {
  const half = long / 2;
  const ring = (x: number, wide: number, tall: number): Point[] => [[x, y + 0.06, z - 0.62 * wide], [x, y + 0.06, z + 0.62 * wide], [x, y + 0.36, z + 0.86 * wide], [x, y + 1.02 * tall, z + 0.84 * wide], [x, y + 1.26 * tall, z + 0.62 * wide], [x, y + 1.32 * tall, z], [x, y + 1.26 * tall, z - 0.62 * wide], [x, y + 1.02 * tall, z - 0.84 * wide], [x, y + 0.36, z - 0.86 * wide]];
  hull(b, [ring(-half, 0.72, 0.86), ring(-half + 0.36, 1, 1), ring(half - 0.36, 1, 1), ring(half, 0.72, 0.86)], byFacing({ face: of('enamel'), top: of('enamelDeep'), under: of('graphite'), side: of('enamelDark') }), [of('enamelDark'), of('enamelDark')]);
  for (const way of [1, -1] as const) {
    const face = way === 1 ? south(0, y + 0.7, z + 0.858) : north(0, y + 0.7, z - 0.858);
    patch(b, face, [0, 0.0], [long - 0.9, 0.6], of('graphite'), 0.004);
    for (let cell = 0; cell < 6; cell++) {
      const x = (cell - 2.5) * ((long - 1.0) / 6);
      for (let row = 0; row < 2; row++) {
        const at = slide(face, x, row === 0 ? 0.15 : -0.15, 0.004);
        const glow = pick(dice, ['dimViolet', 'violet', 'dimWarm', 'dimPink', null, null] as const);
        patch(b, at, [0, 0], [0.5, 0.24], glow ? lit(glow) : of('glass'), LIFT);
        patch(b, at, [0.3, 0.03], [0.04, 0.07], lit(way === 1 && (first + cell * 2 + row) % 7 === 3 ? 'red' : 'dimGreen'), LIFT);
        if (glow && dice(0, 1) < 0.5) decal(b, at, [[-0.2, -0.12], [0.12, -0.12], [0.08, -0.03], [-0.06, 0.03], [-0.18, -0.02]], of('graphiteDeep'), LIFT * 2);
      }
      if (cell < 5) patch(b, slide(face, x + (long - 1.0) / 12, 0, 0.004), [0, 0], [0.05, 0.6], of('enamelDark'), LIFT * 2);
    }
    glint(b, slide(face, 0, -0.38, 0.0), [0, 0], [long - 0.86, 0.06], stripe);
  }
  for (const side of [-1, 1]) for (const dz of [-0.5, 0.5]) cuboid(b, [side * (half - 0.7), y - 0.06, z + dz], [0.3, 0.16, 0.2], 0.02, DARK);
}

export const podCourt = prop((b, moving, variant) => {
  const dice = diceOf(variant * 3 + 17);
  slab(b, [-2.46, 0, -1.46], [2.46, 0.18, 1.46], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('concrete', 'enamelDark', 1), edge: of('graphiteLight') });
  const levels = [[0.32, 0.0, 4.6], [1.84, -0.1, 4.5], [3.36, 0.04, 4.6]] as const;
  levels.forEach(([y, z, long], index) => {
    carriage(b, y, z, long, dice, index * 12, index === 1 ? 'violet' : 'cyan');
    for (const x of [-1.7, 0, 1.7]) slab(b, [x - 0.1, y + 1.3, -0.96], [x + 0.1, y + 1.46, 0.96], 0.01, { front: of('hazard'), back: of('hazard'), side: of('hazardDeep'), top: of('hazard') });
    script(b, south(2.0, y + 1.1, z + 0.76), `${index * 12 + 1}-${index * 12 + 12}`, { size: 0.1, lift: 0.05 }, of('graphiteDeep'));
  });
  for (const x of [-2.36, 2.36]) for (const z of [-1.14, 1.14]) {
    cuboid(b, [x, 0.18, z], [0.12, 4.72, 0.12], 0.02, STEEL);
    hatchTape(b, south(x, 0.6, z + 0.06), [0, 0], [0.11, 0.44]);
  }
  for (const y of [1.74, 3.26, 4.82]) for (const z of [-1.14, 1.14]) slab(b, [-2.4, y, z - 0.04], [2.4, y + 0.08, z + 0.04], 0, of('steel'));
  for (const side of [-1, 1]) pipe(b, [[side * 2.36, 0.3, -1.14], [side * 2.36, 1.74, 1.14], [side * 2.36, 3.26, -1.14], [side * 2.36, 4.82, 1.14]], { radius: 0.03, sides: 4, paint: of('steelLight') });
  for (const rail of [-0.16, 0.16]) pipe(b, [[-2.0 + rail, 0.18, 1.24], [-2.0 + rail, 5.0, 1.24]], { radius: 0.024, sides: 4, paint: of('hazard') });
  for (let rung = 0; rung < 16; rung++) slab(b, [-2.16, 0.42 + rung * 0.29, 1.225], [-1.84, 0.45 + rung * 0.29, 1.255], 0, of('steelLight'));
  slab(b, [-2.5, 4.86, -1.4], [2.5, 4.98, 1.4], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('corrugated', 'plumDeep', 1), bottom: of('graphiteDeep'), edge: of('plum') });
  glint(b, south(0, 4.92, 1.4), [0, 0], [4.8, 0.05], 'violet');
  const board = bolted(b, south(0.7, 5.32, 1.1), [0, 0], [2.5, 0.62], 0.18, 0.05, DARK);
  outlined(b, board, [0, 0], [2.32, 0.46], 0.06, 0.03, lit('dimViolet'));
  script(b, board, 'COURT 36', { size: 0.27, weight: 0.05, lift: LIFT }, lit('violet'));
  for (const x of [-0.3, 1.7]) cuboid(b, [x, 4.96, 1.02], [0.09, 0.36, 0.09], 0.01, STEEL);
  roofUnit(b, [-1.1, 4.98, -0.2], [1.3, 0.56, 1.0]);
  aerial(b, [2.0, 4.98, -0.9], 1.2, 'red', 2);
  const boxes = bolted(b, south(1.72, 0.86, 1.2), [0, 0], [0.9, 0.7], 0.12, 0.03, DARK);
  for (let box = 0; box < 12; box++) patch(b, boxes, [-0.3 + (box % 4) * 0.2, 0.2 - Math.floor(box / 4) * 0.2], [0.15, 0.14], box === 6 ? lit('red') : of('steel'), LIFT);
  cable(b, [-2.3, 4.8, 1.2], [2.3, 4.7, 1.2], 0.3, 0.018);
  for (let bulb = 0; bulb < 7; bulb++) {
    const share = (bulb + 0.5) / 7;
    disc(b, south(-2.3 + share * 4.6, 4.75 - Math.sin(share * Math.PI) * 0.3 - 0.05, 1.22), 0.045, 6, lit(bulb % 2 ? 'violet' : 'warm'), 0);
  }
  moving([-0.9, 5.0, 1.2], blink(1.4), (part) => beacon(part, [0, 0, 0], 'violet', 0.06));
});

export const HOUSING = { tenement, hotBunks, podCourt } as const satisfies Readonly<Record<string, PropDesign>>;
