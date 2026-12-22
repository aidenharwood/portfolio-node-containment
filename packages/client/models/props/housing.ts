import type { ModelBuilder, Paint } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { byFacing, chamfered, decal, disc, hull, louvres, patch, pipe, slab, type Outline, type Panel } from '../kit/hardware.ts';
import { BLUE, bolted, cable, cooler, cuboid, DARK, east, glint, GREY, hatchTape, LIFT, lit, north, of, outlined, run, RUST, skin, slide, SOFT, south, STEEL, under, west, type Hue, type Neon, type Pair } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';
import { blink, diceOf, pick, prop, sway, type Dice, type PropDesign } from './kit.ts';
import { aerial, beacon, boots, occupant, paper, plate, pod, railing, roller, roofUnit, rungs, stack, tank } from './parts.ts';
import { doorway, storeys } from './scale.ts';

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
  const [wide, tall] = [size[0] - 0.14, size[1] - 0.14];
  const frame = bolted(b, panel, at, size, 0.05, 0.02, DARK);
  patch(b, frame, [0, 0], [wide, tall], glow ? lit(glow) : of('glass'), LIFT);
  const scene = glow ? dice(0, 1) : 1;
  if (scene < 0.24 && tall > 0.84) occupant(b, frame, dice(-0.12, 0.12), -tall / 2);
  else if (scene < 0.6) for (let slat = 0; slat * 0.12 < tall * 0.5; slat++) patch(b, frame, [0, tall / 2 - 0.05 - slat * 0.12], [wide, 0.05], of('graphiteDeep'), LIFT * 2);
  patch(b, frame, [0, 0], [0.04, tall], of('graphiteDeep'), LIFT * 3);
}

export function stairs(b: ModelBuilder, at: Point, { levels, rise, run: reach, deep, look = 'rust' }: { readonly levels: number; readonly rise: number; readonly run: number; readonly deep: number; readonly look?: Hue }): void {
  const [x, y, z] = at;
  for (let level = 0; level < levels; level++) {
    const base = y + level * rise;
    const way = level % 2 ? -1 : 1;
    slab(b, [x - reach / 2 - 0.3, base - 0.06, z - deep / 2], [x + reach / 2 + 0.3, base, z + deep / 2], 0, { front: of(look), back: of(look), side: of(look), top: skin('grating', 'steelLight', 2), bottom: of('graphiteDeep') });
    railing(b, [x - reach / 2 - 0.3, x + reach / 2 + 0.3], base, z - deep / 2);
    if (level === levels - 1) continue;
    const steps = Math.round(rise / 0.24);
    for (let step = 0; step < steps; step++) {
      const share = (step + 0.5) / steps;
      const [along, high] = [x + way * reach * (share - 0.5), base + rise * share];
      slab(b, [along - 0.1, high - 0.035, z - deep * 0.32], [along + 0.1, high, z + deep * 0.32], 0, of('steel'));
    }
  }
}

const POD_GLOWS: readonly (Neon | null)[] = ['dimWarm', 'dimWarm', 'dimCyan', 'dimPink', null, null];
const WALLS: readonly Hue[] = ['blueLight', 'plumLight', 'enamelDeep', 'tealLight'];

export const tenement = prop((b, moving, variant) => {
  const dice = diceOf(variant * 7 + 3);
  const [right, back, front] = [3.3, -2.8, 2.36];
  const decks = storeys(b, 2.9, 2.8, variant % 3 === 2 ? 3 : 2);
  const top = decks.at(-1)! + 2.9;
  carcass(b, [-right, 0, back], [right, top, front], 0.12, skin('concrete', WALLS[variant % 4], 0.5), 'graphite');
  const face = south(0, 0, front);
  bolted(b, face, [0, 0.18], [6.66, 0.36], 0.16, 0.04, DARK);
  const [wide, tall] = doorway(b, 1.3, 2.32);
  const porch = bolted(b, face, [-2.1, 1.31], [1.74, 2.6], 0.24, 0.07, SOFT);
  patch(b, porch, [0, -0.1], [wide, tall], of('graphiteDeep'), LIFT);
  for (const side of [-1, 1]) {
    const leaf = bolted(b, porch, [side * 0.32, -0.1], [0.62, tall - 0.04], 0.05, 0.02, BLUE);
    patch(b, leaf, [side * -0.08, 0.42], [0.18, 0.92], lit('dimCyan'), LIFT);
    patch(b, leaf, [side * -0.22, -0.16], [0.05, 0.36], of('steelLight'), LIFT);
  }
  glint(b, porch, [0, 1.15], [1.3, 0.06], 'cyan');
  const call = bolted(b, face, [-0.98, 1.4], [0.34, 0.72], 0.1, 0.03, DARK);
  for (let bell = 0; bell < 12; bell++) glint(b, call, [-0.06 + (bell % 2) * 0.12, 0.25 - Math.floor(bell / 2) * 0.095], [0.08, 0.05], bell === 9 ? 'red' : bell % 5 === 2 ? 'amber' : 'dimWarm');
  const garage = bolted(b, face, [1.16, 1.32], [3.3, 2.6], 0.1, 0.05, DARK);
  roller(b, slide(garage, 0, -0.1), doorway(b, 2.94, 2.34), variant % 2 ? 'rustLight' : 'plumLight');
  script(b, slide(garage, 0.7, -0.1, LIFT), `B${(variant % 8) + 1}`, { size: 0.66, weight: 0.12, lift: LIFT }, of('enamelDeep'));
  hatchTape(b, slide(garage, 0, -1.19), [0, 0], [2.94, 0.15]);
  cuboid(b, [0, 2.7, 2.74], [6.74, 0.2, 0.86], 0.05, DARK);
  const trim: Neon = variant % 3 === 1 ? 'amber' : 'pink';
  glint(b, south(0, 2.8, 3.17), [0, 0], [6.5, 0.05], trim);
  for (const [panel, x] of [[east, 3.37], [west, -3.37]] as const) glint(b, panel(x, 2.8, 2.74), [0, 0], [0.7, 0.05], trim);
  for (const x of [-2.2, 0, 2.2]) patch(b, under(x, 2.7, 2.82), [0, 0], [1.3, 0.13], lit(x === 0 ? 'cold' : 'warm'), LIFT);
  decks.forEach((y, level) => {
    if (level > 0) slab(b, [-2.26, y - 0.14, front - 0.02], [2.5, y, 3.06], 0.02, { front: of('graphite'), back: null, side: of('graphite'), top: skin('grating', 'steelLight', 1), bottom: of('graphiteDeep') });
    railing(b, [-2.22, 2.46], y, 3.02, 'steelLight');
    if (level > 0) glint(b, south(0.12, y - 0.07, 3.06), [0, 0], [4.6, 0.04], 'cyan', 0.004);
    for (let row = 0; row < 2; row++) for (let column = 0; column < 4; column++) pod(b, [-1.62 + column * 1.16, y + 0.72 + row * 1.24], front - 0.04, pick(dice, POD_GLOWS), level * 5 + row * 3 + column * 2 + variant);
    rungs(b, 0.12 + (level % 2 ? -1.16 : 1.16), front + 0.4, [y, y + 2.0], 'hazard');
  });
  for (const [index, x] of [2.66, 2.82, 2.98].entries()) run(b, [[x, 2.9, front + 0.08], [x, top - 0.3, front + 0.08], [x, top + 0.1, front - 0.2]], 0.05, index === 1 ? 'hazard' : 'steel', 'graphiteLight');
  const [blade, middle, long] = [-2.78, top - 2.96, 5.4];
  const board = bolted(b, slide(face, blade, middle), [0, 0], [0.86, long], 0.34, 0.06, DARK);
  outlined(b, board, [0, 0], [0.7, long - 0.18], 0.08, 0.035, lit('cyan'));
  script(b, board, 'PODS', { size: 0.62, weight: 0.105, stacked: true, lift: LIFT }, lit('pink'));
  script(b, west(blade - 0.43, middle, front + 0.17), 'PODS', { size: 0.26, stacked: true, lift: LIFT }, lit('pink'));
  for (const way of [1, -1] as const) {
    const wall = way === 1 ? east(right, 0, -0.2) : west(-right, 0, -0.2);
    decks.forEach((y, level) => {
      windowOf(b, wall, [way * -1.3, y + 1.5], [0.98, 1.24], dice);
      windowOf(b, wall, [way * 0.2, y + 1.5], [0.98, 1.24], dice);
      if ((level + variant) % 2 === 0) cooler(b, slide(wall, way * 1.5, y + 1.0), [0.84, 0.56], 0.3);
      else windowOf(b, wall, [way * 1.5, y + 1.5], [0.86, 1.24], dice, null);
      bolted(b, wall, [0, y - 0.05], [5.0, 0.14], 0.05, 0.02, DARK);
    });
    run(b, [[way * (right + 0.1), 0.2, 2.0], [way * (right + 0.1), top - 0.2, 2.0]], 0.08, 'steel', 'graphiteLight');
    bolted(b, wall, [0, 0.18], [5.0, 0.36], 0.08, 0.03, DARK);
    louvres(b, wall, [way * 1.4, 1.5], [1.2, 0.8], 5, of('graphiteDeep'), LIFT);
  }
  paper(b, east(right, 1.5, -0.5), [0, 0], [0.5, 0.7], 4, 'crimson');
  const rear = north(0, 0, back);
  bolted(b, rear, [0, 0.18], [6.4, 0.36], 0.08, 0.03, DARK);
  for (const y of decks) for (const x of [-2.3, 2.3]) windowOf(b, rear, [x, y + 1.5], [0.98, 1.24], dice);
  stairs(b, [0, decks[0]!, back - 0.28], { levels: decks.length, rise: 2.8, run: 2.0, deep: 0.52 });
  rungs(b, 0.9, back - 0.3, [0.5, 2.9], 'rust');
  const service = bolted(b, rear, [-1.8, 1.27], [1.2, 2.5], 0.06, 0.03, GREY);
  outlined(b, service, [0, -0.06], doorway(b, 1.0, 2.3), 0, 0.03, of('graphiteDeep'));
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
  moving([blade, middle + long / 2 + 0.03, front + 0.2], blink(1.1), (part) => beacon(part, [0, 0, 0], 'pink', 0.07));
});

const CLOTHS: readonly Hue[] = ['crimson', 'navy', 'cream', 'teal', 'rose', 'ochre'];

const SLEEPER: Outline = [[-0.42, -0.28], [0.76, -0.28], [0.74, -0.12], [0.34, 0.0], [-0.04, -0.06], [-0.36, -0.02]];

function bunk(b: ModelBuilder, frame: Panel, dice: Dice): void {
  const roll = dice(0, 1);
  const glow: Neon | null = roll < 0.4 ? 'dimWarm' : roll < 0.55 ? 'amber' : roll < 0.68 ? 'dimPink' : null;
  patch(b, frame, [0, 0], [1.6, 0.92], glow ? lit(glow) : of('graphiteDeep'), LIFT);
  patch(b, frame, [0, -0.36], [1.6, 0.18], of('cream'), LIFT * 2);
  patch(b, frame, [-0.58, -0.22], [0.38, 0.12], of('ink'), LIFT * 2);
  if (roll < 0.75) {
    decal(b, frame, SLEEPER, of(pick(dice, CLOTHS)), LIFT * 3);
    decal(b, frame, chamfered([-0.57, -0.08], [0.25, 0.23], 0.07), of('graphite'), LIFT * 3);
  }
  if (dice(0, 1) < 0.5) patch(b, frame, [dice(0, 1) < 0.5 ? -0.52 : 0.52, 0.0], [0.56, 0.9], of(pick(dice, CLOTHS)), LIFT * 4);
  glint(b, slide(frame, 0.7, 0.38), [0, 0], [0.12, 0.05], glow ? 'green' : 'red', LIFT * 5);
}

export const hotBunks = prop((b, moving, variant) => {
  const dice = diceOf(variant * 5 + 11);
  const [right, back, front] = [2.86, -1.86, 1.0];
  const wall = skin('corrugated', 'rust', 1);
  const decks = storeys(b, 0.24, 2.8, variant % 3 === 1 ? 2 : 3);
  const top = decks.at(-1)! + 2.76;
  const roof = top + 0.12;
  slab(b, [-2.96, 0, -1.96], [2.96, 0.2, 1.94], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('concrete', 'enamelDark', 1), edge: of('graphiteLight') });
  slab(b, [-right, 0.2, back], [right, top, front], 0.06, { front: of('rustDeep'), back: wall, side: wall, top: of('graphite'), edge: of('rustDeep') });
  decks.forEach((y, tier) => {
    if (tier > 0) {
      slab(b, [-2.94, y - 0.14, front - 0.02], [2.94, y, 1.8], 0.02, { front: of('rust'), back: of('rust'), side: of('rust'), top: skin('grating', 'steelLight', 1), bottom: of('graphiteDeep') });
      railing(b, [-2.9, 2.9], y, 1.76);
      glint(b, south(0, y - 0.07, 1.8), [0, 0], [5.8, 0.04], tier % 2 ? 'amber' : 'dimWarm', 0.004);
      for (let line = 0; line < 4; line++) if (dice(0, 1) < 0.55) {
        const [cloth, hang] = [pick(dice, CLOTHS), -2.2 + line * 1.45 + dice(-0.2, 0.2)];
        slab(b, [hang - 0.24, y + 0.34, 1.775], [hang + 0.24, y + 0.97, 1.795], 0, { front: of(cloth), back: of(cloth), side: of(cloth), top: of(cloth) });
      }
    }
    for (let bay = 0; bay < 3; bay++) for (let berth = 0; berth < 2; berth++) bunk(b, bolted(b, south(-1.9 + bay * 1.9, y + 0.72 + berth * 1.24, front), [0, 0], [1.8, 1.12], 0.09, 0.03, (tier + berth) % 2 ? RUST : DARK), dice);
    for (const x of [-0.95, 0.95]) rungs(b, x, front + 0.16, [y, y + 1.9]);
  });
  for (const x of [-2.88, -0.96, 0.96, 2.88]) {
    cuboid(b, [x, 0.2, 1.7], [0.13, top - 0.2, 0.13], 0.02, RUST);
    hatchTape(b, south(x, 0.6, 1.765), [0, 0], [0.12, 0.5]);
  }
  slab(b, [-3.0, top - 0.02, -1.98], [3.0, roof, 1.96], 0.04, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('corrugated', 'rustDeep', 1), bottom: of('graphiteDeep'), edge: of('rust') });
  glint(b, south(0, top + 0.05, 1.96), [0, 0], [5.8, 0.05], 'amber');
  const board = bolted(b, south(-1.3, roof + 0.42, 1.6), [0, 0], [2.7, 0.7], 0.18, 0.05, DARK);
  outlined(b, board, [0, 0], [2.5, 0.52], 0.07, 0.035, lit('dimWarm'));
  script(b, board, '8H BEDS', { size: 0.36, weight: 0.06, lift: LIFT }, lit('amber'));
  for (const x of [-2.4, -0.2]) cuboid(b, [x, roof, 1.5], [0.1, 0.5, 0.1], 0.01, STEEL);
  for (let pair = 0; pair < 4; pair++) boots(b, [-2.3 + pair * 0.52, 0.2, 1.42], pick(dice, ['graphiteDeep', 'rustDeep', 'navy'] as const));
  roofUnit(b, [1.3, roof, -0.4], [1.5, 0.62, 1.1]);
  tank(b, [-1.9, roof, -1.1], 0.44, 1.1, 'crimson', 'rust');
  stack(b, [-0.5, roof, -1.2], 0.14, 0.8);
  aerial(b, [2.4, roof, -1.3], 1.5, 'red', 2);
  stairs(b, [0, decks[0]!, back - 0.24], { levels: decks.length, rise: 2.8, run: 2.2, deep: 0.4 });
  for (const way of [1, -1] as const) {
    const flank = way === 1 ? east(right, 0, -0.4) : west(-right, 0, -0.4);
    decks.forEach((y, tier) => {
      if ((tier + (way > 0 ? 0 : 1)) % 2) cooler(b, slide(flank, 0.4 * way, y + 1.4), [0.8, 0.54], 0.24, tier % 3 ? SOFT : RUST);
      else windowOf(b, flank, [0.3 * way, y + 1.5], [0.98, 1.2], dice);
    });
    run(b, [[way * (right + 0.08), 0.3, 0.7], [way * (right + 0.08), top - 0.2, 0.7]], 0.07, way > 0 ? 'hazard' : 'steel', 'graphiteLight');
  }
  moving([2.3, decks[1]! + 0.95, 1.8], sway('x', 0.12, 1.5, variant), (part) => {
    slab(part, [-0.32, -0.8, -0.012], [0.32, 0, 0.012], 0, { front: of('cream'), back: of('cream'), side: of('cream') });
    patch(part, south(0, -0.56, 0.012), [0, 0], [0.64, 0.09], of('teal'), LIFT);
  });
});

function carriage(b: ModelBuilder, y: number, z: number, long: number, dice: Dice, first: number, stripe: Neon): void {
  const half = long / 2;
  const ring = (x: number, wide: number, tall: number): Point[] => ([[0.1, -0.62], [0.1, 0.62], [0.34, 0.86], [2.1, 0.84], [2.34, 0.62], [2.42, 0], [2.34, -0.62], [2.1, -0.84], [0.34, -0.86]] as const).map(([high, out]): Point => [x, y + (high > 1 ? high * tall : high), z + out * wide]);
  hull(b, [ring(-half, 0.72, 0.9), ring(-half + 0.36, 1, 1), ring(half - 0.36, 1, 1), ring(half, 0.72, 0.9)], byFacing({ face: of('enamel'), top: of('enamelDeep'), under: of('graphite'), side: of('enamelDark') }), [of('enamelDark'), of('enamelDark')]);
  const pitch = (long - 0.7) / 4;
  for (const way of [1, -1] as const) {
    const face = way === 1 ? south(0, y + 1.16, z + 0.862) : north(0, y + 1.16, z - 0.862);
    patch(b, face, [0, 0], [long - 0.72, 1.56], of('graphite'), 0.004);
    for (let cell = 0; cell < 4; cell++) for (let row = 0; row < 2; row++) {
      const hatch = slide(face, (cell - 1.5) * pitch, row === 0 ? 0.39 : -0.39, 0.004);
      const glow = pick(dice, ['dimViolet', 'violet', 'dimWarm', 'dimPink', null, null] as const);
      plate(b, hatch, [0, 0], [pitch - 0.1, 0.72], 0.1, of('enamelDark'), LIFT);
      plate(b, hatch, [0, 0.02], [pitch - 0.26, 0.52], 0.08, glow ? lit(glow) : of('glass'), LIFT * 2);
      if (glow && dice(0, 1) < 0.6) decal(b, hatch, [[-0.2, -0.24], [0.2, -0.24], [0.17, -0.06], [0.08, 0.02], [0.09, 0.12], [0.0, 0.18], [-0.09, 0.12], [-0.08, 0.02], [-0.17, -0.06]], of('graphiteDeep'), LIFT * 3);
      patch(b, hatch, [pitch / 2 - 0.09, 0], [0.05, 0.16], lit(way === 1 && (first + cell * 2 + row) % 7 === 3 ? 'red' : 'dimGreen'), LIFT * 2);
    }
    glint(b, slide(face, 0, 0.86, 0.0), [0, 0], [long - 0.86, 0.08], stripe);
  }
  for (const side of [-1, 1]) for (const dz of [-0.5, 0.5]) cuboid(b, [side * (half - 0.7), y - 0.06, z + dz], [0.3, 0.2, 0.2], 0.02, DARK);
}

export const podCourt = prop((b, moving, variant) => {
  const dice = diceOf(variant * 3 + 17);
  const levels = storeys(b, 0.34, 2.8, variant % 2 ? 3 : 2);
  const top = levels.at(-1)! + 2.8;
  slab(b, [-2.46, 0, -1.46], [2.46, 0.18, 1.46], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('concrete', 'enamelDark', 1), edge: of('graphiteLight') });
  levels.forEach((y, index) => {
    const [z, long] = index % 2 ? [-0.1, 4.5] : [0.02, 4.6];
    carriage(b, y, z, long, dice, index * 8, index % 2 ? 'violet' : 'cyan');
    for (const x of [-1.7, 0, 1.7]) slab(b, [x - 0.1, y + 2.36, -0.96], [x + 0.1, y + 2.7, 0.96], 0.01, { front: of('hazard'), back: of('hazard'), side: of('hazardDeep'), top: of('hazard') });
    script(b, south(1.86, y + 2.16, z + 0.8), `${index * 8 + 1}-${index * 8 + 8}`, { size: 0.12, lift: 0.05 }, of('graphiteDeep'));
    for (const depth of [-1.14, 1.14]) slab(b, [-2.4, y + 2.62, depth - 0.04], [2.4, y + 2.74, depth + 0.04], 0, of('steel'));
    for (const side of [-1, 1]) pipe(b, [[side * 2.36, y, index % 2 ? 1.14 : -1.14], [side * 2.36, y + 2.66, index % 2 ? -1.14 : 1.14]], { radius: 0.03, sides: 4, paint: of('steelLight') });
  });
  for (const x of [-2.36, 2.36]) for (const z of [-1.14, 1.14]) {
    cuboid(b, [x, 0.18, z], [0.12, top - 0.2, 0.12], 0.02, STEEL);
    hatchTape(b, south(x, 0.6, z + 0.06), [0, 0], [0.11, 0.44]);
  }
  rungs(b, -2.0, 1.24, [0.18, top], 'hazard');
  slab(b, [-2.5, top, -1.4], [2.5, top + 0.12, 1.4], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('corrugated', 'plumDeep', 1), bottom: of('graphiteDeep'), edge: of('plum') });
  glint(b, south(0, top + 0.06, 1.4), [0, 0], [4.8, 0.05], 'violet');
  const board = bolted(b, south(0.7, top + 0.46, 1.1), [0, 0], [2.5, 0.62], 0.18, 0.05, DARK);
  outlined(b, board, [0, 0], [2.32, 0.46], 0.06, 0.03, lit('dimViolet'));
  script(b, board, 'COURT 36', { size: 0.27, weight: 0.05, lift: LIFT }, lit('violet'));
  for (const x of [-0.3, 1.7]) cuboid(b, [x, top + 0.1, 1.02], [0.09, 0.36, 0.09], 0.01, STEEL);
  roofUnit(b, [-1.1, top + 0.12, -0.2], [1.3, 0.56, 1.0]);
  aerial(b, [2.0, top + 0.12, -0.9], 1.2, 'red', 2);
  const boxes = bolted(b, south(1.86, 1.2, 1.2), [0, 0], [0.9, 0.7], 0.12, 0.03, DARK);
  for (let box = 0; box < 12; box++) patch(b, boxes, [-0.3 + (box % 4) * 0.2, 0.2 - Math.floor(box / 4) * 0.2], [0.15, 0.14], box === 6 ? lit('red') : of('steel'), LIFT);
  cable(b, [-2.3, top - 0.06, 1.2], [2.3, top - 0.16, 1.2], 0.3, 0.018);
  for (let bulb = 0; bulb < 7; bulb++) {
    const share = (bulb + 0.5) / 7;
    disc(b, south(-2.3 + share * 4.6, top - 0.16 - Math.sin(share * Math.PI) * 0.3, 1.22), 0.045, 6, lit(bulb % 2 ? 'violet' : 'warm'), 0);
  }
  moving([-0.9, top + 0.14, 1.2], blink(1.4), (part) => beacon(part, [0, 0, 0], 'violet', 0.06));
});

export const HOUSING = { tenement, hotBunks, podCourt } as const satisfies Readonly<Record<string, PropDesign>>;
