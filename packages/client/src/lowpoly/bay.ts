import { ModelBuilder, type Point } from './builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, plate, plateLook, ribbon, slab, slabLook, type Finish, type Outline, type Panel } from './hardware.ts';
import type { ModelData } from './model.ts';
import {
  AMBER, bolted, cable, CRIMSON, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, of, outlined, pane, quarter, ringAt, run, screen, skin, slide, SOFT, south, STEEL, under, west,
  type Pair,
} from './scenery.ts';
import { mark, script } from './signage.ts';

const built = (build: (b: ModelBuilder) => void) => (): ModelData => {
  const b = new ModelBuilder();
  build(b);
  return b.build();
};

const CLEAN: Finish = { ...ENAMEL, face: skin('enamel', 'enamelLight', 0.98) };
const WALL = 3.5;

function wallFrame(b: ModelBuilder): void {
  slab(b, [-1, 0, -0.32], [1, WALL, 0], 0, { front: of('graphite'), back: of('graphiteDeep'), side: of('graphite'), top: of('graphiteLight') });
  slab(b, [-1, 0, 0], [1, 0.36, 0.16], 0.03, slabLook(DARK, { side: null }));
  glint(b, south(0, 0.27, 0.16), [0, 0], [1.96, 0.03], 'amber');
  slab(b, [-1, 2.92, 0], [1, 2.98, 0.42], 0, { front: of('steel'), bottom: of('graphiteLight'), top: of('graphiteDeep') });
  slab(b, [-1, 2.98, 0.38], [1, 3.12, 0.42], 0, { front: of('steel'), back: of('graphite'), top: of('steelLight') });
  for (const [z, y, radius, hue] of [[0.09, 3.06, 0.065, 'hazard'], [0.2, 3.05, 0.05, 'steelLight'], [0.3, 3.05, 0.05, 'rubber']] as const) pipe(b, [[-1, y, z], [1, y, z]], { radius, sides: 5, paint: of(hue) });
  for (const x of [-0.62, 0.62]) cuboid(b, [x, 2.86, 0.21], [0.08, 0.3, 0.44], 0.01, DARK);
  patch(b, under(0, 2.92, 0.3), [0, 0], [1.6, 0.08], lit('cold'), LIFT);
  slab(b, [-1, WALL - 0.16, 0], [1, WALL, 0.12], 0.03, slabLook(SOFT, { side: null }));
}

const lowerPanel = (b: ModelBuilder, x: number): Panel => bolted(b, south(x, 0.97, 0), [0, 0], [0.95, 1.16], 0.07, 0.03, CLEAN);
const upperPanel = (b: ModelBuilder, x: number): Panel => bolted(b, south(x, 2.3, 0), [0, 0], [0.95, 0.94], 0.07, 0.03, CLEAN);
const band = (b: ModelBuilder): Panel => bolted(b, south(0, 1.69, 0), [0, 0], [1.98, 0.24], 0.09, 0.025, AMBER);

export const wallPlain = built((b) => {
  wallFrame(b);
  for (const x of [-0.5, 0.5]) {
    lowerPanel(b, x);
    upperPanel(b, x);
  }
  script(b, band(b), 'W1 - B2', { x: -0.45, size: 0.12, lift: LIFT }, of('graphiteDeep'));
});

export const wallService = built((b) => {
  wallFrame(b);
  lowerPanel(b, -0.5);
  upperPanel(b, 0.5);
  const grille = bolted(b, south(-0.5, 2.3, 0), [0, 0], [0.95, 0.94], 0.05, 0.03, DARK);
  louvres(b, grille, [0, 0], [0.78, 0.74], 6, of('graphiteLight'), LIFT);
  band(b);
  const cabinet = bolted(b, south(0.5, 1.0, 0), [0, 0], [0.8, 1.06], 0.26, 0.05, GREY);
  const door = bolted(b, cabinet, [-0.08, 0], [0.54, 0.9], 0.03, 0.02, SOFT);
  mark(b, door, 'bolt', { y: 0.16, size: 0.28, weight: 0.05, lift: LIFT }, of('hazard'));
  louvres(b, door, [0, -0.24], [0.36, 0.2], 4, of('graphiteDeep'), LIFT);
  for (const [y, neon] of [[0.36, 'green'], [0.26, 'green'], [0.16, 'amber'], [0.06, 'red']] as const) glint(b, cabinet, [0.29, y], [0.07, 0.05], neon);
  run(b, [[0.7, 1.5, 0.13], [0.7, 2.6, 0.13], [0.7, 2.95, 0.13]], 0.05, 'steel', 'graphiteLight');
  run(b, [[0.56, 1.5, 0.12], [0.56, 2.2, 0.12], [0.56, 2.95, 0.12]], 0.035, 'hazard');
});

export const wallWindow = built((b) => {
  wallFrame(b);
  for (const x of [-0.5, 0.5]) lowerPanel(b, x);
  band(b);
  const frame = bolted(b, south(0, 2.32, 0), [0, 0], [1.94, 1.0], 0.16, 0.06, DARK);
  patch(b, frame, [0, 0], [1.7, 0.76], lit('dimCyan'), LIFT);
  patch(b, frame, [0, -0.3], [1.7, 0.16], of('glass'), LIFT * 2);
  for (const [x, tall] of [[-0.42, 0.46], [0.36, 0.52]] as const) {
    decal(b, frame, [[x - 0.17, -0.38], [x + 0.17, -0.38], [x + 0.14, tall - 0.54], [x - 0.14, tall - 0.54]], of('glass'), LIFT * 3);
    decal(b, frame, chamfered([x, tall - 0.42], [0.16, 0.19], 0.05), of('glass'), LIFT * 3);
  }
  glint(b, frame, [-0.04, 0.1], [0.24, 0.14], 'cyan', LIFT * 2);
  patch(b, frame, [0.02, 0], [0.05, 0.8], of('graphite'), LIFT * 4);
});

export const wallNotice = built((b) => {
  wallFrame(b);
  for (const x of [-0.5, 0.5]) lowerPanel(b, x);
  upperPanel(b, -0.5);
  upperPanel(b, 0.5);
  band(b);
  script(b, south(-0.5, 2.3, 0.07), 'C7', { size: 0.56, weight: 0.1, lift: LIFT }, of('graphite'));
  const notice = bolted(b, south(0.5, 2.3, 0.07), [0, 0], [0.8, 0.6], 0.04, 0.015, { face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: of('hazardDeep') });
  patch(b, notice, [0, 0.19], [0.74, 0.15], of('graphiteDeep'), LIFT);
  script(b, notice, 'DO NOT', { y: 0.19, size: 0.1, lift: LIFT * 2 }, of('hazard'));
  script(b, notice, 'ANSWER', { y: 0.0, size: 0.14, lift: LIFT }, of('graphiteDeep'));
  script(b, notice, 'IT', { y: -0.19, size: 0.14, lift: LIFT }, of('graphiteDeep'));
  const horn = panelAt([0, 2.72, 0.02], [0, -0.2, 1]);
  barrel(b, horn.centre, [0, 2.68, 0.24], [[0, 0.05, of('graphite')], [0.4, 0.06, of('graphiteLight')], [1, 0.13, of('graphiteLight')]], { sides: 8, end: of('graphiteDeep') });
});

export const lockers = built((b) => {
  wallFrame(b);
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 2; column++) {
      const number = row * 2 + column + 1;
      const face = bolted(b, south(-0.5 + column, 0.79 + row * 0.8, 0), [0, 0], [0.96, 0.76], number === 4 ? 0.04 : 0.14, 0.04, number === 4 ? DARK : CLEAN);
      if (number === 4) {
        patch(b, face, [0, 0], [0.76, 0.56], lit('dimCyan'), LIFT);
        for (const y of [-0.16, 0.06]) patch(b, face, [0, y], [0.76, 0.04], of('glass'), LIFT * 2);
        glint(b, face, [0, 0.25], [0.7, 0.03], 'cold', LIFT * 2);
        continue;
      }
      script(b, face, `0${number}`, { x: -0.24, y: 0.17, size: 0.17, lift: LIFT }, of('graphite'));
      const handle = bolted(b, face, [0.24, -0.02], [0.1, 0.34], 0.06, 0.02, DARK);
      glint(b, handle, [0, 0.11], [0.05, 0.04], number === 5 ? 'red' : 'green');
      patch(b, face, [-0.14, -0.2], [0.42, 0.1], of('ink'), LIFT);
      patch(b, face, [-0.24, -0.2], [0.16, 0.04], of(number === 5 ? 'crimson' : 'graphite'), LIFT * 2);
    }
  }
});

export const wallEdge = built((b) => {
  slab(b, [-1, 0, -0.16], [1, 0.26, 0.16], 0.04, slabLook(DARK, { side: of('graphite') }));
  hatchTape(b, floor(0, 0.26, 0), [0, 0], [1.9, 0.14]);
  glint(b, south(0, 0.1, 0.16), [0, 0], [1.8, 0.03], 'amber');
});

export const pillar = built((b) => {
  hull(b, [ringAt(0, 0, 0, 0.34, 0.12), ringAt(0, 0.44, 0, 0.34, 0.12), ringAt(0, 0.52, 0, 0.27, 0.1), ringAt(0, 3.2, 0, 0.27, 0.1), ringAt(0, 3.3, 0, 0.34, 0.12), ringAt(0, 3.7, 0, 0.34, 0.12)], byFacing(DARK), [null, of('graphiteLight')]);
  for (const panel of [south(0, 1.9, 0.27), east(0.27, 1.9, 0)]) {
    glint(b, panel, [0, 0], [0.1, 1.9], 'red');
    outlined(b, panel, [0, 0], [0.24, 2.04], 0.05, 0.03, of('steel'));
  }
  for (const panel of [south(0, 0.22, 0.34), east(0.34, 0.22, 0)]) hatchTape(b, panel, [0, 0], [0.42, 0.2]);
});

const LEAF: Finish = { face: skin('enamel', 'enamel', 0.6), top: of('enamelLight'), under: of('enamelDark'), side: of('graphite') };

export const blastDoor = built((b) => {
  slab(b, [-2.5, 0, -0.4], [2.5, 3.3, 0.02], 0, { front: of('graphiteDeep'), back: of('graphiteDeep'), side: of('graphite') });
  for (const side of [-1, 1]) {
    cuboid(b, [side * 2.1, 0, 0.1], [0.82, 3.24, 1.0], 0.09, DARK);
    const jamb = south(side * 2.1, 1.72, 0.6);
    hatchTape(b, quarter(jamb), [0, 0], [2.5, 0.2]);
    cuboid(b, [side * 2.1, 0, 0.62], [0.96, 0.4, 0.26], 0.05, AMBER);
    for (const y of [0.72, 2.3]) {
      barrel(b, [side * 1.26, y, 0.32], [side * 1.78, y, 0.32], [[0, 0.09, of('steelLight')], [0.45, 0.09, of('steelLight')], [0.5, 0.13, of('hazard')], [0.75, 0.13, of('hazard')], [0.8, 0.1, of('steel')], [1, 0.1, of('steel')]], { sides: 8, start: of('steelLight') });
      cuboid(b, [side * 1.3, y - 0.17, 0.26], [0.2, 0.34, 0.22], 0.03, SOFT);
    }
  }
  moulded(b, [[-2.62, 3.14], [2.62, 3.14], [2.62, 3.7], [2.2, 4.24], [-2.2, 4.24], [-2.62, 3.7]], -0.4, 0.62, 0.09, DARK);
  const leaves: readonly Outline[] = [
    [[-1.7, 0.04], [0.29, 0.04], [0.29, 1.12], [-1.7, 1.12]],
    [[-1.7, 1.14], [0.29, 1.14], [-0.25, 1.68], [-1.7, 1.68]],
    [[-1.7, 1.7], [-0.27, 1.7], [-0.27, 3.12], [-1.7, 3.12]],
    [[0.35, 0.04], [1.7, 0.04], [1.7, 1.12], [0.35, 1.12]],
    [[0.35, 1.14], [1.7, 1.14], [1.7, 1.68], [-0.19, 1.68]],
    [[-0.21, 1.7], [1.7, 1.7], [1.7, 3.12], [-0.21, 3.12]],
  ];
  for (const outline of leaves) plate(b, { outline: outline.map(([x, y]): Point => [x, y, 0.02]), lift: [0, 0, 0.2], bevel: 0.05 }, plateLook(LEAF));
  ribbon(b, south(0, 0, 0.03), [[0.32, 0.04], [0.32, 1.14], [-0.24, 1.69], [-0.24, 3.12]], 0.06, lit('red'), { lift: LIFT });
  const face = south(0, 0, 0.22);
  script(b, face, 'W', { x: -0.98, y: 2.42, size: 0.86, weight: 0.17, lift: LIFT }, of('graphite'));
  script(b, face, '1', { x: 0.66, y: 2.42, size: 0.86, weight: 0.17, lift: LIFT }, of('graphite'));
  hatchTape(b, slide(face, -0.7, 0.24), [0, 0], [1.8, 0.24]);
  hatchTape(b, slide(face, 1.02, 0.24), [0, 0], [1.2, 0.24]);
  const hub = south(0.03, 1.42, 0.22);
  hoop(b, hub, [0.27, 0.46], 0.16, 8, { face: of('steel'), outer: of('graphiteLight'), inner: of('graphiteDeep') });
  disc(b, hub, 0.27, 8, of('glass'), 0.05);
  hoop(b, slide(hub, 0, 0, 0.05), [0.15, 0.2], LIFT, 8, { face: lit('red') });
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = Math.PI / 8 + (spoke / 4) * Math.PI * 2;
    b.at({ x: hub.centre[0] + Math.cos(angle) * 0.46, y: hub.centre[1] + Math.sin(angle) * 0.46, z: 0.3, roll: angle }, () => cuboid(b, [0, -0.07, 0], [0.22, 0.14, 0.16], 0.03, AMBER));
  }
  const board = bolted(b, south(0, 3.68, 0.62), [0, 0], [1.9, 0.62], 0.1, 0.04, SOFT);
  patch(b, board, [0, 0], [1.74, 0.48], of('glass'), LIFT);
  script(b, board, 'LOCKED', { size: 0.26, weight: 0.045, lift: LIFT * 2 }, lit('red'));
  for (const side of [-1, 1]) {
    for (const x of [0, 0.24]) glint(b, south(side * (1.34 + x), 3.68, 0.62), [0, 0], [0.11, 0.62], 'red');
    cuboid(b, [side * 1.9, 4.22, 0.1], [0.34, 0.1, 0.34], 0.03, SOFT);
    barrel(b, [side * 1.9, 4.32, 0.1], [side * 1.9, 4.58, 0.1], [[0, 0.13, lit('red')], [0.75, 0.13, lit('red')], [1, 0.07, lit('red')]], { sides: 8, end: lit('red') });
    run(b, [[side * 1.1, 4.2, -0.1], [side * 1.1, 4.9, -0.1]], 0.12, 'steel');
    run(b, [[side * 0.7, 4.2, -0.1], [side * 0.7, 4.9, -0.1]], 0.07, 'hazard');
  }
  const pad = bolted(b, south(2.1, 1.3, 0.6), [0, 0], [0.42, 0.62], 0.12, 0.04, SOFT);
  screen(b, slide(pad, 0, 0.12), [0.3, 0.26], 'cyan', 7);
  glint(b, pad, [0, -0.17], [0.24, 0.12], 'green');
});

const FRAGMENTS: readonly { readonly at: Point; readonly size: number; readonly turn: number }[] = [
  { at: [0.56, 1.36, 0.2], size: 0.15, turn: 0.4 },
  { at: [-0.6, 1.72, 0.1], size: 0.18, turn: 1.1 },
  { at: [0.46, 2.5, -0.2], size: 0.13, turn: 2.0 },
  { at: [-0.42, 2.66, 0.26], size: 0.11, turn: 0.8 },
  { at: [-0.34, 1.14, -0.4], size: 0.12, turn: 2.6 },
  { at: [0.64, 1.98, 0.3], size: 0.1, turn: 1.7 },
];

function splinter(b: ModelBuilder): void {
  const ring = (y: number, radius: number, turn: number, x: number, z: number): Point[] => Array.from({ length: 5 }, (_, corner): Point => [x + Math.cos(turn + (corner / 5) * Math.PI * 2) * radius, y, z + Math.sin(turn + (corner / 5) * Math.PI * 2) * radius * 0.75]);
  const rings = [ring(0.98, 0.03, 0.2, 0.05, 0), ring(1.5, 0.4, 0.3, -0.05, 0.02), ring(2.05, 0.31, 0.55, 0.08, -0.04), ring(2.52, 0.17, 0.85, -0.02, 0.02), ring(3.0, 0.02, 1.1, 0.1, 0)];
  hull(b, rings, (facing, band) => {
    const lean = facing[0] * 0.8 + facing[2] * 0.5 + (band % 2 === 0 ? 0.2 : -0.1);
    return lean > 0.62 ? lit('dimViolet') : lean > 0.1 ? of('plumDeep') : lean > -0.5 ? of('glass') : lit('dimPink');
  });
  const vein = (points: readonly Point[]): void => pipe(b, points, { radius: 0.018, sides: 3, paint: lit('pink') });
  vein([[0.05, 1.0, 0.03], [0.04, 1.28, 0.23], [0.14, 1.52, 0.32], [0.04, 1.8, 0.29], [0.16, 2.08, 0.22], [0.02, 2.4, 0.18], [0.1, 2.96, 0.02]]);
  vein([[0.14, 1.52, 0.32], [0.32, 1.66, 0.16], [0.3, 1.94, 0.1]]);
  for (const { at, size, turn } of FRAGMENTS) {
    const gem = (y: number, radius: number): Point[] => Array.from({ length: 4 }, (_, corner): Point => [at[0] + Math.cos(turn + (corner / 4) * Math.PI * 2) * radius, at[1] + y, at[2] + Math.sin(turn + (corner / 4) * Math.PI * 2) * radius]);
    hull(b, [gem(-size, 0.004), gem(size * 0.2, size * 0.55), gem(size * 1.2, 0.004)], (facing) => (facing[0] > 0.2 ? lit('dimViolet') : of('glass')));
  }
  for (const [x, y, wide, z] of [[-0.24, 1.6, 0.6, 0.42], [0.28, 2.0, 0.46, 0.38], [-0.1, 2.36, 0.62, 0.34], [0.2, 1.24, 0.36, 0.36]] as const) glint(b, south(x, y, z), [0, 0], [wide, 0.028], 'pink', 0);
}

export const vessel = built((b) => {
  barrel(b, [0, 0, 0], [0, 0.66, 0], [[0, 1.72, of('graphite')], [0.12, 1.72, skin('stripes', 'white', 1)], [0.38, 1.72, of('graphiteLight')], [0.46, 1.54, of('graphite')], [0.66, 1.5, lit('violet')], [0.72, 1.5, of('graphite')], [0.84, 1.42, of('steel')], [1, 1.2, of('steel')]], { sides: 12, end: of('graphiteDeep'), flat: true, turn: Math.PI / 12 });
  disc(b, floor(0, 0.66, 0), 0.86, 12, lit('violet'), LIFT);
  hoop(b, floor(0, 0.66, 0), [0.4, 0.56], LIFT * 2, 12, { face: of('graphiteDeep') });
  splinter(b);
  barrel(b, [0, 0.66, 0], [0, 3.3, 0], [[0, 1.08, pane('tint', 0.11)], [1, 1.08, pane('tint', 0.11)]], { sides: 12, flat: true, turn: Math.PI / 12 });
  for (let rib = 0; rib < 4; rib++) {
    b.at({ yaw: Math.PI / 4 + (rib / 4) * Math.PI * 2 }, () => {
      cuboid(b, [0, 0.6, 1.15], [0.12, 2.76, 0.14], 0.03, SOFT);
      for (const y of [0.62, 3.04]) cuboid(b, [0, y, 1.17], [0.26, 0.26, 0.24], 0.05, AMBER);
    });
  }
  disc(b, under(0, 3.3, 0), 0.9, 12, lit('violet'), 0);
  barrel(b, [0, 3.3, 0], [0, 3.86, 0], [[0, 1.16, of('graphiteLight')], [0.22, 1.24, of('graphite')], [0.5, 1.24, of('hazard')], [0.64, 1.24, of('graphite')], [0.78, 1.0, of('graphiteLight')], [1, 0.6, of('graphiteLight')]], { sides: 12, start: null, end: of('graphiteDeep'), flat: true, turn: Math.PI / 12 });
  barrel(b, [0, 3.86, 0], [0, 4.4, 0], [[0, 0.36, of('steel')], [0.4, 0.36, of('graphite')], [0.5, 0.26, of('steel')], [1, 0.26, of('steel')]], { sides: 8, flat: true, end: of('graphiteDeep') });
  for (let hose = 0; hose < 3; hose++) {
    const angle = Math.PI + 0.3 + hose * 0.5;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    pipe(b, curve([[x * 0.7, 3.72, z * 0.7], [x * 1.2, 4.0, z * 1.2], [x * 1.56, 3.1, z * 1.56], [x * 1.5, 1.5, z * 1.5], [x * 1.62, 0.4, z * 1.62]], 2), { radius: 0.055, sides: 5, paint: of(hose === 1 ? 'hazard' : 'rubber') });
  }
  for (const yaw of [-0.52, 0.52]) {
    b.at({ yaw }, () => {
      const box = bolted(b, panelAt([0, 0.52, 1.44], [0, 0.5, 1]), [0, 0], [0.62, 0.34], 0.14, 0.04, DARK);
      screen(b, box, [0.5, 0.24], yaw < 0 ? 'cyan' : 'red', yaw < 0 ? 3 : 8);
    });
  }
  const tag = bolted(b, south(0, 0.3, 1.66), [0, 0], [0.62, 0.36], 0.05, 0.02, ENAMEL);
  script(b, tag, 'C7', { size: 0.22, lift: LIFT }, of('graphite'));
});

export const fieldPylon = built((b) => {
  cuboid(b, [0, 0, 0], [0.74, 0.14, 0.9], 0.05, DARK);
  cuboid(b, [0, 0.14, -0.06], [0.46, 0.3, 0.56], 0.06, AMBER);
  for (const x of [-0.14, 0.14]) cuboid(b, [x, 0.44, -0.12], [0.11, 1.72, 0.2], 0.03, SOFT);
  cuboid(b, [0, 0.5, -0.12], [0.16, 1.5, 0.1], 0, DARK);
  for (const y of [0.9, 1.5]) cuboid(b, [0, y, -0.12], [0.46, 0.09, 0.28], 0.02, DARK);
  glint(b, south(0, 1.2, -0.068), [0, 0], [0.07, 0.44], 'violet');
  const box = bolted(b, east(0.195, 1.2, -0.12), [0, 0], [0.24, 0.4], 0.1, 0.03, DARK);
  for (const [y, neon] of [[0.1, 'green'], [0, 'green'], [-0.1, 'amber']] as const) glint(b, box, [0, y], [0.1, 0.05], neon);
  b.at({ y: 2.12, z: -0.1, pitch: 0.24 }, () => {
    cuboid(b, [0, -0.17, -0.1], [0.42, 0.34, 0.6], 0.06, SOFT);
    glint(b, east(0.21, 0, -0.1), [0, 0], [0.4, 0.05], 'violet');
    glint(b, west(-0.21, 0, -0.1), [0, 0], [0.4, 0.05], 'violet');
    barrel(b, [0, 0, 0.2], [0, 0, 0.86], [[0, 0.1, of('graphite')], [0.08, 0.17, of('enamelLight')], [0.2, 0.17, of('graphite')], [0.21, 0.09, of('graphite')], [0.3, 0.15, of('enamelLight')], [0.42, 0.15, of('graphite')], [0.43, 0.08, of('graphite')], [0.52, 0.13, of('enamelLight')], [0.64, 0.13, of('graphite')], [0.65, 0.05, of('steelLight')], [0.9, 0.05, lit('violet')], [1, 0.05, lit('violet')]], { sides: 8, flat: true, end: lit('violet') });
  });
  for (const x of [-0.05, 0.05]) pipe(b, curve([[x, 0.4, -0.34], [x * 1.4, 1.0, -0.44], [x, 1.7, -0.4], [x, 2.04, -0.36]], 2), { radius: 0.03, sides: 4, paint: of(x < 0 ? 'rubber' : 'hazard') });
});

export const monitorDesk = built((b) => {
  for (const side of [-1, 1]) moulded(b, [[side * 1.3 - 0.07, 0], [side * 1.3 + 0.07, 0], [side * 1.3 + 0.07, 0.86], [side * 1.3 - 0.07, 0.86]], -0.46, 0.36, 0.03, SOFT);
  cuboid(b, [0, 0.1, -0.16], [2.46, 0.66, 0.5], 0.04, DARK);
  slab(b, [-1.4, 0.82, -0.5], [1.4, 0.9, 0.46], 0.03, slabLook(GREY, { top: of('graphiteLight') }));
  const desk = panelAt([0, 0.94, 0.12], [0, 1, 0.24], [0, 0.2, -1]);
  const keys = bolted(b, desk, [0, 0], [2.3, 0.42], 0.06, 0.03, DARK);
  for (let row = 0; row < 3; row++) for (let key = 0; key < 12; key++) if ((row * 5 + key * 3) % 7 !== 0) patch(b, keys, [-0.5 + key * 0.088, 0.1 - row * 0.09], [0.064, 0.06], of((row + key) % 5 === 0 ? 'hazard' : 'enamelDeep'), LIFT);
  for (const [x, neon] of [[-0.94, 'red'], [-0.76, 'amber'], [0.76, 'green'], [0.94, 'cyan']] as const) glint(b, keys, [x, 0], [0.11, 0.11], neon);
  for (const [x, y, wide, yaw, neon, seed] of [[-0.92, 1.42, 0.8, 0.34, 'cyan', 3], [0, 1.56, 0.96, 0, 'violet', 11], [0.92, 1.42, 0.8, -0.34, 'amber', 6]] as const) {
    b.at({ x, y, z: -0.24 + Math.abs(x) * 0.12, yaw }, () => {
      cuboid(b, [0, -0.3, 0], [wide, 0.62, 0.09], 0.03, DARK);
      screen(b, south(0, 0.01, 0.045), [wide - 0.1, 0.5], neon, seed);
      cuboid(b, [0, -0.62, -0.1], [0.1, 0.5, 0.08], 0.01, STEEL);
      louvres(b, panelAt([0, 0.02, -0.045], [0, 0, -1]), [0, 0], [wide * 0.6, 0.2], 3, of('graphiteLight'), LIFT);
    });
  }
  const wave: Outline = Array.from({ length: 13 }, (_, step): Pair => [-0.36 + step * 0.06, [0, 0.02, 0, 0.12, -0.14, 0.05, 0, 0.02, 0.16, -0.1, 0.03, 0, 0][step]!]);
  ribbon(b, south(0, 1.52, -0.19), wave, 0.022, lit('cold'), { lift: LIFT * 2 });
  barrel(b, [1.16, 0.9, 0.22], [1.16, 1.04, 0.22], [[0, 0.055, of('ink')], [1, 0.06, of('ink')]], { sides: 7, end: of('graphiteDeep') });
  cable(b, [-0.6, 0.8, -0.44], [0.6, 0.8, -0.44], 0.5, 0.03);
  louvres(b, south(0, 0.44, 0.09), [0, 0], [1.6, 0.3], 4, of('graphiteDeep'), LIFT);
  glint(b, south(0, 0.78, 0.46), [0, 0], [2.2, 0.025], 'cyan');
});

export const serverRack = built((b) => {
  cuboid(b, [0, 0, 0], [0.96, 0.12, 0.86], 0.02, DARK);
  cuboid(b, [0, 0.12, 0], [0.92, 2.2, 0.8], 0.04, SOFT);
  const face = south(0, 1.22, 0.4);
  patch(b, face, [0, 0], [0.78, 2.04], of('graphiteDeep'), LIFT);
  for (let unit = 0; unit < 9; unit++) {
    const y = 0.9 - unit * 0.225;
    const kind = (unit * 5) % 4;
    const panel = bolted(b, face, [0, y], [0.74, 0.19], 0.04, 0.01, kind === 1 ? GREY : DARK);
    if (kind === 1) {
      louvres(b, panel, [0.1, 0], [0.44, 0.13], 3, of('graphiteDeep'), LIFT);
      glint(b, panel, [-0.28, 0], [0.05, 0.05], 'green');
      continue;
    }
    for (let light = 0; light < 7; light++) if ((unit * 3 + light * 2) % 5 !== 0) glint(b, panel, [-0.28 + light * 0.065, 0.03], [0.034, 0.034], (unit + light) % 6 === 0 ? 'amber' : 'cyan');
    patch(b, panel, [0.24, 0], [0.16, 0.09], of(kind === 2 ? 'sheen' : 'steel'), LIFT);
    glint(b, panel, [-0.12, -0.045], [0.34, 0.014], 'cyan');
  }
  for (const x of [-0.42, 0.42]) glint(b, face, [x, 0], [0.024, 2.0], 'cyan');
  for (const panel of [east(0.46, 1.3, 0), west(-0.46, 1.3, 0)]) louvres(b, panel, [0, 0], [0.5, 1.4], 9, of('graphiteDeep'), LIFT);
  cuboid(b, [0, 2.32, -0.1], [0.6, 0.12, 0.4], 0.02, DARK);
  for (const [x, z] of [[-0.2, -0.1], [0, -0.14], [0.2, -0.08]] as const) pipe(b, curve([[x, 2.4, z], [x, 2.7, z - 0.05], [x * 1.4, 2.95, z - 0.3]], 2), { radius: 0.035, sides: 4, paint: of(x === 0 ? 'hazard' : 'rubber') });
});

export const wardRing = built((b) => {
  const ground = floor(0, 0.006, 0);
  const segments = 32;
  for (let segment = 0; segment < segments; segment++) hoop(b, ground, [2.42, 2.74], 0, 1, { face: { ...of(segment % 2 === 0 ? 'hazard' : 'graphiteDeep'), priority: 1 } }, [segment / segments, (segment + 0.999) / segments]);
  hoop(b, ground, [2.28, 2.34], 0, 32, { face: { ...of('ink'), priority: 1 } });
  for (const [turn, text] of [[0, 'STAY BACK'], [Math.PI / 2, 'C7'], [Math.PI, 'STAY BACK'], [-Math.PI / 2, 'C7']] as const) {
    const out: Point = [Math.sin(turn), 0, Math.cos(turn)];
    script(b, panelAt([out[0] * 3.06, 0.006, out[2] * 3.06], [0, 1, 0], [-out[0], 0, -out[2]]), text, { size: 0.3, weight: 0.055, lift: 0 }, of('ink'));
  }
});

export const guideArrows = built((b) => {
  for (let index = 0; index < 3; index++) mark(b, floor(0, 0.006, -0.7 + index * 0.7), 'chevron', { size: 0.34, weight: 0.13, lift: 0 }, of('hazard'));
  for (const x of [-0.9, 0.9]) patch(b, floor(x, 0.006, 0), [0, 0], [0.07, 2.2], of('hazard'), 0);
});

export const watchCamera = built((b) => {
  cuboid(b, [0, 2.4, 0.06], [0.26, 0.26, 0.12], 0.03, DARK);
  pipe(b, [[0, 2.52, 0.1], [0, 2.5, 0.36]], { radius: 0.035, sides: 5, paint: of('steel') });
  b.at({ y: 2.44, z: 0.4, pitch: 0.42, yaw: 0.3 }, () => {
    cuboid(b, [0, -0.08, 0.12], [0.18, 0.18, 0.5], 0.03, ENAMEL);
    barrel(b, [0, 0.01, 0.36], [0, 0.01, 0.46], [[0, 0.07, of('graphite')], [1, 0.08, of('graphite')]], { sides: 8, end: of('glass') });
    disc(b, south(0, 0.01, 0.46), 0.035, 6, lit('red'), LIFT);
  });
});

export const quarantineScreen = built((b) => {
  for (const x of [-0.8, 0.8]) {
    cuboid(b, [x, 0, 0], [0.12, 0.06, 0.7], 0.02, DARK);
    cuboid(b, [x, 0.06, 0], [0.06, 1.7, 0.06], 0.01, STEEL);
  }
  cuboid(b, [0, 1.7, 0], [1.72, 0.08, 0.08], 0.02, SOFT);
  slab(b, [-0.77, 0.3, -0.015], [0.77, 1.68, 0.015], 0, pane('tint', 0.3));
  for (const panel of [south(0, 1.0, 0.02), panelAt([0, 1.0, -0.02], [0, 0, -1])]) {
    for (const x of [-0.12, 0.12]) patch(b, panel, [x, 0.1], [0.11, 0.7], lit('red'), LIFT);
    hatchTape(b, slide(panel, 0, -0.62), [0, 0], [1.5, 0.12]);
  }
});

export const alarmPost = built((b) => {
  cuboid(b, [0, 0, 0], [0.46, 0.1, 0.46], 0.03, DARK);
  hull(b, [ringAt(0, 0.1, 0, 0.12), ringAt(0, 1.3, 0, 0.09)], byFacing(CRIMSON), [null, of('graphite')]);
  hull(b, [ringAt(0, 1.3, 0, 0.15), ringAt(0, 1.4, 0, 0.15)], byFacing(DARK), [of('graphiteDeep'), of('graphiteLight')]);
  hull(b, [ringAt(0, 1.4, 0, 0.11), ringAt(0, 1.66, 0, 0.11), ringAt(0, 1.74, 0, 0.06)], () => lit('red'), [null, lit('red')]);
  const call = bolted(b, south(0, 0.95, 0.09), [0, 0], [0.22, 0.28], 0.07, 0.02, DARK);
  glint(b, call, [0, 0.03], [0.12, 0.12], 'red');
});
