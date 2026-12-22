import type { WorldObjectModel } from '@containment/shared';
import type { ModelBuilder, Paint, Point } from '../builder.ts';
import { barrel, byFacing, chamfered, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, slabLook, type Finish, type Outline, type Panel } from '../hardware.ts';
import {
  AMBER, BLUE, bolted, cable, chevronRow, CRIMSON, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, of, outlined, pane, PLUM, ringAt, run, RUST, screen, skin, slide, SOFT, south, STEEL, TEAL, turnedProfile, west, WOOD, type Hue, type Neon, type Pair,
} from '../scenery.ts';
import { fitted, mark, script } from '../signage.ts';
import { crown, OAK, trunk } from './growth.ts';
import { blink, both, diceOf, flicker, pick, prop, pump, rise, slide as drift, spin, sway, type Dice, type PropDesign } from './kit.ts';
import { beacon, paper, plate, readout, stack, steam } from './parts.ts';

const WALL = -0.5;
const onWall = (x: number, y: number): Panel => south(x, y, WALL);
const CLOTH: Finish = { face: of('enamel'), top: of('ink'), under: of('enamelDeep'), side: of('enamelDeep') };

const legs = (b: ModelBuilder, x: number, z: number, tall: number, half = 0.03, look: Finish = STEEL): void => {
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(b, [dx * x - half, 0, dz * z - half], [dx * x + half, tall, dz * z + half], 0, slabLook(look));
};

function tin(b: ModelBuilder, [x, y, z]: Point, radius: number, tall: number, hue: Hue): void {
  barrel(b, [x, y, z], [x, y + tall, z], [[0, radius, of('steelLight')], [0.12, radius, of(hue)], [0.86, radius, of(hue)], [1, radius, of('steelLight')]], { sides: 6, end: of('steelLight') });
}

function bottle(b: ModelBuilder, [x, y, z]: Point, radius: number, tall: number, paint: Paint): void {
  barrel(b, [x, y, z], [x, y + tall, z], [[0, radius, paint], [0.62, radius, paint], [0.76, radius * 0.4, paint], [1, radius * 0.4, of('ink')]], { sides: 6, end: of('ink') });
}

function carton(b: ModelBuilder, [x, y, z]: Point, [wide, tall, deep]: Point, hue: Hue, label: Hue | null = 'cream'): void {
  slab(b, [x - wide / 2, y, z - deep / 2], [x + wide / 2, y + tall, z + deep / 2], 0, { front: of(hue), back: null, side: of(hue), top: of(hue), bottom: null });
  if (label) patch(b, south(x, y + tall * 0.5, z + deep / 2), [0, 0], [wide * 0.6, tall * 0.4], of(label), LIFT);
}

const counter = prop((b, _moving, variant) => {
  slab(b, [-0.5, 0, -0.3], [0.5, 0.1, 0.3], 0, slabLook(DARK));
  slab(b, [-0.5, 0.1, -0.36], [0.5, 0.86, 0.36], 0, slabLook(SOFT));
  const front = south(0, 0.47, 0.36);
  for (const x of [-0.25, 0.25]) plate(b, front, [x, 0], [0.42, 0.62], 0.05, of('graphite'));
  glint(b, front, [0, 0.36], [1, 0.03], 'cyan');
  slab(b, [-0.5, 0.86, -0.42], [0.5, 0.94, 0.42], 0, { front: of('enamelLight'), back: of('enamelDeep'), side: of('enamelDark'), top: of('enamel'), bottom: of('graphite') });
  patch(b, floor(0, 0.94, 0.04), [0, 0], [0.9, 0.5], of('enamelLight'), LIFT);
  const kind = variant % 4;
  if (kind === 0) {
    b.at({ x: 0.2, y: 0.94, z: -0.06, yaw: -0.2 }, () => {
      cuboid(b, [0, 0, 0], [0.34, 0.1, 0.32], 0.02, DARK);
      const keys = panelAt([0, 0.11, 0.07], [0, 1, 0.2], [0, 0.2, -1]);
      for (let key = 0; key < 9; key++) patch(b, keys, [-0.08 + (key % 3) * 0.08, 0.05 - Math.floor(key / 3) * 0.05], [0.05, 0.032], of(key === 8 ? 'hazard' : 'enamelDeep'), LIFT);
      b.at({ y: 0.1, z: -0.1, pitch: -0.24 }, () => {
        slab(b, [-0.14, 0, -0.03], [0.14, 0.2, 0.03], 0, slabLook(DARK));
        screen(b, south(0, 0.1, 0.03), [0.24, 0.15], 'green', 3);
      });
    });
  } else if (kind === 1) {
    for (const [x, hue] of [[-0.3, 'crimson'], [-0.16, 'tealLight'], [-0.02, 'hazard']] as const) tin(b, [x, 0.94, -0.16], 0.055, 0.15, hue);
    paper(b, floor(0.24, 0.94, 0.12), [0, 0], [0.2, 0.26], 3);
  } else if (kind === 2) {
    slab(b, [-0.36, 0.94, -0.2], [0.02, 0.97, 0.1], 0, slabLook(TEAL));
    for (const x of [-0.27, -0.1]) barrel(b, [x, 0.97, -0.05], [x, 1.06, -0.05], [[0, 0.04, of('ink')], [1, 0.05, of('ink')]], { sides: 7, end: of('barkDeep') });
  }
});

const shelfFrame = (b: ModelBuilder, tall: number, shelves: readonly number[], look: Finish = STEEL): void => {
  for (const x of [-0.42, 0.42]) for (const z of [-0.47, -0.13]) slab(b, [x - 0.03, 0, z - 0.025], [x + 0.03, tall, z + 0.025], 0, slabLook(DARK));
  for (const y of shelves) slab(b, [-0.42, y - 0.04, -0.47], [0.42, y, -0.1], 0, slabLook(look));
  slab(b, [-0.39, 0.1, -0.49], [0.39, tall - 0.06, -0.47], 0, { front: of('graphiteDeep'), back: of('graphite'), side: null, top: null });
};

const shelving = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 41 + 6);
  const shelves = [0.16, 0.6, 1.04, 1.48] as const;
  shelfFrame(b, 1.8, shelves);
  slab(b, [-0.45, 1.8, -0.49], [0.45, 1.85, -0.1], 0, slabLook(SOFT));
  for (const y of shelves) {
    glint(b, south(-0.3, y - 0.02, -0.1), [0, 0], [0.06, 0.02], dice(0, 1) < 0.5 ? 'cyan' : 'amber');
    let x = -0.34;
    while (x < 0.3) {
      const kind = Math.floor(dice(0, 4));
      const hue = pick(dice, ['crimson', 'tealLight', 'hazard', 'blueLight', 'enamelDeep', 'moss'] as const);
      if (kind === 0) {
        carton(b, [x + 0.09, y, -0.27], [0.18, dice(0.16, 0.28), 0.22], hue);
        x += 0.24;
      } else if (kind === 1) {
        tin(b, [x + 0.05, y, -0.24], 0.052, 0.14, hue);
        x += 0.13;
      } else if (kind === 2) {
        barrel(b, [x + 0.06, y, -0.25], [x + 0.06, y + 0.19, -0.25], [[0, 0.055, of('sheen')], [0.4, 0.06, of(hue)], [0.8, 0.055, of('sheen')], [1, 0.05, of('steelLight')]], { sides: 6, end: of('steelLight') });
        x += 0.15;
      } else x += 0.12;
    }
  }
});

const table = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 13 + 4);
  legs(b, 0.33, 0.33, 0.7, 0.032, DARK);
  slab(b, [-0.36, 0.2, -0.02], [0.36, 0.24, 0.02], 0, slabLook(STEEL));
  slab(b, [-0.43, 0.7, -0.43], [0.43, 0.78, 0.43], 0.025, slabLook(variant % 2 ? GREY : SOFT));
  const top = floor(0, 0.78, 0);
  outlined(b, top, [0, 0], [0.74, 0.74], 0.05, 0.02, of('steel'));
  for (let ring = 0; ring < 3; ring++) hoop(b, slide(top, dice(-0.26, 0.26), dice(-0.26, 0.26)), [0.036, 0.048], LIFT, 7, { face: of(variant % 2 ? 'graphite' : 'graphiteDeep') });
  const [x, z] = [dice(-0.2, 0.2), dice(-0.2, 0.2)];
  barrel(b, [x, 0.78, z], [x, 0.89, z], [[0, 0.045, of('ink')], [1, 0.055, of('ink')]], { sides: 7, end: of('barkDeep') });
  if (variant % 3 === 0) paper(b, slide(top, -x, x > 0 ? 0.16 : -0.16), [0, 0], [0.2, 0.26], 3);
  if (variant % 3 === 1) {
    slab(b, [-x - 0.1, 0.78, -z - 0.07], [-x + 0.1, 0.8, -z + 0.07], 0, slabLook(DARK));
    glint(b, floor(-x, 0.8, -z), [0, 0], [0.17, 0.11], 'dimCyan');
  }
});

const SEATS: readonly Finish[] = [TEAL, SOFT, RUST, BLUE];

const chair = prop((b, _moving, variant) => {
  const look = SEATS[variant % SEATS.length]!;
  for (const x of [-0.18, 0.18]) {
    pipe(b, [[x, 0, 0.2], [x, 0.42, 0.17], [x, 0.44, -0.16], [x * 1.05, 0.0, -0.24]], { radius: 0.02, sides: 4, paint: of('steelLight') });
    pipe(b, [[x, 0.44, -0.18], [x, 0.78, -0.25]], { radius: 0.02, sides: 4, paint: of('steelLight') });
  }
  slab(b, [-0.23, 0.44, -0.2], [0.23, 0.5, 0.24], 0.02, slabLook(look));
  b.at({ y: 0.62, z: -0.21, pitch: -0.18 }, () => slab(b, [-0.23, 0, -0.025], [0.23, 0.36, 0.03], 0.02, slabLook(look)));
  patch(b, floor(0, 0.5, 0.02), [0, 0], [0.3, 0.28], look.side, LIFT);
});

const BLANKETS: readonly Finish[] = [
  { face: of('moss'), top: of('moss'), under: of('leafDeep'), side: of('leafDeep') },
  { face: of('blueLight'), top: of('blueLight'), under: of('blueDeep'), side: of('blue') },
  { face: of('rust'), top: of('rustLight'), under: of('rustDeep'), side: of('rustDeep') },
  { face: of('enamelDark'), top: of('enamelDeep'), under: of('graphite'), side: of('graphiteLight') },
];

const bed = prop((b, _moving, variant) => {
  const blanket = BLANKETS[variant % BLANKETS.length]!;
  for (const [x, z, tall] of [[-0.42, -0.46, 0.86], [0.42, -0.46, 0.86], [-0.42, 0.46, 0.52], [0.42, 0.46, 0.52]] as const) slab(b, [x - 0.03, 0, z - 0.03], [x + 0.03, tall, z + 0.03], 0, slabLook(STEEL));
  slab(b, [-0.42, 0.5, -0.48], [0.42, 0.8, -0.45], 0, slabLook(SOFT));
  slab(b, [-0.42, 0.24, 0.45], [0.42, 0.46, 0.48], 0, slabLook(SOFT));
  script(b, south(0, 0.35, 0.48), `B${variant + 1}`, { size: 0.12, lift: LIFT }, of('ink'));
  slab(b, [-0.42, 0.26, -0.46], [0.42, 0.33, 0.46], 0, slabLook(DARK));
  slab(b, [-0.39, 0.33, -0.44], [0.39, 0.46, 0.44], 0.03, slabLook(CLOTH));
  slab(b, [-0.415, 0.3, -0.12], [0.415, 0.5, 0.445], 0.03, slabLook(blanket));
  slab(b, [-0.42, 0.44, -0.2], [0.42, 0.515, -0.08], 0.02, slabLook(CLOTH));
  b.at({ y: 0.45, z: -0.32, pitch: 0.12 }, () => slab(b, [-0.28, 0, -0.1], [0.28, 0.1, 0.1], 0.03, slabLook({ face: of('ink'), top: of('ink'), under: of('enamelDeep'), side: of('enamel') })));
});

const LIQUOR: readonly Paint[] = [of('hazard'), of('leafLight'), of('crimson'), of('blueLight'), of('straw'), of('plumLight'), of('shardLight')];

const barBack = prop((b) => {
  const dice = diceOf(77);
  slab(b, [-0.5, 0, -0.5], [0.5, 0.84, -0.12], 0, slabLook(DARK));
  for (const x of [-0.25, 0.25]) {
    const door = bolted(b, south(x, 0.44, -0.12), [0, 0], [0.44, 0.66], 0.03, 0.015, PLUM);
    patch(b, door, [x < 0 ? 0.16 : -0.16, 0], [0.03, 0.18], of('steelLight'), LIFT);
  }
  slab(b, [-0.5, 0.84, -0.5], [0.5, 0.9, -0.06], 0, slabLook(STEEL));
  slab(b, [-0.5, 0.9, -0.5], [0.5, 1.96, -0.46], 0, { front: of('sheen'), back: of('graphite'), side: of('graphite'), top: of('graphite') });
  for (const x of [-0.47, 0.47]) slab(b, [x - 0.03, 0.9, -0.5], [x + 0.03, 1.96, -0.22], 0, slabLook(DARK));
  slab(b, [-0.5, 1.9, -0.5], [0.5, 1.99, -0.16], 0, slabLook(DARK));
  glint(b, south(0, 1.945, -0.16), [0, 0], [0.96, 0.03], 'warm');
  for (const y of [1.24, 1.56]) {
    slab(b, [-0.44, y, -0.46], [0.44, y + 0.03, -0.24], 0, slabLook(STEEL));
    glint(b, south(0, y + 0.015, -0.24), [0, 0], [0.86, 0.018], 'amber');
  }
  for (const [y, tall] of [[0.9, 0.26], [1.27, 0.24], [1.59, 0.26]] as const) for (let index = 0; index < 6; index++) {
    if (dice(0, 1) < 0.14) continue;
    bottle(b, [-0.36 + index * 0.144, y, -0.34 + dice(-0.04, 0.04)], 0.042, tall * dice(0.82, 1), LIQUOR[Math.floor(dice(0, LIQUOR.length))]!);
  }
});

const barStool = prop((b) => {
  barrel(b, [0, 0, 0], [0, 0.07, 0], [[0, 0.24, of('graphite')], [0.5, 0.24, of('graphiteLight')], [1, 0.14, of('steel')]], { sides: 9, end: of('steel'), flat: true });
  barrel(b, [0, 0.07, 0], [0, 0.68, 0], [[0, 0.045, of('steelLight')], [1, 0.045, of('steelLight')]], { sides: 6 });
  hoop(b, floor(0, 0.26, 0), [0.15, 0.18], 0.03, 9, { face: of('steelLight'), outer: of('steel'), inner: of('steel') });
  for (const angle of [0.4, 2.5, 4.6]) pipe(b, [[Math.cos(angle) * 0.04, 0.27, Math.sin(angle) * 0.04], [Math.cos(angle) * 0.16, 0.27, Math.sin(angle) * 0.16]], { radius: 0.012, sides: 3, paint: of('steel') });
  barrel(b, [0, 0.68, 0], [0, 0.8, 0], [[0, 0.16, of('graphite')], [0.3, 0.21, of('crimson')], [0.75, 0.21, of('crimson')], [1, 0.16, of('rose')]], { sides: 9, end: of('rose'), flat: true });
  pipe(b, [[0, 0.74, -0.16], [0, 1.0, -0.24]], { radius: 0.02, sides: 4, paint: of('steelLight') });
  b.at({ y: 0.96, z: -0.22, pitch: -0.2 }, () => slab(b, [-0.18, 0, -0.025], [0.18, 0.18, 0.03], 0.02, slabLook({ face: of('crimson'), top: of('rose'), under: of('graphite'), side: of('crimson') })));
});

const CABINETS: readonly { readonly look: Finish; readonly neon: Neon; readonly other: Neon }[] = [
  { look: PLUM, neon: 'pink', other: 'cyan' }, { look: BLUE, neon: 'cyan', other: 'amber' }, { look: CRIMSON, neon: 'amber', other: 'lime' }, { look: TEAL, neon: 'lime', other: 'pink' },
];

const arcadeCabinet = prop((b, moving, variant) => {
  const { look, neon, other } = CABINETS[variant % CABINETS.length]!;
  turnedProfile(b, [[-0.26, 0], [0.46, 0], [0.46, 1.8], [-0.2, 1.8], [-0.24, 1.56], [-0.02, 1.48], [0.08, 1.0], [-0.3, 0.86], [-0.3, 0.76], [-0.22, 0.7]].map(([x, y]): Pair => [x!, y!]), -0.36, 0.36, 0, DARK, [of('graphite'), of('graphite')]);
  for (const x of [-0.385, 0.385]) turnedProfile(b, [[-0.3, 0], [0.48, 0], [0.48, 1.84], [-0.24, 1.84], [-0.28, 1.54], [-0.1, 1.42], [-0.02, 1.04], [-0.34, 0.9], [-0.34, 0.74], [-0.26, 0.66]].map(([u, y]): Pair => [u!, y!]), x - 0.025, x + 0.025, 0, look, [look.face, look.face]);
  const marquee = panelAt([0, 1.68, 0.225], [0, 0.12, 1]);
  patch(b, marquee, [0, 0], [0.68, 0.2], lit(neon), LIFT);
  script(b, marquee, 'BRIGHT', { size: fitted('BRIGHT', 0.56, 0.12), lift: LIFT * 2 }, of('graphiteDeep'));
  const glass = panelAt([0, 1.24, -0.03], [0, 0.2, 1]);
  patch(b, glass, [0, 0], [0.64, 0.42], of('glass'), LIFT);
  outlined(b, glass, [0, 0], [0.62, 0.4], 0, 0.02, lit('dimViolet'), LIFT * 2);
  for (let star = 0; star < 7; star++) patch(b, glass, [((star * 37) % 11) * 0.05 - 0.25, ((star * 53) % 9) * 0.034 - 0.12], [0.016, 0.016], lit('cold'), LIFT * 2);
  const desk = panelAt([0, 0.935, 0.11], [0, 0.94, 0.36], [0, 0.36, -0.94]);
  barrel(b, [-0.2, 0.93, 0.1], [-0.2, 1.05, 0.13], [[0, 0.014, of('steelLight')], [0.55, 0.014, of('steelLight')], [0.56, 0.036, of('crimson')], [1, 0.03, of('crimson')]], { sides: 6, end: of('crimson') });
  for (const [index, hue] of (['amber', 'cyan', 'green', 'red'] as const).entries()) patch(b, desk, [0.02 + index * 0.08, 0.02 - (index % 2) * 0.05], [0.045, 0.045], lit(hue), LIFT * 2);
  const door = bolted(b, south(0, 0.36, 0.26), [0, 0], [0.36, 0.42], 0.02, 0.01, SOFT);
  for (const x of [-0.08, 0.08]) {
    patch(b, door, [x, 0.08], [0.09, 0.13], of('graphiteDeep'), LIFT);
    glint(b, door, [x, 0.08], [0.02, 0.07], 'red', LIFT * 2);
  }
  for (const panel of [east(0.41, 0.98, -0.2), west(-0.41, 0.98, -0.2)]) mark(b, panel, 'bolt', { size: 0.5, weight: 0.09, lift: LIFT }, of(look === PLUM ? 'rose' : 'ink'));
  moving([0, 1.14, 0.004], drift('x', 0.2, 1.9), (part) => decal(part, panelAt([0, 0, 0], [0, 0.2, 1]), [[-0.04, -0.03], [0.04, -0.03], [0, 0.04]], lit(other), LIFT * 3));
  moving([0, 1.32, -0.032], both(drift('x', 0.09, 0.8), drift('y', 0.02, 2.2)), (part) => {
    for (const x of [-0.14, -0.05, 0.04, 0.13]) for (const y of [0, 0.06]) patch(part, panelAt([0, 0, 0], [0, 0.2, 1]), [x, y], [0.045, 0.03], lit(y ? neon : 'amber'), LIFT * 3);
  });
});

const breadOven = prop((b, moving) => {
  slab(b, [-0.46, 0, -0.5], [0.46, 0.1, 0.34], 0, slabLook(DARK));
  slab(b, [-0.44, 0.1, -0.5], [0.44, 1.26, 0.28], 0.03, { ...slabLook(RUST), front: skin('tiles', 'rustLight', 2), side: skin('tiles', 'rust', 2) });
  const face = south(0, 0.66, 0.28);
  const door = bolted(b, face, [0, 0.12], [0.66, 0.46], 0.06, 0.025, DARK);
  plate(b, door, [0, -0.02], [0.52, 0.28], 0.05, lit('orange'));
  for (const x of [-0.16, 0, 0.16]) decal(b, door, chamfered([x, -0.08], [0.12, 0.08], 0.03), of('barkDeep'), LIFT * 2);
  slab(b, [-0.24, 0.96, 0.34], [0.24, 0.99, 0.4], 0, slabLook(STEEL));
  const shelf = bolted(b, face, [0, -0.36], [0.7, 0.2], 0.04, 0.02, STEEL);
  louvres(b, shelf, [0, 0], [0.56, 0.12], 3, of('graphiteDeep'), LIFT);
  glint(b, face, [0.36, 0.44], [0.04, 0.04], 'amber');
  hull(b, [ringAt(0, 1.26, -0.12, 0.44, 0.14, 0.82), ringAt(0, 1.5, -0.2, 0.26, 0.1), ringAt(0, 1.56, -0.24, 0.13)], byFacing(STEEL));
  stack(b, [0, 1.54, -0.24], 0.11, 0.62);
  run(b, [[-0.36, 1.26, -0.38], [-0.36, 1.86, -0.38], [-0.1, 1.86, -0.36]], 0.035, 'hazard');
  moving([0, 0.74, 0.348], blink(3.7, 0, -0.3), (part) => {
    for (const [x, y] of [[-0.2, 0.05], [0.04, 0.07], [0.2, 0.03]] as const) decal(part, south(0, 0, 0), [[x - 0.05, y - 0.05], [x + 0.05, y - 0.05], [x, y + 0.06]], lit('warm'), LIFT * 2);
  });
});

function loaf(b: ModelBuilder, [x, y, z]: Point, dice: Dice): void {
  const long = dice(0.09, 0.11);
  barrel(b, [x, y + 0.045, z - long], [x, y + 0.045, z + long], [[0, 0.035, of('ochre')], [0.2, 0.062, of('ochre')], [0.8, 0.062, of('ochre')], [1, 0.035, of('straw')]], { sides: 5, start: of('ochre'), end: of('straw'), turn: Math.PI / 10 });
  patch(b, floor(x, y + 0.1, z), [0, 0], [0.018, long * 0.9], of('straw'), LIFT);
}

const breadRack = prop((b) => {
  const dice = diceOf(15);
  for (const x of [-0.4, 0.4]) for (const z of [-0.46, -0.12]) slab(b, [x - 0.025, 0.08, z - 0.025], [x + 0.025, 1.74, z + 0.025], 0, slabLook(STEEL));
  for (const x of [-0.38, 0.38]) for (const z of [-0.44, -0.14]) barrel(b, [x - 0.02, 0.04, z], [x + 0.02, 0.04, z], [[0, 0.04, of('rubber')], [1, 0.04, of('rubber')]], { sides: 6, start: of('steel'), end: of('steel') });
  for (const y of [0.24, 0.6, 0.96, 1.32, 1.68]) {
    for (const z of [-0.42, -0.29, -0.16]) slab(b, [-0.4, y - 0.03, z - 0.045], [0.4, y, z + 0.045], 0, slabLook(WOOD));
    if (y > 1.5) continue;
    for (let index = 0; index < 4; index++) loaf(b, [-0.28 + index * 0.187, y, -0.28 + dice(-0.02, 0.02)], dice);
  }
  slab(b, [-0.34, 1.68, -0.42], [0.34, 1.82, -0.16], 0, { front: of('straw'), back: of('strawDeep'), side: of('strawDeep'), top: of('barkDeep') });
  script(b, south(0, 1.75, -0.16), 'CO-OP', { size: 0.09, lift: LIFT }, of('barkDeep'));
});

const filingCabinet = prop((b, _moving, variant) => {
  slab(b, [-0.36, 0, -0.48], [0.36, 0.06, 0.06], 0, slabLook(DARK));
  slab(b, [-0.38, 0.06, -0.5], [0.38, 1.46, 0.08], 0.025, slabLook(variant % 3 === 1 ? TEAL : GREY));
  const locked = variant % 4;
  for (let drawer = 0; drawer < 4; drawer++) {
    const open = drawer !== locked && (drawer + variant) % 5 === 2 ? 0.16 : 0.03;
    const face = bolted(b, south(0, 0.25 + drawer * 0.34, 0.08), [0, 0], [0.68, 0.31], open, 0.015, variant % 3 === 1 ? TEAL : GREY);
    patch(b, face, [0, -0.05], [0.24, 0.05], of('steelLight'), 0.02);
    patch(b, face, [0, 0.07], [0.22, 0.07], of(drawer === locked ? 'crimson' : 'cream'), LIFT);
    glint(b, face, [0.28, 0.08], [0.03, 0.03], drawer === locked ? 'red' : 'green');
    if (open > 0.1) for (const x of [-0.2, 0.0, 0.2]) slab(b, [x - 0.08, 0.36 + drawer * 0.34, 0.1], [x + 0.08, 0.43 + drawer * 0.34, 0.2], 0, of('cream'));
  }
  b.at({ x: -0.08, y: 1.46, z: -0.2, yaw: 0.2 }, () => {
    slab(b, [-0.18, 0, -0.13], [0.18, 0.05, 0.13], 0, { front: of('cream'), back: of('cream'), side: of('cream'), top: of('ink') });
    slab(b, [-0.16, 0.05, -0.12], [0.17, 0.09, 0.12], 0, { front: of('enamelDeep'), back: of('enamelDeep'), side: of('enamelDeep'), top: of('cream') });
  });
});

const desk = prop((b, moving, variant) => {
  const [first, second] = ([['cyan', 'amber'], ['green', 'cyan'], ['amber', 'pink'], ['violet', 'cyan']] as const)[variant % 4]!;
  for (const x of [-0.38, 0.38]) slab(b, [x - 0.04, 0, -0.36], [x + 0.04, 0.72, 0.34], 0, slabLook(SOFT));
  slab(b, [-0.36, 0.3, -0.34], [0.36, 0.7, -0.28], 0, slabLook(DARK));
  slab(b, [-0.46, 0.72, -0.44], [0.46, 0.79, 0.42], 0.02, slabLook(GREY));
  glint(b, south(0, 0.755, 0.42), [0, 0], [0.84, 0.025], first);
  slab(b, [0.12, 0.38, 0.0], [0.34, 0.7, 0.32], 0, slabLook(DARK));
  for (const y of [0.46, 0.61]) patch(b, south(0.23, y, 0.32), [0, 0], [0.1, 0.025], of('steelLight'), LIFT);
  b.at({ x: -0.08, y: 0.79, z: -0.2, yaw: 0.12 }, () => {
    slab(b, [-0.09, 0, -0.07], [0.09, 0.02, 0.07], 0, slabLook(DARK));
    slab(b, [-0.02, 0.02, -0.03], [0.02, 0.14, 0], 0, slabLook(DARK));
    slab(b, [-0.27, 0.12, -0.02], [0.27, 0.48, 0.03], 0.015, slabLook(DARK));
    screen(b, south(0, 0.3, 0.03), [0.48, 0.29], first, variant + 2);
    louvres(b, north(0, 0.3, -0.02), [0, 0], [0.3, 0.16], 3, of('graphiteLight'), LIFT);
  });
  const keys = panelAt([-0.08, 0.8, 0.14], [0, 1, 0.08], [0, 0.08, -1]);
  patch(b, keys, [0, 0], [0.36, 0.14], of('graphiteDeep'), LIFT);
  for (let row = 0; row < 3; row++) patch(b, keys, [0, 0.042 - row * 0.042], [0.32, 0.024], of(row === 1 ? 'steel' : 'enamelDark'), LIFT * 2);
  for (const [index, tall] of [0.03, 0.06, 0.09].entries()) b.at({ x: 0.32, y: 0.79 + tall - 0.03, z: -0.08, yaw: index * 0.14 }, () => slab(b, [-0.1, 0, -0.13], [0.1, 0.03, 0.13], 0, { front: of('cream'), back: of('cream'), side: of('enamelDeep'), top: of('ink') }));
  barrel(b, [0.32, 0.79, 0.24], [0.32, 0.9, 0.24], [[0, 0.04, of('crimson')], [1, 0.048, of('crimson')]], { sides: 7, end: of('barkDeep') });
  moving([0.15, 1.245, -0.196], blink(3.3), (part) => glint(part, south(0, 0, 0.03), [0, 0], [0.025, 0.025], second));
});

const pew = prop((b) => {
  for (const x of [-0.46, 0.46]) turnedProfile(b, [[-0.24, 0], [0.26, 0], [0.34, 1.22], [0.24, 1.22], [0.16, 0.56], [-0.24, 0.56]], x - 0.035, x + 0.035, 0, SOFT, [of('graphiteLight'), of('graphiteLight')]);
  slab(b, [-0.43, 0.38, -0.2], [0.43, 0.45, 0.26], 0, slabLook(WOOD));
  patch(b, floor(0, 0.45, 0.04), [0, 0], [0.62, 0.3], of('birch'), LIFT);
  b.at({ y: 0.5, z: -0.2, pitch: -0.12 }, () => {
    slab(b, [-0.43, 0.02, -0.03], [0.43, 0.3, 0.02], 0, slabLook(WOOD));
    slab(b, [-0.43, 0.36, -0.03], [0.43, 0.62, 0.02], 0, slabLook(WOOD));
    slab(b, [-0.5, 0.64, -0.05], [0.5, 0.7, 0.04], 0, slabLook(STEEL));
  });
  slab(b, [-0.43, 0.02, 0.18], [0.43, 0.07, 0.24], 0, slabLook(DARK));
  glint(b, south(0, 0.41, 0.26), [0, 0], [0.82, 0.018], 'dimWarm');
});

function candle(b: ModelBuilder, [x, y, z]: Point, tall: number, radius = 0.028): void {
  barrel(b, [x, y, z], [x, y + tall, z], [[0, radius, of('ink')], [1, radius, of('cream')]], { sides: 6, end: lit('warm') });
}

const wick = (b: ModelBuilder, size: number): void => hull(b, [ringAt(0, 0, 0, size * 0.4), ringAt(0, size * 0.8, 0, size * 0.62), ringAt(0, size * 3, 0, 0.008)], (_facing, band) => lit(band ? 'amber' : 'warm'));

const altar = prop((b, moving) => {
  const boss = onWall(0, 1.52);
  plate(b, boss, [0, 0], [0.86, 0.9], 0.2, of('plumDeep'), 0.02);
  hoop(b, slide(boss, 0, 0, 0.02), [0.27, 0.34], 0.05, 16, { face: lit('warm'), outer: of('hazard'), inner: of('hazardDeep') });
  hoop(b, slide(boss, 0, 0, 0.02), [0.37, 0.39], 0.02, 16, { face: of('hazard'), outer: of('hazardDeep'), inner: of('hazardDeep') });
  slab(b, [-0.42, 0, -0.44], [0.42, 0.1, 0.18], 0, slabLook(DARK));
  slab(b, [-0.38, 0.1, -0.42], [0.38, 0.84, 0.14], 0.02, slabLook(GREY));
  slab(b, [-0.46, 0.84, -0.46], [0.46, 0.91, 0.2], 0.02, slabLook(CLOTH));
  decal(b, south(0, 0.62, 0.146), [[-0.4, 0.24], [-0.4, -0.02], [-0.2, -0.1], [0, -0.04], [0.2, -0.1], [0.4, -0.02], [0.4, 0.24]], of('ink'), LIFT);
  patch(b, south(0, 0.58, 0.146), [0, 0], [0.2, 0.62], of('crimson'), LIFT * 2);
  hoop(b, south(0, 0.62, 0.146), [0.05, 0.072], LIFT * 3, 10, { face: of('hazard') });
  slab(b, [-0.13, 0.91, -0.2], [0.13, 0.93, 0.0], 0, slabLook(AMBER));
  for (const x of [-0.32, 0.32]) {
    barrel(b, [x, 0.91, -0.1], [x, 0.97, -0.1], [[0, 0.065, of('hazard')], [1, 0.035, of('hazard')]], { sides: 7, end: of('hazardDeep') });
    candle(b, [x, 0.97, -0.1], 0.2);
    moving([x, 1.17, -0.1], flicker(0.9 + x), (part) => wick(part, 0.038));
  }
});

const candleStand = prop((b, moving, variant) => {
  const dice = diceOf(variant * 5 + 1);
  cuboid(b, [0, 0, 0], [0.4, 0.07, 0.4], 0.02, DARK);
  barrel(b, [0, 0.07, 0], [0, 0.8, 0], [[0, 0.08, of('graphiteLight')], [0.2, 0.04, of('steel')], [0.9, 0.04, of('steel')], [1, 0.1, of('graphiteLight')]], { sides: 7, flat: true });
  slab(b, [-0.34, 0.8, -0.28], [0.34, 0.85, 0.28], 0.015, slabLook(STEEL));
  slab(b, [-0.32, 0.85, -0.26], [0.32, 0.855, 0.26], 0, { top: of('graphiteDeep'), front: null, back: null, side: null });
  const at: Point[] = [];
  for (let row = 0; row < 2; row++) for (let column = 0; column < 4; column++) if (dice(0, 1) > 0.16) at.push([-0.22 + column * 0.147 + dice(-0.02, 0.02), 0.85, -0.13 + row * 0.24 + dice(-0.03, 0.03)]);
  const heights = at.map(() => dice(0.08, 0.22));
  at.forEach((point, index) => candle(b, point, heights[index]!, 0.032));
  for (const group of [0, 1]) moving([0, 0, 0], sway('y', 0.004, 3 + group), (part) => at.forEach(([x, y, z], index) => {
    if (index % 2 === group) part.at({ x, y: y + heights[index]!, z }, () => wick(part, 0.032));
  }));
});

const mapTable = prop((b, moving) => {
  slab(b, [-0.42, 0, -0.42], [0.42, 0.1, 0.42], 0, slabLook(DARK));
  slab(b, [-0.36, 0.1, -0.36], [0.36, 0.68, 0.36], 0.03, slabLook(SOFT));
  for (const panel of [south(0, 0.4, 0.36), north(0, 0.4, -0.36), east(0.36, 0.4, 0), west(-0.36, 0.4, 0)]) {
    louvres(b, panel, [0, 0.02], [0.4, 0.2], 3, of('graphiteDeep'), LIFT);
    glint(b, panel, [0, 0.2], [0.6, 0.024], 'green');
  }
  slab(b, [-0.5, 0.68, -0.5], [0.5, 0.78, 0.5], 0.025, slabLook(DARK));
  const map = floor(0, 0.78, 0);
  patch(b, map, [0, 0], [0.88, 0.88], lit('dimGreen'), LIFT);
  const coast: Outline = [[-0.42, -0.42], [0.06, -0.42], [0.14, -0.2], [-0.04, 0.02], [0.08, 0.22], [-0.1, 0.42], [-0.42, 0.42]];
  decal(b, map, coast, of('tealDeep'), LIFT * 2);
  ribbon(b, map, [[0.06, -0.42], [0.14, -0.2], [-0.04, 0.02], [0.08, 0.22], [-0.1, 0.42]], 0.024, lit('green'), { lift: LIFT * 3 });
  for (const share of [-0.22, 0, 0.22]) {
    patch(b, map, [share, 0], [0.008, 0.86], of('teal'), LIFT * 3);
    patch(b, map, [0, share], [0.86, 0.008], of('teal'), LIFT * 3);
  }
  ribbon(b, map, [[-0.34, -0.3], [-0.2, -0.06], [-0.26, 0.18], [-0.12, 0.3]], 0.016, lit('amber'), { lift: LIFT * 4 });
  for (const [x, z, hue] of [[-0.3, 0.26, 'hazard'], [-0.18, 0.06, 'ink'], [-0.26, -0.18, 'hazard'], [0.2, -0.24, 'crimson'], [0.3, 0.1, 'crimson']] as const) {
    barrel(b, [x, 0.78, z], [x, 0.9, z], [[0, 0.006, of('steelLight')], [0.6, 0.006, of('steelLight')], [0.62, 0.028, of(hue)], [1, 0.022, of(hue)]], { sides: 6, end: of(hue) });
  }
  moving([0.25, 0.785, -0.06], blink(2.6), (part) => hoop(part, floor(0, 0, 0), [0.05, 0.07], LIFT * 3, 10, { face: lit('red') }));
});

const radioSet = prop((b, moving) => {
  slab(b, [-0.4, 0, -0.48], [0.4, 0.06, -0.06], 0, slabLook(DARK));
  for (const x of [-0.36, 0.36]) slab(b, [x - 0.03, 0.06, -0.46], [x + 0.03, 0.72, -0.08], 0, slabLook(STEEL));
  slab(b, [-0.42, 0.72, -0.5], [0.42, 0.78, -0.04], 0, slabLook(STEEL));
  cuboid(b, [0.0, 0.08, -0.28], [0.44, 0.34, 0.3], 0.02, RUST);
  hatchTape(b, south(0, 0.25, -0.13), [0, 0], [0.36, 0.08]);
  const look: Finish = { face: of('leafDeep'), top: of('moss'), under: of('graphiteDeep'), side: of('leafDeep') };
  cuboid(b, [0, 0.78, -0.28], [0.74, 0.4, 0.34], 0.03, look);
  const face = south(0, 0.98, -0.11);
  readout(b, face, [-0.19, 0.06], [0.26, 0.17], 'amber', 6);
  for (const x of [0.06, 0.18, 0.3]) {
    barrel(b, [x, 1.05, -0.11], [x, 1.05, -0.07], [[0, 0.04, of('graphiteDeep')], [1, 0.034, of('graphiteLight')]], { sides: 7, end: of('graphiteLight') });
    patch(b, south(x, 1.065, -0.07), [0, 0], [0.01, 0.03], of('ink'), LIFT);
  }
  louvres(b, face, [0.19, -0.11], [0.26, 0.11], 3, of('graphiteDeep'), LIFT);
  cuboid(b, [-0.1, 1.18, -0.3], [0.48, 0.22, 0.26], 0.02, look);
  const upper = south(-0.1, 1.29, -0.17);
  for (const [index, neon] of (['green', 'amber', 'red', 'amber', 'green'] as const).entries()) glint(b, upper, [-0.16 + index * 0.08, 0.04], [0.036, 0.036], neon);
  patch(b, upper, [0, -0.04], [0.38, 0.05], of('graphiteDeep'), LIFT);
  pipe(b, [[0.26, 1.18, -0.38], [0.26, 1.7, -0.4], [0.3, 2.3, -0.42]], { radius: [0.02, 0.014, 0.008], sides: 4, paint: of('steelLight') });
  pipe(b, curve([[-0.3, 0.9, -0.1], [-0.34, 0.7, 0.0], [-0.2, 0.62, 0.02], [-0.22, 0.79, -0.06]], 2), { radius: 0.012, sides: 3, paint: of('rubber') });
  cuboid(b, [-0.22, 0.78, -0.07], [0.1, 0.05, 0.07], 0, DARK);
  moving([0.3, 2.28, -0.42], blink(2.7), (part) => beacon(part, [0, 0, 0], 'red', 0.024));
  moving([-0.19, 1.045, -0.05], drift('x', 0.09, 0.7), (part) => glint(part, south(0, 0, 0), [0, 0], [0.012, 0.14], 'red'));
});

function rifle(b: ModelBuilder, y: number, stock: Finish, neon: Neon): void {
  const z = -0.33;
  moulded(b, [[-0.42, y - 0.09], [-0.36, y - 0.1], [-0.16, y - 0.025], [-0.16, y + 0.045], [-0.42, y + 0.035]], z - 0.025, z + 0.025, 0, stock, [stock.side, stock.face]);
  slab(b, [-0.18, y - 0.03, z - 0.032], [0.1, y + 0.06, z + 0.032], 0, slabLook(SOFT));
  slab(b, [0.1, y - 0.012, z - 0.026], [0.27, y + 0.045, z + 0.026], 0, slabLook(stock));
  pipe(b, [[0.26, y + 0.018, z], [0.44, y + 0.018, z]], { radius: 0.016, sides: 5, paint: of('steelLight'), caps: of('graphiteDeep') });
  slab(b, [-0.02, y - 0.16, z - 0.02], [0.05, y - 0.03, z + 0.02], 0, slabLook(DARK));
  slab(b, [-0.13, y - 0.12, z - 0.02], [-0.08, y - 0.03, z + 0.02], 0, slabLook(DARK));
  slab(b, [-0.13, y + 0.06, z - 0.02], [0.05, y + 0.105, z + 0.02], 0, slabLook(DARK));
  glint(b, south(-0.02, y + 0.02, z + 0.032), [0, 0], [0.1, 0.02], neon);
}

const weaponRack = prop((b) => {
  slab(b, [-0.46, 0, -0.48], [0.46, 0.14, -0.1], 0, slabLook(DARK));
  slab(b, [-0.46, 0.14, -0.5], [0.46, 1.68, -0.45], 0, slabLook(GREY));
  for (const x of [-0.44, 0.44]) slab(b, [x - 0.03, 0.14, -0.5], [x + 0.03, 1.68, -0.28], 0, slabLook(DARK));
  slab(b, [-0.48, 1.66, -0.5], [0.48, 1.82, -0.24], 0.02, slabLook(AMBER));
  script(b, south(0, 1.74, -0.24), 'ARMS', { size: 0.09, lift: LIFT }, of('graphiteDeep'));
  for (const [y, stock, neon] of [[0.52, RUST, 'amber'], [0.92, TEAL, 'cyan'], [1.32, RUST, 'amber']] as const) {
    rifle(b, y, stock, neon);
    for (const x of [-0.28, 0.2]) slab(b, [x - 0.02, y - 0.09, -0.46], [x + 0.02, y - 0.05, -0.28], 0, slabLook(STEEL));
  }
  cable(b, [-0.06, 1.62, -0.28], [-0.06, 0.24, -0.28], 0, 0.02, of('steelLight'), 9);
  const lock = bolted(b, south(-0.06, 0.24, -0.34), [0, 0], [0.13, 0.15], 0.1, 0.02, CRIMSON);
  glint(b, lock, [0, 0], [0.04, 0.04], 'red');
});

const COUCHES: readonly Finish[] = [TEAL, PLUM, RUST, BLUE];

const sofa = prop((b, _moving, variant) => {
  const look = COUCHES[variant % COUCHES.length]!;
  for (const [x, z] of [[-0.4, 0.32], [0.4, 0.32], [-0.4, -0.32], [0.4, -0.32]] as const) slab(b, [x - 0.03, 0, z - 0.03], [x + 0.03, 0.1, z + 0.03], 0, slabLook(STEEL));
  slab(b, [-0.49, 0.1, -0.4], [0.49, 0.32, 0.4], 0.03, slabLook(look));
  for (const x of [-0.42, 0.42]) slab(b, [x - 0.075, 0.26, -0.38], [x + 0.075, 0.62, 0.42], 0.04, slabLook(look));
  b.at({ y: 0.32, z: -0.28, pitch: -0.14 }, () => slab(b, [-0.48, 0, -0.1], [0.48, 0.62, 0.08], 0.05, slabLook(look)));
  slab(b, [-0.34, 0.3, -0.16], [0.34, 0.44, 0.4], 0.04, slabLook({ ...look, side: look.face }));
  patch(b, floor(0.06, 0.44, 0.1), [0, 0], [0.34, 0.3], look.under, LIFT);
  b.at({ x: -0.22, y: 0.46, z: -0.08, yaw: 0.3, pitch: -0.5 }, () => slab(b, [-0.13, 0, -0.04], [0.13, 0.24, 0.04], 0.03, slabLook({ face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: of('hazardDeep') })));
});

const potPlant = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 9 + 5);
  hull(b, [ringAt(0, 0, 0, 0.17), ringAt(0, 0.36, 0, 0.24), ringAt(0, 0.42, 0, 0.24)], byFacing(ENAMEL), [null, of('barkDeep')]);
  hull(b, [ringAt(0, 0.1, 0, 0.202), ringAt(0, 0.16, 0, 0.212)], () => lit('dimCyan'));
  trunk(b, [0, 0.4, 0], [0.02, 0.84, 0], 0.028);
  for (let leaf = 0; leaf < 11; leaf++) {
    b.at({ y: 0.5 + leaf * 0.045, yaw: leaf * 2.4 }, () => b.at({ pitch: -dice(0.15, 0.4) - leaf * 0.05 }, () => {
      const [half, long] = [0.085, dice(0.32, 0.42)];
      const outline: Outline = [[0, 0.03], [half, long * 0.5], [half * 0.7, long * 0.8], [0, long], [-half * 0.7, long * 0.8], [-half, long * 0.5]];
      decal(b, panelAt([0, 0, 0], [0, 1, 0], [0, 0, 1]), outline.map(([x, y]): Pair => [x, y]), of(leaf % 3 ? 'leaf' : 'leafLight'), 0.008);
      decal(b, panelAt([0, 0, 0], [0, -1, 0], [0, 0, 1]), outline, of('leafDeep'), 0.008);
    }));
  }
  crown(b, dice, [0.03, 1.04, 0], [0.17, 0.18, 0.16], OAK, 6);
});

const parcelShelf = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 33 + 9);
  const shelves = [0.16, 0.6, 1.04, 1.48] as const;
  shelfFrame(b, 1.8, shelves, SOFT);
  slab(b, [-0.45, 1.8, -0.49], [0.45, 1.86, -0.1], 0, slabLook(AMBER));
  for (const [row, y] of shelves.entries()) {
    patch(b, south(-0.28, y - 0.02, -0.1), [0, 0], [0.12, 0.034], of('ink'), LIFT);
    let x = -0.36;
    while (x < 0.24) {
      const [wide, tall] = [dice(0.14, 0.28), dice(0.12, 0.32)];
      const express = (row * 3 + Math.round(x * 10) + 20) % 6 === 0;
      carton(b, [x + wide / 2, y, -0.28], [wide, tall, 0.26], express ? 'crimson' : pick(dice, ['straw', 'ochre', 'cream', 'straw'] as const), null);
      patch(b, south(x + wide / 2, y + tall / 2, -0.15), [0, 0], [0.024, tall], of(express ? 'ink' : 'strawDeep'), LIFT);
      patch(b, south(x + wide * 0.7, y + tall * 0.66, -0.15), [0, 0], [0.06, 0.05], of('ink'), LIFT * 2);
      x += wide + 0.03;
    }
  }
});

function transitCase(b: ModelBuilder, look: Finish, code: string, neon: Neon): void {
  cuboid(b, [0, 0.03, 0], [0.7, 0.5, 0.6], 0.045, look);
  slab(b, [-0.365, 0.32, -0.315], [0.365, 0.37, 0.315], 0, slabLook(DARK));
  for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) for (const y of [0, 0.46]) slab(b, [x - 0.07, y, z - 0.07], [x + 0.07, y + 0.1, z + 0.07], 0, slabLook(DARK));
  const label = south(0, 0.2, 0.3);
  patch(b, label, [-0.06, 0], [0.34, 0.15], of('enamel'), LIFT);
  script(b, slide(label, -0.06, 0), code, { size: fitted(code, 0.26, 0.09), lift: LIFT * 2 }, of('graphite'));
  glint(b, bolted(b, south(0.2, 0.34, 0.3), [0, 0], [0.12, 0.14], 0.04, 0.01, STEEL), [0, 0], [0.05, 0.05], neon);
  hatchTape(b, floor(0, 0.53, 0), [0, 0], [0.42, 0.1]);
}

const crateStack = prop((b, _moving, variant) => {
  b.at({ x: -0.06, z: -0.08, yaw: 0.05 }, () => transitCase(b, BLUE, 'M-04', 'green'));
  b.at({ x: 0.04, y: 0.56, z: -0.04, yaw: -0.2 + (variant % 3) * 0.1, scale: 0.84 }, () => transitCase(b, GREY, 'COOP', 'amber'));
  b.at({ x: -0.06, y: 1.03, z: -0.06, yaw: 0.34, scale: 0.6 }, () => transitCase(b, PLUM, 'LIN', 'red'));
  b.at({ x: 0.24, z: 0.36, yaw: 0.5 }, () => carton(b, [0, 0, 0], [0.24, 0.18, 0.18], 'straw'));
});

const storageLocker = prop((b, moving, variant) => {
  slab(b, [-0.42, 0, -0.48], [0.42, 0.08, -0.02], 0, slabLook(DARK));
  slab(b, [-0.44, 0.08, -0.5], [0.44, 1.62, -0.04], 0.025, slabLook(variant % 2 ? BLUE : SOFT));
  for (const x of [-0.21, 0.21]) {
    const door = bolted(b, south(x, 0.84, -0.04), [0, 0], [0.39, 1.42], 0.05, 0.02, variant % 2 ? BLUE : STEEL);
    louvres(b, door, [0, 0.5], [0.22, 0.2], 4, of('graphiteDeep'), LIFT);
    louvres(b, door, [0, -0.54], [0.22, 0.12], 2, of('graphiteDeep'), LIFT);
    const grip = bolted(b, door, [x < 0 ? 0.12 : -0.12, 0.06], [0.06, 0.26], 0.03, 0.01, DARK);
    glint(b, grip, [0, 0.07], [0.03, 0.04], x < 0 ? 'green' : 'cyan');
    patch(b, door, [0, 0.26], [0.18, 0.08], of('cream'), LIFT);
    for (const [u, v, long] of [[-0.06, -0.2, 0.12], [0.05, -0.32, 0.08]] as const) patch(b, door, [u, v], [long, 0.012], of('graphiteLight'), LIFT);
  }
  const sign = bolted(b, south(0, 1.79, -0.3), [0, 0], [0.82, 0.3], 0.24, 0.025, DARK);
  plate(b, sign, [0, 0], [0.72, 0.22], 0.04, of('glass'));
  script(b, sign, 'KIT', { x: -0.08, size: 0.15, lift: LIFT * 2 }, lit('cyan'));
  moving([0.26, 1.79, -0.06], blink(1.7, 0, -0.5), (part) => mark(part, south(0, 0, 0), 'chevron', { size: 0.07, weight: 0.024, lift: LIFT * 2 }, lit('amber')));
});

const labBench = prop((b, moving, variant) => {
  slab(b, [-0.48, 0, -0.4], [0.48, 0.08, 0.32], 0, slabLook(DARK));
  slab(b, [-0.5, 0.08, -0.42], [0.5, 0.82, 0.36], 0, slabLook(ENAMEL));
  for (const x of [-0.25, 0.25]) for (const [y, tall] of [[0.3, 0.38], [0.65, 0.24]] as const) {
    const door = bolted(b, south(x, y, 0.36), [0, 0], [0.45, tall], 0.025, 0.012, ENAMEL);
    patch(b, door, [0, tall * 0.3], [0.14, 0.024], of('steel'), LIFT);
  }
  slab(b, [-0.5, 0.82, -0.44], [0.5, 0.89, 0.42], 0, slabLook(DARK));
  glint(b, south(0, 0.855, 0.42), [0, 0], [0.96, 0.02], 'cyan');
  slab(b, [-0.5, 0.89, -0.46], [0.5, 1.24, -0.42], 0, slabLook(GREY));
  slab(b, [-0.5, 1.22, -0.46], [0.5, 1.26, -0.28], 0, slabLook(STEEL));
  glint(b, south(0, 1.18, -0.42), [0, 0], [0.9, 0.022], 'cold');
  for (const [x, paint] of [[-0.38, of('leafLight')], [-0.26, lit('dimViolet')], [-0.14, of('shardLight')], [0.02, of('hazard')], [0.14, of('ink')]] as const) bottle(b, [x, 1.26, -0.37], 0.04, 0.17, paint);
  const kind = variant % 3;
  if (kind !== 1) {
    barrel(b, [-0.28, 0.89, 0.02], [-0.28, 1.08, 0.02], [[0, 0.1, lit(kind ? 'dimGreen' : 'dimPink')], [0.42, 0.075, lit(kind ? 'dimGreen' : 'dimPink')], [0.44, 0.075, pane('ink', 0.4)], [0.74, 0.03, pane('ink', 0.4)], [1, 0.036, pane('ink', 0.5)]], { sides: 8 });
    moving([-0.28, 0.93, 0.02], rise(0.09, 0.9), (part) => slab(part, [-0.014, 0, 0.07], [0.014, 0.028, 0.098], 0, lit(kind ? 'green' : 'pink')));
  } else {
    slab(b, [-0.42, 0.89, -0.16], [-0.1, 0.95, 0.2], 0, slabLook(STEEL));
    patch(b, floor(-0.26, 0.95, 0.02), [0, 0], [0.28, 0.32], of('graphiteDeep'), LIFT);
    for (const [x, z] of [[-0.34, -0.06], [-0.22, 0.04], [-0.3, 0.12], [-0.18, -0.08]] as const) pipe(b, curve([[x, 0.95, z], [x + 0.03, 1.02, z + 0.02], [x - 0.02, 1.08, z - 0.03]], 2), { radius: 0.012, sides: 3, paint: of('ink') });
  }
  b.at({ x: 0.26, y: 0.89, z: -0.16, yaw: -0.24 }, () => {
    slab(b, [-0.17, 0, -0.12], [0.17, 0.05, 0.14], 0, slabLook(ENAMEL));
    b.at({ y: 0.05, z: -0.06, pitch: -0.2 }, () => {
      slab(b, [-0.17, 0, -0.04], [0.17, 0.24, 0.02], 0.012, slabLook(ENAMEL));
      screen(b, south(0, 0.12, 0.02), [0.28, 0.18], 'cyan', variant + 4);
    });
  });
  hoop(b, floor(0.02, 0.89, 0.24), [0.036, 0.048], LIFT, 8, { face: of('barkDeep') });
  paper(b, floor(0.3, 0.89, 0.22), [0, 0], [0.18, 0.2], 3);
});

const washer = prop((b, moving, variant) => {
  slab(b, [-0.4, 0, -0.4], [0.4, 0.07, 0.3], 0, slabLook(DARK));
  slab(b, [-0.42, 0.07, -0.42], [0.42, 0.96, 0.34], 0.03, slabLook(ENAMEL));
  const face = south(0, 0.5, 0.34);
  const strip = bolted(b, face, [0, 0.34], [0.76, 0.16], 0.03, 0.015, SOFT);
  glint(b, strip, [-0.24, 0], [0.18, 0.08], 'dimCyan');
  glint(b, strip, [-0.27, 0.0], [0.07, 0.03], 'cold', LIFT * 2);
  for (const [x, neon] of [[0.02, 'green'], [0.1, 'amber']] as const) glint(b, strip, [x, 0], [0.035, 0.035], neon);
  patch(b, strip, [0.27, 0], [0.12, 0.09], of('graphiteDeep'), LIFT);
  patch(b, strip, [0.27, 0], [0.014, 0.06], of('steelLight'), LIFT * 2);
  hoop(b, slide(face, 0, -0.08), [0.2, 0.28], 0.05, 12, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep') });
  disc(b, slide(face, 0, -0.08), 0.21, 12, of('blueDeep'), LIFT);
  slab(b, [0.24, 0.36, 0.38], [0.29, 0.48, 0.42], 0, slabLook(DARK));
  const wash = ([['crimson', 'cream', 'tealLight'], ['ink', 'blueLight', 'enamelDeep'], ['ochre', 'plumLight', 'cream']] as const)[variant % 3]!;
  moving([0, 0.42, 0.34], spin(variant % 4 === 3 ? 0 : -2.6, 'z'), (part) => {
    for (const [index, hue] of wash.entries()) {
      const angle = (index / 3) * Math.PI * 2;
      const at = (reach: number, turn: number): Pair => [Math.cos(angle + turn) * reach, Math.sin(angle + turn) * reach];
      decal(part, south(0, 0, 0), [at(0.02, 0), at(0.17, -0.62), at(0.19, 0), at(0.15, 0.7)], of(hue), LIFT * 2);
    }
  });
});

const keycardReader = prop((b, moving) => {
  const box = bolted(b, onWall(0, 1.14), [0, 0], [0.26, 0.38], 0.09, 0.025, ENAMEL);
  patch(b, box, [0, 0.11], [0.2, 0.09], of('glass'), LIFT);
  patch(b, box, [-0.045, 0.11], [0.08, 0.05], lit('dimGreen'), LIFT * 2);
  const slot = bolted(b, box, [0.02, -0.07], [0.16, 0.18], 0.05, 0.015, DARK);
  patch(b, slot, [0, 0], [0.03, 0.15], of('graphiteDeep'), LIFT);
  mark(b, slot, 'chevron', { x: -0.05, size: 0.04, weight: 0.012, lift: LIFT }, of('hazard'));
  pipe(b, [[0, 1.32, WALL + 0.04], [0, 1.9, WALL + 0.04]], { radius: 0.02, sides: 4, paint: of('graphiteLight') });
  moving([0.05, 1.25, WALL + 0.09], blink(2.1, 0, -0.4), (part) => glint(part, south(0, 0, 0), [0, 0], [0.07, 0.05], 'red', LIFT * 2));
});

const liftDoor = prop((b, moving) => {
  slab(b, [-0.5, 0, WALL], [0.5, 2.16, WALL + 0.06], 0, slabLook(DARK));
  for (const x of [-0.45, 0.45]) {
    slab(b, [x - 0.05, 0, WALL + 0.06], [x + 0.05, 1.78, WALL + 0.2], 0.015, slabLook(ENAMEL));
    glint(b, south(x, 0.9, WALL + 0.2), [0, 0], [0.026, 1.5], 'cyan');
  }
  for (const x of [-0.2, 0.2]) {
    const leaf = bolted(b, south(x, 0.88, WALL + 0.06), [0, 0], [0.39, 1.72], 0.03, 0.015, STEEL);
    plate(b, leaf, [0, 0.42], [0.26, 0.5], 0.04, of('graphiteLight'));
    plate(b, leaf, [0, -0.34], [0.26, 0.72], 0.04, of('graphiteLight'));
    patch(b, leaf, [x < 0 ? 0.17 : -0.17, 0], [0.03, 1.6], of('graphiteDeep'), LIFT);
  }
  hatchTape(b, south(0, 0.09, WALL + 0.09), [0, 0], [0.76, 0.1]);
  const head = bolted(b, south(0, 1.97, WALL + 0.06), [0, 0], [1, 0.38], 0.2, 0.03, DARK);
  plate(b, head, [0, 0], [0.88, 0.27], 0.04, of('glass'));
  script(b, head, 'LIFT', { x: -0.12, size: 0.17, lift: LIFT * 2 }, lit('amber'));
  const call = bolted(b, south(0.45, 1.1, WALL + 0.2), [0, 0], [0.12, 0.24], 0.03, 0.01, DARK);
  glint(b, call, [0, 0.05], [0.05, 0.05], 'red');
  patch(b, call, [0, -0.05], [0.05, 0.05], of('steel'), LIFT);
  moving([0.3, 1.97, WALL + 0.26], pump('y', -0.035, 1.6), (part) => mark(part, south(0, 0.017, 0), 'chevron', { size: 0.1, weight: 0.032, lift: LIFT * 2 }, lit('red')));
});

const refinery = prop((b, moving) => {
  cuboid(b, [0, 0, -0.04], [0.92, 0.12, 0.84], 0.03, DARK);
  moulded(b, chamfered([0, 0.62], [0.84, 1.0], 0.1), -0.42, 0.3, 0.04, SOFT);
  const face = south(0, 0.62, 0.3);
  const bay = bolted(b, face, [0, 0.02], [0.6, 0.52], 0.06, 0.03, DARK);
  plate(b, bay, [0, 0], [0.48, 0.4], 0.06, lit('orange'));
  decal(b, bay, [[-0.14, -0.2], [0.14, -0.2], [0.18, 0.04], [-0.18, 0.04]], of('graphiteDeep'), LIFT * 2);
  patch(b, bay, [0, 0.03], [0.3, 0.05], lit('warm'), LIFT * 3);
  chevronRow(b, face, [0, 0.38], 6, [0.12, 0.09], of('hazard'));
  for (const x of [-0.3, 0.3]) glint(b, face, [x, -0.39], [0.07, 0.04], x < 0 ? 'green' : 'amber');
  louvres(b, face, [0, -0.39], [0.36, 0.09], 2, of('graphiteDeep'), LIFT);
  cuboid(b, [0, 1.12, -0.06], [0.72, 0.1, 0.6], 0.02, STEEL);
  hull(b, [ringAt(0, 1.22, -0.1, 0.27), ringAt(0, 1.42, -0.1, 0.18)], byFacing(DARK), [null, of('graphite')]);
  stack(b, [0, 1.4, -0.1], 0.13, 0.66);
  for (const [y, hue] of [[1.24, 'rust'], [1.32, 'rustLight']] as const) hoop(b, floor(0, y, -0.1), [0.22, 0.3], 0.05, 10, { face: of(hue), outer: of(hue), inner: of('rustDeep') });
  run(b, [[0.36, 0.3, -0.36], [0.36, 1.36, -0.36], [0.12, 1.36, -0.2]], 0.045, 'hazard', 'graphiteLight');
  const dial = east(0.42, 0.72, -0.02);
  disc(b, dial, 0.11, 9, of('ink'), 0.02);
  ribbon(b, dial, [[0, 0], [0.05, 0.05]], 0.016, of('crimson'), { lift: 0.03 });
  moving([0, 0.67, 0.36], blink(4.4, 0, -0.2), (part) => {
    for (const [x, y] of [[-0.12, 0.08], [0.03, 0.12], [0.13, 0.07]] as const) decal(part, south(0, 0, 0), [[x - 0.035, y - 0.03], [x + 0.035, y - 0.03], [x, y + 0.06]], lit('amber'), LIFT * 4);
  });
});

const fabricator = prop((b, moving) => {
  for (const x of [-0.36, 0.36]) cuboid(b, [x, 0, 0], [0.16, 0.12, 0.7], 0.02, STEEL);
  cuboid(b, [0, 0.12, 0], [0.88, 0.62, 0.72], 0.04, DARK);
  const face = south(0, 0.43, 0.36);
  plate(b, face, [0, 0], [0.72, 0.44], 0.05, of('graphiteDeep'));
  glint(b, face, [0, 0.25], [0.72, 0.026], 'cyan');
  for (const [x, neon] of [[-0.26, 'cyan'], [-0.18, 'green'], [0.26, 'amber']] as const) glint(b, face, [x, 0.12], [0.045, 0.045], neon, LIFT * 2);
  louvres(b, face, [0, -0.08], [0.5, 0.16], 3, of('graphiteLight'), LIFT * 2);
  slab(b, [-0.48, 0.74, -0.4], [0.48, 0.82, 0.42], 0.02, slabLook(ENAMEL));
  const deck = floor(0, 0.82, 0.06);
  plate(b, deck, [0.04, 0], [0.52, 0.46], 0.05, of('graphite'));
  for (const x of [-0.16, 0.24]) patch(b, deck, [x, 0], [0.024, 0.4], of('steelLight'), LIFT * 2);
  outlined(b, deck, [0.04, 0], [0.24, 0.24], 0.04, 0.02, lit('dimCyan'), LIFT * 2);
  cuboid(b, [0.04, 0.82, 0.06], [0.14, 0.05, 0.14], 0.01, AMBER);
  b.at({ x: -0.33, y: 0.82, z: 0.16, yaw: 0.4 }, () => {
    slab(b, [-0.09, 0, -0.06], [0.09, 0.15, 0.03], 0, slabLook(SOFT));
    screen(b, panelAt([0, 0.09, 0.03], [0, 0.1, 1]), [0.14, 0.1], 'cyan', 5);
  });
  cuboid(b, [0.04, 0.82, -0.28], [0.22, 0.86, 0.18], 0.03, SOFT);
  hatchTape(b, south(0.04, 1.0, -0.19), [0, 0], [0.18, 0.08]);
  slab(b, [-0.12, 1.58, -0.34], [0.2, 1.74, 0.24], 0.03, slabLook(ENAMEL));
  cable(b, [0.12, 1.7, -0.3], [0.36, 0.84, -0.34], 0.1, 0.02);
  for (const x of [-0.42, 0.42]) slab(b, [x - 0.03, 0.82, 0.26], [x + 0.03, 0.92, 0.36], 0, slabLook(CRIMSON));
  moving([0.04, 1.3, 0.06], pump('y', -0.28, 1.5), (part) => {
    slab(part, [-0.03, 0, -0.03], [0.03, 0.36, 0.03], 0, slabLook(STEEL));
    slab(part, [-0.09, -0.06, -0.09], [0.09, 0.04, 0.09], 0.02, slabLook(AMBER));
    slab(part, [-0.05, -0.11, -0.05], [0.05, -0.06, 0.05], 0, lit('cyan'));
  });
});

const synthesiser = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.88, 0.56, 0.76], 0.04, ENAMEL);
  const face = south(0, 0.3, 0.38);
  readout(b, face, [-0.2, 0.04], [0.28, 0.2], 'pink', 7);
  for (const [x, neon] of [[0.08, 'green'], [0.18, 'amber'], [0.28, 'pink']] as const) {
    barrel(b, [x, 0.38, 0.38], [x, 0.38, 0.42], [[0, 0.035, of('graphite')], [1, 0.03, of('graphiteLight')]], { sides: 7, end: lit(neon) });
  }
  patch(b, face, [0.18, -0.08], [0.3, 0.07], of('graphiteDeep'), LIFT);
  glint(b, south(0, 0.05, 0.38), [0, 0], [0.76, 0.025], 'pink');
  slab(b, [-0.44, 0.56, -0.36], [0.44, 0.61, 0.32], 0.02, slabLook(DARK));
  for (const [x, z, tall, neon, dim] of [[-0.2, -0.08, 0.78, 'pink', 'dimPink'], [0.2, -0.04, 0.62, 'violet', 'dimViolet']] as const) {
    const fill = tall * 0.68;
    barrel(b, [x, 0.61, z], [x, 0.61 + tall, z], [[0, 0.17, of('steel')], [0.07, 0.17, of('steel')], [0.071, 0.14, lit(dim)], [fill / tall, 0.14, lit(dim)], [fill / tall + 0.001, 0.145, pane('ink', 0.3)], [0.93, 0.145, pane('ink', 0.3)], [0.931, 0.17, of('graphiteLight')], [1, 0.15, of('steel')]], { sides: 9, end: of('steelLight') });
    glint(b, south(x, 0.61 + tall * 0.4, z + 0.135), [-0.05, 0], [0.024, tall * 0.4], 'cold');
    for (const phase of [0, 0.5]) moving([x + phase * 0.08 - 0.02, 0.7, z + 0.132], rise(fill - 0.12, 0.45, phase), (part) => disc(part, south(0, 0, 0), 0.026, 6, lit(neon), LIFT * 2));
  }
  pipe(b, curve([[-0.2, 1.38, -0.08], [-0.16, 1.56, -0.08], [0.12, 1.5, -0.06], [0.2, 1.22, -0.04]], 2), { radius: 0.024, sides: 5, paint: of('rubber') });
  run(b, [[0.36, 0.6, -0.28], [0.36, 1.1, -0.28], [0.2, 1.1, -0.2]], 0.03, 'steelLight');
  barrel(b, [0.34, 0.61, 0.22], [0.34, 0.72, 0.22], [[0, 0.05, of('graphite')], [0.7, 0.04, of('graphiteLight')], [1, 0.02, of('graphiteLight')]], { sides: 6 });
  moving([0.34, 0.72, 0.22], flicker(1.6), (part) => hull(part, [ringAt(0, 0, 0, 0.018), ringAt(0, 0.04, 0, 0.026), ringAt(0, 0.12, 0, 0.006)], () => lit('cyan')));
});

const cooker = prop((b, moving) => {
  slab(b, [-0.42, 0, -0.4], [0.42, 0.08, 0.32], 0, slabLook(DARK));
  cuboid(b, [0, 0.08, -0.02], [0.88, 0.74, 0.78], 0.03, STEEL);
  const face = south(0, 0.45, 0.37);
  const door = bolted(b, face, [0, -0.08], [0.7, 0.44], 0.05, 0.025, DARK);
  plate(b, door, [0, -0.02], [0.5, 0.24], 0.04, lit('dimWarm'));
  glint(b, door, [0, -0.1], [0.44, 0.03], 'orange', LIFT * 2);
  pipe(b, [[-0.28, 0.555, 0.42], [-0.26, 0.565, 0.48], [0.26, 0.565, 0.48], [0.28, 0.555, 0.42]], { radius: 0.016, sides: 4, paint: of('steelLight') });
  for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) barrel(b, [x, 0.73, 0.37], [x, 0.73, 0.41], [[0, 0.038, of('graphite')], [1, 0.03, of('ink')]], { sides: 6, end: of('ink') });
  slab(b, [-0.46, 0.82, -0.42], [0.46, 0.87, 0.4], 0, slabLook(DARK));
  slab(b, [-0.46, 0.87, -0.46], [0.46, 1.42, -0.4], 0, slabLook(SOFT));
  slab(b, [-0.46, 1.38, -0.46], [0.46, 1.46, -0.22], 0, slabLook(AMBER));
  for (const [x, z] of [[-0.23, 0.1], [0.24, 0.14], [0.22, -0.2]] as const) hoop(b, floor(x, 0.87, z), [0.09, 0.13], 0.02, 8, { face: of('graphiteLight'), outer: of('graphiteLight'), inner: lit('dimCyan') });
  hull(b, [ringAt(-0.23, 0.9, 0.1, 0.08), ringAt(-0.23, 0.96, 0.1, 0.18), ringAt(-0.23, 0.99, 0.1, 0.2)], byFacing(DARK), [of('graphiteDeep'), of('graphiteDeep')]);
  disc(b, floor(-0.23, 0.99, 0.1), 0.14, 7, of('ochre'), LIFT);
  for (const [x, z, hue] of [[-0.27, 0.07, 'leafLight'], [-0.18, 0.12, 'crimson'], [-0.24, 0.16, 'leafLight']] as const) patch(b, floor(x, 0.99, z), [0, 0], [0.04, 0.04], of(hue), LIFT * 2);
  pipe(b, [[-0.35, 0.98, 0.2], [-0.5, 1.02, 0.36]], { radius: 0.018, sides: 4, paint: of('bark') });
  barrel(b, [0.22, 0.89, -0.18], [0.22, 1.18, -0.18], [[0, 0.16, of('enamelDeep')], [0.9, 0.16, of('enamel')], [1, 0.175, of('enamel')]], { sides: 9, end: of('hazardDeep') });
  for (const x of [0.04, 0.4]) slab(b, [x - 0.03, 1.06, -0.21], [x + 0.03, 1.09, -0.15], 0, slabLook(DARK));
  moving([0.24, 0.885, 0.14], flicker(1.9), (part) => {
    for (let jet = 0; jet < 6; jet++) {
      const angle = (jet / 6) * Math.PI * 2;
      part.at({ x: Math.cos(angle) * 0.075, z: Math.sin(angle) * 0.075 }, () => hull(part, [ringAt(0, 0, 0, 0.018), ringAt(0, 0.055, 0, 0.004)], () => lit('cyan')));
    }
  });
  steam(moving, [0.22, 1.22, -0.18], 0.6, 0.09);
});

const shipRadio = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.7, 0.1, 0.58], 0.03, DARK);
  hull(b, [ringAt(0, 0.1, 0, 0.2), ringAt(0, 0.7, 0, 0.13)], byFacing(TEAL));
  hoop(b, floor(0, 0.36, 0), [0.14, 0.2], 0.05, 8, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  cuboid(b, [0, 0.7, 0], [0.8, 0.62, 0.42], 0.05, { face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: of('hazardDeep') });
  const face = south(0, 1.01, 0.21);
  plate(b, face, [0, 0], [0.68, 0.5], 0.05, of('graphiteDeep'));
  readout(b, face, [-0.13, 0.08], [0.32, 0.22], 'cyan', 13);
  script(b, slide(face, 0.21, 0.12), '13', { size: 0.13, lift: LIFT * 2 }, lit('amber'));
  for (const x of [0.15, 0.27]) barrel(b, [x, 0.96, 0.21], [x, 0.96, 0.26], [[0, 0.045, of('steel')], [1, 0.038, of('steelLight')]], { sides: 7, end: of('steelLight') });
  louvres(b, face, [-0.13, -0.14], [0.32, 0.12], 3, of('steel'), LIFT * 2);
  glint(b, face, [0.21, -0.17], [0.2, 0.04], 'green', LIFT * 2);
  for (const x of [-0.34, 0.34]) slab(b, [x - 0.03, 1.3, -0.04], [x + 0.03, 1.44, 0.04], 0, slabLook(DARK));
  slab(b, [-0.37, 1.42, -0.05], [0.37, 1.48, 0.05], 0.015, slabLook(DARK));
  const horn = bolted(b, east(0.4, 1.0, 0.02), [0, 0], [0.14, 0.3], 0.06, 0.02, DARK);
  patch(b, horn, [0, 0.08], [0.08, 0.06], of('steel'), LIFT);
  pipe(b, curve([[0.44, 0.88, 0.04], [0.52, 0.6, 0.12], [0.4, 0.36, 0.2], [0.24, 0.6, 0.2]], 3), { radius: 0.016, sides: 4, paint: of('rubber') });
  pipe(b, [[0.22, 1.3, -0.12], [0.22, 2.1, -0.12]], { radius: [0.024, 0.012], sides: 4, paint: of('steelLight') });
  for (const y of [1.66, 1.84]) slab(b, [0.06 + (y - 1.66) * 0.3, y, -0.132], [0.38 - (y - 1.66) * 0.3, y + 0.022, -0.108], 0, of('steelLight'));
  moving([0.22, 2.06, -0.12], blink(2.2, 0, -0.3), (part) => beacon(part, [0, 0, 0], 'red', 0.05));
});

export const ROOMS = {
  counter, shelving, table, chair, bed, barBack, barStool, arcadeCabinet, breadOven, breadRack, filingCabinet, desk, pew, altar, candleStand, mapTable, radioSet, weaponRack, sofa, potPlant, parcelShelf, crateStack, storageLocker, labBench, washer, keycardReader, liftDoor, refinery, fabricator, synthesiser, cooker, shipRadio,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
