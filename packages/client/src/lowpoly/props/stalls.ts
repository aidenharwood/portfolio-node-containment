import type { ModelBuilder, Point } from '../builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, symbol, type Finish, type Outline, type Panel } from '../hardware.ts';
import { AMBER, BLUE, bolted, cable, chevronRow, cooler, CRIMSON, cross, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, ringAt, run, RUST, screen, skin, slide, SOFT, south, STEEL, TEAL, under, west, type Hue, type Neon, type Pair } from '../scenery.ts';
import { mark, script } from '../signage.ts';
import { blink, both, prop, slide as drift, spin, type Moving, type PropDesign } from './kit.ts';
import { aerial, beacon, paper, payPad, plate, stack, steam } from './parts.ts';

interface StallLook {
  readonly cladding: Hue;
  readonly trim: Finish;
  readonly roof: Hue;
  readonly neon: Neon;
  readonly dim: Neon;
  readonly sign: string;
  readonly letters: number;
  readonly at: number;
  readonly width: number;
  readonly text?: Neon;
  readonly tag: string;
}

const COUNTER = 1.05;
const ROOF = 2.34;

function stall(b: ModelBuilder, { cladding, trim, roof, neon, dim, sign, letters, at, width, text = neon, tag }: StallLook): void {
  const sheet = skin('corrugated', cladding, 1);
  slab(b, [-1.47, 0, -0.95], [1.47, 0.14, 0.84], 0.04, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tread', 'enamelDeep', 1), edge: of('graphiteLight') });
  slab(b, [-1.4, 0.14, -0.9], [1.4, 2.2, -0.78], 0, { back: sheet, front: lit(dim), side: sheet });
  for (const side of [-1, 1]) slab(b, [side * 1.35 - 0.05, 0.14, -0.78], [side * 1.35 + 0.05, 2.2, 0.36], 0, { left: side < 0 ? sheet : of('graphiteDeep'), right: side > 0 ? sheet : of('graphiteDeep'), front: of('graphite') });
  for (const y of [1.3, 1.68]) cuboid(b, [0, y, -0.68], [2.56, 0.04, 0.2], 0, STEEL);
  cuboid(b, [0, 0.14, 0.46], [2.8, 0.8, 0.24], 0.03, trim);
  slab(b, [-1.5, 0.93, 0.16], [1.5, COUNTER, 0.98], 0.03, { front: of('steelLight'), side: of('steel'), back: of('steel'), top: of('steel'), bottom: of('graphiteDeep'), edge: of('steelLight') });
  glint(b, south(0, 0.99, 0.98), [0, 0], [2.84, 0.035], neon);
  const front = south(0, 0.52, 0.58);
  plate(b, front, [0, 0], [2.6, 0.58], 0.07, of('graphiteDeep'));
  glint(b, slide(front, 0, -0.33), [0, 0], [2.6, 0.035], neon);
  for (const side of [-1, 1]) {
    cuboid(b, [side * 1.36, COUNTER, 0.44], [0.12, 1.2, 0.14], 0.02, DARK);
    glint(b, south(side * 1.36, 1.62, 0.51), [0, 0], [0.045, 0.92], neon);
  }
  slab(b, [-1.56, 2.2, -1.0], [1.56, ROOF, 1.06], 0.04, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('corrugated', roof, 1), bottom: of('graphiteDeep'), edge: of(roof) });
  glint(b, south(0, 2.27, 1.06), [0, 0], [3.0, 0.05], neon);
  patch(b, under(0, 2.2, 0.62), [0, 0], [2.5, 0.09], lit('warm'), LIFT);
  for (const x of [at - width * 0.36, at + width * 0.36]) cuboid(b, [x, ROOF, 0.56], [0.09, 0.16, 0.3], 0.01, STEEL);
  const board = bolted(b, south(at, 2.84, 0.6), [0, 0], [width, 0.76], 0.18, 0.05, DARK);
  plate(b, board, [0, 0], [width - 0.12, 0.64], 0.07, of('glass'));
  outlined(b, board, [0, 0], [width - 0.14, 0.62], 0.07, 0.03, lit(dim), LIFT * 2);
  script(b, board, sign, { size: letters, weight: letters * 0.17, lift: LIFT * 2 }, lit(text));
  const rear = north(at, 2.84, 0.6);
  louvres(b, rear, [0, 0], [width * 0.8, 0.4], 3, of('graphiteDeep'), LIFT);
  for (const x of [at - width * 0.4, at + width * 0.4]) pipe(b, [[x, 3.1, 0.58], [x, ROOF, -0.1]], { radius: 0.022, sides: 4, paint: of('steelLight') });
  const hatch = bolted(b, north(0.62, 1.02, -0.9), [0, 0], [0.8, 1.66], 0.05, 0.03, GREY);
  script(b, slide(hatch, 0, 0.42), tag, { size: 0.16, lift: LIFT }, of('ink'));
  louvres(b, hatch, [0, -0.52], [0.5, 0.3], 4, of('graphiteDeep'), LIFT);
  patch(b, hatch, [0.28, -0.08], [0.05, 0.24], of('steelLight'), LIFT);
  run(b, [[0.5, 0.1, -1.0], [0.5, 1.5, -1.0], [0.24, 1.76, -1.0], [0.24, 2.3, -1.0]], 0.045, 'steel', 'graphiteLight');
  cable(b, [1.0, 2.2, -0.98], [1.32, 0.5, -0.96], 0.1, 0.02);
}

function bowl(b: ModelBuilder, [x, y, z]: Point, hue: Hue, broth: Hue, radius = 0.13): void {
  barrel(b, [x, y, z], [x, y + radius * 0.95, z], [[0, radius * 0.55, of(hue)], [0.55, radius * 0.95, of(hue)], [1, radius, of('ink')]], { sides: 8, end: of(broth) });
}

export const eelBar = prop((b, moving) => {
  stall(b, { cladding: 'rust', trim: CRIMSON, roof: 'crimson', neon: 'pink', dim: 'dimPink', sign: 'EEL', letters: 0.46, at: 0.42, width: 1.7, tag: 'E-04' });
  mark(b, south(-0.94, 2.9, 0.62), 'eel', { size: 0.46, weight: 0.075, depth: 0.06, side: of('graphiteDeep') }, lit('cyan'));
  for (const x of [-1.16, -0.72]) cuboid(b, [x, ROOF, 0.6], [0.05, 0.3, 0.05], 0, STEEL);
  mark(b, south(-0.5, 0.52, 0.59), 'wave', { x: 0.1, size: 0.24, weight: 0.05, lift: LIFT }, lit('pink'));
  mark(b, south(0.5, 0.52, 0.59), 'wave', { x: -0.1, size: 0.24, weight: 0.05, lift: LIFT }, lit('cyan'));
  slab(b, [-1.3, COUNTER, 0.24], [0.42, COUNTER + 0.09, 0.6], 0.02, { front: of('graphiteLight'), side: of('graphiteLight'), back: of('graphite'), top: of('graphiteDeep'), edge: of('steel') });
  for (const x of [-1.02, -0.52]) {
    barrel(b, [x, COUNTER + 0.07, 0.42], [x, COUNTER + 0.38, 0.42], [[0, 0.18, of('steelLight')], [0.86, 0.19, of('steel')], [1, 0.21, of('steelLight')]], { sides: 10, end: of('hazardDeep') });
    for (const side of [-1, 1]) cuboid(b, [x + side * 0.23, COUNTER + 0.26, 0.42], [0.07, 0.05, 0.1], 0.01, DARK);
  }
  pipe(b, curve([[-1.12, COUNTER + 0.4, 0.42], [-1.02, COUNTER + 0.52, 0.45], [-0.94, COUNTER + 0.4, 0.4], [-0.86, COUNTER + 0.5, 0.36]], 3), { radius: [0.035, 0.04, 0.045, 0.045, 0.04, 0.035, 0.03, 0.028, 0.02, 0.015], sides: 5, paint: of('tealDeep'), caps: of('teal') });
  for (let skewer = 0; skewer < 4; skewer++) b.at({ x: 0.0 + skewer * 0.11, y: COUNTER + 0.13, z: 0.42, yaw: 0.08 * (skewer - 1.5) }, () => {
    slab(b, [-0.008, 0, -0.2], [0.008, 0.016, 0.2], 0, of('cream'));
    for (let bite = 0; bite < 3; bite++) slab(b, [-0.035, 0, -0.14 + bite * 0.1], [0.035, 0.05, -0.06 + bite * 0.1], 0.01, of(bite % 2 ? 'ochre' : 'rust'));
  });
  bowl(b, [-0.9, COUNTER, 0.8], 'crimson', 'hazardDeep');
  bowl(b, [-0.46, COUNTER, 0.82], 'navy', 'ochre');
  bowl(b, [0.0, COUNTER, 0.8], 'crimson', 'hazardDeep');
  bolted(b, panelAt([1.0, 1.2, 0.62], [0, 0.45, 1]), [0, 0], [0.56, 0.46], 0.08, 0.03, DARK);
  const order = panelAt([1.0, 1.24, 0.7], [0, 0.45, 1]);
  screen(b, order, [0.44, 0.34], 'green', 7);
  for (let strip = 0; strip < 5; strip++) {
    const x = -1.08 + strip * 0.54;
    slab(b, [x - 0.24, 1.82, 0.98], [x + 0.24, 2.22, 1.0], 0, { front: of(strip % 2 ? 'cream' : 'crimson'), back: of('crimson'), side: of('crimson') });
    mark(b, south(x, 2.02, 1.0), strip % 2 ? 'wave' : 'eel', { size: 0.13, weight: 0.03, lift: LIFT }, strip % 2 ? of('crimson') : of('cream'));
  }
  const permit = bolted(b, east(1.4, 1.3, 0.0), [0, 0], [0.52, 0.52], 0.03, 0.02, ENAMEL);
  symbol(b, permit, 'trefoil', { cell: 0.026, lift: LIFT }, of('graphiteDeep'));
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26);
  stack(b, [1.12, ROOF, -0.5], 0.12, 0.6);
  steam(moving, [-1.02, COUNTER + 0.5, 0.42], 0.7, 0.1);
  steam(moving, [-0.52, COUNTER + 0.5, 0.42], 0.7, 0.1);
});

export const cupBar = prop((b, moving) => {
  stall(b, { cladding: 'hazardDeep', trim: RUST, roof: 'hazardDeep', neon: 'amber', dim: 'dimWarm', sign: 'CUP', letters: 0.46, at: -0.5, width: 1.7, text: 'cold', tag: 'N-CUP' });
  const [x, z] = [0.92, 0.2];
  barrel(b, [x, ROOF, z], [x, ROOF + 0.98, z], [[0, 0.34, of('ink')], [0.12, 0.36, of('crimson')], [0.62, 0.44, of('crimson')], [0.64, 0.45, of('ink')], [0.86, 0.48, of('ink')], [0.88, 0.53, of('ink')], [1, 0.53, of('ink')]], { sides: 12, end: of('ochre') });
  disc(b, floor(x, ROOF + 0.98, z), 0.45, 12, of('ochre'), LIFT);
  mark(b, south(x, ROOF + 0.4, z + 0.42), 'wave', { size: 0.2, weight: 0.05, lift: 0.012 }, lit('amber'));
  for (let strand = 0; strand < 5; strand++) {
    const angle = strand * 1.27;
    pipe(b, curve([[x + Math.cos(angle) * 0.34, ROOF + 0.99, z + Math.sin(angle) * 0.34], [x + Math.cos(angle + 0.8) * 0.16, ROOF + 1.08, z + Math.sin(angle + 0.8) * 0.2], [x + Math.cos(angle + 2.1) * 0.36, ROOF + 0.99, z + Math.sin(angle + 2.1) * 0.32]], 3), { radius: 0.035, sides: 4, paint: of(strand % 2 ? 'cream' : 'hazard') });
  }
  for (const lean of [0, 0.09]) pipe(b, [[x + 0.1 + lean, ROOF + 0.9, z - 0.1], [x + 0.52 + lean, ROOF + 1.5, z - 0.3]], { radius: [0.026, 0.02], sides: 4, paint: of('rust'), caps: of('rustLight') });
  const printer = bolted(b, south(1.0, 1.36, 0.36), [0, 0], [0.5, 0.6], 0.26, 0.04, SOFT);
  screen(b, slide(printer, 0, 0.12), [0.36, 0.2], 'amber', 3);
  patch(b, printer, [0, -0.1], [0.32, 0.03], of('graphiteDeep'), LIFT);
  patch(b, printer, [0, -0.22], [0.32, 0.03], of('graphiteDeep'), LIFT);
  const loop: Point[] = [[0, 1.255, 0.63], [0, 1.27, 0.78], [0, 1.2, 0.86], [0, 1.12, 0.8], [0, 1.14, 0.63]];
  for (const way of [1, -1]) {
    b.newSurface();
    b.sheet({ rows: loop.map(([, y, depth]): Point[] => (way === 1 ? [[0.86, y, depth], [1.14, y, depth]] : [[1.14, y - 0.004, depth - 0.004], [0.86, y - 0.004, depth - 0.004]])).reverse(), paint: of('cream', { flat: true }) });
  }
  b.newSurface();
  for (let cup = 0; cup < 5; cup++) {
    const at = -1.18 + cup * 0.38;
    barrel(b, [at, COUNTER, 0.72], [at, COUNTER + 0.26, 0.72], [[0, 0.09, of('ink')], [0.2, 0.095, of(cup % 2 ? 'teal' : 'crimson')], [0.7, 0.115, of(cup % 2 ? 'teal' : 'crimson')], [0.74, 0.12, of('ink')], [1, 0.13, of('ink')]], { sides: 8, end: of(cup === 3 ? 'ink' : 'ochre') });
  }
  slab(b, [-1.3, COUNTER, 0.22], [0.56, COUNTER + 0.3, 0.46], 0.03, { front: of('graphite'), side: of('graphite'), top: of('graphiteLight'), back: of('graphite'), edge: of('steel') });
  for (let tap = 0; tap < 4; tap++) {
    pipe(b, [[-1.08 + tap * 0.44, COUNTER + 0.28, 0.36], [-1.08 + tap * 0.44, COUNTER + 0.46, 0.36], [-1.08 + tap * 0.44, COUNTER + 0.46, 0.54], [-1.08 + tap * 0.44, COUNTER + 0.38, 0.56]], { radius: 0.026, sides: 5, paint: of('steelLight') });
    glint(b, south(-1.08 + tap * 0.44, COUNTER + 0.13, 0.46), [0, 0], [0.2, 0.07], tap === 2 ? 'red' : 'amber');
  }
  const front = south(0, 0.52, 0.58);
  for (let cup = 0; cup < 3; cup++) decal(b, slide(front, -0.86 + cup * 0.86, 0), [[-0.13, -0.18], [0.13, -0.18], [0.19, 0.18], [-0.19, 0.18]], cup === 1 ? lit('amber') : lit('dimWarm'), LIFT * 2);
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, AMBER);
  paper(b, east(1.4, 1.42, -0.1), [0, 0], [0.42, 0.56], 5, 'crimson');
  steam(moving, [x, ROOF + 1.2, z], 0.9, 0.17);
});

export const boltBar = prop((b, moving) => {
  stall(b, { cladding: 'blue', trim: BLUE, roof: 'blue', neon: 'cyan', dim: 'dimCyan', sign: 'BOLT', letters: 0.42, at: -0.42, width: 1.9, tag: 'BX-12' });
  const [x, z] = [1.02, -0.1];
  hull(b, [ringAt(x, ROOF, z, 0.17, 0.05), ringAt(x, ROOF + 0.3, z, 0.17, 0.05), ringAt(x, ROOF + 0.86, z, 0.46, 0.1), ringAt(x, ROOF + 0.98, z, 0.46, 0.1)], byFacing(AMBER), [null, of('graphiteDeep')]);
  hatchTape(b, south(x, ROOF + 0.92, z + 0.46), [0, 0], [0.8, 0.12]);
  for (const [dx, dz, tall, hue] of [[-0.2, 0.1, 0.24, 'rust'], [0.12, -0.12, 0.3, 'steelLight'], [0.18, 0.2, 0.18, 'enamelDeep'], [-0.1, -0.2, 0.2, 'crimson']] as const) b.at({ x: x + dx, y: ROOF + 0.9, z: z + dz, yaw: dx * 5, roll: dz }, () => cuboid(b, [0, 0, 0], [0.26, tall, 0.22], 0.03, { face: of(hue), top: of(hue), under: of('graphite'), side: of('graphiteLight') }));
  pipe(b, [[x - 0.2, ROOF + 0.96, z], [x - 0.36, ROOF + 1.3, z - 0.1]], { radius: 0.03, sides: 4, paint: of('steel'), caps: of('steelLight') });
  for (const [index, neon] of (['cyan', 'amber', 'red'] as const).entries()) {
    const at = -0.98 + index * 0.68;
    slab(b, [at - 0.28, COUNTER, 0.42], [at + 0.28, COUNTER + 0.24, 0.9], 0.03, { front: of('graphite'), side: of('graphite'), back: of('graphite'), top: of('graphiteDeep'), edge: of('steel') });
    glint(b, south(at, COUNTER + 0.12, 0.9), [0, 0], [0.4, 0.08], neon);
    for (let bit = 0; bit < 5; bit++) {
      const [dx, dz] = [((bit * 37) % 40) / 100 - 0.2, ((bit * 53) % 30) / 100 - 0.14];
      barrel(b, [at + dx * 0.85, COUNTER + 0.22, 0.66 + dz], [at + dx * 0.85, COUNTER + 0.3, 0.66 + dz], [[0, 0.055, of(bit % 2 ? 'steelLight' : 'hazard')], [1, 0.055, of(bit % 2 ? 'steelLight' : 'hazard')]], { sides: 6, end: of(bit % 2 ? 'enamel' : 'hazard') });
    }
  }
  slab(b, [0.96, COUNTER, 0.3], [1.3, COUNTER + 0.4, 0.8], 0.03, { front: of('graphiteLight'), side: of('graphite'), back: of('graphite'), top: of('steel'), edge: of('steelLight') });
  screen(b, south(1.13, COUNTER + 0.22, 0.8), [0.26, 0.24], 'cyan', 6);
  slab(b, [-1.32, 2.06, 0.58], [1.32, 2.14, 0.72], 0.01, of('hazard'));
  const front = south(0, 0.52, 0.58);
  for (const at of [-0.8, 0.8]) mark(b, slide(front, at, 0), 'bolt', { size: 0.4, weight: 0.07, lift: LIFT * 2 }, lit('cyan'));
  script(b, front, 'BY WEIGHT', { size: 0.12, lift: LIFT * 2 }, lit('cold'));
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, BLUE);
  for (const at of [0.1, -0.3]) barrel(b, [1.55, 0, at], [1.55, 0.86, at], [[0, 0.14, of('enamelDark')], [0.7, 0.14, of('hazard')], [0.8, 0.14, of('enamelDark')], [0.9, 0.06, of('steel')], [1, 0.06, of('steel')]], { sides: 8, end: of('steelLight') });
  moving([-0.3, 2.06, 0.65], drift('x', 0.62, 0.7), (part) => {
    cuboid(part, [0, -0.1, 0], [0.24, 0.16, 0.2], 0.03, DARK);
    cuboid(part, [0, -0.42, 0], [0.05, 0.34, 0.05], 0, STEEL);
    barrel(part, [0, -0.52, 0], [0, -0.4, 0], [[0, 0.15, of('crimson')], [0.6, 0.15, of('crimson')], [1, 0.08, of('graphite')]], { sides: 8, start: lit('cyan'), end: of('graphite') });
    for (const [dx, dy, roll] of [[-0.07, -0.6, 0.5], [0.06, -0.62, -0.3]] as const) part.at({ x: dx, y: dy, roll }, () => slab(part, [-0.07, -0.02, -0.04], [0.07, 0.05, 0.04], 0.01, of('rust')));
  });
});

const THREADS: readonly Hue[] = ['rose', 'hazard', 'tealLight', 'cream', 'plumLight'];

export const patchBooth = prop((b, moving) => {
  stall(b, { cladding: 'teal', trim: TEAL, roof: 'teal', neon: 'green', dim: 'dimGreen', sign: 'PATCH', letters: 0.36, at: -0.42, width: 1.9, tag: 'P-WKS' });
  const spool = (at: Point, radius: number, long: number, hue: Hue): void => {
    const [x, y, z] = at;
    barrel(b, [x - long / 2, y, z], [x + long / 2, y, z], [[0, radius * 1.3, of('cream')], [0.13, radius * 1.3, of('cream')], [0.14, radius, of(hue)], [0.86, radius, of(hue)], [0.87, radius * 1.3, of('cream')], [1, radius * 1.3, of('cream')]], { sides: 10, start: of('ochre'), end: of('ochre'), flat: true });
  };
  for (const x of [0.76, 1.28]) cuboid(b, [x, ROOF, 0.1], [0.08, 0.24, 0.3], 0.01, DARK);
  spool([1.02, ROOF + 0.42, 0.1], 0.28, 0.72, 'rose');
  pipe(b, curve([[1.1, ROOF + 0.68, 0.24], [0.9, ROOF + 0.5, 0.5], [0.72, ROOF + 0.7, 0.72]], 3), { radius: 0.016, sides: 3, paint: of('rose') });
  pipe(b, [[1.42, ROOF + 0.06, 0.46], [0.98, ROOF + 1.02, 0.14]], { radius: [0.008, 0.028], sides: 4, paint: of('steelLight'), caps: of('steelLight') });
  slab(b, [-1.26, COUNTER, 0.3], [0.1, COUNTER + 0.1, 0.9], 0.03, { front: of('graphite'), side: of('graphite'), back: of('graphite'), top: of('enamelDark'), edge: of('steel') });
  b.at({ y: COUNTER + 0.1 }, () => {
    decal(b, floor(-0.62, 0, 0.62), [[-0.5, -0.18], [0.2, -0.22], [0.5, -0.06], [0.42, 0.2], [-0.24, 0.24], [-0.52, 0.1]], of('crimson'), LIFT);
    decal(b, floor(-0.42, 0, 0.66), [[-0.12, -0.1], [0.12, -0.12], [0.14, 0.08], [-0.1, 0.12]], of('cream'), LIFT * 2);
    ribbon(b, floor(-0.42, 0, 0.66), [[-0.12, -0.1], [0.12, -0.12], [0.14, 0.08], [-0.1, 0.12]], 0.018, of('tealLight'), { closed: true, lift: LIFT * 3 });
  });
  cuboid(b, [-1.14, COUNTER + 0.1, 0.4], [0.2, 0.62, 0.2], 0.03, ENAMEL);
  cuboid(b, [-0.78, COUNTER + 0.58, 0.4], [0.9, 0.2, 0.2], 0.05, ENAMEL);
  barrel(b, [-1.24, COUNTER + 0.68, 0.4], [-1.3, COUNTER + 0.68, 0.4], [[0, 0.13, of('steel')], [1, 0.13, of('steelLight')]], { sides: 8, end: of('steelLight') });
  glint(b, south(-0.76, COUNTER + 0.68, 0.5), [0, 0], [0.3, 0.05], 'green');
  THREADS.forEach((hue, index) => {
    const x = 0.32 + (index % 5) * 0.2;
    barrel(b, [x, COUNTER, 0.42], [x, COUNTER + 0.28, 0.42], [[0, 0.085, of('cream')], [0.14, 0.085, of('cream')], [0.15, 0.065, of(hue)], [0.85, 0.065, of(hue)], [0.86, 0.085, of('cream')], [1, 0.085, of('cream')]], { sides: 7, end: of('cream'), flat: true });
  });
  slab(b, [0.36, COUNTER, 0.62], [0.86, COUNTER + 0.2, 0.92], 0.06, { front: of('rose'), side: of('rose'), back: of('rose'), top: of('plumLight') });
  ribbon(b, floor(0.61, COUNTER + 0.2, 0.77), [[-0.24, 0], [0.24, 0]], 0.04, of('cream'), { lift: LIFT });
  const slot = bolted(b, south(0.78, 0.52, 0.58), [0, 0], [0.8, 0.5], 0.07, 0.04, DARK);
  patch(b, slot, [0, -0.04], [0.62, 0.22], lit('green'), LIFT);
  patch(b, slot, [0, -0.04], [0.54, 0.1], of('graphiteDeep'), LIFT * 2);
  script(b, slide(slot, 0, 0.16), 'RAGS', { size: 0.09, lift: LIFT }, lit('green'));
  ribbon(b, south(-0.5, 0.52, 0.58), [[-0.62, 0.0], [-0.46, 0.14], [-0.3, -0.14], [-0.14, 0.14], [0.02, -0.14], [0.18, 0.14], [0.34, -0.14], [0.5, 0.0]], 0.035, lit('green'), { lift: LIFT * 2 });
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, TEAL);
  payPad(b, east(1.42, 1.3, 0.0), [0, 0]);
  moving([-0.42, COUNTER + 0.56, 0.4], (part, time, seed) => {
    part.position.y -= Math.abs(Math.sin(time * 9 + seed)) * 0.16;
    part.position.x += Math.sin(time * 0.6 + seed) * 0.02;
  }, (part) => {
    cuboid(part, [0, -0.1, 0], [0.09, 0.16, 0.09], 0.01, STEEL);
    barrel(part, [0, -0.1, 0], [0, -0.3, 0], [[0, 0.02, of('ink')], [0.7, 0.014, of('ink')], [1, 0.002, of('ink')]], { sides: 5, start: of('steelLight') });
  });
});

function trader(b: ModelBuilder, moving: Moving, { neon, tray, tip }: { readonly neon: Neon; readonly tray: (b: ModelBuilder) => void; readonly tip: (part: ModelBuilder) => void }): void {
  slab(b, [-0.86, COUNTER, 0.36], [0.86, COUNTER + 0.08, 0.88], 0.02, { front: of('graphite'), side: of('graphite'), back: of('graphite'), top: of('graphiteDeep'), edge: of('steelLight') });
  tray(b);
  slab(b, [-1.02, COUNTER + 0.62, 0.26], [1.02, COUNTER + 0.7, 0.36], 0.01, of('steelLight'));
  for (const x of [-1.02, 1.02]) cuboid(b, [x, COUNTER, 0.31], [0.1, 0.76, 0.14], 0.02, DARK);
  payPad(b, panelAt([1.18, 1.2, 0.74], [0, 0.5, 1]), [0, 0], [0.24, 0.24]);
  moving([0, COUNTER + 0.66, 0.42], drift('x', 0.6, 0.55), (part) => {
    cuboid(part, [0, -0.08, -0.05], [0.22, 0.16, 0.16], 0.03, ENAMEL);
    glint(part, south(0, 0, 0.03), [0, 0], [0.13, 0.05], neon);
    pipe(part, [[0, -0.06, 0.02], [0.05, -0.18, 0.16], [0, -0.32, 0.22]], { radius: [0.045, 0.036, 0.026], sides: 5, paint: of('steelLight') });
    for (const side of [-1, 1]) pipe(part, [[side * 0.012, -0.32, 0.22], [side * 0.05, -0.38, 0.22], [side * 0.014, -0.45, 0.22]], { radius: [0.014, 0.014, 0.005], sides: 4, paint: of('ink') });
    tip(part);
  });
}

export const pinBooth = prop((b, moving) => {
  stall(b, { cladding: 'rust', trim: RUST, roof: 'rust', neon: 'pink', dim: 'dimPink', sign: 'PIN', letters: 0.46, at: -0.5, width: 1.7, tag: 'RO' });
  const lens = panelAt([0.98, ROOF + 0.6, 0.3], [0, 0.1, 1]);
  cuboid(b, [0.98, ROOF, 0.16], [0.34, 0.24, 0.34], 0.04, DARK);
  hoop(b, slide(lens, 0, 0, -0.16), [0.36, 0.46], 0.2, 14, { face: of('steelLight'), outer: of('graphiteLight'), inner: of('graphiteDeep'), back: of('graphite') });
  disc(b, slide(lens, 0, 0, -0.1), 0.38, 14, of('glass'));
  disc(b, slide({ ...lens, out: [0, -0.1, -1], right: [-1, 0, 0] }, 0, 0, 0.16), 0.42, 14, of('graphite'));
  hoop(b, slide(lens, 0, 0, -0.09), [0.24, 0.3], 0.02, 14, { face: lit('pink') });
  disc(b, slide(lens, 0, 0, -0.09), 0.13, 10, lit('pink'), LIFT * 2);
  disc(b, slide(lens, -0.05, 0.05, -0.09), 0.04, 6, lit('cold'), LIFT * 4);
  trader(b, moving, {
    neon: 'pink',
    tray: () => {
      for (let eye = 0; eye < 5; eye++) {
        const x = -0.64 + eye * 0.32;
        hoop(b, floor(x, COUNTER + 0.08, 0.62), [0.075, 0.12], 0.05, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
        barrel(b, [x, COUNTER + 0.09, 0.62], [x, COUNTER + 0.18, 0.62], [[0, 0.075, of('ink')], [0.6, 0.075, of('ink')], [1, 0.045, of('ink')]], { sides: 8, end: lit(eye === 2 ? 'cyan' : 'pink') });
      }
    },
    tip: (part) => barrel(part, [0, -0.47, 0.22], [0, -0.42, 0.22], [[0, 0.014, lit('pink')], [0.5, 0.024, lit('pink')], [1, 0.014, lit('pink')]], { sides: 6, start: lit('pink'), end: lit('pink') }),
  });
  const chart = south(0, 0.52, 0.58);
  for (const [row, size] of [[0, 0.26], [1, 0.17], [2, 0.1]] as const) script(b, slide(chart, 0, 0.15 - row * 0.19), ['E O', 'P I N 4', 'R O 1 7 2'][row]!, { size: size * 0.62, lift: LIFT * 2 }, lit(row === 0 ? 'pink' : 'cold'));
  const ticket = bolted(b, east(1.4, 1.5, 0.0), [0, 0], [0.5, 0.3], 0.01, 0, AMBER);
  script(b, ticket, 'BUS 41', { size: 0.09, lift: LIFT }, of('graphiteDeep'));
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, RUST);
});

export const loopBooth = prop((b, moving) => {
  stall(b, { cladding: 'teal', trim: TEAL, roof: 'tealDeep', neon: 'green', dim: 'dimGreen', sign: 'LOOP', letters: 0.42, at: -0.46, width: 1.8, tag: 'JAX' });
  const ring = south(1.0, ROOF + 0.62, 0.2);
  cuboid(b, [1.0, ROOF, 0.2], [0.4, 0.16, 0.3], 0.03, DARK);
  hoop(b, slide(ring, 0, 0, -0.06), [0.34, 0.48], 0.12, 14, { face: lit('green'), outer: of('graphite'), inner: of('graphiteDeep'), back: lit('green') });
  hoop(b, slide(ring, 0.0, 0.0, -0.04), [0.16, 0.24], 0.08, 10, { face: lit('cold'), outer: of('graphite'), inner: of('graphiteDeep'), back: lit('cold') });
  slab(b, [0.97, ROOF + 0.28, 0.16], [1.03, ROOF + 0.42, 0.24], 0, of('steelLight'));
  trader(b, moving, {
    neon: 'green',
    tray: () => {
      for (let aid = 0; aid < 8; aid++) {
        const [x, z] = [-0.66 + (aid % 4) * 0.34 + (aid > 3 ? 0.1 : 0), aid > 3 ? 0.76 : 0.52];
        pipe(b, curve([[x - 0.06, COUNTER + 0.1, z], [x, COUNTER + 0.18, z - 0.02], [x + 0.07, COUNTER + 0.11, z + 0.02]], 2), { radius: [0.024, 0.026, 0.026, 0.022, 0.018], sides: 5, paint: of(aid % 3 ? 'cream' : 'enamelDeep'), caps: lit('green') });
      }
      const ear = panelAt([0.66, COUNTER + 0.1, 0.62], [0, 1, 0.3], [0, 0, -1]);
      decal(b, ear, [[-0.05, -0.1], [0.04, -0.11], [0.08, -0.02], [0.07, 0.08], [-0.01, 0.12], [-0.07, 0.06]], of('ochre'), 0.02);
      ribbon(b, ear, [[-0.03, -0.05], [0.03, -0.06], [0.05, 0.02], [0.02, 0.07], [-0.03, 0.05]], 0.02, of('rustLight'), { lift: 0.028 });
    },
    tip: (part) => hoop(part, south(0, -0.48, 0.22), [0.025, 0.045], 0.012, 6, { face: lit('green'), back: lit('green') }),
  });
  const wave: Outline = Array.from({ length: 13 }, (_, step): Pair => [-1.1 + step * 0.185, Math.sin(step * 1.6) * 0.2 * (1 - Math.abs(step - 6) / 8)]);
  ribbon(b, south(0, 0.52, 0.58), wave, 0.035, lit('green'), { lift: LIFT * 2 });
  paper(b, east(1.4, 1.42, -0.1), [0, 0], [0.42, 0.56], 5, 'tealDeep');
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, TEAL);
});

export const nightBooth = prop((b, moving) => {
  stall(b, { cladding: 'plum', trim: PLUM, roof: 'plumDeep', neon: 'violet', dim: 'dimViolet', sign: 'MED', letters: 0.46, at: -0.5, width: 1.7, tag: 'C4' });
  const moon = south(0.98, ROOF + 0.62, 0.2);
  cuboid(b, [0.98, ROOF, 0.2], [0.4, 0.16, 0.3], 0.03, DARK);
  const crescent: Pair[] = [];
  for (let step = 0; step <= 8; step++) {
    const angle = -Math.PI * 0.62 + (step / 8) * Math.PI * 1.24;
    crescent.push([Math.cos(angle + Math.PI) * 0.46, Math.sin(angle + Math.PI) * -0.46]);
  }
  const inner: Pair[] = crescent.map(([x, y]) => [x * 0.62 + 0.16, y * 0.82]);
  for (const [panel, flip] of [[slide(moon, 0, 0, 0.05), 1], [slide(north(0.98, ROOF + 0.62, 0.2), 0, 0, 0.05), -1]] as const) {
    for (let step = 0; step < 8; step++) {
      const quad = [crescent[step]!, crescent[step + 1]!, inner[step + 1]!, inner[step]!].map(([x, y]): Pair => [x * flip, y]);
      const area = quad.reduce((total, [x, y], corner) => total + x * quad[(corner + 1) % 4]![1] - quad[(corner + 1) % 4]![0] * y, 0);
      decal(b, panel, area > 0 ? quad : [...quad].reverse(), lit('violet'), 0);
    }
  }
  cross(b, slide(moon, 0.2, 0, 0.05), [0, 0], 0.3, lit('cold'), 0);
  slab(b, [0.94, ROOF + 0.1, 0.17], [1.02, ROOF + 0.4, 0.23], 0, of('steelLight'));
  trader(b, moving, {
    neon: 'violet',
    tray: () => {
      for (let vial = 0; vial < 6; vial++) {
        const x = -0.68 + vial * 0.27;
        barrel(b, [x, COUNTER + 0.08, 0.62], [x, COUNTER + 0.3, 0.62], [[0, 0.05, lit(vial % 3 === 1 ? 'cyan' : 'violet')], [0.6, 0.05, lit(vial % 3 === 1 ? 'cyan' : 'violet')], [0.62, 0.05, pane('tint', 0.5)], [0.84, 0.05, pane('tint', 0.5)], [0.85, 0.03, of('ink')], [1, 0.03, of('ink')]], { sides: 7, end: of('ink'), flat: true });
      }
    },
    tip: (part) => barrel(part, [-0.05, -0.47, 0.22], [0.05, -0.47, 0.22], [[0, 0.018, lit('violet')], [0.5, 0.018, lit('violet')], [0.52, 0.018, of('ink')], [1, 0.018, of('ink')]], { sides: 6, start: lit('violet'), end: of('ink'), flat: true }),
  });
  const bank = south(0, 0.52, 0.58);
  for (let drawer = 0; drawer < 10; drawer++) {
    const at = slide(bank, -1.08 + (drawer % 5) * 0.54, drawer < 5 ? 0.14 : -0.14);
    const face = bolted(b, at, [0, 0], [0.48, 0.24], 0.05, 0.02, drawer === 7 ? ENAMEL : GREY);
    patch(b, face, [0, -0.03], [0.24, 0.035], of('steelLight'), LIFT);
    glint(b, face, [0.17, 0.06], [0.05, 0.035], drawer === 7 ? 'red' : 'violet');
  }
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, PLUM);
  run(b, [[1.46, 0.2, -0.2], [1.46, 1.9, -0.2], [1.46, 2.1, -0.4]], 0.05, 'enamelDeep', 'graphiteLight');
});

export const meridianPier = prop((b, moving) => {
  stall(b, { cladding: 'navy', trim: BLUE, roof: 'navy', neon: 'cyan', dim: 'dimCyan', sign: 'BUS', letters: 0.46, at: -0.42, width: 1.7, text: 'cold', tag: 'TUG 41' });
  const window = bolted(b, south(-0.5, 1.56, 0.4), [0, 0], [1.5, 0.78], 0.1, 0.04, SOFT);
  patch(b, window, [0, 0], [1.34, 0.62], lit('dimCyan'), LIFT);
  for (const x of [-0.34, 0.34]) patch(b, window, [x, 0], [0.62, 0.56], pane('tint', 0.4), LIFT * 2);
  patch(b, window, [0, 0], [0.05, 0.62], of('graphiteDeep'), LIFT * 3);
  script(b, slide(window, 0.34, 0.12), 'LOCK 9', { size: 0.11, lift: LIFT * 3 }, lit('amber'));
  const board = bolted(b, south(0.86, 1.56, 0.4), [0, 0], [0.86, 0.86], 0.12, 0.04, DARK);
  patch(b, board, [0, 0], [0.76, 0.76], of('glass'), LIFT);
  ribbon(b, board, [[-0.28, 0.24], [-0.1, 0.1], [0.1, 0.12], [0.16, -0.1], [0.28, -0.26]], 0.05, lit('cyan'), { lift: LIFT * 2 });
  for (const [x, y, neon] of [[-0.28, 0.24, 'amber'], [0.1, 0.12, 'cold'], [0.28, -0.26, 'pink']] as const) plate(b, board, [x, y], [0.09, 0.09], 0.027, lit(neon), LIFT * 3);
  slab(b, [-1.0, COUNTER, 0.66], [-0.2, COUNTER + 0.06, 0.9], 0.02, { front: of('graphite'), side: of('graphite'), top: of('graphiteDeep'), edge: of('steelLight') });
  payPad(b, panelAt([0.24, 1.18, 0.72], [0, 0.5, 1]), [0, 0], [0.26, 0.26]);
  const float = panelAt([1.42, 1.36, -0.16], [1, 0, 0]);
  hoop(b, float, [0.18, 0.34], 0.09, 12, { face: of('crimson'), outer: of('crimson'), inner: of('crimson') });
  for (const [x, y, wide, tall] of [[0.26, 0, 0.17, 0.12], [-0.26, 0, 0.17, 0.12], [0, 0.26, 0.12, 0.17], [0, -0.26, 0.12, 0.17]] as const) patch(b, float, [x, y], [wide, tall], of('ink'), 0.1);
  for (const x of [-1.16, 1.16]) {
    barrel(b, [x, 0.0, 0.72], [x, 0.46, 0.72], [[0, 0.17, of('graphite')], [0.2, 0.12, of('graphiteLight')], [0.74, 0.12, of('hazard')], [0.78, 0.18, of('hazard')], [1, 0.16, of('hazard')]], { sides: 8, end: of('hazardDeep') });
  }
  cable(b, [-1.16, 0.4, 0.74], [1.16, 0.4, 0.74], 0.2, 0.03, of('cream'));
  chevronRow(b, south(0, 0.62, 0.58), [0, 0.06], 6, [0.34, 0.18], lit('dimCyan'), LIFT * 2);
  aerial(b, [1.06, ROOF, -0.2], 1.0, 'red', 2);
  hoop(b, panelAt([0.62, ROOF + 0.36, -0.3], [0.2, 0.5, 1]), [0.0, 0.26], 0.05, 10, { face: of('ink'), outer: of('steel'), back: of('steel') });
  cuboid(b, [0.62, ROOF, -0.34], [0.1, 0.3, 0.1], 0.01, STEEL);
  cooler(b, west(-1.4, 1.36, -0.3), [0.76, 0.52], 0.26, BLUE);
  moving([-1.34, ROOF + 0.02, 0.9], blink(2.2), (part) => beacon(part, [0, 0, 0], 'green', 0.06));
  moving([1.34, ROOF + 0.02, 0.9], blink(2.2, Math.PI), (part) => beacon(part, [0, 0, 0], 'red', 0.06));
});

export const STALLS = { eelBar, cupBar, boltBar, patchBooth, pinBooth, loopBooth, nightBooth, meridianPier } as const satisfies Readonly<Record<string, PropDesign>>;
