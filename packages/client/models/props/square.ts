import { bolted, cuboid, DARK, east, ENAMEL, floor, glint, GREY, LIFT, lit, north, of, outlined, pane, skin, slide, SOFT, south, STEEL, STONE, under, west, type Hue, type Neon } from '../kit/scenery.ts';
import { barrel, hoop, louvres, patch, ribbon, slab, slabLook, type Panel } from '../kit/hardware.ts';
import type { Paint } from '../kit/builder.ts';
import { colourOf } from '../../src/lowpoly/colour.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { mark, script } from '../kit/signage.ts';
import { crown, limb, OAK } from './growth.ts';
import { blink, diceOf, prop, sway, turns, type PropDesign } from './kit.ts';
import { aerial, beacon, plate } from './parts.ts';

type Row = readonly [label: string, count: string];

const GATE = { half: 3, x: 0.26, y: 7.05, wide: 6.5, tall: 3.1, deep: 0.36 } as const;
const FIN = GATE.x - GATE.wide / 2 - 0.4;
const FLAP = { wide: 0.92, tall: 1.34, pitch: 1.02, size: 0.95 } as const;
const PLACES = [0, 1, 2, 3, 4, 5] as const;
const STEADY = '41201';
const NIGHT: Paint = { colour: colourOf('#0a0d18'), glow: true };
const DISTRICTS: readonly Row[] = [['SPILL', '118204'], ['CENTRAL', '61332'], ['FLOODLINE', '232476']];
const DIGITS: readonly (readonly [digit: string, neon: Neon, from: number, span: number])[] = [['2', 'cold', 0, 0.62], ['3', 'red', 0.62, 0.38]];

const facing = (way: 1 | -1, x: number, y: number, out: number): Panel => ({ centre: [x, y, way * out], right: [way, 0, 0], up: [0, 1, 0], out: [0, 0, way] });
const flapAt = (place: number): number => (place - 2.5) * FLAP.pitch + (place > 2 ? 0.1 : -0.1);

const tally = prop((b, moving) => {
  const { half, x: middle, y, wide, tall, deep } = GATE;
  for (const x of [-half, half]) {
    slab(b, [x - 0.48, 0, -0.48], [x + 0.48, 0.3, 0.48], 0.04, slabLook(STONE));
    slab(b, [x - 0.3, 0.3, -0.3], [x + 0.3, y - tall / 2, 0.3], 0.04, slabLook(GREY));
    for (const way of [1, -1] as const) glint(b, facing(way, x, 2.9, 0.3), [0, 0], [0.09, 4.6], 'amber');
    slab(b, [x - 0.38, 2.72, -0.38], [x + 0.38, 2.86, 0.38], 0.02, slabLook(STEEL));
  }
  slab(b, [FIN - 0.4, y - tall / 2 - 0.2, -0.44], [FIN + 0.4, 11, 0.44], 0.05, slabLook(GREY));
  slab(b, [FIN - 0.48, 11, -0.52], [FIN + 0.48, 11.2, 0.52], 0.03, slabLook(SOFT));
  slab(b, [middle - wide / 2, y - tall / 2, -deep], [middle + wide / 2, y + tall / 2, deep], 0.06, slabLook(DARK));
  slab(b, [middle - wide / 2, y + tall / 2 - 0.02, -deep - 0.1], [middle + wide / 2 + 0.1, y + tall / 2 + 0.12, deep + 0.1], 0.03, slabLook(SOFT));
  for (const way of [1, -1] as const) {
    mark(b, facing(way, FIN, 9.95, 0.44), 'mcorp', { size: 0.56, weight: 0.11, lift: LIFT * 2 }, lit('amber'));
    glint(b, facing(way, FIN, 7.2, 0.44), [0, 0], [0.09, 3.2], 'amber');
    const board = facing(way, middle, y, deep);
    outlined(b, board, [0, 0], [wide - 0.14, tall - 0.14], 0.02, 0.04, lit('dimWarm'), LIFT);
    script(b, slide(board, 0, 1.24), 'TENANTS', { size: 0.26, weight: 0.046, lift: LIFT * 2 }, lit('amber'));
    for (const place of PLACES) {
      const flap = slide(board, flapAt(place), 0.26);
      plate(b, flap, [0, 0], [FLAP.wide, FLAP.tall], 0.04, NIGHT);
      const digit = STEADY[place];
      if (digit) script(b, flap, digit, { size: FLAP.size, weight: 0.15, lift: LIFT * 2 }, lit('cold'));
      patch(b, flap, [0, 0], [FLAP.wide, 0.035], of('graphite'), LIFT * 4);
      for (const x of [-FLAP.wide / 2 + 0.05, FLAP.wide / 2 - 0.05]) patch(b, flap, [x, 0], [0.07, 0.2], of('steel'), LIFT * 5);
    }
    plate(b, slide(board, 0, -1.02), [0, 0], [wide - 0.4, 0.72], 0.04, NIGHT);
    DISTRICTS.forEach(([label, count], column) => {
      const cell = slide(board, (column - 1) * 2.04, -1.02);
      script(b, slide(cell, 0, 0.17), label, { size: 0.19, weight: 0.034, lift: LIFT * 2 }, lit('amber'));
      script(b, slide(cell, 0, -0.15), count, { size: 0.24, weight: 0.042, lift: LIFT * 2 }, lit('cold'));
      if (column > 0) patch(b, cell, [-1.02, 0], [0.02, 0.56], of('graphite'), LIFT * 2);
    });
  }
  for (const [digit, neon, from, span] of DIGITS) {
    moving([middle, y + 0.26, 0], turns(0.11, from, span), (part) => {
      for (const way of [1, -1] as const) {
        const flap = facing(way, way * flapAt(5), 0, deep);
        script(part, flap, digit, { size: FLAP.size, weight: 0.15, lift: LIFT * 2 }, lit(neon));
        if (neon === 'red') outlined(part, flap, [0, 0], [FLAP.wide - 0.04, FLAP.tall - 0.04], 0.02, 0.04, lit('red'), LIFT * 3);
      }
    });
  }
  slab(b, [1.92, y + tall / 2 + 0.1, -0.07], [2.08, y + tall / 2 + 0.62, 0.07], 0.02, slabLook(STEEL));
  moving([2, y + tall / 2 + 0.8, 0], sway('y', 0.5, 0.35), (part) => {
    slab(part, [-0.2, -0.2, -0.34], [0.2, 0.16, 0.42], 0.05, slabLook(ENAMEL));
    slab(part, [-0.24, 0.16, -0.38], [0.24, 0.22, 0.54], 0.02, slabLook(DARK));
    plate(part, south(0, -0.02, 0.42), [0, 0], [0.28, 0.28], 0.08, of('graphiteDeep'));
    glint(part, south(0, -0.02, 0.42), [0, 0], [0.14, 0.14], 'red', LIFT * 3);
  });
  aerial(b, [FIN + 0.2, 11.2, 0], 0.9);
  moving([FIN + 0.2, 12.1, 0], blink(1.1), (part) => beacon(part, [0, 0, 0], 'red', 0.1));
});

const SIGN_SIZES = { eel: 0.2, bolt: 0.32, wave: 0.26, mcorp: 0.24 } as const;

type Quote = readonly [sign: keyof typeof SIGN_SIZES, price: string, rise: 1 | -1];

const QUOTES: readonly Quote[] = [['eel', '7', 1], ['bolt', '42', -1], ['wave', '3', 1], ['mcorp', '88', 1], ['bolt', '45', 1], ['eel', '6', -1], ['mcorp', '86', -1], ['wave', '4', 1], ['bolt', '39', -1]];

const exchangeDesk = prop((b, moving, variant) => {
  slab(b, [-1.46, 0, -0.9], [1.46, 0.08, 0.8], 0.03, slabLook(DARK, { top: skin('tread', 'enamelDeep', 1) }));
  slab(b, [-1.48, 0.08, 0.16], [1.48, 0.98, 0.62], 0.05, slabLook(GREY));
  slab(b, [-1.5, 0.98, 0], [1.5, 1.08, 0.84], 0.03, slabLook(STEEL));
  glint(b, south(0, 1.03, 0.84), [0, 0], [2.9, 0.035], 'amber');
  const front = south(0, 0.54, 0.62);
  for (const x of [-0.98, 0, 0.98]) {
    plate(b, front, [x, 0], [0.84, 0.66], 0.08, of('graphiteDeep'));
    mark(b, slide(front, x, 0.02), 'mcorp', { size: 0.26, weight: 0.05, lift: LIFT * 2 }, of('hazard'));
  }
  for (const x of [-0.49, 0.49]) slab(b, [x - 0.03, 1.08, 0.12], [x + 0.03, 1.8, 0.66], 0, slabLook(DARK));
  for (const x of [-1.44, 1.44]) cuboid(b, [x, 1.08, 0.3], [0.1, 0.98, 0.14], 0.02, DARK);
  for (const x of [-0.98, 0, 0.98]) {
    const glass = south(x, 1.56, 0.54);
    for (const panel of [glass, { ...glass, right: [-1, 0, 0] as const, out: [0, 0, -1] as const }]) patch(b, panel, [0, 0.04], [0.86, 0.5], pane('tint', 0.2));
    const screen = bolted(b, south(x, 1.24, 0.1), [0, 0], [0.42, 0.26], 0.06, 0.02, DARK);
    glint(b, screen, [0, 0.03], [0.32, 0.14], 'cyan');
    glint(b, floor(x, 1.08, 0.66), [0, 0], [0.24, 0.12], 'green');
  }
  const board = bolted(b, south(0, 2.38, 0.26), [0, 0], [2.98, 0.62], 0.16, 0.04, DARK);
  plate(b, board, [0, 0], [2.86, 0.5], 0.06, NIGHT);
  for (const [cell, x] of [-0.95, 0, 0.95].entries()) {
    const [sign, price, rise] = QUOTES[(variant * 2 + cell) % QUOTES.length]!;
    const at = slide(board, x, 0);
    if (cell > 0) patch(b, at, [-0.475, 0], [0.02, 0.42], of('graphite'), LIFT * 2);
    mark(b, slide(at, -0.29, 0), sign, { size: SIGN_SIZES[sign], weight: 0.036, lift: LIFT * 2 }, lit('amber'));
    script(b, slide(at, 0.09, 0), price, { size: 0.24, weight: 0.042, lift: LIFT * 2 }, lit('cold'));
    ribbon(b, slide(at, 0.36, 0), rise > 0 ? [[-0.07, -0.05], [0, 0.06], [0.07, -0.05]] : [[-0.07, 0.05], [0, -0.06], [0.07, 0.05]], 0.034, lit(rise > 0 ? 'green' : 'red'), { lift: LIFT * 2 });
  }
  const back = { centre: [0, 2.38, 0.26] as const, right: [-1, 0, 0] as const, up: [0, 1, 0] as const, out: [0, 0, -1] as const };
  louvres(b, back, [0, 0], [2.4, 0.36], 3, of('graphiteDeep'), LIFT);
  moving([0, 2.38, 0.46], blink(0.8), (part) => glint(part, south(0, 0, 0), [1.4, 0.2], [0.05, 0.05], 'red'));
});

const arcadePost = prop((b) => {
  slab(b, [-0.36, 0, -0.36], [0.36, 0.34, 0.36], 0.05, slabLook(STONE));
  slab(b, [-0.2, 0.34, -0.2], [0.2, 2.5, 0.2], 0.04, slabLook(GREY));
  slab(b, [-0.3, 2.34, -0.3], [0.3, 2.5, 0.3], 0.03, slabLook(STEEL));
  slab(b, [-0.46, 2.5, -0.46], [0.46, 2.76, 0.46], 0.05, slabLook(DARK));
  for (const panel of [south(0, 1.4, 0.2), east(0.2, 1.4, 0), north(0, 1.4, -0.2), west(-0.2, 1.4, 0)]) glint(b, panel, [0, 0], [0.06, 1.7], 'warm');
});

const LEAVES: readonly (readonly [x: number, y: number, z: number, size: number])[] = [[0, 3.3, 0, 0.66], [0.42, 2.96, 0.18, 0.48], [-0.42, 3, -0.14, 0.5], [0.08, 2.88, -0.42, 0.44], [-0.16, 2.86, 0.42, 0.44], [0.12, 3.8, 0.04, 0.42]];

const squareTree = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 53 + 7);
  slab(b, [-0.5, 0, -0.5], [0.5, 0.44, 0.5], 0.05, slabLook(GREY));
  slab(b, [-0.4, 0.44, -0.4], [0.4, 0.47, 0.4], 0, slabLook({ face: of('barkDeep'), top: of('barkDeep'), under: of('barkDeep'), side: of('barkDeep') }));
  for (const panel of [south(0, 0.34, 0.5), east(0.5, 0.34, 0), north(0, 0.34, -0.5), west(-0.5, 0.34, 0)]) glint(b, panel, [0, 0], [0.8, 0.04], 'warm');
  const lean = dice(-0.1, 0.1);
  limb(b, [[0, 0.46, 0], [lean, 1.5, 0.04], [lean * 0.4, 2.9, 0]], 0.13, 'bark');
  for (const [x, z] of [[0.5, 0.2], [-0.48, -0.14], [0.06, -0.48]] as const) limb(b, [[lean, 1.9, 0], [x * 0.6, 2.5, z * 0.6], [x, 2.96, z]], 0.06, 'bark');
  LEAVES.forEach(([x, y, z, size], cluster) => crown(b, dice, [x + dice(-0.06, 0.06), y, z + dice(-0.06, 0.06)], [size, size * 0.78, size], cluster % 2 ? OAK : ['leaf', 'leaf', 'leafDeep'], 7));
  for (let bulb = 0; bulb < 7; bulb++) {
    const angle = (bulb / 7) * Math.PI * 2 + dice(0, 0.6);
    const reach = dice(0.7, 0.82);
    slab(b, [Math.cos(angle) * reach - 0.035, 2.6 + (bulb % 3) * 0.24, Math.sin(angle) * reach - 0.035], [Math.cos(angle) * reach + 0.035, 2.67 + (bulb % 3) * 0.24, Math.sin(angle) * reach + 0.035], 0, lit('warm'));
  }
});

const CANVAS: readonly (readonly [Hue, Hue])[] = [['scarletLight', 'cream'], ['tealLight', 'cream'], ['ochre', 'cream'], ['rose', 'cream']];

const cafeTable = prop((b, _moving, variant) => {
  const [stripe, plain] = CANVAS[variant % CANVAS.length]!;
  barrel(b, [0, 0, 0], [0, 0.08, 0], [[0, 0.3, of('graphite')], [1, 0.26, of('graphiteLight')]], { sides: 10, end: of('graphiteLight') });
  barrel(b, [0, 0.08, 0], [0, 2.4, 0], [[0, 0.035, of('steel')], [1, 0.03, of('steelLight')]], { sides: 6 });
  barrel(b, [0, 0.72, 0], [0, 0.78, 0], [[0, 0.44, of('steel')], [1, 0.46, of('enamel')]], { sides: 14, start: of('graphite'), end: of('enamel') });
  for (const [x, z, hue] of [[0.2, 0.14, 'cream'], [-0.2, -0.08, 'scarletLight']] as const) barrel(b, [x, 0.78, z], [x, 0.9, z], [[0, 0.05, of(hue)], [1, 0.065, of(hue)]], { sides: 8, end: of('barkDeep') });
  const ribs = 8;
  for (let rib = 0; rib < ribs; rib++) {
    const rim = (step: number): Point => [Math.cos((step / ribs) * Math.PI * 2 + 0.39) * 0.92, 2.06, Math.sin((step / ribs) * Math.PI * 2 + 0.39) * 0.92];
    const [from, to] = [rim(rib), rim(rib + 1)];
    b.lined({ ...of('graphite'), flat: true }, () => b.facet([[0, 2.46, 0], from, to], [from[0] + to[0], 2.4, from[2] + to[2]], { ...of(rib % 2 ? plain : stripe), flat: true }));
  }
  glint(b, under(0, 2.02, 0), [0, 0], [0.16, 0.16], 'warm');
});

const vaultDoor = prop((b, moving) => {
  slab(b, [-1.96, 0, -0.46], [1.96, 2.74, -0.1], 0.05, slabLook(GREY));
  slab(b, [-1.96, 2.56, -0.46], [1.96, 2.74, 0.06], 0.03, slabLook(DARK));
  glint(b, south(0, 2.65, 0.06), [0, 0], [3.7, 0.05], 'amber');
  const face = south(0, 1.32, -0.1);
  hoop(b, face, [1.04, 1.24], 0.14, 24, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  barrel(b, [0, 1.32, -0.1], [0, 1.32, 0.16], [[0, 1.04, of('steel')], [0.7, 1.02, of('steelLight')], [1, 0.94, of('steelLight')]], { sides: 24, end: of('enamelDark') });
  const door = south(0, 1.32, 0.16);
  hoop(b, door, [0.66, 0.72], 0.02, 24, { face: lit('amber') });
  for (let bolt = 0; bolt < 12; bolt++) {
    const angle = (bolt / 12) * Math.PI * 2;
    barrel(b, [Math.cos(angle) * 0.83, 1.32 + Math.sin(angle) * 0.83, 0.16], [Math.cos(angle) * 0.83, 1.32 + Math.sin(angle) * 0.83, 0.22], [[0, 0.055, of('steel')], [1, 0.045, of('steelLight')]], { sides: 6, end: of('steelLight') });
  }
  moving([0, 1.32, 0.2], sway('z', 0.22, 0.12), (part) => {
    hoop(part, south(0, 0, 0.08), [0.36, 0.44], 0.06, 16, { face: of('hazard'), outer: of('hazardDeep'), inner: of('hazardDeep'), back: of('hazardDeep') });
    for (let spoke = 0; spoke < 3; spoke++) part.at({ roll: (spoke / 3) * Math.PI }, () => slab(part, [-0.42, -0.035, 0.06], [0.42, 0.035, 0.12], 0, of('hazard')));
    barrel(part, [0, 0, 0], [0, 0, 0.18], [[0, 0.12, of('steel')], [1, 0.1, of('steelLight')]], { sides: 10, end: of('steelLight') });
  });
  for (const way of [-1, 1]) {
    const box = bolted(b, south(way * 1.6, 1.4, -0.1), [0, 0], [0.42, 0.66], 0.08, 0.02, DARK);
    glint(b, box, [0, 0.16], [0.28, 0.16], way > 0 ? 'green' : 'cyan');
    for (const x of [-0.08, 0, 0.08]) for (const y of [-0.06, -0.16]) patch(b, box, [x, y], [0.05, 0.05], of('steelLight'), LIFT);
  }
});

export const SQUARE = { tally, exchangeDesk, arcadePost, squareTree, cafeTable, vaultDoor } as const satisfies Readonly<Record<string, PropDesign>>;
