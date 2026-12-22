import type { WallMaterialId } from '@containment/shared';
import type { ModelBuilder } from '../builder.ts';
import { chamfered, decal, disc, hoop, louvres, patch, pipe, slab, type Finish, type Panel } from '../hardware.ts';
import { occupant, paper } from '../props/parts.ts';
import { bolted, cooler, cuboid, DARK, glint, GREY, hatchTape, LIFT, lit, of, outlined, slide, SOFT, south, STEEL, STONE, type Hue } from '../scenery.ts';
import { mark, script } from '../signage.ts';
import { backing, crown, GLOWING, ink, ledge, post, SHINE, skirt, slats, strip, toned, window, type FaceLayer } from './face.ts';

type Build = (b: ModelBuilder) => void;
export type StreetMaterial = Exclude<WallMaterialId, 'wall'>;

const SHELLS: Readonly<Record<StreetMaterial, Build>> = {
  cladding: (b) => {
    skirt(b, 0.3, 0.05, DARK);
    backing(b, 0.3, 2.44, toned('sheeting'));
    ledge(b, 0.74, 0.07, 0.035, SOFT);
    ledge(b, 2.44, 0.07, 0.05, STEEL);
    backing(b, 2.51, 2.84, of('graphite'));
    crown(b, 2.84, 0.07, STEEL);
  },
  blockwork: (b) => {
    skirt(b, 0.34, 0.05, STONE);
    backing(b, 0.34, 2.56, toned('blocks'));
    ledge(b, 2.56, 0.1, 0.045, STONE);
    backing(b, 2.66, 2.84, toned('blocks'));
    crown(b, 2.84, 0.07, STONE);
  },
  brick: (b) => {
    skirt(b, 0.3, 0.05, STONE);
    backing(b, 0.3, 2.62, toned('brick'));
    ledge(b, 2.62, 0.08, 0.03, { face: toned('brick'), top: toned('brick'), under: ink, side: ink });
    ledge(b, 2.7, 0.12, 0.055, { face: toned('brick'), top: toned('brick'), under: ink, side: ink });
    crown(b, 2.82, 0.08, STONE);
  },
};

const tube: Build = (b) => {
  pipe(b, [[-0.5, 2.68, 0.06], [0.5, 2.68, 0.06]], { radius: 0.03, sides: 4, paint: SHINE });
  for (const x of [-0.25, 0.25]) cuboid(b, [x, 2.63, 0.03], [0.05, 0.1, 0.07], 0, STEEL);
};

const shopWindow = (b: ModelBuilder, awake: boolean): Panel => {
  const frame = bolted(b, south(0, 1.52, 0), [0, 0], [0.98, 1.44], 0.055, 0.02, DARK);
  window(b, frame, [0.88, 1.28], awake);
  return frame;
};

const STOCK: readonly (readonly [number, number, number, Hue])[] = [[-0.32, 0.16, 0.2, 'graphiteDeep'], [-0.14, 0.12, 0.28, 'plumDeep'], [0.06, 0.2, 0.16, 'graphiteDeep'], [0.3, 0.14, 0.24, 'blueDeep']];

const SHOPS: Readonly<Record<string, (b: ModelBuilder, awake: boolean) => void>> = {
  goods: (b, awake) => {
    const frame = shopWindow(b, awake);
    for (const [row, y] of [-0.6, -0.14].entries()) {
      patch(b, frame, [0, y], [0.86, 0.05], ink, LIFT * 3);
      for (const [x, wide, tall, hue] of STOCK) patch(b, frame, [row ? -x : x, y + 0.025 + tall / 2], [wide, tall], of(hue), LIFT * 3);
    }
  },
  keeper: (b, awake) => {
    const frame = shopWindow(b, awake);
    if (awake) occupant(b, frame, 0.12, -0.62, LIFT * 3);
    patch(b, frame, [0, -0.57], [0.88, 0.14], ink, LIFT * 4);
    patch(b, frame, [-0.24, 0], [0.04, 1.28], of('graphite'), LIFT * 5);
  },
  shutter: (b, awake) => {
    const frame = shopWindow(b, awake);
    slab(b, [-0.43, 1.42, 0.05], [0.43, 2.16, 0.075], 0, { front: toned('sheeting'), bottom: of('steelLight'), side: ink });
    patch(b, frame, [0, -0.13], [0.86, 0.05], of('steel'), LIFT * 4);
    script(b, south(0, 1.8, 0.075), 'SHUT', { size: 0.18, lift: LIFT }, of('graphite'));
  },
  sign: (b, awake) => {
    const frame = shopWindow(b, awake);
    slats(b, frame, [0.86, 1.28], 5);
    const sign = slide(frame, 0, -0.28);
    decal(b, sign, chamfered([0, 0], [0.72, 0.36], 0.08), ink, LIFT * 4);
    outlined(b, sign, [0, 0], [0.66, 0.3], 0.06, 0.03, lit('pink'), LIFT * 5);
    script(b, sign, 'OPEN', { size: 0.15, weight: 0.03, lift: LIFT * 5 }, lit('cyan'));
  },
};

const house = (b: ModelBuilder, look: Finish, awake: boolean): Panel => {
  const frame = bolted(b, south(0, 1.58, 0), [0, 0], [0.76, 1.3], 0.05, 0.02, look);
  window(b, frame, [0.6, 1.14], awake);
  slab(b, [-0.44, 0.86, 0], [0.44, 0.94, 0.1], 0.01, { front: look.face, top: look.top, bottom: look.under, side: look.side });
  return frame;
};

const HOUSES: Readonly<Record<string, (b: ModelBuilder, look: Finish, awake: boolean) => void>> = {
  blind: (b, look, awake) => {
    const frame = house(b, look, awake);
    slats(b, frame, [0.6, 1.14], awake ? 5 : 9, of(awake ? 'graphiteDeep' : 'graphiteLight'));
    patch(b, frame, [0, -0.1], [0.04, 1.14], of('graphite'), LIFT * 4);
  },
  curtain: (b, look, awake) => {
    const frame = house(b, look, awake);
    decal(b, frame, [[-0.3, -0.57], [-0.17, -0.57], [-0.1, 0.57], [-0.3, 0.57]], of('plumDeep'), LIFT * 3);
    decal(b, frame, [[0.17, -0.57], [0.3, -0.57], [0.3, 0.57], [0.1, 0.57]], of('plumDeep'), LIFT * 3);
    patch(b, frame, [0, 0.1], [0.6, 0.04], of('graphite'), LIFT * 4);
  },
  dweller: (b, look, awake) => {
    const frame = house(b, look, awake);
    if (awake) occupant(b, frame, -0.06, -0.57, LIFT * 3);
    patch(b, frame, [0, 0.16], [0.6, 0.04], of('graphite'), LIFT * 4);
    patch(b, frame, [0, 0], [0.035, 1.14], of('graphite'), LIFT * 4);
  },
  planter: (b, look, awake) => {
    const frame = house(b, look, awake);
    patch(b, frame, [0, 0.1], [0.6, 0.04], of('graphite'), LIFT * 4);
    slab(b, [-0.36, 0.94, 0.01], [0.36, 1.08, 0.12], 0.01, of('rustDeep'));
    for (const [x, tall] of [[-0.26, 0.2], [-0.1, 0.28], [0.08, 0.18], [0.24, 0.26]] as const) decal(b, south(x, 1.07, 0.07), [[-0.08, 0], [0.08, 0], [0.05, tall * 0.7], [0, tall], [-0.06, tall * 0.6]], of(x > 0 ? 'leaf' : 'leafLight'), 0);
  },
};

const louvred: Build = (b) => {
  const vent = bolted(b, south(0, 2.06, 0), [0, 0], [0.62, 0.5], 0.05, 0.02, SOFT);
  louvres(b, vent, [0, 0], [0.5, 0.38], 4, ink, LIFT);
};

const drain: Build = (b) => {
  pipe(b, [[0.3, 0.02, 0.07], [0.3, 2.84, 0.07]], { radius: 0.05, sides: 5, paint: of('graphiteLight') });
  for (const y of [0.5, 1.5, 2.4]) cuboid(b, [0.3, y, 0.05], [0.16, 0.06, 0.12], 0, STEEL);
};

const BLANKS: Readonly<Record<string, Build>> = {
  cooler: (b) => {
    cooler(b, south(0, 2.12, 0), [0.76, 0.46], 0.26);
    for (const x of [-0.28, 0.28]) slab(b, [x - 0.02, 1.84, 0], [x + 0.02, 1.9, 0.24], 0, of('steel'));
    pipe(b, [[0.3, 1.9, 0.04], [0.3, 0.3, 0.04]], { radius: 0.022, sides: 4, paint: of('rubber') });
  },
  conduit: (b) => {
    for (const [x, hue] of [[-0.26, 'hazard'], [-0.16, 'steel'], [-0.07, 'steel']] as const) pipe(b, [[x, 0.3, 0.05], [x, 2.5, 0.05]], { radius: 0.032, sides: 4, paint: of(hue) });
    const box = bolted(b, south(-0.16, 1.3, 0.02), [0, 0], [0.4, 0.5], 0.1, 0.02, GREY);
    mark(b, box, 'bolt', { size: 0.24, weight: 0.05, lift: LIFT }, of('hazard'));
  },
  vent: louvred,
  poster: (b) => {
    paper(b, south(-0.14, 1.56, 0), [0, 0], [0.44, 0.62], 4);
    paper(b, south(0.26, 1.42, 0), [0, 0], [0.3, 0.4], 3, 'crimson');
    patch(b, south(0.2, 1.78, 0), [0, 0], [0.26, 0.2], of('hazardDeep'), LIFT);
  },
  drain,
  number: (b) => script(b, south(0, 1.62, 0), 'B7', { size: 0.52, weight: 0.09, lift: LIFT }, of('enamelDark')),
  tag: (b) => {
    const wall = south(0, 1.3, 0);
    decal(b, wall, [[-0.42, -0.2], [-0.1, -0.26], [0.02, 0.06], [-0.3, 0.2]], of('tealLight'), LIFT);
    decal(b, wall, [[-0.02, -0.18], [0.36, -0.12], [0.3, 0.24], [0.04, 0.12]], of('rose'), LIFT * 2);
    script(b, wall, 'NO', { x: -0.16, y: 0.02, size: 0.24, weight: 0.05, lift: LIFT * 3 }, of('ink'));
  },
};

const PLAIN_BLANKS: Readonly<Record<StreetMaterial, readonly string[]>> = {
  cladding: ['cooler', 'conduit', 'vent', 'poster', 'drain', 'number', 'tag'],
  blockwork: ['cooler', 'conduit', 'vent', 'drain', 'number', 'tag'],
  brick: ['drain', 'poster', 'vent', 'ivy', 'tag', 'ivy'],
};

const ivy: Build = (b) => {
  const wall = south(0, 0, 0.02);
  for (const [x, y, size, hue] of [[-0.3, 2.5, 0.2, 'leaf'], [-0.1, 2.4, 0.24, 'leafDeep'], [-0.24, 2.16, 0.2, 'leaf'], [0.12, 2.52, 0.2, 'leaf'], [-0.36, 1.9, 0.16, 'leafDeep'], [-0.18, 1.76, 0.16, 'leafLight'], [0.3, 2.44, 0.16, 'leafDeep'], [-0.3, 1.54, 0.13, 'leaf']] as const) {
    decal(b, wall, [[x, y - size], [x + size * 0.7, y - size * 0.3], [x + size * 0.5, y + size * 0.5], [x - size * 0.4, y + size * 0.6], [x - size * 0.7, y - size * 0.2]], of(hue), LIFT * (1 + (hue === 'leaf' ? 1 : hue === 'leafLight' ? 2 : 0)));
  }
};

export interface StreetSpot {
  readonly pick: number;
  readonly detail: number;
  readonly windowed: boolean;
  readonly glow: number | null;
  readonly neon: number | null;
}

const chosen = <T,>(share: number, options: readonly T[]): T => options[Math.min(options.length - 1, Math.floor(share * options.length))]!;

export function streetFace(material: StreetMaterial, { pick, detail, windowed, glow, neon }: StreetSpot): FaceLayer[] {
  const layers: FaceLayer[] = [{ key: `${material}:shell`, build: SHELLS[material] }];
  const awake = glow !== null;
  if (windowed && material === 'cladding') {
    const name = chosen(pick, Object.keys(SHOPS));
    layers.push({ key: `shop:${name}:${awake}`, build: (b) => SHOPS[name]!(b, awake), ...(awake ? { glow } : {}) });
  } else if (windowed) {
    const name = chosen(pick, Object.keys(HOUSES));
    const look = material === 'brick' ? STONE : GREY;
    layers.push({ key: `house:${material}:${name}:${awake}`, build: (b) => HOUSES[name]!(b, look, awake), ...(awake ? { glow } : {}) });
  } else if (pick < 0.62) {
    const name = chosen(detail, PLAIN_BLANKS[material]);
    layers.push({ key: `blank:${name}`, build: name === 'ivy' ? ivy : BLANKS[name]! });
  }
  if (neon !== null) layers.push({ key: 'tube', build: tube, glow: neon });
  return layers;
}

export const STREET_POSTS: Readonly<Record<StreetMaterial, Build>> = {
  cladding: (b) => post(b, 0.1, STEEL, 0.34),
  blockwork: (b) => post(b, 0.1, STONE, 0.36),
  brick: (b) => post(b, 0.09, STONE, 0.34),
};

const ENAMELLED: Finish = { face: toned('paintwork'), top: of('enamelLight'), under: of('enamelDeep'), side: of('enamelDark') };

const directorate = (b: ModelBuilder, open: boolean): void => {
  skirt(b, 0.4, 0.09, DARK);
  strip(b, 0.31, 0.03, 0.09, 'amber');
  backing(b, 0.4, 2.44, of('graphite'));
  bolted(b, south(0, 0.76, 0), [0, 0], [0.97, 0.62], 0.06, 0.025, ENAMELLED);
  ledge(b, 1.1, 0.12, 0.075, { face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: ink });
  if (open) {
    const ribbon = bolted(b, south(0, 1.78, 0), [0, 0], [1, 1.06], 0.035, 0.015, DARK);
    patch(b, ribbon, [0, 0.06], [1, 0.7], of('glass'), LIFT);
    glint(b, ribbon, [0, 0.36], [0.8, 0.06], 'cyan', LIFT * 2);
    decal(b, ribbon, [[-0.3, -0.29], [-0.12, -0.29], [0.24, 0.3], [0.06, 0.3]], of('sheen'), LIFT * 2);
  } else bolted(b, south(0, 1.8, 0), [0, 0], [0.97, 1.08], 0.06, 0.025, ENAMELLED);
  ledge(b, 2.44, 0.08, 0.1, STEEL);
  backing(b, 2.52, 2.82, of('graphite'));
  crown(b, 2.82, 0.1, SOFT);
};

const BADGES: Readonly<Record<string, Build>> = {
  brand: (b) => mark(b, south(0, 1.82, 0.06), 'directorate', { size: 0.62, weight: 0.12, lift: LIFT }, of('graphite')),
  louvre: (b) => louvres(b, bolted(b, south(0, 1.82, 0.05), [0, 0], [0.74, 0.7], 0.03, 0.015, DARK), [0, 0], [0.6, 0.54], 5, of('graphiteLight'), LIFT),
  ducts: (b) => {
    for (const [x, hue] of [[-0.2, 'steel'], [-0.06, 'hazard']] as const) pipe(b, [[x, 0.4, 0.1], [x, 2.48, 0.1]], { radius: 0.045, sides: 5, paint: of(hue) });
    for (const y of [0.9, 1.9]) cuboid(b, [-0.13, y, 0.08], [0.34, 0.07, 0.14], 0, DARK);
  },
  tape: (b) => hatchTape(b, south(0, 0.76, 0.06), [0, 0], [0.88, 0.2]),
  seal: (b) => {
    const face = south(0, 1.82, 0.06);
    hoop(b, face, [0.22, 0.27], 0.02, 10, { face: of('hazard'), outer: of('hazardDeep') });
    disc(b, face, 0.2, 10, of('graphite'), LIFT);
    glint(b, face, [0, 0], [0.12, 0.12], 'amber', LIFT * 2);
  },
};

export function directorateFace({ pick, detail, windowed }: StreetSpot): FaceLayer[] {
  const layers: FaceLayer[] = [{ key: `directorate:${windowed}`, build: (b) => directorate(b, windowed) }];
  if (!windowed && pick < 0.55) {
    const name = chosen(detail, Object.keys(BADGES));
    layers.push({ key: `badge:${name}`, build: BADGES[name]! });
  }
  return layers;
}

export const directoratePost: Build = (b) => post(b, 0.14, DARK, 0.44, 'amber');
