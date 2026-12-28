import type { ItemIconShape } from '@containment/shared';
import { ModelBuilder, type Paint } from './kit/builder.ts';
import { ITEM_SLOTS, type TintSlots } from '../src/lowpoly/itemTint.ts';
import type { ModelData, Point } from '../src/lowpoly/model.ts';
import { barrel, byFacing, chamfered, curve, disc, hoop, hull, patch, pipe, plate, plateLook, ribbon, slab, slabLook, type Finish, type Panel } from './kit/hardware.ts';
import { diceOf } from './props/kit.ts';
import { lump, spike } from './props/growth.ts';
import { cross, cuboid, DARK, floor, glint, hatchTape, LIFT, lit, moulded, of, pane, slide, SOFT, south, STEEL, west, type Pair } from './kit/scenery.ts';
import { mark } from './kit/signage.ts';

interface Tint {
  readonly body: Finish;
  readonly trim: Finish;
  readonly bodyGlow: Paint;
  readonly trimGlow: Paint;
}

type ItemShape = (b: ModelBuilder, tint: Tint) => void;

const finishOf = ({ face, top, under, side }: TintSlots): Finish => ({ face: { colour: face }, top: { colour: top }, under: { colour: under }, side: { colour: side } });

const SLOTS: Tint = {
  body: finishOf(ITEM_SLOTS.body),
  trim: finishOf(ITEM_SLOTS.trim),
  bodyGlow: { colour: ITEM_SLOTS.body.face, glow: true },
  trimGlow: { colour: ITEM_SLOTS.trim.face, glow: true },
};

const TURN = Math.PI * 2;
const around = (count: number, radius: number, turn = 0): readonly Pair[] =>
  Array.from({ length: count }, (_, index) => [Math.cos(turn + (index / count) * TURN) * radius, Math.sin(turn + (index / count) * TURN) * radius]);

function gear(b: ModelBuilder, [x, y, z]: Point, radius: number, teeth: number, depth: number, look: Finish): void {
  hoop(b, south(x, y, z - depth / 2), [radius * 0.34, radius * 0.86], depth, teeth, { face: look.face, outer: look.under, inner: look.under, back: look.side });
  for (let tooth = 0; tooth < teeth; tooth++) {
    b.at({ x, y, z, roll: (tooth / teeth) * TURN }, () => slab(b, [radius * 0.8, -radius * 0.13, -depth / 2], [radius, radius * 0.13, depth / 2], 0, slabLook(look)));
  }
}

const bolt = (b: ModelBuilder, panel: Panel, at: Pair, size = 0.035): void => disc(b, slide(panel, at[0], at[1]), size, 6, of('graphiteDeep'), LIFT);

const bowl: ItemShape = (b, { body, trim }) => {
  barrel(b, [0, 0, 0], [0, 0.44, 0], [[0, 0.2, of('graphite')], [0.12, 0.2, of('graphite')], [0.34, 0.4, of('graphite')], [0.8, 0.5, of('teal')], [0.88, 0.5, of('graphite')], [1, 0.5, of('graphite')]], { sides: 12, flat: true });
  hoop(b, floor(0, 0.37, 0), [0.44, 0.5], 0.07, 12, { face: of('graphiteLight'), inner: of('graphiteDeep') });
  disc(b, floor(0, 0.37, 0), 0.46, 12, body.face);
  for (const [index, [x, z]] of around(5, 0.18, 0.5).entries()) {
    pipe(b, curve([[x - 0.14, 0.36, z], [x, 0.44 + (index % 2) * 0.03, z + 0.12], [x + 0.14, 0.4, z - 0.02], [x + 0.02, 0.38, z - 0.14]], 3), { radius: 0.03, sides: 4, paint: index % 2 ? body.top : trim.top });
  }
  for (const [x, z] of around(3, 0.27, 2.2)) hull(b, lump(diceOf(x * 91), [x, 0.4, z], [0.08, 0.05, 0.07], 6, [[-0.6, 0.7], [0.2, 1], [0.8, 0.4]]), byFacing(trim), [null, trim.top]);
  for (const side of [-1, 1]) {
    pipe(b, [[0.12 + side * 0.05, 0.36, 0.1], [0.56 + side * 0.03, 0.82, -0.34]], { radius: 0.022, sides: 4, paint: of('crimson'), caps: of('cream') });
  }
};

const cell: ItemShape = (b, { body, trim }) => {
  gear(b, [-0.16, 0.36, 0], 0.36, 10, 0.12, body);
  gear(b, [0.28, 0.24, 0.12], 0.24, 8, 0.1, trim);
  b.at({ x: 0.3, y: 0.58, z: 0.02, roll: 0.6 }, () => {
    barrel(b, [0, -0.2, 0], [0, 0.2, 0], [[0, 0.06, body.face], [0.8, 0.06, body.face], [0.8, 0.11, body.top], [1, 0.11, body.top]], { sides: 6, flat: true, start: body.under, end: body.top });
  });
};

const coil: ItemShape = (b, { body, trim }) => {
  barrel(b, [-0.36, 0.34, 0], [0.36, 0.34, 0], [[0, 0.12, trim.face], [1, 0.12, trim.face]], { sides: 8, flat: true, start: of('graphiteDeep'), end: of('graphiteDeep') });
  for (let turn = 0; turn < 6; turn++) {
    const x = -0.24 + turn * 0.096;
    barrel(b, [x - 0.044, 0.34, 0], [x + 0.044, 0.34, 0], [[0, 0.27, body.under], [0.28, 0.32, body.face], [0.72, 0.32, body.top], [1, 0.27, body.under]], { sides: 10, flat: true, start: body.under, end: body.under });
  }
  for (const x of [-0.33, 0.33]) barrel(b, [x - 0.03, 0.34, 0], [x + 0.03, 0.34, 0], [[0, 0.36, of('graphite')], [1, 0.36, of('graphite')]], { sides: 10, flat: true, start: of('graphiteLight'), end: of('graphiteLight') });
  pipe(b, curve([[0.2, 0.62, 0.14], [0.34, 0.74, 0.24], [0.52, 0.52, 0.26], [0.5, 0.2, 0.34]], 3), { radius: 0.03, sides: 5, paint: body.top, caps: body.face });
};

const credits: ItemShape = (b, { body, trim }) => {
  for (const [index, [x, z, turn]] of ([[0, 0, 0.1], [0.05, -0.02, -0.12], [-0.04, 0.03, 0.2]] as const).entries()) {
    b.at({ x, y: index * 0.13, z, yaw: turn }, () => {
      barrel(b, [0, 0, 0], [0, 0.1, 0], [[0, 0.38, body.side], [0.5, 0.42, body.face], [1, 0.38, trim.face]], { sides: 8, flat: true, start: trim.under, end: body.top });
    });
  }
  b.at({ x: 0.08, y: 0.42, z: 0.1, pitch: -1.15, yaw: 0.2 }, () => {
    barrel(b, [0, 0, -0.05], [0, 0, 0.05], [[0, 0.4, body.side], [0.5, 0.44, body.face], [1, 0.4, trim.face]], { sides: 8, flat: true, start: trim.under, end: body.top });
    hoop(b, south(0, 0, 0.05), [0.3, 0.34], LIFT, 8, { face: trim.face });
    mark(b, south(0, 0, 0.05), 'mcorp', { size: 0.32, weight: 0.075, lift: LIFT }, of('graphiteDeep'));
  });
};

const dish: ItemShape = (b, { body, trim }) => {
  moulded(b, chamfered([0, 0.06], [1, 0.12], 0.05), -0.32, 0.32, 0.03, DARK);
  slab(b, [-0.43, 0.1, -0.26], [0.43, 0.13, 0.26], 0, slabLook(SOFT));
  hull(b, lump(diceOf(5), [-0.1, 0.16, 0], [0.32, 0.13, 0.22], 9, [[-0.3, 0.86], [0.2, 1], [0.9, 0.7]], 0.12), byFacing(body), [null, body.top]);
  for (const x of [-0.26, -0.12, 0.02]) patch(b, floor(x, 0.3, 0), [0, 0], [0.03, 0.26], body.under, LIFT);
  for (const [index, [x, z]] of around(4, 0.08, 0.4).entries()) hull(b, lump(diceOf(index + 20), [0.31 + x, 0.15, z], [0.09, 0.1, 0.09], 6, [[0, 0.8], [0.5, 1], [1, 0.4]]), byFacing(trim), [null, trim.top]);
};

const eel: ItemShape = (b, { body, trim }) => {
  const path = curve([[-0.5, 0.1, 0.18], [-0.26, 0.14, -0.2], [0.08, 0.14, -0.14], [0.3, 0.14, 0.14], [0.04, 0.16, 0.3], [-0.2, 0.24, 0.14], [-0.06, 0.36, -0.06], [0.2, 0.46, 0]], 4);
  const thick = path.map((_, index) => 0.035 + 0.1 * Math.min(1, index / 9));
  pipe(b, path, { radius: thick, sides: 7, paint: (segment) => (segment % 4 === 1 ? trim.face : segment % 2 ? body.face : body.top), caps: body.under });
  b.at({ x: 0.27, y: 0.48, z: 0.01, yaw: 0.1 }, () => {
    hull(b, [[-0.1, 0.13], [0.1, 0.12], [0.24, 0.05]].map(([x, half]) => around(7, half!).map(([z, y]): Point => [x!, y * 0.8, z])), byFacing(body), [body.under, body.under]);
    for (const z of [-0.09, 0.09]) barrel(b, [0.06, 0.06, z], [0.06, 0.08, z * 1.25], [[0, 0.034, lit('lime')], [1, 0.026, lit('lime')]], { sides: 6, flat: true, end: of('graphiteDeep') });
  });
};

const fibre: ItemShape = (b, { body, trim }) => {
  const dice = diceOf(31);
  for (let strand = 0; strand < 15; strand++) {
    const [x, z] = around(15, 0.05 + (strand % 3) * 0.055, strand)[strand]!;
    const top: Point = [x * 2.1 + dice(-0.05, 0.05), 0.94 + dice(-0.1, 0.06), z * 2.1];
    pipe(b, [[x * 1.6, dice(0, 0.06), z * 1.6], [x, 0.44, z], top], { radius: [0.036, 0.044, 0.02], sides: 4, paint: strand % 4 === 0 ? trim.face : strand % 2 ? body.face : body.top, caps: body.under });
  }
  for (const y of [0.34, 0.5]) barrel(b, [0, y, 0], [0, y + 0.07, 0], [[0, 0.24, of('graphite')], [1, 0.24, of('graphite')]], { sides: 9, flat: true, start: of('graphiteDeep'), end: of('graphiteDeep') });
};

const flower: ItemShape = (b, { body, trim, bodyGlow }) => {
  barrel(b, [0, 0, 0], [0, 0.16, 0], [[0, 0.2, of('graphite')], [0.6, 0.2, of('graphite')], [1, 0.14, of('graphiteLight')]], { sides: 8, flat: true, end: of('graphiteLight') });
  pipe(b, curve([[0, 0.12, 0], [0.04, 0.34, 0.02], [0, 0.56, 0.06]], 3), { radius: 0.03, sides: 5, paint: trim.face });
  for (const [ring, [count, reach, tilt]] of ([[7, 0.42, 0.5], [5, 0.3, 1]] as const).entries()) {
    for (let petal = 0; petal < count; petal++) {
      b.at({ y: 0.56, z: 0.06, pitch: 0.6 }, () => b.at({ yaw: (petal / count) * TURN + ring * 0.4 }, () => b.at({ roll: tilt }, () => {
        hull(b, [[0.02, 0.03], [0.55, 0.1], [0.9, 0.07], [1, 0.012]].map(([along, half]): Point[] => [[along! * reach, 0.012, -half!], [along! * reach, 0.012, half!], [along! * reach, -0.012, half!], [along! * reach, -0.012, -half!]]), byFacing(ring ? body : { ...body, face: body.top }), [null, body.top]);
      })));
    }
  }
  hull(b, lump(diceOf(3), [0, 0.6, 0.09], [0.08, 0.08, 0.08], 6, [[-0.6, 0.6], [0.2, 1], [1, 0.3]]), () => bodyGlow, [null, bodyGlow]);
};

const gel: ItemShape = (b, { body, trim, bodyGlow }) => {
  b.at({ pitch: -0.24 }, () => {
    moulded(b, chamfered([0, 0.44], [0.66, 0.84], 0.1), -0.09, 0.09, 0.05, trim);
    plate(b, { outline: chamfered([0, 0.4], [0.5, 0.52], 0.08).map(([x, y]): Point => [x, y, 0.09]), lift: [0, 0, 0.05], bevel: 0.04 }, plateLook({ ...body, face: bodyGlow }));
    hatchTape(b, south(0, 0.8, 0.09), [0, 0], [0.5, 0.08]);
    cross(b, south(0, 0.4, 0.14), [0, 0], 0.22, of('enamelLight'), LIFT * 2);
  });
};

const keycard: ItemShape = (b, { body, trim }) => {
  b.at({ pitch: -0.2 }, () => {
    moulded(b, chamfered([0, 0.36], [0.92, 0.62], 0.07), -0.025, 0.025, 0.01, body);
    const face = south(0, 0.36, 0.025);
    patch(b, face, [0, 0.21], [0.92, 0.1], trim.face, LIFT);
    mark(b, face, 'mcorp', { x: -0.24, y: -0.05, size: 0.24, weight: 0.06, lift: LIFT }, of('graphiteDeep'));
    patch(b, face, [0.22, 0.03], [0.2, 0.15], of('steelLight'), LIFT);
    for (const y of [-0.12, -0.19]) patch(b, face, [0.2, y], [0.34, 0.03], of('graphite'), LIFT);
  });
  pipe(b, curve([[-0.06, 0.68, -0.14], [-0.34, 0.92, -0.2], [0, 1, -0.24], [0.32, 0.92, -0.2], [0.06, 0.68, -0.14]], 3), { radius: 0.026, sides: 4, paint: trim.top });
};

const leaf: ItemShape = (b, { body, trim }) => {
  barrel(b, [0, 0, 0], [0, 0.3, 0], [[0, 0.17, trim.face], [0.78, 0.24, trim.face], [0.78, 0.28, trim.top], [1, 0.28, trim.top]], { sides: 8, flat: true, end: of('barkDeep') });
  pipe(b, curve([[0, 0.28, 0], [0.03, 0.42, 0.02], [0, 0.56, 0]], 2), { radius: 0.034, sides: 5, paint: body.under });
  hull(b, lump(diceOf(9), [0, 0.62, 0], [0.13, 0.13, 0.07], 6, [[-0.8, 0.5], [0, 1], [0.9, 0.8]]), byFacing(body), [null, body.top]);
  for (const [roll, reach] of [[1.12, 0.24], [0.52, 0.36], [0.08, 0.4], [-0.36, 0.36], [-0.86, 0.28]] as const) {
    b.at({ y: 0.68, roll }, () => {
      pipe(b, [[0, 0, 0], [0, reach * 0.52, 0.03], [0, reach, 0.12]], { radius: [0.045, 0.05, 0.012], sides: 5, paint: (segment) => (segment ? body.top : body.face), caps: body.top });
    });
  }
};

const loaf: ItemShape = (b, { body, trim }) => {
  const profile = [[-0.26, 0], [-0.3, 0.16], [-0.2, 0.36], [0, 0.42], [0.2, 0.36], [0.3, 0.16], [0.26, 0]] as const;
  b.at({ yaw: Math.PI / 2 - 0.12 }, () => {
    hull(b, ([[-0.52, 0.6], [-0.42, 0.95], [0, 1.04], [0.42, 0.95], [0.52, 0.6]] as const).map(([z, k]) => profile.map(([x, y]): Point => [x * k, y * k, z])), byFacing(body), [trim.face, trim.face]);
    for (const z of [-0.26, 0, 0.26]) b.at({ y: 0.415, z, yaw: 0.5 }, () => slab(b, [-0.2, 0, -0.03], [0.2, 0.03, 0.03], 0, { top: trim.top, side: trim.face, front: trim.face, back: trim.face }));
  });
};

const moss: ItemShape = (b, { body, trim }) => {
  moulded(b, chamfered([0, 0.09], [0.96, 0.18], 0.06), -0.36, 0.36, 0.04, DARK);
  slab(b, [-0.42, 0.16, -0.3], [0.42, 0.19, 0.3], 0, { top: of('barkDeep') });
  glint(b, south(0, 0.09, 0.36), [0.3, 0], [0.18, 0.05], 'cyan');
  const dice = diceOf(17);
  for (const [index, [x, z, size]] of ([[-0.24, 0.06, 0.2], [0.04, -0.1, 0.25], [0.26, 0.08, 0.19], [0.02, 0.15, 0.17], [-0.26, -0.15, 0.15], [0.29, -0.16, 0.14]] as const).entries()) {
    const look = index % 3 === 1 ? trim : body;
    hull(b, lump(dice, [x, 0.17, z], [size, size * 1.35, size], 7, [[0, 0.8], [0.34, 1], [0.74, 0.72], [1, 0.24]], 0.2), byFacing(look), [null, look.top]);
  }
  for (const [x, z, lean] of [[-0.12, 0.04, -0.12], [0.14, -0.02, 0.1], [0.3, 0.02, 0.18]] as const) spike(b, dice, [x, 0.3, z], 0.035, 0.42, [lean, 0.06], () => body.top, 4);
};

const panel: ItemShape = (b, { body, trim }) => {
  b.at({ x: 0.1, y: 0.02, z: -0.16, roll: -0.16, pitch: -0.16 }, () => moulded(b, chamfered([0, 0.44], [0.7, 0.86], 0.12), -0.04, 0.04, 0.02, { ...trim, top: trim.top }));
  b.at({ x: -0.06, pitch: -0.1, roll: 0.07 }, () => {
    moulded(b, [[-0.42, 0.06], [0.24, 0], [0.44, 0.18], [0.4, 0.62], [0.22, 0.86], [-0.3, 0.9], [-0.44, 0.74]], -0.05, 0.05, 0.025, body);
    const face = south(0, 0.44, 0.05);
    patch(b, face, [-0.04, 0.2], [0.6, 0.1], trim.face, LIFT);
    patch(b, face, [-0.1, -0.06], [0.42, 0.2], body.under, LIFT);
    for (const at of [[-0.34, 0.34], [0.2, 0.34], [-0.34, -0.3], [0.24, -0.32]] as const) bolt(b, face, at);
  });
};

const pie: ItemShape = (b, { body, trim }) => {
  barrel(b, [0, 0, 0], [0, 0.2, 0], [[0, 0.36, of('steel')], [1, 0.46, of('steelLight')]], { sides: 12, flat: true });
  for (const [index, [x, z]] of around(12, 0.44).entries()) hull(b, lump(diceOf(index + 50), [x, 0.2, z], [0.1, 0.07, 0.1], 6, [[-0.4, 0.8], [0.2, 1], [0.9, 0.5]]), byFacing(body), [null, body.top]);
  hull(b, [[0.2, 0.42], [0.27, 0.36], [0.31, 0.16]].map(([y, radius]) => around(12, radius!).map(([x, z]): Point => [x, y!, z])), byFacing(body), [null, body.top]);
  for (const [x, z] of around(4, 0.2, 0.78)) b.at({ x, y: 0.285, z, yaw: -Math.atan2(z, x) }, () => slab(b, [-0.1, 0, -0.028], [0.1, 0.025, 0.028], 0, { top: trim.face, side: trim.under, front: trim.under, back: trim.under }));
  barrel(b, [0, 0.29, 0], [0, 0.36, 0], [[0, 0.07, trim.top], [1, 0.045, trim.top]], { sides: 7, flat: true, end: trim.face });
};

const plating: ItemShape = (b, { body, trim, trimGlow }) => {
  for (const [index, [x, z, yaw]] of ([[0.04, 0, 0.12], [-0.05, 0.02, -0.08], [0.03, -0.01, 0.05]] as const).entries()) {
    b.at({ x, y: index * 0.15, z, yaw }, () => {
      plate(b, { outline: chamfered([0, 0], [0.94, 0.64], 0.13).map(([u, v]): Point => [u, 0, -v]), lift: [0, 0.11, 0], bevel: 0.04 }, plateLook(body));
      if (index < 2) return;
      const top = floor(0, 0.11, 0);
      patch(b, top, [0, 0], [0.5, 0.26], body.under, LIFT);
      patch(b, top, [0, 0], [0.42, 0.05], trimGlow, LIFT * 2);
      for (const at of [[-0.36, 0.2], [0.36, 0.2], [-0.36, -0.2], [0.36, -0.2]] as const) disc(b, slide(top, at[0], at[1]), 0.045, 6, trim.face, LIFT);
    });
  }
};

const rotor: ItemShape = (b, { body, trim }) => {
  const face = (y: number, z: number): Panel => south(0, y, z);
  hoop(b, face(0.48, -0.1), [0.38, 0.48], 0.2, 14, { face: body.top, outer: body.face, inner: trim.face, back: body.side });
  hoop(b, face(0.48, -0.1), [0.14, 0.24], 0.2, 10, { face: body.top, outer: trim.face, inner: trim.under, back: body.side });
  for (const [x, y] of around(8, 0.31, 0.2)) hull(b, lump(diceOf(x * 13 + y), [x, 0.48 + y, 0], [0.068, 0.068, 0.09], 6, [[-0.9, 0.4], [0, 1], [0.9, 0.4]], 0), byFacing(STEEL), [of('graphite'), of('white')]);
  glint(b, face(0.48, 0.1), [0, 0.43], [0.16, 0.035], 'amber');
};

const scanner: ItemShape = (b, { body, trim }) => {
  b.at({ y: 0.1, yaw: -0.62 }, () => {
    barrel(b, [0, 0.42, -0.44], [0, 0.42, 0.46], [[0, 0.13, of('graphite')], [0.16, 0.13, of('graphite')], [0.16, 0.1, body.face], [0.62, 0.1, body.face], [0.72, 0.18, of('graphite')], [1, 0.18, of('graphite')]], { sides: 10, flat: true, start: of('graphiteDeep'), end: of('graphiteDeep') });
    disc(b, south(0, 0.42, 0.46), 0.15, 10, lit('dimCyan'), LIFT);
    hoop(b, south(0, 0.42, 0.46 + LIFT), [0.09, 0.12], LIFT, 10, { face: lit('cyan') });
    for (const [z, height] of [[-0.04, 0.1], [0.1, 0.07]] as const) barrel(b, [0, 0.5, z], [0, 0.52 + height, z], [[0, 0.07, trim.face], [1, 0.07, trim.face]], { sides: 7, flat: true, end: trim.top });
    cuboid(b, [0, 0.12, 0.02], [0.16, 0.2, 0.5], 0.03, SOFT);
    cuboid(b, [0, 0, 0.02], [0.34, 0.13, 0.62], 0.04, DARK);
  });
};

const scrap: ItemShape = (b, { body, trim }) => {
  b.at({ x: -0.08, y: 0.02, z: -0.1, roll: 0.34, pitch: -0.3 }, () => moulded(b, [[-0.36, 0], [0.3, 0.04], [0.42, 0.4], [0.1, 0.72], [-0.3, 0.6]], -0.035, 0.035, 0.015, body));
  b.at({ x: 0.2, y: 0, z: 0.02, roll: -0.5, yaw: 0.5 }, () => moulded(b, [[-0.26, 0], [0.24, 0], [0.3, 0.5], [-0.14, 0.62]], -0.03, 0.03, 0.012, { ...trim, face: trim.top }));
  b.at({ x: -0.1, y: 0.03, z: 0.24, pitch: -0.96, yaw: -0.3 }, () => {
    moulded(b, chamfered([0, 0.2], [0.5, 0.36], 0.04), -0.02, 0.02, 0, { face: of('leaf'), top: of('leafLight'), under: of('leafDeep'), side: of('leafDeep') });
    for (const [x, y] of [[-0.12, 0.24], [0.1, 0.16], [0.14, 0.28]] as const) cuboid(b, [x, y - 0.05, 0.03], [0.1, 0.09, 0.05], 0, DARK);
    patch(b, south(0, 0.09, 0.02), [0, 0], [0.4, 0.03], of('hazard'), LIFT);
  });
  b.at({ x: 0.32, y: 0.08, z: 0.26, roll: 1.4 }, () => barrel(b, [0, -0.14, 0], [0, 0.16, 0], [[0, 0.05, of('steel')], [0.72, 0.05, of('steel')], [0.72, 0.1, of('steelLight')], [1, 0.1, of('steelLight')]], { sides: 6, flat: true, start: of('graphite'), end: of('steel') }));
};

const servo: ItemShape = (b, { body, trim }) => {
  cuboid(b, [0, 0, 0], [0.62, 0.4, 0.42], 0.05, DARK);
  hatchTape(b, south(0, 0.2, 0.21), [0, -0.1], [0.5, 0.09]);
  patch(b, south(0, 0.2, 0.21), [-0.08, 0.08], [0.3, 0.12], body.face, LIFT);
  barrel(b, [0.12, 0.38, 0], [0.12, 0.54, 0], [[0, 0.17, body.face], [0.7, 0.17, body.face], [0.7, 0.1, of('steel')], [1, 0.1, of('steel')]], { sides: 10, flat: true, end: of('steelLight') });
  b.at({ x: 0.12, y: 0.54, yaw: 0.6 }, () => {
    slab(b, [-0.5, 0, -0.07], [0.12, 0.07, 0.07], 0.02, slabLook(trim));
    disc(b, floor(-0.4, 0.07, 0), 0.045, 7, of('graphiteDeep'), LIFT);
  });
  pipe(b, curve([[-0.3, 0.14, -0.08], [-0.52, 0.18, -0.02], [-0.56, 0.36, 0.1], [-0.42, 0.44, 0.2]], 3), { radius: 0.03, sides: 5, paint: of('crimson'), caps: of('hazard') });
};

const shard: ItemShape = (b, { body, trim, bodyGlow }) => {
  const dice = diceOf(77);
  hull(b, lump(dice, [0, 0, 0], [0.42, 0.18, 0.34], 9, [[0, 1], [0.5, 0.86], [1, 0.4]], 0.16), byFacing(trim), [null, trim.top]);
  const glow = (facing: Point): Paint => (facing[0] - facing[1] * 0.4 + facing[2] * 0.6 > 0.35 ? bodyGlow : facing[2] < -0.2 ? body.under : body.face);
  for (const [x, z, radius, tall, lean] of [[0, 0, 0.13, 0.78, 0.04], [-0.2, 0.06, 0.1, 0.52, -0.26], [0.2, 0.02, 0.1, 0.58, 0.24], [0.06, 0.17, 0.08, 0.36, 0.1], [-0.08, -0.16, 0.08, 0.46, -0.08]] as const) {
    spike(b, dice, [x, 0.08, z], radius, tall, [lean, z * 0.4], glow, 6);
  }
};

const sheet: ItemShape = (b, { body, trim }) => {
  for (const [index, y] of [0, 0.13, 0.26].entries()) {
    const look = index === 1 ? { ...body, face: body.under } : body;
    slab(b, [-0.36, y, -0.28], [0.4 - index * 0.03, y + 0.11, 0.28], 0.03, slabLook(look));
    barrel(b, [-0.36, y + 0.055, -0.28], [-0.36, y + 0.055, 0.28], [[0, 0.055, body.under], [1, 0.055, body.under]], { sides: 7, flat: true, start: body.face, end: body.face });
  }
  b.at({ x: 0.12, y: 0.37, z: 0.28, yaw: 0 }, () => slab(b, [-0.18, -0.34, 0], [0.22, 0.02, 0.03], 0.01, slabLook({ ...body, face: body.top })));
  slab(b, [-0.2, 0.37, -0.29], [-0.08, 0.39, 0.29], 0, { top: trim.face });
  slab(b, [-0.2, 0, 0.28], [-0.08, 0.385, 0.3], 0, { front: trim.face, left: trim.under, right: trim.under, top: trim.top });
};

const tin: ItemShape = (b, { body, trim }) => {
  moulded(b, chamfered([0, 0.22], [0.92, 0.44], 0.08), -0.28, 0.28, 0.05, body);
  slab(b, [-0.47, 0.24, -0.29], [0.47, 0.29, 0.29], 0, slabLook(DARK));
  for (const x of [-0.24, 0.24]) cuboid(b, [x, 0.18, 0.3], [0.11, 0.17, 0.05], 0.015, STEEL);
  patch(b, south(0, 0.12, 0.28), [0, 0], [0.5, 0.12], trim.face, LIFT);
  cross(b, floor(0, 0.44, 0), [0, 0], 0.26, trim.top, LIFT);
  pipe(b, curve([[-0.22, 0.43, 0], [-0.18, 0.58, 0], [0.18, 0.58, 0], [0.22, 0.43, 0]], 3), { radius: 0.032, sides: 5, paint: of('graphite') });
};

const vial: ItemShape = (b, { body, trim, bodyGlow }) => {
  b.at({ y: 0.12, roll: -0.42 }, () => {
    barrel(b, [0, 0.08, 0], [0, 0.6, 0], [[0, 0.15, bodyGlow], [0.62, 0.15, bodyGlow]], { sides: 9, flat: true });
    disc(b, floor(0, 0.4, 0), 0.15, 9, body.top);
    barrel(b, [0, 0.06, 0], [0, 0.68, 0], [[0, 0.18, pane('tint', 0.34)], [1, 0.18, pane('tint', 0.34)]], { sides: 9, flat: true });
    barrel(b, [0, -0.04, 0], [0, 0.1, 0], [[0, 0.16, trim.face], [0.3, 0.21, trim.face], [1, 0.21, trim.top]], { sides: 9, flat: true, start: trim.under, end: trim.top });
    barrel(b, [0, 0.66, 0], [0, 1, 0], [[0, 0.21, of('steel')], [0.3, 0.21, of('steel')], [0.42, 0.11, of('steelLight')], [0.74, 0.11, of('graphite')], [0.76, 0.17, trim.top], [1, 0.17, trim.top]], { sides: 9, flat: true, start: of('graphite'), end: trim.face });
    for (const y of [0.24, 0.36, 0.48]) patch(b, west(-0.18, y, 0), [0, 0], [0.09, 0.018], of('white'), LIFT);
  });
};

const implant: ItemShape = (b, { body, trimGlow }) => {
  moulded(b, chamfered([0, 0.5], [0.5, 0.62], 0.12), -0.08, 0.08, 0.04, body);
  const face = south(0, 0.5, 0.08);
  hoop(b, face, [0.1, 0.17], 0.04, 8, { face: trimGlow, outer: body.under, inner: body.under });
  ribbon(b, face, [[-0.2, -0.22], [-0.06, -0.22], [0, -0.28]], 0.03, trimGlow, { lift: LIFT });
  for (const x of [-0.18, -0.06, 0.06, 0.18]) pipe(b, [[x, 0.22, 0], [x, 0.08, 0], [x * 1.3, 0, 0.06]], { radius: [0.03, 0.022, 0.008], sides: 4, paint: of('steelLight') });
  for (const x of [-0.14, 0, 0.14]) cuboid(b, [x, 0.8, 0], [0.07, 0.08, 0.1], 0, SOFT);
};

const badge: ItemShape = (b, { body, trim }) => {
  b.at({ pitch: -0.2 }, () => {
    moulded(b, chamfered([0, 0.46], [0.74, 0.84], 0.18), -0.04, 0.04, 0.02, body);
    const face = south(0, 0.46, 0.04);
    patch(b, face, [0, 0.2], [0.6, 0.12], trim.face, LIFT);
    for (const y of [-0.02, -0.16]) patch(b, face, [0, y], [0.44, 0.05], of('graphite'), LIFT);
  });
  cuboid(b, [0, 0.9, -0.12], [0.2, 0.12, 0.1], 0.02, STEEL);
};

const key: ItemShape = (b, { body, trim }) => {
  b.at({ roll: -0.4 }, () => {
    hoop(b, south(0, 0.8, -0.05), [0.11, 0.24], 0.1, 10, { face: body.face, outer: body.under, inner: body.under, back: body.side });
    slab(b, [-0.055, 0, -0.05], [0.055, 0.58, 0.05], 0.01, slabLook(body));
    for (const [y, reach] of [[0.02, 0.24], [0.14, 0.18]] as const) slab(b, [0.05, y, -0.04], [reach, y + 0.08, 0.04], 0, slabLook(trim));
  });
};

const boot: ItemShape = (b, { body, trim }) => {
  slab(b, [-0.22, 0, -0.32], [0.22, 0.08, 0.44], 0.02, slabLook(DARK));
  slab(b, [-0.2, 0.08, -0.3], [0.2, 0.34, 0.42], 0.05, slabLook(body));
  slab(b, [-0.19, 0.3, -0.3], [0.19, 0.84, 0.08], 0.03, slabLook(body));
  slab(b, [-0.21, 0.78, -0.32], [0.21, 0.9, 0.1], 0.02, slabLook(trim));
  for (const y of [0.42, 0.54, 0.66]) patch(b, south(0, y, 0.08), [0, 0], [0.24, 0.03], trim.top, LIFT);
};

const toothbrush: ItemShape = (b, { body, trim }) => {
  b.at({ roll: -0.5 }, () => {
    slab(b, [-0.055, 0, -0.04], [0.055, 0.72, 0.04], 0.015, slabLook(body));
    slab(b, [-0.085, 0.7, -0.05], [0.085, 1.04, 0.03], 0.02, slabLook(body));
    for (const y of [0.74, 0.84, 0.94]) slab(b, [-0.07, y, 0.03], [0.07, y + 0.07, 0.18], 0, slabLook(trim));
  });
};

const SHAPES: Readonly<Partial<Record<ItemIconShape, ItemShape>>> = {
  bowl, cell, coil, credits, dish, eel, fibre, flower, gel, keycard, leaf, loaf, moss, panel, pie, plating, rotor, scanner, scrap, servo, shard, sheet, tin,
  vial, implant, badge, key, boot, toothbrush,
};

function itemShape(shape: ItemShape): ModelData {
  const b = new ModelBuilder();
  shape(b, SLOTS);
  return b.build();
}

export const ITEM_MODELS: ReadonlyMap<string, () => ModelData> = new Map(Object.entries(SHAPES).map(([icon, shape]) => [icon, () => itemShape(shape)]));
