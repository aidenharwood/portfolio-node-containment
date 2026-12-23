import { bolted, cable, cuboid, DARK, floor, glint, GREY, hatchTape, LIFT, lit, of, outlined, pane, ringAt, skin, slide, SOFT, south, STEEL, STONE, type Neon } from '../kit/scenery.ts';
import { barrel, byFacing, hoop, hull, louvres, patch, ribbon, slab, slabLook, type Finish } from '../kit/hardware.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { mark, script } from '../kit/signage.ts';
import { blink, prop, spin, turns, type PropDesign } from './kit.ts';
import { aerial, beacon, plate } from './parts.ts';

const SIDES = [0, 1, 2, 3] as const;
const around = (b: ModelBuilder, build: (side: number) => void): void => SIDES.forEach((side) => b.at({ yaw: (side * Math.PI) / 2 }, () => build(side)));

const EIGHTH = 0.586;
const BOARD = { y: 5.3, out: 1.4, half: 1.34, wide: 2.6, tall: 1.5 } as const;
const COUNTS: readonly (readonly [digits: string, neon: Neon, from: number, span: number])[] = [['412012', 'cold', 0, 0.62], ['412013', 'red', 0.62, 0.38]];

const tally = prop((b, moving) => {
  const drum = (y0: number, y1: number, half: number, look: Finish): void => hull(b, [ringAt(0, y0, 0, half, half * EIGHTH), ringAt(0, y1, 0, half, half * EIGHTH)], byFacing(look), [of('graphiteDeep'), look.top]);
  const glow = (y: number, half: number, neon: Neon): void => hull(b, [ringAt(0, y, 0, half, half * EIGHTH), ringAt(0, y + 0.08, 0, half, half * EIGHTH)], () => lit(neon), [lit(neon), lit(neon)]);
  drum(0, 0.24, 2.44, STONE);
  glow(0.12, 2.46, 'cyan');
  drum(0.24, 0.5, 2.02, DARK);
  drum(0.5, 1.5, 1.24, GREY);
  glow(1.3, 1.27, 'amber');
  hull(b, [ringAt(0, 1.5, 0, 0.92), ringAt(0, 4.4, 0, 0.66)], byFacing(SOFT), [null, of('graphiteLight')]);
  around(b, () => {
    b.extrude({ profile: [[0.6, 0.5], [1.9, 0.5], [1.9, 0.8], [0.98, 2.2], [0.78, 4.3], [0.5, 4.3]], from: -0.13, to: 0.13, paint: of('graphite'), caps: of('steel') });
    glint(b, south(0, 1.06, 1.24), [-0.42, 0], [0.34, 0.5], 'dimCyan');
    glint(b, south(0, 1.06, 1.24), [0.42, 0], [0.34, 0.5], 'dimCyan');
    slab(b, [-BOARD.half, BOARD.y - 0.86, 0.9], [BOARD.half, BOARD.y + 0.98, BOARD.out], 0.05, slabLook(DARK));
    const face = south(0, BOARD.y, BOARD.out);
    plate(b, face, [0, -0.06], [BOARD.wide, BOARD.tall], 0.08, of('glass'));
    outlined(b, face, [0, -0.06], [BOARD.wide - 0.08, BOARD.tall - 0.08], 0.07, 0.035, lit('dimWarm'), LIFT * 2);
    script(b, slide(face, 0, 0.46), 'TENANTS', { size: 0.2, weight: 0.034, lift: LIFT * 2 }, lit('amber'));
    glint(b, face, [0, -0.62], [2.1, 0.05], 'dimWarm', LIFT * 2);
  });
  for (const [digits, neon, from, span] of COUNTS) {
    moving([0, BOARD.y, 0], turns(0.11, from, span), (part) => around(part, () => script(part, south(0, -0.16, BOARD.out), digits, { size: 0.5, weight: 0.075, lift: LIFT * 3 }, lit(neon))));
  }
  drum(BOARD.y + 0.94, BOARD.y + 1.2, 1.62, SOFT);
  glow(BOARD.y + 1.04, 1.65, 'amber');
  hull(b, [ringAt(0, 6.5, 0, 0.6), ringAt(0, 9.1, 0, 0.3)], byFacing(STEEL), [null, of('steelLight')]);
  for (const [y, radius, neon] of [[7.2, 1.3, 'cyan'], [7.9, 1.04, 'dimCyan'], [8.5, 0.78, 'cyan']] as const) {
    hoop(b, floor(0, y, 0), [radius - 0.13, radius], 0.1, 16, { face: of('steelLight'), outer: lit(neon), inner: of('graphite'), back: of('graphite') });
    around(b, () => slab(b, [-0.035, y + 0.02, 0.2], [0.035, y + 0.08, radius - 0.06], 0, slabLook(STEEL)));
  }
  aerial(b, [0.12, 9.1, 0], 1.1);
  moving([0, 9.1, 0], blink(1.1), (part) => beacon(part, [0, 0, 0], 'red', 0.11));
  moving([0, 6.86, 0], spin(0.5), (part) => around(part, (side) => {
    if (side % 2 === 0) slab(part, [-0.09, 0, 1.3], [0.09, 0.09, 1.62], 0.02, lit('amber'));
  }));
});

const PRICES: readonly (readonly [word: string, rise: 1 | -1])[] = [['EEL', 1], ['IRON', -1], ['SLEEP', 1]];

const exchangeDesk = prop((b, moving) => {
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
  plate(b, board, [0, 0], [2.8, 0.6], 0.06, of('glass'));
  script(b, slide(board, 0, 0.12), 'EXCHANGE', { size: 0.24, weight: 0.044, lift: LIFT * 2 }, lit('amber'));
  PRICES.forEach(([word, rise], index) => {
    const row = slide(board, -0.92 + index * 0.92, -0.17);
    script(b, row, word, { x: -0.08, size: 0.1, weight: 0.02, lift: LIFT * 2 }, lit('cold'));
    ribbon(b, slide(row, 0.24, 0), rise > 0 ? [[-0.05, -0.03], [0, 0.04], [0.05, -0.03]] : [[-0.05, 0.04], [0, -0.03], [0.05, 0.04]], 0.022, lit(rise > 0 ? 'green' : 'red'), { lift: LIFT * 2 });
  });
  const back = { centre: [0, 2.98, 0.44] as const, right: [-1, 0, 0] as const, up: [0, 1, 0] as const, out: [0, 0, -1] as const };
  louvres(b, back, [0, 0], [2.4, 0.4], 3, of('graphiteDeep'), LIFT);
  barrel(b, [1.1, 1.08, -0.02], [1.1, 1.34, -0.02], [[0, 0.09, of('hazardDeep')], [0.7, 0.09, of('hazard')], [1, 0.06, of('hazard')]], { sides: 8, end: of('graphiteDeep') });
  cable(b, [-1.38, 2.5, -0.74], [-1.3, 0.14, -0.6], 0.06, 0.02);
  moving([0, 2.98, 0.66], blink(0.8), (part) => glint(part, south(0, 0, 0), [1.3, 0.2], [0.05, 0.05], 'red'));
});

export const SQUARE = { tally, exchangeDesk } as const satisfies Readonly<Record<string, PropDesign>>;
