import type { WorldObjectModel } from '@containment/shared';
import type { ModelBuilder, Paint, Point } from '../builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, slabLook, type Finish, type Outline, type Panel } from '../hardware.ts';
import {
  AMBER, BLUE, bolted, cable, chevronRow, cooler, CRIMSON, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, ringAt, run, RUST, skin, slide, SOFT, south, STEEL, STONE, TEAL, under, west, WOOD, type Hue, type Neon, type Pair,
} from '../scenery.ts';
import { fitted, mark, script, scriptWidth, type ScriptOptions } from '../signage.ts';
import { crown, lump, OAK, trunk, TUFT } from './growth.ts';
import { blink, both, buzz, diceOf, flicker, pick, prop, rise, slide as drift, sway, turns, type Moving, type PropDesign, type PropMotion } from './kit.ts';
import { beacon, lampPost, paper, payPad, plate, readout, steam } from './parts.ts';
import { bike, vend } from './streetside.ts';

const WALL = -0.5;
const onWall = (x: number, y: number): Panel => south(x, y, WALL);

function lettering(b: ModelBuilder, panel: Panel, word: string, size: number, paintOf: (index: number) => Paint, options: Omit<ScriptOptions, 'size'> = {}): void {
  const left = (options.x ?? 0) - scriptWidth(word, size) / 2;
  [...word].forEach((letter, index) => script(b, panel, letter, { ...options, size, x: left + scriptWidth(word.slice(0, index + 1), size) - scriptWidth(letter, size) / 2 }, paintOf(index)));
}

const streetLamp = prop((b) => {
  lampPost(b, 3.2, 0.085);
  const box = bolted(b, south(0, 1.08, 0.078), [0, 0], [0.2, 0.3], 0.09, 0.02, DARK);
  glint(b, box, [0, 0.08], [0.1, 0.032], 'pink');
  louvres(b, box, [0, -0.05], [0.12, 0.1], 2, of('graphiteLight'), LIFT);
  for (const panel of [east(0.074, 2.1, 0), west(-0.074, 2.1, 0)]) glint(b, panel, [0, 0], [0.032, 0.8], 'pink');
  slab(b, [-0.05, 3.18, -0.26], [0.05, 3.28, 1.12], 0.02, slabLook(SOFT));
  b.at({ y: 3.02, z: 0.2, pitch: -0.7 }, () => slab(b, [-0.02, -0.02, -0.2], [0.02, 0.02, 0.22], 0, of('steel')));
  slab(b, [-0.12, 3.1, 0.3], [0.12, 3.2, 1.16], 0.025, slabLook(DARK));
  glint(b, under(0, 3.1, 0.73), [0, 0], [0.15, 0.74], 'pink');
  for (const panel of [east(0.12, 3.145, 0.73), west(-0.12, 3.145, 0.73)]) glint(b, panel, [0, 0], [0.76, 0.04], 'pink');
  glint(b, south(0, 3.145, 1.16), [0, 0], [0.16, 0.04], 'pink');
});

const pathLight = prop((b) => {
  cuboid(b, [0, 0, 0], [0.3, 0.07, 0.3], 0, DARK);
  cuboid(b, [0, 0.07, 0], [0.13, 0.5, 0.13], 0.025, SOFT);
  glint(b, south(0, 0.24, 0.065), [0, 0], [0.05, 0.05], 'amber');
  slab(b, [-0.08, 0.57, -0.08], [0.08, 0.7, 0.08], 0, lit('cold'));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(b, [x * 0.095 - 0.017, 0.55, z * 0.095 - 0.017], [x * 0.095 + 0.017, 0.72, z * 0.095 + 0.017], 0, { side: of('graphite'), front: of('graphite'), back: of('graphite') });
  cuboid(b, [0, 0.7, 0], [0.28, 0.07, 0.28], 0.025, DARK);
});

const bollard = prop((b) => {
  hull(b, [ringAt(0, 0, 0, 0.16), ringAt(0, 0.08, 0, 0.16), ringAt(0, 0.1, 0, 0.11), ringAt(0, 0.56, 0, 0.1)], byFacing(DARK));
  hull(b, [ringAt(0, 0.56, 0, 0.085), ringAt(0, 0.64, 0, 0.085)], () => lit('cyan'));
  hull(b, [ringAt(0, 0.64, 0, 0.115), ringAt(0, 0.72, 0, 0.115), ringAt(0, 0.77, 0, 0.07)], byFacing(SOFT), [of('graphiteDeep'), of('steel')]);
  hull(b, [ringAt(0, 0.24, 0, 0.112), ringAt(0, 0.34, 0, 0.11)], byFacing(AMBER));
});

const milestone = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 31 + 5);
  const nudge = (): number => dice(-0.03, 0.03);
  moulded(b, [[-0.24, 0], [0.24, 0], [0.22 + nudge(), 0.5], [0.12 + nudge(), 0.74 + nudge()], [-0.08 + nudge(), 0.8 + nudge()], [-0.21 + nudge(), 0.6]], -0.1, 0.1, 0.03, STONE);
  for (const panel of [south(0, 0.44, 0.1), north(0, 0.44, -0.1)]) {
    script(b, panel, String(3 + variant * 4), { size: 0.2, weight: 0.032, lift: LIFT }, of('stoneDeep'));
    ribbon(b, panel, [[-0.13, -0.17], [-0.06, -0.13], [0.0, -0.19], [0.06, -0.14], [0.13, -0.17]], 0.014, of('ink'), { lift: LIFT });
  }
  hull(b, lump(dice, [0.2, 0, 0.08], [0.12, 0.12, 0.12], 5, TUFT), byFacing({ face: of('moss'), top: of('leafLight'), under: of('leafDeep'), side: of('leafDeep') }), [null, of('leafLight')]);
  hull(b, lump(dice, [-0.18, 0, 0.11], [0.09, 0.08, 0.09], 5, TUFT), byFacing({ face: of('moss'), top: of('leafLight'), under: of('leafDeep'), side: of('leafDeep') }), [null, of('leafLight')]);
});

const streetBench = prop((b) => {
  for (const x of [-0.34, 0.34]) moulded(b, [[x - 0.07, 0], [x + 0.07, 0], [x + 0.05, 0.42], [x - 0.05, 0.42]], -0.24, 0.22, 0.025, GREY);
  slab(b, [-0.44, 0.42, -0.28], [0.44, 0.47, 0.28], 0, slabLook(DARK));
  for (const z of [-0.17, 0.01, 0.19]) {
    slab(b, [-0.46, 0.47, z - 0.075], [0.46, 0.51, z + 0.075], 0, slabLook(TEAL));
    patch(b, floor(0.04, 0.51, z), [0, 0], [0.42, 0.1], of('enamelDeep'), LIFT);
  }
  glint(b, south(0, 0.435, 0.28), [0, 0], [0.8, 0.022], 'cyan');
  for (const x of [-0.4, 0.4]) b.at({ x, y: 0.44, z: -0.27, pitch: -0.2 }, () => slab(b, [-0.03, 0, -0.03], [0.03, 0.5, 0.02], 0, slabLook(DARK)));
  for (const y of [0.2, 0.38]) b.at({ y: 0.44, z: -0.27, pitch: -0.2 }, () => slab(b, [-0.46, y, 0.0], [0.46, y + 0.12, 0.05], 0, slabLook(TEAL)));
});

const litterBin = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 17 + 4);
  cuboid(b, [0, 0, 0], [0.46, 0.08, 0.38], 0, DARK);
  moulded(b, [[-0.24, 0.08], [0.24, 0.08], [0.24, 0.68], [0.18, 0.78], [-0.18, 0.78], [-0.24, 0.68]], -0.18, 0.18, 0.03, GREY);
  const mouth = bolted(b, south(0, 0.44, 0.18), [0, 0.15], [0.34, 0.14], 0.03, 0.015, DARK);
  patch(b, mouth, [0, 0], [0.27, 0.065], of('graphiteDeep'), LIFT);
  glint(b, mouth, [0, 0.05], [0.27, 0.016], 'green');
  for (const y of [-0.17, -0.09]) mark(b, south(0, 0.44, 0.18), 'chevron', { y, size: 0.09, weight: 0.028, lift: LIFT }, of('ink'));
  crown(b, dice, [0.02, 0.8, 0], [0.16, 0.1, 0.13], ['graphiteLight', 'graphite', 'graphiteDeep'], 6);
  b.at({ x: 0.2, y: 0, z: 0.26, yaw: dice(0, 3) }, () => barrel(b, [0, 0.03, 0], [0.12, 0.03, 0], [[0, 0.03, of('crimson')], [1, 0.03, of('crimson')]], { sides: 6, start: of('steelLight'), end: of('steelLight') }));
  slab(b, [-0.09, 0.78, 0.02], [-0.01, 0.94, 0.09], 0, { front: of('cream'), back: of('cream'), side: of('straw'), top: of('strawDeep') });
});

const POP: readonly Neon[] = ['lime', 'cyan', 'amber', 'pink'];

const vendingMachine = prop((b, moving) => {
  b.at({ scale: 0.9, z: 0.02 }, () => vend(b, { shell: TEAL, neon: 'lime', dim: 'dimGreen', word: 'POP', code: 'V-9', goods: POP, badge: (part, panel) => {
    barrel(part, [panel.centre[0], panel.centre[1] - 0.09, panel.centre[2] + 0.02], [panel.centre[0], panel.centre[1] + 0.09, panel.centre[2] + 0.02], [[0, 0.055, of('steelLight')], [0.12, 0.065, lit('lime')], [0.86, 0.065, lit('lime')], [1, 0.05, of('steelLight')]], { sides: 6, end: of('steelLight') });
  } }));
  moving([-0.12, 0.36, 0.45], blink(0.7, 0, -0.3), (part) => {
    for (const x of [-0.08, 0.07]) barrel(part, [x - 0.05, 0, 0], [x + 0.05, 0, 0], [[0, 0.028, of('steelLight')], [0.12, 0.03, lit(x < 0 ? 'lime' : 'amber')], [1, 0.03, lit(x < 0 ? 'lime' : 'amber')]], { sides: 6, start: of('steelLight'), end: of('steelLight') });
  });
});

const SKIPS: readonly Finish[] = [TEAL, RUST, BLUE, TEAL];

const dumpster = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 23 + 8);
  const look = SKIPS[variant % SKIPS.length]!;
  for (const x of [-0.72, 0.72]) for (const z of [-0.28, 0.28]) barrel(b, [x - 0.04, 0.09, z], [x + 0.04, 0.09, z], [[0, 0.09, of('rubber')], [1, 0.09, of('rubber')]], { sides: 7, start: of('steel'), end: of('steel') });
  moulded(b, [[-0.8, 0.14], [0.8, 0.14], [0.94, 0.92], [-0.94, 0.92]], -0.4, 0.4, 0.04, look);
  for (const panel of [south(0, 0.52, 0.4), north(0, 0.52, -0.4)]) {
    for (const x of [-0.72, -0.5, 0.5, 0.72]) bolted(b, panel, [x, 0], [0.06, 0.68], 0.05, 0, look);
    script(b, slide(panel, 0, 0.08), 'WASTE', { size: 0.17, lift: LIFT }, of('ink'));
  }
  hatchTape(b, south(0, 0.2, 0.4), [0, 0], [1.44, 0.09]);
  slab(b, [-0.97, 0.9, -0.43], [0.97, 0.97, 0.43], 0.02, slabLook(DARK));
  for (const x of [-0.9, 0.9]) pipe(b, [[x * 1.03, 0.6, 0.24], [x * 1.12, 0.6, 0.24], [x * 1.12, 0.6, -0.24], [x * 1.03, 0.6, -0.24]], { radius: 0.022, sides: 4, paint: of('steelLight') });
  slab(b, [-0.93, 0.97, -0.4], [-0.02, 1.03, 0.42], 0.02, slabLook(SOFT));
  patch(b, floor(-0.47, 1.03, 0.02), [0, 0], [0.6, 0.44], of('graphite'), LIFT);
  patch(b, floor(0.47, 0.97, 0), [0, 0], [0.84, 0.76], of('graphiteDeep'), LIFT);
  b.at({ x: 0.47, y: 0.98, z: -0.38, pitch: -1.05 }, () => slab(b, [-0.45, 0, 0], [0.45, 0.05, 0.78], 0.015, slabLook(SOFT)));
  for (const [x, z, size] of [[0.26, 0.1, 0.2], [0.6, 0.02, 0.24], [0.42, 0.22, 0.16]] as const) crown(b, dice, [x, 1.0, z], [size, size * 0.72, size], ['graphiteLight', 'graphite', 'graphiteDeep'], 6);
  b.at({ x: 0.76, y: 0.98, z: 0.22, roll: -0.5, yaw: 0.4 }, () => slab(b, [-0.12, 0, -0.02], [0.12, 0.34, 0.02], 0, { front: of('straw'), back: of('strawDeep'), side: of('strawDeep'), top: of('cream') }));
});

const streetTree = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 29 + 3);
  moulded(b, [[-0.42, 0], [0.42, 0], [0.48, 0.5], [-0.48, 0.5]], -0.44, 0.44, 0.04, ENAMEL);
  for (const panel of [south(0, 0.2, 0.44), north(0, 0.2, -0.44)]) glint(b, panel, [0, 0], [0.62, 0.03], 'cyan');
  patch(b, floor(0, 0.5, 0), [0, 0], [0.76, 0.72], of('barkDeep'), LIFT);
  const top: Point = [dice(-0.12, 0.12), 1.9, dice(-0.1, 0.1)];
  trunk(b, [0, 0.48, 0], top, 0.08);
  for (const x of [-0.26, 0.26]) pipe(b, [[x, 0.5, -0.24], [x, 1.3, -0.2]], { radius: 0.018, sides: 4, paint: of('steelLight') });
  pipe(b, [[-0.26, 1.2, -0.2], [0, 1.2, 0.02], [0.26, 1.2, -0.2]], { radius: 0.014, sides: 3, paint: of('rubber') });
  crown(b, dice, [top[0], 2.3, top[2]], [0.62, 0.5, 0.58], OAK, 7);
  crown(b, dice, [top[0] + 0.32, 2.08, top[2] + 0.2], [0.36, 0.3, 0.36], OAK, 6);
  crown(b, dice, [top[0] - 0.34, 2.14, top[2] - 0.12], [0.36, 0.32, 0.34], OAK, 6);
});

const utilityPole = prop((b, moving, variant) => {
  const dice = diceOf(variant * 37 + 6);
  cuboid(b, [0, 0, 0], [0.36, 0.16, 0.36], 0.04, GREY);
  hull(b, [ringAt(0, 0.16, 0, 0.1), ringAt(0, 3.2, 0, 0.07)], byFacing(STEEL), [null, of('steelLight')]);
  for (const [y, reach] of [[2.96, 0.62], [2.6, 0.48]] as const) {
    slab(b, [-reach, y, 0.05], [reach, y + 0.08, 0.13], 0, slabLook(DARK));
    for (const x of [-reach + 0.08, reach - 0.08, 0.24, -0.24]) barrel(b, [x, y + 0.08, 0.09], [x, y + 0.22, 0.09], [[0, 0.028, of('graphiteLight')], [0.4, 0.05, of('enamel')], [0.6, 0.03, of('enamel')], [1, 0.045, of('enamel')]], { sides: 5, end: of('enamelDeep') });
  }
  const box = bolted(b, south(0, 1.62, 0.09), [0, 0], [0.34, 0.5], 0.17, 0.03, SOFT);
  louvres(b, box, [0, -0.12], [0.2, 0.14], 3, of('graphiteDeep'), LIFT);
  mark(b, slide(box, 0, 0.1), 'bolt', { size: 0.15, weight: 0.035, lift: LIFT }, of('hazard'));
  run(b, [[0.12, 1.86, 0.1], [0.12, 2.6, 0.08]], 0.026, 'graphiteLight');
  run(b, [[-0.1, 0.12, 0.1], [-0.1, 1.38, 0.12]], 0.03, 'graphiteLight');
  for (let flyer = 0; flyer < 5; flyer++) {
    const [y, side] = [0.62 + dice(0, 0.62), flyer % 3];
    const panel = side === 0 ? south(0, y, 0.102) : side === 1 ? east(0.102, y, 0) : west(-0.102, y, 0);
    paper(b, slide(panel, dice(-0.03, 0.03), 0, 0.004 * flyer), [0, 0], [dice(0.12, 0.17), dice(0.16, 0.22)], 2, pick(dice, ['graphite', 'crimson', 'teal'] as const));
  }
  cable(b, [0.52, 3.12, 0.09], [0.1, 1.86, 0.2], 0.5, 0.014, of('rubber'), 5);
  moving([-0.1, 1.9, 0.18], blink(2.2), (part) => beacon(part, [0, 0, 0], 'green', 0.026));
});

const PAINTWORK: readonly Finish[] = [TEAL, PLUM, RUST, BLUE, GREY, CRIMSON, ENAMEL, AMBER];

const parkedCar = prop((b, _moving, variant) => {
  const look = PAINTWORK[variant % PAINTWORK.length]!;
  const flat = variant % 3 === 1;
  for (const [x, z] of [[0.7, 1], [-0.7, 1], [0.7, -1], [-0.7, -1]] as const) {
    if (flat && x > 0 && z > 0) {
      cuboid(b, [x, 0, 0.38], [0.24, 0.2, 0.2], 0, STONE);
      continue;
    }
    const hub: Panel = z > 0 ? south(x, 0.25, 0.3) : north(x, 0.25, -0.3);
    hoop(b, hub, [0.13, 0.25], 0.17, 10, { face: of('rubber'), outer: of('graphiteDeep'), inner: of('graphite') });
    disc(b, slide(hub, 0, 0, 0.1), 0.14, 6, of('steel'), LIFT);
  }
  moulded(b, [[-1.02, 0.26], [1.0, 0.24], [1.1, 0.4], [1.02, 0.58], [0.6, 0.68], [-0.98, 0.76], [-1.08, 0.6]], -0.44, 0.44, 0.06, look);
  slab(b, [-0.98, 0.18, -0.38], [0.98, 0.3, 0.38], 0, slabLook(DARK));
  moulded(b, [[-0.92, 0.72], [0.58, 0.66], [0.16, 1.12], [-0.5, 1.2], [-0.84, 1.02]], -0.37, 0.37, 0.07, { ...DARK, top: look.top });
  const screenPanel = panelAt([0.36, 0.9, 0], [0.46, 0.42, 0], [-0.42, 0.46, 0]);
  patch(b, screenPanel, [0, 0], [0.6, 0.44], of('sheen'), LIFT);
  decal(b, screenPanel, [[-0.2, -0.22], [-0.08, -0.22], [0.12, 0.22], [0, 0.22]], of('blueLight'), LIFT * 2);
  paper(b, screenPanel, [0.16, -0.12], [0.12, 0.15], 2, 'crimson');
  pipe(b, [[0.6, 0.7, -0.26], [0.44, 0.86, -0.1]], { radius: 0.012, sides: 3, paint: of('rubber') });
  for (const panel of [south(-0.2, 0.92, 0.372), north(-0.2, 0.92, -0.372)]) {
    const way = panel.out[2] > 0 ? 1 : -1;
    decal(b, panel, way > 0 ? [[-0.56, -0.12], [0.5, -0.14], [0.24, 0.14], [-0.3, 0.17], [-0.52, 0.06]] : [[0.56, -0.12], [0.52, 0.06], [0.3, 0.17], [-0.24, 0.14], [-0.5, -0.14]], of('sheen'), LIFT);
    patch(b, panel, [way * -0.08, 0], [0.05, 0.3], of('graphite'), LIFT * 2);
  }
  for (const [z, way] of [[0.44, 1], [-0.44, -1]] as const) {
    const flank = panelAt([0, 0.5, z], [0, 0, way]);
    patch(b, flank, [0, -0.08], [0.94, 0.05], of('graphiteDeep'), LIFT);
    for (const x of [-0.42, 0.08]) patch(b, flank, [way * x, 0.02], [0.016, 0.26], of('graphiteDeep'), LIFT);
    patch(b, flank, [0, 0.08], [0.12, 0.03], of('steelLight'), LIFT);
  }
  const nose = panelAt([1.06, 0.49, 0], [0.9, 0.4, 0]);
  for (const z of [-0.28, 0.28]) patch(b, nose, [z, 0], [0.2, 0.06], of('enamelDeep'), LIFT);
  patch(b, nose, [0, 0], [0.24, 0.03], of('graphiteDeep'), LIFT);
  const tail = west(-1.08, 0.6, 0);
  patch(b, tail, [0, 0.02], [0.72, 0.05], of('crimson'), LIFT);
  patch(b, tail, [0, -0.1], [0.24, 0.09], of('ink'), LIFT);
});

interface BoothLook {
  readonly stripes: readonly [Hue, Hue];
  readonly sign?: string;
  readonly neon: Neon;
  readonly dim: Neon;
  readonly trim: Finish;
}

const TOP = 0.88;

function booth(b: ModelBuilder, { stripes: [first, second], sign, neon, dim, trim }: BoothLook): void {
  for (const x of [-0.8, 0.8]) cuboid(b, [x, 0, 0.06], [0.16, 0.08, 0.7], 0, DARK);
  cuboid(b, [0, 0.08, 0.1], [1.82, 0.7, 0.46], 0.03, trim);
  plate(b, south(0, 0.43, 0.33), [0, 0], [1.6, 0.46], 0.06, of('graphiteDeep'));
  slab(b, [-0.98, 0.78, -0.24], [0.98, TOP, 0.48], 0.025, slabLook(STEEL));
  glint(b, south(0, 0.83, 0.48), [0, 0], [1.84, 0.03], neon);
  for (const x of [-0.92, 0.92]) {
    slab(b, [x - 0.035, 0, -0.46], [x + 0.035, 2.12, -0.39], 0, slabLook(DARK));
    slab(b, [x - 0.03, TOP, 0.36], [x + 0.03, 1.92, 0.42], 0, slabLook(DARK));
  }
  slab(b, [-0.9, 0.9, -0.45], [0.9, 2.06, -0.41], 0, { front: of('graphite'), back: skin('corrugated', trim === TEAL ? 'teal' : 'rust', 1), side: of('graphiteDeep') });
  slab(b, [-0.88, 1.34, -0.42], [0.88, 1.38, -0.22], 0, slabLook(STEEL));
  b.at({ y: 2.04, z: 0.03, pitch: 0.2 }, () => {
    slab(b, [-1.02, -0.02, -0.56], [1.02, 0.03, 0.58], 0, { top: of(first), bottom: of('graphiteDeep'), front: of(first), back: of(first), side: of(first) });
    for (let strip = 0; strip < 5; strip++) patch(b, floor(-0.82 + strip * 0.41, 0.03, 0.01), [0, 0], [0.205, 1.14], of(second), LIFT);
  });
  slab(b, [-1.02, 1.74, 0.578], [1.02, 1.95, 0.598], 0, { front: of(first), back: of('graphiteDeep'), side: of(first), bottom: of('graphiteDeep') });
  for (let strip = 0; strip < 5; strip++) patch(b, south(-0.82 + strip * 0.41, 1.845, 0.598), [0, 0], [0.205, 0.21], of(second), LIFT);
  glint(b, under(0, 1.8, 0.2), [0, 0], [1.4, 0.05], 'warm', 0);
  if (!sign) return;
  const board = bolted(b, south(0, 2.34, 0.24), [0, 0], [1.24, 0.4], 0.12, 0.03, DARK);
  plate(b, board, [0, 0], [1.14, 0.31], 0.04, of('glass'));
  outlined(b, board, [0, 0], [1.12, 0.29], 0.04, 0.018, lit(dim), LIFT * 2);
  script(b, board, sign, { size: fitted(sign, 0.94, 0.21), lift: LIFT * 2 }, lit(neon));
  patch(b, north(0, 2.34, 0.24), [0, 0], [0.9, 0.22], of('graphiteDeep'), LIFT);
  for (const x of [-0.46, 0.46]) slab(b, [x - 0.025, 1.98, 0.24], [x + 0.025, 2.2, 0.3], 0, slabLook(STEEL));
}

function lantern(b: ModelBuilder, [x, y, z]: Point, neon: Neon, size = 0.13): void {
  pipe(b, [[x, y + size * 2.3, z], [x, y + size * 1.9, z]], { radius: 0.01, sides: 3, paint: of('rubber') });
  barrel(b, [x, y, z], [x, y + size * 2, z], [[0, size * 0.45, of('graphite')], [0.12, size * 0.7, lit(neon)], [0.5, size, lit(neon)], [0.88, size * 0.7, lit(neon)], [1, size * 0.45, of('graphite')]], { sides: 7, end: of('graphite') });
}

function pot(b: ModelBuilder, [x, y, z]: Point, radius: number, broth: Hue): void {
  barrel(b, [x, y, z], [x, y + radius * 1.5, z], [[0, radius * 0.92, of('steel')], [0.84, radius, of('steelLight')], [1, radius * 1.12, of('steelLight')]], { sides: 9, end: of(broth) });
}

function bowlOf(b: ModelBuilder, [x, y, z]: Point, hue: Hue, broth: Hue, radius = 0.1): void {
  barrel(b, [x, y, z], [x, y + radius * 0.9, z], [[0, radius * 0.5, of(hue)], [0.6, radius * 0.95, of(hue)], [1, radius, of('ink')]], { sides: 7, end: of(broth) });
}

function fruit(b: ModelBuilder, [x, y, z]: Point, radius: number, hue: Hue): void {
  barrel(b, [x, y, z], [x, y + radius * 2, z], [[0, radius * 0.5, of(hue)], [0.5, radius, of(hue)], [1, radius * 0.45, of(hue)]], { sides: 5, end: of('leaf') });
}

const foodStall = prop((b, moving) => {
  booth(b, { stripes: ['leaf', 'cream'], sign: 'RAMEN', neon: 'pink', dim: 'dimPink', trim: TEAL });
  for (const x of [-0.62, -0.24]) pot(b, [x, TOP, -0.02], 0.15, 'hazardDeep');
  pipe(b, curve([[-0.7, TOP + 0.26, 0.0], [-0.58, TOP + 0.4, 0.04], [-0.44, TOP + 0.52, 0.02]], 2), { radius: 0.012, sides: 4, paint: of('steelLight') });
  for (const [x, hue] of [[0.14, 'crimson'], [0.4, 'navy'], [0.66, 'crimson']] as const) bowlOf(b, [x, TOP, 0.28], hue, 'ochre');
  for (const x of [0.3, 0.5]) for (let layer = 0; layer < 3; layer++) barrel(b, [x, 1.38 + layer * 0.045, -0.32], [x, 1.42 + layer * 0.045, -0.32], [[0, 0.06, of('cream')], [1, 0.09, of('ink')]], { sides: 6, end: of('cream') });
  for (const x of [-0.7, -0.5, -0.3]) barrel(b, [x, 1.38, -0.32], [x, 1.6, -0.32], [[0, 0.045, of(x < -0.6 ? 'crimson' : 'ochre')], [0.7, 0.045, of(x < -0.6 ? 'crimson' : 'ochre')], [1, 0.018, of('graphite')]], { sides: 6, end: of('graphite') });
  mark(b, south(0, 0.43, 0.33), 'wave', { x: -0.42, size: 0.17, weight: 0.036, lift: LIFT * 2 }, lit('pink'));
  mark(b, south(0, 0.43, 0.33), 'wave', { x: 0.42, size: 0.17, weight: 0.036, lift: LIFT * 2 }, lit('pink'));
  for (const x of [-0.78, 0.78]) lantern(b, [x, 1.4, 0.56], 'warm', 0.12);
  steam(moving, [-0.43, TOP + 0.3, 0], 0.6, 0.09);
});

const STOCK = [
  { sign: 'FRUIT', neon: 'pink', dim: 'dimPink', stripes: ['rose', 'cream'], trim: PLUM },
  { sign: 'MODS', neon: 'cyan', dim: 'dimCyan', stripes: ['blue', 'enamelDeep'], trim: BLUE },
  { sign: 'SOUP', neon: 'amber', dim: 'dimWarm', stripes: ['ochre', 'cream'], trim: RUST },
] as const satisfies readonly BoothLook[];

const streetStall = prop((b, moving, variant) => {
  const dice = diceOf(variant * 19 + 7);
  const kind = variant % STOCK.length;
  booth(b, STOCK[kind]!);
  lantern(b, [variant % 2 ? -0.8 : 0.8, 1.42, 0.54], kind === 1 ? 'cold' : 'warm', 0.1);
  const front = south(0, 0.43, 0.33);
  if (kind === 0) {
    for (const x of [-0.5, 0, 0.5]) {
      decal(b, front, chamfered([x, -0.03], [0.24, 0.24], 0.07), of(x === 0 ? 'crimson' : 'hazard'), LIFT * 2);
      decal(b, front, [[x, 0.08], [x + 0.13, 0.1], [x + 0.1, 0.18]], of('leafLight'), LIFT * 2);
    }
    for (const [tray, hue] of (['hazard', 'crimson', 'leafLight', 'hazard'] as const).entries()) {
      const x = -0.69 + tray * 0.46;
      b.at({ x, y: TOP, z: 0.1, pitch: 0.24 }, () => {
        slab(b, [-0.2, 0.02, -0.22], [0.2, 0.1, 0.26], 0, slabLook({ face: of('strawDeep'), top: of('barkDeep'), under: of('barkDeep'), side: of('strawDeep') }));
        for (let row = 0; row < 2; row++) for (let column = 0; column < 3; column++) fruit(b, [-0.12 + column * 0.12 + dice(-0.01, 0.01), 0.08, -0.1 + row * 0.2], 0.062, hue);
      });
    }
    crown(b, dice, [0.5, 1.5, -0.32], [0.16, 0.1, 0.1], OAK, 5);
  } else if (kind === 1) {
    chevronRow(b, front, [0, -0.17], 12, [0.12, 0.06], of('steel'), LIFT * 2);
    for (const x of [-0.45, 0.45]) mark(b, front, 'bolt', { x, y: 0.05, size: 0.24, weight: 0.05, lift: LIFT * 2 }, lit('cyan'));
    for (const y of [0.02, 0.09]) patch(b, front, [0, y], [0.44, 0.026], lit('dimCyan'), LIFT * 2);
    for (const [index, neon] of (['cyan', 'lime', 'pink', 'amber'] as const).entries()) {
      const x = -0.69 + index * 0.46;
      const tray = bolted(b, panelAt([x, TOP + 0.08, 0.12], [0, 0.94, 0.34], [0, 0.34, -0.94]), [0, 0], [0.36, 0.34], 0.06, 0.015, DARK);
      for (const [u, v] of [[-0.1, 0.08], [0.02, 0.08], [0.11, -0.04], [-0.08, -0.07]] as const) patch(b, tray, [u, v], [0.07, 0.09], u > 0 ? lit(neon) : of('steelLight'), LIFT);
    }
    for (const x of [-0.6, -0.2, 0.25, 0.62]) readout(b, south(x, 1.54, -0.41), [0, 0], [0.24, 0.18], x < 0 ? 'cyan' : 'lime', Math.round(x * 10) + 8);
  } else {
    for (const x of [-0.42, 0, 0.42]) mark(b, front, 'wave', { x, size: 0.15, weight: 0.034, lift: LIFT * 2 }, lit(x === 0 ? 'warm' : 'amber'));
    for (const x of [-0.56, 0]) pot(b, [x, TOP, 0.02], 0.17, x < 0 ? 'leaf' : 'hazardDeep');
    for (const x of [0.4, 0.68]) bowlOf(b, [x, TOP, 0.26], 'cream', 'hazardDeep');
    for (let layer = 0; layer < 4; layer++) barrel(b, [0.56, TOP + layer * 0.045, -0.06], [0.56, TOP + 0.04 + layer * 0.045, -0.06], [[0, 0.06, of('cream')], [1, 0.09, of('ink')]], { sides: 6, end: of('cream') });
    steam(moving, [-0.28, TOP + 0.3, 0.02], 0.6, 0.09);
  }
  crown(b, dice, [-0.74, 0.12, 0.62], [0.12, 0.13, 0.1], ['graphiteLight', 'graphite', 'graphiteDeep'], 5);
});

const marketStall = prop((b, moving) => {
  booth(b, { stripes: ['tealDeep', 'moss'], neon: 'lime', dim: 'dimGreen', trim: RUST });
  b.at({ y: 2.04, z: 0.03, pitch: 0.2 }, () => script(b, floor(0, 0.03, 0.06), 'LIN', { size: 0.62, weight: 0.12, lift: LIFT * 2 }, of('ink')));
  const dice = diceOf(41);
  for (let straw = 0; straw < 12; straw++) {
    const angle = (straw / 12) * Math.PI * 2;
    b.at({ x: 0.36 + Math.cos(angle) * 0.18, y: TOP + 0.02, z: 0.08 + Math.sin(angle) * 0.14, yaw: -angle + 0.6, roll: dice(0.2, 0.7) }, () => slab(b, [-0.03, 0, -0.02], [0.2, 0.04, 0.02], 0, of(straw % 2 ? 'straw' : 'strawDeep')));
  }
  disc(b, floor(0.36, TOP, 0.08), 0.17, 8, of('barkDeep'), LIFT);
  for (const [x, z] of [[0.3, 0.06], [0.42, 0.1]] as const) glint(b, floor(x, TOP + 0.03, z), [0, 0], [0.03, 0.03], 'amber');
  b.at({ x: -0.5, y: TOP, z: 0.06, yaw: 0.3 }, () => cuboid(b, [0, 0, 0], [0.4, 0.2, 0.3], 0, WOOD));
  b.at({ x: -0.62, y: 0.06, z: 0.6, yaw: -0.4, roll: 0.5 }, () => cuboid(b, [0, 0.03, 0], [0.32, 0.2, 0.26], 0, WOOD));
  for (const [x, z] of [[-0.3, 0.64], [0.1, 0.68], [0.5, 0.62]] as const) fruit(b, [x, 0, z], 0.055, x > 0 ? 'crimson' : 'hazard');
  lantern(b, [-0.8, 1.42, 0.54], 'lime', 0.09);
  moving([0.36, TOP + 0.02, 0.08], drift('y', 0.012, 2.4), (part) => crown(part, diceOf(9), [0, 0.05, 0], [0.1, 0.07, 0.08], ['bark', 'barkDeep', 'barkDeep'], 6));
});

const checkpointBarrier = prop((b, moving) => {
  cuboid(b, [-0.36, 0, 0], [0.34, 0.1, 0.42], 0.025, DARK);
  moulded(b, chamfered([-0.36, 0.55], [0.26, 0.9], 0.05), -0.14, 0.14, 0.03, ENAMEL);
  const face = south(-0.36, 0.55, 0.14);
  mark(b, slide(face, 0, 0.07), 'directorate', { size: 0.12, weight: 0.026, lift: LIFT }, of('graphite'));
  hatchTape(b, slide(face, 0, -0.3), [0, 0], [0.2, 0.12]);
  louvres(b, face, [0, -0.12], [0.16, 0.12], 3, of('graphiteDeep'), LIFT);
  cuboid(b, [0.42, 0, 0], [0.18, 0.06, 0.26], 0, DARK);
  slab(b, [0.38, 0.06, -0.04], [0.46, 0.78, 0.04], 0, slabLook(STEEL));
  for (const x of [0.36, 0.48]) slab(b, [x - 0.02, 0.76, -0.05], [x + 0.02, 0.92, 0.05], 0, slabLook(DARK));
  moving([-0.36, 0.84, 0], sway('z', 0.012, 1.3), (part) => {
    slab(part, [-0.12, -0.07, -0.18], [0.12, 0.07, 0.18], 0.02, slabLook(DARK));
    slab(part, [0.12, -0.05, -0.03], [0.88, 0.05, 0.03], 0, { front: of('ink'), back: of('ink'), top: of('ink'), bottom: of('enamelDeep'), side: of('crimson') });
    for (const x of [0.2, 0.46, 0.72]) for (const panel of [south(x, 0, 0.03), north(x, 0, -0.03), floor(x, 0.05, 0)]) patch(part, panel, [0, 0], [0.13, panel.out[1] > 0.5 ? 0.06 : 0.1], of('crimson'), LIFT);
  });
  moving([-0.36, 1.0, 0], blink(2.4, 0, -0.5), (part) => beacon(part, [0, 0, 0], 'red', 0.05));
});

const steamVent = prop((b, moving) => {
  slab(b, [-0.42, 0, -0.42], [0.42, 0.035, 0.42], 0, { top: of('steel'), side: of('graphite'), front: of('graphite'), back: of('graphite') });
  const top = floor(0, 0.035, 0);
  patch(b, top, [0, 0], [0.68, 0.68], of('graphiteDeep'), LIFT);
  for (let bar = 0; bar < 6; bar++) patch(b, top, [0, -0.275 + bar * 0.11], [0.68, 0.045], of(bar % 2 ? 'steelLight' : 'steel'), LIFT * 2);
  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [0.38, 0.38], [-0.38, 0.38]] as const) patch(b, top, [x, z], [0.045, 0.045], of('hazard'), LIFT);
  steam(moving, [0, 0.08, 0], 1.15, 0.15);
});

interface Stroke {
  readonly path: Outline;
  readonly closed?: boolean;
}

const ART = {
  bowl: [{ path: [[-0.27, 0.03], [0.27, 0.03], [0.15, -0.2], [-0.15, -0.2]], closed: true }, { path: [[-0.12, 0.09], [-0.07, 0.15], [-0.12, 0.22]] }, { path: [[0.05, 0.09], [0.1, 0.15], [0.05, 0.22]] }],
  heart: [{ path: [[0, -0.23], [0.26, 0.05], [0.22, 0.17], [0.11, 0.2], [0, 0.09], [-0.11, 0.2], [-0.22, 0.17], [-0.26, 0.05]], closed: true }],
  eye: [{ path: [[-0.31, 0], [-0.13, 0.15], [0.13, 0.15], [0.31, 0], [0.13, -0.15], [-0.13, -0.15]], closed: true }, { path: chamfered([0, 0], [0.16, 0.16], 0.05), closed: true }],
  glass: [{ path: [[-0.22, 0.21], [0.22, 0.21], [0, -0.02]], closed: true }, { path: [[0, -0.04], [0, -0.21]] }, { path: [[-0.12, -0.21], [0.12, -0.21]] }, { path: [[0.06, 0.12], [0.2, 0.3]] }],
} as const satisfies Readonly<Record<string, readonly Stroke[]>>;

type Motif = { readonly word: string } | { readonly art: keyof typeof ART };

const EATS: readonly Motif[] = [{ word: 'EAT' }, { art: 'bowl' }, { word: 'OPEN' }, { art: 'heart' }, { word: '24H' }, { art: 'eye' }, { word: 'EAT' }, { art: 'bowl' }];
const BARS: readonly Motif[] = [{ word: 'BAR' }, { art: 'glass' }];

const tubeSign = (neon: Neon, dim: Neon, motifs: readonly Motif[]): PropDesign => prop((b, moving, variant) => {
  const motif = motifs[variant % motifs.length]!;
  for (const x of [-0.3, 0.3]) slab(b, [x - 0.03, 1.36, WALL], [x + 0.03, 1.72, WALL + 0.1], 0, slabLook(STEEL));
  const board = bolted(b, south(0, 1.54, WALL + 0.06), [0, 0], [0.92, 0.64], 0.08, 0.025, DARK);
  plate(b, board, [0, 0], [0.84, 0.56], 0.06, of('glass'));
  outlined(b, board, [0, 0], [0.8, 0.52], 0.07, 0.024, lit(dim), LIFT * 2);
  cable(b, [0.36, 1.84, WALL + 0.04], [0.45, 1.3, WALL + 0.04], 0.12, 0.016, of('rubber'), 4);
  const dead = 'word' in motif ? (variant * 5 + 1) % (motif.word.length + 1) : -1;
  const size = 'word' in motif ? fitted(motif.word, 0.64, 0.3) : 0;
  const tube = (part: ModelBuilder, panel: Panel, paint: (index: number) => Paint, lift: number): void => {
    if ('word' in motif) lettering(part, panel, motif.word, size, paint, { weight: 0.045, lift });
    else ART[motif.art].forEach((stroke: Stroke, index) => ribbon(part, panel, stroke.path, 0.042, paint(index), { closed: stroke.closed ?? false, lift }));
  };
  tube(b, board, () => lit(dim), LIFT * 2);
  moving([0, 1.54, WALL + 0.14], buzz(), (part) => tube(part, south(0, 0, 0), (index) => (index === dead ? of('graphiteLight') : lit(neon)), LIFT * 3));
});

const floodMast = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.62, 0.16, 0.56], 0.05, GREY);
  hatchTape(b, south(0, 0.08, 0.28), [0, 0], [0.5, 0.08]);
  hull(b, [ringAt(0, 0.16, 0, 0.13), ringAt(0, 0.5, 0, 0.1), ringAt(0, 2.5, 0, 0.065)], byFacing(STEEL), [null, of('steelLight')]);
  const box = bolted(b, south(0, 0.86, 0.09), [0, 0], [0.24, 0.32], 0.1, 0.02, SOFT);
  mark(b, box, 'directorate', { y: 0.04, size: 0.1, weight: 0.022, lift: LIFT }, of('ink'));
  glint(b, box, [0, -0.09], [0.14, 0.03], 'green');
  for (let rung = 0; rung < 6; rung++) slab(b, [-0.1, 1.2 + rung * 0.2, -0.12], [0.1, 1.225 + rung * 0.2, -0.09], 0, of('steelLight'));
  slab(b, [-0.46, 2.4, -0.06], [0.46, 2.5, 0.06], 0.02, slabLook(DARK));
  for (const y of [2.42, 2.72]) for (const x of [-0.27, 0.27]) b.at({ x, y, z: 0.06, pitch: 0.42 }, () => {
    slab(b, [-0.19, -0.12, 0], [0.19, 0.12, 0.13], 0.03, slabLook(SOFT));
    patch(b, south(0, 0, 0.13), [0, 0], [0.3, 0.17], lit('cold'), LIFT);
    louvres(b, north(0, 0, 0), [0, 0], [0.26, 0.14], 3, of('graphiteDeep'), LIFT);
  });
  slab(b, [-0.04, 2.5, -0.04], [0.04, 2.82, 0.04], 0, slabLook(DARK));
  cable(b, [0.06, 2.4, -0.06], [0.08, 0.98, 0.08], 0.1, 0.018, of('rubber'), 5);
  moving([0, 2.82, 0], blink(1.9), (part) => beacon(part, [0, 0, 0], 'red', 0.036));
});

const holoBillboard = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.62, 0.14, 0.42], 0.04, DARK);
  moulded(b, [[-0.13, 0.14], [0.13, 0.14], [0.08, 0.98], [-0.08, 0.98]], -0.08, 0.08, 0.02, SOFT);
  glint(b, south(0, 0.54, 0.08), [0, 0], [0.04, 0.6], 'cyan');
  for (const y of [0.98, 2.56]) {
    slab(b, [-0.6, y, -0.09], [0.6, y + 0.11, 0.09], 0.025, slabLook(DARK));
    for (const panel of [south(0, y + 0.055, 0.09), north(0, y + 0.055, -0.09)]) glint(b, panel, [0, 0], [1.02, 0.03], 'cyan');
  }
  for (const x of [-0.57, 0.57]) slab(b, [x - 0.03, 1.09, -0.05], [x + 0.03, 2.56, 0.05], 0, slabLook(SOFT));
  for (const panel of [south(0, 1.825, 0), north(0, 1.825, 0)]) patch(b, panel, [0, 0], [1.06, 1.46], pane('blue', 0.5), LIFT);
  const shows = (from: number): PropMotion => both(turns(0.13, from), drift('y', 0.015, 1.4));
  moving([0, 1.825, 0], shows(0), (part) => {
    for (const panel of [south(0, 0, 0.02), north(0, 0, -0.02)]) {
      mark(part, slide(panel, 0, 0.2), 'directorate', { size: 0.5, weight: 0.1, lift: 0 }, lit('cyan'));
      outlined(part, panel, [0, 0.2], [0.94, 0.84], 0.12, 0.026, lit('cold'), 0);
      for (const [row, wide] of [0.84, 0.6, 0.72].entries()) patch(part, panel, [0, -0.36 - row * 0.12], [wide, 0.05], lit(row === 1 ? 'orange' : 'cyan'), 0);
    }
  });
  moving([0, 1.825, 0], shows(0.5), (part) => {
    for (const panel of [south(0, 0, 0.02), north(0, 0, -0.02)]) {
      script(part, slide(panel, 0, 0.38), 'HOME', { size: 0.24, lift: 0 }, lit('pink'));
      hoop(part, slide(panel, 0, -0.06), [0.17, 0.23], 0, 14, { face: lit('amber') });
      script(part, slide(panel, 0, -0.5), 'BY TEN', { size: 0.17, lift: 0 }, lit('cold'));
    }
  });
});

export function flame(moving: Moving, at: Point, size: number): void {
  for (const [x, z, reach, rate] of [[0, 0, 1, 1], [0.4, 0.22, 0.62, 1.7], [-0.36, 0.2, 0.74, 1.4], [0.04, -0.4, 0.6, 1.9]] as const) {
    moving([at[0] + x * size, at[1], at[2] + z * size], flicker(rate), (b) => {
      const [half, tall] = [size * 0.46 * (0.4 + reach * 0.6), size * 2 * reach];
      const rings = [ringAt(0, 0, 0, half * 0.8), ringAt(0, tall * 0.26, 0, half), ringAt(half * 0.1, tall * 0.62, 0, half * 0.58), ringAt(half * 0.24, tall, 0, 0.012)];
      hull(b, rings, (_facing, band) => lit((['warm', 'amber', 'orange'] as const)[band]!));
    });
  }
}

const burnBarrel = prop((b, moving) => {
  barrel(b, [0, 0, 0], [0, 0.8, 0], [[0, 0.27, of('graphiteDeep')], [0.05, 0.28, of('rustDeep')], [0.3, 0.28, of('rust')], [0.34, 0.3, of('rustLight')], [0.38, 0.28, of('rust')], [0.64, 0.28, of('rust')], [0.68, 0.3, of('rustLight')], [0.72, 0.28, of('graphite')], [1, 0.29, of('graphite')]], { sides: 10, flat: true, end: lit('orange') });
  hoop(b, floor(0, 0.8, 0), [0.23, 0.3], 0.03, 10, { face: of('steel'), outer: of('graphiteLight'), inner: of('graphiteDeep') });
  for (const angle of [0.3, 1.5, 2.8, 4.1, 5.2]) {
    const out: Point = [Math.sin(angle), 0, Math.cos(angle)];
    plate(b, panelAt([out[0] * 0.275, 0.18, out[2] * 0.275], out), [0, 0], [0.09, 0.09], 0.024, lit('orange'), 0.014);
  }
  b.at({ x: 0.08, y: 0.62, z: -0.06, roll: -0.4, pitch: 0.24 }, () => slab(b, [-0.03, 0, -0.03], [0.03, 0.5, 0.03], 0, slabLook(WOOD)));
  b.at({ x: -0.1, y: 0.62, z: 0.02, roll: 0.36, yaw: 0.8 }, () => slab(b, [-0.035, 0, -0.03], [0.035, 0.44, 0.03], 0, slabLook(WOOD)));
  flame(moving, [0, 0.8, 0], 0.27);
  for (const [index, [x, z]] of ([[0.08, 0.02], [-0.07, 0.06]] as const).entries()) moving([x, 0.9, z], rise(1.1, 0.5, index * 0.5), (part) => slab(part, [-0.014, -0.014, -0.014], [0.014, 0.014, 0.014], 0, lit('amber')));
});

const shopAwning = prop((b, _moving, variant) => {
  const [first, second] = ([['crimson', 'cream'], ['teal', 'cream'], ['plum', 'straw'], ['navy', 'enamelDeep']] as const)[variant % 4]!;
  slab(b, [-0.5, 2.24, WALL], [0.5, 2.34, WALL + 0.08], 0, slabLook(STEEL));
  b.at({ y: 2.28, z: WALL + 0.06, pitch: 0.42 }, () => {
    slab(b, [-0.5, -0.015, 0], [0.5, 0.02, 0.96], 0, { top: of(first), bottom: of('graphiteDeep'), front: of(first), side: of(first), back: null });
    for (const x of [-0.375, -0.125, 0.125, 0.375]) if (Math.round((x + 0.375) * 4) % 2 === 0) patch(b, floor(x, 0.02, 0.48), [0, 0], [0.25, 0.96], of(second), LIFT);
  });
  for (let flap = 0; flap < 4; flap++) slab(b, [-0.5 + flap * 0.25, 1.7, 0.425], [-0.25 + flap * 0.25, 1.9, 0.445], 0, { front: of(flap % 2 ? first : second), back: of('graphiteDeep'), side: of(first), bottom: of('graphiteDeep') });
  for (const x of [-0.47, 0.47]) pipe(b, [[x, 1.72, WALL + 0.02], [x, 1.88, 0.4]], { radius: 0.018, sides: 4, paint: of('steelLight') });
  glint(b, south(0, 2.18, WALL + 0.02), [0, 0], [0.9, 0.03], 'warm');
});

const securityCamera = prop((b, moving) => {
  const plateFace = bolted(b, onWall(0, 1.66), [0, 0], [0.28, 0.34], 0.07, 0.025, DARK);
  mark(b, plateFace, 'directorate', { y: -0.1, size: 0.07, weight: 0.018, lift: LIFT }, of('ink'));
  pipe(b, [[0, 1.74, WALL + 0.06], [0, 1.76, WALL + 0.3]], { radius: 0.032, sides: 5, paint: of('steel') });
  cable(b, [0.09, 1.8, WALL + 0.04], [0.04, 1.72, WALL + 0.34], 0.1, 0.014, of('rubber'), 4);
  moving([0, 1.7, WALL + 0.34], sway('y', 0.5, 0.45), (part) => part.at({ pitch: 0.36 }, () => {
    cuboid(part, [0, -0.09, 0.1], [0.19, 0.19, 0.46], 0.03, ENAMEL);
    slab(part, [-0.115, 0.03, 0.16], [0.115, 0.115, 0.38], 0.02, slabLook(DARK));
    patch(part, floor(0, 0.1, -0.02), [0, 0], [0.13, 0.05], of('hazard'), LIFT);
    glint(part, floor(0, 0.115, 0.27), [0, 0], [0.05, 0.12], 'dimCyan');
    barrel(part, [0, 0, 0.32], [0, 0, 0.42], [[0, 0.07, of('graphite')], [1, 0.082, of('graphite')]], { sides: 8, end: of('glass') });
    disc(part, south(0, 0, 0.42), 0.04, 6, lit('cyan'), LIFT);
  }));
  moving([0.1, 1.79, WALL + 0.08], blink(2.4), (part) => glint(part, south(0, 0, 0), [0, 0], [0.035, 0.035], 'red'));
});

const noticeBoard = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 13 + 2);
  const board = bolted(b, onWall(0, 1.18), [0, 0], [0.86, 0.94], 0.09, 0.025, DARK);
  patch(b, board, [0, -0.04], [0.74, 0.76], of(pick(dice, ['strawDeep', 'tealDeep', 'bark'] as const)), LIFT);
  slab(b, [-0.46, 1.62, WALL], [0.46, 1.68, WALL + 0.2], 0, slabLook(SOFT));
  glint(b, south(0, 1.6, WALL + 0.09), [0, 0], [0.72, 0.028], 'cyan');
  const notice = slide(board, -0.17 + dice(-0.02, 0.02), 0.12, LIFT);
  patch(b, notice, [0, 0], [0.3, 0.38], of('ink'), LIFT);
  patch(b, notice, [0, 0.14], [0.3, 0.1], of('hazard'), LIFT * 2);
  mark(b, slide(notice, 0, 0.14), 'directorate', { size: 0.06, weight: 0.014, lift: LIFT * 3 }, of('graphite'));
  for (const [row, wide] of [0.22, 0.24, 0.16].entries()) patch(b, notice, [0, 0.03 - row * 0.065], [wide, 0.026], of('graphite'), LIFT * 2);
  paper(b, slide(board, 0.2, 0.16 + dice(-0.03, 0.03), LIFT), [0, 0], [0.2, 0.26], 3, 'teal');
  paper(b, slide(board, 0.18 + dice(-0.02, 0.02), -0.2, LIFT), [0, 0], [0.24, 0.22], 2, 'crimson');
  paper(b, slide(board, -0.18, -0.26 + dice(-0.02, 0.02), LIFT), [0, 0], [0.22, 0.18], 2);
  for (const [x, y, hue] of [[0.2, 0.28, 'crimson'], [0.18, -0.1, 'hazard'], [-0.18, -0.18, 'tealLight']] as const) patch(b, slide(board, x, y, LIFT * 2), [0, 0], [0.035, 0.035], of(hue), LIFT * 2);
});

const directorateSign = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.86, 0.09, 0.4], 0.03, DARK);
  for (const x of [-0.36, 0.36]) slab(b, [x - 0.04, 0.09, -0.05], [x + 0.04, 1.8, 0.05], 0, slabLook(STEEL));
  moulded(b, chamfered([0, 1.24], [0.94, 1.1], 0.06), -0.06, 0.06, 0.02, ENAMEL);
  for (const panel of [south(0, 1.24, 0.06), north(0, 1.24, -0.06)]) {
    patch(b, panel, [0, 0.4], [0.86, 0.2], of('hazard'), LIFT);
    mark(b, slide(panel, 0, 0.12), 'directorate', { size: 0.24, weight: 0.05, lift: LIFT }, of('graphite'));
    for (const [row, wide] of [0.68, 0.6, 0.7, 0.44].entries()) {
      patch(b, panel, [-0.36, -0.12 - row * 0.09], [0.04, 0.04], of('crimson'), LIFT);
      patch(b, panel, [-0.31 + wide / 2, -0.12 - row * 0.09], [wide, 0.03], of('graphiteLight'), LIFT);
    }
    script(b, slide(panel, 0, 0.4), 'HOLD', { size: 0.12, lift: LIFT * 2 }, of('graphiteDeep'));
  }
  slab(b, [-0.5, 1.8, -0.1], [0.5, 1.86, 0.14], 0, slabLook(DARK));
  moving([0.38, 1.86, 0], blink(2.1), (part) => beacon(part, [0, 0, 0], 'orange', 0.035));
});

const BAGS: readonly (readonly [Hue, Hue, Hue])[] = [['graphiteLight', 'graphite', 'graphiteDeep'], ['graphiteLight', 'graphiteDeep', 'graphiteDeep'], ['tealLight', 'teal', 'tealDeep'], ['graphiteLight', 'graphite', 'graphiteDeep']];

function sack(b: ModelBuilder, seed: number, [x, y, z]: Point, size: number, tones: readonly [Hue, Hue, Hue]): void {
  const dice = diceOf(seed);
  hull(b, lump(dice, [x, y, z], [size, size * 1.1, size], 7, [[0, 0.7], [0.3, 1], [0.72, 0.8], [1, 0.22]], 0.1), byFacing({ face: of(tones[1]), top: of(tones[0]), under: of(tones[2]), side: of(tones[2]) }), [null, of(tones[1])]);
  barrel(b, [x, y + size * 1.04, z], [x + size * 0.1, y + size * 1.36, z], [[0, size * 0.12, of('hazard')], [0.3, size * 0.1, of(tones[1])], [1, size * 0.24, of(tones[0])]], { sides: 5, end: of(tones[2]) });
}

const trashBags = prop((b, moving, variant) => {
  const dice = diceOf(variant * 11 + 9);
  const tones = (): readonly [Hue, Hue, Hue] => pick(dice, BAGS);
  sack(b, variant + 20, [-0.24, 0, -0.14], dice(0.3, 0.36), tones());
  sack(b, variant + 30, [0.26, 0, -0.18], dice(0.26, 0.32), tones());
  sack(b, variant + 40, [0.02, 0.36, -0.12], dice(0.24, 0.28), tones());
  b.at({ x: 0.36, y: 0, z: 0.28, yaw: dice(-0.5, 0.5) }, () => {
    cuboid(b, [0, 0, 0], [0.3, 0.2, 0.24], 0, { face: of('straw'), top: of('cream'), under: of('strawDeep'), side: of('strawDeep') });
    patch(b, floor(0, 0.2, 0), [0, 0], [0.05, 0.24], of('strawDeep'), LIFT);
  });
  moving([-0.06, 0, 0.26], both(sway('z', 0.05, 5.2), sway('x', 0.03, 3.7)), (part) => sack(part, variant + 50, [0, 0, 0], 0.25, BAGS[variant % 3]!));
});

const parkedBike = prop((b, _moving, variant) => {
  const tones = [TEAL, PLUM, RUST, GREY, BLUE] as const;
  b.at({ yaw: Math.PI / 2, scale: 0.9, roll: 0 }, () => bike(b, { tank: tones[variant % tones.length]!, pack: DARK, rims: null }));
  const socket = south(-0.02, 0.5, 0.13);
  plate(b, socket, [0, 0], [0.24, 0.2], 0.03, of('graphiteDeep'), 0.02);
  pipe(b, curve([[-0.04, 0.5, 0.15], [0.02, 0.36, 0.26], [0.12, 0.3, 0.24]], 2), { radius: 0.012, sides: 3, paint: of('crimson') });
  pipe(b, curve([[0.74, 0.34, 0.1], [0.98, 0.14, 0.22], [1.0, 0.03, 0.02], [0.74, 0.04, -0.14], [0.7, 0.3, -0.1]], 2), { radius: 0.022, sides: 4, paint: (segment) => of(segment % 2 ? 'steelLight' : 'graphiteLight') });
});

const BLADES: readonly { readonly word: string; readonly art?: keyof typeof ART; readonly neon: Neon; readonly dim: Neon; readonly look: Finish }[] = [
  { word: 'HOTEL', neon: 'pink', dim: 'dimPink', look: PLUM },
  { word: 'BAR', art: 'glass', neon: 'cyan', dim: 'dimCyan', look: DARK },
  { word: 'RAMEN', neon: 'amber', dim: 'dimWarm', look: CRIMSON },
  { word: 'CLUB', neon: 'violet', dim: 'dimViolet', look: DARK },
  { word: 'BAR', art: 'heart', neon: 'pink', dim: 'dimPink', look: DARK },
  { word: 'HOTEL', neon: 'cyan', dim: 'dimCyan', look: BLUE },
  { word: 'EAT', art: 'bowl', neon: 'lime', dim: 'dimGreen', look: TEAL },
  { word: 'CLUB', neon: 'pink', dim: 'dimPink', look: PLUM },
];

const bladeSign = prop((b, moving, variant) => {
  const { word, art, neon, dim, look } = BLADES[variant % BLADES.length]!;
  const [bottom, top] = [2.3, 5.16];
  const middle = (bottom + top) / 2;
  slab(b, [-0.1, bottom, WALL + 0.12], [0.1, top, 0.4], 0.03, slabLook(look));
  for (const y of [bottom + 0.4, top - 0.4]) {
    slab(b, [-0.05, y - 0.05, WALL], [0.05, y + 0.05, WALL + 0.14], 0, slabLook(STEEL));
    slab(b, [-0.14, y - 0.12, WALL], [0.14, y + 0.12, WALL + 0.04], 0, slabLook(DARK));
  }
  glint(b, south(0, middle, 0.4), [0, 0], [0.05, top - bottom - 0.2], neon);
  const count = word.length + (art ? 1 : 0);
  const pitch = Math.min(0.62, (top - bottom - 0.24) / count);
  const size = Math.min(0.44, pitch * 0.74);
  const working = (index: number): boolean => (index * 5 + variant * 3) % 4 !== 1;
  for (const [side, panel] of [east(0.1, middle, 0.01), west(-0.1, middle, 0.01)].entries()) {
    patch(b, panel, [0, 0], [0.62, top - bottom - 0.14], of('glass'), LIFT);
    outlined(b, panel, [0, 0], [0.6, top - bottom - 0.16], 0.05, 0.02, lit(dim), LIFT * 2);
    [...word].forEach((letter, index) => {
      const at = slide(panel, 0, (count - 1) * pitch * 0.5 - index * pitch);
      script(b, at, letter, { size, weight: 0.07, lift: LIFT * 2 }, working(index) ? lit(neon) : lit(dim));
    });
    if (!art) continue;
    const foot: Point = [side === 0 ? 0.1 : -0.1, middle - (count - 1) * pitch * 0.5, 0.01];
    moving(foot, buzz(0.8), (part) => ART[art].forEach((stroke: Stroke) => ribbon(part, side === 0 ? east(0, 0, 0) : west(0, 0, 0), stroke.path, 0.045, lit(neon === 'cyan' ? 'pink' : 'cold'), { closed: stroke.closed ?? false, lift: LIFT * 2 })));
  }
  if (art) return;
  moving([0, top, 0.14], buzz(0.6), (part) => {
    slab(part, [-0.06, 0, -0.3], [0.06, 0.05, 0.2], 0, lit(neon));
  });
});

const acUnit = prop((b, _moving, variant) => {
  const look = [ENAMEL, GREY, ENAMEL, SOFT][variant % 4]!;
  for (const x of [-0.28, 0.28]) {
    slab(b, [x - 0.025, 1.4, WALL], [x + 0.025, 1.45, 0], 0, slabLook(STEEL));
    pipe(b, [[x, 1.2, WALL + 0.02], [x, 1.41, WALL + 0.36]], { radius: 0.016, sides: 3, paint: of('steel') });
  }
  cooler(b, south(0, 1.73, WALL + 0.04), [0.78, 0.54], 0.4, look);
  patch(b, floor(0, 2.0, -0.25), [0, 0], [0.6, 0.02], of('graphiteDeep'), LIFT);
  if (variant % 2 === 0) slab(b, [-0.2, 2.0, WALL + 0.1], [0.06, 2.06, WALL + 0.3], 0, slabLook(RUST));
  run(b, [[0.34, 1.52, WALL + 0.06], [0.34, 1.0, WALL + 0.05]], 0.022, 'cream');
});

const wallVent = prop((b, moving, variant) => {
  const hood = bolted(b, onWall(0, 1.76), [0, 0], [0.7, 0.52], 0.12, 0.025, variant % 2 ? RUST : SOFT);
  patch(b, hood, [0, 0], [0.56, 0.38], of('graphiteDeep'), LIFT);
  for (let slat = 0; slat < 4; slat++) b.at({ y: 1.62 + slat * 0.094, z: WALL + 0.13, pitch: 0.6 }, () => slab(b, [-0.28, -0.008, 0], [0.28, 0.008, 0.09], 0, slabLook(STEEL)));
  slab(b, [-0.38, 2.02, WALL], [0.38, 2.06, WALL + 0.24], 0, slabLook(DARK));
  glint(b, hood, [0.31, 0.2], [0.03, 0.03], 'amber');
  steam(moving, [0, 1.8, WALL + 0.26], 0.7, 0.11);
});

const SHOPS: readonly { readonly word: string; readonly neon: Neon; readonly dim: Neon; readonly hue: Hue }[] = [
  { word: 'MART', neon: 'lime', dim: 'dimGreen', hue: 'steel' },
  { word: 'PARTS', neon: 'orange', dim: 'dimWarm', hue: 'rust' },
  { word: 'FIX', neon: 'cyan', dim: 'dimCyan', hue: 'steel' },
  { word: 'BENTO', neon: 'pink', dim: 'dimPink', hue: 'teal' },
  { word: 'INK', neon: 'violet', dim: 'dimViolet', hue: 'graphiteLight' },
  { word: 'PAWN', neon: 'amber', dim: 'dimWarm', hue: 'steel' },
  { word: 'SODA', neon: 'cyan', dim: 'dimCyan', hue: 'plum' },
  { word: 'NET', neon: 'green', dim: 'dimGreen', hue: 'graphiteLight' },
];

const TAGS: readonly Outline[] = [
  [[-0.3, -0.1], [-0.16, 0.16], [-0.06, -0.12], [0.06, 0.14], [0.14, -0.06], [0.3, 0.1]],
  [[-0.28, 0.12], [-0.02, 0.14], [-0.22, -0.1], [0.1, -0.12], [0.06, 0.1], [0.3, 0.02]],
  [[-0.26, -0.04], [-0.1, 0.14], [0.02, -0.06], [-0.08, -0.14], [0.16, 0.12], [0.28, -0.12]],
];

const rollShutter = prop((b, _moving, variant) => {
  const { word, neon, dim, hue } = SHOPS[variant % SHOPS.length]!;
  const open = variant % 4 === 2 ? 0.34 : 0;
  const tall = 1.62;
  for (const x of [-0.94, 0.94]) slab(b, [x - 0.06, 0, WALL], [x + 0.06, 1.72, WALL + 0.16], 0.015, slabLook(DARK));
  if (open) {
    patch(b, onWall(0, 0.17), [0, 0], [1.76, 0.34], lit('dimWarm'), LIFT);
    for (const x of [-0.5, 0.12, 0.52]) patch(b, onWall(x, 0.13), [0, 0], [0.2, 0.26], of('graphiteDeep'), LIFT * 2);
  }
  slab(b, [-0.88, open, WALL], [0.88, tall, WALL + 0.07], 0, { front: skin('corrugated', hue, 1), side: null, bottom: of('graphiteDeep') });
  patch(b, south(0, open + 0.05, WALL + 0.07), [0, 0], [1.76, 0.1], of('graphite'), LIFT);
  for (const x of [-0.14, 0.14]) patch(b, south(x, open + 0.05, WALL + 0.07), [0, 0], [0.08, 0.04], of('steelLight'), LIFT * 2);
  const face = south(0, 0.86, WALL + 0.07);
  const tag = TAGS[variant % TAGS.length]!;
  ribbon(b, slide(face, -0.32, 0.12), tag.map(([x, y]): Pair => [x * 1.2, y * 1.5]), 0.05, of(variant % 2 ? 'rose' : 'tealLight'), { lift: LIFT });
  ribbon(b, slide(face, 0.44, -0.16), TAGS[(variant + 1) % TAGS.length]!, 0.036, of(variant % 2 ? 'shardLight' : 'hazard'), { lift: LIFT * 2 });
  const box = bolted(b, onWall(0, 1.94), [0, 0], [2, 0.46], 0.24, 0.03, DARK);
  plate(b, box, [0, 0], [1.88, 0.35], 0.05, lit(dim));
  plate(b, box, [0, 0], [1.82, 0.29], 0.04, of('glass'), LIFT * 2);
  script(b, box, word, { size: 0.21, lift: LIFT * 3 }, lit(neon));
  for (const x of [-0.72, 0.72]) glint(b, box, [x, 0], [0.12, 0.16], neon, LIFT * 3);
});

const HOLOS: readonly { readonly word: string; readonly hot: Neon; readonly cool: Neon; readonly art: keyof typeof ART }[] = [
  { word: 'NEW', hot: 'pink', cool: 'cyan', art: 'heart' },
  { word: 'BUY', hot: 'amber', cool: 'violet', art: 'eye' },
  { word: 'HOT', hot: 'orange', cool: 'pink', art: 'bowl' },
  { word: 'NOW', hot: 'cyan', cool: 'pink', art: 'glass' },
  { word: 'MAX', hot: 'lime', cool: 'cyan', art: 'eye' },
  { word: 'FUN', hot: 'pink', cool: 'violet', art: 'heart' },
  { word: 'ZAP', hot: 'amber', cool: 'cyan', art: 'glass' },
  { word: 'YES', hot: 'green', cool: 'pink', art: 'heart' },
];

const holoPanel = prop((b, moving, variant) => {
  const { word, hot, cool, art } = HOLOS[variant % HOLOS.length]!;
  const [middle, wide, tall] = [2.2, 1.78, 1.84];
  for (const x of [-0.6, 0.6]) for (const y of [-0.7, 0.7]) slab(b, [x - 0.05, middle + y - 0.05, WALL], [x + 0.05, middle + y + 0.05, WALL + 0.08], 0, slabLook(STEEL));
  const board = bolted(b, south(0, middle, WALL + 0.06), [0, 0], [wide, tall], 0.06, 0.02, DARK);
  patch(b, board, [0, 0], [wide - 0.14, tall - 0.14], lit('night'), LIFT);
  outlined(b, board, [0, 0], [wide - 0.1, tall - 0.1], 0, 0.034, lit(cool), LIFT * 2);
  for (let line = 0; line < 7; line++) patch(b, board, [0, -0.72 + line * 0.24], [wide - 0.2, 0.012], of('blueDeep'), LIFT * 2);
  moving([0, middle, WALL + 0.13], turns(0.16, 0), (part) => {
    const face = south(0, 0, 0);
    script(part, slide(face, 0, 0.26), word, { size: fitted(word, 1.36, 0.56), weight: 0.1, lift: LIFT }, lit(hot));
    for (const [row, span] of [1.2, 0.9, 1.06].entries()) patch(part, face, [0, -0.3 - row * 0.15], [span, 0.05], lit(row === 1 ? hot : cool), LIFT);
  });
  moving([0, middle, WALL + 0.13], turns(0.16, 0.5), (part) => {
    const face = south(0, 0, 0);
    ART[art].forEach((stroke: Stroke) => ribbon(part, slide(face, 0, 0.14), stroke.path.map(([x, y]): Pair => [x * 2.1, y * 2.1]), 0.085, lit(cool), { closed: stroke.closed ?? false, lift: LIFT }));
    script(part, slide(face, 0, -0.62), word, { size: 0.22, lift: LIFT }, lit(hot));
  });
});

const cableRun = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 7 + 3);
  const hues: readonly Hue[] = ['rubber', 'graphiteLight', pick(dice, ['hazard', 'crimson', 'tealLight'] as const)];
  const level = 1.78 - (variant % 3) * 0.12;
  for (const [index, hue] of hues.entries()) {
    const y = level - index * 0.13;
    pipe(b, curve([[-0.5, y, WALL + 0.05], [-0.16, y, WALL + 0.05], [0.04, y - dice(0.12, 0.34), WALL + 0.09], [0.26, y - dice(0, 0.05), WALL + 0.05], [0.5, y, WALL + 0.05]], 2), { radius: index === 1 ? 0.034 : 0.024, sides: 4, paint: of(hue) });
  }
  for (const x of [-0.32, 0.34]) slab(b, [x - 0.03, level - 0.34, WALL], [x + 0.03, level + 0.07, WALL + 0.1], 0, slabLook(STEEL));
  if (variant % 2 === 0) {
    const box = bolted(b, onWall(-0.04, level - 0.62), [0, 0], [0.28, 0.32], 0.12, 0.02, variant % 4 ? GREY : SOFT);
    glint(b, box, [-0.06, 0.08], [0.04, 0.04], pick(dice, ['green', 'amber', 'red'] as const));
    patch(b, box, [0, -0.04], [0.18, 0.06], of('graphiteDeep'), LIFT);
    pipe(b, [[-0.04, level - 0.46, WALL + 0.06], [-0.04, level - 0.2, WALL + 0.06]], { radius: 0.022, sides: 4, paint: of('rubber') });
    pipe(b, [[0.04, level - 0.78, WALL + 0.05], [0.04, 0, WALL + 0.05]], { radius: 0.026, sides: 4, paint: of('graphiteLight') });
  } else {
    pipe(b, curve([[0.34, level - 0.28, WALL + 0.06], [0.44, level - 0.46, WALL + 0.09], [0.32, level - 0.62, WALL + 0.11], [0.2, level - 0.46, WALL + 0.09], [0.32, level - 0.34, WALL + 0.08], [0.41, level - 0.52, WALL + 0.12], [0.3, level - 0.7, WALL + 0.13]], 2), { radius: 0.018, sides: 3, paint: of('rubber') });
  }
});

const mooringPost = prop((b) => {
  cuboid(b, [0, 0, 0], [0.62, 0.1, 0.62], 0.03, DARK);
  barrel(b, [0, 0.1, 0], [0, 0.78, 0], [[0, 0.22, of('graphite')], [0.12, 0.18, of('graphiteLight')], [0.58, 0.15, of('steel')], [0.68, 0.22, of('steel')], [0.86, 0.24, of('steelLight')], [1, 0.16, of('steelLight')]], { sides: 9, end: of('ink'), flat: true });
  for (const [y, radius] of [[0.3, 0.2], [0.38, 0.19], [0.46, 0.195]] as const) hoop(b, floor(0, y, 0), [radius - 0.05, radius + 0.03], 0.06, 9, { face: of('straw'), outer: of('strawDeep'), inner: of('barkDeep') });
  pipe(b, curve([[0.18, 0.36, 0.06], [0.34, 0.16, 0.2], [0.44, 0.04, 0.34], [0.2, 0.03, 0.42]], 3), { radius: 0.036, sides: 4, paint: (segment) => of(segment % 2 ? 'straw' : 'strawDeep') });
  for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [0.24, 0.24], [-0.24, 0.24]] as const) disc(b, floor(x, 0.1, z), 0.045, 6, of('steelLight'), LIFT);
});

const quayLantern = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.42, 0.12, 0.42], 0.04, GREY);
  hull(b, [ringAt(0, 0.12, 0, 0.1), ringAt(0, 1.1, 0, 0.07)], byFacing(WOOD));
  for (const y of [0.24, 0.92]) hoop(b, floor(0, y, 0), [0.05, 0.105], 0.07, 8, { face: of('steel'), outer: of('steel'), inner: of('graphite') });
  slab(b, [-0.2, 1.1, -0.2], [0.2, 1.17, 0.2], 0.02, slabLook(DARK));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(b, [x * 0.16 - 0.02, 1.17, z * 0.16 - 0.02], [x * 0.16 + 0.02, 1.56, z * 0.16 + 0.02], 0, { side: of('graphite'), front: of('graphite'), back: of('graphite') });
  slab(b, [-0.14, 1.19, -0.14], [0.14, 1.52, 0.14], 0, { front: pane('straw', 0.36), back: pane('straw', 0.36), side: pane('straw', 0.36) });
  const oil: Finish = { face: of('straw'), top: of('straw'), under: of('strawDeep'), side: of('strawDeep') };
  const layers = [ringAt(0, 1.46, 0, 0.32), ringAt(0, 1.54, 0, 0.27), ringAt(0, 1.55, 0, 0.29), ringAt(0, 1.66, 0, 0.21), ringAt(0, 1.67, 0, 0.23), ringAt(0, 1.86, 0, 0.06)];
  hull(b, layers, (facing, band) => (band % 2 ? of('barkDeep') : byFacing(oil)(facing)), [of('barkDeep'), of('straw')]);
  for (const x of [-0.1, 0.12]) patch(b, panelAt([x, 1.51, 0.3], [0, 0.4, 1]), [0, 0], [0.05, 0.06], of('rust'), 0.012);
  pipe(b, curve([[0, 1.88, 0], [0.06, 1.98, 0], [0.12, 1.9, 0]], 2), { radius: 0.016, sides: 4, paint: of('steelLight') });
  barrel(b, [0, 1.17, 0], [0, 1.25, 0], [[0, 0.07, of('ochre')], [1, 0.05, of('ochre')]], { sides: 6, end: of('graphite') });
  moving([0, 1.25, 0], both(flicker(0.8), sway('x', 0.16, 0.9, 1)), (part) => {
    hull(part, [ringAt(0, 0, 0, 0.04), ringAt(0, 0.08, 0.01, 0.07), ringAt(0, 0.24, 0.05, 0.012)], () => lit('amber'));
    hull(part, [ringAt(0, 0, 0.03, 0.03), ringAt(0, 0.05, 0.045, 0.045), ringAt(0, 0.15, 0.07, 0.01)], () => lit('warm'));
  });
});

function shirt(b: ModelBuilder, hue: Hue, wide: number, tall: number): void {
  const cut: Outline = [[-wide * 0.3, 0], [-wide * 0.5, -tall * 0.16], [-wide * 0.62, -tall * 0.42], [-wide * 0.44, -tall * 0.48], [-wide * 0.32, -tall * 0.3], [-wide * 0.34, -tall], [wide * 0.34, -tall], [wide * 0.32, -tall * 0.3], [wide * 0.44, -tall * 0.48], [wide * 0.62, -tall * 0.42], [wide * 0.5, -tall * 0.16], [wide * 0.3, 0]];
  const parts: readonly Outline[] = [[cut[0]!, cut[1]!, cut[4]!, cut[5]!, cut[6]!, cut[7]!, cut[10]!, cut[11]!], [cut[1]!, cut[2]!, cut[3]!, cut[4]!], [cut[7]!, cut[8]!, cut[9]!, cut[10]!]];
  for (const outline of parts) {
    decal(b, south(0, 0, 0), outline, of(hue), 0.008);
    decal(b, north(0, 0, 0), outline.map(([x, y]): Pair => [-x, y]).reverse(), of(hue), 0.008);
  }
}

const washingLine = prop((b, moving, variant) => {
  for (const x of [-0.46, 0.46]) {
    cuboid(b, [x, 0, 0], [0.2, 0.06, 0.3], 0, DARK);
    pipe(b, [[x, 0.06, 0], [x, 2.12, 0]], { radius: 0.03, sides: 5, paint: of('steel'), caps: of('steelLight') });
    slab(b, [x - 0.03, 2.08, -0.16], [x + 0.03, 2.13, 0.16], 0, slabLook(STEEL));
  }
  for (const z of [-0.12, 0.12]) cable(b, [-0.46, 2.14, z], [0.46, 2.14, z], 0.05, 0.01, of('ink'), 4);
  const hues = ([['crimson', 'cream', 'navy'], ['tealLight', 'ink', 'graphiteLight'], ['ochre', 'shardLight', 'plum']] as const)[variant % 3]!;
  moving([-0.24, 2.09, 0.12], sway('x', 0.14, 1.5), (part) => shirt(part, hues[0], 0.32, 0.46));
  moving([0.2, 2.09, 0.12], sway('x', 0.11, 1.3, 1.1), (part) => {
    for (const panel of [south(0, -0.38, 0), north(0, -0.38, 0)]) {
      patch(part, panel, [0, 0], [0.38, 0.76], of(hues[1]), 0.008);
      patch(part, panel, [0, -0.32], [0.38, 0.05], of(hues[0]), 0.016);
    }
  });
  moving([-0.12, 2.09, -0.12], sway('x', 0.07, 1.1, 2.3), (part) => {
    shirt(part, hues[2], 0.46, 0.84);
    patch(part, south(0, -0.44, 0), [0, 0], [0.02, 0.8], of('graphiteDeep'), 0.016);
  });
});

const exchangePost = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.88, 0.1, 0.7], 0.03, DARK);
  moulded(b, chamfered([0, 0.86], [0.8, 1.52], 0.07), -0.28, 0.28, 0.04, BLUE);
  const face = south(0, 0.86, 0.28);
  readout(b, face, [-0.14, 0.42], [0.36, 0.3], 'cyan', 4);
  payPad(b, face, [0.25, 0.4], [0.17, 0.34]);
  const slot = bolted(b, face, [0, 0.08], [0.6, 0.16], 0.07, 0.02, STEEL);
  patch(b, slot, [0, 0], [0.48, 0.045], of('graphiteDeep'), LIFT);
  glint(b, slot, [0, -0.055], [0.48, 0.016], 'amber');
  for (const [row, y] of [-0.16, -0.38, -0.6].entries()) for (const x of [-0.19, 0.19]) {
    const door = bolted(b, face, [x, y], [0.34, 0.19], 0.03, 0.012, ENAMEL);
    glint(b, door, [0.11, 0], [0.05, 0.05], row === 1 && x < 0 ? 'amber' : 'green');
    patch(b, door, [-0.06, 0], [0.12, 0.035], of('graphite'), LIFT);
  }
  cuboid(b, [0, 1.62, 0], [0.92, 0.07, 0.68], 0.02, DARK);
  slab(b, [-0.04, 1.69, -0.04], [0.04, 1.78, 0.04], 0, slabLook(STEEL));
  const sign = bolted(b, south(0, 1.95, -0.06), [0, 0], [0.66, 0.42], 0.12, 0.03, DARK);
  for (const panel of [sign, north(0, 1.95, -0.06)]) {
    patch(b, panel, [0, 0], [0.52, 0.3], lit('amber'), LIFT);
    ribbon(b, panel, [[-0.24, 0.13], [0, -0.05], [0.24, 0.13]], 0.032, of('graphiteDeep'), { lift: LIFT * 2 });
    for (const way of [-1, 1]) ribbon(b, panel, [[way * 0.24, -0.13], [way * 0.1, 0.02]], 0.022, of('graphiteDeep'), { lift: LIFT * 2 });
  }
  script(b, east(0.4, 1.1, 0), 'POST', { size: 0.13, lift: LIFT }, of('ink'));
  script(b, west(-0.4, 1.1, 0), 'POST', { size: 0.13, lift: LIFT }, of('ink'));
  moving([0.34, 1.69, 0.2], blink(1.8), (part) => beacon(part, [0, 0, 0], 'amber', 0.035));
});

const contractBoard = prop((b, moving) => {
  const board = bolted(b, onWall(0, 1.3), [0, 0], [0.96, 1.36], 0.1, 0.03, SOFT);
  patch(b, board, [0, -0.1], [0.84, 1.02], of('graphiteDeep'), LIFT);
  const head = bolted(b, board, [0, 0.54], [0.92, 0.28], 0.05, 0.02, AMBER);
  mark(b, head, 'directorate', { x: -0.33, size: 0.15, weight: 0.034, lift: LIFT }, of('graphiteDeep'));
  script(b, head, 'WORK', { x: 0.12, size: fitted('WORK', 0.46, 0.13), lift: LIFT }, of('graphiteDeep'));
  slab(b, [-0.52, 1.98, WALL], [0.52, 2.03, WALL + 0.22], 0, slabLook(DARK));
  glint(b, under(0, 1.98, WALL + 0.17), [0, 0], [0.8, 0.05], 'warm', 0);
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
    if (row === 1 && column === 1) continue;
    const urgent = (row * 3 + column) % 4 === 2;
    const sheet = slide(board, -0.27 + column * 0.27, 0.22 - row * 0.32, LIFT);
    patch(b, sheet, [0, 0], [0.22, 0.27], of('cream'), LIFT);
    patch(b, sheet, [0, 0.1], [0.22, 0.06], of(urgent ? 'crimson' : 'hazard'), LIFT * 2);
    for (const y of [0.02, -0.04, -0.1]) patch(b, sheet, [-0.02, y], [y < -0.09 ? 0.1 : 0.15, 0.018], of('graphite'), LIFT * 2);
  }
  moving([0, 1.2, WALL + 0.11], blink(1.4, 0, -0.55), (part) => {
    const sheet = south(0, 0, 0);
    patch(part, sheet, [0, 0], [0.22, 0.27], lit('red'), LIFT);
    patch(part, sheet, [0, 0.03], [0.045, 0.12], of('ink'), LIFT * 2);
    patch(part, sheet, [0, -0.08], [0.045, 0.045], of('ink'), LIFT * 2);
  });
});

const whenOnTime = (phase: number, wanted: boolean): PropMotion => (part, time, seed) => {
  part.visible = Math.sin(time * 0.37 + seed + phase) > 0.35 !== wanted;
};

const ROUTES = [['HALCYON', '4'], ['KESTREL', '2'], ['TALLOW', '1'], ['VESPER', '6']] as const;

const departureBoard = prop((b, moving) => {
  const board = bolted(b, onWall(0, 1.46), [0, 0], [2.9, 1.12], 0.18, 0.04, DARK);
  patch(b, board, [0, 0], [2.74, 0.96], of('glass'), LIFT);
  patch(b, board, [0, 0.4], [2.74, 0.16], lit('dimCyan'), LIFT * 2);
  mark(b, board, 'arrow', { x: -1.24, y: 0.4, size: 0.09, weight: 0.024, lift: LIFT * 3 }, lit('cold'));
  script(b, board, 'SPAN TRANSIT', { x: -0.42, y: 0.4, size: 0.095, lift: LIFT * 3 }, lit('cold'));
  slab(b, [-1.48, 2.02, WALL], [1.48, 2.07, WALL + 0.3], 0, slabLook(SOFT));
  for (const x of [-1.2, 1.2]) slab(b, [x - 0.05, 0.74, WALL], [x + 0.05, 0.92, WALL + 0.1], 0, slabLook(STEEL));
  for (const [row, [name, gate]] of ROUTES.entries()) {
    const y = 0.2 - row * 0.185;
    script(b, board, name, { x: -1.28 + scriptWidth(name, 0.11) / 2, y, size: 0.11, lift: LIFT * 2 }, lit('cyan'));
    script(b, board, gate, { x: 0.16, y, size: 0.11, lift: LIFT * 2 }, lit('amber'));
    patch(b, board, [0, y - 0.092], [2.64, 0.008], lit('night'), LIFT * 2);
  }
  const spells = (word: string, phase: number, wanted: boolean, neon: Neon, y: number): void => moving([0.86, 1.46 + y, WALL + 0.18], whenOnTime(phase, wanted), (part) => script(part, south(0, 0, 0), word, { size: 0.11, lift: LIFT * 2 }, lit(neon)));
  for (const [row] of ROUTES.entries()) {
    const y = 0.2 - row * 0.185;
    spells('ON TIME', row * 1.7, true, 'green', y);
    spells('HELD', row * 1.7, false, 'red', y);
  }
});

export const ROADSIDE = {
  streetLamp, pathLight, bollard, milestone, streetBench, litterBin, vendingMachine, dumpster, streetTree, utilityPole, parkedCar, foodStall, streetStall, marketStall, checkpointBarrier, steamVent,
  neonSign: tubeSign('pink', 'dimPink', EATS), neonSignCyan: tubeSign('cyan', 'dimCyan', [...EATS.slice(2), ...EATS.slice(0, 2)]), neonSignAcid: tubeSign('lime', 'dimGreen', [...EATS.slice(4), ...EATS.slice(0, 4)]), barSign: tubeSign('pink', 'dimPink', BARS),
  floodMast, holoBillboard, burnBarrel, shopAwning, securityCamera, noticeBoard, directorateSign, trashBags, parkedBike, bladeSign, acUnit, wallVent, rollShutter, holoPanel, cableRun, mooringPost, quayLantern, washingLine, exchangePost, contractBoard, departureBoard,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
