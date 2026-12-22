import type { ModelBuilder, Point } from '../builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, type Finish } from '../hardware.ts';
import { AMBER, bolted, BLUE, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, of, outlined, pane, ringAt, run, screen, skin, slide, SOFT, south, STEEL, under, west, type Hue, type Neon } from '../scenery.ts';
import { script, mark } from '../signage.ts';
import { blink, both, flicker, onceUsed, prop, slide as drift, spin, sway, type PropDesign, type PropMotion } from './kit.ts';
import { aerial, beacon, readout } from './parts.ts';
import { doorway } from './scale.ts';

const DECK = { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: skin('grating', 'steelLight', 1), edge: of('graphiteLight') };

function station(b: ModelBuilder, trim: Hue, drawer: Neon | null): void {
  cuboid(b, [0, 0, 0], [0.98, 0.12, 0.84], 0.04, DARK);
  cuboid(b, [0, 0.12, -0.02], [0.88, 0.66, 0.7], 0.04, SOFT);
  const face = south(0, 0.46, 0.33);
  const front = bolted(b, face, [0, 0], [0.76, 0.5], 0.04, 0.02, DARK);
  patch(b, front, [0, 0.14], [0.6, 0.16], of('graphiteLight'), LIFT);
  patch(b, front, [0, 0.14], [0.26, 0.03], of('steelLight'), LIFT * 2);
  louvres(b, front, [0, -0.12], [0.6, 0.2], 3, of('graphiteLight'), LIFT);
  if (drawer) glint(b, front, [0.24, 0.04], [0.1, 0.03], drawer);
  slab(b, [-0.49, 0.78, -0.42], [0.49, 0.88, 0.44], 0.03, { front: of(trim), back: of('graphite'), side: of(trim), top: of('steel'), bottom: of('graphiteDeep'), edge: of('steelLight') });
}

export const stillwaterPress = prop((b, moving) => {
  station(b, 'graphiteLight', 'cyan');
  for (const x of [-0.36, 0.36]) cuboid(b, [x, 0.88, -0.22], [0.13, 0.86, 0.2], 0.03, STEEL);
  cuboid(b, [0, 1.62, -0.2], [0.92, 0.24, 0.42], 0.05, SOFT);
  hatchTape(b, south(0, 1.74, 0.01), [0, 0], [0.7, 0.1]);
  slab(b, [-0.26, 0.88, -0.22], [0.26, 0.95, 0.24], 0.02, { front: of('graphite'), side: of('graphite'), back: of('graphite'), top: of('graphiteDeep') });
  outlined(b, floor(0, 0.95, 0.01), [0, 0], [0.42, 0.36], 0.05, 0.03, lit('cyan'));
  slab(b, [-0.12, 0.95, -0.08], [0.12, 1.0, 0.1], 0.015, { front: of('hazard'), side: of('hazard'), top: of('hazard') });
  run(b, [[0.42, 1.0, -0.3], [0.48, 1.3, -0.34], [0.42, 1.66, -0.32]], 0.03, 'hazard');
  readout(b, panelAt([-0.36, 1.12, 0.12], [0, 0.4, 1]), [0, 0], [0.16, 0.16], 'cyan', 4);
  moving([0, 1.3, -0.02], both((part, time) => {
    part.position.y -= Math.max(0, Math.sin(time * 1.6)) ** 6 * 0.2;
  }), (part) => {
    cuboid(part, [0, 0.0, -0.12], [0.14, 0.4, 0.14], 0.01, STEEL);
    cuboid(part, [0, -0.1, 0], [0.42, 0.14, 0.38], 0.03, AMBER);
    glint(part, south(0, -0.03, 0.19), [0, 0], [0.24, 0.03], 'cyan');
  });
});

export const stillwaterSynth = prop((b, moving) => {
  station(b, 'enamelDark', 'green');
  cuboid(b, [0, 0.88, -0.2], [0.86, 0.14, 0.38], 0.03, ENAMEL);
  for (const [x, neon, hue] of [[-0.24, 'green', 'leaf'], [0.22, 'violet', 'plumLight']] as const) {
    hull(b, [ringAt(x, 1.02, -0.2, 0.13), ringAt(x, 1.3, -0.2, 0.13)], () => lit(neon), [null, lit(neon)]);
    hull(b, [ringAt(x, 1.0, -0.2, 0.16), ringAt(x, 1.62, -0.2, 0.16)], () => pane('tint', 0.24));
    hull(b, [ringAt(x, 1.62, -0.2, 0.19), ringAt(x, 1.72, -0.2, 0.19), ringAt(x, 1.78, -0.2, 0.1)], byFacing(STEEL), [of('graphiteDeep'), of('steelLight')]);
    run(b, [[x, 1.76, -0.2], [x, 1.88, -0.2], [0, 1.88, -0.2]], 0.026, hue);
  }
  barrel(b, [0, 1.92, -0.2], [0, 1.72, -0.2], [[0, 0.07, of('steel')], [1, 0.05, of('steelLight')]], { sides: 6, start: of('steelLight'), end: of('graphite') });
  pipe(b, curve([[0, 1.72, -0.18], [0.02, 1.5, 0.0], [0, 1.24, 0.14]], 3), { radius: 0.014, sides: 4, paint: of('tint') });
  const cup = floor(0, 0.88, 0.2);
  hoop(b, cup, [0.09, 0.12], 0.03, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
  disc(b, cup, 0.09, 8, lit('dimGreen'), LIFT);
  for (const x of [0.28, 0.36]) barrel(b, [x, 0.88, 0.2], [x, 1.02, 0.2], [[0, 0.026, pane('tint', 0.5)], [1, 0.026, pane('tint', 0.5)]], { sides: 6, end: of('crimson') });
  const pad = panelAt([-0.3, 0.98, 0.16], [0, 0.6, 1]);
  readout(b, pad, [0, 0], [0.18, 0.14], 'green', 2);
  moving([0, 1.2, 0.17], slideDown(0.3), (part) => {
    barrel(part, [0, 0.06, 0], [0, -0.04, 0], [[0, 0.026, of('steelLight')], [0.7, 0.026, of('steelLight')], [1, 0.006, of('steelLight')]], { sides: 6, start: of('enamel') });
    glint(part, south(0, 0.03, 0.026), [0, 0], [0.03, 0.05], 'green');
  });
});

function slideDown(reach: number): PropMotion {
  return (part, time, seed) => {
    part.position.y -= (Math.max(0, Math.sin(time * 1.2 + seed)) ** 2) * reach * 0.45;
  };
}

function oven(b: ModelBuilder, look: Finish, neon: Neon, dim: Neon): void {
  moulded(b, chamfered([0, 1.16], [0.9, 0.56], 0.1), -0.38, 0.3, 0.04, look);
  const face = south(0, 1.16, 0.3);
  const door = bolted(b, face, [0, 0], [0.7, 0.4], 0.05, 0.02, DARK);
  patch(b, door, [0, 0], [0.58, 0.28], lit(dim), LIFT);
  patch(b, door, [0, -0.06], [0.58, 0.14], lit(neon), LIFT * 2);
  for (let bar = 0; bar < 4; bar++) patch(b, door, [(bar - 1.5) * 0.16, 0], [0.045, 0.32], of('graphiteDeep'), LIFT * 3);
}

export const stillwaterOven = prop((b, moving) => {
  station(b, 'graphiteLight', 'amber');
  oven(b, STEEL, 'amber', 'dimWarm');
  for (const x of [-0.24, 0.06]) {
    hoop(b, floor(x, 1.44, -0.06), [0.09, 0.13], 0.04, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
    disc(b, floor(x, 1.44, -0.06), 0.09, 8, lit('dimWarm'), LIFT);
  }
  barrel(b, [-0.24, 1.48, -0.06], [-0.24, 1.64, -0.06], [[0, 0.13, of('graphiteLight')], [0.85, 0.14, of('graphiteLight')], [1, 0.15, of('steel')]], { sides: 8, end: of('ochre') });
  run(b, [[0.32, 1.42, -0.2], [0.32, 1.8, -0.2], [0.32, 1.86, -0.34]], 0.065, 'steel', 'graphiteLight');
  slab(b, [0.2, 0.88, 0.2], [0.42, 0.93, 0.4], 0.01, of('steelLight'));
  moving([-0.24, 1.7, -0.06], both(blink(1.1, 0, -0.6), drift('y', 0.03, 2.4)), (part) => {
    for (const [x, y] of [[-0.05, 0], [0.04, 0.07]] as const) ribbon(part, south(0, 0, 0), [[x, y], [x + 0.03, y + 0.05], [x, y + 0.1], [x + 0.03, y + 0.15]], 0.02, pane('ink', 0.4));
  });
});

export const stillwaterFurnace = prop((b, moving) => {
  station(b, 'hazardDeep', 'red');
  oven(b, GREY, 'red', 'dimPink');
  hatchTape(b, panelAt([0, 1.45, 0.0], [0, 1, 0], [0, 0, -1]), [0, 0], [0.66, 0.3]);
  hull(b, [ringAt(0.26, 1.42, -0.18, 0.15), ringAt(0.26, 1.72, -0.18, 0.13), ringAt(0.26, 1.98, -0.18, 0.09)], byFacing(DARK), [null, of('graphiteDeep')]);
  hull(b, [ringAt(0.26, 1.68, -0.18, 0.155), ringAt(0.26, 1.73, -0.18, 0.155)], () => lit('red'));
  for (let coil = 0; coil < 3; coil++) barrel(b, [-0.2, 1.5 + coil * 0.09, -0.12], [-0.2, 1.55 + coil * 0.09, -0.12], [[0, 0.17, of('rust')], [0.5, 0.19, of('rustLight')], [1, 0.17, of('rust')]], { sides: 8, start: of('rustDeep'), end: of('rustLight') });
  run(b, [[-0.42, 1.2, -0.3], [-0.46, 1.5, -0.32], [-0.36, 1.64, -0.2]], 0.034, 'hazard');
  moving([0, 1.16, 0.37], flicker(0.7), (part) => {
    decal(part, south(0, 0, 0), [[-0.22, -0.12], [0.22, -0.12], [0.16, 0.0], [0.09, -0.04], [0.02, 0.07], [-0.06, -0.02], [-0.15, 0.04]], lit('orange'), 0);
  });
});

export const stillwaterLocker = prop((b, moving, variant) => {
  cuboid(b, [0, 0, 0], [0.96, 0.12, 0.78], 0.04, DARK);
  moulded(b, chamfered([0, 1.0], [0.9, 1.78], 0.07), -0.36, 0.3, 0.03, SOFT);
  const face = south(0, 1.0, 0.3);
  for (const side of [-1, 1]) {
    const door = bolted(b, face, [side * 0.205, 0], [0.38, 1.6], 0.05, 0.03, GREY);
    louvres(b, door, [0, -0.56], [0.24, 0.24], 4, of('graphiteDeep'), LIFT);
    glint(b, door, [0, 0.32], [0.28, 0.07], 'cyan');
    script(b, slide(door, 0, 0.58), side < 0 ? 'A' : `${(variant % 8) + 1}`, { size: 0.13, lift: LIFT }, of('ink'));
    patch(b, door, [side * -0.13, -0.08], [0.035, 0.34], of('steelLight'), LIFT);
  }
  const reader = bolted(b, face, [0.2, 0.06], [0.18, 0.2], 0.1, 0.02, DARK);
  glint(b, reader, [0, 0.03], [0.11, 0.07], 'cold');
  cuboid(b, [0, 1.88, -0.03], [0.78, 0.05, 0.5], 0.015, DARK);
  hatchTape(b, west(-0.452, 0.5, -0.03), [0, 0], [0.5, 0.1]);
  moving([0.2, 1.0, 0.45], blink(2.2, variant), (part) => glint(part, south(0, 0, 0), [0, 0], [0.05, 0.03], 'green'));
});

export const stillwaterOrders = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.96, 0.14, 0.76], 0.04, DARK);
  moulded(b, [[-0.4, 0.14], [0.4, 0.14], [0.46, 0.4], [0.46, 1.74], [0.36, 1.86], [-0.36, 1.86], [-0.46, 1.74], [-0.46, 0.4]], -0.3, 0.2, 0.04, DARK);
  const face = south(0, 1.18, 0.2);
  const board = bolted(b, face, [0, 0.06], [0.76, 1.06], 0.05, 0.02, SOFT);
  patch(b, board, [0, 0], [0.68, 0.98], of('glass'), LIFT);
  script(b, slide(board, 0, 0.32), 'JOB', { size: 0.2, lift: LIFT * 2 }, lit('amber'));
  for (let row = 0; row < 4; row++) {
    patch(b, board, [-0.26, 0.1 - row * 0.14], [0.06, 0.06], lit(row === 1 ? 'red' : 'cyan'), LIFT * 2);
    patch(b, board, [0.06 - (row % 2) * 0.04, 0.115 - row * 0.14], [0.42 - (row % 2) * 0.08, 0.03], lit('cold'), LIFT * 2);
    patch(b, board, [0.0 - (row % 3) * 0.03, 0.07 - row * 0.14], [0.3 - (row % 3) * 0.06, 0.02], lit('dimCyan'), LIFT * 2);
  }
  const desk = panelAt([0, 0.66, 0.3], [0, 0.8, 1]);
  const keys = bolted(b, desk, [0, 0], [0.7, 0.3], 0.07, 0.03, STEEL);
  for (let key = 0; key < 10; key++) patch(b, keys, [-0.24 + (key % 5) * 0.08, 0.04 - Math.floor(key / 5) * 0.08], [0.055, 0.045], of('graphiteDeep'), LIFT);
  glint(b, keys, [0.24, 0], [0.09, 0.11], 'green');
  cuboid(b, [0, 1.84, 0.0], [0.84, 0.07, 0.62], 0.02, SOFT);
  patch(b, under(0, 1.84, 0.24), [0, 0], [0.6, 0.06], lit('cold'), LIFT);
  mark(b, east(0.46, 1.2, -0.05), 'directorate', { size: 0.2, weight: 0.05, lift: LIFT }, of('ink'));
  moving([-0.26, 1.2, 0.25], blink(3.3), (part) => patch(part, south(0, 0, 0), [0, -0.04], [0.07, 0.07], of('glass'), LIFT * 3));
});

function tray(b: ModelBuilder, inner: Hue): void {
  cuboid(b, [0, 0, 0], [0.96, 0.24, 0.86], 0.05, DARK);
  patch(b, floor(0, 0.24, 0), [0, 0], [0.8, 0.7], of(inner), LIFT);
  outlined(b, floor(0, 0.24, 0), [0, 0], [0.86, 0.76], 0.06, 0.05, of('steel'), LIFT * 2);
  hatchTape(b, south(0, 0.12, 0.43), [0, 0], [0.6, 0.08]);
}

export const stillwaterCulture = prop((b, moving) => {
  tray(b, 'graphiteDeep');
  for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36]] as const) cuboid(b, [x, 0.24, z], [0.07, 0.84, 0.08], 0.015, SOFT);
  slab(b, [-0.47, 1.04, -0.42], [0.47, 1.14, 0.18], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
  patch(b, under(0, 1.04, -0.1), [0, 0], [0.76, 0.34], lit('violet'), LIFT);
  glint(b, south(0, 1.09, 0.18), [0, 0], [0.76, 0.035], 'violet');
  for (let row = 0; row < 3; row++) {
    slab(b, [-0.4, 0.24, -0.27 + row * 0.24], [0.4, 0.33, -0.13 + row * 0.24], 0.02, { front: of('enamelDark'), side: of('enamelDark'), back: of('enamelDark'), top: of('leafDeep') });
    for (let plant = 0; plant < 4; plant++) {
      const [x, z] = [-0.3 + plant * 0.2, -0.2 + row * 0.24];
      const tall = 0.2 + ((plant * 5 + row * 3) % 4) * 0.045;
      for (let leaf = 0; leaf < 4; leaf++) {
        const angle = (leaf / 4) * Math.PI * 2 + plant + row;
        const [cx, cz] = [Math.cos(angle), Math.sin(angle)];
        const [base, bend, tip]: Point[] = [[x, 0.32, z], [x + cx * 0.05, 0.32 + tall * 0.7, z + cz * 0.05], [x + cx * 0.12, 0.32 + tall * 0.8, z + cz * 0.12]];
        const side = 0.03;
        for (const flip of [1, -1]) {
          const [left, right]: Point[] = [[bend![0] - cz * side, bend![1], bend![2] + cx * side], [bend![0] + cz * side, bend![1], bend![2] - cx * side]];
          if (flip === 1) b.triangle(base!, left!, right!, of('leafDeep', { flat: true })).triangle(left!, tip!, right!, of('leaf', { flat: true }));
          else b.triangle(base!, right!, left!, of('leafDeep', { flat: true })).triangle(left!, right!, tip!, of('leaf', { flat: true }));
        }
      }
      if ((plant + row) % 2 === 0) barrel(b, [x, 0.3 + tall * 0.8, z], [x, 0.38 + tall * 0.8, z], [[0, 0.03, lit('green')], [0.6, 0.034, lit('green')], [1, 0.01, lit('green')]], { sides: 5 });
    }
  }
  run(b, [[0.36, 1.0, -0.38], [0.48, 0.6, -0.4], [0.44, 0.26, -0.3]], 0.024, 'steel');
  moving([0, 0.72, -0.08], both(blink(0.8, 0, -0.75), drift('y', 0.02, 1.4)), (part) => {
    hull(part, [ringAt(0, -0.38, 0, 0.36, 0.14), ringAt(0, 0.32, 0, 0.34, 0.14)], () => pane('plumLight', 0.12));
  });
});

export const stillwaterDrone = prop((b, moving) => {
  tray(b, 'graphiteLight');
  b.at({ y: 0.42, x: -0.04, roll: 0.2, pitch: 0.12, yaw: 0.3 }, () => {
    moulded(b, chamfered([0, 0.06], [0.66, 0.34], 0.1), -0.26, 0.24, 0.05, ENAMEL);
    const face = south(0, 0.06, 0.24);
    const visor = bolted(b, face, [0, 0], [0.5, 0.18], 0.03, 0.01, DARK);
    glint(b, visor, [-0.12, 0], [0.14, 0.07], 'red');
    ribbon(b, visor, [[0.0, 0.08], [0.07, 0.02], [0.05, -0.04], [0.14, -0.09]], 0.02, of('ink'), { lift: LIFT * 2 });
    for (const [x, tilt] of [[-0.42, 0.5], [0.42, -0.2]] as const) b.at({ x, y: 0.08, roll: tilt }, () => {
      hoop(b, floor(0, 0, 0), [0.13, 0.18], 0.07, 8, { face: of('graphiteLight'), outer: of('graphite'), inner: of('graphiteDeep'), back: of('graphite') });
      for (const roll of [0.3, 1.9]) b.at({ yaw: roll }, () => slab(b, [-0.13, 0.03, -0.02], [0.13, 0.05, 0.02], 0, of('steelLight')));
    });
    decal(b, floor(0.06, 0.232, -0.02), [[-0.2, -0.1], [0.02, -0.16], [0.18, -0.02], [0.08, 0.12], [-0.12, 0.09]], of('graphiteDeep'), LIFT);
    cuboid(b, [0.04, 0.2, 0], [0.2, 0.1, 0.16], 0.02, { face: of('rust'), top: of('rustLight'), under: of('rustDeep'), side: of('rustDeep') });
    for (const [x, z] of [[-0.05, 0.02], [0.1, -0.06], [0.03, 0.08]] as const) pipe(b, [[x, 0.24, z], [x + 0.04, 0.4, z - 0.03], [x + 0.13, 0.46, z + 0.04]], { radius: 0.012, sides: 3, paint: of(x > 0.05 ? 'hazard' : 'crimson') });
  });
  slab(b, [0.2, 0.24, 0.16], [0.4, 0.29, 0.34], 0.02, { front: of('enamelDeep'), side: of('enamelDeep'), top: of('enamel') });
  pipe(b, [[-0.4, 0.27, 0.26], [-0.2, 0.27, 0.34]], { radius: 0.02, sides: 4, paint: of('steel'), caps: of('steelLight') });
  moving([0.1, 0.92, 0], blink(9, 0, 0.75), (part) => {
    for (const [x, y] of [[0, 0], [0.07, 0.05], [-0.04, 0.08]] as const) decal(part, panelAt([x, y, 0], [0.3, 0.4, 1]), [[-0.035, 0], [0, -0.012], [0.035, 0], [0, 0.012]], lit('cold'), 0);
  });
});

export const stillwaterResidue = prop((b, moving) => {
  tray(b, 'graphiteDeep');
  const crack: readonly (readonly [number, number])[] = [[-0.36, -0.2], [-0.16, -0.28], [0.0, -0.1], [0.2, -0.2], [0.34, 0.0], [0.16, 0.08], [0.22, 0.28], [-0.04, 0.16], [-0.24, 0.28], [-0.2, 0.04]];
  b.newSurface();
  for (let index = 0; index < crack.length; index++) {
    const [from, to] = [crack[index]!, crack[(index + 1) % crack.length]!];
    b.facet([[0, 0.262, 0], [from[0], 0.262, from[1]], [to[0], 0.262, to[1]]], [0, 1, 0], { ...lit('violet'), flat: true });
    b.facet([[0, 0.27, 0], [from[0] * 0.55, 0.27, from[1] * 0.55], [to[0] * 0.55, 0.27, to[1] * 0.55]], [0, 1, 0], { ...lit('pink'), flat: true });
  }
  b.newSurface();
  for (const [x, z, lean] of [[-0.3, 0.1, 0.5], [0.3, -0.08, -0.4], [0.02, 0.3, 0.2]] as const) b.at({ x, y: 0.24, z, roll: lean, yaw: lean * 2 }, () => slab(b, [-0.11, 0, -0.09], [0.11, 0.05, 0.09], 0.015, { front: of('enamelDark'), side: of('enamelDark'), back: of('enamelDark'), top: of('enamelDeep') }));
  for (let ring = 0; ring < 3; ring++) moving([0, 0.5 + ring * 0.28, 0], both(spin(0.9 - ring * 0.5), drift('y', 0.07, 1.6, ring)), (part) => {
    for (let mote = 0; mote < 6; mote++) {
      const angle = (mote / 6) * Math.PI * 2 + ring;
      const reach = 0.12 + ((mote * 7 + ring * 3) % 5) * 0.045;
      const size = 0.028 + ((mote + ring) % 3) * 0.016;
      const at: Point = [Math.cos(angle) * reach, (((mote * 5) % 7) / 7) * 0.26 - 0.1, Math.sin(angle) * reach];
      const paint = lit(mote % 2 ? 'pink' : 'violet');
      hull(part, [ringAt(at[0], at[1] - size, at[2], size * 0.4, size * 0.16), ringAt(at[0], at[1], at[2], size, size * 0.4), ringAt(at[0], at[1] + size, at[2], size * 0.4, size * 0.16)], () => paint, [paint, paint]);
    }
  });
});

export const stillwaterPylon = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.76, 0.26, 0.7], 0.05, DARK);
  hatchTape(b, south(0, 0.13, 0.35), [0, 0], [0.5, 0.11]);
  hull(b, [ringAt(0, 0.26, 0, 0.24), ringAt(0, 0.5, 0, 0.2), ringAt(0, 2.3, 0, 0.17)], byFacing(SOFT));
  for (const y of [0.56, 1.62, 2.14]) hull(b, [ringAt(0, y, 0, 0.24), ringAt(0, y + 0.12, 0, 0.24)], byFacing(y < 1 ? AMBER : DARK), [of('graphiteDeep'), of('graphiteLight')]);
  glint(b, south(0, 1.14, 0.19), [0, 0], [0.12, 0.8], 'red', 0.012);
  const dial = bolted(b, south(0, 1.9, 0.17), [0, 0], [0.5, 0.5], 0.1, 0.04, SOFT);
  disc(b, dial, 0.2, 12, of('ink'), LIFT);
  hoop(b, dial, [0.19, 0.23], 0.04, 12, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  for (let tick = 0; tick < 7; tick++) {
    const angle = Math.PI * (1.2 - tick * 0.233);
    ribbon(b, dial, [[Math.cos(angle) * 0.13, Math.sin(angle) * 0.13], [Math.cos(angle) * 0.17, Math.sin(angle) * 0.17]], 0.016, of(tick > 4 ? 'crimson' : 'graphiteDeep'), { lift: LIFT * 2 });
  }
  hull(b, [ringAt(0, 2.3, 0, 0.14), ringAt(0, 2.56, 0, 0.14)], () => lit('red'));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) cuboid(b, [x * 0.13, 2.28, z * 0.13], [0.045, 0.3, 0.045], 0.01, DARK);
  hull(b, [ringAt(0, 2.56, 0, 0.22), ringAt(0, 2.66, 0, 0.22), ringAt(0, 2.74, 0, 0.1)], byFacing(SOFT), [of('graphiteDeep'), of('steel')]);
  run(b, [[0.18, 0.4, -0.18], [0.32, 0.6, -0.24], [0.32, 1.5, -0.24], [0.18, 1.7, -0.16]], 0.04, 'hazard', 'graphiteLight');
  aerial(b, [0, 2.72, 0], 0.7, 'red', 1);
  moving([0, 1.9, 0.29], (part, time, seed) => {
    const beat = (time * 1.15 + seed) % 1;
    part.rotation.z = 0.5 - 0.7 * Math.exp(-((beat - 0.12) ** 2) * 160) - 0.35 * Math.exp(-((beat - 0.34) ** 2) * 160);
  }, (part) => {
    decal(part, south(0, 0, 0), [[-0.018, -0.03], [0.018, -0.03], [0.006, 0.16], [-0.006, 0.16]], of('crimson'), 0.004);
    disc(part, south(0, 0, 0), 0.032, 6, of('graphiteDeep'), LIFT * 2);
  });
});

export const stillwaterRack = prop((b, moving, variant) => {
  const tall = 3.1 + (variant % 4) * 0.24;
  cuboid(b, [0, 0, 0], [0.96, 0.14, 0.9], 0.04, DARK);
  cuboid(b, [0, 0.14, -0.02], [0.88, tall, 0.8], 0.05, SOFT);
  const face = south(0, 0, 0.38);
  const bay = bolted(b, face, [0, 0.14 + tall / 2 - 0.1], [0.76, tall - 0.46], 0.04, 0.02, DARK);
  const rows = Math.floor((tall - 0.6) / 0.42);
  for (let row = 0; row < rows; row++) {
    const y = (row - (rows - 1) / 2) * 0.42;
    patch(b, bay, [0, y], [0.66, 0.34], of('graphiteLight'), LIFT);
    for (const [side, x] of [[0, -0.17], [1, 0.17]] as const) {
      const dial = slide(bay, x, y + 0.04);
      disc(b, dial, 0.095, 8, of('ink'), LIFT * 2);
      const angle = 2.4 - (((row * 5 + side * 3 + variant) % 9) / 9) * 1.8;
      ribbon(b, dial, [[0, 0], [Math.cos(angle) * 0.07, Math.sin(angle) * 0.07]], 0.016, of('crimson'), { lift: LIFT * 3 });
      const thirteenth = row === rows - 1 && side === 1;
      glint(b, dial, [0, -0.15], [0.13, 0.03], thirteenth ? 'red' : (row + side + variant) % 4 === 0 ? 'amber' : 'cyan', LIFT * 2);
    }
  }
  glint(b, slide(face, 0, tall - 0.02), [0, 0], [0.7, 0.07], 'cyan', LIFT);
  for (const x of [-0.24, 0.24]) {
    run(b, [[x, tall + 0.1, -0.1], [x, tall + 0.46, -0.1], [x, tall + 0.5, -0.4]], 0.07, x < 0 ? 'steel' : 'hazard', 'graphiteLight');
  }
  louvres(b, east(0.44, 1.2, -0.02), [0, 0], [0.5, 1.2], 8, of('graphiteDeep'), LIFT);
  louvres(b, west(-0.44, 1.2, -0.02), [0, 0], [0.5, 1.2], 8, of('graphiteDeep'), LIFT);
  if (variant % 2 === 0) moving([0, tall - 0.24, 0.43], blink(5.1, variant), (part) => glint(part, south(0.17, 0, 0), [0, 0], [0.13, 0.03], 'red', LIFT * 3));
});

export const stillwaterCase = prop((b, moving) => {
  cuboid(b, [0, 0.05, 0], [0.86, 0.6, 0.7], 0.06, BLUE);
  cuboid(b, [0, 0.4, 0], [0.9, 0.06, 0.74], 0.015, DARK);
  for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) for (const y of [0, 0.56]) cuboid(b, [x, y, z], [0.17, 0.13, 0.17], 0.01, DARK);
  const label = bolted(b, south(0, 0.22, 0.35), [-0.14, 0], [0.34, 0.2], 0.02, 0.01, ENAMEL);
  script(b, label, 'M-04', { size: 0.075, lift: LIFT }, of('graphite'));
  const lock = bolted(b, south(0.2, 0.42, 0.36), [0, 0], [0.18, 0.2], 0.06, 0.02, STEEL);
  patch(b, lock, [0, -0.04], [0.08, 0.04], of('graphiteDeep'), LIFT);
  hatchTape(b, floor(0, 0.65, 0), [0, 0], [0.6, 0.14]);
  for (const panel of [east(0.43, 0.22, 0), west(-0.43, 0.22, 0)]) {
    const handle = bolted(b, panel, [0, 0], [0.32, 0.14], 0.03, 0.01, DARK);
    patch(b, handle, [0, 0], [0.22, 0.06], of('steel'), LIFT);
  }
  moving([0.2, 0.45, 0.42], blink(1.9), (part) => glint(part, south(0, 0, 0), [0, 0], [0.1, 0.05], 'amber'));
});

export const stillwaterStrip = prop((b) => {
  slab(b, [-0.46, 0, -0.2], [0.46, 0.3, 0.16], 0.04, { front: skin('concrete', 'enamel', 1), back: of('enamelDark'), side: of('enamelDark'), top: skin('concrete', 'enamelLight', 1), edge: of('enamelDeep') });
  slab(b, [-0.48, 0.3, -0.24], [0.48, 0.4, 0.24], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('steel'), bottom: of('graphiteDeep'), edge: of('steelLight') });
  glint(b, south(0, 0.35, 0.24), [0, 0], [0.84, 0.045], 'cyan');
  patch(b, under(0, 0.3, 0.2), [0, 0], [0.84, 0.06], lit('cyan'), LIFT);
  for (const x of [-0.4, 0.4]) cuboid(b, [x, 0.28, 0], [0.08, 0.16, 0.52], 0.02, DARK);
});

function maglock(side: 1 | -1): PropMotion {
  return (part, time, _seed, used) => {
    part.visible = Boolean(used);
    if (!used) {
      part.userData.closing = time;
      return;
    }
    const remaining = Math.max(0, 1 - (time - Number(part.userData.closing ?? -Infinity)) / 0.65);
    part.position.x += side * 1.28 * remaining * remaining;
  };
}

export const stillwaterVault = prop((b, moving) => {
  slab(b, [-2.4, 0, -1.8], [2.4, 0.18, 1.86], 0.05, { ...DECK, top: skin('tread', 'enamelDeep', 1) });
  hatchTape(b, floor(0, 0.18, 1.66), [0, 0], [3.0, 0.2]);
  const vessel = (y0: number, y1: number, half: number): Point[][] => [ringAt(0, y0, -0.1, half, 0.58), ringAt(0, y1, -0.1, half, 0.58)].map((ring) => [...ring]);
  hull(b, vessel(0.18, 0.5, 1.62), byFacing(DARK), [null, of('graphiteLight')]);
  hull(b, vessel(0.5, 0.92, 1.48), byFacing(SOFT), [null, of('graphite')]);
  hull(b, vessel(0.62, 0.7, 1.52), () => lit('red'));
  hull(b, vessel(3.86, 4.2, 1.48), byFacing(SOFT), [of('graphiteDeep'), of('graphiteLight')]);
  hull(b, vessel(3.96, 4.04, 1.52), () => lit('red'));
  hull(b, vessel(4.2, 4.46, 1.62), byFacing(DARK), [of('graphiteDeep'), of('graphiteLight')]);
  const glass = vessel(0.92, 3.86, 1.36);
  hull(b, glass, (facing) => (facing[2] > 0.3 ? pane('rose', 0.2) : pane('rose', 0.34)));
  slab(b, [-1.0, 0.92, -1.4], [1.0, 3.86, -1.3], 0, { front: of('graphiteDeep') });
  for (let rib = 0; rib < 7; rib++) glint(b, south(-0.9 + rib * 0.3, 2.4, -1.3), [0, 0], [0.05, 2.7], rib % 2 ? 'dimPink' : 'red');
  for (const x of [-0.8, 0.8]) slab(b, [x - 0.05, 0.92, 1.22], [x + 0.05, 3.86, 1.3], 0.02, { front: of('graphiteLight'), side: of('graphite'), back: of('graphite') });
  disc(b, floor(0, 0.93, -0.1), 0.9, 12, lit('dimPink'), LIFT);
  for (const side of [-1, 1] as const) {
    const x = side * 1.98;
    cuboid(b, [x, 0.18, 0.0], [0.62, 4.36, 1.0], 0.08, DARK);
    const front = south(x, 2.3, 0.5);
    const column = bolted(b, front, [0, 0], [0.44, 3.9], 0.12, 0.04, SOFT);
    glint(b, column, [0, 0], [0.09, 3.3], 'red');
    for (const y of [-1.7, -0.86, 0, 0.86, 1.7]) {
      b.at({ x, y: 2.3 + y, z: 0.62 }, () => {
        cuboid(b, [0, -0.12, 0], [0.76, 0.24, 0.3], 0.04, SOFT);
        glint(b, south(-0.2, 0, 0.15), [0, 0], [0.12, 0.06], 'amber');
        patch(b, south(0.12, 0, 0.15), [0, 0], [0.26, 0.1], of('graphiteDeep'), LIFT);
      });
    }
    run(b, [[side * 1.98, 1.4, -0.4], [side * 2.32, 1.4, -0.7], [side * 2.32, 4.5, -0.7], [side * 1.6, 4.9, -0.7], [side * 0.7, 4.72, -0.5]], 0.11, side < 0 ? 'crimson' : 'steel', 'graphiteLight');
    run(b, [[side * 1.98, 4.4, -0.2], [side * 1.7, 5.0, -0.2], [side * 0.9, 5.06, -0.2], [side * 0.3, 4.6, -0.2]], 0.09, side < 0 ? 'graphiteLight' : 'crimson');
    barrel(b, [side * 1.98, 4.54, 0.1], [side * 1.98, 4.84, 0.1], [[0, 0.2, of('steel')], [1, 0.14, of('steelLight')]], { sides: 8, end: of('graphite') });
    hatchTape(b, south(side * 1.98, 0.36, 0.5), [0, 0], [0.56, 0.2]);
  }
  roofRibs(b);
  const board = bolted(b, south(0, 4.72, 0.9), [0, 0], [3.0, 0.74], 0.22, 0.06, DARK);
  outlined(b, board, [0, 0], [2.8, 0.56], 0.08, 0.04, lit('red'));
  script(b, board, 'TANK-W1', { size: 0.36, weight: 0.065, lift: LIFT }, lit('cold'));
  for (const x of [-1.2, 1.2]) cuboid(b, [x, 4.3, 0.7], [0.12, 0.5, 0.3], 0.02, STEEL);
  const latch = bolted(b, south(0, 0.52, 1.36), [0, 0], [1.5, 0.52], 0.16, 0.05, DARK);
  script(b, latch, 'LOCK', { size: 0.22, lift: LIFT }, lit('red'));
  for (const side of [-1, 1] as const) moving([side * 1.98, 4.84, 0.1], blink(3, side), (part) => beacon(part, [0, 0, 0], 'red', 0.09));
  moving([0, 2.5, -0.1], onceUsed(both(sway('y', 0.15, 0.79), drift('y', 0.13, 1.8))), (part) => {
    hoop(part, south(0, 0, 0), [0.84, 0.96], 0.05, 16, { face: lit('cyan'), back: lit('cyan') });
    decal(part, south(0, 0, 0.12), [[-0.86, 0], [-0.4, -0.4], [0, -0.52], [0.4, -0.4], [0.86, 0], [0.4, 0.4], [0, 0.52], [-0.4, 0.4]], lit('cold'), 0);
    disc(part, south(0, 0, 0.12), 0.4, 12, lit('pink'), 0.02);
    disc(part, south(0, 0, 0.12), 0.2, 10, of('graphiteDeep'), 0.04);
  });
  for (const side of [-1, 1] as const) moving([0, 1.84, 1.5], maglock(side), (part) => {
    const half = side === 1 ? [0.0, 1.44] : [-1.44, 0.0];
    slab(part, [half[0]!, -0.42, -0.08], [half[1]!, 0.42, 0.1], 0.03, { front: of('graphite'), back: of('graphite'), side: of('graphiteLight'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
    const face = south(side * 0.72, 0, 0.1);
    for (const y of [-0.34, 0.34]) hatchTape(part, slide(face, 0, y), [0, 0], [1.36, 0.1]);
    script(part, slide(face, side * -0.14, 0), side < 0 ? 'SEA' : 'LED', { size: 0.34, weight: 0.06, lift: LIFT }, lit('green'));
    const bolt = bolted(part, slide(face, side * 0.56, 0), [0, 0], [0.24, 0.44], 0.08, 0.03, STEEL);
    glint(part, bolt, [0, 0], [0.06, 0.26], 'green');
  });
});

function roofRibs(b: ModelBuilder): void {
  for (let rib = 0; rib < 5; rib++) slab(b, [-0.9, 4.46, -1.24 + rib * 0.44], [0.9, 4.54, -1.02 + rib * 0.44], 0.02, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('steel') });
}

export const stillwaterLift = prop((b, moving) => {
  slab(b, [-1.96, 0, -0.9], [1.96, 0.18, 0.96], 0.05, { ...DECK, top: skin('tread', 'enamelDeep', 1) });
  slab(b, [-1.94, 0.18, -0.9], [1.94, 3.4, -0.72], 0.04, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight') });
  for (const x of [-1.74, 1.74]) {
    cuboid(b, [x, 0.18, 0.02], [0.42, 2.8, 1.6], 0.06, SOFT);
    const jamb = south(x, 1.6, 0.82);
    patch(b, jamb, [0, 0], [0.3, 2.5], of('graphiteDeep'), LIFT);
    glint(b, jamb, [0, 0], [0.09, 2.3], 'amber', LIFT * 2);
    for (const y of [-0.9, 0, 0.9]) bolted(b, jamb, [0, y], [0.36, 0.16], 0.05, 0.02, DARK);
  }
  const [wide, tall] = doorway(b, 3.04, 2.52);
  slab(b, [-wide / 2, 0.18, 0.3], [wide / 2, 0.18 + tall, 0.42], 0.03, { front: skin('corrugated', 'steelLight', 1), back: of('graphite'), side: of('graphite') });
  const gate = south(0, 1.44, 0.42);
  patch(b, gate, [0, 0], [0.06, 2.4], of('graphiteDeep'), LIFT);
  for (const x of [-1.46, 1.46]) patch(b, gate, [x, 0], [0.08, 2.44], of('graphite'), LIFT);
  hatchTape(b, slide(gate, 0, -0.86), [0, 0], [2.9, 0.26]);
  const panel = bolted(b, slide(gate, 0, 0.2), [0, 0], [0.92, 0.72], 0.08, 0.04, DARK);
  script(b, panel, 'UP', { x: -0.14, size: 0.36, weight: 0.06, lift: LIFT }, lit('amber'));
  mark(b, { ...slide(panel, 0.28, 0), right: panel.up, up: [-panel.right[0], -panel.right[1], -panel.right[2]] }, 'arrow', { size: 0.2, weight: 0.05, lift: LIFT }, lit('amber'));
  slab(b, [-1.96, 2.94, -0.86], [1.96, 3.62, 1.04], 0.07, { front: of('graphite'), back: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep'), edge: of('graphiteLight') });
  const fascia = south(0, 3.3, 1.04);
  script(b, slide(fascia, 0, 0.04), 'EXIT', { size: 0.4, weight: 0.07, lift: LIFT }, lit('amber'));
  glint(b, slide(fascia, 0, -0.27), [0, 0], [3.6, 0.05], 'amber');
  patch(b, under(0, 2.94, 0.72), [0, 0], [2.6, 0.12], lit('warm'), LIFT);
  for (let rib = 0; rib < 5; rib++) cuboid(b, [-1.4 + rib * 0.7, 3.62, -0.05], [0.24, 0.1, 1.5], 0.02, STEEL);
  barrel(b, [1.5, 3.7, -0.5], [1.5, 3.98, -0.5], [[0, 0.24, of('steel')], [1, 0.2, of('steelLight')]], { sides: 8, end: of('graphiteDeep') });
  run(b, [[-1.7, 3.6, -0.6], [-1.7, 3.86, -0.6], [-0.8, 3.86, -0.6], [-0.8, 3.6, -0.6]], 0.08, 'crimson', 'graphiteLight');
  const call = bolted(b, south(1.3, 1.3, 0.42), [0, 0], [0.24, 0.42], 0.08, 0.02, STEEL);
  screen(b, slide(call, 0, 0.06), [0.17, 0.18], 'amber', 6);
  glint(b, call, [0, -0.12], [0.08, 0.05], 'green');
  moving([1.74, 2.96, 0.84], blink(2.4), (part) => beacon(part, [0, -0.02, 0], 'amber', 0.07));
  moving([-1.74, 2.96, 0.84], blink(2.4, Math.PI), (part) => beacon(part, [0, -0.02, 0], 'amber', 0.07));
});

export const STILLWATER = { stillwaterPress, stillwaterSynth, stillwaterOven, stillwaterFurnace, stillwaterLocker, stillwaterOrders, stillwaterCulture, stillwaterDrone, stillwaterResidue, stillwaterPylon, stillwaterRack, stillwaterCase, stillwaterStrip, stillwaterVault, stillwaterLift } as const satisfies Readonly<Record<string, PropDesign>>;
