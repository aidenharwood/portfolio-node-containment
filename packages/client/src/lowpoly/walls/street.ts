import type { WallMaterialId } from '@containment/shared';
import type { ModelBuilder } from '../builder.ts';
import { glyphCells, KANA } from '../glyphs.ts';
import { decal, disc, hoop, louvres, patch, pipe, slab, type Finish } from '../hardware.ts';
import { paper } from '../props/parts.ts';
import { bolted, cooler, cuboid, DARK, glint, GREY, hatchTape, LIFT, lit, of, outlined, screen, slide, SOFT, south, STEEL, STONE } from '../scenery.ts';
import { mark, script } from '../signage.ts';
import { backing, crown, ink, ledge, post, SHINE, skirt, strip, toned, type FaceLayer, type Opening } from './face.ts';
import { backroom, HAB_WINDOWS, openingOf, ribbonWindow, runKey, SCENE_NAMES, SHOP_WINDOWS, type OpeningName, type WindowRun } from '../glazing.ts';

type Build = (b: ModelBuilder) => void;
export type StreetMaterial = Exclude<WallMaterialId, 'wall'>;

const SHELLS: Readonly<Record<StreetMaterial, (b: ModelBuilder, opening: Opening | null) => void>> = {
  cladding: (b, opening) => {
    skirt(b, 0.3, 0.05, DARK);
    backing(b, 0.3, 2.44, toned('sheeting'), opening);
    ledge(b, 0.74, 0.07, 0.035, SOFT);
    ledge(b, 2.44, 0.07, 0.05, STEEL);
    backing(b, 2.51, 2.84, of('graphite'));
    crown(b, 2.84, 0.07, STEEL);
  },
  blockwork: (b, opening) => {
    skirt(b, 0.34, 0.05, STONE);
    backing(b, 0.34, 2.56, toned('blocks'), opening);
    ledge(b, 2.56, 0.1, 0.045, STONE);
    backing(b, 2.66, 2.84, toned('blocks'));
    crown(b, 2.84, 0.07, STONE);
  },
  brick: (b, opening) => {
    skirt(b, 0.3, 0.05, STONE);
    backing(b, 0.3, 2.62, toned('brick'), opening);
    ledge(b, 2.62, 0.08, 0.03, { face: toned('brick'), top: toned('brick'), under: ink, side: ink });
    ledge(b, 2.7, 0.12, 0.055, { face: toned('brick'), top: toned('brick'), under: ink, side: ink });
    crown(b, 2.82, 0.08, STONE);
  },
};

const tube: Build = (b) => {
  pipe(b, [[-0.5, 2.68, 0.06], [0.5, 2.68, 0.06]], { radius: 0.03, sides: 4, paint: SHINE });
  for (const x of [-0.25, 0.25]) cuboid(b, [x, 2.63, 0.03], [0.05, 0.1, 0.07], 0, STEEL);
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
  column: (b) => {
    const board = bolted(b, south(0, 1.5, 0), [0, 0], [0.34, 1.32], 0.07, 0.03, DARK);
    outlined(b, board, [0, 0], [0.28, 1.26], 0.06, 0.02, lit('pink'));
    for (let place = 0; place < 4; place++) for (const { x, y } of glyphCells(KANA[(place * 3 + 2) % KANA.length]!)) patch(b, board, [(x - 2) * 0.038, 0.46 - place * 0.29 + (y - 2) * 0.038], [0.038, 0.038], lit(place === 3 ? 'cyan' : 'pink'), LIFT);
  },
  terminal: (b) => {
    const box = bolted(b, south(0, 1.32, 0), [0, 0], [0.5, 0.66], 0.1, 0.03, GREY);
    screen(b, slide(box, 0, 0.11), [0.4, 0.3], 'cyan', 6);
    for (const x of [-0.13, 0, 0.13]) for (const y of [-0.14, -0.23]) patch(b, box, [x, y], [0.08, 0.05], of('graphite'), LIFT);
    pipe(b, [[0.12, 1.65, 0.04], [0.12, 2.42, 0.04]], { radius: 0.026, sides: 4, paint: of('steel') });
  },
};

const PLAIN_BLANKS: Readonly<Record<StreetMaterial, readonly string[]>> = {
  cladding: ['cooler', 'conduit', 'vent', 'column', 'poster', 'drain', 'terminal', 'number', 'tag'],
  blockwork: ['cooler', 'conduit', 'vent', 'drain', 'column', 'number', 'terminal', 'tag'],
  brick: ['drain', 'cooler', 'vent', 'ivy', 'conduit', 'tag', 'terminal'],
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
  readonly window: WindowRun | null;
  readonly hollow: boolean;
  readonly glow: number | null;
  readonly neon: number | null;
}

const chosen = <T,>(share: number, options: readonly T[]): T => options[Math.min(options.length - 1, Math.floor(share * options.length))]!;

export const windowIn = (material: WallMaterialId): OpeningName => (material === 'wall' ? 'ribbon' : material === 'cladding' ? 'shop' : 'hab');

const shellOf = (key: string, window: WindowRun | null, build: (b: ModelBuilder, opening: Opening | null) => void, name: OpeningName): FaceLayer =>
  ({ key: `${key}:shell:${window ? runKey(window) : ''}`, build: (b) => build(b, window ? openingOf(name, window) : null) });

const behind = (detail: number, glow: number | null): FaceLayer => {
  const scene = glow === null ? 'dark' : chosen(detail, SCENE_NAMES);
  return { key: `backroom:${scene}`, build: backroom(scene, glow !== null), ...(glow === null ? {} : { glow }) };
};

export function streetFace(material: StreetMaterial, { pick, detail, window, hollow, glow, neon }: StreetSpot): FaceLayer[] {
  const layers: FaceLayer[] = [shellOf(material, window, SHELLS[material], windowIn(material))];
  const awake = glow !== null;
  const tint = awake ? { glow } : {};
  if (window && material === 'cladding') {
    const name = chosen(pick, Object.keys(SHOP_WINDOWS));
    layers.push({ key: `shop:${name}:${awake}`, build: (b) => SHOP_WINDOWS[name]!(b, awake), ...tint });
  } else if (window) {
    const name = chosen(pick, Object.keys(HAB_WINDOWS));
    layers.push({ key: `hab:${material}:${name}:${awake}`, build: (b) => HAB_WINDOWS[name]!(b, material === 'brick' ? DARK : SOFT, awake), ...tint });
  } else if (pick < 0.62) {
    const name = chosen(detail, PLAIN_BLANKS[material]);
    layers.push({ key: `blank:${name}`, build: name === 'ivy' ? ivy : BLANKS[name]! });
  }
  if (window && hollow) layers.push(behind(detail, glow));
  if (neon !== null) layers.push({ key: 'tube', build: tube, glow: neon });
  return layers;
}

export const STREET_POSTS: Readonly<Record<StreetMaterial, Build>> = {
  cladding: (b) => post(b, 0.1, STEEL, 0.34),
  blockwork: (b) => post(b, 0.1, STONE, 0.36),
  brick: (b) => post(b, 0.09, STONE, 0.34),
};

const ENAMELLED: Finish = { face: toned('paintwork'), top: of('enamelLight'), under: of('enamelDeep'), side: of('enamelDark') };

const directorate = (b: ModelBuilder, opening: Opening | null): void => {
  skirt(b, 0.4, 0.09, DARK);
  strip(b, 0.31, 0.03, 0.09, 'amber');
  backing(b, 0.4, 2.44, of('graphite'), opening);
  bolted(b, south(0, 0.76, 0), [0, 0], [0.97, 0.62], 0.06, 0.025, ENAMELLED);
  ledge(b, 1.1, 0.12, 0.075, { face: of('hazard'), top: of('hazard'), under: of('hazardDeep'), side: ink });
  if (!opening) bolted(b, south(0, 1.8, 0), [0, 0], [0.97, 1.08], 0.06, 0.025, ENAMELLED);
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

const COLD_LIGHT = 0x9fe6ff;

export function directorateFace({ pick, detail, window, hollow }: StreetSpot): FaceLayer[] {
  const layers: FaceLayer[] = [shellOf('directorate', window, directorate, 'ribbon')];
  if (window) {
    layers.push({ key: `directorate:ribbon:${runKey(window)}`, build: ribbonWindow(window, false, DARK, true), glow: COLD_LIGHT });
    if (hollow) layers.push(behind(detail, COLD_LIGHT));
  } else if (pick < 0.55) {
    const name = chosen(detail, Object.keys(BADGES));
    layers.push({ key: `badge:${name}`, build: BADGES[name]! });
  }
  return layers;
}

export const directoratePost: Build = (b) => post(b, 0.14, DARK, 0.44, 'amber');
