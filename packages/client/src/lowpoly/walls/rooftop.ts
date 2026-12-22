import type { ModelBuilder } from '../builder.ts';
import { barrel, decal, disc, hoop, louvres, patch, pipe, slab, slabLook, type Finish } from '../hardware.ts';
import { aerial, beacon, roofUnit, stack, tank } from '../props/parts.ts';
import { AMBER, bolted, cuboid, DARK, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, of, outlined, pane, SOFT, south, STEEL, STONE, type Neon } from '../scenery.ts';
import { mark, script, scriptWidth } from '../signage.ts';
import { ink, toned } from './face.ts';

type Build = (b: ModelBuilder) => void;

export const PARAPET_TALL = 0.36;
export const PARAPET_OUT = 0.04;
const PARAPET_IN = -0.16;
const COPING = 0.06;

const parapet = (look: Finish, coping: Finish, trim?: Build): Build => (b) => {
  slab(b, [-0.5, -0.04, PARAPET_IN], [0.5, PARAPET_TALL - COPING, PARAPET_OUT - 0.02], 0, slabLook(look, { side: null, bottom: null, top: null }));
  slab(b, [-0.5, PARAPET_TALL - COPING, PARAPET_IN - 0.02], [0.5, PARAPET_TALL, PARAPET_OUT], 0.012, slabLook(coping, { side: null }));
  trim?.(b);
};

export interface RoofTrim {
  readonly parapet: Build;
  readonly corner: Build;
}

const corner = (look: Finish): Build => (b) => slab(b, [-0.12, -0.04, -0.12], [0.12, PARAPET_TALL + 0.03, 0.12], 0.02, slabLook(look, { bottom: null }));

export const ROOF_TRIMS = {
  directorate: { parapet: parapet(DARK, ENAMEL, (b) => hatchTape(b, south(0, 0.13, PARAPET_OUT - 0.02), [0, 0], [1, 0.16])), corner: corner(ENAMEL) },
  cladding: { parapet: parapet(SOFT, STEEL), corner: corner(STEEL) },
  blockwork: { parapet: parapet(STONE, STONE), corner: corner(STONE) },
} as const satisfies Readonly<Record<string, RoofTrim>>;

const vent: Build = (b) => {
  cuboid(b, [0, 0, 0], [0.46, 0.34, 0.46], 0.03, SOFT);
  louvres(b, south(0, 0.19, 0.23), [0, 0], [0.34, 0.2], 3, ink, LIFT);
  disc(b, floor(0, 0.34, 0), 0.16, 8, of('graphiteDeep'), LIFT);
};

const plant: Build = (b) => {
  cuboid(b, [0, 0, 0], [1.7, 0.9, 0.84], 0.04, GREY);
  for (const x of [-0.42, 0.42]) {
    hoop(b, floor(x, 0.9, 0), [0.24, 0.3], 0.06, 10, { face: of('steelLight'), outer: of('steel'), inner: ink });
    disc(b, floor(x, 0.9, 0), 0.25, 10, of('graphiteDeep'), LIFT);
  }
  louvres(b, bolted(b, south(-0.34, 0.46, 0.42), [0, 0], [0.8, 0.6], 0.03, 0.012, DARK), [0, 0], [0.68, 0.48], 5, of('graphiteLight'), LIFT);
  glint(b, bolted(b, south(0.5, 0.5, 0.42), [0, 0], [0.4, 0.5], 0.03, 0.012, AMBER), [0, 0.12], [0.18, 0.05], 'cyan');
  pipe(b, [[0.85, 0.3, 0], [1.05, 0.3, 0], [1.05, 0, 0]], { radius: 0.07, sides: 6, paint: of('steel') });
};

const cooler: Build = (b) => roofUnit(b, [0, 0.12, 0], [0.86, 0.6, 0.76]);

const dish: Build = (b) => {
  pipe(b, [[0, 0, 0], [0, 0.6, 0]], { radius: 0.05, sides: 6, paint: of('steel') });
  b.at({ y: 0.7, pitch: -0.7 }, () => {
    barrel(b, [0, 0, 0], [0, 0, 0.16], [[0, 0.06, of('steel')], [1, 0.4, of('enamelDeep')]], { sides: 10 });
    disc(b, south(0, 0, 0.13), 0.38, 10, of('enamelDark'), 0);
    pipe(b, [[0, 0, 0.13], [0, 0, 0.42]], { radius: 0.016, sides: 3, paint: of('steelLight') });
    beacon(b, [0, 0, 0.42], 'cyan', 0.03);
  });
};

export const SKYLIGHT_HALF = 0.36;

const skylight: Build = (b) => {
  const [rim, tall] = [0.5, 0.2];
  for (const [x0, z0, x1, z1] of [[-rim, SKYLIGHT_HALF, rim, rim], [-rim, -rim, rim, -SKYLIGHT_HALF], [-rim, -SKYLIGHT_HALF, -SKYLIGHT_HALF, SKYLIGHT_HALF], [SKYLIGHT_HALF, -SKYLIGHT_HALF, rim, SKYLIGHT_HALF]] as const) slab(b, [x0, -0.1, z0], [x1, tall, z1], 0, slabLook(SOFT, { bottom: null }));
  const top = floor(0, tall - 0.03, 0);
  patch(b, top, [0, 0], [SKYLIGHT_HALF * 2, SKYLIGHT_HALF * 2], pane('tint', 0.2));
  decal(b, top, [[-0.2, -SKYLIGHT_HALF], [-0.02, -SKYLIGHT_HALF], [0.24, SKYLIGHT_HALF], [0.06, SKYLIGHT_HALF]], pane('steelLight', 0.16), LIFT);
  slab(b, [-0.025, tall - 0.05, -SKYLIGHT_HALF], [0.025, tall, SKYLIGHT_HALF], 0, STEEL.top);
  outlined(b, floor(0, tall, 0), [0, 0], [0.86, 0.86], 0.08, 0.03, lit('dimCyan'), LIFT);
};

export const well: Build = (b) => {
  const [half, deep] = [SKYLIGHT_HALF + 0.02, 1.4];
  for (const [ax, az, bx, bz] of [[-half, -half, half, -half], [half, -half, half, half], [half, half, -half, half], [-half, half, -half, -half]] as const) {
    b.quad([ax, -deep, az], [bx, -deep, bz], [bx, 0, bz], [ax, 0, az], { ...of('graphite'), flat: true });
  }
  b.quad([-half, -deep, half], [half, -deep, half], [half, -deep, -half], [-half, -deep, -half], of('graphiteLight'));
  glint(b, floor(0, -deep, 0), [0, 0], [0.5, 0.06], 'dimWarm');
};

const hatch: Build = (b) => {
  slab(b, [-0.36, 0, -0.36], [0.36, 0.16, 0.36], 0.02, slabLook(SOFT, { bottom: null }));
  slab(b, [-0.3, 0.16, -0.3], [0.3, 0.21, 0.3], 0.015, slabLook(AMBER, { bottom: null }));
  pipe(b, [[-0.14, 0.21, 0.2], [-0.14, 0.3, 0.2], [0.14, 0.3, 0.2], [0.14, 0.21, 0.2]], { radius: 0.02, sides: 3, paint: of('steelLight') });
};

const flues: Build = (b) => {
  stack(b, [-0.2, 0, 0], 0.13, 1.1);
  stack(b, [0.2, 0, 0.06], 0.1, 0.8, 'graphiteLight');
};

const waterTank: Build = (b) => tank(b, [0, 0, 0], 0.52, 1.5);
const mast: Build = (b) => aerial(b, [0, 0, 0], 2.2, 'red', 3);
const whip: Build = (b) => aerial(b, [0, 0, 0], 1.5, 'cyan', 2);

export interface RoofPiece {
  readonly key: string;
  readonly build: Build;
  readonly opens?: boolean;
}

export const ROOF_KIT = {
  directorate: [{ key: 'plant', build: plant }, { key: 'vent', build: vent }, { key: 'dish', build: dish }, { key: 'mast', build: mast }, { key: 'vent', build: vent }],
  cladding: [{ key: 'cooler', build: cooler }, { key: 'water', build: waterTank }, { key: 'whip', build: whip }, { key: 'cooler', build: cooler }, { key: 'vent', build: vent }],
  blockwork: [{ key: 'skylight', build: skylight, opens: true }, { key: 'hatch', build: hatch }, { key: 'skylight', build: skylight, opens: true }, { key: 'flues', build: flues }, { key: 'whip', build: whip }],
} as const satisfies Readonly<Record<string, readonly RoofPiece[]>>;

export const ridge: Build = (b) => slab(b, [-0.6, -0.08, -0.11], [0.6, 0.07, 0.11], 0.03, slabLook({ face: of('graphite'), top: of('graphiteLight'), under: ink, side: ink }, { side: null, bottom: null }));

export const solarArray = (pitch: number): Build => (b) => b.at({ pitch: Math.atan(pitch) }, () => {
  slab(b, [-0.46, 0.03, -0.42], [0.46, 0.09, 0.42], 0.01, slabLook(STEEL, { bottom: null }));
  const face = floor(0, 0.09, 0);
  for (const x of [-0.22, 0.22]) for (const y of [-0.2, 0.2]) {
    patch(b, face, [x, y], [0.41, 0.37], of('navy'), LIFT);
    decal(b, face, [[x - 0.12, y - 0.185], [x - 0.02, y - 0.185], [x + 0.12, y + 0.185], [x + 0.02, y + 0.185]], of('blue'), LIFT * 2);
  }
  glint(b, face, [0, -0.4], [0.8, 0.02], 'cyan', LIFT);
});

export const gutter: Build = (b) => slab(b, [-0.5, -0.14, -0.02], [0.5, 0, 0.09], 0.02, slabLook(DARK, { side: null, back: null }));

export const chimney: Build = (b) => {
  slab(b, [-0.34, 0, -0.26], [0.34, 1.34, 0.26], 0, { ...slabLook(STONE, { bottom: null }), front: toned('brick'), back: toned('brick'), side: toned('brick') });
  slab(b, [-0.4, 1.34, -0.32], [0.4, 1.46, 0.32], 0.02, slabLook(STONE, { bottom: STONE.under }));
  for (const x of [-0.16, 0.16]) barrel(b, [x, 1.46, 0], [x, 1.76, 0], [[0, 0.1, of('rust')], [1, 0.08, of('rustDeep')]], { sides: 6, end: ink });
};

const SIGN_TALL = 0.86;
const LETTER = 0.5;

export interface BoardSign {
  readonly text: string;
  readonly neon: Neon;
  readonly accent: Neon;
  readonly number?: string;
  readonly cells?: readonly string[];
}

export const signWidth = ({ text, number, cells }: BoardSign): number => scriptWidth(text, LETTER) + 0.4 + (number || cells ? 0.8 : 0);

export const signBoard = (sign: BoardSign): Build => (b) => {
  const wide = signWidth(sign);
  const half = wide / 2;
  for (const x of [-half + 0.24, half - 0.24]) cuboid(b, [x, 0, -0.14], [0.09, SIGN_TALL * 0.9, 0.09], 0, STEEL);
  slab(b, [-half, 0.2, -0.1], [half, 0.2 + SIGN_TALL, 0], 0.03, DARK);
  const face = south(0, 0.2 + SIGN_TALL / 2, 0);
  for (const y of [-1, 1]) patch(b, face, [0, y * (SIGN_TALL / 2 - 0.06)], [wide - 0.16, 0.03], lit(sign.neon), LIFT);
  const inset = sign.number || sign.cells ? 0.8 : 0;
  if (sign.number) {
    patch(b, face, [-half + 0.44, 0], [0.62, 0.6], lit(sign.neon), LIFT);
    mark(b, face, 'directorate', { x: -half + 0.44, y: 0, size: 0.44, weight: 0.08, lift: LIFT * 2 }, ink);
  } else if (sign.cells) {
    const cell = 0.066;
    sign.cells.forEach((row, line) => {
      for (const run of row.matchAll(/#+/g)) patch(b, face, [-half + 0.44 + (run.index + run[0].length / 2 - 4.5) * cell, (4 - line) * cell], [run[0].length * cell, cell], lit(sign.accent), LIFT);
    });
  }
  script(b, face, sign.text, { x: inset / 2, y: 0, size: LETTER, weight: 0.085, lift: LIFT }, lit(sign.neon));
};

export const lampString = (reach: number, neon: Neon): Build => (b) => {
  slab(b, [reach - 0.04, 0, -0.04], [reach + 0.04, 1.25, 0.04], 0, of('steel'));
  const drop = (share: number): number => 1.06 - Math.sin(share * Math.PI) * 0.34 + share * 0.14;
  const lamps = Math.max(1, Math.round(reach / 0.9));
  const path = Array.from({ length: lamps * 2 + 1 }, (_, index): readonly [number, number, number] => [(index / (lamps * 2)) * reach, drop(index / (lamps * 2)), 0]);
  pipe(b, path, { radius: 0.014, sides: 3, paint: ink });
  for (let lamp = 0; lamp < lamps; lamp++) {
    const share = (lamp + 0.5) / lamps;
    const [x, y] = [share * reach, drop(share)];
    slab(b, [x - 0.03, y - 0.1, -0.03], [x + 0.03, y, 0.03], 0, ink);
    slab(b, [x - 0.075, y - 0.3, -0.075], [x + 0.075, y - 0.1, 0.075], 0.02, lit(lamp % 2 ? neon : 'amber'));
  }
};
