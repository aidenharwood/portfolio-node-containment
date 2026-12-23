import { bolted, cable, cuboid, DARK, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, of, outlined, pane, skin, slide, SOFT, south, STEEL, STONE, type Neon } from '../kit/scenery.ts';
import { barrel, louvres, patch, ribbon, slab, slabLook, type Panel } from '../kit/hardware.ts';
import type { Paint } from '../kit/builder.ts';
import { colourOf } from '../../src/lowpoly/colour.ts';
import { mark, script, scriptWidth } from '../kit/signage.ts';
import { blink, prop, sway, turns, type PropDesign } from './kit.ts';
import { aerial, beacon, plate } from './parts.ts';

type Row = readonly [label: string, count: string];

const TALLY = { deep: 0.42, y: 5.62, x: 1.12, wide: 6.5, tall: 2.5 } as const;
const FLAP = { wide: 0.92, tall: 1.42, pitch: 1.02, size: 1.0 } as const;
const PLACES = [0, 1, 2, 3, 4, 5] as const;
const STEADY = '41201';
const NIGHT: Paint = { colour: colourOf('#0a0d18'), glow: true };
const DISTRICTS: readonly Row[] = [['SPILL', '118204'], ['CENTRAL', '61332'], ['FLOODLINE', '232476']];
const DIGITS: readonly (readonly [digit: string, neon: Neon, from: number, span: number])[] = [['2', 'cold', 0, 0.62], ['3', 'red', 0.62, 0.38]];

const facing = (way: 1 | -1, x: number, y: number, out: number): Panel => ({ centre: [x, y, way * out], right: [way, 0, 0], up: [0, 1, 0], out: [0, 0, way] });
const flapAt = (place: number): number => (place - 2.5) * FLAP.pitch + (place > 2 ? 0.1 : -0.1);

const tally = prop((b, moving) => {
  slab(b, [-4.4, 0, -0.92], [4.4, 0.34, 0.92], 0.05, slabLook(STONE));
  slab(b, [-4.2, 0.34, -0.62], [4.2, 0.5, 0.62], 0.03, slabLook(DARK));
  for (const way of [1, -1] as const) glint(b, facing(way, 0, 0.42, 0.62), [0, 0], [8.2, 0.05], 'amber');

  slab(b, [-4.1, 0.5, -0.56], [-2.5, 10.2, 0.56], 0.05, slabLook(GREY));
  slab(b, [-2.5, 0.5, -0.4], [-2.28, 9.3, 0.4], 0.02, slabLook(DARK));
  slab(b, [-4.22, 10.2, -0.68], [-2.38, 10.42, 0.68], 0.03, slabLook(SOFT));
  for (const y of [2.9, 5.3, 7.7]) slab(b, [-4.16, y, -0.62], [-2.44, y + 0.1, 0.62], 0.02, slabLook(STEEL));
  for (const way of [1, -1] as const) {
    const fin = facing(way, -3.3, 0, 0.56);
    mark(b, slide(fin, 0, 9.0), 'mcorp', { size: 0.9, weight: 0.16, lift: LIFT * 2 }, lit('amber'));
    plate(b, slide(fin, 0, 4.1), [0, 0], [0.92, 6.9], 0.1, of('graphiteDeep'));
    for (let floor = 0; floor < 24; floor++) {
      for (const [column, x] of [-0.27, 0, 0.27].entries()) {
        const awake = (floor * 7 + column * 5) % 9;
        patch(b, fin, [x, 0.98 + floor * 0.272], [0.2, 0.17], awake < 5 ? lit('warm') : awake < 7 ? lit('dimWarm') : of('graphite'), LIFT * 2);
      }
    }
  }

  slab(b, [3.62, 0.5, -0.2], [3.94, 4.4, 0.2], 0.03, slabLook(STEEL));
  slab(b, [TALLY.x - TALLY.wide / 2, TALLY.y - TALLY.tall / 2, -TALLY.deep], [TALLY.x + TALLY.wide / 2, TALLY.y + TALLY.tall / 2, TALLY.deep], 0.06, slabLook(DARK));
  slab(b, [-2.28, TALLY.y + TALLY.tall / 2 - 0.02, -0.56], [4.5, TALLY.y + TALLY.tall / 2 + 0.12, 0.56], 0.03, slabLook(SOFT));
  for (const x of [-1.2, 1.1, 3.4]) slab(b, [x - 0.05, TALLY.y + TALLY.tall / 2 + 0.12, -0.05], [x + 0.05, TALLY.y + TALLY.tall / 2 + 0.5, 0.05], 0, slabLook(STEEL));
  slab(b, [-1.9, 1.9, -0.26], [3.62, 3.72, 0.26], 0.04, slabLook(DARK));
  for (const x of [-0.9, 2.9]) slab(b, [x - 0.06, 3.7, -0.08], [x + 0.06, TALLY.y - TALLY.tall / 2 + 0.02, 0.08], 0, slabLook(STEEL));

  for (const way of [1, -1] as const) {
    const board = facing(way, TALLY.x, TALLY.y, TALLY.deep);
    outlined(b, board, [0, 0], [TALLY.wide - 0.16, TALLY.tall - 0.16], 0.02, 0.04, lit('dimWarm'), LIFT);
    script(b, slide(board, 0, 0.93), 'TENANTS', { size: 0.26, weight: 0.046, lift: LIFT * 2 }, lit('amber'));
    for (const place of PLACES) {
      const flap = slide(board, flapAt(place), -0.16);
      plate(b, flap, [0, 0], [FLAP.wide, FLAP.tall], 0.04, NIGHT);
      const digit = STEADY[place];
      if (digit) script(b, flap, digit, { size: FLAP.size, weight: 0.15, lift: LIFT * 2 }, lit('cold'));
      patch(b, flap, [0, 0], [FLAP.wide, 0.035], of('graphite'), LIFT * 4);
      for (const x of [-FLAP.wide / 2 + 0.05, FLAP.wide / 2 - 0.05]) patch(b, flap, [x, 0], [0.07, 0.2], of('steel'), LIFT * 5);
    }
    const lower = facing(way, 0.86, 2.81, 0.26);
    plate(b, lower, [0, 0], [5.3, 1.62], 0.04, NIGHT);
    DISTRICTS.forEach(([label, count], row) => {
      const line = slide(lower, 0, 0.5 - row * 0.5);
      script(b, line, label, { x: -2.4 + scriptWidth(label, 0.27) / 2, size: 0.27, weight: 0.046, lift: LIFT * 2 }, lit('amber'));
      script(b, line, count, { x: 2.4 - scriptWidth(count, 0.27) / 2, size: 0.27, weight: 0.046, lift: LIFT * 2 }, lit('cold'));
      if (row < 2) patch(b, line, [0, -0.25], [4.9, 0.02], of('graphite'), LIFT * 2);
    });
  }
  for (const [digit, neon, from, span] of DIGITS) {
    moving([TALLY.x, TALLY.y - 0.16, 0], turns(0.11, from, span), (part) => {
      for (const way of [1, -1] as const) {
        const flap = facing(way, way * flapAt(5), 0, TALLY.deep);
        script(part, flap, digit, { size: FLAP.size, weight: 0.15, lift: LIFT * 2 }, lit(neon));
        if (neon === 'red') outlined(part, flap, [0, 0], [FLAP.wide - 0.04, FLAP.tall - 0.04], 0.02, 0.04, lit('red'), LIFT * 3);
      }
    });
  }

  slab(b, [-3.6, 10.42, -0.1], [-3.4, 11.2, 0.1], 0.02, slabLook(STEEL));
  slab(b, [-3.56, 11.0, -0.08], [-1.9, 11.14, 0.08], 0.02, slabLook(STEEL));
  moving([-1.9, 10.86, 0], sway('y', 0.5, 0.35), (part) => {
    slab(part, [-0.2, -0.16, -0.34], [0.2, 0.2, 0.42], 0.05, slabLook(ENAMEL));
    slab(part, [-0.24, 0.2, -0.38], [0.24, 0.26, 0.54], 0.02, slabLook(DARK));
    plate(part, south(0, 0.02, 0.42), [0, 0], [0.28, 0.28], 0.08, of('ink'));
    glint(part, south(0, 0.02, 0.42), [0, 0], [0.14, 0.14], 'red', LIFT * 3);
  });
  aerial(b, [-3.9, 10.42, 0], 1.0);
  moving([-3.9, 11.42, 0], blink(1.1), (part) => beacon(part, [0, 0, 0], 'red', 0.1));
});

const SIGN_SIZES = { eel: 0.2, bolt: 0.32, wave: 0.26, mcorp: 0.24 } as const;

type Quote = readonly [sign: keyof typeof SIGN_SIZES, price: string, rise: 1 | -1];

const QUOTES: readonly Quote[] = [['eel', '7', 1], ['bolt', '42', -1], ['wave', '3', 1], ['mcorp', '88', 1], ['bolt', '45', 1], ['eel', '6', -1], ['mcorp', '86', -1], ['wave', '4', 1], ['bolt', '39', -1]];

const exchangeDesk = prop((b, moving, variant) => {
  slab(b, [-1.46, 0, -0.94], [1.46, 0.12, 0.72], 0.04, slabLook(DARK, { top: skin('tread', 'enamelDeep', 1) }));
  slab(b, [-1.42, 0.12, 0.1], [1.42, 0.98, 0.56], 0.05, slabLook(GREY));
  slab(b, [-1.5, 0.98, -0.06], [1.5, 1.08, 0.78], 0.03, slabLook(STEEL));
  glint(b, south(0, 1.03, 0.78), [0, 0], [2.84, 0.035], 'amber');
  const front = south(0, 0.55, 0.56);
  for (const x of [-0.94, 0, 0.94]) {
    plate(b, front, [x, 0], [0.8, 0.62], 0.08, of('graphiteDeep'));
    mark(b, slide(front, x, 0.02), 'mcorp', { size: 0.26, weight: 0.05, lift: LIFT * 2 }, of('hazard'));
  }
  hatchTape(b, south(0, 0.18, 0.56), [0, 0], [2.7, 0.08]);
  for (const x of [-0.47, 0.47]) slab(b, [x - 0.03, 1.08, 0.12], [x + 0.03, 1.86, 0.6], 0, slabLook(DARK));
  for (const x of [-1.44, 1.44]) cuboid(b, [x, 0.12, -0.74], [0.12, 2.42, 0.14], 0.02, DARK);
  for (const x of [-1.44, 1.44]) cuboid(b, [x, 1.08, 0.5], [0.1, 1.44, 0.12], 0.02, DARK);
  for (const x of [-0.94, 0, 0.94]) {
    for (const panel of [south(x, 1.62, 0.5), { ...south(x, 1.62, 0.5), right: [-1, 0, 0] as const, out: [0, 0, -1] as const }]) patch(b, panel, [0, 0.06], [0.82, 0.56], pane('tint', 0.22));
    const screen = bolted(b, slide(south(x, 1.24, 0.06), 0, 0), [0, 0], [0.42, 0.26], 0.06, 0.02, DARK);
    glint(b, screen, [0, 0.03], [0.32, 0.14], 'cyan');
    glint(b, floor(x, 1.08, 0.62), [0, 0], [0.24, 0.12], 'green');
  }
  slab(b, [-1.52, 2.52, -0.9], [1.52, 2.62, 0.74], 0.03, slabLook(SOFT));
  const board = bolted(b, south(0, 2.98, 0.44), [0, 0], [2.96, 0.74], 0.2, 0.05, DARK);
  plate(b, board, [0, 0], [2.8, 0.6], 0.06, NIGHT);
  for (const [cell, x] of [-0.93, 0, 0.93].entries()) {
    const [sign, price, rise] = QUOTES[(variant * 2 + cell) % QUOTES.length]!;
    const at = slide(board, x, 0);
    if (cell > 0) patch(b, at, [-0.465, 0], [0.02, 0.5], of('graphite'), LIFT * 2);
    mark(b, slide(at, -0.29, 0), sign, { size: SIGN_SIZES[sign], weight: 0.036, lift: LIFT * 2 }, lit('amber'));
    script(b, slide(at, 0.09, 0), price, { size: 0.24, weight: 0.042, lift: LIFT * 2 }, lit('cold'));
    ribbon(b, slide(at, 0.36, 0), rise > 0 ? [[-0.07, -0.05], [0, 0.06], [0.07, -0.05]] : [[-0.07, 0.05], [0, -0.06], [0.07, 0.05]], 0.034, lit(rise > 0 ? 'green' : 'red'), { lift: LIFT * 2 });
  }
  const back = { centre: [0, 2.98, 0.44] as const, right: [-1, 0, 0] as const, up: [0, 1, 0] as const, out: [0, 0, -1] as const };
  louvres(b, back, [0, 0], [2.4, 0.4], 3, of('graphiteDeep'), LIFT);
  barrel(b, [1.1, 1.08, -0.02], [1.1, 1.34, -0.02], [[0, 0.09, of('hazardDeep')], [0.7, 0.09, of('hazard')], [1, 0.06, of('hazard')]], { sides: 8, end: of('graphiteDeep') });
  cable(b, [-1.38, 2.5, -0.74], [-1.3, 0.14, -0.6], 0.06, 0.02);
  moving([0, 2.98, 0.66], blink(0.8), (part) => glint(part, south(0, 0, 0), [1.3, 0.2], [0.05, 0.05], 'red'));
});

export const SQUARE = { tally, exchangeDesk } as const satisfies Readonly<Record<string, PropDesign>>;
