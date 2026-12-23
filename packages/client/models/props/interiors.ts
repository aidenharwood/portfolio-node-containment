import type { WorldObjectModel } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, slabLook, type Outline, type Panel } from '../kit/hardware.ts';
import { AMBER, bolted, cable, cross, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, ringAt, run, screen, skin, slide, SOFT, south, STEEL, TEAL, west, type Neon, type Pair } from '../kit/scenery.ts';
import { mark, script } from '../kit/signage.ts';
import { blink, both, diceOf, drift, flicker, prop, spin, sway, type PropDesign } from './kit.ts';
import { beacon, lattice, readout, rungs, tank } from './parts.ts';

const RACK_LAMPS: readonly Neon[] = ['cyan', 'green', 'amber', 'cold'];

const serverRack = prop((b, moving, variant) => {
  const dice = diceOf(variant * 29 + 3);
  cuboid(b, [0, 0, 0], [0.92, 0.1, 0.84], 0.02, DARK);
  slab(b, [-0.44, 0.1, -0.4], [0.44, 2.05, 0.3], 0.03, slabLook(DARK));
  const face = south(0, 1.08, 0.3);
  const bay = bolted(b, face, [0, 0], [0.78, 1.82], 0.03, 0.01, SOFT);
  for (let unit = 0; unit < 9; unit++) {
    const y = 0.8 - unit * 0.2;
    const blade = bolted(b, bay, [0, y], [0.68, 0.16], 0.03, 0.01, unit === variant % 9 ? GREY : DARK);
    louvres(b, blade, [0.12, 0], [0.32, 0.1], 2, of('graphiteLight'), LIFT);
    const neon = RACK_LAMPS[Math.floor(dice(0, RACK_LAMPS.length))]!;
    for (let lamp = 0; lamp < 3; lamp++) if (dice(0, 1) < 0.72) glint(b, blade, [-0.29 + lamp * 0.06, 0.02], [0.035, 0.035], neon, LIFT);
  }
  for (const side of [east(0.44, 1.1, -0.05), west(-0.44, 1.1, -0.05)]) louvres(b, side, [0, 0.5], [0.44, 0.6], 5, of('graphiteDeep'), LIFT);
  cuboid(b, [0, 2.05, -0.08], [0.7, 0.08, 0.5], 0.02, STEEL);
  for (const x of [-0.24, -0.08, 0.1, 0.26]) cable(b, [x, 2.12, -0.12], [x * 1.3, 2.62, -0.36], 0.04, 0.026, of(x < 0 ? 'rubber' : 'plum'), 4);
  moving([-0.23, 1.08 + 0.8 - (variant % 5) * 0.2, 0.4], blink(4.2, variant), (part) => glint(part, south(0, 0.02, 0), [0, 0], [0.05, 0.05], 'pink'));
  moving([-0.17, 1.08 + 0.2 - (variant % 3) * 0.2, 0.4], blink(6.4, variant * 2), (part) => glint(part, south(0, 0.02, 0), [0, 0], [0.05, 0.05], 'cold'));
});

function dish(b: ModelBuilder, [x, y, z]: Point, radius: number, yaw: number, pitch: number, neon: Neon): void {
  b.at({ x, y, z, yaw }, () => {
    pipe(b, [[0, 0, -0.3], [0, 0, -0.06]], { radius: 0.05, sides: 5, paint: of('graphiteLight') });
    b.at({ pitch }, () => {
      const front = south(0, 0, 0);
      hull(b, [
        Array.from({ length: 10 }, (_, step): Point => [Math.cos((step / 10) * Math.PI * 2) * radius, Math.sin((step / 10) * Math.PI * 2) * radius, radius * 0.34]),
        Array.from({ length: 10 }, (_, step): Point => [Math.cos((step / 10) * Math.PI * 2) * radius * 0.34, Math.sin((step / 10) * Math.PI * 2) * radius * 0.34, -radius * 0.1]),
      ].reverse(), byFacing(GREY), [of('graphiteLight'), of('enamelDark')]);
      hoop(b, { ...front, centre: [0, 0, radius * 0.3] }, [radius * 0.92, radius * 1.02], 0.04, 10, { face: of('steelLight'), outer: of('steel') });
      disc(b, { ...front, centre: [0, 0, radius * 0.34] }, radius * 0.6, 10, of('enamelDeep'), LIFT);
      pipe(b, [[radius * 0.5, -radius * 0.5, radius * 0.24], [0, 0, radius * 0.9]], { radius: 0.022, sides: 3, paint: of('steelLight') });
      pipe(b, [[-radius * 0.5, -radius * 0.5, radius * 0.24], [0, 0, radius * 0.9]], { radius: 0.022, sides: 3, paint: of('steelLight') });
      cuboid(b, [0, -0.05, radius * 0.88], [0.1, 0.1, 0.1], 0.02, DARK);
      glint(b, south(0, 0, radius * 0.88 + 0.05), [0, 0], [0.05, 0.05], neon);
    });
  });
}

const uplinkMast = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [1.86, 0.3, 1.86], 0.08, DARK);
  hatchTape(b, south(0, 0.16, 0.93), [0, 0], [1.5, 0.12]);
  hatchTape(b, east(0.93, 0.16, 0), [0, 0], [1.5, 0.12]);
  lattice(b, { foot: 0.68, head: 0.2, base: 0.3, top: 6.6, bays: 6, leg: 0.055, tone: 'crimson', brace: 'steelLight' });
  cuboid(b, [0, 6.56, 0], [0.62, 0.12, 0.62], 0.03, SOFT);
  pipe(b, [[0, 6.6, 0], [0, 8.4, 0]], { radius: [0.06, 0.018], sides: 5, paint: of('steelLight') });
  for (const [y, reach] of [[7.1, 0.42], [7.5, 0.32], [7.86, 0.22]] as const) slab(b, [-reach, y, -0.016], [reach, y + 0.034, 0.016], 0, of('steelLight'));
  dish(b, [0.52, 3.5, 0.44], 0.62, 0.7, -0.12, 'cyan');
  dish(b, [-0.42, 4.7, 0.36], 0.44, -0.8, -0.2, 'pink');
  dish(b, [0.18, 5.6, -0.42], 0.36, 2.7, -0.1, 'amber');
  cuboid(b, [-0.5, 0.3, 0.5], [0.52, 0.86, 0.4], 0.04, GREY);
  readout(b, south(-0.5, 0.84, 0.7), [0, 0], [0.3, 0.2], 'cyan', 5);
  run(b, [[-0.5, 1.1, 0.46], [-0.42, 1.9, 0.4], [-0.3, 3.2, 0.3]], 0.05, 'graphiteLight', 'steelLight');
  rungs(b, 0, -0.62, [0.3, 3.2]);
  moving([0, 8.4, 0], blink(0.9), (part) => beacon(part, [0, 0, 0], 'red', 0.07));
  moving([0, 6.72, 0.3], blink(0.9, 0.5), (part) => beacon(part, [0, 0, 0], 'red', 0.045));
});

const waterTank = prop((b, _moving, variant) => {
  tank(b, [0, 0, 0], 0.86, 2.7, variant % 2 ? 'teal' : 'crimson', 'enamelDeep');
  const front = south(0, 1.5, 0.83);
  mark(b, slide(front, 0, 0, 0.02), 'mcorp', { size: 0.5, weight: 0.09, lift: LIFT * 2 }, of('ink'));
  hoop(b, floor(0, 2.7, 0), [0.3, 0.42], 0.08, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
  disc(b, floor(0, 2.7, 0), 0.3, 8, of('graphite'), LIFT);
  run(b, [[0.62, 0.62, 0.36], [0.94, 0.5, 0.36], [0.94, 0.02, 0.36]], 0.07, 'steel', 'graphiteLight');
  rungs(b, -0.5, 0.72, [0.1, 2.6]);
  cuboid(b, [0.62, 0, -0.62], [0.36, 0.6, 0.3], 0.03, SOFT);
  glint(b, south(0.62, 0.42, -0.47), [0, 0], [0.2, 0.05], 'cyan');
});

const traumaDesk = prop((b, moving) => {
  slab(b, [-0.98, 0, -0.34], [0.98, 0.1, 0.34], 0, slabLook(DARK));
  moulded(b, [[-0.96, 0.1], [0.96, 0.1], [0.96, 0.86], [0.84, 0.98], [-0.84, 0.98], [-0.96, 0.86]], -0.36, 0.3, 0.04, ENAMEL);
  const front = south(0, 0.52, 0.3);
  for (const x of [-0.56, 0.56]) bolted(b, front, [x, 0], [0.66, 0.56], 0.04, 0.02, TEAL);
  cross(b, slide(front, 0, 0.02), [0, 0], 0.36, lit('green'), LIFT);
  glint(b, front, [0, 0.4], [1.6, 0.04], 'green');
  slab(b, [-1.0, 0.98, -0.42], [1.0, 1.05, 0.4], 0.02, { front: of('enamelLight'), back: of('enamelDeep'), side: of('enamelDark'), top: of('enamel'), bottom: of('graphite') });
  b.at({ x: 0.5, y: 1.05, z: -0.08, yaw: 0.22 }, () => {
    cuboid(b, [0, 0, 0], [0.2, 0.06, 0.16], 0.01, DARK);
    pipe(b, [[0, 0.04, 0], [0, 0.22, 0]], { radius: 0.03, sides: 5, paint: of('steel') });
    slab(b, [-0.28, 0.18, -0.03], [0.28, 0.56, 0.03], 0.02, slabLook(DARK));
    screen(b, south(0, 0.37, 0.03), [0.48, 0.3], 'green', 6);
    outlined(b, north(0, 0.37, -0.03), [0, 0], [0.4, 0.24], 0.04, 0.02, of('graphiteLight'));
  });
  for (const [x, hue] of [[-0.7, 'crimson'], [-0.54, 'tealLight'], [-0.38, 'enamelLight']] as const) barrel(b, [x, 1.05, -0.1], [x, 1.24, -0.1], [[0, 0.055, of(hue)], [0.74, 0.055, of(hue)], [0.8, 0.03, of('ink')], [1, 0.03, of('ink')]], { sides: 6, end: of('ink') });
  cuboid(b, [-0.06, 1.05, 0.12], [0.34, 0.05, 0.24], 0.015, STEEL);
  moving([0, 1.62, -0.24], sway('z', 0.05, 0.8), (part) => {
    pipe(part, [[0, 0.44, 0], [0, 0.1, 0]], { radius: 0.014, sides: 3, paint: of('steelLight') });
    part.lined(of('steel'), () => hull(part, [ringAt(0, -0.16, 0, 0.1, 0.03, 0.6), ringAt(0, 0.1, 0, 0.1, 0.03, 0.6)], () => pane('tint', 0.42), [pane('tint', 0.42), of('steelLight')]));
    hull(part, [ringAt(0, -0.14, 0, 0.08, 0.024, 0.56), ringAt(0, -0.02, 0, 0.08, 0.024, 0.56)], () => lit('red'), [lit('red'), lit('red')]);
  });
  pipe(b, [[-0.3, 1.05, -0.3], [-0.3, 2.06, -0.3], [0.02, 2.06, -0.26]], { radius: 0.022, sides: 4, paint: of('steelLight') });
});

const rigCounter = prop((b, moving) => {
  slab(b, [-0.98, 0, -0.34], [0.98, 0.1, 0.34], 0, slabLook(DARK));
  slab(b, [-0.96, 0.1, -0.38], [0.96, 0.84, 0.34], 0.03, slabLook(SOFT));
  const front = south(0, 0.47, 0.34);
  for (const x of [-0.64, 0, 0.64]) {
    const drawer = bolted(b, front, [x, 0], [0.56, 0.58], 0.04, 0.02, x === 0 ? AMBER : DARK);
    slab(b, [x - 0.12, 0.62, 0.38], [x + 0.12, 0.65, 0.42], 0, of('steelLight'));
    if (x === 0) script(b, slide(drawer, 0, -0.05), 'BO', { size: 0.2, lift: LIFT }, of('graphiteDeep'));
  }
  slab(b, [-1.0, 0.84, -0.44], [1.0, 0.92, 0.42], 0.02, { front: of('hazard'), back: of('graphite'), side: of('hazardDeep'), top: skin('grating', 'steelLight', 1), bottom: of('graphiteDeep') });
  b.at({ x: -0.6, y: 0.92, z: -0.04, yaw: 0.3 }, () => {
    cuboid(b, [0, 0, 0], [0.34, 0.1, 0.3], 0.02, DARK);
    pipe(b, [[0, 0.1, 0], [0.02, 0.34, 0.02], [0.2, 0.52, 0.06], [0.34, 0.44, 0.12]], { radius: [0.05, 0.045, 0.04, 0.03], sides: 5, paint: of('steelLight') });
    for (const side of [-1, 1]) pipe(b, [[0.34, 0.44, 0.12], [0.42, 0.36, 0.12 + side * 0.06], [0.44, 0.28, 0.12 + side * 0.03]], { radius: 0.016, sides: 3, paint: of('hazard') });
    disc(b, south(0.02, 0.34, 0.07), 0.05, 6, lit('orange'), LIFT);
  });
  for (const [x, z, hue] of [[0.12, 0.1, 'crimson'], [0.3, -0.12, 'blueLight'], [0.5, 0.12, 'steelLight']] as const) {
    slab(b, [x - 0.12, 0.92, z - 0.03], [x + 0.08, 0.95, z + 0.03], 0, of('steel'));
    slab(b, [x + 0.04, 0.92, z - 0.05], [x + 0.13, 0.98, z + 0.05], 0.01, of(hue));
  }
  readout(b, panelAt([0.76, 1.12, -0.18], [-0.2, 0.4, 1]), [0, 0], [0.28, 0.2], 'orange', 3);
  cuboid(b, [0.76, 0.92, -0.24], [0.1, 0.18, 0.08], 0.01, DARK);
  moving([0.2, 2.1, -0.3], sway('x', 0.06, 0.6), (part) => {
    cable(part, [0, 0.3, 0], [0, 0, 0], 0, 0.014, of('steelLight'), 2);
    cuboid(part, [0, -0.1, 0], [0.16, 0.12, 0.14], 0.03, AMBER);
    pipe(part, [[0, -0.1, 0], [0.02, -0.38, 0.03], [0, -0.66, 0]], { radius: [0.06, 0.05, 0.034], sides: 6, paint: of('steel') });
    for (const x of [-0.03, 0, 0.03]) pipe(part, [[x, -0.66, 0], [x * 1.3, -0.82, 0.02]], { radius: 0.012, sides: 3, paint: of('steelLight') });
    glint(part, south(0.02, -0.36, 0.05), [0, 0], [0.05, 0.12], 'orange');
  });
});

const COAT: readonly (readonly [number, number])[] = [[-0.1, 0.34], [0.1, 0.34], [0.34, 0.2], [0.42, -0.06], [0.32, -0.1], [0.22, 0.06], [0.24, -0.4], [-0.24, -0.4], [-0.22, 0.06], [-0.32, -0.1], [-0.42, -0.06], [-0.34, 0.2]];

const bigDrum = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [1.92, 0.22, 1.8], 0.06, DARK);
  hatchTape(b, south(0, 0.11, 0.9), [0, 0], [1.6, 0.12]);
  moulded(b, chamfered([0, 1.24], [1.84, 2.04], 0.3), -0.84, 0.62, 0.07, TEAL);
  const face = south(0, 1.16, 0.62);
  hoop(b, face, [0.66, 0.82], 0.14, 14, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  disc(b, face, 0.66, 14, of('graphiteDeep'), LIFT);
  for (let hole = 0; hole < 10; hole++) disc(b, slide(face, Math.cos(hole * 0.63) * 0.52, Math.sin(hole * 0.63) * 0.52), 0.035, 5, of('graphite'), LIFT * 2);
  disc(b, face, 0.66, 14, pane('tint', 0.22), 0.13);
  outlined(b, slide(face, -0.18, 0.24, 0.13), [0, 0], [0.42, 0.18], 0.08, 0.024, of('sheen'), LIFT);
  cuboid(b, [0.74, 1.06, 0.72], [0.12, 0.24, 0.1], 0.02, STEEL);
  script(b, south(0, 2.08, 0.62), 'WASH', { size: 0.22, lift: LIFT }, lit('pink'));
  readout(b, panelAt([-0.62, 2.06, 0.64], [0, 0.1, 1]), [0, 0], [0.24, 0.12], 'cyan', 2);
  run(b, [[0.7, 2.2, -0.4], [0.7, 2.5, -0.4], [0.2, 2.5, -0.6], [0.2, 2.8, -0.7]], 0.09, 'steel', 'graphiteLight');
  run(b, [[-0.6, 2.2, -0.5], [-0.6, 2.7, -0.6]], 0.07, 'crimson', 'steelLight');
  glint(b, south(0, 0.26, 0.63), [0, 0], [1.4, 0.04], 'cyan');
  moving([0, 1.16, 0.66], spin(1.5, 'z'), (part) => {
    const panel: Panel = south(0, 0, 0);
    decal(part, panel, COAT, of('plumLight'), LIFT);
    decal(part, panel, [[-0.05, 0.34], [0.05, 0.34], [0.02, -0.4], [-0.02, -0.4]], of('plumDeep'), LIFT * 2);
    for (const [x, y] of [[0.36, -0.36], [-0.4, 0.3], [-0.3, -0.42]] as const) disc(part, slide(panel, x, y), 0.06, 6, pane('ink', 0.5), LIFT * 2);
  });
  moving([0.62, 2.06, 0.68], blink(2.6), (part) => glint(part, south(0, 0, 0), [0, 0], [0.12, 0.06], 'red'));
});

const BERTHS: readonly (readonly [number, Neon])[] = [[0.62, 'warm'], [1.72, 'cyan']];

const capsuleBunk = prop((b, moving, variant) => {
  cuboid(b, [0, 0, -0.02], [1.96, 0.12, 0.92], 0.03, DARK);
  slab(b, [-0.98, 0.12, -0.48], [0.98, 2.3, -0.42], 0, slabLook(DARK));
  for (const side of [-1, 1]) slab(b, [side * 0.94 - 0.04, 0.12, -0.44], [side * 0.94 + 0.04, 2.3, 0.4], 0.015, slabLook(variant % 2 ? PLUM : TEAL));
  for (const y of [0.12, 1.2, 2.24]) slab(b, [-0.92, y, -0.44], [0.92, y + 0.08, 0.4], 0, slabLook(SOFT));
  for (const [order, [middle, neon]] of BERTHS.entries()) {
    const low = middle - 0.42;
    slab(b, [-0.86, low, -0.4], [0.86, low + 0.14, 0.3], 0.03, slabLook(ENAMEL));
    slab(b, [-0.2 + order * 0.1, low + 0.12, -0.4], [0.86, low + 0.2, 0.31], 0.03, slabLook(order === variant % 2 ? AMBER : PLUM));
    b.at({ x: -0.6, y: low + 0.13, z: -0.06, yaw: 0.2 }, () => slab(b, [-0.16, 0, -0.2], [0.16, 0.1, 0.2], 0.03, slabLook({ face: of('ink'), top: of('ink'), under: of('enamelDeep'), side: of('enamel') })));
    glint(b, south(0.2, middle + 0.4, -0.4), [0, 0], [1.1, 0.04], neon);
    screen(b, south(0.5, middle + 0.16, -0.41), [0.34, 0.22], neon === 'warm' ? 'amber' : 'cyan', variant + order);
    const rim = south(0, middle + 0.02, 0.4);
    for (const [x, y] of [[-0.9, 0.46], [0.9, 0.46]] as const) decal(b, rim, x < 0 ? [[x, y - 0.24], [x + 0.24, y], [x, y]] : [[x, y - 0.24], [x, y], [x - 0.24, y]], of('graphiteLight'), 0);
    script(b, slide(rim, 0.72, -0.44), `${variant * 2 + order + 1}`, { size: 0.09, lift: LIFT }, of('ink'));
  }
  rungs(b, -0.7, 0.44, [0.12, 1.5], 'hazard');
  moving([0.42, 1.72, 0.36], sway('y', 0.05, 0.5, variant), (part) => {
    for (let fold = 0; fold < 5; fold++) slab(part, [0.06 + fold * 0.09, -0.4, fold % 2 ? 0.02 : -0.02], [0.15 + fold * 0.09, 0.42, fold % 2 ? 0.04 : 0], 0, of(fold % 2 ? 'plum' : 'plumLight'));
  });
});

const turnstile = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.94, 0.08, 0.94], 0.02, DARK);
  for (const x of [-0.36, 0.36]) {
    slab(b, [x - 0.1, 0.08, -0.42], [x + 0.1, 1.0, 0.42], 0.05, slabLook(ENAMEL));
    slab(b, [x - 0.11, 1.0, -0.44], [x + 0.11, 1.06, 0.44], 0.02, slabLook(DARK));
    glint(b, floor(x, 1.06, 0.26), [0, 0], [0.12, 0.16], x < 0 ? 'red' : 'cyan');
    glint(b, south(x, 0.3, 0.42), [0, 0], [0.04, 0.34], x < 0 ? 'red' : 'cyan');
  }
  hatchTape(b, floor(0, 0.08, 0), [0, 0], [0.48, 0.12]);
  moving([-0.25, 0.62, 0], sway('y', 0.03, 1.1), (part) => {
    slab(part, [0, -0.36, -0.02], [0.24, 0.32, 0.02], 0, pane('tint', 0.46));
    slab(part, [0, 0.3, -0.024], [0.24, 0.34, 0.024], 0, lit('red'));
  });
  moving([0.25, 0.62, 0], sway('y', 0.03, 1.1, 1), (part) => {
    slab(part, [-0.24, -0.36, -0.02], [0, 0.32, 0.02], 0, pane('tint', 0.46));
    slab(part, [-0.24, 0.3, -0.024], [0, 0.34, 0.024], 0, lit('red'));
  });
});

const boiler = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [1.9, 0.18, 1.8], 0.05, DARK);
  barrel(b, [-0.86, 1.0, -0.1], [0.72, 1.0, -0.1], [[0, 0.6, of('rustDeep')], [0.06, 0.74, of('rust')], [0.3, 0.74, of('rust')], [0.33, 0.78, of('steelLight')], [0.38, 0.78, of('steelLight')], [0.41, 0.74, of('rust')], [0.94, 0.74, of('rust')], [1, 0.6, of('rustLight')]], { sides: 12, start: of('rustDeep'), end: of('rustLight') });
  for (const x of [-0.52, 0.4]) cuboid(b, [x, 0.18, -0.1], [0.2, 0.3, 1.2], 0.03, STEEL);
  const door = panelAt([-0.1, 0.96, 0.66], [0, 0, 1]);
  const hatch = bolted(b, door, [0, 0], [0.56, 0.5], 0.08, 0.03, DARK);
  for (let bar = 0; bar < 4; bar++) patch(b, hatch, [(bar - 1.5) * 0.1, 0], [0.05, 0.28], lit(bar % 2 ? 'orange' : 'amber'), LIFT);
  run(b, [[0.5, 1.6, -0.1], [0.5, 2.3, -0.1], [0.1, 2.3, -0.4], [0.1, 2.76, -0.5]], 0.11, 'steel', 'graphiteLight');
  run(b, [[-0.6, 1.68, -0.2], [-0.6, 2.1, -0.2], [-0.84, 2.1, 0.3], [-0.84, 0.9, 0.5]], 0.06, 'hazard', 'steelLight');
  hoop(b, south(0.42, 1.34, 0.6), [0.1, 0.16], 0.06, 8, { face: of('steelLight'), outer: of('steel') });
  disc(b, south(0.42, 1.34, 0.6), 0.1, 8, of('cream'), LIFT);
  moving([0.42, 1.34, 0.64], sway('z', 0.6, 0.9), (part) => patch(part, south(0, 0, 0), [0, 0.04], [0.02, 0.09], of('crimson'), LIFT));
  moving([-0.1, 0.96, 0.76], flicker(0.8), (part) => patch(part, south(0, 0, 0), [0, -0.05], [0.36, 0.12], lit('orange'), LIFT));
});

const pigeonLoft = prop((b, moving, variant) => {
  cuboid(b, [0, 0, 0], [1.86, 0.1, 0.84], 0.03, DARK);
  for (const x of [-0.86, 0, 0.86]) for (const z of [-0.34, 0.34]) slab(b, [x - 0.03, 0.1, z - 0.03], [x + 0.03, 1.8, z + 0.03], 0, of('steel'));
  slab(b, [-0.96, 1.8, -0.46], [0.96, 1.9, 0.46], 0.02, { front: of('hazardDeep'), side: of('hazardDeep'), back: of('graphite'), top: skin('corrugated', 'steelLight', 1), bottom: of('graphiteDeep') });
  slab(b, [-0.88, 0.1, -0.4], [0.88, 1.8, -0.36], 0, slabLook(SOFT));
  for (const y of [0.72, 1.28]) slab(b, [-0.86, y, -0.36], [0.86, y + 0.05, 0.3], 0, slabLook(GREY));
  for (let bar = 0; bar <= 12; bar++) {
    const x = -0.84 + bar * 0.14;
    if (bar === 5 || bar === 6) continue;
    pipe(b, [[x, 0.1, 0.36], [x, 1.8, 0.36]], { radius: 0.011, sides: 3, paint: of('steelLight') });
  }
  for (const [x, y] of [[-0.62, 0.77], [0.5, 0.77], [0.2, 1.33], [-0.4, 1.33]] as const) {
    hull(b, [ringAt(x, y, -0.1, 0.16), ringAt(x, y + 0.08, -0.1, 0.2)], byFacing({ face: of('bark'), top: of('barkDeep'), under: of('barkDeep'), side: of('barkDeep') }), [null, of('barkDeep')]);
  }
  script(b, south(0, 1.85, 0.46), `R${variant + 1}`, { size: 0.09, lift: LIFT }, of('graphiteDeep'));
  moving([-0.4, 1.46, -0.06], drift('y', 0.02, 2.2, variant), (part) => {
    hull(part, [ringAt(0, -0.05, 0, 0.07, 0.03, 1.5), ringAt(0, 0.05, 0.02, 0.09, 0.03, 1.4), ringAt(0, 0.12, 0.06, 0.04, 0.016)], byFacing(GREY), [of('graphite'), of('steelLight')]);
    glint(part, east(0.04, 0.12, 0.08), [0, 0], [0.02, 0.02], 'red');
  });
  pipe(b, curve([[0.9, 1.86, 0.3], [1.0, 2.2, 0.3], [0.94, 2.5, 0.3]], 3), { radius: 0.014, sides: 3, paint: of('steelLight') });
});

const EYE_FRAME: Outline = [[-1.5, 0], [-1.06, -0.36], [-0.5, -0.62], [0, -0.7], [0.5, -0.62], [1.06, -0.36], [1.5, 0], [1.06, 0.36], [0.5, 0.62], [0, 0.7], [-0.5, 0.62], [-1.06, 0.36]];

const watchingEye = prop((b, moving) => {
  slab(b, [-1.9, 0, -0.42], [1.9, 0.16, 0.42], 0.03, slabLook(DARK));
  hatchTape(b, south(0, 0.08, 0.42), [0, 0], [3.4, 0.1]);
  for (const x of [-1.2, 1.2]) {
    cuboid(b, [x, 0.16, 0], [0.18, 2.1, 0.18], 0.03, STEEL);
    pipe(b, [[x, 1.9, -0.06], [x, 0.2, -0.4]], { radius: 0.045, sides: 4, paint: of('steelLight') });
  }
  slab(b, [-1.3, 1.0, -0.06], [1.3, 1.1, 0.06], 0, slabLook(STEEL));
  const eye = south(0, 2.5, 0.1);
  hull(b, [-0.08, 0.1].map((z) => EYE_FRAME.map(([x, y]): Point => [x * 1.08, 2.5 + y * 1.14, 0.08 + z])), byFacing(DARK), [of('graphite'), of('graphiteDeep')]);
  ribbon(b, slide(eye, 0, 0, 0.1), EYE_FRAME, 0.1, lit('green'), { closed: true, lift: LIFT });
  decal(b, slide(eye, 0, 0, 0.1), EYE_FRAME.map(([x, y]): Pair => [x * 0.86, y * 0.8]), lit('night'), LIFT);
  const plaque = bolted(b, south(0, 0.66, 0.14), [0, 0], [2.7, 0.62], 0.14, 0.05, DARK);
  script(b, plaque, 'SLEEP', { size: 0.42, weight: 0.075, lift: LIFT }, lit('violet'));
  run(b, [[1.5, 0.16, -0.2], [1.5, 1.5, -0.2], [1.24, 1.9, -0.1]], 0.05, 'steel', 'graphiteLight');
  moving([0, 2.5, 0.24], both(drift('x', 0.52, 0.45), drift('x', 0.05, 1.31)), (part) => {
    disc(part, south(0, 0, 0), 0.42, 14, lit('pink'), 0);
    disc(part, south(0, 0, 0), 0.24, 10, of('graphiteDeep'), LIFT);
    disc(part, south(0.09, 0.1, 0), 0.075, 6, lit('cold'), LIFT * 2);
  });
});

export const INTERIORS = {
  serverRack, uplinkMast, waterTank, traumaDesk, rigCounter, bigDrum, capsuleBunk, turnstile, boiler, pigeonLoft, watchingEye,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
