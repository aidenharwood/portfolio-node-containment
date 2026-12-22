import { ModelBuilder, type Point } from './builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, type Outline, type Panel } from './hardware.ts';
import type { ModelData } from './model.ts';
import {
  AMBER, BLUE, bolted, cable, chevronRow, cooler, CRIMSON, cross, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, quarter, ringAt, run, screen, skin, slide, SOFT, south, STEEL, turnedProfile, under, west,
  type Neon, type Pair,
} from './scenery.ts';
import { mark, script } from './signage.ts';

const built = (build: (b: ModelBuilder) => void) => (): ModelData => {
  const b = new ModelBuilder();
  build(b);
  return b.build();
};

export const lamp = built((b) => {
  cuboid(b, [0, 0, 0], [0.5, 0.12, 0.5], 0.05, DARK);
  hull(b, [ringAt(0, 0.12, 0, 0.17), ringAt(0, 0.46, 0, 0.14)], byFacing(AMBER));
  hull(b, [ringAt(0, 0.46, 0, 0.11), ringAt(0, 1.7, 0, 0.085), ringAt(0, 3.42, 0, 0.06)], byFacing(SOFT), [null, of('steel')]);
  const box = bolted(b, south(0, 1.18, 0.07), [0, 0], [0.26, 0.4], 0.12, 0.03, DARK);
  louvres(b, box, [0, -0.07], [0.16, 0.14], 3, of('graphiteLight'), LIFT);
  glint(b, box, [-0.05, 0.11], [0.05, 0.035], 'green');
  glint(b, box, [0.05, 0.11], [0.05, 0.035], 'amber');
  glint(b, south(0, 2.3, 0.082), [0, 0], [0.036, 1.05], 'cyan');
  glint(b, east(0.082, 2.3, 0), [0, 0], [0.036, 1.05], 'cyan');
  slab(b, [-0.34, 3.26, -0.045], [1.2, 3.34, 0.045], 0.02, { front: of('graphiteLight'), back: of('graphiteLight'), side: of('steel'), top: of('steel'), bottom: of('graphite') });
  slab(b, [0.34, 3.17, -0.13], [1.26, 3.26, 0.13], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
  patch(b, under(0.8, 3.17, 0), [0, 0], [0.8, 0.18], lit('cold'), LIFT);
  barrel(b, [-0.28, 3.2, 0], [-0.28, 3.06, 0.26], [[0, 0.055, of('enamelDeep')], [0.8, 0.055, of('graphiteDeep')], [1, 0.05, of('graphiteDeep')]], { sides: 6, end: lit('red'), flat: true });
  pipe(b, curve([[0.1, 1.36, 0.06], [0.2, 1.8, 0.05], [0.1, 2.5, 0.02], [0.3, 3.05, 0], [0.42, 3.2, 0]], 2), { radius: 0.018, sides: 3, paint: of('rubber') });
});

const PRODUCTS: readonly Neon[] = ['cyan', 'pink', 'green', 'amber'];

export const doseVending = built((b) => {
  cuboid(b, [0, 0, 0], [1.0, 0.14, 0.74], 0.03, DARK);
  moulded(b, chamfered([0, 1.1], [1.1, 1.96], 0.1), -0.4, 0.34, 0.03, PLUM);
  const face = south(0, 1.1, 0.34);
  const bay = bolted(b, face, [-0.13, -0.14], [0.68, 1.02], 0.07, 0.03, DARK);
  patch(b, bay, [0, 0], [0.58, 0.92], of('glass'), LIFT);
  for (let row = 0; row < 4; row++) {
    const y = 0.34 - row * 0.22;
    patch(b, bay, [0, y - 0.075], [0.56, 0.016], of('steel'), LIFT * 2);
    for (let slot = 0; slot < 4; slot++) {
      const x = -0.21 + slot * 0.14;
      patch(b, bay, [x, y], [0.055, 0.1], lit(PRODUCTS[(row + slot * 3) % 4]!), LIFT * 2);
      patch(b, bay, [x, y + 0.066], [0.035, 0.022], of('ink'), LIFT * 2);
    }
  }
  const head = bolted(b, face, [0, 0.66], [0.94, 0.42], 0.1, 0.04, DARK);
  patch(b, head, [0, 0], [0.86, 0.34], lit('dimPink'), LIFT);
  cross(b, head, [-0.29, 0], 0.2, lit('pink'), LIFT * 2);
  script(b, head, 'DOSE', { x: 0.14, size: 0.155, lift: LIFT * 2 }, lit('cold'));
  const keys = bolted(b, face, [0.37, -0.1], [0.24, 0.7], 0.07, 0.03, SOFT);
  screen(b, slide(keys, 0, 0.2), [0.18, 0.2], 'cyan', 5);
  for (let key = 0; key < 9; key++) patch(b, keys, [-0.05 + (key % 3) * 0.05, 0.03 - Math.floor(key / 3) * 0.05], [0.034, 0.032], of('ink'), LIFT);
  glint(b, keys, [0, -0.17], [0.15, 0.1], 'green');
  patch(b, keys, [0, -0.29], [0.14, 0.03], of('graphiteDeep'), LIFT);
  const tray = bolted(b, face, [-0.13, -0.8], [0.7, 0.22], 0.12, 0.04, STEEL);
  patch(b, tray, [0, 0.01], [0.56, 0.12], of('graphiteDeep'), LIFT);
  glint(b, tray, [0, -0.075], [0.56, 0.018], 'pink');
  for (const x of [-0.525, 0.525]) glint(b, slide(face, x, -0.06), [0, 0], [0.022, 1.5], 'pink');
  cuboid(b, [0.2, 2.08, -0.1], [0.42, 0.16, 0.4], 0.03, SOFT);
  run(b, [[-0.35, 2.05, -0.2], [-0.35, 2.3, -0.2], [-0.35, 2.3, -0.42]], 0.045, 'steel');
  script(b, east(0.55, 1.35, -0.03), 'RX-7', { size: 0.13, lift: LIFT }, of('ink'));
  louvres(b, east(0.55, 0.6, -0.03), [0, 0], [0.4, 0.3], 5, of('graphiteDeep'), LIFT);
});

export const rationScanner = built((b) => {
  slab(b, [-0.95, 0, -0.55], [0.95, 0.06, 0.85], 0.02, { front: of('graphite'), side: of('graphite'), back: of('graphite'), top: skin('tread', 'enamelDeep', 1), edge: of('graphiteLight') });
  for (const x of [-0.84, 0.84]) glint(b, floor(x, 0.06, 0.15), [0, 0], [0.05, 1.2], 'red');
  hatchTape(b, floor(0, 0.06, 0.74), [0, 0], [1.5, 0.12]);
  moulded(b, [[-0.4, 0.06], [0.4, 0.06], [0.4, 0.3], [0.28, 0.46], [0.28, 1.12], [-0.28, 1.12], [-0.28, 0.46], [-0.4, 0.3]], -0.42, -0.02, 0.04, DARK);
  const pillar = south(0, 0.78, -0.02);
  script(b, slide(pillar, 0, -0.04), 'ID', { size: 0.3, lift: LIFT }, of('ink'));
  hatchTape(b, slide(pillar, 0, -0.52), [0, 0], [0.7, 0.12]);
  const ring = south(0, 1.62, -0.36);
  hoop(b, ring, [0.33, 0.54], 0.36, 12, { face: of('graphiteLight'), outer: of('graphite'), inner: of('graphiteDeep'), back: of('graphite') });
  hoop(b, slide(ring, 0, 0, 0.36), [0.36, 0.41], LIFT, 12, { face: lit('red') });
  disc(b, slide(ring, 0, 0, 0.16), 0.34, 12, of('glass'));
  hoop(b, slide(ring, 0, 0, 0.17), [0.17, 0.24], LIFT, 12, { face: lit('red') });
  disc(b, slide(ring, 0, 0, 0.17), 0.07, 8, lit('red'), LIFT);
  for (let tooth = 0; tooth < 4; tooth++) {
    const angle = Math.PI / 4 + (tooth / 4) * Math.PI * 2;
    b.at({ x: Math.cos(angle) * 0.55, y: 1.62 + Math.sin(angle) * 0.55, z: -0.18, roll: angle }, () => cuboid(b, [0, -0.1, 0], [0.12, 0.2, 0.42], 0.03, AMBER));
  }
  const pad = bolted(b, panelAt([0, 1.16, 0.02], [0, 0.5, 1]), [0, 0], [0.42, 0.28], 0.1, 0.03, SOFT);
  patch(b, pad, [0, 0], [0.32, 0.18], of('glass'), LIFT);
  outlined(b, pad, [0, 0], [0.28, 0.14], 0.03, 0.02, lit('cyan'), LIFT * 2);
  cuboid(b, [0, 2.14, -0.18], [0.2, 0.12, 0.2], 0.03, DARK);
  barrel(b, [0, 2.26, -0.18], [0, 2.42, -0.18], [[0, 0.075, lit('red')], [0.8, 0.075, lit('red')], [1, 0.04, lit('red')]], { sides: 6, end: lit('red') });
  run(b, [[0.24, 0.5, -0.42], [0.3, 0.3, -0.5], [0.5, 0.06, -0.5]], 0.035, 'rubber');
  run(b, [[-0.2, 0.5, -0.42], [-0.22, 0.3, -0.52], [-0.4, 0.06, -0.52]], 0.035, 'hazard');
});

const ROUTES: readonly { readonly neon: Neon; readonly path: Outline }[] = [
  { neon: 'cyan', path: [[-0.5, 0.34], [-0.2, 0.34], [0.05, 0.1], [0.05, -0.24], [0.3, -0.46]] },
  { neon: 'pink', path: [[-0.5, -0.1], [-0.24, -0.1], [0.2, 0.32], [0.5, 0.32]] },
  { neon: 'amber', path: [[-0.4, -0.46], [-0.16, -0.24], [0.5, -0.24]] },
];

export const transitBoard = built((b) => {
  for (const x of [-0.6, 0.6]) {
    cuboid(b, [x, 0, 0], [0.24, 0.1, 0.36], 0.03, DARK);
    cuboid(b, [x, 0.1, 0], [0.09, 2.4, 0.12], 0.02, SOFT);
  }
  cuboid(b, [0, 0.72, 0], [1.34, 1.72, 0.2], 0.04, DARK);
  const face = south(0, 1.46, 0.1);
  patch(b, face, [0, 0], [1.16, 1.12], lit('night'), LIFT);
  for (const { neon, path } of ROUTES) {
    ribbon(b, face, path, 0.04, lit(neon), { lift: LIFT * 2 });
    for (const [x, y] of path) decal(b, face, chamfered([x, y], [0.085, 0.085], 0.026), lit('cold'), LIFT * 3);
  }
  const head = bolted(b, south(0, 2.27, 0.08), [0, 0], [1.4, 0.36], 0.08, 0.03, SOFT);
  patch(b, head, [0, 0], [1.3, 0.27], of('glass'), LIFT);
  script(b, head, 'W1', { x: -0.4, size: 0.17, lift: LIFT * 2 }, lit('amber'));
  script(b, head, '04 MIN', { x: 0.2, size: 0.15, lift: LIFT * 2 }, lit('amber'));
  const back = north(0, 1.5, -0.1);
  patch(b, back, [0, 0], [1.16, 1.2], lit('dimCyan'), LIFT);
  script(b, back, 'STAY', { y: 0.2, size: 0.26, lift: LIFT * 2 }, lit('cold'));
  script(b, back, 'DRY', { y: -0.16, size: 0.26, lift: LIFT * 2 }, lit('cold'));
  cuboid(b, [0, 2.46, 0.06], [1.5, 0.07, 0.42], 0.02, SOFT);
  patch(b, under(0, 2.46, 0.18), [0, 0], [1.2, 0.05], lit('cold'), LIFT);
});

export const barrier = built((b) => {
  const [face, dark] = [skin('concrete', 'enamel', 1), of('graphite')];
  b.extrude({ profile: [[-0.32, 0], [0.32, 0], [0.32, 0.1], [0.17, 0.32], [0.12, 0.82], [-0.12, 0.82], [-0.17, 0.32], [-0.32, 0.1]], from: -0.95, to: 0.95, paint: [dark, dark, of('enamelDark'), face, of('enamelDeep'), face, of('enamelDark'), dark], caps: of('enamelDark') });
  for (const way of [1, -1] as const) {
    const side = panelAt([0, 0.57, way * 0.145], [0, 0.1, way]);
    patch(b, side, [0, 0], [1.86, 0.3], of('graphiteDeep'), LIFT);
    chevronRow(b, side, [0, 0], 6, [0.3, 0.3], of('hazard'), LIFT * 2);
    for (const x of [-0.05, 0.05]) patch(b, side, [x, 0], [0.055, 0.3], lit('red'), LIFT * 3);
  }
  for (const x of [-0.7, 0.7]) {
    cuboid(b, [x, 0.8, 0], [0.12, 0.16, 0.12], 0.02, DARK);
    barrel(b, [x, 0.96, 0], [x, 1.1, 0], [[0, 0.07, lit('red')], [0.7, 0.07, lit('red')], [1, 0.03, lit('red')]], { sides: 6, end: lit('red') });
  }
});

export const magBike = built((b) => {
  for (const [z, tilt] of [[0.78, 1], [-0.78, -1]] as const) {
    const hub = east(-0.1, 0.36, z);
    hoop(b, hub, [0.22, 0.36], 0.2, 12, { face: of('rubber'), outer: of('graphiteDeep'), inner: of('graphite'), back: of('rubber') });
    for (const [panel, lift] of [[hub, 0.2], [west(0.1, 0.36, z), 0.2]] as const) hoop(b, slide(panel, 0, 0, lift), [0.2, 0.235], LIFT, 12, { face: lit('cyan') });
    turnedProfile(b, [[tilt * -(0.78 - 0.1), 0.56], [tilt * -(0.78 + 0.2), 0.66], [tilt * -(0.78 - 0.2), 0.8], [tilt * -(0.78 - 0.5), 0.74]], -0.13, 0.13, 0.03, SOFT, [of('graphite'), of('graphite')]);
  }
  turnedProfile(b, [[-0.5, 0.42], [0.34, 0.3], [0.5, 0.46], [0.42, 0.62], [-0.2, 0.78], [-0.56, 0.72]], -0.14, 0.14, 0.04, DARK, [of('graphite'), of('graphite')]);
  turnedProfile(b, [[-0.86, 0.86], [-0.34, 0.66], [0.06, 0.74], [-0.04, 0.96], [-0.5, 1.04]], -0.16, 0.16, 0.06, CRIMSON, [of('crimson'), of('crimson')]);
  turnedProfile(b, [[0.08, 0.72], [0.98, 0.84], [0.92, 0.96], [0.5, 0.88], [0.1, 0.86]], -0.13, 0.13, 0.04, DARK, [of('graphite'), of('graphite')]);
  const nose = panelAt([0, 0.94, 0.78], [0, 0.35, 1]);
  bolted(b, nose, [0, 0], [0.26, 0.16], 0.08, 0.03, DARK);
  glint(b, slide(nose, 0, 0, 0.08), [0, 0], [0.2, 0.045], 'cold');
  glint(b, panelAt([0, 0.9, -0.97], [0, 0.2, -1]), [0, 0], [0.2, 0.035], 'red', 0.012);
  pipe(b, [[-0.36, 1.08, 0.34], [-0.2, 1.1, 0.46], [0.2, 1.1, 0.46], [0.36, 1.08, 0.34]], { radius: 0.022, sides: 5, paint: (segment) => of(segment === 1 ? 'steel' : 'rubber'), caps: of('rubber') });
  b.at({ x: 0, y: 1.02, z: 0.56, pitch: -0.7 }, () => slab(b, [-0.12, 0, -0.012], [0.12, 0.2, 0.012], 0.01, pane('tint', 0.5)));
  for (const [panel, x] of [[east(0.16, 0.86, 0), -0.36], [west(-0.16, 0.86, 0), 0.36]] as const) script(b, slide(panel, x, 0), '88', { size: 0.13, lift: LIFT }, of('ink'));
  for (const [panel, flip] of [[east(0.14, 0.56, 0), 1], [west(-0.14, 0.56, 0), -1]] as const) {
    louvres(b, slide(panel, flip * 0.06, 0), [0, 0], [0.34, 0.16], 3, of('graphiteLight'), LIFT);
    glint(b, slide(panel, flip * -0.24, 0.02), [0, 0], [0.12, 0.03], 'cyan');
  }
  pipe(b, [[0.12, 0.3, -0.12], [0.24, 0.12, -0.2], [0.3, 0.01, -0.26]], { radius: 0.018, sides: 4, paint: of('steel') });
});

export const drum = built((b) => {
  const [body, rib] = [of('rust'), of('rustLight')];
  barrel(b, [0, 0, 0], [0, 0.96, 0], [[0, 0.33, of('graphiteDeep')], [0.04, 0.35, body], [0.3, 0.35, rib], [0.33, 0.375, rib], [0.36, 0.35, body], [0.62, 0.35, rib], [0.65, 0.375, rib], [0.68, 0.35, body], [0.94, 0.35, of('graphiteLight')], [1, 0.37, of('graphiteLight')]], { sides: 12, end: of('graphiteLight'), flat: true });
  hoop(b, floor(0, 0.96, 0), [0.3, 0.37], 0.03, 12, { face: of('steel'), outer: of('graphiteLight'), inner: of('graphiteDeep') });
  barrel(b, [0.14, 0.96, 0.08], [0.14, 1.01, 0.08], [[0, 0.06, of('steelLight')], [1, 0.06, of('steelLight')]], { sides: 6, end: of('steelLight') });
  const plate = bolted(b, south(0, 0.48, 0.335), [0, 0], [0.32, 0.26], 0.03, 0.01, ENAMEL);
  for (let blade = 0; blade < 3; blade++) {
    const angle = Math.PI / 2 + (blade / 3) * Math.PI * 2;
    const point = (reach: number, swing: number): Pair => [Math.cos(angle + swing) * reach, Math.sin(angle + swing) * reach];
    decal(b, plate, [point(0.03, -0.5), point(0.1, -0.5), point(0.1, 0.5), point(0.03, 0.5)], of('hazardDeep'), LIFT);
  }
});

function packCase(b: ModelBuilder, look: typeof BLUE): void {
  cuboid(b, [0, 0.05, 0], [0.86, 0.66, 0.7], 0.06, look);
  cuboid(b, [0, 0.42, 0], [0.9, 0.06, 0.74], 0.015, DARK);
  for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) for (const y of [0, 0.62]) cuboid(b, [x, y, z], [0.17, 0.13, 0.17], 0, DARK);
  const label = bolted(b, south(0, 0.24, 0.35), [-0.14, 0], [0.34, 0.2], 0.02, 0.01, ENAMEL);
  script(b, label, 'M-04', { size: 0.09, lift: LIFT }, of('graphite'));
  const lock = bolted(b, south(0.2, 0.44, 0.36), [0, 0], [0.16, 0.18], 0.06, 0.02, STEEL);
  glint(b, lock, [0, 0.02], [0.08, 0.05], 'green');
  hatchTape(b, floor(0, 0.71, 0), [0, 0], [0.6, 0.14]);
  for (const panel of [east(0.43, 0.24, 0), west(-0.43, 0.24, 0)]) {
    const handle = bolted(b, panel, [0, 0], [0.32, 0.14], 0.03, 0.01, DARK);
    patch(b, handle, [0, 0], [0.22, 0.06], of('steel'), LIFT);
  }
}

export const transitCase = built((b) => packCase(b, BLUE));

export const caseStack = built((b) => {
  b.at({ x: -0.48, yaw: 0.04 }, () => packCase(b, BLUE));
  b.at({ x: 0.5, z: 0.06, yaw: -0.07 }, () => packCase(b, GREY));
  b.at({ x: -0.1, y: 0.75, yaw: 0.16 }, () => packCase(b, PLUM));
});

export const bollard = built((b) => {
  hull(b, [ringAt(0, 0, 0, 0.16), ringAt(0, 0.08, 0, 0.16), ringAt(0, 0.1, 0, 0.11), ringAt(0, 0.56, 0, 0.1)], byFacing(DARK));
  hull(b, [ringAt(0, 0.56, 0, 0.085), ringAt(0, 0.64, 0, 0.085)], () => lit('cyan'));
  hull(b, [ringAt(0, 0.64, 0, 0.115), ringAt(0, 0.72, 0, 0.115), ringAt(0, 0.77, 0, 0.07)], byFacing(SOFT), [of('graphiteDeep'), of('steel')]);
  hull(b, [ringAt(0, 0.24, 0, 0.108), ringAt(0, 0.34, 0, 0.106)], byFacing(AMBER));
});

export const bench = built((b) => {
  for (const x of [-0.78, 0.78]) moulded(b, [[x - 0.12, 0], [x + 0.12, 0], [x + 0.12, 0.4], [x - 0.12, 0.4]], -0.26, 0.26, 0.03, GREY);
  slab(b, [-0.98, 0.4, -0.28], [0.98, 0.48, 0.28], 0.03, { front: of('graphiteLight'), back: of('graphite'), side: of('graphite'), top: skin('grating', 'steelLight', 1), edge: of('steel') });
  glint(b, south(0, 0.37, 0.24), [0, 0], [1.3, 0.03], 'cyan');
  patch(b, under(0, 0.4, 0.05), [0, 0], [1.3, 0.1], lit('dimCyan'), LIFT);
  for (const x of [-0.33, 0.33]) pipe(b, [[x, 0.48, -0.2], [x, 0.66, -0.14], [x, 0.66, 0.16], [x, 0.48, 0.22]], { radius: 0.024, sides: 5, paint: of('steelLight') });
  for (const x of [-0.88, 0.88]) pipe(b, [[x, 0.46, -0.24], [x, 0.8, -0.34]], { radius: 0.03, sides: 5, paint: of('graphiteLight') });
  for (const y of [0.68, 0.8]) barrel(b, [-0.95, y, -0.3 - (y - 0.68) * 0.3], [0.95, y, -0.3 - (y - 0.68) * 0.3], [[0, 0.03, of('steel')], [1, 0.03, of('steel')]], { sides: 5, start: of('graphite'), end: of('graphite') });
});

export const recycler = built((b) => {
  cuboid(b, [0, 0, 0], [0.62, 0.1, 0.5], 0.02, DARK);
  moulded(b, [[-0.32, 0.1], [0.32, 0.1], [0.32, 0.92], [0.24, 1.04], [-0.24, 1.04], [-0.32, 0.92]], -0.24, 0.24, 0.04, GREY);
  const face = south(0, 0.6, 0.24);
  const mouth = bolted(b, face, [0, 0.2], [0.46, 0.18], 0.04, 0.02, DARK);
  patch(b, mouth, [0, 0], [0.36, 0.08], of('graphiteDeep'), LIFT);
  glint(b, mouth, [0, 0.062], [0.36, 0.018], 'green');
  mark(b, slide(face, 0, -0.18), 'chevron', { y: -0.05, size: 0.12, weight: 0.035, lift: LIFT }, of('ink'));
  mark(b, slide(face, 0, -0.18), 'chevron', { y: 0.05, size: 0.12, weight: 0.035, lift: LIFT }, of('ink'));
});

const kerbOf = (half: number) => built((b) => {
  slab(b, [-half, 0, -0.14], [half, 0.13, 0.14], 0.035, { front: skin('concrete', 'enamel', 1), back: of('enamelDark'), side: of('enamelDark'), top: skin('concrete', 'enamelLight', 1), edge: of('enamelDeep') });
  for (const x of [-half / 2, half / 2]) glint(b, south(x, 0.06, 0.14), [0, 0], [0.6, 0.035], 'cyan');
});

export const kerb = kerbOf(1);
export const kerbBend = kerbOf(1.32);

export const railing = built((b) => {
  for (const x of [-0.96, 0, 0.96]) {
    cuboid(b, [x, 0, 0], [0.16, 0.05, 0.2], 0.015, DARK);
    cuboid(b, [x, 0.05, 0], [0.06, 0.98, 0.09], 0.015, SOFT);
  }
  slab(b, [-1, 1.0, -0.06], [1, 1.07, 0.06], 0.02, { front: of('steel'), back: of('steel'), side: of('steel'), top: of('steelLight'), bottom: of('graphiteDeep') });
  patch(b, under(0, 1.0, 0), [0, 0], [1.9, 0.04], lit('amber'), LIFT);
  for (const y of [0.34, 0.66]) barrel(b, [-1, y, 0], [1, y, 0], [[0, 0.018, of('steel')], [1, 0.018, of('steel')]], { sides: 4 });
  for (const x of [-0.48, 0.48]) {
    patch(b, south(x, 0.5, 0.004), [0, 0], [0.8, 0.26], skin('grating', 'steelLight', 2), 0);
    patch(b, north(x, 0.5, -0.004), [0, 0], [0.8, 0.26], skin('grating', 'steelLight', 2), 0);
  }
});

export const laneDash = built((b) => {
  patch(b, floor(0, 0.004, 0), [0, 0], [1.3, 0.13], of('enamel'), 0);
});

export const crossing = built((b) => {
  for (let bar = 0; bar < 6; bar++) patch(b, floor(-1.5 + bar * 0.6, 0.004, 0), [0, 0], [0.32, 2.2], of('enamel'), 0);
});

export const grate = built((b) => {
  patch(b, floor(0, 0.006, 0), [0, 0], [1.0, 0.56], skin('grating', 'steelLight', 1), 0);
  outlined(b, floor(0, 0.006, 0), [0, 0], [1.0, 0.56], 0, 0.05, of('graphiteLight'), LIFT);
});

const PODS: readonly (readonly (Neon | null)[])[] = [
  ['dimWarm', null, 'dimCyan', 'dimWarm'],
  [null, 'dimPink', 'dimWarm', null],
  ['dimCyan', 'dimWarm', null, 'dimPink'],
];

export function pod(b: ModelBuilder, [x, y]: Pair, z: number, glow: Neon | null, seed: number): void {
  moulded(b, chamfered([x, y], [1.06, 1.06], 0.2), z, z + 0.34, 0.07, seed % 3 === 0 ? PLUM : seed % 3 === 1 ? GREY : BLUE);
  const face = south(x, y, z + 0.34);
  decal(b, face, chamfered([0, 0.05], [0.76, 0.62], 0.15), glow ? lit(glow) : of('glass'), LIFT);
  if (glow) {
    const bright: Neon = glow === 'dimWarm' ? 'warm' : glow === 'dimCyan' ? 'cyan' : 'pink';
    if (seed % 2 === 0) for (let slat = 0; slat < 3; slat++) patch(b, face, [0, 0.26 - slat * 0.1], [0.66 - (slat === 0 ? 0.16 : 0), 0.05], of('graphiteDeep'), LIFT * 2);
    else decal(b, face, [[-0.2, -0.2], [0.02, -0.2], [0.0, 0.02], [-0.05, 0.12], [-0.13, 0.12], [-0.18, 0.02]], of('graphiteDeep'), LIFT * 2);
    glint(b, face, [0.24, -0.14], [0.12, 0.06], bright, LIFT * 2);
  } else patch(b, face, [-0.14, 0.12], [0.2, 0.04], of('sheen'), LIFT * 2);
  outlined(b, face, [0, 0.05], [0.8, 0.66], 0.165, 0.05, of('graphiteDeep'), LIFT * 3);
  patch(b, face, [0, -0.4], [0.42, 0.045], of('graphiteDeep'), LIFT);
}

export function roller(b: ModelBuilder, panel: Panel, [wide, tall]: Pair, hue: Parameters<typeof skin>[1]): void {
  patch(b, quarter(panel), [0, 0], [tall, wide], skin('corrugated', hue, 1), LIFT);
  patch(b, panel, [0, -tall / 2 + 0.05], [wide, 0.1], of('graphiteDeep'), LIFT * 2);
}

export const podBlock = built((b) => {
  const wall = skin('concrete', 'blueLight', 0.5);
  slab(b, [-2.6, 0, -1.6], [2.6, 6.5, 1.3], 0.1, { front: wall, back: wall, side: wall, top: of('graphite'), edge: of('blueDeep') });
  const front = south(0, 0, 1.3);
  bolted(b, front, [0, 0.17], [5.24, 0.34], 0.14, 0.04, DARK);
  const porch = bolted(b, front, [-1.62, 1.22], [1.5, 2.44], 0.2, 0.06, SOFT);
  patch(b, porch, [0, -0.1], [1.16, 2.16], of('graphiteDeep'), LIFT);
  for (const side of [-1, 1]) {
    const leaf = bolted(b, porch, [side * 0.29, -0.12], [0.55, 2.1], 0.05, 0.02, BLUE);
    patch(b, leaf, [side * -0.08, 0.35], [0.16, 0.8], lit('dimCyan'), LIFT);
    patch(b, leaf, [side * -0.2, -0.24], [0.05, 0.3], of('steelLight'), LIFT);
  }
  glint(b, porch, [0, 1.06], [1.1, 0.06], 'cyan');
  const call = bolted(b, front, [-0.66, 1.35], [0.28, 0.52], 0.1, 0.03, DARK);
  screen(b, slide(call, 0, 0.09), [0.2, 0.24], 'green', 3);
  const shutter = bolted(b, front, [0.98, 1.24], [2.5, 2.48], 0.1, 0.05, DARK);
  roller(b, slide(shutter, 0, -0.16), [2.14, 2.06], 'plumLight');
  script(b, slide(shutter, 0.42, -0.2, LIFT), 'B2', { size: 0.62, weight: 0.12, lift: LIFT }, of('enamelDeep'));
  hatchTape(b, slide(shutter, 0, -1.14), [0, 0], [2.14, 0.14]);
  cuboid(b, [0, 2.5, 1.78], [5.36, 0.16, 1.02], 0.05, DARK);
  glint(b, south(0, 2.58, 2.29), [0, 0], [5.16, 0.045], 'pink');
  glint(b, east(2.68, 2.58, 1.78), [0, 0], [0.86, 0.045], 'pink');
  for (const x of [-1.7, 0, 1.7]) patch(b, under(x, 2.5, 1.86), [0, 0], [1.1, 0.12], lit(x === 0 ? 'cold' : 'warm'), LIFT);
  PODS.forEach((row, level) => row.forEach((glow, column) => pod(b, [-1.92 + column * 1.14, 3.32 + level * 1.16], 1.28, glow, level * 5 + column * 2)));
  for (const [index, x] of [2.18, 2.32, 2.46].entries()) run(b, [[x, 2.6, 1.38], [x, 6.3, 1.38], [x, 6.62, 1.2]], 0.045, index === 1 ? 'hazard' : 'steel', 'graphiteLight');
  const blade = 2.76;
  slab(b, [blade - 0.1, 3.0, 1.36], [blade + 0.1, 6.4, 2.3], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphiteDeep'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  for (const y of [3.3, 6.1]) cuboid(b, [2.62, y, 1.4], [0.3, 0.1, 0.12], 0.02, STEEL);
  for (const panel of [east(blade + 0.1, 4.7, 1.83), west(blade - 0.1, 4.7, 1.83)]) {
    outlined(b, panel, [0, 0], [0.8, 3.24], 0.1, 0.035, lit('cyan'));
    script(b, panel, 'PODS', { size: 0.54, weight: 0.085, stacked: true, lift: LIFT }, lit('pink'));
  }
  const side = east(2.6, 0, 0);
  for (const [x, y] of [[0.5, 3.4], [-0.55, 4.5], [0.5, 5.6]] as const) {
    cooler(b, slide(side, x, y), [0.8, 0.52], 0.34);
    run(b, [[2.7, y - 0.2, -x + 0.3], [2.68, y - 0.9, -x + 0.34]], 0.024, 'rubber');
  }
  for (const [x, y, glow] of [[-0.6, 3.3, 'dimWarm'], [0.5, 4.5, 'dimCyan'], [-0.6, 5.6, null]] as const) {
    const frame = bolted(b, slide(side, x, y), [0, 0], [0.7, 0.62], 0.05, 0.02, DARK);
    patch(b, frame, [0, 0], [0.56, 0.48], glow ? lit(glow) : of('glass'), LIFT);
    patch(b, frame, [0, 0], [0.56, 0.035], of('graphiteDeep'), LIFT * 2);
  }
  run(b, [[2.7, 0.1, -1.2], [2.7, 2.7, -1.2], [2.7, 2.9, -0.9], [2.7, 6.3, -0.9]], 0.08, 'steel', 'graphiteLight');
  bolted(b, front, [0, 6.52], [5.24, 0.42], 0.1, 0.04, DARK);
  glint(b, slide(front, 0, 6.5, 0.1), [0, 0], [4.9, 0.03], 'cyan');
  for (const [x, z] of [[-1.75, -0.55], [-0.9, -0.55]] as const) {
    for (const [dx, dz] of [[-0.26, -0.26], [0.26, -0.26], [0.26, 0.26], [-0.26, 0.26]] as const) cuboid(b, [x + dx, 6.5, z + dz], [0.05, 0.4, 0.05], 0.01, STEEL);
    barrel(b, [x, 6.86, z], [x, 7.8, z], [[0, 0.38, of('enamelDeep')], [0.3, 0.38, of('hazard')], [0.38, 0.38, of('enamelDeep')], [0.9, 0.38, of('enamel')], [1, 0.2, of('enamel')]], { sides: 10, start: of('graphite'), end: of('enamelLight') });
  }
  cuboid(b, [0.7, 6.5, -0.4], [1.4, 0.62, 1.0], 0.06, SOFT);
  hoop(b, floor(0.7, 7.12, -0.4), [0.3, 0.38], 0.1, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
  disc(b, floor(0.7, 7.12, -0.4), 0.3, 10, of('graphiteDeep'), LIFT);
  for (const [x, z, top] of [[2.0, -0.9, 8.9], [2.25, -0.6, 8.1]] as const) {
    pipe(b, [[x, 6.5, z], [x, top - 1, z], [x, top, z]], { radius: [0.04, 0.03, 0.015], sides: 4, paint: of('steel') });
    barrel(b, [x, top, z], [x, top + 0.12, z], [[0, 0.045, lit('red')], [1, 0.03, lit('red')]], { sides: 5, end: lit('red') });
  }
});

export const eelCounter = built((b) => {
  const hullSkin = skin('corrugated', 'rustLight', 1);
  for (const x of [-1.5, 1.5]) cuboid(b, [x, 0, 0], [0.3, 0.14, 1.7], 0.03, DARK);
  slab(b, [-1.75, 0.14, -0.95], [1.75, 0.24, 0.72], 0.02, { front: of('graphite'), side: of('graphite'), back: of('graphite'), top: skin('tread', 'enamelDeep', 1) });
  slab(b, [-1.75, 0.24, -0.95], [1.75, 2.3, -0.85], 0, { back: hullSkin, front: of('rustDeep'), side: hullSkin });
  slab(b, [-1.75, 0.24, -0.85], [-1.65, 2.3, 0.72], 0, { left: hullSkin, right: of('rustDeep'), front: of('rust') });
  slab(b, [1.65, 0.24, -0.85], [1.75, 2.3, 0.72], 0, { right: hullSkin, left: of('rustDeep'), front: of('rust') });
  slab(b, [-1.75, 0.24, 0.6], [1.75, 1.0, 0.72], 0, { front: hullSkin, back: of('rustDeep'), top: of('graphite') });
  slab(b, [-1.75, 2.0, 0.6], [1.75, 2.3, 0.72], 0, { front: hullSkin, back: of('rustDeep'), bottom: of('graphiteDeep') });
  slab(b, [-1.8, 2.3, -1.0], [1.8, 2.42, 0.78], 0.03, { front: of('graphiteLight'), back: of('graphite'), side: of('graphiteLight'), top: skin('corrugated', 'rust', 1), edge: of('graphite') });
  for (const x of [-1.74, 1.74]) for (const z of [-0.93, 0.7]) cuboid(b, [x, 0.14, z], [0.14, 2.2, 0.14], 0.03, DARK);
  const inside = south(0, 1.5, -0.85);
  patch(b, inside, [0, 0], [3.3, 1.5], lit('dimWarm'), LIFT);
  for (const y of [-0.12, 0.28]) {
    cuboid(b, [0, 1.5 + y, -0.74], [2.9, 0.04, 0.2], 0, STEEL);
    for (let item = 0; item < 9; item++) if ((item * 7 + Math.round(y * 10)) % 4 !== 0) cuboid(b, [-1.25 + item * 0.31, 1.54 + y, -0.74], [0.12, 0.16 + ((item * 5) % 3) * 0.05, 0.12], 0, item % 3 === 0 ? CRIMSON : item % 3 === 1 ? ENAMEL : BLUE);
  }
  for (const [x, neon, seed] of [[-1.0, 'cyan', 2], [0, 'pink', 5], [1.0, 'amber', 9]] as const) screen(b, south(x, 2.02, -0.6), [0.82, 0.3], neon, seed);
  patch(b, under(0, 2.29, 0), [0, 0], [3.0, 0.1], lit('warm'), LIFT);
  slab(b, [-1.72, 1.0, 0.5], [1.72, 1.08, 1.2], 0.025, { front: of('steelLight'), side: of('steel'), back: of('steel'), top: of('steel'), bottom: of('graphiteDeep'), edge: of('steelLight') });
  glint(b, south(0, 1.04, 1.2), [0, 0], [3.3, 0.03], 'pink', 0.012);
  for (const [x, tall] of [[-1.2, 0.3], [-0.86, 0.22]] as const) barrel(b, [x, 1.08, 0.66], [x, 1.08 + tall, 0.66], [[0, 0.15, of('steelLight')], [0.9, 0.15, of('steel')], [1, 0.17, of('steel')]], { sides: 10, end: of('graphiteDeep') });
  const pay = bolted(b, panelAt([1.35, 1.12, 0.86], [0, 0.7, 1]), [0, 0], [0.26, 0.2], 0.08, 0.02, DARK);
  glint(b, pay, [0, 0], [0.18, 0.12], 'green');
  for (const [x, hue] of [[0.1, 'crimson'], [0.5, 'enamel'], [0.82, 'crimson']] as const) barrel(b, [x, 1.08, 0.9], [x, 1.18, 0.9], [[0, 0.06, of(hue)], [1, 0.1, of(hue)]], { sides: 8, end: of('hazardDeep') });
  b.at({ y: 2.3, z: 0.74, pitch: -0.42 }, () => {
    slab(b, [-1.7, -0.04, 0], [1.7, 0.03, 1.15], 0.02, { front: of('graphiteLight'), side: of('graphiteLight'), top: skin('corrugated', 'rust', 1), bottom: of('graphiteDeep'), back: of('graphite'), edge: of('graphiteLight') });
    for (const x of [-0.85, 0.85]) patch(b, under(x, -0.04, 0.6), [0, 0], [1.4, 0.07], lit('cold'), LIFT);
  });
  for (const x of [-1.6, 1.6]) pipe(b, [[x, 1.75, 0.74], [x, 2.62, 1.6]], { radius: 0.025, sides: 4, paint: of('steelLight') });
  for (let strip = 0; strip < 6; strip++) {
    const x = -1.35 + strip * 0.54;
    const cloth = strip % 2 === 0 ? 'crimson' : 'plumDeep';
    slab(b, [x - 0.24, 1.66, 0.74], [x + 0.24, 2.05, 0.76], 0, { front: of(cloth), back: of(cloth), side: of(cloth) });
    mark(b, south(x, 1.86, 0.76), strip % 2 === 0 ? 'wave' : 'chevron', { size: 0.1, weight: 0.03, lift: LIFT }, of('ink'));
  }
  for (const x of [-1.3, 1.3]) {
    cuboid(b, [x, 2.42, 0.4], [0.07, 1.16, 0.07], 0.01, STEEL);
    pipe(b, [[x, 3.3, 0.4], [x, 2.44, -0.5]], { radius: 0.022, sides: 4, paint: of('steel') });
  }
  for (const y of [2.62, 3.5]) cuboid(b, [0, y, 0.4], [2.9, 0.06, 0.06], 0.01, STEEL);
  const sign = south(0.5, 3.06, 0.46);
  script(b, sign, 'EEL', { size: 0.7, weight: 0.115, depth: 0.07, side: of('graphiteDeep') }, lit('pink'));
  mark(b, south(-1.0, 3.06, 0.46), 'eel', { size: 0.38, weight: 0.07, depth: 0.05, side: of('graphiteDeep') }, lit('cyan'));
  barrel(b, [1.2, 2.4, -0.5], [1.2, 2.52, -0.5], [[0, 0.13, of('steel')], [1, 0.13, of('steel')]], { sides: 8 });
  barrel(b, [1.2, 2.5, -0.5], [1.2, 2.66, -0.5], [[0, 0.22, of('steelLight')], [1, 0.13, of('steelLight')]], { sides: 8, start: of('graphiteDeep'), end: of('steel') });
  cooler(b, west(-1.75, 1.5, -0.2), [0.86, 0.58], 0.36);
  for (const [x, z] of [[1.98, -0.5], [1.98, -0.08]] as const) barrel(b, [x, 0, z], [x, 0.92, z], [[0, 0.17, of('enamelDark')], [0.72, 0.17, of('hazard')], [0.82, 0.17, of('enamelDark')], [0.92, 0.08, of('steel')], [1, 0.08, of('steel')]], { sides: 8, end: of('steelLight') });
  for (const x of [-1.05, 0, 1.05]) {
    barrel(b, [x, 0, 1.62], [x, 0.62, 1.62], [[0, 0.19, of('graphite')], [0.05, 0.19, of('graphite')], [0.08, 0.04, of('steelLight')], [1, 0.04, of('steelLight')]], { sides: 8 });
    barrel(b, [x, 0.62, 1.62], [x, 0.74, 1.62], [[0, 0.2, lit('pink')], [0.25, 0.2, of('graphiteLight')], [0.8, 0.21, of('graphiteLight')], [1, 0.18, of('graphiteLight')]], { sides: 10, start: of('graphiteDeep'), end: of('crimson') });
  }
});

export const clinic = built((b) => {
  const wall = skin('enamel', 'enamel', 0.8);
  slab(b, [-2.2, 0, -1.4], [2.2, 3.3, 1.1], 0.12, { front: wall, back: wall, side: wall, top: of('graphite'), edge: of('enamelLight') });
  const front = south(0, 0, 1.1);
  bolted(b, front, [0, 0.16], [4.44, 0.32], 0.12, 0.04, DARK);
  patch(b, front, [0, 0.44], [4.2, 0.07], of('hazard'), LIFT);
  const porch = bolted(b, front, [-0.95, 1.28], [1.9, 2.5], 0.22, 0.07, DARK);
  patch(b, porch, [0, -0.1], [1.56, 2.14], lit('dimGreen'), LIFT);
  for (const side of [-1, 1]) {
    patch(b, porch, [side * 0.4, -0.1], [0.72, 2.06], pane('tint', 0.35), LIFT * 3);
    outlined(b, porch, [side * 0.4, -0.1], [0.74, 2.08], 0, 0.05, of('enamel'), LIFT * 4);
    patch(b, porch, [side * 0.1, -0.15], [0.035, 0.5], of('ink'), LIFT * 5);
    patch(b, porch, [side * 0.4, 0.2], [0.66, 0.05], lit('green'), LIFT * 4);
  }
  glint(b, porch, [0, 1.1], [1.5, 0.05], 'cold');
  const window = bolted(b, front, [1.12, 1.45], [1.6, 0.96], 0.1, 0.04, DARK);
  patch(b, window, [0, 0], [1.42, 0.78], lit('dimGreen'), LIFT);
  for (let slat = 0; slat < 5; slat++) patch(b, window, [0, 0.33 - slat * 0.11], [1.42, 0.06], of('enamelDark'), LIFT * 2);
  decal(b, window, [[0.2, -0.39], [0.62, -0.39], [0.58, -0.18], [0.46, -0.06], [0.36, -0.06], [0.24, -0.18]], of('graphiteDeep'), LIFT * 3);
  const hatch = bolted(b, front, [1.12, 0.66], [0.9, 0.36], 0.08, 0.03, STEEL);
  script(b, hatch, 'SAMPLES', { size: 0.12, lift: LIFT }, of('graphiteDeep'));
  slab(b, [-2.3, 2.62, -1.5], [2.3, 3.42, 1.36], 0.08, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  const fascia = south(0, 3.02, 1.36);
  cross(b, slide(fascia, -1.5, 0), [0, 0], 0.54, lit('green'));
  script(b, slide(fascia, -0.28, 0), 'MED', { size: 0.46, weight: 0.08, lift: LIFT }, lit('green'));
  script(b, slide(fascia, 1.34, 0), 'OPEN', { size: 0.2, lift: LIFT }, lit('cold'));
  outlined(b, slide(fascia, 1.34, 0), [0, 0], [0.98, 0.4], 0.06, 0.03, lit('pink'));
  glint(b, slide(fascia, 0, -0.37), [0, 0], [4.4, 0.035], 'green');
  slab(b, [2.24, 1.5, 0.5], [2.42, 2.5, 1.5], 0.05, { front: of('graphite'), back: of('graphite'), side: of('graphiteDeep'), top: of('graphiteLight'), edge: of('graphiteLight') });
  for (const panel of [east(2.42, 2.0, 1.0), west(2.24, 2.0, 1.0)]) {
    outlined(b, panel, [0, 0], [0.86, 0.86], 0.1, 0.035, lit('cold'));
    cross(b, panel, [0, 0], 0.56, lit('green'));
  }
  cuboid(b, [-0.9, 3.42, -0.3], [1.7, 0.7, 1.1], 0.07, SOFT);
  for (const x of [-1.3, -0.5]) {
    hoop(b, floor(x, 4.12, -0.3), [0.27, 0.34], 0.08, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
    disc(b, floor(x, 4.12, -0.3), 0.27, 10, of('graphiteDeep'), LIFT);
  }
  louvres(b, south(-0.9, 3.76, 0.25), [0, 0], [1.3, 0.4], 4, of('graphiteDeep'), LIFT);
  run(b, [[0.0, 3.7, -0.3], [0.7, 3.7, -0.3], [0.7, 3.7, -0.9], [1.5, 3.7, -0.9], [1.5, 3.4, -0.9]], 0.14, 'steel', 'graphiteLight');
  for (const [index, x] of [1.86, 2.0].entries()) run(b, [[x, 3.4, 0.9], [x, 3.62, 0.9], [x, 3.62, -1.0]], 0.05, index === 0 ? 'hazard' : 'steel');
  pipe(b, [[1.0, 3.42, 0.6], [1.0, 4.9, 0.6]], { radius: [0.035, 0.015], sides: 4, paint: of('steel') });
  barrel(b, [1.0, 4.9, 0.6], [1.0, 5.02, 0.6], [[0, 0.045, lit('red')], [1, 0.03, lit('red')]], { sides: 5, end: lit('red') });
});

export const tower = built((b) => {
  const wall = skin('concrete', 'plumLight', 0.5);
  slab(b, [-2.2, 0, -2.2], [2.2, 10.6, 2.2], 0.14, { front: wall, back: wall, side: wall, top: of('graphite'), edge: of('plumDeep') });
  for (const panel of [south(0, 0, 2.2), east(2.2, 0, 0)]) {
    const facing = panel.out[2] > 0.5;
    for (let level = 0; level < 9; level++) {
      const y = 1.5 + level * 1.0;
      patch(b, panel, [facing ? 0.5 : 0, y], [facing ? 3.0 : 3.8, 0.42], of('glass'), LIFT);
      for (let window = 0; window < (facing ? 5 : 6); window++) {
        const pick = (level * 7 + window * 5 + (facing ? 0 : 3)) % 9;
        if (pick > 4) continue;
        patch(b, panel, [(facing ? -0.72 : -1.6) + window * 0.62, y], [0.48, 0.3], lit(pick === 0 ? 'dimPink' : pick < 3 ? 'dimWarm' : 'dimCyan'), LIFT * 2);
      }
      patch(b, panel, [0, y + 0.5], [4.1, 0.09], of('plumDeep'), LIFT);
    }
  }
  const board = bolted(b, south(-1.55, 5.7, 2.2), [0, 0], [1.0, 6.6], 0.24, 0.06, DARK);
  outlined(b, board, [0, 0], [0.86, 6.44], 0.1, 0.04, lit('cyan'));
  script(b, board, 'MCORP', { size: 0.8, weight: 0.13, stacked: true, lift: LIFT }, lit('cold'));
  for (const [x, z] of [[2.2, 2.2], [-2.2, 2.2], [2.2, -2.2]] as const) barrel(b, [x, 1.0, z], [x, 10.5, z], [[0, 0.05, lit('pink')], [1, 0.05, lit('pink')]], { sides: 4 });
  slab(b, [-2.34, 10.4, -2.34], [2.34, 10.9, 2.34], 0.08, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  mark(b, south(0.6, 10.65, 2.34), 'directorate', { size: 0.34, weight: 0.1, lift: LIFT }, lit('cyan'));
});

const SPAN = 8;
const HANG = 4.6;
const LINES: readonly { readonly from: Point; readonly to: Point; readonly drop: number; readonly radius: number }[] = [
  { from: [-SPAN / 2, HANG + 0.3, 0], to: [SPAN / 2, HANG, 0.2], drop: 0.8, radius: 0.022 },
  { from: [-SPAN / 2, HANG + 0.1, 0.12], to: [SPAN / 2, HANG + 0.24, 0.1], drop: 1.1, radius: 0.016 },
  { from: [-SPAN / 2, HANG + 0.4, -0.1], to: [SPAN / 2, HANG + 0.2, -0.16], drop: 0.55, radius: 0.028 },
];

export const cableSpan = built((b) => {
  for (const { from, to, drop, radius } of LINES) cable(b, from, to, drop, radius, of('rubber'), 8);
  for (const [share, neon] of [[0.22, 'pink'], [0.4, 'cyan'], [0.6, 'amber'], [0.78, 'pink']] as const) {
    const [x, z] = [(share - 0.5) * SPAN, 0.2 * share];
    const y = HANG + 0.3 * (1 - share) - 0.8 * 4 * share * (1 - share);
    for (const way of [-1, 1]) pipe(b, [[x + way * 0.3, y, z], [x + way * 0.3, y - 0.24, z]], { radius: 0.01, sides: 3, paint: of('rubber') });
    barrel(b, [x - 0.36, y - 0.24, z], [x + 0.36, y - 0.24, z], [[0, 0.05, of('graphite')], [0.08, 0.036, lit(neon)], [0.92, 0.05, of('graphite')], [1, 0.05, of('graphite')]], { sides: 6, start: of('graphite'), end: of('graphite') });
  }
});

export const pipeStack = built((b) => {
  for (const x of [-0.8, 0.8]) {
    cuboid(b, [x, 0, 0], [0.12, 1.5, 0.3], 0.02, DARK);
    cuboid(b, [x, 0, 0], [0.3, 0.08, 0.44], 0.02, DARK);
  }
  for (const [y, radius, hue] of [[0.42, 0.13, 'steel'], [0.8, 0.1, 'rust'], [1.12, 0.08, 'hazard'], [1.36, 0.06, 'steelLight']] as const) {
    run(b, [[-1, y, 0.16], [0, y, 0.16], [1, y, 0.16]], radius, hue, 'graphiteLight');
  }
  hoop(b, south(0.3, 0.8, 0.34), [0.11, 0.16], 0.04, 8, { face: of('crimson'), outer: of('crimson'), inner: of('crimson') });
  for (const roll of [0, Math.PI / 2]) b.at({ x: 0.3, y: 0.8, z: 0.36, roll }, () => cuboid(b, [0, -0.012, 0], [0.24, 0.024, 0.024], 0, CRIMSON));
  const gauge = south(-0.3, 1.12, 0.26);
  disc(b, gauge, 0.09, 8, of('ink'), LIFT);
  ribbon(b, gauge, [[0, 0], [0.04, 0.05]], 0.016, of('crimson'), { lift: LIFT * 2 });
});
