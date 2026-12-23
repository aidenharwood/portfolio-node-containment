import type { ModelBuilder } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, symbol, type Finish, type Outline, type Panel } from '../kit/hardware.ts';
import { AMBER, bolted, cable, chevronRow, CRIMSON, cross, cuboid, DARK, east, ENAMEL, fan, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, ringAt, run, screen, skin, slide, SOFT, south, STEEL, TEAL, turnedProfile, west, type Hue, type Neon } from '../kit/scenery.ts';
import { mark, script } from '../kit/signage.ts';
import { blink, both, flicker, onceUsed, prop, pump, sway, unlessUsed, windUp, type PropDesign } from './kit.ts';
import { aerial, beacon, lampPost, paper, plate, readout } from './parts.ts';

export const signalLamp = prop((b) => {
  lampPost(b, 2.3);
  const box = bolted(b, south(0, 1.02, 0.09), [0, 0], [0.24, 0.36], 0.12, 0.03, DARK);
  louvres(b, box, [0, -0.06], [0.15, 0.13], 3, of('graphiteLight'), LIFT);
  glint(b, box, [-0.045, 0.1], [0.05, 0.035], 'green');
  glint(b, box, [0.045, 0.1], [0.05, 0.035], 'amber');
  for (const panel of [south(0, 1.72, 0.083), north(0, 1.72, -0.083)]) glint(b, panel, [0, 0], [0.034, 0.9], 'cyan');
  hull(b, [ringAt(0, 2.26, 0, 0.11), ringAt(0, 2.36, 0, 0.23), ringAt(0, 2.42, 0, 0.23)], byFacing(SOFT), [of('graphite'), of('graphiteLight')]);
  hull(b, [ringAt(0, 2.42, 0, 0.16), ringAt(0, 2.68, 0, 0.16)], () => lit('cyan'));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) cuboid(b, [x * 0.15, 2.4, z * 0.15], [0.05, 0.32, 0.05], 0.01, DARK);
  hull(b, [ringAt(0, 2.68, 0, 0.27), ringAt(0, 2.76, 0, 0.27), ringAt(0, 2.86, 0, 0.12)], byFacing(SOFT), [of('graphiteDeep'), of('steel')]);
  slab(b, [0.08, 2.06, -0.03], [0.44, 2.12, 0.03], 0.01, of('steel'));
  hull(b, [ringAt(0.42, 1.92, 0, 0.05), ringAt(0.42, 2.06, 0, 0.1)], byFacing(DARK), [lit('dimCyan'), of('graphiteLight')]);
  pipe(b, [[0, 2.84, 0], [0, 3.08, 0]], { radius: [0.02, 0.01], sides: 4, paint: of('steel') });
});

export const spillLight = prop((b) => {
  cuboid(b, [0, 0, 0], [0.62, 0.14, 0.56], 0.04, DARK);
  cuboid(b, [0, 0.14, 0], [0.34, 0.16, 0.3], 0.03, GREY);
  moulded(b, [[-0.1, 0.3], [0.1, 0.3], [0.08, 1.24], [-0.08, 1.24]], -0.08, 0.08, 0.02, SOFT);
  glint(b, south(0, 0.76, 0.08), [0, 0], [0.07, 0.72], 'green');
  moulded(b, [[-0.3, 1.16], [0.3, 1.16], [0.36, 1.3], [0.3, 1.66], [-0.3, 1.66], [-0.36, 1.3]], -0.2, 0.2, 0.04, DARK);
  for (const panel of [south(0, 1.42, 0.2), north(0, 1.42, -0.2)]) {
    plate(b, panel, [0, 0], [0.5, 0.36], 0.08, lit('green'));
    for (const x of [-0.13, 0, 0.13]) patch(b, panel, [x, 0], [0.025, 0.36], of('graphiteDeep'), LIFT * 2);
  }
  for (const side of [1, -1]) plate(b, side === 1 ? east(0.33, 1.4, 0) : west(-0.33, 1.4, 0), [0, 0], [0.2, 0.2], 0.04, lit('dimGreen'), 0.02);
  slab(b, [-0.42, 1.66, -0.26], [0.42, 1.73, 0.28], 0.03, { front: of('teal'), back: of('teal'), side: of('teal'), top: of('tealLight'), bottom: of('graphiteDeep') });
  pipe(b, curve([[0, 1.73, 0], [0.02, 1.9, 0], [0.16, 1.92, 0]], 3), { radius: 0.02, sides: 4, paint: of('steelLight') });
  slab(b, [-0.17, 0.62, -0.13], [0.17, 0.8, 0.13], 0.02, { front: of('rose'), back: of('rose'), side: of('rose'), top: of('rose') });
  decal(b, south(0.06, 0.55, 0.12), [[-0.05, 0.1], [0.05, 0.1], [0.06, -0.1], [-0.03, -0.12]], of('rose'), LIFT);
  cable(b, [-0.24, 1.2, -0.1], [-0.3, 0.02, -0.24], 0.05, 0.016);
});

function directoryPost(b: ModelBuilder, look: typeof DARK, neon: Neon): void {
  cuboid(b, [0, 0, 0], [0.74, 0.14, 0.62], 0.04, DARK);
  cuboid(b, [0, 0.14, 0], [0.5, 0.1, 0.4], 0.03, GREY);
  for (const x of [-0.17, 0.17]) cuboid(b, [x, 0.24, 0], [0.09, 0.9, 0.12], 0.02, look);
  patch(b, south(0, 0.66, 0.02), [0, 0], [0.26, 0.72], lit(neon), 0);
  patch(b, north(0, 0.66, -0.02), [0, 0], [0.26, 0.72], lit(neon), 0);
}

export const spillSign = prop((b) => {
  directoryPost(b, SOFT, 'dimViolet');
  moulded(b, chamfered([0, 1.42], [0.94, 0.74], 0.08), -0.12, 0.12, 0.03, PLUM);
  const face = south(0, 1.42, 0.12);
  plate(b, face, [0, 0], [0.82, 0.62], 0.05, of('glass'));
  script(b, slide(face, -0.2, 0.14), '04', { size: 0.24, lift: LIFT * 2 }, lit('violet'));
  ribbon(b, face, [[0.02, 0.2], [0.16, 0.2], [0.22, 0.12], [0.34, 0.12]], 0.024, lit('cyan'), { lift: LIFT * 2 });
  ribbon(b, face, [[-0.34, -0.16], [-0.12, -0.16], [0, -0.04], [0.16, -0.04], [0.3, -0.18]], 0.024, lit('violet'), { lift: LIFT * 2 });
  for (const [x, y] of [[-0.12, -0.16], [0.16, -0.04], [0.22, 0.12]] as const) plate(b, face, [x, y], [0.055, 0.055], 0.016, lit('cold'), LIFT * 3);
  ribbon(b, face, [[-0.24, -0.26], [0.02, 0.0], [0.05, -0.2], [0.26, -0.02]], 0.03, of('crimson'), { lift: LIFT * 4 });
  hoop(b, slide(face, 0.28, -0.18), [0.065, 0.09], LIFT * 4, 8, { face: of('crimson') });
  const back = north(0, 1.42, -0.12);
  plate(b, back, [0, 0], [0.82, 0.62], 0.05, lit('dimViolet'));
  script(b, back, 'SPILL', { size: 0.2, lift: LIFT * 2 }, lit('cold'));
  cuboid(b, [0, 1.79, 0.03], [1.0, 0.06, 0.34], 0.02, DARK);
  paper(b, slide(face, 0.36, -0.36), [0, 0], [0.13, 0.17]);
  beacon(b, [-0.36, 1.85, 0], 'violet', 0.035);
});

export const rentClock = prop((b, moving) => {
  directoryPost(b, STEEL, 'dimWarm');
  moulded(b, chamfered([0, 1.42], [0.92, 0.8], 0.14), -0.17, 0.17, 0.04, DARK);
  const face = south(0, 1.42, 0.17);
  plate(b, face, [0, 0.1], [0.72, 0.4], 0.06, of('glass'));
  script(b, slide(face, 0, 0.12), '08', { size: 0.27, lift: LIFT * 2 }, lit('amber'));
  patch(b, face, [0, -0.07], [0.6, 0.02], lit('dimWarm'), LIFT * 2);
  const slot = bolted(b, face, [0, -0.24], [0.56, 0.16], 0.09, 0.02, STEEL);
  patch(b, slot, [0, 0], [0.4, 0.035], of('graphiteDeep'), LIFT);
  glint(b, slot, [0.23, 0.0], [0.03, 0.05], 'red');
  const strip: Point[] = [[0, 1.18, 0.265], [0, 1.02, 0.32], [0, 0.78, 0.31], [0, 0.55, 0.36], [0, 0.42, 0.46], [0, 0.46, 0.55]];
  b.newSurface();
  for (const way of [1, -1]) b.sheet({ rows: strip.map(([, y, z]): Point[] => (way === 1 ? [[-0.13, y, z], [0.13, y, z]] : [[0.13, y, z - 0.004], [-0.13, y, z - 0.004]])).reverse(), paint: of('cream', { flat: true }) });
  b.newSurface();
  for (const [y, z] of [[1.1, 0.293], [0.94, 0.317], [0.86, 0.314]] as const) patch(b, panelAt([0, y, z], [0, 0.2, 1]), [-0.03, 0], [0.14, 0.016], of('graphite'), 0.012);
  cuboid(b, [0, 1.8, 0], [0.5, 0.08, 0.26], 0.02, STEEL);
  barrel(b, [0.3, 1.56, -0.17], [0.3, 1.56, -0.3], [[0, 0.1, of('steel')], [1, 0.07, of('steel')]], { sides: 6, end: of('graphite') });
  patch(b, north(0, 1.42, -0.17), [0, 0], [0.6, 0.5], skin('grating', 'steelLight', 2), LIFT);
  moving([0, 1.88, 0], blink(3.1), (part) => beacon(part, [0, 0, 0], 'amber', 0.045));
});

function drum(b: ModelBuilder, at: Point, radius: number, tall: number, look: Hue, band: Hue, marked: boolean): void {
  b.at({ x: at[0], y: at[1], z: at[2] }, () => {
    barrel(b, [0, 0, 0], [0, tall, 0], [[0, radius * 0.95, of('graphiteDeep')], [0.04, radius, of(look)], [0.3, radius, of(band)], [0.33, radius * 1.07, of(band)], [0.37, radius, of(look)], [0.63, radius, of('graphiteLight')], [0.66, radius * 1.07, of('graphiteLight')], [0.7, radius, of(look)], [0.94, radius, of('graphiteLight')], [1, radius * 1.06, of('graphiteLight')]], { sides: 10, start: of('graphiteDeep'), end: of('graphiteLight'), flat: true });
    hoop(b, floor(0, tall, 0), [radius * 0.84, radius * 1.06], 0.025, 10, { face: of('steel'), outer: of('graphiteLight'), inner: of('graphiteDeep') });
    barrel(b, [radius * 0.4, tall, radius * 0.2], [radius * 0.4, tall + 0.04, radius * 0.2], [[0, radius * 0.17, of('steelLight')], [1, radius * 0.17, of('steelLight')]], { sides: 6, end: of('steelLight') });
    if (!marked) return;
    const plaque = bolted(b, south(0, tall * 0.5, radius * 0.94), [0, 0], [radius * 0.95, radius * 0.95], 0.03, 0.008, ENAMEL);
    symbol(b, plaque, 'trefoil', { cell: 0.02, lift: LIFT }, of('graphiteDeep'));
  });
}

export const effluent = prop((b) => {
  for (const z of [-0.3, 0, 0.3]) cuboid(b, [0, 0, z], [0.94, 0.06, 0.12], 0.01, DARK);
  slab(b, [-0.48, 0.06, -0.44], [0.48, 0.12, 0.44], 0.02, { front: of('graphiteLight'), side: of('graphiteLight'), back: of('graphite'), top: skin('grating', 'steelLight', 1), edge: of('steel') });
  drum(b, [-0.22, 0.12, -0.18], 0.215, 0.68, 'crimson', 'hazard', true);
  drum(b, [0.24, 0.12, -0.2], 0.2, 0.64, 'crimson', 'graphiteLight', false);
  drum(b, [0.06, 0.12, 0.22], 0.19, 0.6, 'crimson', 'hazard', true);
  b.at({ x: 0.03, y: 0.94, z: -0.17, roll: Math.PI / 2 - 0.08, yaw: 0.16 }, () => drum(b, [0, -0.3, 0], 0.17, 0.56, 'rustDeep', 'hazard', false));
  decal(b, floor(0.3, 0.125, 0.33), [[-0.16, -0.08], [0.08, -0.1], [0.16, 0.02], [0.04, 0.1], [-0.12, 0.06]], lit('dimGreen'), LIFT);
  pipe(b, curve([[0.42, 0.2, 0.3], [0.45, 0.5, 0.1], [0.4, 0.78, -0.1]], 3), { radius: 0.014, sides: 3, paint: of('hazard') });
});

export interface BikeLook {
  readonly tank: Finish;
  readonly pack: Finish;
  readonly rims: Neon | null;
}

export function bike(b: ModelBuilder, { tank: paintwork, pack, rims }: BikeLook): void {
  for (const [z, tilt] of [[0.78, 1], [-0.78, -1]] as const) {
    const hub = east(-0.1, 0.36, z);
    hoop(b, hub, [0.22, 0.36], 0.2, 12, { face: of('rubber'), outer: of('graphiteDeep'), inner: of('graphite'), back: of('rubber') });
    for (const [panel, lift] of [[hub, 0.2], [west(0.1, 0.36, z), 0.2]] as const) hoop(b, slide(panel, 0, 0, lift), [0.2, 0.235], LIFT, 12, { face: rims ? lit(rims) : of('steel') });
    turnedProfile(b, [[tilt * -(0.78 - 0.1), 0.56], [tilt * -(0.78 + 0.2), 0.66], [tilt * -(0.78 - 0.2), 0.8], [tilt * -(0.78 - 0.5), 0.74]], -0.13, 0.13, 0.03, SOFT, [of('graphite'), of('graphite')]);
  }
  turnedProfile(b, [[-0.5, 0.42], [0.34, 0.3], [0.5, 0.46], [0.42, 0.62], [-0.2, 0.78], [-0.56, 0.72]], -0.14, 0.14, 0.04, DARK, [of('graphite'), of('graphite')]);
  turnedProfile(b, [[-0.86, 0.86], [-0.34, 0.66], [0.06, 0.74], [-0.04, 0.96], [-0.5, 1.04]], -0.16, 0.16, 0.06, paintwork, [paintwork.face, paintwork.face]);
  turnedProfile(b, [[0.08, 0.72], [0.98, 0.84], [0.92, 0.96], [0.5, 0.88], [0.1, 0.86]], -0.13, 0.13, 0.04, DARK, [of('graphite'), of('graphite')]);
  cuboid(b, [0, 0.96, -0.72], [0.36, 0.3, 0.34], 0.04, pack);
  hatchTape(b, north(0, 1.1, -0.89), [0, 0], [0.32, 0.07]);
  const nose = panelAt([0, 0.94, 0.78], [0, 0.35, 1]);
  bolted(b, nose, [0, 0], [0.26, 0.16], 0.08, 0.03, DARK);
  patch(b, slide(nose, 0, 0, 0.08), [0, 0], [0.2, 0.045], rims ? lit('cold') : of('sheen'), LIFT);
  patch(b, panelAt([0, 0.88, -0.97], [0, 0.2, -1]), [0, 0], [0.2, 0.035], rims ? lit('red') : of('crimson'), 0.012);
  pipe(b, [[-0.36, 1.08, 0.34], [-0.2, 1.1, 0.46], [0.2, 1.1, 0.46], [0.36, 1.08, 0.34]], { radius: 0.022, sides: 5, paint: (segment) => of(segment === 1 ? 'steel' : 'rubber'), caps: of('rubber') });
  b.at({ x: 0, y: 1.02, z: 0.56, pitch: -0.7 }, () => slab(b, [-0.12, 0, -0.012], [0.12, 0.2, 0.012], 0.01, pane('tint', 0.5)));
  for (const [panel, flip] of [[east(0.14, 0.56, 0), 1], [west(-0.14, 0.56, 0), -1]] as const) {
    louvres(b, slide(panel, flip * 0.06, 0), [0, 0], [0.34, 0.16], 3, of('graphiteLight'), LIFT);
    if (rims) glint(b, slide(panel, flip * -0.24, 0.02), [0, 0], [0.12, 0.03], rims);
  }
  pipe(b, [[0.12, 0.3, -0.12], [0.24, 0.12, -0.2], [0.3, 0.01, -0.26]], { radius: 0.018, sides: 4, paint: of('steel') });
}

export const magBike = prop((b) => {
  b.at({ yaw: Math.PI / 2, scale: 0.88 }, () => bike(b, { tank: CRIMSON, pack: AMBER, rims: 'cyan' }));
});

const DOSES: readonly Neon[] = ['pink', 'cyan', 'green', 'amber'];

export interface VendLook {
  readonly shell: Finish;
  readonly neon: Neon;
  readonly dim: Neon;
  readonly word: string;
  readonly code: string;
  readonly goods: readonly Neon[];
  readonly badge: (b: ModelBuilder, panel: Panel) => void;
}

export function vend(b: ModelBuilder, { shell, neon, dim, word, code, goods, badge }: VendLook): void {
  cuboid(b, [0, 0, 0], [1.0, 0.14, 0.74], 0.03, DARK);
  moulded(b, chamfered([0, 1.1], [1.1, 1.96], 0.1), -0.4, 0.34, 0.03, shell);
  const face = south(0, 1.1, 0.34);
  const bay = bolted(b, face, [-0.13, -0.14], [0.68, 1.02], 0.07, 0.03, DARK);
  patch(b, bay, [0, 0], [0.58, 0.92], of('glass'), LIFT);
  for (let row = 0; row < 4; row++) {
    const y = 0.34 - row * 0.22;
    patch(b, bay, [0, y - 0.075], [0.56, 0.016], of('steel'), LIFT * 2);
    for (let slot = 0; slot < 4; slot++) {
      const x = -0.21 + slot * 0.14;
      if ((row * 5 + slot) % 7 === 3) continue;
      patch(b, bay, [x, y], [0.055, 0.1], lit(goods[(row + slot * 3) % goods.length]!), LIFT * 2);
      patch(b, bay, [x, y + 0.066], [0.035, 0.022], of('ink'), LIFT * 2);
    }
  }
  const head = bolted(b, face, [0, 0.66], [0.94, 0.42], 0.1, 0.04, DARK);
  patch(b, head, [0, 0], [0.86, 0.34], lit(dim), LIFT);
  badge(b, slide(head, -0.29, 0));
  script(b, head, word, { x: 0.14, size: 0.155, lift: LIFT * 2 }, lit('cold'));
  const keys = bolted(b, face, [0.37, -0.1], [0.24, 0.7], 0.07, 0.03, SOFT);
  screen(b, slide(keys, 0, 0.2), [0.18, 0.2], 'cyan', 5);
  for (let key = 0; key < 9; key++) patch(b, keys, [-0.05 + (key % 3) * 0.05, 0.03 - Math.floor(key / 3) * 0.05], [0.034, 0.032], of('ink'), LIFT);
  glint(b, keys, [0, -0.17], [0.15, 0.1], 'green');
  patch(b, keys, [0, -0.29], [0.14, 0.03], of('graphiteDeep'), LIFT);
  const tray = bolted(b, face, [-0.13, -0.8], [0.7, 0.22], 0.12, 0.04, STEEL);
  patch(b, tray, [0, 0.01], [0.56, 0.12], of('graphiteDeep'), LIFT);
  glint(b, tray, [0, -0.075], [0.56, 0.018], neon);
  for (const x of [-0.525, 0.525]) glint(b, slide(face, x, -0.06), [0, 0], [0.022, 1.5], neon);
  cuboid(b, [0.2, 2.08, -0.1], [0.42, 0.16, 0.4], 0.03, SOFT);
  run(b, [[-0.35, 2.05, -0.2], [-0.35, 2.3, -0.2], [-0.35, 2.3, -0.42]], 0.045, 'steel');
  script(b, east(0.55, 1.35, -0.03), code, { size: 0.13, lift: LIFT }, of('ink'));
  louvres(b, east(0.55, 0.6, -0.03), [0, 0], [0.4, 0.3], 5, of('graphiteDeep'), LIFT);
  louvres(b, west(-0.55, 0.9, -0.03), [0, 0], [0.4, 0.5], 6, of('graphiteDeep'), LIFT);
  const hatch = bolted(b, north(0, 1.06, -0.4), [0, 0], [0.82, 1.5], 0.03, 0.012, SOFT);
  louvres(b, hatch, [0, 0.44], [0.6, 0.42], 5, of('graphiteDeep'), LIFT);
  fan(b, slide(hatch, 0, -0.12), 0.2);
  hatchTape(b, hatch, [0, -0.58], [0.66, 0.1]);
  cable(b, [0.3, 0.42, -0.43], [0.46, 0.04, -0.4], 0.04, 0.018, of('rubber'), 3);
}

export const doseVend = prop((b, moving) => {
  b.at({ scale: 0.9, z: 0.02 }, () => vend(b, { shell: PLUM, neon: 'pink', dim: 'dimPink', word: 'DOSE', code: 'RX-7', goods: DOSES, badge: (part, panel) => cross(part, panel, [0, 0], 0.2, lit('pink'), LIFT * 2) }));
  moving([-0.12, 0.36, 0.45], both(blink(0.9, 0, -0.2)), (part) => {
    for (const [x, neon] of [[-0.08, 'pink'], [0.06, 'cyan']] as const) barrel(part, [x - 0.04, 0, 0], [x + 0.04, 0, 0], [[0, 0.02, of('ink')], [0.4, 0.02, lit(neon)], [1, 0.02, lit(neon)]], { sides: 6, start: of('ink'), end: lit(neon) });
  });
});

export const hotline = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.92, 0.12, 0.78], 0.04, DARK);
  moulded(b, [[-0.4, 0.12], [0.4, 0.12], [0.4, 1.76], [0.28, 1.88], [-0.28, 1.88], [-0.4, 1.76]], -0.32, -0.02, 0.04, GREY);
  for (const side of [-1, 1]) slab(b, [side * 0.36 - 0.045, 0.7, -0.06], [side * 0.36 + 0.045, 1.84, 0.34], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
  slab(b, [-0.42, 1.78, -0.06], [0.42, 1.92, 0.4], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
  const crown = south(0, 1.85, 0.4);
  patch(b, crown, [0, 0], [0.74, 0.09], lit('amber'), LIFT);
  script(b, crown, 'HELP', { size: 0.065, lift: LIFT * 2 }, of('graphiteDeep'));
  const face = south(0, 1.24, -0.02);
  plate(b, face, [0, 0.0], [0.62, 0.98], 0.05, of('graphiteDeep'));
  const desk = bolted(b, face, [0, -0.36], [0.6, 0.12], 0.22, 0.03, STEEL);
  patch(b, desk, [0, 0], [0.4, 0.03], of('graphiteDeep'), LIFT);
  readout(b, slide(face, -0.08, 0.2), [0, 0], [0.32, 0.3], 'green', 8);
  for (let key = 0; key < 12; key++) patch(b, face, [-0.16 + (key % 3) * 0.08, -0.06 - Math.floor(key / 3) * 0.05], [0.05, 0.032], of('ink'), LIFT * 2);
  const cradle = bolted(b, face, [0.2, 0.06], [0.12, 0.5], 0.07, 0.02, AMBER);
  for (const y of [-0.16, 0.16]) barrel(b, [0.2, 1.3 + y - 0.045, 0.1], [0.2, 1.3 + y + 0.045, 0.1], [[0, 0.055, of('rubber')], [1, 0.055, of('rubber')]], { sides: 6, start: of('graphite'), end: of('graphite') });
  patch(b, cradle, [0, 0], [0.05, 0.3], of('rubber'), 0.03);
  pipe(b, curve([[0.2, 1.08, 0.1], [0.26, 0.82, 0.24], [0.1, 0.56, 0.32], [0.2, 0.34, 0.36]], 4), { radius: 0.018, sides: 4, paint: (segment) => of(segment % 2 ? 'rubber' : 'graphiteLight') });
  for (const [x, y, z, neon] of [[0.17, 0.3, 0.38, 'amber'], [0.23, 0.3, 0.37, 'red']] as const) barrel(b, [0.2, 0.35, 0.36], [x, y, z], [[0, 0.007, of('hazard')], [1, 0.007, lit(neon)]], { sides: 3 });
  paper(b, west(-0.405, 1.3, 0.14), [0, 0], [0.16, 0.22]);
  chevronRow(b, south(0, 0.26, -0.02), [0, 0], 4, [0.17, 0.12], of('hazard'));
  aerial(b, [-0.24, 1.9, -0.16], 0.5, 'amber', 1);
  moving([0, 1.13, 0.09], flicker(0.6), (part) => glint(part, south(0.2, 0.3, 0.06), [0, 0], [0.05, 0.03], 'red'));
});

export const callBox = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.72, 0.18, 0.64], 0.05, DARK);
  cuboid(b, [0, 0.18, 0], [0.2, 1.8, 0.16], 0.03, SOFT);
  moulded(b, chamfered([0, 1.14], [0.7, 0.86], 0.09), -0.26, 0.26, 0.04, AMBER);
  const face = south(0, 1.14, 0.26);
  const bay = bolted(b, face, [0, 0], [0.52, 0.66], 0.05, 0.02, DARK);
  patch(b, bay, [0, 0.2], [0.4, 0.14], of('glass'), LIFT);
  for (let track = 0; track < 4; track++) patch(b, bay, [0, 0.245 - track * 0.03], [0.34 - ((track * 7) % 5) * 0.03, 0.014], lit(track === 1 ? 'pink' : 'cold'), LIFT * 2);
  for (const [at, hue] of [[-0.13, 'crimson'], [0, 'cream'], [0.13, 'cream']] as const) {
    const key = bolted(b, bay, [at, 0.02], [0.1, 0.1], 0.03, 0.01, ENAMEL);
    patch(b, key, [0, 0], [0.06, 0.06], of(hue), LIFT);
  }
  louvres(b, bay, [0, -0.17], [0.36, 0.18], 4, of('graphiteLight'), LIFT);
  script(b, slide(face, 0, -0.385), 'BUS', { size: 0.055, lift: LIFT }, of('graphiteDeep'));
  hatchTape(b, east(0.35, 1.14, 0), [0, 0], [0.36, 0.1]);
  hatchTape(b, west(-0.35, 1.14, 0), [0, 0], [0.36, 0.1]);
  const horn = (z0: number, z1: number, inner: number, outer: number): void => hull(b, [chamfered([0, 0], [inner * 2, inner * 1.7], inner * 0.5).map(([x, y]): Point => [x, 2.16 + y, z0]), chamfered([0, 0], [outer * 2, outer * 1.7], outer * 0.4).map(([x, y]): Point => [x, 2.16 + y, z1])], byFacing(AMBER), [of('graphite'), null]);
  cuboid(b, [0, 1.96, -0.12], [0.3, 0.36, 0.26], 0.03, DARK);
  b.lined(of('hazardDeep', { flat: true }), () => horn(-0.02, 0.34, 0.12, 0.46));
  const mouth = south(0, 2.16, 0.3);
  decal(b, mouth, chamfered([0, 0], [0.78, 0.66], 0.16), of('graphiteDeep'), 0);
  outlined(b, south(0, 2.16, 0.34), [0, 0], [0.88, 0.74], 0.18, 0.05, of('hazard'), 0.004);
  for (let slat = 0; slat < 4; slat++) patch(b, mouth, [0, (slat - 1.5) * 0.15], [0.64 - Math.abs(slat - 1.5) * 0.1, 0.045], slat === 1 ? lit('amber') : of('steel'), LIFT);
  pipe(b, curve([[0.1, 0.24, -0.08], [0.26, 0.5, -0.2], [0.2, 0.78, -0.26]], 3), { radius: 0.02, sides: 4, paint: of('rubber') });
  moving([0, 2.42, -0.14], blink(2.6), (part) => beacon(part, [0, 0, 0], 'amber', 0.05));
});

const LINES: readonly { readonly neon: Neon; readonly path: Outline }[] = [
  { neon: 'cyan', path: [[-0.32, 0.3], [-0.12, 0.3], [0.05, 0.12], [0.05, -0.12], [0.22, -0.3]] },
  { neon: 'pink', path: [[-0.32, -0.02], [-0.14, -0.02], [0.14, 0.26], [0.32, 0.26]] },
  { neon: 'amber', path: [[-0.26, -0.32], [-0.1, -0.16], [0.32, -0.16]] },
];

const directoryBoard = (spill: 'left' | 'right'): PropDesign => prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.92, 0.12, 0.5], 0.04, DARK);
  for (const x of [-0.41, 0.41]) cuboid(b, [x, 0.1, 0], [0.08, 2.1, 0.12], 0.02, SOFT);
  cuboid(b, [0, 0.46, 0], [0.84, 1.44, 0.16], 0.04, DARK);
  const face = south(0, 1.26, 0.08);
  patch(b, face, [0, 0], [0.72, 0.8], lit('night'), LIFT);
  for (const { neon, path } of LINES) {
    ribbon(b, face, path, 0.028, lit(neon), { lift: LIFT * 2 });
    for (const [x, y] of path) decal(b, face, chamfered([x, y], [0.055, 0.055], 0.017), lit('cold'), LIFT * 3);
  }
  const arrow = slide(face, 0, -0.56);
  patch(b, arrow, [0, 0], [0.72, 0.2], of('glass'), LIFT);
  const away = ([x, y, z]: Point): Point => [-x, -y, -z];
  const toward = spill === 'right' ? arrow : { ...arrow, right: away(arrow.right), up: away(arrow.up) };
  mark(b, toward, 'arrow', { x: 0.2, size: 0.12, weight: 0.034, lift: LIFT * 2 }, lit('amber'));
  script(b, arrow, 'SPILL', { x: spill === 'right' ? -0.12 : 0.12, size: 0.1, lift: LIFT * 2 }, lit('amber'));
  const head = bolted(b, south(0, 2.02, 0.06), [0, 0], [0.92, 0.3], 0.08, 0.03, SOFT);
  patch(b, head, [0, 0], [0.84, 0.22], of('glass'), LIFT);
  script(b, head, 'W1', { x: -0.2, size: 0.15, lift: LIFT * 2 }, lit('amber'));
  const back = north(0, 1.18, -0.08);
  patch(b, back, [0, 0], [0.72, 1.2], lit('dimCyan'), LIFT);
  script(b, back, 'STAY', { y: 0.16, size: 0.18, lift: LIFT * 2 }, lit('cold'));
  script(b, back, 'DRY', { y: -0.1, size: 0.18, lift: LIFT * 2 }, lit('cold'));
  cuboid(b, [0, 2.2, 0.05], [1.0, 0.06, 0.4], 0.02, SOFT);
  aerial(b, [0.34, 2.26, -0.04], 0.34, 'red', 1);
  moving([0.2, 2.02, 0.14], blink(4.2), (part) => {
    for (const x of [-0.05, 0.07]) glint(part, south(x, 0, 0), [0, 0], [0.05, 0.16], 'red', LIFT * 2);
  });
});

export const meridianSign = directoryBoard('left');

export const meridianSignTurned = directoryBoard('right');

export const isolationGate = prop((b, moving) => {
  const [face, dark] = [skin('concrete', 'enamel', 1), of('graphite')];
  b.extrude({ profile: [[-0.34, 0], [0.34, 0], [0.34, 0.1], [0.18, 0.3], [0.13, 0.74], [-0.13, 0.74], [-0.18, 0.3], [-0.34, 0.1]], from: -1.18, to: 1.18, paint: [dark, dark, of('enamelDark'), face, of('enamelDeep'), face, of('enamelDark'), dark], caps: of('enamelDark') });
  for (const way of [1, -1] as const) {
    const side = panelAt([0, 0.52, way * 0.158], [0, 0.1, way]);
    patch(b, side, [0, 0], [2.3, 0.26], of('graphiteDeep'), LIFT);
    chevronRow(b, side, [0, 0], 8, [0.28, 0.26], of('hazard'), LIFT * 2);
    for (const x of [-0.07, 0.07]) patch(b, side, [x, 0], [0.08, 0.3], lit('red'), LIFT * 3);
  }
  for (const x of [-1.3, 1.3]) {
    cuboid(b, [x, 0, 0], [0.32, 0.12, 0.66], 0.03, DARK);
    cuboid(b, [x, 0.12, 0], [0.24, 0.92, 0.3], 0.04, SOFT);
    for (const panel of [south(x, 0.62, 0.15), north(x, 0.62, -0.15)]) glint(b, panel, [0, 0], [0.05, 0.5], 'red');
  }
  slab(b, [-1.2, 0.86, -0.05], [1.2, 0.96, 0.05], 0.02, { front: of('enamel'), back: of('enamel'), side: of('enamel'), top: of('enamelLight'), bottom: of('enamelDark') });
  for (const panel of [south(0, 0.91, 0.05), north(0, 0.91, -0.05)]) chevronRow(b, panel, [0, 0], 7, [0.34, 0.1], of('crimson'));
  slab(b, [-0.36, 0.96, -0.03], [0.36, 1.2, 0.03], 0.01, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight') });
  for (const panel of [south(0, 1.08, 0.03), north(0, 1.08, -0.03)]) script(b, panel, 'SEALED', { size: 0.1, lift: LIFT }, lit('red'));
  for (const [x, phase] of [[-1.3, 0], [1.3, Math.PI]] as const) moving([x, 1.04, 0], blink(3.4, phase), (part) => beacon(part, [0, 0, 0], 'red', 0.07));
});

const APRONS: readonly { readonly cloth: Hue; readonly band: Hue }[] = [{ cloth: 'cream', band: 'teal' }, { cloth: 'rose', band: 'cream' }, { cloth: 'navy', band: 'teal' }, { cloth: 'enamel', band: 'crimson' }];

export const dryingRack = prop((b, moving) => {
  for (const x of [-1.86, 1.86]) {
    cuboid(b, [x, 0, 0], [0.3, 0.12, 0.5], 0.04, DARK);
    cuboid(b, [x, 0.12, 0], [0.11, 1.5, 0.12], 0.02, SOFT);
    glint(b, south(x, 1.5, 0.06), [0, 0], [0.05, 0.14], 'amber');
    pipe(b, [[x, 0.5, 0], [x - Math.sign(x) * 0.34, 1.42, 0]], { radius: 0.02, sides: 4, paint: of('steel') });
  }
  barrel(b, [-1.92, 1.44, 0], [1.92, 1.44, 0], [[0, 0.036, of('steelLight')], [1, 0.036, of('steelLight')]], { sides: 6, start: of('graphite'), end: of('graphite') });
  cuboid(b, [1.86, 1.62, 0], [0.2, 0.1, 0.2], 0.03, STEEL);
  cable(b, [-1.86, 1.6, 0], [1.86, 1.68, 0], 0.16, 0.012);
  APRONS.forEach(({ cloth, band }, index) => {
    moving([-1.26 + index * 0.84, 1.44, 0], sway('x', 0.16, 1.7, index * 1.3), (part) => {
      hoop(part, south(0, 0.02, -0.01), [0.034, 0.05], 0.02, 6, { face: of('steelLight'), back: of('steelLight') });
      const shape: Outline = [[-0.3, -1.02], [0.3, -1.02], [0.32, -0.46], [0.15, -0.3], [0.13, -0.05], [-0.13, -0.05], [-0.15, -0.3], [-0.32, -0.46]];
      for (const [panel, tone] of [[south(0, 0, 0), cloth], [north(0, 0, 0), cloth]] as const) {
        decal(part, panel, shape, of(tone), 0);
        patch(part, panel, [0, -0.52], [0.6, 0.06], of(band), LIFT);
        patch(part, panel, [0, -0.78], [0.3, 0.2], of(band), LIFT);
        patch(part, panel, [0, -0.7], [0.3, 0.02], of('graphite'), LIFT * 2);
      }
      const tag = slide(south(0, 0, 0), 0.08, -0.2, LIFT);
      patch(part, tag, [0, 0], [0.09, 0.13], of('hazard'), LIFT);
      for (const y of [0.02, -0.02]) patch(part, tag, [0, y], [0.06, 0.012], of('graphiteDeep'), LIFT * 2);
    });
  });
});

export const lintTrap = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.94, 0.5, 0.8], 0.05, TEAL);
  slab(b, [-0.49, 0.5, -0.42], [0.49, 0.58, 0.42], 0.02, { front: of('graphiteLight'), back: of('graphiteLight'), side: of('graphiteLight'), top: skin('grating', 'steelLight', 2), edge: of('steel') });
  hatchTape(b, south(0, 0.26, 0.4), [0, 0], [0.72, 0.15]);
  for (const x of [-0.43, 0.43]) cuboid(b, [x, 0, 0.36], [0.08, 0.54, 0.1], 0.01, DARK);
  run(b, [[0.3, 0.2, -0.36], [0.3, 0.86, -0.36], [0.3, 0.98, -0.24], [0.3, 0.98, -0.02]], 0.085, 'steel', 'graphiteLight');
  barrel(b, [0.3, 0.98, -0.02], [0.3, 0.78, 0.06], [[0, 0.1, of('graphiteLight')], [1, 0.13, of('graphite')]], { sides: 8, end: of('graphiteDeep') });
  decal(b, floor(-0.12, 0.585, 0.1), [[-0.2, -0.1], [0.08, -0.16], [0.2, 0.02], [0.02, 0.16], [-0.18, 0.1]], of('cream'), LIFT);
  decal(b, floor(0.22, 0.585, 0.24), [[-0.1, -0.06], [0.1, -0.08], [0.12, 0.06], [-0.06, 0.09]], of('rose'), LIFT);
  script(b, west(-0.47, 0.28, 0), 'LOST', { size: 0.13, lift: LIFT }, of('ink'));
  moving([-0.1, 0.56, -0.04], unlessUsed(both(pump('y', 0.05, 2), sway('z', 0.1, 2.6))), (part) => {
    pipe(part, [[0, 0, 0], [0, 0.22, 0], [0.02, 0.36, 0.01]], { radius: [0.07, 0.075, 0.085], sides: 6, paint: (segment) => of(segment === 0 ? 'cream' : 'rose') });
    pipe(part, [[0.02, 0.36, 0.01], [0.09, 0.44, 0.03], [0.24, 0.45, 0.05]], { radius: [0.085, 0.085, 0.06], sides: 6, paint: of('cream'), caps: of('rose') });
  });
});

export const meridianHatch = prop((b, moving) => {
  slab(b, [-0.49, 0, -0.49], [0.49, 0.1, 0.49], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('tread', 'enamelDeep', 1), edge: of('graphiteLight') });
  hatchTape(b, floor(0, 0.1, 0.42), [0, 0], [0.86, 0.09]);
  for (const x of [-0.24, 0.24]) slab(b, [x - 0.025, 0.1, -0.44], [x + 0.025, 0.14, 0.36], 0, of('steelLight'));
  hull(b, [[-0.42, 0.34], [-0.3, 0.44], [0.2, 0.44], [0.34, 0.3]].map(([z, half]) => [[half! * 0.85, 0.14, z!], [half!, 0.26, z!], [half! * 0.98, 0.46, z!], [-half! * 0.98, 0.46, z!], [-half!, 0.26, z!], [-half! * 0.85, 0.14, z!]].map((point) => point as unknown as Point)), byFacing(AMBER), [of('hazardDeep'), of('hazard')]);
  patch(b, floor(0, 0.462, -0.06), [0, 0], [0.6, 0.6], of('graphiteDeep'), LIFT);
  cuboid(b, [0, 0.34, -0.14], [0.42, 0.16, 0.32], 0.03, { face: of('rust'), top: of('rustLight'), under: of('rustDeep'), side: of('rustDeep') });
  slab(b, [-0.21, 0.44, -0.36], [0.21, 0.84, -0.28], 0.03, { front: of('rustLight'), back: of('rust'), side: of('rust'), top: of('rustLight') });
  slab(b, [-0.46, 0.1, -0.48], [0.46, 0.98, -0.4], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight') });
  const face = south(0, 0.9, -0.4);
  script(b, slide(face, 0, 0.0), 'W1', { size: 0.13, lift: LIFT }, lit('cyan'));
  for (const x of [-0.41, 0.41]) glint(b, south(x, 0.6, -0.4), [0, 0], [0.03, 0.6], 'cyan');
  glint(b, panelAt([0, 0.3, 0.345], [0, 0, 1]), [0, 0], [0.34, 0.05], 'cold');
  pipe(b, [[0.2, 0.46, 0.18], [0.2, 0.62, 0.12]], { radius: 0.02, sides: 4, paint: of('steelLight') });
  moving([0.2, 0.64, 0.12], blink(1.8), (part) => beacon(part, [0, -0.02, 0], 'green', 0.035));
});

export const clinicHatch = prop((b, moving) => {
  slab(b, [-0.49, 0, -0.49], [0.49, 0.12, 0.49], 0.03, { front: of('enamelDark'), back: of('enamelDark'), side: of('enamelDark'), top: skin('tiles', 'enamel', 1), edge: of('enamelDeep') });
  const mouth = floor(0, 0.12, 0);
  hoop(b, mouth, [0.3, 0.42], 0.2, 12, { face: of('enamelLight'), outer: of('enamel'), inner: of('enamelDark') });
  hoop(b, slide(mouth, 0, 0, 0.2), [0.31, 0.345], LIFT, 12, { face: lit('amber') });
  disc(b, mouth, 0.31, 12, of('graphiteDeep'), 0.03);
  for (let bar = -2; bar <= 2; bar++) patch(b, mouth, [bar * 0.11, 0], [0.03, Math.sqrt(0.09 - (bar * 0.11) ** 2) * 2], of('steel'), 0.05);
  for (const x of [-0.44, 0.44]) {
    pipe(b, [[x, 0.1, -0.34], [x, 0.94, -0.34], [x, 1.02, -0.26], [x, 1.02, 0.12], [x, 0.94, 0.2], [x, 0.1, 0.2]], { radius: 0.034, sides: 6, paint: of('hazard') });
    glint(b, x > 0 ? west(x - 0.036, 0.6, -0.34) : east(x + 0.036, 0.6, -0.34), [0, 0], [0.024, 0.5], 'amber');
  }
  slab(b, [-0.3, 0.74, -0.47], [0.3, 1.1, -0.4], 0.02, { front: of('enamel'), back: of('enamelDeep'), side: of('enamelDeep'), top: of('enamelLight') });
  slab(b, [-0.04, 0.1, -0.47], [0.04, 0.76, -0.41], 0, of('enamelDeep'));
  const face = south(0, 0.92, -0.4);
  patch(b, face, [0, 0], [0.5, 0.26], of('glass'), LIFT);
  script(b, face, 'LINEN', { size: 0.12, lift: LIFT * 2 }, lit('amber'));
  hull(b, [ringAt(-0.34, 0.12, 0.36, 0.11, 0.05), ringAt(-0.34, 0.26, 0.36, 0.13, 0.05), ringAt(-0.33, 0.36, 0.36, 0.05, 0.02)], byFacing({ face: of('cream'), top: of('cream'), under: of('cream'), side: of('cream') }), [null, of('rose')]);
  moving([0.34, 1.02, -0.3], blink(2.4), (part) => beacon(part, [0, 0.02, 0], 'amber', 0.04));
});

export const meridianValve = prop((b, moving) => {
  cuboid(b, [0, 0, -0.1], [0.84, 0.14, 0.66], 0.04, DARK);
  run(b, [[0, 0.1, -0.18], [0, 1.2, -0.18]], 0.15, 'steel', 'graphiteLight');
  for (const y of [0.24, 1.06]) barrel(b, [0, y - 0.05, -0.18], [0, y + 0.05, -0.18], [[0, 0.24, of('steelLight')], [1, 0.24, of('steelLight')]], { sides: 8, start: of('graphiteLight'), end: of('steelLight'), flat: true });
  barrel(b, [0, 0.68, -0.18], [0, 0.68, 0.16], [[0, 0.12, of('steel')], [0.6, 0.12, of('steel')], [0.62, 0.06, of('steelLight')], [1, 0.06, of('steelLight')]], { sides: 8, end: of('hazard') });
  const head = bolted(b, south(0, 1.38, -0.12), [0, 0], [0.7, 0.4], 0.16, 0.04, DARK);
  patch(b, head, [0, 0], [0.6, 0.3], of('glass'), LIFT);
  cuboid(b, [0, 1.56, -0.16], [0.78, 0.08, 0.32], 0.02, SOFT);
  run(b, [[0.13, 0.4, -0.18], [0.34, 0.4, -0.18], [0.34, 0.1, -0.18]], 0.05, 'hazard');
  script(b, east(0.36, 1.38, -0.1), 'MC', { size: 0.1, lift: LIFT }, of('ink'));
  decal(b, floor(0.12, 0.145, 0.16), [[-0.2, -0.05], [0.1, -0.07], [0.22, 0.02], [0.02, 0.07]], lit('dimCyan'), LIFT);
  moving([0, 0.68, 0.16], windUp('z', -Math.PI * 1.5, 1.1), (part) => {
    const wheel = south(0, 0, 0);
    hoop(part, wheel, [0.3, 0.38], 0.07, 12, { face: of('crimson'), outer: of('crimson'), inner: of('crimson'), back: of('crimson') });
    for (let spoke = 0; spoke < 3; spoke++) part.at({ roll: (spoke / 3) * Math.PI }, () => slab(part, [-0.32, -0.035, 0.01], [0.32, 0.035, 0.06], 0.01, of('crimson')));
    barrel(part, [0, 0, 0], [0, 0, 0.11], [[0, 0.08, of('hazard')], [1, 0.06, of('hazard')]], { sides: 6, end: of('hazard') });
  });
  moving([0, 1.38, 0.05], unlessUsed(blink(4)), (part) => patch(part, south(0, 0, 0), [0, 0], [0.5, 0.18], lit('red'), LIFT));
  moving([0, 1.38, 0.05], onceUsed(), (part) => {
    patch(part, south(0, 0, 0), [0, 0], [0.5, 0.18], lit('green'), LIFT);
    script(part, south(0, 0, 0), 'SHUT', { size: 0.11, lift: LIFT * 2 }, of('graphiteDeep'));
  });
});

export const STREETSIDE = { signalLamp, spillLight, spillSign, rentClock, effluent, magBike, doseVend, hotline, callBox, meridianSign, meridianSignTurned, isolationGate, dryingRack, lintTrap, meridianHatch, clinicHatch, meridianValve } as const satisfies Readonly<Record<string, PropDesign>>;
