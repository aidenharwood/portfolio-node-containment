import type { ModelBuilder } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, byFacing, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, type Outline, type Panel } from '../kit/hardware.ts';
import { bolted, cable, cooler, cross, cuboid, DARK, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, north, of, pane, ringAt, run, screen, skin, slide, SOFT, south, STEEL, turnedProfile, under, type Neon, type Pair } from '../kit/scenery.ts';
import { mark, script } from '../kit/signage.ts';
import { blink, breathe, drift, onceUsed, prop, still, unlessUsed, type PropDesign } from './kit.ts';
import { beacon, paper, plate } from './parts.ts';
import { doorway } from './scale.ts';

const PULSE: Outline = [[-1, 0], [-0.5, 0], [-0.36, 0.34], [-0.2, -0.5], [0, 0.9], [0.16, -0.36], [0.3, 0], [1, 0]];
const traced = (wide: number, tall: number, path: Outline = PULSE): Pair[] => path.map(([x, y]): Pair => [(x * wide) / 2, (y * tall) / 2]);

export const wardPod = prop((b, moving, variant) => {
  cuboid(b, [0, 0, 0], [1.9, 0.16, 1.92], 0.05, DARK);
  cuboid(b, [0, 0.16, 0], [1.42, 0.36, 1.78], 0.05, GREY);
  for (const side of [-1, 1]) {
    turnedProfile(b, [[0.92, 0.14], [0.92, 1.36], [0.72, 1.5], [0.34, 1.46], [0.06, 1.16], [-0.28, 0.76], [-0.9, 0.68], [-0.92, 0.14]], side * 0.82 - 0.09, side * 0.82 + 0.09, 0.03, ENAMEL, [of('enamel'), of('enamel')]);
    glint(b, south(side * 0.82, 0.42, 0.92), [0, 0], [0.05, 0.3], 'green');
  }
  slab(b, [-0.74, 1.36, -0.92], [0.74, 1.5, -0.34], 0.03, { front: of('enamelLight'), back: of('enamel'), top: of('enamelLight'), bottom: of('graphiteDeep'), side: of('enamel') });
  slab(b, [-0.74, 0.16, -0.92], [0.74, 1.38, -0.82], 0.01, { front: of('graphiteDeep'), back: of('enamelDark'), side: of('enamel') });
  const head = south(0, 1.08, -0.82);
  screen(b, slide(head, 0.3, 0), [0.5, 0.36], 'violet', variant + 3);
  ribbon(b, slide(head, -0.36, 0), traced(0.5, 0.26), 0.024, lit(variant % 3 ? 'violet' : 'pink'), { lift: LIFT });
  cuboid(b, [0, 0.52, 0.02], [1.38, 0.14, 1.66], 0.03, { face: of('navy'), top: of('blueDeep'), under: of('graphiteDeep'), side: of('graphiteDeep') });
  cuboid(b, [0, 0.64, -0.5], [0.86, 0.13, 0.36], 0.05, { face: of('ink'), top: of('ink'), under: of('enamel'), side: of('enamel') });
  const foot = bolted(b, south(0, 0.36, 0.89), [0, 0], [1.3, 0.3], 0.07, 0.03, DARK);
  glint(b, foot, [0, -0.09], [1.14, 0.04], 'green');
  script(b, slide(foot, 0, 0.04), variant % 2 ? '8H' : 'C4', { size: 0.13, lift: LIFT }, lit('green'));
  run(b, [[0.62, 1.3, -0.62], [0.52, 1.02, -0.5], [0.36, 0.84, -0.44]], 0.022, 'graphiteLight');
  barrel(b, [0.36, 0.82, -0.46], [0.18, 0.82, -0.46], [[0, 0.05, of('graphite')], [1, 0.05, of('graphite')]], { sides: 6, start: lit('violet'), end: lit('violet') });
  moving([0, 1.355, -0.6], unlessUsed(still), (part) => patch(part, under(0, 0, 0), [0, 0], [1.2, 0.3], lit('violet'), LIFT));
  moving([0, 1.43, -0.32], unlessUsed(still), (part) => glint(part, south(0, 0, 0), [0, 0], [1.2, 0.05], 'violet'));
  moving([0, 0.65, 0.2], breathe('y', 0.34, 1.3, 0.35), (part) => {
    const sheet = (z: number, half: number, tall: number): Point[] => [[-half, 0, z], [half, 0, z], [half * 0.84, tall * 0.62, z], [half * 0.4, tall, z], [-half * 0.4, tall, z], [-half * 0.84, tall * 0.62, z]];
    hull(part, [sheet(-0.5, 0.5, 0.1), sheet(-0.34, 0.52, 0.2), sheet(0.0, 0.54, 0.24), sheet(0.36, 0.5, 0.17), sheet(0.62, 0.46, 0.13), sheet(0.66, 0.44, 0.03)], byFacing({ face: of('enamelDeep'), top: of('enamelLight'), under: of('enamelDeep'), side: of('enamelDeep') }), [of('enamel'), of('enamel')]);
  });
});

interface RegisterLook {
  readonly heading: (b: ModelBuilder, panel: Panel) => void;
  readonly marked: readonly number[];
  readonly line: Neon;
  readonly tick: Neon;
  readonly flagged: Neon;
  readonly front?: (b: ModelBuilder) => void;
}

const registerDesk = ({ heading, marked, line: plain, tick, flagged, front }: RegisterLook): PropDesign => prop((b, moving) => {
  cuboid(b, [0, 0, -0.04], [1.92, 0.14, 0.86], 0.04, DARK);
  cuboid(b, [0, 0.14, -0.06], [1.62, 0.72, 0.62], 0.05, GREY);
  slab(b, [-0.96, 0.84, -0.44], [0.96, 0.96, 0.46], 0.04, { front: of('enamel'), back: of('enamelDark'), side: of('enamel'), top: of('enamelLight'), bottom: of('graphiteDeep') });
  const board = bolted(b, south(0, 1.42, -0.3), [0, 0], [1.72, 0.9], 0.14, 0.05, DARK);
  plate(b, board, [0, 0], [1.6, 0.78], 0.07, of('glass'));
  heading(b, slide(board, -0.44, 0));
  for (let line = 0; line < 5; line++) {
    patch(b, board, [0.3 - (line % 2) * 0.04, 0.26 - line * 0.13], [0.62 - (line % 2) * 0.08, 0.04], lit(marked.includes(line) ? flagged : plain), LIFT * 2);
    patch(b, board, [0.7, 0.26 - line * 0.13], [0.06, 0.05], lit(marked.includes(line) ? flagged : tick), LIFT * 2);
  }
  louvres(b, north(0, 1.42, -0.3), [0, 0], [1.3, 0.5], 4, of('graphiteDeep'), LIFT);
  const strip: Point[] = [[0, 0.99, -0.08], [0, 0.975, 0.42], [0, 0.94, 0.5], [0, 0.6, 0.52], [0, 0.26, 0.56], [0, 0.16, 0.66], [0, 0.18, 0.78]];
  for (const way of [1, -1]) {
    b.newSurface();
    b.sheet({ rows: strip.map(([, y, z]): Point[] => (way === 1 ? [[-0.46, y, z], [-0.08, y, z]] : [[-0.08, y - 0.006, z - 0.006], [-0.46, y - 0.006, z - 0.006]])).reverse(), paint: of('cream', { flat: true }) });
  }
  b.newSurface();
  const face = panelAt([-0.27, 0.72, 0.522], [0, 0, 1]);
  for (let line = 0; line < 6; line++) patch(b, face, [-0.03 + (line % 2) * 0.02, 0.16 - line * 0.07], [0.24 - (line % 3) * 0.04, 0.022], of(line === 5 ? 'crimson' : 'graphite'), 0.016);
  const printer = bolted(b, panelAt([-0.27, 0.96, -0.14], [0, 1, 0], [0, 0, -1]), [0, 0], [0.5, 0.18], 0.07, 0.02, SOFT);
  patch(b, printer, [0, 0], [0.4, 0.04], of('graphiteDeep'), LIFT);
  barrel(b, [0.5, 0.96, 0.16], [0.5, 1.02, 0.16], [[0, 0.12, of('graphite')], [1, 0.1, of('graphiteLight')]], { sides: 8, end: of('steelLight') });
  barrel(b, [0.5, 1.02, 0.16], [0.5, 1.08, 0.16], [[0, 0.04, of('hazard')], [1, 0.03, of('hazard')]], { sides: 6, end: of('hazard') });
  pipe(b, [[0.72, 0.96, 0.26], [0.78, 1.12, 0.16]], { radius: 0.012, sides: 4, paint: of('ink') });
  front?.(b);
  moving([0.7, 1.7, -0.14], blink(3.6), (part) => glint(part, south(0, 0, 0), [0, 0], [0.09, 0.05], 'cold', LIFT * 2));
});

export const wardRegister = registerDesk({
  heading: (b, panel) => script(b, panel, 'C4', { size: 0.42, weight: 0.075, lift: LIFT * 2 }, lit('green')),
  marked: [3],
  line: 'cold',
  tick: 'green',
  flagged: 'red',
  front: (b) => cross(b, south(0.44, 0.5, 0.25), [0, 0], 0.34, lit('dimGreen')),
});

export const ledgerDesk = registerDesk({
  heading: (b, panel) => mark(b, panel, 'mcorp', { size: 0.42, weight: 0.075, lift: LIFT * 2 }, lit('cyan')),
  marked: [2, 3],
  line: 'cold',
  tick: 'cyan',
  flagged: 'amber',
});

const GLYPHS: Readonly<Record<'pulse' | 'voice' | 'sight', (b: ModelBuilder, panel: Panel, neon: Neon) => void>> = {
  pulse: (b, panel, neon) => ribbon(b, panel, traced(0.9, 0.3), 0.035, lit(neon), { lift: LIFT * 3 }),
  voice: (b, panel, neon) => {
    for (let bar = 0; bar < 9; bar++) patch(b, panel, [(bar - 4) * 0.1, 0], [0.04, 0.07 + Math.abs(Math.sin(bar * 1.4 + 0.6)) * 0.22], lit(neon), LIFT * 3);
  },
  sight: (b, panel, neon) => {
    ribbon(b, panel, [[-0.42, 0], [-0.2, 0.14], [0, 0.18], [0.2, 0.14], [0.42, 0], [0.2, -0.14], [0, -0.18], [-0.2, -0.14]], 0.035, lit(neon), { closed: true, lift: LIFT * 3 });
    disc(b, panel, 0.075, 8, lit(neon), LIFT * 3);
  },
};

const relay = (figure: string, sense: keyof typeof GLYPHS, neon: Neon, dim: Neon): PropDesign => prop((b, moving) => {
  cuboid(b, [0, 0, 0], [1.9, 0.18, 1.9], 0.06, DARK);
  hatchTape(b, south(0, 0.09, 0.95), [0, 0], [1.2, 0.09]);
  cuboid(b, [0, 0.18, -0.36], [1.34, 1.9, 0.86], 0.08, SOFT);
  for (const side of [-1, 1]) {
    cuboid(b, [side * 0.76, 0.18, -0.3], [0.24, 2.1, 0.98], 0.05, ENAMEL);
    for (const y of [0.7, 1.24, 1.78]) hull(b, [ringAt(side * 0.94, y - 0.12, -0.3, 0.15), ringAt(side * 0.94, y + 0.12, -0.3, 0.15)], byFacing(DARK), [of('graphiteDeep'), of('graphiteLight')]);
    run(b, [[side * 0.94, 1.86, -0.3], [side * 0.92, 2.3, -0.4], [side * 0.5, 2.42, -0.4]], 0.05, 'graphiteLight', 'steelLight');
  }
  slab(b, [-0.62, 2.06, -0.8], [0.62, 2.34, 0.16], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight') });
  const face = south(0, 1.44, 0.07);
  plate(b, face, [0, 0], [1.2, 1.16], 0.08, of('glass'));
  const desk = panelAt([0, 0.86, 0.62], [0, 1, 0.34]);
  cuboid(b, [0, 0.18, 0.52], [1.42, 0.56, 0.62], 0.05, GREY);
  const plinth = bolted(b, desk, [0, 0], [1.46, 0.66], 0.1, 0.04, ENAMEL);
  plate(b, plinth, [0, 0], [0.82, 0.46], 0.1, of('graphiteDeep'));
  const palm: Outline = [[-0.09, -0.16], [0.09, -0.16], [0.12, 0.0], [0.05, 0.06], [-0.05, 0.06], [-0.12, 0.0]];
  decal(b, slide(plinth, 0, -0.02, LIFT), palm, of('steelLight'), LIFT);
  for (let finger = 0; finger < 4; finger++) patch(b, slide(plinth, 0, 0, LIFT), [-0.075 + finger * 0.05, 0.11 - Math.abs(finger - 1.5) * 0.014], [0.032, 0.12], of('steelLight'), LIFT);
  louvres(b, north(0, 1.2, -0.79), [0, 0], [0.9, 1.0], 7, of('graphiteDeep'), LIFT);
  barrel(b, [0, 2.34, -0.3], [0, 2.56, -0.3], [[0, 0.26, of('steel')], [0.4, 0.2, of('graphiteLight')], [1, 0.14, of('steelLight')]], { sides: 8, end: of('graphite') });
  moving([0, 0, 0], unlessUsed(still), (part) => {
    plate(part, face, [0, 0], [1.08, 1.04], 0.07, lit(dim), LIFT);
    plate(part, face, [0, 0], [1.0, 0.96], 0.06, of('glass'), LIFT * 2);
    script(part, slide(face, 0, -0.16), figure, { size: 0.56, weight: 0.1, lift: LIFT * 3 }, lit(neon));
    GLYPHS[sense](part, slide(face, 0, 0.32), neon);
    glint(part, south(0, 2.2, 0.16), [0, 0], [1.1, 0.12], neon);
    hull(part, [ringAt(0, 2.42, -0.3, 0.235), ringAt(0, 2.48, -0.3, 0.235)], () => lit(neon), [lit(neon), lit(neon)]);
    glint(part, south(0, 0.42, 0.83), [0, 0], [1.1, 0.09], neon);
    ribbon(part, plinth, [[-0.36, -0.18], [0.36, -0.18], [0.36, 0.18], [-0.36, 0.18]], 0.02, lit(neon), { closed: true, lift: LIFT * 2 });
  });
  moving([0, 0, 0], onceUsed(still), (part) => script(part, slide(face, 0, -0.16), figure, { size: 0.56, weight: 0.1, lift: LIFT * 2 }, of('steel')));
  moving([0, 1.44, 0.11], unlessUsed(drift('y', 0.42, 1.1)), (part) => glint(part, south(0, 0, 0), [0, 0], [1.12, 0.035], 'cold'));
});

export const pulseRelay = relay('1', 'pulse', 'amber', 'dimWarm');
export const voiceRelay = relay('2', 'voice', 'violet', 'dimViolet');
export const sightRelay = relay('3', 'sight', 'green', 'dimGreen');

export const loopBed = prop((b, moving) => {
  slab(b, [-1.98, 0, -1.46], [1.98, 0.18, 1.46], 0.06, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tread', 'enamelDeep', 1), edge: of('graphiteLight') });
  hatchTape(b, floor(0, 0.18, 1.32), [0, 0], [3.4, 0.16]);
  cuboid(b, [0, 0.18, -0.1], [3.2, 0.42, 2.2], 0.06, ENAMEL);
  for (const side of [-1, 1]) {
    turnedProfile(b, [[1.36, 0.18], [1.36, 2.1], [1.2, 2.26], [0.7, 2.26], [0.2, 1.6], [-0.7, 1.02], [-1.2, 0.94], [-1.3, 0.18]], side * 1.72 - 0.13, side * 1.72 + 0.13, 0.04, ENAMEL, [of('enamel'), of('enamel')]);
    const flank = panelAt([side * 1.86, 0.62, -0.1], [side, 0, 0]);
    louvres(b, flank, [0, 0], [1.4, 0.4], 4, of('enamelDark'), LIFT);
  }
  slab(b, [-1.6, 0.18, -1.38], [1.6, 2.24, -1.2], 0.04, { front: of('graphite'), back: of('enamelDark'), side: of('enamel'), top: of('enamelLight') });
  slab(b, [-1.62, 2.12, -1.4], [1.62, 2.3, -0.7], 0.04, { front: of('enamelLight'), back: of('enamel'), side: of('enamel'), top: of('enamelLight'), bottom: of('graphiteDeep') });
  const board = bolted(b, south(0, 1.52, -1.2), [0, 0], [2.9, 0.98], 0.1, 0.05, DARK);
  plate(b, board, [0, 0], [2.74, 0.84], 0.08, of('glass'));
  script(b, slide(board, -0.86, 0), '08', { size: 0.5, weight: 0.085, lift: LIFT * 2 }, lit('cold'));
  cuboid(b, [0, 0.6, -0.1], [2.7, 0.2, 2.0], 0.05, { face: of('navy'), top: of('blueDeep'), under: of('graphiteDeep'), side: of('graphiteDeep') });
  for (const x of [-0.62, 0.62]) cuboid(b, [x, 0.78, -0.74], [1.0, 0.16, 0.46], 0.06, { face: of('ink'), top: of('ink'), under: of('enamel'), side: of('enamel') });
  const sheet = (z: number, half: number, tall: number): Point[] => [[-half, 0.78, z], [half, 0.78, z], [half * 0.9, 0.78 + tall * 0.6, z], [half * 0.45, 0.78 + tall, z], [-half * 0.5, 0.78 + tall * 0.7, z], [-half * 0.92, 0.78 + tall * 0.4, z]];
  hull(b, [sheet(-0.42, 1.24, 0.05), sheet(-0.2, 1.3, 0.16), sheet(0.3, 1.3, 0.2), sheet(0.8, 1.26, 0.12), sheet(0.9, 1.22, 0.02)], byFacing({ face: of('enamelDeep'), top: of('enamel'), under: of('enamelDeep'), side: of('enamelDeep') }), [of('enamel'), of('enamel')]);
  for (const side of [-1, 1]) cuboid(b, [side * 1.42, 0.6, 0.94], [0.14, 0.5, 0.14], 0.02, STEEL);
  slab(b, [-1.52, 0.62, 0.98], [1.52, 1.18, 1.03], 0, { front: pane('tint', 0.32), back: pane('tint', 0.32), side: pane('tint', 0.5), top: pane('tint', 0.6) });
  const dent = south(0.7, 0.92, 1.04);
  decal(b, dent, [[-0.07, -0.02], [0, -0.07], [0.08, 0], [0.02, 0.07], [-0.05, 0.05]], lit('green'), LIFT);
  for (const [from, to] of [[[0.08, 0.02], [0.22, 0.1]], [[-0.05, 0.05], [-0.12, 0.18]], [[0, -0.07], [0.05, -0.2]], [[-0.07, -0.02], [-0.22, -0.05]]] as const) ribbon(b, dent, [from, to], 0.014, of('ink'), { lift: LIFT });
  for (const x of [-1.2, 1.2]) {
    pipe(b, curve([[x, 2.1, -0.76], [x * 0.9, 1.6, -0.6], [x * 0.55, 1.06, -0.62]], 3), { radius: 0.024, sides: 4, paint: of('graphiteLight') });
    cross(b, slide(south(x, 0.4, 1.0), 0, 0), [0, 0], 0.22, lit('dimPink'));
  }
  barrel(b, [1.3, 2.3, -1.05], [1.3, 2.56, -1.05], [[0, 0.16, of('steel')], [1, 0.12, of('steelLight')]], { sides: 8, end: of('graphite') });
  cable(b, [-1.4, 2.44, -1.1], [1.2, 2.5, -1.1], 0.1, 0.03);
  cuboid(b, [-1.4, 2.28, -1.1], [0.2, 0.2, 0.2], 0.03, STEEL);
  moving([0.5, 1.52, -1.1], unlessUsed(still), (part) => ribbon(part, south(0, 0, 0), traced(1.5, 0.56), 0.05, lit('pink'), { lift: LIFT * 3 }));
  moving([0.5, 1.52, -1.08], unlessUsed(drift('x', 0.66, 1.3)), (part) => glint(part, south(0, 0, 0), [0, 0], [0.05, 0.66], 'cold', LIFT * 2));
  for (const side of [-1, 1]) moving([side * 1.72, 0.6, 1.32], unlessUsed(blink(2.3, side)), (part) => glint(part, south(0, 0, 0), [0, 0], [0.12, 0.5], 'pink'));
  moving([0, 0, 0], onceUsed(still), (part) => {
    glint(part, south(0.5, 1.42, -1.1), [0, 0], [1.5, 0.06], 'green', LIFT * 3);
    script(part, south(0.5, 1.62, -1.1), 'SEALED', { size: 0.19, lift: LIFT * 3 }, lit('green'));
    for (const side of [-1, 1]) glint(part, south(side * 1.72, 0.6, 1.32), [0, 0], [0.12, 0.5], 'green');
    glint(part, south(0, 1.2, 1.04), [0, 0], [2.9, 0.05], 'green');
  });
});

interface LiftSign {
  readonly word: string;
  readonly way: 'up' | 'down';
  readonly neon: Neon;
  readonly dim: Neon;
}

const ARROW: readonly Pair[] = [[-0.17, -0.06], [0, 0.14], [0.17, -0.06], [0.08, -0.06], [0.08, -0.18], [-0.08, -0.18], [-0.08, -0.06]];

const signedLift = ({ word, way, neon, dim }: LiftSign): PropDesign => prop((b, moving) => {
  slab(b, [-1.96, 0, -0.94], [1.96, 0.16, 0.96], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tread', 'enamelDeep', 1), edge: of('graphiteLight') });
  slab(b, [-1.88, 0.16, -0.9], [1.88, 2.56, -0.1], 0.05, { front: of('graphiteDeep'), back: of('enamelDark'), side: of('enamel'), top: of('graphiteLight') });
  const [, leaf] = doorway(b, 1.34, 2.3);
  for (const side of [-1, 1]) {
    cuboid(b, [side * 1.62, 0.16, 0.2], [0.52, 2.4, 1.1], 0.06, ENAMEL);
    const jamb = south(side * 1.62, 1.28, 0.75);
    patch(b, jamb, [0, 0], [0.26, 2.08], of('graphiteDeep'), LIFT);
    glint(b, jamb, [0, 0], [0.12, 1.96], neon, LIFT * 2);
    slab(b, [side > 0 ? 0.02 : -1.36, 0.16, 0.2], [side > 0 ? 1.36 : -0.02, 0.16 + leaf, 0.32], 0.03, { front: of('enamelDark'), back: of('graphite'), side: of('graphite') });
    const door = south(side * 0.69, 1.32, 0.32);
    plate(b, door, [0, 0.38], [0.9, 0.62], 0.06, of('graphiteDeep'));
    patch(b, door, [0, 0.38], [0.78, 0.5], lit(dim), LIFT * 2);
    for (const y of [0.24, 0.38, 0.52]) patch(b, door, [0, y], [0.78, 0.035], of('graphiteDeep'), LIFT * 3);
    hatchTape(b, door, [0, -0.88], [1.2, 0.16]);
    patch(b, door, [side * -0.54, -0.16], [0.06, 0.44], of('steelLight'), LIFT);
  }
  slab(b, [-1.94, 2.44, -0.92], [1.94, 3.08, 0.94], 0.06, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  const fascia = south(0, 2.78, 0.94);
  script(b, slide(fascia, -0.1, 0.02), word, { size: 0.38, weight: 0.065, lift: LIFT }, lit(neon));
  const arrow = way === 'up' ? ARROW : ARROW.map(([x, y]): Pair => [-x, -y]);
  for (const side of [-1, 1]) decal(b, slide(fascia, side * 1.32, 0.02), arrow, lit(neon), LIFT);
  glint(b, slide(fascia, 0, -0.27), [0, 0], [3.7, 0.045], neon);
  patch(b, under(0, 2.44, 0.62), [0, 0], [2.4, 0.12], lit('cold'), LIFT);
  cuboid(b, [-1.0, 3.08, -0.3], [1.0, 0.3, 0.8], 0.05, SOFT);
  hoop(b, floor(-1.0, 3.38, -0.3), [0.24, 0.32], 0.05, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
  disc(b, floor(-1.0, 3.38, -0.3), 0.25, 10, of('graphiteDeep'), LIFT);
  run(b, [[0.2, 3.08, -0.5], [0.2, 3.26, -0.5], [1.5, 3.26, -0.5], [1.5, 2.98, -0.98], [1.5, 0.3, -0.98]], 0.07, 'steel', 'hazard');
  const box = bolted(b, south(1.62, 1.1, 0.75), [0, 0], [0.4, 0.44], 0.12, 0.03, DARK);
  glint(b, box, [0, 0.06], [0.2, 0.12], neon);
  patch(b, box, [0, -0.1], [0.22, 0.05], of('hazard'), LIFT);
  cooler(b, panelAt([-1.9, 1.1, -0.3], [-1, 0, 0]), [0.8, 0.6], 0.18, ENAMEL);
  paper(b, south(-1.62, 0.52, 0.76), [0, 0], [0.24, 0.3], 4);
  moving([0, 3.1, 0.7], blink(1.9), (part) => beacon(part, [0, 0, 0], neon, 0.08));
});

export const clinicLift = signedLift({ word: 'EXIT', way: 'up', neon: 'green', dim: 'dimGreen' });

export const wardLift = signedLift({ word: 'C4', way: 'down', neon: 'violet', dim: 'dimViolet' });

export const WARD = { wardPod, wardRegister, ledgerDesk, pulseRelay, voiceRelay, sightRelay, loopBed, clinicLift, wardLift } as const satisfies Readonly<Record<string, PropDesign>>;
