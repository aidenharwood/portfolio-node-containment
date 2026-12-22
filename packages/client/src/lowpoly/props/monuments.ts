import type { WorldObjectModel } from '@containment/shared';
import type { ModelBuilder, Paint, Point } from '../builder.ts';
import type { Row } from '../frame.ts';
import { barrel, byFacing, curve, decal, disc, hoop, hull, panelAt, patch, pipe, ribbon, slab, slabLook, type Finish, type Outline, type Panel, type Turning } from '../hardware.ts';
import {
  AMBER, BLUE, bolted, cable, chevronRow, CRIMSON, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, OBSIDIAN, of, pane, PLUM, ringAt, run, RUST, screen, slide, SOFT, south, STEEL, STONE, TEAL, under, west, type Hue, type Neon, type Pair,
} from '../scenery.ts';
import { fitted, mark, script } from '../signage.ts';
import { lump, rock, spike } from './growth.ts';
import { blink, both, diceOf, flicker, pick, prop, rise, slide as drift, spin, sway, uponUse, type Moving, type PropDesign, type PropMotion } from './kit.ts';
import { aerial, beacon, lattice, occupant, plate } from './parts.ts';
import { doorway, storeys } from './scale.ts';
import { facing, SIDES } from './sites.ts';

const SHARD: Finish = { face: of('shard'), top: of('shardLight'), under: of('shardDeep'), side: of('shardDeep') };
const SCARLET: Finish = { face: of('scarlet'), top: of('scarletLight'), under: of('scarletDeep'), side: of('scarletDeep') };
const GILT: Finish = { face: of('ochre'), top: of('straw'), under: of('hazardDeep'), side: of('hazardDeep') };

const plinth = (b: ModelBuilder, half: number, tall: number, tape: Hue = 'hazard', look: Finish = GREY): void => {
  slab(b, [-half, 0, -half], [half, tall, half], 0.04, slabLook(look));
  for (const side of SIDES) chevronRow(b, facing(side, tall * 0.5, half), [0, 0], Math.round(half * 9), [(half * 2) / Math.round(half * 9), tall * 0.6], of(tape));
};

const ladder = (b: ModelBuilder, z: number, from: number, to: number, x = 0): void => {
  for (const side of [-0.13, 0.13]) slab(b, [x + side - 0.018, from, z], [x + side + 0.018, to, z + 0.03], 0, of('steelLight'));
  for (let y = from + 0.14; y < to; y += 0.28) slab(b, [x - 0.12, y, z + 0.005], [x + 0.12, y + 0.03, z + 0.03], 0, of('steel'));
};

const smoke = (moving: Moving, at: Point, size: number, reach: number, hue: Hue = 'enamelDeep', rate = 0.16): void => {
  for (let puff = 0; puff < 4; puff++) moving([at[0] + (puff % 2 ? size * 0.3 : -size * 0.2), at[1], at[2]], rise(reach, rate, puff / 4), (b) => {
    const cloud = pane(hue, 0.3);
    hull(b, [ringAt(0, -size * 0.7, 0, size * 0.5), ringAt(0, 0, 0, size), ringAt(0, size * 0.7, 0, size * 0.55)], () => cloud, [cloud, cloud]);
  });
};

const tick = (x: number, z: number): PropMotion => (part, time) => {
  const turn = -Math.floor(time) * (Math.PI / 30);
  part.rotation.set(x * turn, 0, z * turn);
};

const clockTower = prop((b, moving, variant) => {
  const neon: Neon = variant % 3 === 1 ? 'amber' : 'cyan';
  plinth(b, 0.9, 0.2);
  slab(b, [-0.6, 0.2, -0.6], [0.6, 2.4, 0.6], 0.07, slabLook(ENAMEL));
  slab(b, [-0.64, 0.2, -0.64], [0.64, 0.56, 0.64], 0.03, slabLook(DARK));
  slab(b, [-0.66, 2.3, -0.66], [0.66, 2.46, 0.66], 0.02, slabLook(AMBER));
  slab(b, [-0.8, 2.46, -0.8], [0.8, 4.0, 0.8], 0.1, slabLook(DARK));
  for (const side of SIDES) {
    const shaft = facing(side, 1.42, 0.6);
    plate(b, shaft, [0, 0], [0.62, 1.44], 0.08, of('graphiteDeep'));
    glint(b, shaft, [-0.38, 0], [0.035, 1.5], neon);
    glint(b, shaft, [0.38, 0], [0.035, 1.5], neon);
    for (const [row, wide] of [[0.46, 0.4], [0.3, 0.3], [0.14, 0.44]] as const) patch(b, shaft, [0, row], [wide, 0.07], lit(row === 0.3 ? 'amber' : 'dimCyan'), LIFT * 2);
    mark(b, slide(shaft, 0, -0.34), 'directorate', { size: 0.3, weight: 0.065, lift: LIFT * 2 }, of('ink'));
    const dial = facing(side, 3.23, 0.8);
    disc(b, dial, 0.62, 16, of('ink'), LIFT);
    hoop(b, dial, [0.56, 0.66], 0.04, 16, { face: lit(neon), outer: of('graphiteLight') });
    for (let hour = 0; hour < 12; hour++) {
      const [s, c] = [Math.sin((hour / 6) * Math.PI), Math.cos((hour / 6) * Math.PI)];
      ribbon(b, dial, [[s * 0.42, c * 0.42], [s * 0.52, c * 0.52]], hour % 3 ? 0.03 : 0.06, of('graphite'), { lift: LIFT * 2 });
    }
    ribbon(b, dial, [[0, 0], [-0.17, 0.17]], 0.07, of('graphiteDeep'), { lift: LIFT * 3 });
    ribbon(b, dial, [[0, 0], [0.12, 0.38]], 0.045, of('graphiteDeep'), { lift: LIFT * 3 });
    moving([side[0] * 0.8, 3.23, side[1] * 0.8], tick(side[0], side[1]), (part) => {
      const face = panelAt([0, 0, 0], [side[0], 0, side[1]]);
      ribbon(part, face, [[0, -0.12], [0, 0.46]], 0.026, of('scarlet'), { lift: LIFT * 4 });
      disc(part, face, 0.05, 8, of('scarlet'), LIFT * 5);
    });
  }
  hull(b, [ringAt(0, 4.0, 0, 0.86), ringAt(0, 4.1, 0, 0.86), ringAt(0, 4.42, 0, 0.36)], byFacing(SOFT), [of('graphiteDeep'), of('steel')]);
  pipe(b, [[0, 4.4, 0], [0, 4.92, 0]], { radius: [0.05, 0.02], sides: 5, paint: of('steelLight') });
  moving([0, 4.9, 0], blink(1.8), (part) => beacon(part, [0, 0, 0], 'red', 0.045));
});

const tideGauge = prop((b, moving) => {
  plinth(b, 0.8, 0.16);
  slab(b, [-0.42, 0.16, -0.2], [0.42, 3.3, 0.0], 0.03, slabLook(DARK));
  for (const panel of [south(0, 1.74, 0), north(0, 1.74, -0.2)]) {
    patch(b, panel, [0, 0], [0.7, 2.98], of('ink'), LIFT);
    for (let step = 0; step < 25; step++) patch(b, panel, [step % 4 ? -0.27 : -0.21, -1.4 + step * 0.116], [step % 4 ? 0.13 : 0.25, 0.05], of(step > 20 ? 'scarlet' : 'graphiteDeep'), LIFT * 2);
    for (let digit = 0; digit < 6; digit++) script(b, panel, String(digit + 1), { x: 0.13, y: -1.168 + digit * 0.464, size: 0.3, weight: 0.065, lift: LIFT * 2 }, of(digit > 4 ? 'scarlet' : 'blue'));
  }
  for (const x of [-0.52, 0.52]) pipe(b, [[x, 0.16, -0.1], [x, 3.4, -0.1]], { radius: 0.05, sides: 5, paint: of('steel') });
  slab(b, [-0.62, 3.3, -0.24], [0.62, 3.42, 0.04], 0.02, slabLook(AMBER));
  barrel(b, [0, 3.98, -0.26], [0, 3.98, 0.06], [[0, 0.56, of('graphite')], [1, 0.56, of('graphite')]], { sides: 14, start: of('graphiteDeep'), end: of('ink') });
  hoop(b, south(0, 3.98, 0.06), [0.48, 0.56], 0.03, 14, { face: lit('cyan'), outer: of('graphiteLight') });
  for (const [x, y] of [[-0.18, 0.12], [0.1, 0.34]] as const) ribbon(b, south(0, 3.98, 0.06), [[0, 0], [x, y]], 0.05, of('graphiteDeep'), { lift: LIFT * 2 });
  moving([0, 3.98, 0.06], tick(0, 1), (part) => ribbon(part, south(0, 0, 0), [[0, -0.1], [0, 0.42]], 0.024, of('scarlet'), { lift: LIFT * 3 }));
  moving([0, 1.0, -0.1], drift('y', 0.1, 0.8), (part) => {
    for (const x of [-0.52, 0.52]) barrel(part, [x, -0.14, 0], [x, 0.14, 0], [[0, 0.11, of('hazardDeep')], [0.3, 0.16, of('hazard')], [0.7, 0.16, of('hazard')], [1, 0.11, of('ink')]], { sides: 8, start: of('hazardDeep'), end: of('ink') });
    slab(part, [-0.46, -0.03, 0.11], [0.46, 0.03, 0.14], 0, of('hazard'));
  });
});

const headframe = prop((b, moving, variant) => {
  const look = [ENAMEL, AMBER, SOFT][variant % 3]!;
  plinth(b, 0.94, 0.16);
  const mouth = floor(0, 0.16, 0);
  plate(b, mouth, [0, 0], [0.92, 0.92], 0.1, of('graphiteDeep'));
  hoop(b, mouth, [0.48, 0.56], 0.08, 4, { face: of('hazard'), outer: of('hazardDeep'), inner: of('graphiteDeep') }, [0.125, 1.125]);
  lattice(b, { foot: 0.8, head: 0.46, base: 0.16, top: 4.5, bays: 4, leg: 0.075 });
  slab(b, [-0.62, 4.5, -0.62], [0.62, 4.64, 0.62], 0, slabLook(DARK));
  for (const side of SIDES) chevronRow(b, facing(side, 4.57, 0.62), [0, 0], 6, [0.206, 0.13], of('hazard'));
  for (const x of [-0.26, 0.26]) b.at({ x, yaw: Math.PI / 2 }, () => moulded(b, [[-0.42, 4.64], [0.42, 4.64], [0.14, 5.46], [-0.14, 5.46]], -0.05, 0.05, 0, look, [look.face, look.face]));
  slab(b, [-0.4, 5.26, -0.09], [0.4, 5.4, 0.09], 0, slabLook(STEEL));
  for (const z of [-0.62, 0.62]) {
    const board = bolted(b, z > 0 ? south(0, 3.86, 0.6) : north(0, 3.86, -0.6), [0, 0], [0.9, 0.7], 0.05, 0.03, DARK);
    mark(b, board, 'directorate', { y: 0.09, size: 0.3, weight: 0.065, lift: LIFT }, lit('cyan'));
    script(b, board, `SHAFT ${variant + 1}`, { y: -0.2, size: fitted(`SHAFT ${variant + 1}`, 0.7, 0.12), lift: LIFT }, of('ink'));
  }
  for (const x of [-0.3, 0.3]) glint(b, south(x, 2.0, 0.02), [0, 0], [0.03, 3.6], 'cyan');
  pipe(b, [[0.0, 4.64, -0.62], [0.0, 0.2, -0.94]], { radius: 0.03, sides: 4, paint: of('rubber') });
  moving([0, 5.33, 0], spin(0.8, 'x'), (part) => {
    hoop(part, west(0.06, 0, 0), [0.6, 0.74], 0.12, 14, { face: of('steelLight'), outer: of('graphite'), inner: of('steel'), back: of('steelLight') });
    for (let spoke = 0; spoke < 3; spoke++) part.at({ pitch: (spoke / 3) * Math.PI }, () => slab(part, [-0.03, -0.62, -0.045], [0.03, 0.62, 0.045], 0, slabLook(look)));
    barrel(part, [-0.11, 0, 0], [0.11, 0, 0], [[0, 0.13, of('graphite')], [1, 0.13, of('graphite')]], { sides: 8, start: of('steelLight'), end: of('steelLight') });
  });
  moving([0, 1.5, 0], drift('y', 1.1, 0.4), (part) => {
    slab(part, [-0.28, -0.4, -0.28], [0.28, -0.34, 0.28], 0, slabLook(DARK));
    slab(part, [-0.28, 0.34, -0.28], [0.28, 0.42, 0.28], 0, slabLook(AMBER));
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(part, [x * 0.25 - 0.03, -0.34, z * 0.25 - 0.03], [x * 0.25 + 0.03, 0.34, z * 0.25 + 0.03], 0, of('steelLight'));
    slab(part, [-0.12, -0.34, -0.12], [0.12, 0.0, 0.12], 0, slabLook(BLUE));
    pipe(part, [[0, 0.42, 0], [0, 1.9, 0]], { radius: 0.022, sides: 3, paint: of('rubber') });
  });
  moving([0.4, 5.46, 0], blink(1.7), (part) => beacon(part, [0, 0, 0], 'red', 0.045));
});

const shipFunnel = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.98, 0.18, 0.98], 0.04, DARK);
  const ring = (y: number, half: number): Row => ringAt(0, y, -0.06 + y * 0.055, half, half * 0.56, 1.06);
  const tones: readonly Hue[] = ['graphiteLight', 'scarlet', 'scarlet', 'scarlet', 'graphite', 'graphiteLight'];
  hull(b, [ring(0.18, 0.44), ring(0.44, 0.4), ring(1.0, 0.39), ring(1.9, 0.37), ring(2.56, 0.36), ring(3.06, 0.36), ring(3.18, 0.42)], (facingAt, band) => (band > 0 && band < 4 ? of(facingAt[0] > 0.6 ? 'scarletLight' : facingAt[0] < -0.6 ? 'scarletDeep' : 'scarlet') : of(tones[band]!)), [null, of('graphiteDeep')]);
  hull(b, [ring(0.94, 0.42), ring(1.04, 0.42)], byFacing(STEEL), [of('steel'), of('steelLight')]);
  hull(b, [ring(2.5, 0.395), ring(2.62, 0.395)], byFacing(STEEL), [of('steel'), of('steelLight')]);
  const breast = panelAt([0, 1.72, 0.42], [0, -0.055, 1]);
  for (const y of [0, 0.3]) ribbon(b, breast, [[-0.19, y - 0.14], [0, y + 0.06], [0.19, y - 0.14]], 0.12, of('ink'), { lift: LIFT * 2 });
  for (const x of [-0.14, 0, 0.14]) glint(b, south(x, 0.68, 0.4), [0, 0], [0.08, 0.2], 'amber');
  ladder(b, -0.5, 0.18, 2.5);
  pipe(b, [[0.34, 0.2, -0.3], [0.38, 2.8, -0.16], [0.38, 3.36, -0.1]], { radius: 0.06, sides: 6, paint: of('ochre'), caps: of('graphiteDeep') });
  hull(b, [ringAt(0.38, 3.34, -0.1, 0.07), ringAt(0.38, 3.5, -0.1, 0.12)], byFacing(GILT), [null, of('graphiteDeep')]);
  moving([0, 3.2, 0.12], rise(1, 0.2), (part) => {
    const haze = pane('enamelDeep', 0.24);
    hull(part, [ringAt(0, -0.1, 0, 0.1), ringAt(0, 0.05, 0, 0.18), ringAt(0, 0.2, 0, 0.08)], () => haze, [haze, haze]);
  });
  moving([0.38, 3.54, -0.1], uponUse(2.4, (part, share) => {
    part.visible = share > 0 && share < 1;
    part.scale.setScalar(0.4 + share * 1.8);
    part.position.y += share * 1.2;
  }), (part) => {
    const puff = pane('ink', 0.5);
    hull(part, [ringAt(0, 0, 0, 0.08), ringAt(0, 0.2, 0, 0.2), ringAt(0, 0.42, 0, 0.1)], () => puff, [puff, puff]);
  });
});

const tideBell = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.98, 0.1, 0.62], 0.02, GREY);
  for (const x of [-0.42, 0.42]) {
    for (const z of [-0.22, 0.22]) pipe(b, [[x, 0.1, z], [x, 1.5, 0]], { radius: 0.04, sides: 4, paint: of('steel') });
    slab(b, [x - 0.05, 0.1, -0.28], [x + 0.05, 0.18, 0.28], 0, slabLook(DARK));
  }
  slab(b, [-0.5, 1.46, -0.08], [0.5, 1.6, 0.08], 0, slabLook(STEEL));
  moving([0, 1.46, 0], both(sway('x', 0.03, 1.1), (part, time, _seed, used) => { if (used) part.rotation.x += Math.sin(time * 6) * 0.12; }), (part) => {
    pipe(part, [[0, 0, 0], [0, -0.2, 0]], { radius: 0.03, sides: 4, paint: of('steelLight') });
    hull(part, [ringAt(0, -1.12, 0, 0.36), ringAt(0, -1.02, 0, 0.34), ringAt(0, -0.52, 0, 0.28), ringAt(0, -0.2, 0, 0.1)], byFacing(GILT), [of('graphiteDeep'), of('straw')]);
    hull(part, [ringAt(0, -0.8, 0, 0.33), ringAt(0, -0.72, 0, 0.32)], byFacing(TEAL), [of('teal'), of('tealLight')]);
    const port = south(0, -0.52, 0.29);
    disc(part, port, 0.1, 9, lit('dimWarm'), LIFT);
    hoop(part, port, [0.09, 0.13], 0.03, 9, { face: of('steelLight'), outer: of('steel') });
  });
});

const BANDS: readonly Hue[] = ['steel', 'graphiteLight', 'steel', 'graphiteLight', 'steel'];

const chimney = prop((b, moving, variant) => {
  const tall = variant % 3 === 1 ? 5 : 5.8;
  cuboid(b, [0, 0, 0], [0.92, 0.3, 0.92], 0.06, GREY);
  hatchTape(b, south(0, 0.15, 0.46), [0, 0], [0.7, 0.14]);
  const turnings: Turning[] = BANDS.flatMap((hue, band): Turning[] => [[band / 5 + 0.001, 0.34 - band * 0.012, of(hue)], [(band + 1) / 5, 0.33 - band * 0.012, of(hue)]]);
  barrel(b, [0, 0.3, 0], [0, tall, 0], turnings, { sides: 10, flat: true });
  for (const y of [1.4, 2.8, 4.2]) barrel(b, [0, y, 0], [0, y + 0.1, 0], [[0, 0.4, of('graphite')], [1, 0.4, of('graphite')]], { sides: 10, start: of('graphiteDeep'), end: of('graphiteLight'), flat: true });
  barrel(b, [0, tall - 0.3, 0], [0, tall, 0], [[0, 0.36, of('scarlet')], [0.6, 0.42, of('scarlet')], [1, 0.42, of('scarletDeep')]], { sides: 10, end: of('graphiteDeep'), flat: true });
  ladder(b, 0.33, 0.3, tall - 0.4);
  for (const [x, z] of [[0.44, 0.44], [-0.44, 0.44], [0, -0.46]] as const) pipe(b, [[x * 0.76, 4.24, z * 0.76], [x, 0.3, z]], { radius: 0.014, sides: 3, paint: of('steelLight') });
  moving([0, tall - 0.12, 0], blink(2.2), (part) => {
    for (const [x, z] of SIDES) slab(part, [x * 0.43 - 0.03, 0, z * 0.43 - 0.03], [x * 0.43 + 0.03, 0.06, z * 0.43 + 0.03], 0, lit('red'));
  });
  smoke(moving, [0, tall + 0.1, 0], 0.22, 1.5);
});

const furnaceStack = prop((b, moving, variant) => {
  const tall = 12.4;
  plinth(b, 0.98, 0.3);
  slab(b, [-0.9, 0.3, -0.9], [0.9, 1.7, 0.9], 0.1, slabLook(RUST));
  const mouth = bolted(b, south(0, 0.94, 0.9), [0, 0], [0.94, 0.94], 0.08, 0.04, DARK);
  patch(b, mouth, [0, -0.04], [0.66, 0.6], lit('orange'), LIFT);
  for (const x of [-0.2, 0, 0.2]) patch(b, mouth, [x, -0.04], [0.06, 0.62], of('graphiteDeep'), LIFT * 2);
  glint(b, mouth, [0, 0.36], [0.6, 0.05], 'amber');
  const bands: Turning[] = [];
  for (let band = 0; band < 8; band++) {
    const hue: Hue = band === 7 ? 'graphite' : band === 6 ? 'ink' : band === 5 ? 'scarlet' : band === 4 ? 'ink' : band % 2 ? 'rust' : 'rustDeep';
    const at = (share: number): number => 0.72 - share * 0.24;
    bands.push([band / 8 + 0.0005, at(band / 8), of(hue)], [(band + 1) / 8, at((band + 1) / 8), of(hue)]);
  }
  barrel(b, [0, 1.7, 0], [0, tall, 0], bands, { sides: 12, flat: true, end: lit('orange') });
  for (const y of [4.36, 7.04, 9.72]) barrel(b, [0, y - 0.09, 0], [0, y + 0.09, 0], [[0, 0.78 - y * 0.02, of('steel')], [1, 0.78 - y * 0.02, of('steel')]], { sides: 12, start: of('graphite'), end: of('steelLight'), flat: true });
  hoop(b, floor(0, tall - 0.16, 0), [0.44, 0.58], 0.2, 12, { face: of('steelLight'), outer: of('steel'), inner: lit('orange'), back: of('graphite') });
  for (const x of [-0.16, 0.16]) pipe(b, [[x, 1.7, 0.76], [x, 11.8, 0.54]], { radius: 0.024, sides: 3, paint: of('steelLight') });
  for (let rung = 0; rung < 24; rung++) {
    const y = 2 + rung * 0.4;
    const z = 0.76 - ((y - 1.7) / 10.1) * 0.22;
    slab(b, [-0.15, y, z - 0.015], [0.15, y + 0.04, z + 0.015], 0, of('steel'));
  }
  run(b, [[-0.72, 1.2, -0.2], [-1.0, 1.2, -0.2], [-1.0, 0.3, -0.2]], 0.12, 'steel', 'graphiteLight');
  if (variant % 2) hatchTape(b, east(0.9, 1.0, 0), [0, 0], [1.2, 0.2]);
  moving([0, tall - 0.5, 0], blink(2), (part) => {
    for (const [x, z] of SIDES) slab(part, [x * 0.55 - 0.05, 0, z * 0.55 - 0.05], [x * 0.55 + 0.05, 0.1, z * 0.55 + 0.05], 0, lit('red'));
  });
  smoke(moving, [0, tall + 0.3, 0], 0.5, 3.4, 'graphiteLight', 0.1);
});

const nullChimney = prop((b, moving) => {
  const tall = 10.4;
  const ring = (y: number, half: number, turn: number): Row => Array.from({ length: 6 }, (_, side): Point => [Math.cos(turn + (side / 6) * Math.PI * 2) * half, y, Math.sin(turn + (side / 6) * Math.PI * 2) * half]);
  const levels = [[0, 1], [0.4, 0.94], [2.4, 0.66], [2.6, 0.72], [5, 0.54], [5.2, 0.6], [7.8, 0.46], [8, 0.52], [tall, 0.72]] as const;
  hull(b, levels.map(([y, half], index) => ring(y, half, Math.floor(index / 2) * 0.16)), (out, band) => (band % 2 === 0 && band > 0 ? lit('dimCyan') : of(out[0] > 0.3 ? 'obsidianLight' : 'obsidian')), [null, of('graphiteDeep')]);
  hoop(b, floor(0, tall, 0), [0.5, 0.74], 0.06, 6, { face: lit('cyan'), outer: of('obsidianLight'), inner: of('graphiteDeep') }, [0.1, 1.1]);
  for (let mote = 0; mote < 6; mote++) moving([0, tall, 0], (part, time, seed) => {
    const share = (((time * 0.22 + mote / 6 + seed * 0.13) % 1) + 1) % 1;
    const reach = (1 - share) * 2.2;
    const angle = mote * 1.05 + share * 2.4;
    part.position.set(Math.cos(angle) * reach, tall + 0.1 + (1 - share) * 1.8, Math.sin(angle) * reach);
    part.scale.setScalar(Math.sin(share * Math.PI) + 0.01);
  }, (part) => hull(part, [ringAt(0, -0.07, 0, 0.01), ringAt(0, 0, 0, 0.07), ringAt(0, 0.1, 0, 0.01)], () => lit(mote % 2 ? 'cold' : 'cyan')));
});

const magnetCrane = prop((b, moving, variant) => {
  const [look, hue] = ([[AMBER, 'hazard'], [RUST, 'rustLight'], [TEAL, 'tealLight']] as const)[variant % 3]!;
  for (const x of [-0.72, 0.72]) {
    b.at({ x, yaw: Math.PI / 2 }, () => moulded(b, [[-0.86, 0.14], [-0.7, 0], [0.7, 0], [0.86, 0.14], [0.86, 0.32], [0.7, 0.46], [-0.7, 0.46], [-0.86, 0.32]], -0.2, 0.2, 0.03, DARK, [of('graphiteDeep'), of('graphite')]));
    for (const z of [-0.56, 0, 0.56]) disc(b, x > 0 ? east(0.92, 0.23, z) : west(-0.92, 0.23, z), 0.14, 8, of('steel'), LIFT);
  }
  slab(b, [-0.56, 0.24, -0.6], [0.56, 0.5, 0.6], 0, slabLook(DARK));
  barrel(b, [0, 0.5, 0], [0, 0.62, 0], [[0, 0.5, of('steel')], [1, 0.5, of('steel')]], { sides: 12 });
  slab(b, [-0.6, 0.62, -0.92], [0.6, 1.14, 0.36], 0.05, slabLook(look));
  hatchTape(b, north(0, 0.88, -0.92), [0, 0], [1, 0.26]);
  slab(b, [-0.58, 0.62, 0.3], [0.02, 1.54, 0.86], 0.05, slabLook(look));
  patch(b, south(-0.28, 1.16, 0.86), [0, 0], [0.46, 0.5], of('glass'), LIFT);
  patch(b, west(-0.58, 1.16, 0.58), [0, 0], [0.4, 0.44], of('glass'), LIFT);
  decal(b, south(-0.28, 1.16, 0.86), [[-0.2, 0.0], [-0.02, 0.22], [0.08, 0.22], [-0.2, -0.12]], of('sheen'), LIFT * 2);
  glint(b, south(0.3, 0.9, 0.36), [0, 0], [0.26, 0.09], 'warm');
  const mast = 3.9;
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) pipe(b, [[x * 0.2 + 0.2, 1.1, z * 0.2 - 0.26], [x * 0.14 + 0.2, mast, z * 0.14 - 0.26]], { radius: 0.045, sides: 4, paint: of(hue) });
  for (let bay = 0; bay < 6; bay++) {
    const [low, high] = [1.14 + bay * 0.46, 1.6 + bay * 0.46];
    for (const z of [-0.07, -0.45]) pipe(b, [[bay % 2 ? 0.38 : 0.02, low, z], [bay % 2 ? 0.04 : 0.36, high, z]], { radius: 0.022, sides: 3, paint: of('steelLight') });
  }
  const jib = (from: number, to: number): void => {
    for (const [x, y] of [[-0.13, 0], [0.13, 0], [0, 0.26]] as const) pipe(b, [[0.2 + x, mast + y, from], [0.2 + x * 0.7, mast + y * 0.7, to]], { radius: 0.036, sides: 4, paint: of(hue), caps: of('graphite') });
    const steps = Math.round(Math.abs(to - from) / 0.36);
    for (let step = 0; step < steps; step++) {
      const at = (share: number): number => from + ((to - from) * share) / steps;
      for (const x of [-0.12, 0.12]) pipe(b, [[0.2 + x, mast, at(step)], [0.2, mast + 0.24, at(step + 0.5)], [0.2 + x, mast, at(step + 1)]], { radius: 0.017, sides: 3, paint: of('steelLight') });
    }
  };
  jib(-0.26, 2.06);
  jib(-0.26, -2.1);
  slab(b, [-0.08, mast - 0.42, -2.3], [0.48, mast + 0.12, -1.78], 0.03, slabLook(GREY));
  script(b, west(-0.08, mast - 0.15, -2.04), '4T', { size: 0.22, lift: LIFT }, of('graphiteDeep'));
  pipe(b, [[0.2, mast + 0.2, -0.26], [0.2, mast + 0.72, -0.26]], { radius: 0.05, sides: 4, paint: of(hue) });
  for (const z of [1.5, -1.9]) pipe(b, [[0.2, mast + 0.7, -0.26], [0.2, mast + 0.14, z]], { radius: 0.016, sides: 3, paint: of('rubber') });
  moving([0.2, mast + 0.7, -0.26], blink(1.9), (part) => beacon(part, [0, 0, 0], 'red', 0.045));
  const drop = 1.5 + (variant % 4) * 0.24;
  moving([0.2, mast, 1.8], both(sway('x', 0.03, 0.8), sway('z', 0.03, 0.62), drift('y', 0.16, 0.3)), (part) => {
    for (const x of [-0.05, 0.05]) pipe(part, [[x, 0.2, 0], [x, -drop, 0]], { radius: 0.014, sides: 3, paint: of('rubber') });
    slab(part, [-0.1, -drop - 0.12, -0.1], [0.1, -drop + 0.02, 0.1], 0, slabLook(look));
    barrel(part, [0, -drop - 0.36, 0], [0, -drop - 0.12, 0], [[0, 0.44, of('graphite')], [0.6, 0.44, of('graphite')], [1, 0.2, of('steel')]], { sides: 12, start: of('steelLight') });
    hoop(part, floor(0, -drop - 0.3, 0), [0.43, 0.46], 0.06, 12, { face: lit('dimCyan'), outer: lit('cyan') });
    if (variant % 2 === 0) part.at({ y: -drop - 0.62, yaw: 0.5, roll: 0.16 }, () => {
      cuboid(part, [0, 0, 0], [0.66, 0.24, 0.42], 0.04, TEAL);
      patch(part, south(0, 0.13, 0.21), [-0.18, 0], [0.14, 0.1], lit('dimWarm'), LIFT);
      part.at({ x: 0.1, y: -0.12, roll: 0.5 }, () => slab(part, [-0.24, -0.02, -0.1], [0.24, 0.02, 0.14], 0, slabLook(STEEL)));
    });
  });
});

const PAINTS: readonly (readonly [Hue, Hue, Hue])[] = [['blue', 'blueLight', 'blueDeep'], ['teal', 'tealLight', 'tealDeep'], ['plum', 'plumLight', 'plumDeep']];

const beachedHull = prop((b, moving, variant) => {
  const [side, bright, shade] = PAINTS[variant % 3]!;
  for (const x of [-1.9, -0.6, 0.7]) slab(b, [x - 0.18, 0, -1.2], [x + 0.18, 0.2, 1.2], 0, slabLook(GREY));
  b.at({ y: 0.12, roll: 0.03 }, () => {
    const deck = (x: number): number => (x > 1.2 ? 1.28 - ((x - 1.2) / 1.7) ** 1.6 * 1.16 : x < -2.5 ? 1.12 : 1.28);
    const sheer = (x: number): number => 2.0 + Math.max(0, x - 0.6) ** 2 * 0.1;
    const station = (x: number): Row => {
      const [w, h, keel] = [deck(x), sheer(x), Math.max(0, x - 1.9) * 0.44];
      return [[x, h, -w], [x, 1.2, -w * 0.97], [x, 0.4 + keel, -w * 0.72], [x, keel, -w * 0.3], [x, keel, w * 0.3], [x, 0.4 + keel, w * 0.72], [x, 1.2, w * 0.97], [x, h, w]];
    };
    const stations = [-2.88, -2.5, -1.4, -0.2, 1.0, 1.8, 2.4, 2.88];
    for (let index = 0; index < stations.length - 1; index++) {
      const [from, to] = [station(stations[index]!), station(stations[index + 1]!)];
      hull(b, [from, to], (out) => of(out[1] > 0.7 ? 'graphiteLight' : out[1] < -0.32 ? 'rustDeep' : Math.abs(out[2]) > 0.2 && out[1] < -0.12 ? 'rust' : out[2] > 0 ? bright : side), [index === 0 ? of(shade) : null, null]);
    }
    for (const z of [1, -1]) for (let index = 0; index < 5; index++) {
      const [x0, x1] = [stations[index]!, stations[index + 1]!];
      b.facet([[x0, sheer(x0) + 0.16, z * deck(x0)], [x1, sheer(x1) + 0.16, z * deck(x1)], [x1, sheer(x1), z * deck(x1)], [x0, sheer(x0), z * deck(x0)]], [0, 0, z], { ...of('ink'), flat: true });
      b.facet([[x0, sheer(x0) + 0.16, z * deck(x0)], [x1, sheer(x1) + 0.16, z * deck(x1)], [x1, sheer(x1), z * deck(x1)], [x0, sheer(x0), z * deck(x0)]], [0, 0, -z], { ...of('enamelDeep'), flat: true });
    }
    const flank = panelAt([-0.1, 1.62, 1.275], [0, -0.04, 1]);
    const hole: Outline = [[-0.62, -0.5], [-0.2, -0.62], [0.18, -0.48], [0.62, -0.56], [0.72, -0.1], [0.5, 0.2], [0.14, 0.12], [-0.24, 0.28], [-0.72, 0.06]];
    decal(b, flank, hole, of('graphiteDeep'), LIFT * 2);
    for (const [x, y, lean, turn] of [[-0.56, -0.02, 0.9, 0.4], [0.02, 0.18, 1.1, -0.1], [0.56, -0.02, 0.8, -0.6], [0.2, -0.46, -0.8, 0.2]] as const) b.at({ x: -0.1 + x, y: 1.62 + y, z: 1.29, pitch: lean, roll: turn }, () => decal(b, south(0, 0, 0), [[-0.16, 0], [0.16, 0], [0.05, 0.32]], of(bright), 0));
    for (const [x, y] of [[-2.2, 0.0], [1.0, 0.1]] as const) decal(b, slide(flank, x, y), [[-0.16, 0.3], [-0.1, -0.34], [0.0, 0.0], [0.08, -0.5], [0.16, 0.3]], of('rust'), LIFT);
    script(b, slide(flank, 1.36, 0.14), 'KS-9', { size: 0.3, weight: 0.065, lift: LIFT * 2 }, of('ink'));
    slab(b, [-2.3, 2.0, -0.82], [-0.86, 2.86, 0.82], 0.04, slabLook(ENAMEL));
    slab(b, [-2.1, 2.86, -0.7], [-1.0, 3.5, 0.7], 0.04, slabLook(ENAMEL));
    slab(b, [-2.16, 3.5, -0.78], [-0.92, 3.6, 0.78], 0, slabLook(DARK));
    for (const [panel, wide] of [[east(-1.0, 3.2, 0), 1.2], [south(-1.55, 3.2, 0.7), 0.9], [north(-1.55, 3.2, -0.7), 0.9]] as const) patch(b, panel, [0, 0], [wide, 0.26], of('glass'), LIFT);
    for (const x of [-1.95, -1.55, -1.15]) for (const panel of [south(x, 2.46, 0.82), north(x, 2.46, -0.82)]) {
      disc(b, panel, 0.12, 8, of(x === -1.55 ? 'hazard' : 'glass'), LIFT);
      hoop(b, panel, [0.11, 0.15], 0.02, 8, { face: of('steelLight') });
    }
    hull(b, [ringAt(-1.7, 3.6, 0, 0.26), ringAt(-1.78, 4.34, 0, 0.23)], (_out, band) => of(band ? 'graphite' : 'scarlet'), [null, of('graphiteDeep')]);
    for (const [x, z] of [[0.1, 0], [0.96, 0]] as const) {
      slab(b, [x - 0.32, 2.0, z - 0.56], [x + 0.32, 2.14, z + 0.56], 0, slabLook(RUST));
      patch(b, floor(x, 2.14, z), [0, 0], [0.04, 1.04], of('graphiteDeep'), LIFT);
    }
    pipe(b, [[1.62, 2.1, 0], [1.62, 3.9, 0]], { radius: [0.06, 0.03], sides: 5, paint: of('ochre') });
    for (const z of [-0.8, 0.8]) pipe(b, [[1.62, 3.7, 0], [1.3, 2.1, z]], { radius: 0.014, sides: 3, paint: of('rubber') });
    slab(b, [1.6, 3.4, -0.5], [1.64, 3.46, 0.5], 0, of('ochre'));
  });
  for (const [x, z] of [[-2, 1.3], [0.9, 1.34], [-1.0, -1.34]] as const) pipe(b, [[x, 0, z * 1.06], [x, 1.1, z * 0.94]], { radius: 0.06, sides: 4, paint: of('strawDeep') });
  moving([-1.55, 3.6, 0], spin(0.7), (part) => {
    pipe(part, [[0, 0, 0], [0, 0.3, 0]], { radius: 0.03, sides: 4, paint: of('steelLight') });
    slab(part, [-0.36, 0.3, -0.04], [0.36, 0.4, 0.04], 0, slabLook(ENAMEL));
  });
});

const BOW_LEAN = 0.98;

const meridianBow = prop((b, moving) => {
  const dice = diceOf(7);
  for (const [x, z, size, tall] of [[-2.0, 0.5, 1.0, 0.9], [-0.7, 1.1, 0.9, 0.6], [-0.9, -1.0, 1.0, 0.7], [0.9, 0.8, 0.8, 0.5], [0.8, -0.7, 0.8, 0.5], [-2.3, -0.7, 0.7, 0.6], [1.9, 0.1, 0.7, 0.34]] as const) hull(b, lump(dice, [x, 0, z], [size, tall, size * 0.7], 8, [[0, 1], [0.5, 0.8], [1, 0.36]], 0.16), byFacing({ face: of('rustDeep'), top: of('rust'), under: of('rustDeep'), side: of('graphiteDeep') }), [null, of('graphiteLight')]);
  const HULL: Finish = { face: of('enamel'), top: of('enamelLight'), under: of('enamelDark'), side: of('enamelDeep') };
  const [foot, rate, fall] = [0.3, Math.sin(BOW_LEAN), Math.cos(BOW_LEAN)];
  b.at({ x: -1.5, y: foot, roll: BOW_LEAN }, () => {
    const section = [[-1, -0.5], [-0.6, -1], [0.6, -1], [1, -0.5], [1, 0.42], [0.56, 1], [-0.56, 1], [-1, 0.42]] as const;
    const station = (x: number, wide: number, tall: number, rise0 = 0): Row => section.map(([z, y]): Point => [x, rise0 + y * tall, z * wide]);
    const buried = section.map(([z, y]): Point => [-(foot + y * 1.3 * fall) / rate, y * 1.3, z * 1.28]);
    hull(b, [buried, station(3.5, 1.28, 1.3), station(5, 0.94, 1, 0.06), station(6.3, 0.52, 0.6, 0.1), station(7.1, 0.17, 0.22, 0.12)], (out, band) => (band === 3 ? of(out[1] > 0.4 ? 'blueLight' : out[1] < -0.3 ? 'blueDeep' : 'blue') : out[1] > 0.45 ? HULL.top : out[1] < -0.4 ? HULL.under : HULL.face), [null, of('steelLight')]);
    for (const [x, wide, tall, up] of [[1.02, 1.32, 1.34, 0], [3.5, 1.32, 1.34, 0], [5, 0.98, 1.04, 0.06]] as const) hull(b, [station(x - 0.05, wide, tall, up), station(x + 0.05, wide, tall, up)], byFacing(STEEL), [of('steel'), of('steel')]);
    for (const way of [1, -1] as const) {
      const flank = panelAt([2.26, 0.1, way * 1.28], [0, 0, way]);
      patch(b, flank, [0, -0.42], [2.3, 0.16], of('blue'), LIFT);
      script(b, slide(flank, 0, 0.12), 'MERIDIAN', { size: fitted('MERIDIAN', 2.1, 0.42), weight: 0.1, lift: LIFT }, of('graphite'));
    }
    const wound: Outline = [[-0.5, -0.36], [-0.1, -0.5], [0.3, -0.38], [0.52, 0.0], [0.24, 0.3], [-0.14, 0.2], [-0.52, 0.32]];
    const breast = panelAt([4.26, 0.02, 1.096], [0.221, 0, 0.975]);
    decal(b, breast, wound, of('graphiteDeep'), LIFT * 2);
    for (const [x, y, lean, turn] of [[-0.44, 0.24, 0.8, 0.5], [0.24, 0.24, 1.0, -0.3], [0.44, -0.12, 0.7, -1.1], [-0.2, -0.42, -0.9, 0.2]] as const) b.at({ x: 4.26 + x, y: 0.02 + y, z: 1.11 - x * 0.226, pitch: lean, roll: turn }, () => decal(b, south(0, 0, 0), [[-0.15, 0], [0.15, 0], [0.04, 0.34]], of('enamelLight'), 0));
    for (const [x, hue] of [[4.0, 'crimson'], [4.2, 'hazard'], [4.4, 'tealLight']] as const) pipe(b, curve([[x, 0.0, 1.08], [x - 0.3, -0.3, 1.36], [x - 0.8, -0.5, 1.4]], 2), { radius: 0.03, sides: 3, paint: of(hue), caps: of('ochre') });
    for (const [x, z] of [[1.7, 0.4], [2.7, 0.4], [1.7, -0.4], [2.7, -0.4]] as const) patch(b, floor(x, 1.3, z), [0, 0], [0.56, 0.24], of('glass'), LIFT);
    pipe(b, [[5.6, 0.72, 0], [5.6, 1.5, 0]], { radius: [0.05, 0.02], sides: 4, paint: of('steel') });
  });
  for (const [x, z, turn, look] of [[0.9, 1.3, 0.5, BLUE], [-2.5, 0.9, -0.5, ENAMEL], [2.4, 0.3, 1.1, RUST]] as const) b.at({ x, z, yaw: turn, pitch: -0.7 }, () => slab(b, [-0.4, 0.03, -0.05], [0.4, 0.86, 0.05], 0, slabLook(look)));
  moving([2.4, 6.36, 0.2], blink(5, 0, 0.6), (part) => hull(part, [ringAt(0, -0.08, 0, 0.01), ringAt(0, 0, 0, 0.09), ringAt(0, 0.08, 0, 0.01)], () => lit('warm')));
  smoke(moving, [1.0, 4.4, 0.9], 0.24, 1.8, 'graphiteLight', 0.12);
});

const lifeboatHull = prop((b, moving) => {
  const dice = diceOf(18);
  for (const [x, z] of [[-0.9, 0.7], [0.9, 0.7], [-0.9, -0.7], [0.9, -0.7]] as const) cuboid(b, [x, 0, z], [0.34, 0.3, 0.3], 0, GREY);
  const station = (x: number, wide: number, tall: number): Row => ([[-1, 0], [-0.94, 0.46], [-0.6, 0.86], [-0.12, 1], [0.12, 1], [0.6, 0.86], [0.94, 0.46], [1, 0]] as const).map(([z, y]): Point => [x, 0.26 + y * tall, z * wide]);
  hull(b, [station(-1.42, 0.5, 0.5), station(-1.1, 0.92, 0.98), station(0.7, 0.96, 1.04), station(1.2, 0.66, 0.8), station(1.5, 0.2, 0.36)], (out) => of(out[1] > 0.66 ? 'hazard' : out[1] < -0.3 ? 'graphiteDeep' : 'hazardDeep'), [of('graphite'), of('hazardDeep')]);
  hull(b, [station(-0.28, 0.99, 1.08), station(-0.12, 0.99, 1.08)], () => of('ink'), [of('ink'), of('ink')]);
  slab(b, [-1.2, 1.26, -0.05], [1.0, 1.4, 0.05], 0, slabLook(DARK));
  const door = panelAt([0.36, 0.66, 0.95], [0, 0.1, 1]);
  patch(b, door, [0, 0], [0.5, 0.74], lit('dimWarm'), LIFT);
  patch(b, door, [-0.14, 0.0], [0.24, 0.74], of('tealDeep'), LIFT * 2);
  for (const y of [-0.3, -0.1, 0.1, 0.3]) patch(b, door, [-0.14, y], [0.24, 0.02], of('teal'), LIFT * 3);
  const name = panelAt([-0.78, 0.68, 0.945], [0, 0.1, 1]);
  script(b, { ...name, right: [-1, 0, 0], up: [0, -0.995, 0.1] }, 'LB-3', { size: 0.26, weight: 0.055, lift: LIFT }, of('ink'));
  run(b, [[-0.8, 1.1, -0.3], [-0.8, 1.7, -0.3]], 0.07, 'steel', 'graphiteLight');
  hull(b, [ringAt(-0.8, 1.74, -0.3, 0.14), ringAt(-0.8, 1.82, -0.3, 0.05)], byFacing(DARK), [of('graphite'), of('graphiteLight')]);
  cuboid(b, [1.12, 0, 0.84], [0.36, 0.26, 0.3], 0, BLUE);
  b.at({ x: -0.3, z: 1.14, yaw: 0.3 }, () => cuboid(b, [0, 0, 0], [0.4, 0.18, 0.3], 0, RUST));
  rock(b, dice, [-1.3, 0, 0.5], [0.24, 0.2, 0.2], STONE, 5);
  moving([0.72, 1.06, 0.98], sway('z', 0.08, 1.2), (part) => {
    pipe(part, [[0, 0, 0], [0, -0.16, 0.04]], { radius: 0.01, sides: 3, paint: of('rubber') });
    beacon(part, [0, -0.3, 0.04], 'warm', 0.04);
  });
  smoke(moving, [-0.8, 1.86, -0.3], 0.1, 0.8);
});

const gantryCrane = prop((b, moving, variant) => {
  const [look, hue] = ([[AMBER, 'hazard'], [SCARLET, 'scarletLight'], [BLUE, 'blueLight']] as const)[variant % 3]!;
  for (const x of [-1.24, 1.24]) {
    slab(b, [x - 0.2, 0, -1.46], [x + 0.2, 0.26, 1.46], 0.03, slabLook(DARK));
    for (const panel of [south(x, 0.13, 1.46), north(x, 0.13, -1.46)]) chevronRow(b, panel, [0, 0], 2, [0.18, 0.2], of('hazard'));
    for (const z of [-1.18, 1.18]) {
      slab(b, [x - 0.12, 0.26, z - 0.12], [x + 0.12, 6.1, z + 0.12], 0.02, slabLook(look));
      slab(b, [x - 0.17, 0.26, z - 0.17], [x + 0.17, 0.5, z + 0.17], 0, slabLook(DARK));
    }
    const mid = variant % 2 ? 3.8 : 2.9;
    slab(b, [x - 0.08, mid, -1.1], [x + 0.08, mid + 0.18, 1.1], 0, slabLook(look));
    pipe(b, [[x, mid + 0.1, -1.1], [x, 6.0, 1.1]], { radius: 0.045, sides: 4, paint: of(hue) });
    pipe(b, [[x, mid + 0.1, 1.1], [x, 6.0, -1.1]], { radius: 0.045, sides: 4, paint: of(hue) });
    pipe(b, [[x, 0.5, -1.1], [x, mid, 1.1]], { radius: 0.045, sides: 4, paint: of(hue) });
  }
  for (const z of [-1.18, 1.18]) {
    slab(b, [-1.46, 6.1, z - 0.17], [1.46, 6.52, z + 0.17], 0.03, slabLook(look));
    const face = z > 0 ? south(0, 6.31, z + 0.17) : north(0, 6.31, z - 0.17);
    script(b, slide(face, -0.7, 0), `${20 + (variant % 4) * 20}T`, { size: 0.26, weight: 0.06, lift: LIFT }, of('graphiteDeep'));
    hatchTape(b, face, [0.8, 0], [0.8, 0.2]);
    for (const x of [-1.24, 1.24]) decal(b, z > 0 ? south(x, 5.92, z + 0.13) : north(x, 5.92, z - 0.13), [[-0.12, 0.18], [-0.12, -0.2], [0.12, -0.2], [0.12, 0.18]], of('graphite'), 0);
    slab(b, [-1.4, 6.52, z - 0.03], [1.4, 6.58, z + 0.03], 0, slabLook(STEEL));
  }
  ladder(b, 1.32, 0.3, 6.1, 1.24);
  slab(b, [-1.5, 5.3, 0.6], [-1.0, 6.04, 1.06], 0.03, slabLook(DARK));
  patch(b, south(-1.25, 5.66, 1.06), [0, 0], [0.4, 0.44], lit('dimWarm'), LIFT);
  const drop = [2.6, 3.6, 3.1, 4.0][variant % 4]!;
  moving([0, 6.58, 0], drift('x', 0.62, 0.22), (part) => {
    slab(part, [-0.36, 0.02, -1.3], [0.36, 0.42, 1.3], 0.04, slabLook(SOFT));
    slab(part, [-0.26, 0.42, -0.6], [0.26, 0.66, 0.4], 0, slabLook(STEEL));
    glint(part, south(0, 0.22, 1.3), [0, 0], [0.4, 0.1], 'amber');
    for (const x of [-0.1, 0.1]) pipe(part, [[x, 0.02, 0], [x, -drop, 0]], { radius: 0.02, sides: 3, paint: of('rubber') });
    slab(part, [-0.18, -drop - 0.26, -0.1], [0.18, -drop, 0.1], 0.02, slabLook(AMBER));
    pipe(part, curve([[0, -drop - 0.26, 0], [0, -drop - 0.4, 0], [0.12, -drop - 0.52, 0], [0.22, -drop - 0.38, 0]], 2), { radius: 0.036, sides: 4, paint: of('steelLight') });
    if (variant % 2 === 0) {
      for (const [x, z] of [[-0.34, 0.24], [0.34, 0.24], [-0.34, -0.24], [0.34, -0.24]] as const) pipe(part, [[0.06, -drop - 0.5, 0], [x, -drop - 0.94, z]], { radius: 0.014, sides: 3, paint: of('rubber') });
      cuboid(part, [0, -drop - 1.44, 0], [0.8, 0.5, 0.6], 0.03, TEAL);
      hatchTape(part, south(0, -drop - 1.2, 0.3), [0, 0], [0.6, 0.12]);
      mark(part, floor(0, -drop - 0.94, 0), 'directorate', { size: 0.22, weight: 0.05, lift: LIFT }, of('ink'));
    }
  });
  moving([1.24, 6.58, 1.18], blink(1.6), (part) => beacon(part, [0, 0, 0], 'red', 0.07));
});

const glassLens = prop((b, moving) => {
  hull(b, [ringAt(0, 0, 0, 0.46), ringAt(0, 0.22, 0, 0.4), ringAt(0, 0.32, 0, 0.2)], byFacing(OBSIDIAN), [null, of('obsidianLight')]);
  for (const x of [-1, 1]) pipe(b, curve([[x * 0.14, 0.26, 0], [x * 0.7, 0.62, 0], [x * 0.98, 1.3, 0], [x * 0.98, 1.72, 0]], 3), { radius: [0.09, 0.085, 0.08, 0.075, 0.07, 0.07, 0.065, 0.06, 0.05, 0.05], sides: 5, paint: of('obsidianLight'), caps: lit('cyan') });
  hoop(b, south(0, 1.42, -0.1), [0.66, 0.92], 0.2, 14, { face: of('shard'), outer: of('shardLight'), inner: lit('cyan'), back: of('shard') });
  for (const panel of [south(0, 1.42, 0.1), north(0, 1.42, -0.1)]) hoop(b, panel, [0.77, 0.81], LIFT, 14, { face: lit('cold') });
  moving([0, 1.42, 0], both(blink(0.9, 0, -0.8), spin(0.3, 'z')), (part) => {
    for (let ray = 0; ray < 3; ray++) part.at({ roll: ray * 2.094 }, () => slab(part, [0.58, -0.012, -0.012], [0.64, 0.012, 0.012], 0, lit('cold')));
  });
});

const windpump = prop((b, moving, variant) => {
  const hub = variant % 2 ? 4.7 : 5.2;
  plinth(b, 0.92, 0.16);
  hull(b, [ringAt(0, 0.16, 0, 0.42), ringAt(0, 0.5, 0, 0.34), ringAt(0, hub - 0.2, 0, 0.17)], byFacing(ENAMEL));
  for (const [y, half] of [[1.1, 0.33], [1.3, 0.325]] as const) hull(b, [ringAt(0, y, 0, half), ringAt(0, y + 0.1, 0, half - 0.004)], () => of('hazard'));
  const hatch = south(0, 0.62, 0.33);
  patch(b, hatch, [0, 0], [0.26, 0.5], of('graphite'), LIFT);
  glint(b, hatch, [0.08, 0], [0.03, 0.08], 'green', LIFT * 2);
  script(b, south(0, 2.2, 0.282), `W${variant + 1}`, { size: 0.2, weight: 0.045, lift: 0.02 }, of('leafDeep'));
  slab(b, [-0.22, hub - 0.22, -0.52], [0.22, hub + 0.22, 0.32], 0.06, slabLook(ENAMEL));
  glint(b, east(0.22, hub, -0.1), [0, 0], [0.4, 0.05], 'cyan');
  glint(b, west(-0.22, hub, -0.1), [0, 0], [0.4, 0.05], 'cyan');
  b.at({ yaw: Math.PI / 2 }, () => moulded(b, [[0.5, hub - 0.06], [1.12, hub - 0.2], [1.2, hub + 0.5], [0.94, hub + 0.42], [0.5, hub + 0.1]], -0.025, 0.025, 0, AMBER, [of('hazard'), of('hazard')]));
  barrel(b, [0.58, 0.16, 0.5], [0.58, 0.86, 0.5], [[0, 0.24, of('blueDeep')], [0.2, 0.26, of('blue')], [0.8, 0.26, of('blue')], [1, 0.16, of('blueLight')]], { sides: 8, end: of('blueLight') });
  run(b, [[0.58, 0.8, 0.5], [0.58, 1.06, 0.5], [0.2, 1.06, 0.2]], 0.06, 'steel', 'graphiteLight');
  run(b, [[0.58, 0.4, 0.62], [0.58, 0.4, 0.94], [0.58, 0.1, 0.94]], 0.06, 'steel', 'graphiteLight');
  moving([0, hub, 0.38], spin(-1.5, 'z'), (part) => {
    hull(part, [0, 0.14, 0.3].map((z, index): Row => ringAt(0, 0, 0, [0.17, 0.16, 0.04][index]!).map(([x, , y]): Point => [x, y, z])), () => of('graphite'), [of('graphite'), of('hazard')]);
    for (let blade = 0; blade < 3; blade++) part.at({ roll: (blade / 3) * Math.PI * 2 }, () => {
      const section = (y: number, half: number, twist: number, thick: number): Row => [[-half, -thick], [half, -thick], [half, thick], [-half, thick]].map(([x, z]): Point => [x! * Math.cos(twist) - z! * Math.sin(twist), y, 0.1 + x! * Math.sin(twist) + z! * Math.cos(twist)]);
      hull(part, [section(0.1, 0.05, 0.9, 0.04), section(0.4, 0.16, 0.6, 0.03), section(1.34, 0.1, 0.24, 0.018), section(1.4, 0.099, 0.23, 0.018), section(1.62, 0.07, 0.12, 0.012)], (_out, band) => of(band === 3 ? 'scarlet' : 'enamelLight'), [null, of('enamel')]);
    });
  });
  moving([0, hub + 0.22, -0.2], blink(1.5), (part) => beacon(part, [0, 0, 0], 'red', 0.04));
});

const splitGearbox = prop((b, moving) => {
  slab(b, [-0.46, 0, -0.36], [0.46, 0.1, 0.36], 0, slabLook(DARK));
  b.at({ x: -0.04, y: 0.1, roll: 0.1 }, () => moulded(b, [[-0.42, 0], [-0.08, 0], [-0.02, 0.3], [-0.12, 0.44], [-0.06, 0.78], [-0.36, 0.74]], -0.3, 0.3, 0.03, ENAMEL));
  b.at({ x: 0.06, y: 0.1, roll: -0.14 }, () => moulded(b, [[0.08, 0], [0.42, 0], [0.38, 0.7], [0.1, 0.8], [0.04, 0.46], [0.14, 0.3]], -0.3, 0.3, 0.03, ENAMEL));
  hoop(b, south(0, 0.5, -0.02), [0.09, 0.24], 0.14, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  barrel(b, [0, 0.5, -0.4], [0, 0.5, 0.42], [[0, 0.07, of('steelLight')], [1, 0.07, of('steelLight')]], { sides: 7, end: of('steel'), start: of('steel') });
  hatchTape(b, south(-0.26, 0.3, 0.31), [0, 0], [0.24, 0.1]);
  decal(b, floor(0.1, 0, 0.42), [[-0.2, -0.05], [0.12, -0.07], [0.24, 0.02], [0.02, 0.08]], of('graphiteDeep'), LIFT);
  moving([0.02, 0.5, 0.44], spin(0.9, 'z'), (part) => {
    for (let tooth = 0; tooth < 8; tooth++) part.at({ roll: (tooth / 8) * Math.PI * 2 }, () => slab(part, [-0.03, 0.12, -0.05], [0.03, 0.22, 0.03], 0, slabLook(RUST)));
    barrel(part, [0, 0, -0.05], [0, 0, 0.03], [[0, 0.15, of('rust')], [1, 0.15, of('rust')]], { sides: 10, end: of('rustLight'), start: of('rustDeep') });
  });
});

interface SpireLook {
  readonly wall: Finish;
  readonly trim: Finish;
  readonly glass: Neon;
  readonly dark: Hue;
  readonly dim: number;
  readonly neon: Neon;
  readonly floors: Pair;
  readonly lived?: number;
  readonly sign: (b: ModelBuilder, panel: Panel) => void;
}

const DIMMED: Partial<Record<Neon, Neon>> = { amber: 'dimWarm', warm: 'dimWarm', cyan: 'dimCyan', green: 'dimGreen', violet: 'dimViolet', pink: 'dimPink' };

const spire = ({ wall, trim, glass, dark, dim, neon, floors: [low, high], lived = Infinity, sign }: SpireLook): PropDesign => prop((b, moving) => {
  const dice = diceOf(dim * 100 + 3);
  plinth(b, 1.48, 0.16);
  const levels = storeys(b, 0.16, 2.9, 1 + low + high);
  const [waist, neck] = [0.16 + 2.9 * (1 + low), 0.16 + 2.9 * (1 + low + high)];
  const crown = neck + 2;
  for (const [half, from, to] of [[1.3, 0.16, waist], [1.02, waist, neck], [0.68, neck, crown]] as const) {
    hull(b, [ringAt(0, from, 0, half, 0.16), ringAt(0, to, 0, half, 0.16)], byFacing(wall), [null, wall.top]);
    hull(b, [ringAt(0, to - 0.2, 0, half + 0.05, 0.18), ringAt(0, to + 0.06, 0, half + 0.05, 0.18)], byFacing(trim), [trim.under, trim.top]);
  }
  levels.forEach((level, floorAt) => {
    const half = floorAt <= low ? 1.3 : 1.02;
    const wide = (half - 0.2) * 2;
    SIDES.forEach((side, index) => {
      const face = facing(side, 0, half);
      if (floorAt === 0) {
        if (index === 0) return;
        patch(b, face, [0, 1.7], [wide, 0.9], of('glass'), LIFT);
        louvresLine(b, bolted(b, face, [0, 0.72], [0.9, 0.86], 0.05, 0.02, DARK));
      } else for (const way of [-1, 1]) {
        const [awake, scene, pane0] = [floorAt < lived && dice(0, 1) > dim, dice(0, 1), slide(face, (way * wide) / 4, level + 1.5)];
        const [across, tall] = [wide / 2 - 0.08, 1.5];
        patch(b, pane0, [0, 0], [across, tall], awake ? lit(dice(0, 1) < 0.25 ? glass : (DIMMED[glass] ?? glass)) : of(dark), LIFT);
        if (awake && scene < 0.3) occupant(b, pane0, dice(-0.14, 0.14), -tall / 2);
        else if (scene < 0.62) for (let slat = 0; slat < 5; slat++) patch(b, pane0, [0, tall / 2 - 0.06 - slat * 0.13], [across, 0.05], of('graphiteDeep'), LIFT * 2);
        patch(b, pane0, [0, -0.36], [across, 0.045], wall.side, LIFT * 3);
      }
      for (const x of [-1, 0, 1]) patch(b, face, [x * (wide / 2 + 0.02), level + 1.45], [0.09, 2.6], wall.side, LIFT * 4);
      if (floorAt > 0) bolted(b, face, [0, level + 0.04], [wide + 0.1, 0.2], 0.05, 0.02, trim);
    });
  });
  const lobby = south(0, 0.16, 1.3);
  const [wide, tall] = doorway(b, 1.7, 2.34);
  patch(b, lobby, [0, tall / 2], [wide, tall], lit('dimWarm'), LIFT * 5);
  glint(b, lobby, [0, tall - 0.06], [wide, 0.1], 'warm', LIFT * 6);
  for (const x of [-0.85, -0.42, 0, 0.42, 0.85]) patch(b, lobby, [x, tall / 2], [0.06, tall], of('graphite'), LIFT * 6);
  patch(b, lobby, [0, 1.96], [wide, 0.05], of('graphite'), LIFT * 6);
  for (const x of [-0.07, 0.07]) patch(b, lobby, [x, 1.05], [0.035, 0.5], of('steelLight'), LIFT * 7);
  occupant(b, slide(lobby, 0.63, 0), 0, 0.62, LIFT * 6);
  slab(b, [-1.0, 2.6, 1.26], [1.0, 2.74, 1.62], 0.02, slabLook(trim));
  patch(b, under(0, 2.6, 1.46), [0, 0], [1.7, 0.1], lit('cold'), LIFT);
  for (const panel of [south(0, crown - 1.0, 0.68), north(0, crown - 1.0, -0.68)]) {
    plate(b, panel, [0, 0], [1.04, 1.04], 0.12, of('glass'), LIFT * 3);
    sign(b, slide(panel, 0, 0, LIFT * 4));
  }
  hull(b, [ringAt(0, crown, 0, 0.5), ringAt(0, crown + 0.5, 0, 0.32)], byFacing(DARK), [null, of('graphiteLight')]);
  aerial(b, [0, crown + 0.5, 0], 1.3, neon, 3);
  patch(b, facing(SIDES[2], waist / 2 + 0.1, 1.3), [0, 0], [0.3, waist - 0.7], of('graphiteDeep'), LIFT * 5);
  moving([0, waist - 0.8, -1.3], (part, time, seed) => {
    part.position.y -= (((time * 0.07 + seed * 0.31) % 1) + 1) % 1 * (waist - 1.5);
  }, (part) => patch(part, north(0, 0, 0), [0, 0], [0.22, 0.6], lit(glass), LIFT * 6));
  moving([0, crown + 1.8, 0], blink(1.4), (part) => beacon(part, [0, 0, 0], 'red', 0.08));
});

const emblem = (neon: Neon) => (b: ModelBuilder, panel: Panel): void => mark(b, panel, 'directorate', { size: 0.66, weight: 0.14, lift: LIFT }, lit(neon));
const letters = (text: string, neon: Neon) => (b: ModelBuilder, panel: Panel): void => script(b, panel, text, { size: fitted(text, 0.8, 0.5), weight: 0.09, lift: LIFT }, lit(neon));

const bellTower = prop((b, moving) => {
  plinth(b, 0.96, 0.18);
  lattice(b, { foot: 0.82, head: 0.4, base: 0.18, top: 7.6, bays: 6, leg: 0.07, tone: 'graphiteLight', brace: 'steel' });
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) cuboid(b, [x * 0.82, 0.18, z * 0.82], [0.26, 0.2, 0.26], 0, DARK);
  slab(b, [-0.6, 5.2, -0.6], [0.6, 5.32, 0.6], 0, slabLook(DARK));
  slab(b, [-0.54, 7.56, -0.54], [0.54, 7.7, 0.54], 0.02, slabLook(AMBER));
  hull(b, [ringAt(0, 7.7, 0, 0.5), ringAt(0, 8.0, 0, 0.16)], byFacing(SOFT), [null, of('steel')]);
  pipe(b, [[0, 8.0, 0], [0, 8.86, 0]], { radius: [0.04, 0.014], sides: 4, paint: of('steelLight') });
  const board = bolted(b, south(0, 2.2, 0.76), [0, 0], [0.9, 1.1], 0.06, 0.03, DARK);
  mark(b, board, 'wave', { y: 0.22, size: 0.34, weight: 0.07, lift: LIFT }, lit('amber'));
  for (const y of [-0.1, -0.2, -0.3]) patch(b, board, [0, y], [0.62 - Math.abs(y + 0.2), 0.05], of('ink'), LIFT);
  patch(b, board, [0.12, -0.42], [0.3, 0.05], of('scarlet'), LIFT);
  moving([0, 6.9, 0], (part, time, seed, used) => { part.rotation.x = Math.sin(time * (used ? 5 : 0.9) + seed) * (used ? 0.22 : 0.04); }, (part) => {
    pipe(part, [[0, 0.7, 0], [0, 0.1, 0]], { radius: 0.05, sides: 5, paint: of('steelLight') });
    slab(part, [-0.2, 0, -0.08], [0.2, 0.14, 0.08], 0, slabLook(STEEL));
    hoop(part, south(0, -0.62, -0.09), [0.42, 0.62], 0.18, 12, { face: of('ochre'), outer: of('straw'), inner: lit('amber'), back: of('ochre') });
    pipe(part, [[0, 0.0, 0], [0, -0.7, 0]], { radius: 0.03, sides: 4, paint: of('steel') });
    hull(part, [ringAt(0, -0.86, 0, 0.05), ringAt(0, -0.72, 0, 0.12), ringAt(0, -0.58, 0, 0.05)], byFacing(STEEL), [of('graphiteLight'), of('steelLight')]);
  });
  cable(b, [0.3, 5.2, 0.3], [0.7, 0.6, 0.86], 0.1, 0.024, of('straw'), 6);
  moving([0, 8.84, 0], blink(1.3), (part) => beacon(part, [0, 0, 0], 'amber', 0.05));
});

const bellRope = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.62, 0.1, 0.5], 0.02, GREY);
  slab(b, [-0.09, 0.1, -0.16], [0.09, 1.7, 0.02], 0.015, slabLook(STEEL));
  slab(b, [-0.09, 1.6, -0.16], [0.09, 1.74, 0.34], 0, slabLook(DARK));
  const board = bolted(b, south(0, 1.34, 0.02), [0, 0], [0.46, 0.3], 0.03, 0.015, DARK);
  script(b, board, 'COHORT', { size: fitted('COHORT', 0.36, 0.11), lift: LIFT }, of('ochre'));
  for (const way of [-1, 1]) slab(b, [-0.02 + way * 0.0, 0.84 + way * 0.1 - 0.02, 0.02], [0.02, 0.84 + way * 0.1 + 0.02, 0.16], 0, of('steelLight'));
  for (const [y, reach] of [[0.8, 0.13], [0.84, 0.15], [0.88, 0.14]] as const) hoop(b, south(0, y, 0.08 + (reach - 0.13)), [reach - 0.035, reach], 0.035, 9, { face: of('straw'), outer: of('strawDeep'), inner: of('strawDeep') });
  pipe(b, curve([[0.02, 0.7, 0.12], [0.16, 0.4, 0.2], [0.1, 0.12, 0.24], [-0.14, 0.13, 0.2]], 2), { radius: 0.028, sides: 4, paint: of('straw'), caps: of('scarlet') });
  moving([0, 1.62, 0.28], sway('x', 0.05, 1.2), (part) => {
    pipe(part, [[0, 0, 0], [0.01, -0.5, 0.0], [0, -0.92, 0.02]], { radius: 0.028, sides: 4, paint: of('straw') });
    barrel(part, [0, -0.96, 0.02], [0, -0.72, 0.02], [[0, 0.045, of('scarlet')], [1, 0.045, of('scarlet')]], { sides: 6, start: of('scarletDeep'), end: of('scarletLight') });
  });
});

const glassBell = prop((b, moving) => {
  hull(b, [ringAt(0, 0, 0, 0.94, 0.4), ringAt(0, 0.22, 0, 0.9, 0.4), ringAt(0, 0.4, 0, 0.66, 0.3)], byFacing(OBSIDIAN), [null, of('graphiteDeep')]);
  hoop(b, floor(0, 0.4, 0), [0.42, 0.5], LIFT, 12, { face: lit('violet') });
  for (let arm = 0; arm < 3; arm++) b.at({ yaw: (arm / 3) * Math.PI * 2 }, () => {
    const spine = curve([[0, 0.3, 0.74], [0, 2.4, 0.92], [0, 4.8, 0.7], [0, 6.4, 0.12]], 3);
    const rings = spine.map(([x, y, z], step): Row => {
      const half = 0.17 - (step / (spine.length - 1)) * 0.11;
      return [[x - half, y, z - half * 0.8], [x + half, y, z - half * 0.8], [x + half * 0.5, y, z + half], [x - half * 0.5, y, z + half]];
    });
    hull(b, rings, (out) => of(out[1] > 0.3 || out[0] > 0.5 ? 'shardLight' : out[2] < -0.3 ? 'shardDeep' : 'shard'), [null, of('shardLight')]);
    pipe(b, spine.slice(0, -2).map(([x, y, z], step): Point => [x, y, z - (0.17 - (step / spine.length) * 0.11) * 0.84]), { radius: 0.02, sides: 3, paint: lit('violet') });
  });
  hull(b, [ringAt(0, 5.9, 0, 0.1), ringAt(0, 6.4, 0, 0.26), ringAt(0, 7.5, 0, 0.1), ringAt(0, 8.2, 0, 0.012)], byFacing(SHARD), [of('shardDeep'), null]);
  moving([0, 5.86, 0], (part, time, seed, used) => { part.rotation.x = Math.sin(time * 0.8 + seed) * (used ? 0.14 : 0.05); }, (part) => {
    pipe(part, [[0, 0.1, 0], [0, -1.6, 0]], { radius: 0.026, sides: 4, paint: of('shardLight') });
    const glass = pane('plumLight', 0.55);
    hull(part, [ringAt(0, -3.4, 0, 0.62), ringAt(0, -3.24, 0, 0.56), ringAt(0, -2.3, 0, 0.4), ringAt(0, -1.72, 0, 0.24), ringAt(0, -1.56, 0, 0.08)], () => glass, [null, of('shardLight')]);
    hoop(part, floor(0, -3.42, 0), [0.52, 0.63], 0.06, 8, { face: lit('violet'), outer: lit('violet'), inner: lit('violet'), back: lit('violet') }, [0.0625, 1.0625]);
    hull(part, [ringAt(0, -3.3, 0, 0.03), ringAt(0, -3.0, 0, 0.13), ringAt(0, -2.6, 0, 0.03)], () => lit('cold'));
  });
});

interface TowerLook {
  readonly face: Hue;
  readonly bright: Hue;
  readonly bands: readonly [Paint, Paint];
  readonly lip: Paint;
  readonly mist: Hue;
}

const coolingStack = ({ face, bright, bands, lip, mist }: TowerLook): PropDesign => prop((b, moving, variant) => {
  const tall = variant % 3 === 1 ? 5.4 : 6;
  const profile = ([[0, 1.42], [0.2, 1.24], [0.42, 1.06], [0.64, 0.97], [0.8, 0.99], [0.9, 1.03], [1, 1.09]] as const).map(([share, half]) => [0.6 + share * (tall - 0.6), half] as const);
  const ring = (y: number, half: number): Row => Array.from({ length: 14 }, (_, side): Point => [Math.cos((side / 14) * Math.PI * 2) * half, y, Math.sin((side / 14) * Math.PI * 2) * half]);
  slab(b, [-1.4, 0, -1.4], [1.4, 0.1, 1.4], 0.03, slabLook(GREY));
  barrel(b, [0, 0.1, 0], [0, 0.62, 0], [[0, 1.12, of('graphiteDeep')], [1, 1.12, of('graphiteDeep')]], { sides: 12 });
  for (let strut = 0; strut < 14; strut++) {
    const [near, far] = [(strut / 14) * Math.PI * 2, ((strut + 1) / 14) * Math.PI * 2];
    pipe(b, [[Math.cos(near) * 1.42, 0.62, Math.sin(near) * 1.42], [Math.cos((near + far) / 2) * 1.4, 0.08, Math.sin((near + far) / 2) * 1.4], [Math.cos(far) * 1.42, 0.62, Math.sin(far) * 1.42]], { radius: 0.045, sides: 3, paint: of('enamelDark') });
  }
  hull(b, profile.map(([y, half]) => ring(y, half)), (out, band) => (band === 4 ? bands[0] : band === 5 ? bands[1] : of(out[0] > 0.24 ? bright : face)));
  hull(b, [...profile].reverse().slice(0, 3).map(([y, half]) => ring(y, half - 0.1)), () => of('graphiteDeep'), [null, null]);
  hoop(b, floor(0, tall - 0.04, 0), [0.97, 1.12], 0.08, 14, { face: lip, outer: lip, inner: of('graphiteDeep') });
  disc(b, floor(0, tall - 0.6, 0), 0.94, 12, of('graphiteDeep'));
  const door = bolted(b, south(0, 0.5, 1.3), [0, 0], [0.44, 0.8], 0.16, 0.03, DARK);
  glint(b, door, [0.12, 0], [0.05, 0.12], 'green');
  for (const [x, z, phase] of [[0, 0, 0], [0.34, 0.2, 0.33], [-0.3, -0.24, 0.66]] as const) moving([x, tall, z], rise(2.6, 0.09, phase), (part) => {
    const cloud = pane(mist, 0.34);
    hull(part, [ringAt(0, -0.5, 0, 0.5), ringAt(0, 0, 0, 0.86), ringAt(0, 0.5, 0, 0.8), ringAt(0, 0.86, 0, 0.36)], () => cloud, [cloud, cloud]);
  });
});

const grainSilo = prop((b, moving, variant) => {
  plinth(b, 1.46, 0.16);
  const paints: readonly Hue[] = ['enamelLight', 'straw', 'leafLight', 'ochre', 'tealLight', 'cream', 'leafDeep', 'leafDeep'];
  const turnings = paints.flatMap((hue, band): Turning[] => [[band / 8 + 0.0005, 1.2, of(hue)], [(band + 1) / 8, 1.2, of(hue)]]);
  barrel(b, [0, 0.16, 0], [0, 5.2, 0], turnings, { sides: 14, flat: true });
  for (let band = 1; band < 8; band++) barrel(b, [0, 0.16 + band * 0.63 - 0.03, 0], [0, 0.16 + band * 0.63 + 0.03, 0], [[0, 1.23, of('steel')], [1, 1.23, of('steel')]], { sides: 14, start: of('graphiteLight'), end: of('steelLight'), flat: true });
  barrel(b, [0, 5.2, 0], [0, 6.1, 0], [[0, 1.28, of('steel')], [0.08, 1.28, of('steel')], [0.5, 0.9, of('steelLight')], [0.9, 0.34, of('steelLight')], [1, 0.3, of('graphiteLight')]], { sides: 14, start: of('graphite'), end: of('graphite'), flat: true });
  const board = bolted(b, south(0, 3.4, 1.18), [0, 0], [1.36, 0.8], 0.1, 0.04, DARK);
  script(b, board, variant % 2 ? 'QUOTA' : 'CO-OP', { y: 0.1, size: 0.3, weight: 0.065, lift: LIFT }, of(variant % 2 ? 'hazard' : 'leafLight'));
  patch(b, board, [0, -0.24], [1.1, 0.06], of('ink'), LIFT);
  const hatch = bolted(b, south(-0.1, 1.42, 1.12), [0, 0], [1.1, 2.5], 0.2, 0.04, DARK);
  const leaf = bolted(b, hatch, [0, -0.06], doorway(b, 0.92, 2.3), 0.03, 0.02, STEEL);
  louvresLine(b, slide(leaf, 0, 0.6));
  patch(b, leaf, [0.32, -0.1], [0.06, 0.3], of('hazard'), LIFT);
  ladder(b, 1.2, 0.2, 5.3, 0.86);
  run(b, [[-1.3, 0.2, -0.3], [-1.3, 6.2, -0.3], [-0.2, 6.5, -0.06], [0, 6.1, 0]], 0.11, 'steelLight', 'graphiteLight');
  cuboid(b, [-1.2, 0.16, -0.3], [0.44, 0.7, 0.5], 0.03, AMBER);
  moving([0.5, 5.86, 0.5], blink(1.5), (part) => beacon(part, [0, 0, 0], variant % 2 ? 'amber' : 'green', 0.07));
});

const louvresLine = (b: ModelBuilder, panel: Panel): void => {
  for (const y of [-0.22, -0.06, 0.1, 0.26]) patch(b, panel, [0, y], [0.4, 0.05], of('graphiteDeep'), LIFT);
};

const divingBell = prop((b, moving) => {
  plinth(b, 0.96, 0.14);
  plate(b, floor(0, 0.14, 0), [0, 0], [1.3, 1.3], 0.2, of('tealDeep'));
  for (const z of [-0.78, 0.78]) for (const x of [-1, 1]) pipe(b, [[x * 0.84, 0.14, z], [x * 0.12, 4.9, z]], { radius: 0.08, sides: 4, paint: of('hazard') });
  for (const z of [-0.78, 0.78]) slab(b, [-0.5, 2.4, z - 0.05], [0.5, 2.52, z + 0.05], 0, slabLook(DARK));
  slab(b, [-0.16, 4.86, -0.92], [0.16, 5.1, 0.92], 0.02, slabLook(AMBER));
  moving([0, 4.86, 0], both(drift('y', 0.14, 0.4), sway('z', 0.02, 0.7)), (part) => {
    for (const x of [-0.08, 0.08]) pipe(part, [[x, 0, 0], [x, -1.9, 0]], { radius: 0.022, sides: 3, paint: of('rubber') });
    barrel(part, [0, -3.7, 0], [0, -1.9, 0], [[0, 0.76, of('graphiteLight')], [0.1, 0.76, of('steel')], [0.16, 0.7, of('steelLight')], [0.6, 0.6, of('steelLight')], [0.86, 0.36, of('steelLight')], [1, 0.16, of('graphiteLight')]], { sides: 12, start: of('graphiteDeep'), end: of('graphite'), flat: true });
    for (let side = 0; side < 4; side++) part.at({ yaw: (side / 4) * Math.PI * 2 }, () => {
      const port = panelAt([0, -2.9, 0.63], [0, 0.18, 1]);
      disc(part, port, 0.2, 10, lit('cyan'), 0.02);
      hoop(part, port, [0.18, 0.27], 0.06, 10, { face: of('ochre'), outer: of('hazardDeep'), inner: of('hazardDeep') });
    });
  });
  moving([0, 5.1, 0], blink(1.4), (part) => beacon(part, [0, 0, 0], 'red', 0.06));
});

const lampHead = (moving: Moving, y: number, neon: Neon, rate = 0.8): void => moving([0, y, 0], spin(rate), (part) => {
  cuboid(part, [0, 0, 0], [0.5, 0.5, 0.5], 0.05, DARK);
  for (const [panel, way] of [[south(0, 0.25, 0.25), 1], [north(0, 0.25, -0.25), -1]] as const) {
    disc(part, panel, 0.2, 10, lit(neon), LIFT);
    hoop(part, panel, [0.19, 0.24], 0.06, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
    const beam = pane(neon === 'violet' ? 'plumLight' : 'ink', 0.09);
    hull(part, [0.32, 3.2].map((z, index): Row => ringAt(0, 0, 0, index ? 0.62 : 0.17).map(([x, , v]): Point => [x, 0.25 + v, z * way])), () => beam);
  }
});

const lighthouse = prop((b, moving, variant) => {
  plinth(b, 1.46, 0.18);
  const ring = (y: number, half: number): Row => ringAt(0, y, 0, half, half * 0.5);
  const [gallery, floorAt] = [6.3, storeys(b, 0.2, 3, 2)[1]!];
  const at = (y: number): number => 1.02 - (y / gallery) * 0.34;
  hull(b, [ring(0.18, 1.16), ring(0.5, 1.08)], byFacing(DARK), [null, of('graphiteLight')]);
  const levels = [0.5, 2.8, 3.24, 4.7, 5.14, gallery];
  hull(b, levels.map((y) => ring(y, at(y))), (out, band) => (band % 2 ? of('hazard') : of(out[0] > 0.5 ? 'enamelLight' : out[0] < -0.5 ? 'enamelDeep' : 'enamel')));
  const porch = bolted(b, south(0, 1.46, 0.8), [0, 0], [1.14, 2.56], 0.38, 0.05, DARK);
  const door = bolted(b, porch, [0, -0.06], doorway(b, 0.92, 2.3), 0.03, 0.02, SOFT);
  patch(b, door, [0, 0.62], [0.5, 0.5], lit('dimWarm'), LIFT);
  patch(b, door, [0.32, -0.1], [0.06, 0.3], of('hazard'), LIFT);
  mark(b, south(0, 5.72, at(5.72) + 0.03), 'directorate', { size: 0.5, weight: 0.1, lift: LIFT }, of('graphite'));
  for (const side of SIDES) {
    const sill = floorAt + 0.72;
    const frame = bolted(b, facing(side, sill, at(sill + 0.5) - 0.02), [0, 0], [0.56, 1.0], 0.12, 0.03, DARK);
    patch(b, frame, [0, 0], [0.42, 0.86], lit('warm'), LIFT);
    patch(b, frame, [0, 0.05], [0.42, 0.05], of('graphite'), LIFT * 2);
  }
  hull(b, [ring(gallery - 0.12, 0.7), ring(gallery + 0.08, 1.28), ring(gallery + 0.22, 1.28)], byFacing(DARK), [null, of('graphiteLight')]);
  const deck = gallery + 0.22;
  for (let post = 0; post < 8; post++) {
    const angle = (post / 8) * Math.PI * 2 + 0.39;
    slab(b, [Math.cos(angle) * 1.2 - 0.02, deck, Math.sin(angle) * 1.2 - 0.02], [Math.cos(angle) * 1.2 + 0.02, deck + 0.95, Math.sin(angle) * 1.2 + 0.02], 0, of('hazard'));
  }
  for (const y of [deck + 0.5, deck + 0.95]) hoop(b, floor(0, y, 0), [1.17, 1.23], 0.04, 12, { face: of('hazard'), outer: of('hazardDeep'), inner: of('hazardDeep') });
  hull(b, [ring(deck, 0.7), ring(deck + 0.5, 0.7)], byFacing(STEEL), [null, of('steelLight')]);
  hull(b, [ring(deck + 0.5, 0.64), ring(deck + 2.2, 0.64)], () => pane('tint', 0.22));
  cuboid(b, [0, deck + 0.5, 0], [0.3, 0.6, 0.3], 0.03, SOFT);
  lampHead(moving, deck + 1.1, 'cold', variant % 2 ? 0.7 : -0.7);
  for (let post = 0; post < 8; post++) {
    const angle = (post / 8) * Math.PI * 2 + 0.39;
    slab(b, [Math.cos(angle) * 0.68 - 0.03, deck + 0.46, Math.sin(angle) * 0.68 - 0.03], [Math.cos(angle) * 0.68 + 0.03, deck + 2.24, Math.sin(angle) * 0.68 + 0.03], 0, of('graphite'));
  }
  hull(b, [ring(deck + 2.2, 0.84), ring(deck + 2.32, 0.84), ring(deck + 2.8, 0.2)], byFacing(AMBER), [of('graphiteDeep'), of('steel')]);
  pipe(b, [[0, deck + 2.74, 0], [0, deck + 3.3, 0]], { radius: 0.03, sides: 4, paint: of('steelLight') });
  moving([0, deck + 3.26, 0], blink(2), (part) => beacon(part, [0, 0, 0], 'red', 0.05));
});

const pilgrimBeacon = prop((b, moving, variant) => {
  const dice = diceOf(variant * 5 + 9);
  hull(b, lump(dice, [0, 0, 0], [1.4, 0.5, 1.4], 10, [[0, 1], [1, 0.8]], 0.08), byFacing(OBSIDIAN), [null, of('obsidianLight')]);
  for (const [y, size, tall, look, lean] of [[0.42, 0.98, 1.0, SHARD, 0.05], [1.3, 0.84, 0.9, OBSIDIAN, -0.06], [2.08, 0.72, 0.9, SHARD, 0.04], [2.86, 0.58, 0.8, OBSIDIAN, -0.03], [3.54, 0.48, 0.74, SHARD, 0.02]] as const) hull(b, lump(dice, [lean, y, -lean], [size, tall, size], 7, [[0, 0.9], [0.5, 1], [1, 0.84]], 0.08), byFacing(look), [look.under, look.top]);
  for (let shard = 0; shard < 6; shard++) {
    const angle = (shard / 6) * Math.PI * 2 + 0.3;
    spike(b, dice, [Math.cos(angle) * 1.12, 0.1, Math.sin(angle) * 1.12], 0.17, dice(1.1, 2), [Math.cos(angle) * 0.16, Math.sin(angle) * 0.16], (out) => of(out[0] > 0.2 ? 'shardLight' : 'shard'));
  }
  for (let candle = 0; candle < 7; candle++) {
    const angle = candle * 0.9 + 0.1;
    barrel(b, [Math.cos(angle) * 1.02, 0.4, Math.sin(angle) * 1.02], [Math.cos(angle) * 1.02, 0.56, Math.sin(angle) * 1.02], [[0, 0.05, of('cream')], [1, 0.045, of('cream')]], { sides: 5, end: lit('violet') });
  }
  hull(b, [ringAt(0.02, 4.22, 0, 0.34), ringAt(0.02, 4.46, 0, 0.56), ringAt(0.02, 4.6, 0, 0.58)], byFacing(OBSIDIAN), [null, lit('violet')]);
  for (const [x, z, reach, rate] of [[0, 0, 1, 1], [0.2, 0.14, 0.66, 1.6], [-0.18, 0.12, 0.76, 1.3], [0.02, -0.2, 0.6, 1.8]] as const) moving([x + 0.02, 4.58, z], flicker(rate), (part) => {
    const [half, high] = [0.26 * (0.4 + reach * 0.6), 1.5 * reach];
    hull(part, [ringAt(0, 0, 0, half * 0.8), ringAt(0, high * 0.26, 0, half), ringAt(half * 0.1, high * 0.62, 0, half * 0.58), ringAt(half * 0.24, high, 0, 0.012)], (_out, band) => lit((['cold', 'violet', 'dimViolet'] as const)[band]!));
  });
  for (let ribbonAt = 0; ribbonAt < 4; ribbonAt++) {
    const angle = ribbonAt * 1.57 + 0.5;
    moving([Math.cos(angle) * 0.8, 1.9, Math.sin(angle) * 0.8], sway('z', 0.1, 1.3, ribbonAt), (part) => {
      for (const panel of [panelAt([0, 0, 0], [Math.cos(angle), 0, Math.sin(angle)]), panelAt([0, 0, 0], [-Math.cos(angle), 0, -Math.sin(angle)])]) decal(part, panel, [[-0.05, 0], [-0.03, -0.7], [0.04, -0.62], [0.05, 0]], of(ribbonAt % 2 ? 'cream' : 'plumLight'), LIFT);
    });
  }
});

const scavengerLight = prop((b, moving, variant) => {
  const dice = diceOf(variant * 3 + 2);
  slab(b, [-1.4, 0, -1.4], [1.4, 0.12, 1.4], 0, slabLook(RUST));
  lattice(b, { foot: 1.1, head: 0.6, base: 0.12, top: 5.4, bays: 4, leg: 0.09, tone: 'rustLight', brace: 'steel' });
  const looks = [TEAL, BLUE, ENAMEL, RUST, PLUM];
  for (let sheet = 0; sheet < 9; sheet++) {
    const side = SIDES[sheet % 4]!;
    const y = 0.7 + (sheet % 5) * 0.86;
    const reach = 1.1 - ((y - 0.12) / 5.28) * 0.5 + 0.09;
    const [wide, high] = [dice(0.6, 0.95), dice(0.6, 0.9)];
    const panel = slide(facing(side, y, reach), dice(-0.16, 0.16), 0);
    const face = bolted(b, panel, [0, 0], [wide, high], 0.05, 0, pick(dice, looks));
    for (const x of [-1, 1]) disc(b, slide(face, x * (wide / 2 - 0.08), high / 2 - 0.08), 0.03, 5, of('steelLight'), LIFT);
    if (sheet % 3 === 0) hatchTape(b, face, [0, 0], [wide - 0.1, 0.14]);
  }
  slab(b, [-0.86, 5.4, -0.86], [0.86, 5.52, 0.86], 0, slabLook(DARK));
  for (const side of SIDES) {
    slab(b, [side[0] * 0.8 - (side[0] ? 0.02 : 0.8), 6.42, side[1] * 0.8 - (side[1] ? 0.02 : 0.8)], [side[0] * 0.8 + (side[0] ? 0.02 : 0.8), 6.47, side[1] * 0.8 + (side[1] ? 0.02 : 0.8)], 0, of('ochre'));
    slab(b, [side[0] * 0.8 + side[1] * 0.8 - 0.025, 5.52, side[1] * 0.8 - side[0] * 0.8 - 0.025], [side[0] * 0.8 + side[1] * 0.8 + 0.025, 6.46, side[1] * 0.8 - side[0] * 0.8 + 0.025], 0, of('ochre'));
  }
  slab(b, [-0.12, 5.52, -0.12], [0.12, 6.7, 0.12], 0, slabLook(STEEL));
  moving([0, 6.7, 0], spin(0.5), (part) => {
    slab(part, [-0.6, 0, -0.1], [0.6, 0.12, 0.1], 0, slabLook(RUST));
    for (const [x, tilt, neon] of [[-0.42, 0.2, 'warm'], [0, 0.05, 'amber'], [0.42, 0.24, 'warm']] as const) part.at({ x, y: 0.34, pitch: tilt }, () => barrel(part, [0, 0, -0.2], [0, 0, 0.2], [[0, 0.1, of('graphite')], [0.6, 0.19, of('steel')], [1, 0.22, of('steelLight')]], { sides: 9, start: of('graphiteDeep'), end: lit(neon) }));
    const beam = pane('straw', 0.1);
    hull(part, [0.24, 3].map((z, index): Row => ringAt(0, 0, 0, index ? 0.7 : 0.18).map(([x, , v]): Point => [x, 0.34 + v - (index ? 0.3 : 0), z])), () => beam);
  });
  pipe(b, [[-0.6, 5.5, -0.6], [-0.6, 7.9, -0.6]], { radius: [0.04, 0.02], sides: 4, paint: of('ochre') });
  moving([-0.6, 7.7, -0.6], sway('y', 0.3, 1.6), (part) => {
    for (const way of [1, -1] as const) decal(part, panelAt([0, 0, 0], [0, 0, way]), ([[0, 0.16], [0, -0.2], [0.5, -0.1], [0.36, 0.0], [0.5, 0.12]] as const).map(([x, y]): Pair => [x * way, y]), of(way > 0 ? 'scarlet' : 'scarletDeep'), 0);
  });
});

const NEEDLE_SIDES = 9;

const spiral = (b: ModelBuilder, radius: (y: number) => number, levels: readonly number[], from: number, to: number, turns: number, start: number, thick: number): void => {
  const steps = Math.round(turns * NEEDLE_SIDES);
  const skinAt = (y: number): number => {
    const above = Math.max(1, levels.findIndex((level) => level >= y));
    const [low, high] = [levels[above - 1]!, levels[above]!];
    return radius(low) + ((radius(high) - radius(low)) * (y - low)) / (high - low);
  };
  pipe(b, Array.from({ length: steps + 1 }, (_, step): Point => {
    const y = from + ((to - from) * step) / steps;
    const angle = ((start + step + 0.5) / NEEDLE_SIDES) * Math.PI * 2;
    return [Math.cos(angle) * skinAt(y), y, Math.sin(angle) * skinAt(y)];
  }), { radius: thick, sides: 3, paint: lit('cyan') });
};

const pillar = (radius: (y: number) => number, levels: readonly number[], sides = NEEDLE_SIDES): Row[] => levels.map((y) => Array.from({ length: sides }, (_, side): Point => {
  const angle = ((side + 0.5) / sides) * Math.PI * 2;
  return [Math.cos(angle) * radius(y), y, Math.sin(angle) * radius(y)];
}));

const NIGHT = (out: Point): Paint => of(out[0] > 0.5 ? 'obsidianLight' : out[2] > 0.6 ? 'shardDeep' : 'obsidian');

const precursorNeedle = prop((b, moving) => {
  const radius = (y: number): number => 0.09 + 1.0 * Math.max(0, 1 - y / 9.4) ** 0.85;
  hull(b, [ringAt(0, 0, 0, 1.36, 0.5), ringAt(0, 0.2, 0, 1.3, 0.5)], byFacing(OBSIDIAN), [null, of('obsidian')]);
  hoop(b, floor(0, 0.2, 0), [1.12, 1.2], LIFT, 12, { face: lit('dimCyan') });
  const levels = [0.2, 1.2, 2.6, 4.2, 6, 7.8, 9.4];
  hull(b, pillar(radius, levels), NIGHT, [null, of('obsidianLight')]);
  for (const start of [0, 3, 6]) spiral(b, radius, levels, 0.3, 9.3, 1.34, start, 0.034);
  hull(b, pillar((y) => (y > 9.8 ? 0.02 : 0.1), [9.3, 9.8, 10.1], 6), () => lit('cold'));
  moving([0, 9.4, 0], blink(0.6, 0, -0.5), (part) => {
    for (const y of [-0.1, 0.26]) hoop(part, floor(0, y, 0), [0.2, 0.27], 0.05, 10, { face: lit('cyan'), outer: lit('cyan'), inner: lit('cyan'), back: lit('cyan') });
  });
});

export const SPINDLE: { readonly height: number; readonly crown: number; readonly tip: number; readonly collars: readonly number[]; readonly collarHeight: number; radius(y: number): number } = {
  height: 30,
  crown: 27.5,
  tip: 29.5,
  collars: [6, 12, 18, 24],
  collarHeight: 0.19,
  radius: (y) => 0.15 + 0.5 * (1 - Math.min(1, Math.max(0, (y - 0.25) / 27.25))) ** 2,
};

const spindleNeedle = prop((b, moving) => {
  hull(b, [ringAt(0, 0, 0, 0.75, 0.3), ringAt(0, 0.16, 0, 0.72, 0.3)], byFacing(OBSIDIAN), [null, of('obsidian')]);
  hoop(b, floor(0, 0.16, 0), [0.67, 0.71], LIFT, 12, { face: lit('dimCyan') });
  const { crown, tip, height, collars, collarHeight, radius } = SPINDLE;
  const levels = [0.16, 1, 2.4, 4.2, 6.6, 9.6, 13, 17, 21, 24.5, crown];
  hull(b, pillar(radius, levels), NIGHT, [null, of('obsidianLight')]);
  for (const start of [0, 3, 6]) spiral(b, radius, levels, 0.3, crown - 0.2, 3, start, 0.024);
  for (const y of collars) {
    hull(b, pillar(() => radius(y) + 0.075, [y - 0.07, y, y + collarHeight, y + collarHeight + 0.07]), (_out, band) => (band === 1 ? lit('cyan') : of('graphite')), [of('graphite'), of('graphiteLight')]);
  }
  hull(b, pillar(() => 0.24, [crown - 0.12, crown]), () => of('graphite'), [of('graphite'), of('graphiteLight')]);
  hull(b, pillar((y) => (y > tip ? 0.012 : 0.1), [crown, tip, height], 6), () => lit('cold'));
  moving([0, crown + 0.4, 0], blink(0.6, 0, -0.5), (part) => {
    for (const y of [0, 0.75]) hoop(part, floor(0, y, 0), [0.24, 0.3], 0.06, 10, { face: lit('cyan'), outer: lit('cyan'), inner: lit('cyan'), back: lit('cyan') });
  });
});

const precursorPylon = prop((b, moving, variant) => {
  const bend = (y: number): number => Math.sin(y * 1.24 + variant * 0.6) * 0.15 * Math.min(1, y / 1.9);
  hull(b, [ringAt(0, 0, 0, 0.26), ringAt(0, 0.1, 0, 0.22), ringAt(bend(0.4), 0.4, 0, 0.13)], byFacing(OBSIDIAN), [null, of('obsidianLight')]);
  const path = Array.from({ length: 9 }, (_, step): Point => [bend(0.3 + step * 0.325), 0.3 + step * 0.325, 0]);
  pipe(b, path, { radius: path.map((_, step) => 0.12 - step * 0.004), sides: 6, paint: (segment) => of(segment % 2 ? 'obsidian' : 'obsidianLight') });
  const top = bend(2.9);
  for (const way of [-1, 1]) {
    pipe(b, [[top, 2.88, 0], [top + way * 0.2, 3.02, 0], [top + way * 0.2, 3.62, 0]], { radius: [0.08, 0.07, 0.045], sides: 5, paint: of('obsidianLight') });
    hull(b, [ringAt(top + way * 0.2, 3.6, 0, 0.05), ringAt(top + way * 0.2, 3.76, 0, 0.012)], () => lit('cyan'));
  }
  for (let ring = 0; ring < 5; ring++) moving([bend(0.64 + ring * 0.5), 0.64 + ring * 0.5, 0], blink(2.2, -ring * 0.9), (part) => hoop(part, floor(0, 0, 0), [0.12, 0.18], 0.04, 8, { face: lit('cyan'), outer: lit('cyan'), inner: null, back: lit('dimCyan') }));
});

const tuningFork = prop((b, moving) => {
  slab(b, [-0.4, 0, -0.34], [0.4, 0.1, 0.34], 0, slabLook(DARK));
  cuboid(b, [0, 0.1, -0.02], [0.62, 0.52, 0.46], 0.04, ENAMEL);
  hatchTape(b, south(0, 0.2, 0.21), [0, 0], [0.5, 0.09]);
  screen(b, south(-0.1, 0.42, 0.21), [0.3, 0.2], 'cyan', 5);
  glint(b, south(0.2, 0.42, 0.21), [0, 0.04], [0.08, 0.05], 'amber');
  patch(b, south(0.2, 0.42, 0.21), [0, -0.05], [0.08, 0.05], of('graphite'), LIFT);
  mark(b, east(0.31, 0.4, -0.02), 'directorate', { size: 0.2, weight: 0.045, lift: LIFT }, of('graphite'));
  barrel(b, [0, 0.62, -0.02], [0, 0.84, -0.02], [[0, 0.12, of('graphite')], [0.5, 0.06, of('steel')], [1, 0.05, of('steelLight')]], { sides: 7 });
  moving([0, 0.84, -0.02], (part, time, seed, used) => { part.position.x += Math.sin(time * 60 + seed) * (used ? 0.012 : 0.003); }, (part) => {
    pipe(part, curve([[-0.16, 0.86, 0], [-0.16, 0.2, 0], [0, 0.02, 0], [0.16, 0.2, 0], [0.16, 0.86, 0]], 3), { radius: 0.042, sides: 5, paint: of('steelLight'), caps: of('ink') });
    for (const x of [-0.16, 0.16]) glint(part, south(x, 0.8, 0.045), [0, 0], [0.03, 0.1], 'cyan');
  });
  cable(b, [-0.3, 0.3, -0.24], [-0.44, 0.03, 0.1], 0.02, 0.02, of('rubber'), 4);
});

const brokenPylon = prop((b, moving) => {
  slab(b, [-0.5, 0, -0.5], [0.5, 0.14, 0.5], 0.02, slabLook(GREY));
  const spine = curve([[0, 0.1, 0], [0.04, 2.2, 0], [0.3, 4.2, 0.06], [1.3, 5.3, 0.16], [2.2, 4.7, 0.24]], 3);
  const reach = (step: number): number => 0.42 - (step / (spine.length - 1)) * 0.28;
  const corner = (step: number, x: number, z: number): Point => {
    const [at, next] = [spine[step]!, spine[Math.min(spine.length - 1, step + 1)]!];
    const prior = spine[Math.max(0, step - 1)]!;
    const angle = Math.atan2(next[0] - prior[0], next[1] - prior[1]);
    const half = reach(step);
    return [at[0] + Math.cos(angle) * x * half, at[1] - Math.sin(angle) * x * half, at[2] + z * half];
  };
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) pipe(b, spine.map((_, step) => corner(step, x, z)), { radius: 0.05, sides: 4, paint: of(z > 0 ? 'steelLight' : 'steel'), caps: of('graphite') });
  for (let step = 0; step < spine.length - 1; step++) for (const z of [1, -1]) {
    pipe(b, [corner(step, step % 2 ? 1 : -1, z), corner(step + 1, step % 2 ? -1 : 1, z)], { radius: 0.024, sides: 3, paint: of('graphiteLight') });
    if (z > 0) pipe(b, [corner(step, 1, step % 2 ? 1 : -1), corner(step + 1, 1, step % 2 ? -1 : 1)], { radius: 0.024, sides: 3, paint: of('graphiteLight') });
  }
  for (const [step, long] of [[7, 0.9], [10, 0.7]] as const) {
    const at = spine[step]!;
    for (const z of [-1, 1]) {
      pipe(b, [[at[0], at[1], at[2]], [at[0] + 0.1, at[1] - 0.1, at[2] + z * long]], { radius: 0.045, sides: 4, paint: of('steel') });
      barrel(b, [at[0] + 0.1, at[1] - 0.5, at[2] + z * long], [at[0] + 0.1, at[1] - 0.12, at[2] + z * long], [[0, 0.07, of('tealLight')], [0.3, 0.1, of('teal')], [0.5, 0.06, of('tealLight')], [0.8, 0.1, of('teal')], [1, 0.05, of('steel')]], { sides: 6, start: of('teal') });
      pipe(b, curve([[at[0] + 0.1, at[1] - 0.5, at[2] + z * long], [at[0] + 0.4, at[1] * 0.36, at[2] + z * (long + 0.1)], [at[0] + 0.2 + z * 0.3, 0.3, at[2] + z * (long + 0.3)]], 3), { radius: 0.02, sides: 3, paint: of('rubber') });
    }
  }
  const board = bolted(b, south(0, 1.3, 0.42), [0, 0], [0.44, 0.5], 0.03, 0.02, AMBER);
  mark(b, slide(board, 0, -0.1), 'bolt', { size: 0.34, weight: 0.07, lift: LIFT }, of('graphiteDeep'));
  moving([2.2, 4.62, 0.24], blink(6, 0, 0.5), (part) => hull(part, [ringAt(0, -0.07, 0, 0.01), ringAt(0, 0, 0, 0.07), ringAt(0, 0.07, 0, 0.01)], () => lit('cold')));
});

export const MONUMENTS = {
  clockTower, tideGauge, headframe, shipFunnel, tideBell, chimney, furnaceStack, nullChimney, magnetCrane, beachedHull, meridianBow, lifeboatHull, gantryCrane, glassLens, windpump, splitGearbox,
  directorateSpire: spire({ wall: ENAMEL, trim: AMBER, glass: 'warm', dark: 'glass', dim: 0.08, neon: 'red', floors: [2, 1], sign: emblem('cyan') }),
  aurelianSpire: spire({ wall: PLUM, trim: GILT, glass: 'amber', dark: 'plumDeep', dim: 0.12, neon: 'amber', floors: [2, 2], sign: letters('AC', 'pink') }),
  dataSpire: spire({ wall: DARK, trim: STEEL, glass: 'cyan', dark: 'glass', dim: 0.34, neon: 'cyan', floors: [2, 1], sign: letters('DATA', 'cyan') }),
  heightsSpire: spire({ wall: STEEL, trim: CRIMSON, glass: 'dimWarm', dark: 'glass', dim: 0.4, neon: 'red', floors: [1, 1], lived: 2, sign: letters('LET', 'dimWarm') }),
  bellTower, bellRope, glassBell,
  coolingTower: coolingStack({ face: 'enamel', bright: 'enamelLight', bands: [of('scarlet'), of('ink')], lip: of('scarletDeep'), mist: 'ink' }),
  coolantTower: coolingStack({ face: 'obsidian', bright: 'obsidianLight', bands: [of('shard'), of('shardLight')], lip: lit('cyan'), mist: 'tint' }),
  grainSilo, divingBell, lighthouse, pilgrimBeacon, scavengerLight, precursorNeedle, spindleNeedle, precursorPylon, tuningFork, brokenPylon,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
