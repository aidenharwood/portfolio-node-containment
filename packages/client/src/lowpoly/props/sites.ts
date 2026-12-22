import type { WorldObjectModel } from '@containment/shared';
import type { ModelBuilder, Point } from '../builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, slabLook, symbol, type Finish, type Outline, type Panel } from '../hardware.ts';
import {
  AMBER, BLUE, bolted, cable, chevronRow, CRIMSON, cross, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, ringAt, run, RUST, screen, skin, slide, SOFT, south, STEEL, TEAL, turnedProfile, west, type Hue, type Neon, type Pair,
} from '../scenery.ts';
import { fitted, mark, script } from '../signage.ts';
import { crown, lump, OAK } from './growth.ts';
import { blink, both, diceOf, onceUsed, prop, slide as drift, spin, sway, unlessUsed, type PropDesign } from './kit.ts';
import { beacon, lattice, occupant, plate } from './parts.ts';
import { doorway, storeys } from './scale.ts';

const WALL = -0.5;
const onWall = (x: number, y: number): Panel => south(x, y, WALL);
export const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
export const facing = ([x, z]: readonly [number, number], y: number, reach: number): Panel => panelAt([x * reach, y, z * reach], [x, 0, z]);

const ROOF = 2.8;

interface CellLook {
  readonly frame: Finish;
  readonly tape: Hue;
  readonly neon: Neon;
  readonly sealed: boolean;
  readonly code: string;
}

function cell(b: ModelBuilder, { frame, tape, neon, sealed, code }: CellLook): void {
  slab(b, [-1, 0, -1], [1, 0.1, 1], 0, slabLook(DARK));
  for (const side of SIDES) {
    const kerb = facing(side, 0.05, 1);
    chevronRow(b, kerb, [0, 0], 10, [0.196, 0.1], of(tape));
    const wall = facing(side, 1.36, 0.84);
    if (sealed) {
      const armour = bolted(b, slide(wall, 0, -0.44), [0, 0], [1.6, 1.64], 0.04, 0.03, SOFT);
      if (side[1] !== 1) for (const x of [-0.42, 0.42]) plate(b, armour, [x, 0], [0.7, 1.3], 0.08, of('graphite'));
      patch(b, slide(wall, 0, 0.8), [0, 0], [1.6, 0.84], pane('tint', 0.42), 0);
    } else {
      patch(b, wall, [0, 0], [1.6, 2.5], pane('tint', 0.26), 0);
      patch(b, slide(wall, 0, -0.42), [0, 0], [1.6, 0.05], of('graphite'), LIFT);
    }
  }
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    slab(b, [x * 0.86 - 0.09, 0.1, z * 0.86 - 0.09], [x * 0.86 + 0.09, 2.62, z * 0.86 + 0.09], 0, slabLook(DARK));
    glint(b, south(x * 0.86, 1.8, z * 0.86 + 0.09), [0, 0], [0.06, 0.6], neon);
    glint(b, x > 0 ? east(0.95, 1.8, z * 0.86) : west(-0.95, 1.8, z * 0.86), [0, 0], [0.06, 0.6], neon);
  }
  slab(b, [-0.98, 2.6, -0.98], [0.98, ROOF, 0.98], 0.04, slabLook(frame));
  const roof = floor(0, ROOF, 0);
  plate(b, roof, [0, 0], [1.74, 1.74], 0.2, of('graphite'));
  hoop(b, roof, [0.62, 0.72], LIFT * 2, 16, { face: lit(neon) });
  hoop(b, roof, [0.3, 0.35], LIFT * 2, 12, { face: lit(neon) });
  for (const [u, v] of SIDES) patch(b, roof, [u * 0.49, v * 0.49], [u ? 0.18 : 0.06, v ? 0.18 : 0.06], lit(neon), LIFT * 2);
  script(b, roof, code, { size: 0.17, lift: LIFT * 2 }, of('ink'));
  const door = bolted(b, south(0, 1.32, 0.84), [0, 0], [1.08, 2.44], 0.12, 0.04, DARK);
  const leaf = bolted(b, door, [0, -0.05], doorway(b, 0.84, 2.28), 0.03, 0.03, sealed ? STEEL : SOFT);
  plate(b, leaf, [0, 0.6], [0.5, 0.42], 0.06, of('graphiteDeep'));
  patch(b, leaf, [0, 0.6], [0.4, 0.3], lit(sealed ? 'dimViolet' : 'dimCyan'), LIFT * 2);
  script(b, slide(leaf, 0, 0.16), code, { size: 0.2, lift: LIFT }, of('ink'));
  hatchTape(b, leaf, [0, -0.96], [0.78, 0.18]);
  for (const x of [-0.48, 0.48]) glint(b, door, [x, -0.04], [0.04, 2.1], neon);
  const lock = bolted(b, leaf, [0.27, -0.24], [0.16, 0.26], 0.04, 0.01, DARK);
  glint(b, lock, [0, 0.04], [0.06, 0.06], sealed ? 'red' : 'amber');
  if (sealed) patch(b, south(0, 2.46, 0.96), [0, 0], [1.0, 0.1], of('crimson'), LIFT);
}

const containmentCell = prop((b, moving) => {
  cell(b, { frame: AMBER, tape: 'hazard', neon: 'cyan', sealed: false, code: 'C-2' });
  slab(b, [-0.8, 0.1, -0.74], [0.8, 0.52, -0.1], 0.02, slabLook(ENAMEL));
  slab(b, [-0.78, 0.52, -0.7], [-0.44, 0.62, -0.14], 0, slabLook(BLUE));
  moving([0.7, ROOF, 0.7], blink(1.6), (part) => beacon(part, [0, 0, 0], 'amber', 0.05));
});

const secureCell = prop((b, moving) => {
  cell(b, { frame: CRIMSON, tape: 'crimson', neon: 'violet', sealed: true, code: 'C-5' });
  for (const x of [-0.6, 0.6]) run(b, [[x, 0.1, -0.94], [x, 2.3, -0.94], [x * 0.6, 2.56, -0.94]], 0.045, 'steel');
  moving([0.7, ROOF, 0.7], blink(2.8), (part) => beacon(part, [0, 0, 0], 'red', 0.05));
  moving([-0.7, ROOF, -0.7], blink(2.8, Math.PI), (part) => beacon(part, [0, 0, 0], 'red', 0.05));
});

const blastFrame = (way: 1 | -1): PropDesign => prop((b, moving, variant) => {
  const at = (from: number, to: number): Pair => (way > 0 ? [from, to] : [-to, -from]);
  const [x0, x1] = at(0, 0.5);
  slab(b, [x0, 0, WALL], [x1, 2.38, 0], 0.03, slabLook(ENAMEL));
  slab(b, [at(-0.02, 0.52)[0], 0, WALL], [at(-0.02, 0.52)[1], 0.46, 0.1], 0.03, slabLook(DARK));
  const post = south(way * 0.25, 0.23, 0.1);
  chevronRow(b, post, [0, 0], 3, [0.15, 0.34], of('hazard'));
  for (const y of [0.62, 2.14]) patch(b, south(way * 0.22, y, 0), [0, 0], [0.42, 0.03], of('enamelDark'), LIFT);
  const pad = bolted(b, south(way * 0.19, 1.14, 0), [0, 0], [0.28, 0.44], 0.06, 0.02, DARK);
  screen(b, slide(pad, 0, 0.08), [0.2, 0.18], 'cyan', variant + 3);
  patch(b, pad, [0, -0.12], [0.16, 0.08], of('steel'), LIFT);
  slab(b, [at(0.44, 0.52)[0], 0.46, -0.3], [at(0.44, 0.52)[1], 2.32, 0.05], 0, { front: lit('cyan'), left: way > 0 ? of('graphite') : lit('cyan'), right: way > 0 ? lit('cyan') : of('graphite'), back: of('graphite') });
  slab(b, [at(0, 1.5)[0], 2.32, WALL], [at(0, 1.5)[1], 3.12, 0.02], 0.02, slabLook(DARK));
  slab(b, [at(0, 0.5)[0], 2.3, WALL], [at(0, 0.5)[1], 3.16, 0.1], 0.03, slabLook(ENAMEL));
  slab(b, [at(0, 0.5)[0], 2.42, 0.08], [at(0, 0.5)[1], 2.54, 0.13], 0, slabLook(AMBER));
  slab(b, [at(0, 1.5)[0], 3.12, WALL], [at(0, 1.5)[1], 3.22, 0.06], 0, slabLook(STEEL));
  glint(b, south(way * 1.0, 2.38, 0.02), [0, 0], [0.96, 0.05], 'cyan');
  const board = south(way * 0.98, 2.76, 0.02);
  plate(b, board, [0, 0], [0.86, 0.46], 0.06, of('glass'));
  if (way > 0) {
    mark(b, board, 'directorate', { x: -0.16, size: 0.28, weight: 0.06, lift: LIFT * 2 }, lit('cyan'));
    for (const y of [0.08, -0.02, -0.12]) patch(b, board, [0.22, y], [0.24, 0.035], lit('dimCyan'), LIFT * 2);
  } else script(b, board, `BAY ${variant + 1}`, { size: fitted(`BAY ${variant + 1}`, 0.68, 0.2), lift: LIFT * 2 }, lit('amber'));
  moving([way * 0.22, 3.22, -0.22], blink(1.4), (part) => {
    slab(part, [-0.12, 0, -0.1], [0.12, 0.04, 0.1], 0, slabLook(DARK));
    slab(part, [-0.09, 0.04, -0.07], [0.09, 0.15, 0.07], 0, lit('amber'));
  });
});

const CLASSES: readonly { readonly code: string; readonly hue: Hue; readonly neon: Neon; readonly rings: number }[] = [
  { code: 'SC-1', hue: 'leaf', neon: 'green', rings: 1 }, { code: 'SC-3', hue: 'hazard', neon: 'amber', rings: 3 }, { code: 'SC-2', hue: 'tealLight', neon: 'cyan', rings: 2 }, { code: 'SC-5', hue: 'crimson', neon: 'red', rings: 5 },
  { code: 'SC-4', hue: 'ochre', neon: 'orange', rings: 4 }, { code: 'SC-1', hue: 'leaf', neon: 'green', rings: 1 }, { code: 'SC-0', hue: 'steel', neon: 'cold', rings: 0 }, { code: 'SC-3', hue: 'hazard', neon: 'amber', rings: 3 },
];

const classPlacard = prop((b, _moving, variant) => {
  const { code, hue, neon, rings } = CLASSES[variant % CLASSES.length]!;
  const back = bolted(b, onWall(0, 1.3), [0, 0], [0.86, 1.2], 0.06, 0.025, DARK);
  const face = bolted(b, back, [0, -0.04], [0.74, 1.04], 0.03, 0.02, ENAMEL);
  patch(b, face, [0, 0.38], [0.68, 0.24], of(hue), LIFT);
  script(b, slide(face, 0, 0.38), code, { size: fitted(code, 0.54, 0.16), lift: LIFT * 2 }, of('ink'));
  script(b, slide(face, 0, 0.0), code.slice(3), { size: 0.4, weight: 0.085, lift: LIFT }, of(hue));
  for (let bar = 0; bar < 5; bar++) patch(b, face, [-0.24 + bar * 0.12, -0.36], [0.09, 0.14], bar < rings ? of(hue) : of('enamelDeep'), LIFT);
  slab(b, [-0.46, 1.9, WALL], [0.46, 1.95, WALL + 0.2], 0, slabLook(DARK));
  glint(b, south(0, 1.88, WALL + 0.06), [0, 0], [0.6, 0.03], neon);
});

const TRIANGLE: Outline = [[-0.42, -0.34], [0.42, -0.34], [0.05, 0.38], [-0.05, 0.38]];
const INNER: Outline = [[-0.31, -0.27], [0.31, -0.27], [0.03, 0.25], [-0.03, 0.25]];

const warningSign = prop((b, _moving, variant) => {
  const design = variant % 8;
  const panel = onWall(0, 1.42);
  for (const y of [1.2, 1.66]) slab(b, [-0.06, y - 0.03, WALL], [0.06, y + 0.03, WALL + 0.05], 0, slabLook(STEEL));
  const face = slide(panel, 0, 0, 0.05);
  if (design === 0 || design === 5 || design === 2) {
    hull(b, [TRIANGLE.map(([x, y]): Point => [x, 1.42 + y, WALL + 0.05]), TRIANGLE.map(([x, y]): Point => [x, 1.42 + y, WALL + 0.09])], byFacing(DARK), [null, of('graphiteDeep')]);
    const plateFace = slide(face, 0, 0, 0.04);
    decal(b, plateFace, INNER, of('hazard'), LIFT);
    if (design === 0) {
      patch(b, plateFace, [0, -0.01], [0.075, 0.2], of('graphiteDeep'), LIFT * 2);
      patch(b, plateFace, [0, -0.18], [0.075, 0.07], of('graphiteDeep'), LIFT * 2);
    } else if (design === 5) mark(b, slide(plateFace, 0, -0.08), 'bolt', { size: 0.28, weight: 0.06, lift: LIFT * 2 }, of('graphiteDeep'));
    else hoop(b, slide(plateFace, 0, -0.09), [0.07, 0.12], LIFT * 2, 8, { face: of('graphiteDeep') });
  } else if (design === 1 || design === 3) {
    const board = bolted(b, face, [0, 0], [0.78, 0.78], 0.04, 0.02, design === 1 ? AMBER : CRIMSON);
    outlined(b, board, [0, 0], [0.68, 0.68], 0.08, 0.03, of(design === 1 ? 'graphiteDeep' : 'ink'));
    if (design === 1) symbol(b, board, 'trefoil', { cell: 0.055, lift: LIFT }, of('graphiteDeep'));
    else patch(b, board, [0, 0], [0.46, 0.12], of('ink'), LIFT);
  } else {
    const words = design === 4 ? ['STOP'] : design === 6 ? ['KEEP', 'OUT'] : ['NO', 'ENTRY'];
    const tall = 0.26 + words.length * 0.22;
    const board = bolted(b, face, [0, 0], [0.92, tall], 0.04, 0.02, ENAMEL);
    for (const way of [1, -1]) hatchTape(b, board, [0, way * (tall / 2 - 0.05)], [0.88, 0.08]);
    words.forEach((word, index) => script(b, board, word, { y: (words.length - 1) * 0.11 - index * 0.22, size: fitted(word, 0.7, 0.17), lift: LIFT }, of('crimson')));
  }
});

const watchtower = (flagged: boolean): PropDesign => prop((b, moving) => {
  const [deck, sill, head, top] = [2.84, 3.94, 5.14, 5.32];
  storeys(b, deck, head - deck + 0.5, 1);
  slab(b, [-1, 0, -1], [1, 0.1, 1], 0.03, slabLook(GREY));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) cuboid(b, [x * 0.84, 0.1, z * 0.84], [0.26, 0.12, 0.26], 0, DARK);
  lattice(b, { foot: 0.84, head: 0.62, base: 0.1, top: 2.72, bays: 3 });
  slab(b, [-0.96, 2.72, -0.96], [0.96, deck, 0.96], 0, slabLook(DARK));
  for (const side of SIDES) chevronRow(b, facing(side, 2.78, 0.96), [0, 0], 9, [0.21, 0.11], of(flagged ? 'scarlet' : 'hazard'));
  slab(b, [-0.76, deck, -0.76], [0.76, sill, 0.76], 0.03, slabLook(ENAMEL));
  slab(b, [-0.7, sill, -0.7], [0.7, head, 0.7], 0, { front: lit('dimCyan'), back: lit('dimCyan'), side: lit('dimCyan') });
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(b, [x * 0.71 - 0.05, sill - 0.02, z * 0.71 - 0.05], [x * 0.71 + 0.05, head + 0.02, z * 0.71 + 0.05], 0, slabLook(DARK));
  for (const side of SIDES) {
    patch(b, facing(side, (sill + head) / 2, 0.7), [0, 0], [0.05, head - sill], of('graphite'), LIFT);
    glint(b, facing(side, sill + 0.04, 0.7), [0, 0], [1.3, 0.04], 'cold', LIFT);
  }
  occupant(b, south(-0.32, sill, 0.7), 0, 0, LIFT * 2);
  if (flagged) script(b, south(0, 3.42, 0.76), 'RANGE', { size: 0.3, lift: LIFT }, of('scarletDeep'));
  else mark(b, south(0, 3.42, 0.76), 'directorate', { size: 0.44, weight: 0.09, lift: LIFT }, of('graphite'));
  slab(b, [-0.92, head, -0.92], [0.92, top, 0.92], 0.05, slabLook(SOFT));
  plate(b, floor(-0.3, top, -0.3), [0, 0], [0.6, 0.6], 0.08, of('graphite'));
  for (const side of [-1, 1]) slab(b, [side * 0.16 - 0.02, 0.1, 0.98], [side * 0.16 + 0.02, 2.8, 1.02], 0, of('steelLight'));
  for (let rung = 0; rung < 9; rung++) slab(b, [-0.14, 0.36 + rung * 0.28, 0.985], [0.14, 0.39 + rung * 0.28, 1.015], 0, of('steel'));
  if (flagged) {
    pipe(b, [[0.4, top, 0.4], [0.4, top + 1.5, 0.4]], { radius: [0.035, 0.022], sides: 5, paint: of('steelLight'), caps: of('hazard') });
    for (const [part, from, to] of [[0, 0, 0.42], [1, 0.42, 0.84]] as const) moving([0.42, top + 1.2, 0.4], sway('y', 0.1 + part * 0.08, 2.1), (cloth) => {
      const panel = (z: 1 | -1): Panel => panelAt([0, 0, 0], [0, 0, z]);
      const outline: Outline = [[from, 0.24 - from * 0.1], [from, -0.24 - from * 0.08], [to, -0.2 - to * 0.06], [to, 0.24 - to * 0.12]];
      decal(cloth, panel(1), outline, of(part ? 'scarlet' : 'scarletLight'), 0);
      decal(cloth, panel(-1), outline.map(([x, y]): Pair => [-x, y]).reverse(), of('scarletDeep'), 0);
    });
    return;
  }
  pipe(b, [[-0.7, top, 0.62], [-0.7, top + 0.68, 0.62]], { radius: [0.02, 0.008], sides: 4, paint: of('steelLight') });
  moving([0.3, top, 0.3], sway('y', 1.1, 0.35), (part) => {
    barrel(part, [0, 0, 0], [0, 0.2, 0], [[0, 0.16, of('graphite')], [0.5, 0.1, of('graphiteLight')], [1, 0.1, of('graphiteLight')]], { sides: 8 });
    part.at({ y: 0.36, pitch: 0.42 }, () => {
      barrel(part, [0, 0, -0.18], [0, 0, 0.22], [[0, 0.14, of('graphite')], [0.4, 0.2, of('steel')], [0.9, 0.22, of('steelLight')], [1, 0.22, of('steelLight')]], { sides: 10, start: of('graphiteDeep'), end: lit('cold') });
      for (const x of [-0.24, 0.24]) slab(part, [x - 0.02, -0.18, -0.05], [x + 0.02, 0.1, 0.05], 0, of('graphite'));
    });
  });
  moving([-0.7, top + 0.62, 0.62], blink(2), (part) => beacon(part, [0, 0, 0], 'red', 0.03));
});

const jerseyBarrier = prop((b, _moving, variant) => {
  const [face, dark] = [skin('concrete', 'enamel', 1), of('graphite')];
  b.extrude({ profile: [[-0.34, 0], [0.34, 0], [0.34, 0.1], [0.18, 0.34], [0.12, 0.88], [-0.12, 0.88], [-0.18, 0.34], [-0.34, 0.1]], from: -0.98, to: 0.98, paint: [dark, dark, of('enamelDark'), face, of('enamelDeep'), face, of('enamelDark'), dark], caps: of('enamelDark') });
  for (const way of [1, -1] as const) {
    const side = panelAt([0, 0.61, way * 0.15], [0, 0.11, way]);
    if (variant % 3 === 2) {
      script(b, side, 'MCORP', { size: 0.2, lift: LIFT }, of('graphiteLight'));
      continue;
    }
    patch(b, side, [0, 0], [1.9, 0.26], of('graphiteDeep'), LIFT);
    chevronRow(b, side, [0, 0], 7, [0.27, 0.26], of('hazard'), LIFT * 2);
  }
  for (const x of [-0.78, 0.78]) slab(b, [x - 0.06, 0.86, -0.06], [x + 0.06, 0.95, 0.06], 0, slabLook(STEEL));
});

const razorWire = prop((b, _moving, variant) => {
  const [y, z, radius] = [1.64, -1, 0.2];
  const loops = 8;
  const path: Point[] = [];
  for (let step = 0; step <= loops * 6; step++) {
    const angle = (step / 6) * Math.PI * 2 + variant;
    path.push([-1 + (step / (loops * 6)) * 2, y + Math.sin(angle) * radius, z + Math.cos(angle) * radius]);
  }
  pipe(b, path, { radius: 0.014, sides: 3, paint: (segment) => of(segment % 3 === 0 ? 'ink' : 'steelLight') });
  for (const at of [y - 0.1, y + 0.1]) slab(b, [-1, at - 0.006, z - 0.006], [1, at + 0.006, z + 0.006], 0, of('steel'));
  for (const x of [-0.98, 0.02]) {
    slab(b, [x - 0.025, 1.24, z - 0.025], [x + 0.025, 1.54, z + 0.025], 0, of('graphiteLight'));
    for (const way of [-1, 1]) b.at({ x, y: 1.52, z, pitch: way * 0.7 }, () => slab(b, [-0.02, 0, -0.02], [0.02, 0.38, 0.02], 0, of('graphiteLight')));
  }
});

const sirenBeacon = prop((b, moving) => {
  const back = bolted(b, onWall(0, 1.6), [0, 0], [0.42, 0.72], 0.08, 0.03, DARK);
  hatchTape(b, back, [0, -0.3], [0.34, 0.07]);
  slab(b, [-0.04, 1.42, WALL + 0.08], [0.04, 1.5, WALL + 0.34], 0, slabLook(STEEL));
  barrel(b, [0, 1.46, WALL + 0.24], [0, 1.4, WALL + 0.62], [[0, 0.07, of('graphite')], [0.4, 0.1, of('steel')], [1, 0.2, of('steelLight')]], { sides: 9, start: of('graphite'), end: of('graphiteDeep') });
  slab(b, [-0.14, 1.72, WALL + 0.08], [0.14, 1.78, WALL + 0.4], 0.015, slabLook(SOFT));
  barrel(b, [0, 1.78, WALL + 0.24], [0, 2.06, WALL + 0.24], [[0, 0.15, of('graphite')], [0.14, 0.13, pane('straw', 0.5)], [0.8, 0.13, pane('straw', 0.5)], [1, 0.06, of('graphite')]], { sides: 9, end: of('graphiteLight') });
  cable(b, [0.16, 1.36, WALL + 0.06], [0.04, 1.44, WALL + 0.24], 0.1, 0.014, of('rubber'), 4);
  moving([0, 1.83, WALL + 0.24], spin(3.4), (part) => {
    slab(part, [-0.07, 0, -0.014], [0.07, 0.17, 0.03], 0, { front: lit('amber'), back: of('graphite'), side: lit('orange'), top: lit('amber') });
  });
});

const deconTent = prop((b, moving) => {
  slab(b, [-1.44, 0, -0.96], [1.44, 0.05, 0.96], 0, { top: of('graphite'), side: of('graphiteDeep'), front: of('graphiteDeep'), back: of('graphiteDeep') });
  const section: Outline = [[-0.9, 0.05], [0.9, 0.05], [0.9, 1.94], [0.5, 2.6], [0, 2.84], [-0.5, 2.6], [-0.9, 1.94]];
  const cloth = [of('enamelDark'), of('enamelLight'), of('enamelLight'), of('ink'), of('enamelLight'), of('enamelDeep'), of('enamelDeep')];
  b.extrude({ profile: section.map(([z, y]): Pair => [z, y]), from: -1.36, to: 1.36, paint: cloth, caps: of('enamel') });
  for (const x of [-1.38, -0.46, 0.46, 1.38]) {
    const arch = [[0.94, 0.05], [0.94, 1.96], [0.52, 2.66], [0, 2.9], [-0.52, 2.66], [-0.94, 1.96], [-0.94, 0.05]] as const;
    pipe(b, arch.map(([z, y]): Point => [x, y, z]), { radius: 0.035, sides: 4, paint: of('steel') });
  }
  for (const z of [0.904, -0.904]) hatchTape(b, z > 0 ? south(0, 0.2, z) : north(0, 0.2, z), [0, 0], [2.6, 0.18]);
  slab(b, [-0.54, 0.05, 0.2], [0.54, 2.6, 0.98], 0.03, slabLook(DARK));
  const door = south(0, 1.2, 0.98);
  const [wide, tall] = doorway(b, 0.86, 2.28);
  patch(b, door, [0, 0], [wide, tall], of('graphiteDeep'), LIFT);
  for (let strip = 0; strip < 6; strip++) patch(b, door, [-0.355 + strip * 0.142, 0], [0.11, tall], pane('tint', 0.4), LIFT * 2);
  glint(b, door, [0, 1.25], [0.86, 0.07], 'cyan', LIFT * 2);
  const board = bolted(b, south(-0.98, 1.4, 0.92), [0, 0], [0.62, 0.62], 0.04, 0.02, DARK);
  mark(b, board, 'directorate', { y: 0.12, size: 0.2, weight: 0.045, lift: LIFT }, of('ink'));
  script(b, board, 'STRIP', { y: -0.1, size: fitted('STRIP', 0.48, 0.12), lift: LIFT }, of('hazard'));
  script(b, board, 'KEEP IT', { y: -0.23, size: fitted('KEEP IT', 0.44, 0.08), lift: LIFT }, of('rose'));
  const aid = bolted(b, south(0.98, 1.4, 0.92), [0, 0], [0.5, 0.5], 0.04, 0.02, ENAMEL);
  cross(b, aid, [0, 0], 0.34, of('crimson'));
  run(b, [[1.4, 0.3, 0.3], [1.62, 0.3, 0.3], [1.62, 0.06, 0.3]], 0.05, 'steelLight');
  cuboid(b, [1.52, 0.05, -0.3], [0.32, 0.62, 0.46], 0.03, SOFT);
  glint(b, east(1.68, 0.5, -0.3), [0, 0], [0.2, 0.06], 'green');
  moving([0, 2.6, 0.84], blink(1.8), (part) => beacon(part, [0, 0, 0], 'amber', 0.06));
});

const containmentCrate = prop((b, moving) => {
  slab(b, [-0.86, 0, -0.38], [0.86, 0.1, 0.38], 0, slabLook(DARK));
  moulded(b, chamfered([0, 0.55], [1.8, 0.92], 0.08), -0.42, 0.42, 0.05, BLUE);
  for (const x of [-0.62, 0.62]) slab(b, [x - 0.09, 0.08, -0.46], [x + 0.09, 1.04, 0.46], 0.03, slabLook(STEEL));
  slab(b, [-0.93, 0.7, -0.45], [0.93, 0.76, 0.45], 0, slabLook(DARK));
  const face = south(0, 0.4, 0.42);
  mark(b, face, 'directorate', { x: -0.22, size: 0.34, weight: 0.07, lift: LIFT }, of('ink'));
  const seal = bolted(b, face, [0.26, 0.02], [0.32, 0.36], 0.07, 0.025, DARK);
  hoop(b, seal, [0.075, 0.11], LIFT, 10, { face: of('steelLight') });
  for (const panel of [east(0.9, 0.44, 0), west(-0.9, 0.44, 0)]) hatchTape(b, panel, [0, 0], [0.72, 0.36]);
  hatchTape(b, floor(0, 1.01, 0), [0, 0], [0.94, 0.2]);
  for (const x of [-0.3, 0.3]) pipe(b, [[x - 0.12, 1.0, 0.28], [x - 0.1, 1.1, 0.28], [x + 0.1, 1.1, 0.28], [x + 0.12, 1.0, 0.28]], { radius: 0.02, sides: 4, paint: of('steelLight') });
  moving([0.26, 0.42, 0.498], both(blink(1.3, 0, -0.6)), (part) => disc(part, south(0, 0, 0), 0.07, 8, lit('red'), LIFT));
});

const cordonPost = prop((b, moving) => {
  barrel(b, [0, 0, 0], [0, 0.1, 0], [[0, 0.2, of('graphite')], [1, 0.13, of('graphiteLight')]], { sides: 8, end: of('graphiteLight') });
  barrel(b, [0, 0.1, 0], [0, 1.04, 0], [[0, 0.045, of('hazard')], [0.24, 0.045, of('hazard')], [0.241, 0.046, of('graphiteDeep')], [0.5, 0.046, of('graphiteDeep')], [0.501, 0.045, of('hazard')], [0.76, 0.045, of('hazard')], [0.761, 0.06, of('graphiteDeep')], [1, 0.06, of('graphiteLight')]], { sides: 6, end: of('graphiteLight') });
  const steps = 8;
  for (let step = 0; step < steps; step++) {
    const [from, to] = [step / steps, (step + 1) / steps];
    const y = (share: number): number => 0.93 - 0.44 * share * (1 - share);
    const corners = (z: number): readonly Pair[] => [[0.05 + from * 1.95, y(from) - 0.05], [0.05 + to * 1.95, y(to) - 0.05], [0.05 + to * 1.95, y(to) + 0.05], [0.05 + from * 1.95, y(from) + 0.05]].map(([x, h]): Pair => [z > 0 ? x! : -x!, h!]);
    decal(b, south(0, 0, 0), corners(1), of(step % 2 ? 'hazard' : 'graphiteDeep'), LIFT);
    decal(b, north(0, 0, 0), [...corners(-1)].reverse(), of(step % 2 ? 'hazard' : 'graphiteDeep'), LIFT);
  }
  moving([0, 1.04, 0], blink(2.6), (part) => beacon(part, [0, 0, 0], 'amber', 0.032));
});

const BOXES: readonly { readonly hue: Hue; readonly look: Finish }[] = [{ hue: 'rustLight', look: RUST }, { hue: 'blueLight', look: BLUE }, { hue: 'tealLight', look: TEAL }, { hue: 'plumLight', look: PLUM }];

const cargoContainer = prop((b, _moving, variant) => {
  const { hue, look } = BOXES[variant % BOXES.length]!;
  const [half, deep, tall] = [1.94, 0.9, 2.3];
  slab(b, [-half, 0.1, -deep], [half, tall, deep], 0, { front: skin('corrugated', hue, 1), back: skin('corrugated', hue, 1), left: skin('corrugated', hue, 1), right: look.side, top: skin('corrugated', hue, 1), bottom: of('graphiteDeep') });
  for (const x of [-half, half]) for (const z of [-deep, deep]) slab(b, [x - 0.07, 0, z - 0.07], [x + 0.07, tall + 0.06, z + 0.07], 0, slabLook(look));
  for (const y of [0.06, tall - 0.02]) for (const z of [-deep, deep]) slab(b, [-half, y, z - 0.05], [half, y + 0.1, z + 0.05], 0, slabLook(look));
  for (const y of [0.06, tall - 0.02]) for (const x of [-half, half]) slab(b, [x - 0.05, y, -deep], [x + 0.05, y + 0.1, deep], 0, slabLook(look));
  const doors = east(half, 1.2, 0);
  for (const x of [-0.42, 0.42]) {
    const leaf = bolted(b, doors, [x, 0], [0.8, 1.94], 0.04, 0.02, look);
    for (const bar of [-0.2, 0.14]) {
      patch(b, leaf, [bar, 0], [0.04, 1.84], of('steelLight'), 0.02);
      patch(b, leaf, [bar + 0.05, -0.16], [0.14, 0.04], of('steel'), 0.028);
    }
  }
  for (const panel of [south(0, 1.3, deep), north(0, 1.3, -deep)]) {
    const stamp = bolted(b, panel, [-0.9, 0.16], [1.0, 0.7], 0.02, 0, { face: of('ink'), top: of('ink'), under: of('ink'), side: of('ink') });
    hoop(b, slide(stamp, -0.27, 0), [0.13, 0.19], LIFT, 10, { face: of('graphite') });
    patch(b, slide(stamp, -0.27, 0), [0, 0], [0.06, 0.5], of('graphite'), LIFT);
    script(b, stamp, `MER-${variant + 11}`, { x: 0.2, y: 0.1, size: fitted(`MER-${variant + 11}`, 0.46, 0.13), lift: LIFT }, of('graphite'));
    for (const y of [-0.08, -0.17]) patch(b, stamp, [0.2, y], [0.44, 0.04], of('graphite'), LIFT);
    hatchTape(b, panel, [1.2, -0.94], [0.9, 0.12]);
  }
  decal(b, south(0.7, 1.9, deep + 0.002), [[-0.2, 0.2], [-0.12, -0.3], [-0.02, -0.06], [0.1, -0.5], [0.2, 0.2]], of('rustDeep'), LIFT);
});

const barricade = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 21 + 3);
  const kind = variant % 4;
  const bag = (x: number, y: number, z: number, yaw: number): void => void b.at({ x, y, z, yaw }, () => slab(b, [-0.25, 0, -0.14], [0.25, 0.17, 0.14], 0.05, slabLook({ face: of('strawDeep'), top: of('straw'), under: of('barkDeep'), side: of('strawDeep') })));
  if (kind === 0 || kind === 3) {
    b.at({ x: -0.02, y: 0.02, z: -0.08, pitch: -0.34 }, () => {
      slab(b, [-0.48, 0, -0.03], [0.48, 0.8, 0.03], 0, slabLook(kind ? TEAL : GREY));
      patch(b, south(0, 0.56, 0.03), [0, 0], [0.4, 0.24], of('graphiteDeep'), LIFT);
      patch(b, south(0.36, 0.36, 0.03), [0, 0], [0.05, 0.14], of('steelLight'), LIFT);
    });
    bag(-0.24, 0, 0.18, dice(-0.1, 0.1));
    bag(0.27, 0, 0.2, dice(-0.1, 0.1));
    bag(0.02, 0.16, 0.16, dice(-0.12, 0.12));
  } else if (kind === 1) {
    b.at({ x: -0.2, z: 0.02, yaw: dice(-0.16, 0.16) }, () => {
      cuboid(b, [0, 0, 0], [0.56, 0.44, 0.44], 0, RUST);
      hatchTape(b, south(0, 0.22, 0.22), [0, 0], [0.46, 0.1]);
    });
    b.at({ x: 0.3, z: 0.02, yaw: 0.3 }, () => cuboid(b, [0, 0, 0], [0.38, 0.32, 0.38], 0, SOFT));
    b.at({ x: -0.06, y: 0.45, z: 0, yaw: -0.2 }, () => cuboid(b, [0, 0, 0], [0.44, 0.24, 0.3], 0, GREY));
    b.at({ x: 0.3, y: 0.3, z: 0.06, roll: -0.5 }, () => slab(b, [-0.34, 0, -0.04], [0.3, 0.05, 0.04], 0, slabLook(AMBER)));
  } else {
    b.at({ x: 0, y: 0.0, z: 0.0, yaw: 0.06 }, () => {
      slab(b, [-0.46, 0.0, -0.06], [0.46, 0.64, 0], 0, slabLook(SOFT));
      for (const x of [-0.4, 0.4]) for (const y of [0.05, 0.56]) slab(b, [x - 0.03, y - 0.03, 0], [x + 0.03, y + 0.03, 0.36], 0, slabLook(STEEL));
    });
    bag(-0.1, 0, 0.18, 0.1);
    b.at({ x: 0.26, y: 0.03, z: 0.16, roll: 0.2 }, () => cuboid(b, [0, 0, 0], [0.24, 0.3, 0.2], 0, BLUE));
  }
});

const cordonGate = prop((b, moving) => {
  for (const x of [-1.74, 1.74]) {
    slab(b, [x - 0.26, 0, -0.42], [x + 0.26, 0.4, 0.42], 0.03, slabLook(DARK));
    chevronRow(b, south(x, 0.2, 0.42), [0, 0], 3, [0.16, 0.28], of('hazard'));
    slab(b, [x - 0.22, 0.4, -0.36], [x + 0.22, 3.0, 0.36], 0.04, slabLook(ENAMEL));
    glint(b, south(x, 1.7, 0.36), [0, 0], [0.05, 1.6], 'red');
    slab(b, [x + (x > 0 ? -0.5 : 0.22), 0.06, -0.1], [x + (x > 0 ? -0.22 : 0.5), 2.6, 0.1], 0, slabLook(DARK));
  }
  slab(b, [-1.98, 2.7, -0.4], [1.98, 3.3, 0.4], 0.05, slabLook(SOFT));
  for (const panel of [south(0, 3.0, 0.4), north(0, 3.0, -0.4)]) {
    plate(b, panel, [0, 0], [2.6, 0.42], 0.06, of('glass'));
    mark(b, panel, 'directorate', { x: -0.98, size: 0.26, weight: 0.055, lift: LIFT * 2 }, lit('red'));
    script(b, panel, 'CORDON', { x: 0.2, size: 0.25, lift: LIFT * 2 }, lit('red'));
  }
  cable(b, [-1.3, 1.0, 0.12], [-1.5, 0.7, 0.4], 0.2, 0.03, of('steelLight'), 5);
  moving([0, 3.3, 0], blink(1.2, 0, -0.5), (part) => beacon(part, [0, 0, 0], 'red', 0.1));
});

const gateLeaf = prop((b) => {
  slab(b, [-0.5, 0, -0.16], [0.5, 2.96, 0.16], 0, slabLook(SOFT));
  for (const panel of [south(0, 1.48, 0.16), north(0, 1.48, -0.16)]) {
    for (const y of [-0.92, -0.3, 0.32, 0.94]) {
      const slat = bolted(b, panel, [0, y], [1, 0.54], 0.04, 0.02, STEEL);
      patch(b, slat, [0, 0], [0.7, 0.05], of('graphiteLight'), LIFT);
    }
    chevronRow(b, panel, [0, -1.34], 4, [0.25, 0.2], of('hazard'));
    patch(b, panel, [0, 1.36], [1, 0.16], of('hazard'), LIFT);
    glint(b, panel, [0, 0.63], [0.2, 0.1], 'red', 0.012);
  }
});

const supplyCrate = prop((b, _moving, variant) => {
  const look = [BLUE, SOFT, BLUE, GREY][variant % 4]!;
  slab(b, [-0.42, 0, -0.32], [0.42, 0.08, 0.32], 0, slabLook(DARK));
  cuboid(b, [0, 0.08, 0], [0.86, 0.38, 0.66], 0.03, look);
  b.at({ x: 0.03, y: 0.47, z: 0.02, yaw: 0.05, roll: 0.03 }, () => {
    cuboid(b, [0, 0, 0], [0.92, 0.13, 0.72], 0.03, look);
    hatchTape(b, floor(0, 0.13, 0), [0, 0], [0.62, 0.13]);
    mark(b, floor(0, 0.13, 0.22), 'directorate', { size: 0.11, weight: 0.025, lift: LIFT }, of('ink'));
  });
  for (const x of [-0.3, 0.3]) slab(b, [x - 0.05, 0.06, -0.35], [x + 0.05, 0.48, 0.35], 0, slabLook(DARK));
  const lock = bolted(b, south(0, 0.42, 0.33), [0, 0], [0.16, 0.18], 0.05, 0.015, STEEL);
  glint(b, lock, [0, 0.02], [0.06, 0.06], 'green');
  b.at({ x: 0.06, y: 0.3, z: 0.36, roll: 0.5 }, () => slab(b, [-0.02, -0.12, 0], [0.02, 0.06, 0.012], 0, of('crimson')));
});

const sluiceValve = prop((b, moving) => {
  slab(b, [-0.46, 0, -0.4], [0.46, 0.12, 0.4], 0.03, slabLook(DARK));
  barrel(b, [-0.5, 0.5, 0], [0.5, 0.5, 0], [[0, 0.36, of('rustLight')], [0.1, 0.36, of('rust')], [0.101, 0.26, of('rust')], [0.899, 0.26, of('rust')], [0.9, 0.36, of('rust')], [1, 0.36, of('rustLight')]], { sides: 10, start: of('graphiteDeep'), end: of('graphiteDeep'), flat: true });
  for (let bolt = 0; bolt < 6; bolt++) {
    const angle = (bolt / 6) * Math.PI * 2;
    for (const [panel, way] of [[east(0.5, 0.5, 0), 1], [west(-0.5, 0.5, 0), -1]] as const) disc(b, slide(panel, way * Math.cos(angle) * 0.31, Math.sin(angle) * 0.31), 0.03, 5, of('steelLight'), LIFT);
  }
  hull(b, [ringAt(0, 0.66, 0, 0.24), ringAt(0, 0.92, 0, 0.17), ringAt(0, 1.0, 0, 0.17)], byFacing(STEEL), [null, of('steelLight')]);
  pipe(b, [[0, 1.0, 0], [0, 1.44, 0]], { radius: 0.05, sides: 6, paint: of('steelLight') });
  const gauge = south(0, 0.8, 0.22);
  disc(b, gauge, 0.1, 9, of('ink'), LIFT);
  ribbon(b, gauge, [[0, 0], [0.05, 0.05]], 0.016, of('crimson'), { lift: LIFT * 2 });
  run(b, [[0.3, 0.72, -0.1], [0.3, 1.16, -0.2], [0.3, 1.24, -0.4]], 0.05, 'steelLight', 'graphiteLight');
  moving([0, 1.46, 0], (part, _time, _seed, used) => { part.rotation.y = used ? 2.4 : 0; }, (part) => {
    hoop(part, floor(0, 0, 0), [0.33, 0.42], 0.06, 12, { face: of('crimson'), outer: of('crimson'), inner: of('crimson'), back: of('crimson') });
    for (const turn of [0, Math.PI / 2]) part.at({ yaw: turn }, () => slab(part, [-0.34, 0.0, -0.03], [0.34, 0.05, 0.03], 0, of('crimson')));
    barrel(part, [0, -0.02, 0], [0, 0.1, 0], [[0, 0.08, of('steel')], [1, 0.07, of('steelLight')]], { sides: 6, end: of('steelLight') });
  });
  moving([0.1, 0.94, 0.18], unlessUsed(blink(6, 0, -0.9)), (part) => hull(part, [ringAt(0, 0, 0, 0.03), ringAt(0.12, 0.3, 0.12, 0.1), ringAt(0.2, 0.62, 0.2, 0.16)], () => pane('ink', 0.3), [null, pane('ink', 0.3)]));
});

const lockGate = prop((b, moving) => {
  for (const x of [-0.42, 0.42]) {
    slab(b, [x - 0.08, 0, -0.14], [x + 0.08, 1.7, 0.14], 0.02, slabLook(DARK));
    hatchTape(b, south(x, 0.24, 0.14), [0, 0], [0.14, 0.24]);
  }
  slab(b, [-0.5, 1.66, -0.18], [0.5, 1.8, 0.18], 0.02, slabLook(STEEL));
  slab(b, [-0.34, 0.06, -0.05], [0.34, 1.2, 0.05], 0, slabLook(RUST));
  for (const y of [0.34, 0.66, 0.98]) slab(b, [-0.34, y, 0.05], [0.34, y + 0.07, 0.1], 0, slabLook(RUST));
  pipe(b, [[0, 1.2, 0], [0, 2.02, 0]], { radius: 0.035, sides: 5, paint: of('steelLight'), caps: of('steelLight') });
  moulded(b, [[-0.36, 1.16], [0.36, 1.16], [0.3, 1.26], [-0.3, 1.26]], -0.06, 0.06, 0, STEEL);
  const dice = diceOf(12);
  for (const [x, z] of [[-0.24, 0.16], [0.08, 0.2], [0.28, 0.16]] as const) crown(b, dice, [x, 0.14, z], [0.16, 0.14, 0.12], ['moss', 'leafDeep', 'leafDeep'], 5);
  for (const [x, lean] of [[-0.2, 0.1], [0.14, -0.08]] as const) pipe(b, curve([[x, 0.1, 0.12], [x + lean, 0.5, 0.15], [x - lean, 0.84, 0.13]], 2), { radius: 0.022, sides: 4, paint: of('leafDeep') });
  moving([0, 1.88, 0], (part, _time, _seed, used) => { part.rotation.y = used ? 3.9 : 0; }, (part) => {
    hoop(part, floor(0, 0, 0), [0.27, 0.34], 0.05, 10, { face: of('hazard'), outer: of('hazardDeep'), inner: of('hazardDeep'), back: of('hazardDeep') });
    for (const turn of [0, Math.PI / 2]) part.at({ yaw: turn }, () => slab(part, [-0.28, 0, -0.022], [0.28, 0.04, 0.022], 0, of('hazardDeep')));
  });
});

const dredgeWinch = prop((b, moving) => {
  slab(b, [-0.42, 0, -0.4], [0.42, 0.1, 0.3], 0, slabLook(GREY));
  hatchTape(b, south(0, 0.05, 0.3), [0, 0], [0.8, 0.08]);
  for (const x of [-0.32, 0.32]) turnedProfile(b, [[-0.24, 0.1], [0.36, 0.1], [0.2, 0.72], [-0.02, 0.76]], x - 0.035, x + 0.035, 0, RUST, [of('rust'), of('rust')]);
  barrel(b, [-0.28, 0.5, -0.08], [0.28, 0.5, -0.08], [[0, 0.24, of('graphiteLight')], [0.08, 0.24, of('graphiteLight')], [0.081, 0.16, of('steelLight')], [0.3, 0.165, of('steel')], [0.6, 0.165, of('steelLight')], [0.919, 0.16, of('steel')], [0.92, 0.24, of('graphiteLight')], [1, 0.24, of('graphiteLight')]], { sides: 9, start: of('graphite'), end: of('graphite'), flat: true });
  for (const x of [-0.26, 0.26]) pipe(b, [[x, 0.1, 0.22], [x * 0.5, 1.18, 0.52]], { radius: 0.032, sides: 4, paint: of('steel') });
  slab(b, [-0.16, 1.14, 0.46], [0.16, 1.22, 0.56], 0, slabLook(DARK));
  pipe(b, [[0, 0.64, 0.02], [0, 1.2, 0.54]], { radius: 0.014, sides: 3, paint: of('rubber') });
  const motor = bolted(b, east(0.36, 0.46, -0.08), [0, 0], [0.34, 0.3], 0.12, 0.03, AMBER);
  louvres(b, motor, [0, 0], [0.22, 0.16], 3, of('graphiteDeep'), LIFT);
  moving([0, 0.86, 0.6], both(sway('x', 0.06, 1.1), sway('z', 0.05, 0.9)), (part) => {
    pipe(part, [[0, 0.32, 0], [0, 0.06, 0]], { radius: 0.014, sides: 3, paint: of('rubber') });
    slab(part, [-0.06, -0.06, -0.04], [0.06, 0.06, 0.04], 0, slabLook(AMBER));
    pipe(part, curve([[0, -0.06, 0], [0.0, -0.16, 0], [0.08, -0.24, 0], [0.15, -0.16, 0]], 2), { radius: 0.022, sides: 4, paint: of('steelLight') });
  });
  moving([-0.32, 0.8, 0.1], blink(1.7), (part) => beacon(part, [0, 0, 0], 'amber', 0.03));
});

const eelTrap = prop((b, moving) => {
  cuboid(b, [-0.22, 0, -0.22], [0.34, 0.08, 0.34], 0, DARK);
  slab(b, [-0.27, 0.08, -0.27], [-0.17, 1.24, -0.17], 0, slabLook(STEEL));
  slab(b, [-0.27, 1.16, -0.27], [-0.17, 1.26, 0.28], 0, slabLook(STEEL));
  pipe(b, [[-0.22, 0.86, -0.17], [-0.22, 1.16, 0.08]], { radius: 0.02, sides: 4, paint: of('steelLight') });
  barrel(b, [0.24, 0.12, -0.2], [0.24, 0.12, 0.0], [[0, 0.07, of('hazard')], [0.3, 0.12, of('hazard')], [0.7, 0.12, of('ink')], [1, 0.07, of('ink')]], { sides: 7, start: of('hazardDeep'), end: of('ink') });
  cable(b, [0.24, 0.16, -0.1], [-0.1, 0.36, 0.14], 0.1, 0.012, of('straw'), 4);
  moving([-0.22, 1.16, 0.22], sway('x', 0.07, 1.3), (part) => {
    pipe(part, [[0, 0, 0], [0, -0.52, 0]], { radius: 0.012, sides: 3, paint: of('rubber') });
    barrel(part, [-0.3, -0.7, 0.04], [0.32, -0.7, 0.04], [[0, 0.17, of('steelLight')], [0.04, 0.17, of('steelLight')], [0.041, 0.155, pane('steelLight', 0.45)], [0.95, 0.155, pane('steelLight', 0.45)], [0.951, 0.17, of('steelLight')], [1, 0.17, of('steelLight')]], { sides: 8, start: of('graphiteDeep') });
    for (const x of [-0.1, 0.12]) hoop(part, east(x, -0.7, 0.04), [0.145, 0.175], 0.02, 8, { face: of('steel'), outer: of('steel'), inner: of('steel'), back: of('steel') });
    pipe(part, curve([[-0.2, -0.78, 0.04], [-0.04, -0.72, 0.1], [0.12, -0.8, 0.0], [0.26, -0.74, 0.06]], 2), { radius: [0.02, 0.03, 0.034, 0.034, 0.03, 0.022, 0.012], sides: 5, paint: of('teal'), caps: of('tealLight') });
    glint(part, south(-0.18, -0.76, 0.075), [0, 0], [0.02, 0.02], 'lime');
  });
});

const reedBed = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 53 + 2);
  for (let stem = 0; stem < 20; stem++) {
    const [x, z, tall] = [dice(-0.38, 0.38), dice(-0.36, 0.36), dice(0.8, 1.5)];
    const [leanX, leanZ] = [dice(-0.12, 0.12), dice(-0.1, 0.1)];
    pipe(b, [[x, 0, z], [x + leanX * 0.4, tall * 0.5, z + leanZ * 0.4], [x + leanX, tall, z + leanZ]], { radius: [0.026, 0.02, 0.01], sides: 3, paint: of(stem % 3 === 0 ? 'moss' : stem % 3 === 1 ? 'leaf' : 'straw') });
    if (stem % 3 === 2) continue;
    if (stem % 2 === 0) barrel(b, [x + leanX * 0.96, tall * 0.92, z + leanZ * 0.96], [x + leanX * 1.06, tall * 1.1, z + leanZ * 1.06], [[0, 0.036, of('bark')], [1, 0.036, of('bark')]], { sides: 5, start: of('barkDeep'), end: of('barkDeep') });
    else b.at({ x: x + leanX * 0.3, y: tall * 0.36, z: z + leanZ * 0.3, yaw: dice(0, 6) }, () => {
      const blade: Outline = [[-0.045, 0], [0.045, 0], [0.12, 0.34], [0.2, 0.56]];
      decal(b, south(0, 0, 0), blade, of('leafLight'), 0);
      decal(b, north(0, 0, 0), blade.map(([u, v]): Pair => [-u, v]).reverse(), of('leaf'), 0);
    });
  }
  hull(b, lump(dice, [0, 0, 0], [0.4, 0.08, 0.36], 7, [[0, 1], [1, 0.6]], 0.14), byFacing({ face: of('barkDeep'), top: of('moss'), under: of('barkDeep'), side: of('barkDeep') }), [null, of('leafDeep')]);
});

export const smear = (neon: Neon, dim: Neon): PropDesign => prop((b, moving, variant) => {
  const dice = diceOf(variant * 61 + 7);
  const ground = floor(0, 0, 0);
  const splash = (reach: number, points: number): Outline => Array.from({ length: points }, (_, index): Pair => {
    const angle = (index / points) * Math.PI * 2;
    const far = reach * dice(0.62, 1.1);
    return [Math.cos(angle) * far, Math.sin(angle) * far * 0.8];
  });
  decal(b, ground, splash(0.4, 11), lit(dim), LIFT);
  decal(b, ground, splash(0.22, 8), lit(neon), LIFT * 2);
  for (let fleck = 0; fleck < 7; fleck++) {
    const [angle, reach] = [dice(0, 6.28), dice(0.36, 0.48)];
    plate(b, ground, [Math.cos(angle) * reach, Math.sin(angle) * reach], [0.05, 0.05], 0.014, lit(fleck % 2 ? neon : dim), LIFT);
  }
  for (const [index, [x, z]] of ([[0.06, 0.02], [-0.12, 0.1], [0.02, -0.14], [-0.05, -0.02]] as const).entries()) {
    moving([x, 0.2 + index * 0.13, z], both(drift('y', 0.06, 1.1, index * 1.7), spin(0.8 + index * 0.2)), (part) => {
      const size = 0.05 - index * 0.007;
      hull(part, [ringAt(0, -size, 0, 0.004), ringAt(0, 0, 0, size), ringAt(0, size * 1.4, 0, 0.004)], () => lit(index % 2 ? 'cold' : neon));
    });
  }
});

const scrapHeap = prop((b, moving, variant) => {
  const dice = diceOf(variant * 71 + 5);
  hull(b, lump(dice, [0, 0, 0], [1.2, 0.9, 1.14], 10, [[0, 1], [0.4, 0.82], [0.8, 0.46], [1, 0.16]], 0.14), byFacing({ face: of('rustDeep'), top: of('graphiteLight'), under: of('rustDeep'), side: of('graphiteDeep') }), [null, of('graphiteLight')]);
  const looks = [TEAL, RUST, GREY, PLUM, RUST, BLUE, STEEL, RUST];
  for (let sheet = 0; sheet < 9; sheet++) {
    const angle = (sheet / 9) * Math.PI * 2 + dice(-0.24, 0.24);
    const up = sheet % 3;
    const reach = 1.04 - up * 0.28;
    b.at({ x: Math.sin(angle) * reach, y: 0.44 + up * 0.26 + dice(-0.05, 0.05), z: Math.cos(angle) * reach, yaw: angle + dice(-0.3, 0.3) }, () => b.at({ pitch: -dice(0.35, 0.95), roll: dice(-0.5, 0.5) }, () => {
      const [wide, tall] = [dice(0.6, 0.94), dice(0.5, 0.74)];
      const look = looks[(sheet + variant) % looks.length]!;
      slab(b, [-wide / 2, -tall / 2, -0.035], [wide / 2, tall / 2, 0.035], 0, slabLook(look));
      const face = south(0, 0, 0.035);
      if (sheet % 3 === 0) {
        plate(b, face, [0, tall * 0.16], [wide * 0.66, tall * 0.4], 0.06, of('graphiteDeep'));
        patch(b, face, [wide * 0.3, -tall * 0.16], [0.1, 0.04], of('steelLight'), LIFT);
      } else if (sheet % 3 === 1) for (const x of [-0.36, -0.12, 0.12, 0.36]) disc(b, slide(face, x * wide, tall * 0.4), 0.026, 5, of('steelLight'), LIFT);
      else hatchTape(b, face, [0, 0], [wide * 0.8, 0.1]);
    }));
  }
  b.at({ x: -0.2, y: 0.8, z: 0.1, yaw: 0.7, roll: 0.5 }, () => {
    for (const x of [-0.5, 0.5]) slab(b, [x - 0.03, -0.3, -0.03], [x + 0.03, 0.42, 0.03], 0, of('steelLight'));
    for (const y of [-0.1, 0.36]) slab(b, [-0.5, y - 0.025, -0.02], [0.5, y + 0.025, 0.02], 0, of('steelLight'));
    for (const x of [-0.25, 0, 0.25]) slab(b, [x - 0.015, -0.1, -0.015], [x + 0.015, 0.36, 0.015], 0, of('steel'));
  });
  b.at({ x: 0.42, y: 0.62, z: 0.44, yaw: 0.6, pitch: -0.5 }, () => {
    hoop(b, south(0, 0, 0), [0.16, 0.3], 0.18, 10, { face: of('rubber'), outer: of('graphiteDeep'), inner: of('graphite'), back: of('rubber') });
    hoop(b, south(0, 0, 0.1), [0.05, 0.17], 0.03, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  });
  moving([0.12, 0.92, -0.2], both(sway('z', 0.05, 0.7), sway('x', 0.04, 0.46)), (part) => {
    part.at({ yaw: 0.5, pitch: -0.24, roll: 0.16 }, () => {
      cuboid(part, [0, 0, 0], [0.7, 0.2, 0.5], 0.03, AMBER);
      patch(part, south(0, 0.1, 0.25), [0.2, 0], [0.14, 0.08], of('ink'), LIFT);
      patch(part, floor(0, 0.2, 0), [0, 0], [0.4, 0.3], of('graphiteDeep'), LIFT);
    });
  });
});

const scrapPile = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 59 + 1);
  hull(b, lump(dice, [0, 0, 0], [0.44, 0.34, 0.4], 7, [[0, 1], [0.5, 0.72], [1, 0.26]], 0.16), byFacing({ face: of('rustDeep'), top: of('rust'), under: of('rustDeep'), side: of('graphiteDeep') }), [null, of('rust')]);
  for (let sheet = 0; sheet < 5; sheet++) {
    const angle = (sheet / 5) * Math.PI * 2 + dice(-0.3, 0.3);
    b.at({ x: Math.sin(angle) * 0.26, y: dice(0.18, 0.34), z: Math.cos(angle) * 0.24, yaw: angle }, () => b.at({ pitch: -dice(0.4, 0.9), roll: dice(-0.5, 0.5) }, () => {
      const [wide, tall] = [dice(0.26, 0.42), dice(0.26, 0.4)];
      slab(b, [-wide / 2, -tall / 2, -0.02], [wide / 2, tall / 2, 0.02], 0, slabLook([STEEL, RUST, GREY, TEAL][(sheet + variant) % 4]!));
      if (sheet % 2) disc(b, south(0, tall * 0.26, 0.02), 0.03, 5, of('steelLight'), LIFT);
    }));
  }
  b.at({ x: -0.06, y: 0.28, z: 0, yaw: dice(0, 6), roll: 0.46 }, () => pipe(b, [[-0.2, 0, 0], [0.46, 0, 0]], { radius: 0.045, sides: 6, paint: of('steelLight'), caps: of('graphiteDeep') }));
  b.at({ x: 0.1, y: 0.4, z: 0.16, pitch: -0.5, yaw: 0.3 }, () => hoop(b, south(0, 0, 0), [0.06, 0.13], 0.05, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphite'), back: of('steel') }));
});

const lensOn = (b: ModelBuilder, neon: Neon | null): void => {
  barrel(b, [0, 0, 0.2], [0, 0, 0.32], [[0, 0.07, of('graphite')], [1, 0.085, of('graphite')]], { sides: 8, end: of('glass') });
  if (neon) disc(b, south(0, 0, 0.32), 0.04, 6, lit(neon), LIFT);
};

const poleCamera = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.4, 0.12, 0.4], 0.03, GREY);
  hull(b, [ringAt(0, 0.12, 0, 0.08), ringAt(0, 1.96, 0, 0.055)], byFacing(SOFT), [null, of('steel')]);
  hatchTape(b, south(0, 1.3, 0.064), [0, 0], [0.1, 0.16]);
  const box = bolted(b, south(0, 0.84, 0.07), [0, 0], [0.2, 0.28], 0.08, 0.02, DARK);
  script(b, box, 'AC', { y: 0.03, size: 0.08, lift: LIFT }, lit('pink'));
  slab(b, [-0.1, 1.94, -0.06], [0.1, 2.0, 0.14], 0, slabLook(DARK));
  moving([0, 2.08, 0.04], sway('y', 0.55, 0.5), (part) => part.at({ pitch: 0.24 }, () => {
    slab(part, [-0.12, -0.1, -0.26], [0.12, 0.1, 0.2], 0.03, slabLook(ENAMEL));
    patch(part, floor(0, 0.1, -0.14), [0, 0], [0.24, 0.07], of('plum'), LIFT);
    slab(part, [-0.09, 0.07, 0.2], [0.09, 0.1, 0.3], 0, slabLook(DARK));
    lensOn(part, 'pink');
  }));
  moving([0.07, 2.02, 0.12], unlessUsed(blink(2.4)), (part) => glint(part, south(0, 0, 0.02), [0, 0], [0.035, 0.035], 'red'));
});

const tripodCamera = prop((b) => {
  for (const angle of [0.2, 2.3, 4.4]) pipe(b, [[0, 1.0, 0], [Math.sin(angle) * 0.4, 0, Math.cos(angle) * 0.4]], { radius: [0.032, 0.02], sides: 4, paint: of('steel'), caps: of('graphite') });
  cuboid(b, [0, 0.98, 0], [0.2, 0.08, 0.2], 0, DARK);
  b.at({ y: 1.24, pitch: 0.1, yaw: 0.2 }, () => {
    slab(b, [-0.13, -0.18, -0.24], [0.13, 0.16, 0.24], 0.025, slabLook(DARK));
    slab(b, [0.13, -0.1, -0.12], [0.17, 0.08, 0.12], 0, slabLook(STEEL));
    for (const [z, radius] of [[-0.13, 0.14], [0.14, 0.12]] as const) {
      barrel(b, [-0.07, 0.29, z], [0.07, 0.29, z], [[0, radius, of('graphiteLight')], [1, radius, of('graphiteLight')]], { sides: 9, start: of('steel'), end: of('steel') });
      for (const panel of [east(0.07, 0.29, z), west(-0.07, 0.29, z)]) disc(b, panel, radius * 0.34, 6, of('graphiteDeep'), LIFT);
    }
    b.at({ z: 0.04 }, () => lensOn(b, null));
    slab(b, [-0.1, 0.08, 0.34], [0.1, 0.12, 0.46], 0, slabLook(DARK));
    script(b, west(-0.13, -0.02, 0), 'AC', { size: 0.12, lift: LIFT }, of('rose'));
  });
  const dice = diceOf(3);
  for (const [x, y, z, turn] of [[0.2, 0.44, 0.24, 0.4], [-0.24, 0.3, 0.16, 2.4], [0.02, 0.84, -0.1, 4.2]] as const) pipe(b, curve([[x, 0, z], [x * 0.8 + Math.sin(turn) * 0.1, y * 0.6, z * 0.8], [x * 0.4, y, z * 0.4 + Math.cos(turn) * 0.1]], 2), { radius: 0.022, sides: 4, paint: of('plumDeep') });
  crown(b, dice, [0.12, 0.06, 0.14], [0.2, 0.09, 0.18], ['plumLight', 'plum', 'plumDeep'], 6);
});

const watchLog = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.46, 0.08, 0.42], 0.02, DARK);
  hull(b, [ringAt(0, 0.08, 0, 0.09), ringAt(0, 0.86, 0, 0.06)], byFacing(STEEL));
  b.at({ y: 0.9, pitch: 0.42 }, () => {
    slab(b, [-0.4, -0.04, -0.28], [0.4, 0.02, 0.28], 0.015, slabLook(SOFT));
    slab(b, [-0.36, 0.02, -0.24], [0.36, 0.05, 0.24], 0, slabLook(CRIMSON));
    for (const way of [-1, 1]) {
      slab(b, [way > 0 ? 0.01 : -0.33, 0.05, -0.21], [way > 0 ? 0.33 : -0.01, 0.09, 0.21], 0, { front: of('cream'), back: of('cream'), side: of('straw'), top: of('ink') });
      const page = floor(way * 0.17, 0.09, 0);
      for (let line = 0; line < 6; line++) if (way < 0 || line < 3) patch(b, page, [0, 0.15 - line * 0.058], [0.24 - (line % 3) * 0.03, 0.016], of('graphite'), LIFT);
    }
  });
  cable(b, [0.3, 0.82, 0.2], [0.06, 0.36, 0.06], 0.24, 0.016, of('hazard'), 6);
  glint(b, south(0, 0.5, 0.078), [0, 0], [0.05, 0.05], 'red');
  moving([0.12, 1.02, 0.02], drift('x', 0.004, 9), (part) => part.at({ pitch: 0.42 }, () => glint(part, floor(0.06, 0, 0), [0, 0], [0.12, 0.016], 'dimCyan')));
});

const chalked = (title: string, columns: readonly [string, string] | null): PropDesign => prop((b) => {
  for (const x of [-0.44, 0.44]) {
    slab(b, [x - 0.03, 0, -0.26], [x + 0.03, 0.05, 0.26], 0, slabLook(DARK));
    slab(b, [x - 0.03, 0.05, -0.03], [x + 0.03, 1.7, 0.03], 0, slabLook(STEEL));
  }
  slab(b, [-0.44, 0.5, -0.03], [0.44, 1.62, 0.03], 0, slabLook(DARK));
  const face = south(0, 1.06, 0.03);
  patch(b, face, [0, 0], [0.8, 1.04], of('tealDeep'), LIFT);
  script(b, face, title, { y: 0.42, size: fitted(title, 0.66, 0.1), lift: LIFT * 2 }, of('hazard'));
  const dice = diceOf(41);
  if (columns) {
    for (const [index, heading] of columns.entries()) script(b, face, heading, { x: index ? 0.2 : -0.2, y: 0.26, size: 0.1, lift: LIFT * 2 }, of('ink'));
    patch(b, face, [0, -0.1], [0.014, 0.8], of('ink'), LIFT * 2);
    patch(b, face, [0.2, -0.16], [0.32, 0.5], of('teal'), LIFT * 2);
    for (let tally = 0; tally < 6; tally++) {
      const [x, y] = [-0.33 + (tally % 3) * 0.125, tally > 2 ? -0.24 : 0.08];
      for (let stroke = 0; stroke < 4; stroke++) patch(b, face, [x + stroke * 0.022 - 0.02, y], [0.01, 0.13], of('ink'), LIFT * 2);
      ribbon(b, face, [[x - 0.035, y - 0.05], [x + 0.062, y + 0.05]], 0.012, of('ink'), { lift: LIFT * 3 });
    }
  } else for (const x of [-0.2, 0.18]) for (let row = 0; row < 10; row++) {
    const wide = dice(0.18, 0.3);
    patch(b, face, [x - 0.15 + wide / 2, 0.3 - row * 0.075], [wide, 0.018], of('ink'), LIFT * 2);
  }
  slab(b, [-0.4, 0.46, 0.03], [0.4, 0.5, 0.13], 0, slabLook(STEEL));
  for (const [x, hue] of [[-0.2, 'ink'], [0.1, 'hazard']] as const) slab(b, [x - 0.04, 0.5, 0.06], [x + 0.04, 0.525, 0.085], 0, of(hue));
  patch(b, north(0, 1.06, -0.03), [0, 0], [0.8, 1.04], of('graphiteLight'), LIFT);
});

const rangeTarget = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.5, 0.08, 0.4], 0.02, DARK);
  pipe(b, [[0, 0.08, 0], [0, 0.6, 0]], { radius: 0.05, sides: 6, paint: of('steel') });
  moving([0, 0.56, 0], sway('x', 0.035, 1.8), (part) => {
    slab(part, [-0.36, 0, -0.03], [0.36, 1.3, 0.03], 0.012, slabLook(ENAMEL));
    slab(part, [-0.03, -0.04, -0.05], [0.03, 1.2, -0.03], 0, slabLook(STEEL));
    const face = south(0, 0.62, 0.03);
    const figure: Outline = [[-0.27, -0.56], [0.27, -0.56], [0.27, 0.08], [0.2, 0.2], [0.1, 0.24], [0.14, 0.34], [0.12, 0.48], [0.04, 0.55], [-0.04, 0.55], [-0.12, 0.48], [-0.14, 0.34], [-0.1, 0.24], [-0.2, 0.2], [-0.27, 0.08]];
    decal(part, face, [figure[0]!, figure[1]!, figure[2]!, figure[3]!, figure[12]!, figure[13]!], of('graphite'), LIFT);
    decal(part, face, [figure[3]!, figure[4]!, figure[11]!, figure[12]!], of('graphite'), LIFT);
    decal(part, face, [figure[4]!, figure[5]!, figure[6]!, figure[7]!, figure[8]!, figure[9]!, figure[10]!, figure[11]!], of('graphite'), LIFT);
    hoop(part, slide(face, 0, -0.14), [0.15, 0.19], LIFT * 2, 12, { face: of('hazard') });
    hoop(part, slide(face, 0, -0.14), [0.05, 0.08], LIFT * 2, 9, { face: of('hazard') });
    const dice = diceOf(8);
    for (let hole = 0; hole < 9; hole++) disc(part, slide(face, dice(-0.16, 0.16), dice(-0.32, 0.38)), dice(0.018, 0.034), 5, of('ink'), LIFT * 3);
  });
});

const hullNameplate = prop((b) => {
  const dice = diceOf(6);
  const torn: Outline = [[-0.5, 0], [0.5, 0], [0.5, 0.9], [0.4, 1.36], [0.2, 1.5], [0.02, 1.42], [-0.2, 1.62], [-0.44, 1.5]];
  moulded(b, torn, -0.2, -0.04, 0, RUST, [of('rustDeep'), of('rust')]);
  for (const x of [-0.36, 0, 0.36]) slab(b, [x - 0.04, 0, -0.44], [x + 0.04, 1.2 + dice(-0.1, 0.1), -0.2], 0, slabLook(DARK));
  const plaque = bolted(b, south(0, 0.76, -0.04), [0, 0], [0.88, 0.9], 0.05, 0.03, { face: of('ochre'), top: of('straw'), under: of('hazardDeep'), side: of('hazardDeep') });
  outlined(b, plaque, [0, 0], [0.76, 0.78], 0.06, 0.02, of('hazardDeep'));
  script(b, plaque, 'MERIDIAN', { y: 0.16, size: fitted('MERIDIAN', 0.64, 0.16), lift: LIFT }, of('barkDeep'));
  hoop(b, slide(plaque, 0, -0.04), [0.06, 0.08], LIFT, 10, { face: of('barkDeep') });
  patch(b, slide(plaque, 0, -0.04), [0, 0], [0.02, 0.18], of('barkDeep'), LIFT);
  script(b, plaque, '12000 SOULS', { y: -0.24, size: fitted('12000 SOULS', 0.6, 0.08), lift: LIFT }, of('barkDeep'));
  for (const x of [-0.39, 0.39]) for (const y of [-0.4, 0.4]) disc(b, slide(plaque, x, y), 0.032, 6, of('steelLight'), LIFT);
});

const shiftRecorder = prop((b, moving) => {
  slab(b, [-0.42, 0, -0.32], [0.42, 0.24, 0.32], 0.03, slabLook(DARK));
  const deck = floor(0, 0.24, 0);
  plate(b, deck, [0, 0.0], [0.76, 0.56], 0.04, of('graphiteLight'));
  slab(b, [-0.36, 0.24, 0.16], [0.36, 0.28, 0.28], 0, slabLook(SOFT));
  const strip = floor(0, 0.28, 0.22);
  for (const [index, hue] of (['enamelDeep', 'enamelDeep', 'crimson', 'enamelDeep'] as const).entries()) patch(b, strip, [-0.27 + index * 0.1, 0], [0.075, 0.07], of(hue), LIFT);
  patch(b, strip, [0.22, 0], [0.22, 0.08], of('glass'), LIFT);
  script(b, slide(strip, 0.22, 0), '366', { size: 0.055, lift: LIFT * 2 }, lit('amber'));
  slab(b, [-0.05, 0.24, 0.05], [0.05, 0.29, 0.12], 0, slabLook(STEEL));
  ribbon(b, deck, [[-0.3, -0.06], [-0.04, -0.09], [0.04, -0.09], [0.3, -0.06]], 0.016, of('barkDeep'), { lift: LIFT * 3 });
  for (const x of [-0.19, 0.19]) moving([x, 0.26, -0.07], spin(1.1), (part) => {
    barrel(part, [0, 0, 0], [0, 0.035, 0], [[0, 0.15, of('steelLight')], [1, 0.15, of('steelLight')]], { sides: 12, end: of('steel') });
    for (const angle of [0, 2.09, 4.19]) disc(part, floor(Math.cos(angle) * 0.085, 0.035, Math.sin(angle) * 0.085), 0.034, 6, of('graphiteDeep'), LIFT);
    disc(part, floor(0, 0.035, 0), 0.025, 6, of('ink'), LIFT);
  });
  moving([0.37, 0.29, 0.22], blink(1.5, 0, -0.4), (part) => glint(part, floor(-0.02, 0, 0), [0, 0], [0.04, 0.04], 'red'));
});

const deadBillboard = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.62, 0.14, 0.42], 0.04, DARK);
  moulded(b, [[-0.13, 0.14], [0.13, 0.14], [0.08, 0.98], [-0.08, 0.98]], -0.08, 0.08, 0.02, SOFT);
  hatchTape(b, south(0, 0.64, 0.08), [0, 0], [0.14, 0.12]);
  slab(b, [-0.62, 0.98, -0.1], [0.62, 2.66, 0.1], 0.03, slabLook(DARK));
  const face = south(0, 1.82, 0.1);
  patch(b, face, [0, 0], [1.08, 1.52], of('glass'), LIFT);
  decal(b, face, [[-0.5, 0.3], [-0.16, 0.7], [0.02, 0.7], [-0.5, 0.08]], of('sheen'), LIFT * 2);
  ribbon(b, face, [[0.5, 0.52], [0.24, 0.34], [0.32, 0.1], [0.06, -0.1], [0.14, -0.4]], 0.016, of('graphiteLight'), { lift: LIFT * 2 });
  ribbon(b, face, [[0.24, 0.34], [0.0, 0.4]], 0.014, of('graphiteLight'), { lift: LIFT * 2 });
  slab(b, [0.2, 1.06, 0.1], [0.5, 1.36, 0.16], 0, slabLook(SOFT));
  moving([0.35, 1.21, 0.16], unlessUsed(), (part) => {
    patch(part, south(0, 0, 0), [0, 0], [0.22, 0.22], of('graphiteDeep'), LIFT);
    for (const [x, y, hue] of [[-0.05, 0.05, 'crimson'], [0.03, 0, 'hazard'], [0.06, -0.06, 'steelLight']] as const) pipe(part, curve([[x, y, 0.01], [x + 0.05, y - 0.08, 0.08], [x + 0.1, y - 0.2, 0.05]], 2), { radius: 0.01, sides: 3, paint: of(hue) });
  });
  moving([0, 1.82, 0.1], onceUsed(blink(17, 0, -0.97)), (part) => {
    const lively = south(0, 0, 0);
    patch(part, lively, [0, 0], [1.08, 1.52], lit('night'), LIFT * 3);
    hoop(part, slide(lively, 0, 0.18), [0.2, 0.27], LIFT * 4, 12, { face: lit('amber') });
    script(part, slide(lively, 0, -0.32), 'BRIGHT', { size: fitted('BRIGHT', 0.86, 0.2), lift: LIFT * 4 }, lit('pink'));
    patch(part, lively, [0, -0.56], [0.7, 0.05], lit('cyan'), LIFT * 4);
  });
  for (const x of [-0.4, 0, 0.4]) slab(b, [x - 0.02, 2.66, 0.0], [x + 0.02, 2.72, 0.24], 0, of('steel'));
});

const allotmentBed = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 27 + 11);
  for (const z of [-0.38, 0.38]) slab(b, [-0.95, 0, z - 0.04], [0.95, 0.26, z + 0.04], 0, slabLook(STEEL));
  for (const x of [-0.93, 0.93]) slab(b, [x - 0.04, 0, -0.36], [x + 0.04, 0.26, 0.36], 0, slabLook(STEEL));
  slab(b, [-0.9, 0.0, -0.35], [0.9, 0.2, 0.35], 0, { top: of('barkDeep'), front: null, back: null, side: null });
  glint(b, south(0.7, 0.13, 0.42), [0, 0], [0.24, 0.03], 'green');
  for (let index = 0; index < 5; index++) {
    const [x, z] = [-0.72 + index * 0.17 + dice(-0.02, 0.02), index % 2 ? 0.16 : -0.15];
    crown(b, dice, [x, 0.27, z], [0.13, 0.1, 0.13], ['leafLight', 'leafLight', 'leaf'], 6);
    crown(b, dice, [x, 0.34, z], [0.07, 0.06, 0.07], ['straw', 'leafLight', 'leaf'], 5);
  }
  for (const x of [0.16, 0.36]) {
    pipe(b, [[x, 0.18, -0.2], [x, 0.78, -0.02], [x, 0.18, 0.18]], { radius: 0.014, sides: 3, paint: of('steelLight') });
    crown(b, dice, [x, 0.48, -0.1], [0.07, 0.2, 0.07], OAK, 5);
    crown(b, dice, [x, 0.44, 0.1], [0.07, 0.18, 0.07], OAK, 5);
  }
  for (const [x, z, tall] of [[0.62, -0.14, 0.4], [0.76, 0.12, 0.32], [0.58, 0.18, 0.26]] as const) {
    pipe(b, [[x, 0.18, z], [x + 0.03, 0.18 + tall * 0.7, z]], { radius: 0.02, sides: 4, paint: of('plumDeep') });
    crown(b, dice, [x + 0.03, 0.2 + tall * 0.86, z], [0.1, 0.09, 0.1], ['rose', 'plumLight', 'plum'], 5);
    glint(b, floor(x + 0.03, 0.2 + tall * 0.86 + 0.085, z), [0, 0], [0.03, 0.03], 'violet');
  }
});

export const SITES = {
  containmentCell, secureCell, blastFrameLeft: blastFrame(1), blastFrameRight: blastFrame(-1), classPlacard, warningSign, sentryTower: watchtower(false), rangeTower: watchtower(true), jerseyBarrier, razorWire, sirenBeacon, deconTent, containmentCrate, cordonPost, cargoContainer, barricade, cordonGate, gateLeaf, supplyCrate, sluiceValve, lockGate, dredgeWinch, eelTrap, reedBed,
  anomalyTrace: smear('cyan', 'dimCyan'), scrapHeap, scrapPile, poleCamera, tripodCamera, watchLog, chalkBoard: chalked('INTAKE 41', null), returnsBoard: chalked('RETURNS', ['OUT', 'BACK']), rangeTarget, hullNameplate, shiftRecorder, deadBillboard, allotmentBed,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
