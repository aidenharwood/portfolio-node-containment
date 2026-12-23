import type { BADGES, Blank, StreetMaterial } from '../../src/lowpoly/wallSet.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { glyphCells, KANA } from '../kit/glyphs.ts';
import { decal, disc, hoop, louvres, patch, pipe, slab, type Finish } from '../kit/hardware.ts';
import { paper } from '../props/parts.ts';
import { bolted, cooler, cuboid, DARK, glint, GREY, hatchTape, LIFT, of, outlined, screen, slide, SOFT, south, STEEL, STONE, type Hue } from '../kit/scenery.ts';
import { mark, script, scriptWidth } from '../kit/signage.ts';
import { backing, crown, ink, ledge, post, SHINE, skirt, strip, toned, type Opening } from './face.ts';

type Build = (b: ModelBuilder) => void;

export const STREET_SHELLS: Readonly<Record<StreetMaterial, (b: ModelBuilder, opening: Opening | null) => void>> = {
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

export const tube: Build = (b) => {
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

const kanaStrip = (glyphs: readonly number[]): Build => (b) => {
  const tall = glyphs.length * 0.29 + 0.16;
  const board = bolted(b, south(0, 1.6, 0), [0, 0], [0.34, tall], 0.07, 0.03, DARK);
  outlined(b, board, [0, 0], [0.28, tall - 0.06], 0.06, 0.02, SHINE);
  glyphs.forEach((glyph, place) => {
    for (const { x, y } of glyphCells(KANA[glyph % KANA.length]!)) patch(b, board, [(x - 2) * 0.038, ((glyphs.length - 1) / 2 - place) * 0.29 + (y - 2) * 0.038], [0.038, 0.038], SHINE, LIFT);
  });
};

const scrawl = (near: Hue, far: Hue, word: string, lean: number): Build => (b) => {
  const wall = south(0, 1.3, 0);
  decal(b, wall, [[-0.42, -0.2 - lean], [-0.08, -0.26], [0.04, 0.08], [-0.3, 0.2 + lean]], of(near), LIFT);
  decal(b, wall, [[-0.04, -0.18], [0.38, -0.12 + lean], [0.3, 0.24 + lean], [0.02, 0.12]], of(far), LIFT * 2);
  script(b, wall, word, { size: Math.min(0.3, 0.72 / scriptWidth(word, 1)), weight: 0.045, lift: LIFT * 3 }, of('graphiteDeep'));
};

const stencilled = (text: string, hue: Hue): Build => (b) => script(b, south(0, 1.62, 0), text, { size: Math.min(0.46, 0.8 / scriptWidth(text, 1)), weight: 0.075, lift: LIFT }, of(hue));

export const BLANK_BUILDS: Readonly<Record<Blank, Build>> = {
  ivy: (b) => ivy(b),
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
  'strip 1': kanaStrip([2, 5, 0, 7]),
  'strip 2': kanaStrip([4, 1, 6]),
  'strip 3': kanaStrip([3, 7, 2, 1, 5]),
  'strip 4': kanaStrip([6, 0]),
  'scrawl 1': scrawl('tealLight', 'rose', 'HI', -0.12),
  'scrawl 2': scrawl('ochre', 'plumLight', 'EEL', 0.1),
  'scrawl 3': scrawl('scarletLight', 'cream', '13', -0.05),
  'scrawl 4': scrawl('leafLight', 'blueLight', 'WAKE', 0.14),
  'stencil 1': stencilled('A2', 'enamelDark'),
  'stencil 2': stencilled('04', 'hazardDeep'),
  'stencil 3': stencilled('W-3', 'enamelDark'),
  'stencil 4': stencilled('KL', 'steelLight'),
  'stencil 5': stencilled('19', 'enamelDeep'),
  terminal: (b) => {
    const box = bolted(b, south(0, 1.32, 0), [0, 0], [0.5, 0.66], 0.1, 0.03, GREY);
    screen(b, slide(box, 0, 0.11), [0.4, 0.3], 'cyan', 6);
    for (const x of [-0.13, 0, 0.13]) for (const y of [-0.14, -0.23]) patch(b, box, [x, y], [0.08, 0.05], of('graphite'), LIFT);
    pipe(b, [[0.12, 1.65, 0.04], [0.12, 2.42, 0.04]], { radius: 0.026, sides: 4, paint: of('steel') });
  },
};

const ivy: Build = (b) => {
  const wall = south(0, 0, 0.02);
  for (const [x, y, size, hue] of [[-0.3, 2.5, 0.2, 'leaf'], [-0.1, 2.4, 0.24, 'leafDeep'], [-0.24, 2.16, 0.2, 'leaf'], [0.12, 2.52, 0.2, 'leaf'], [-0.36, 1.9, 0.16, 'leafDeep'], [-0.18, 1.76, 0.16, 'leafLight'], [0.3, 2.44, 0.16, 'leafDeep'], [-0.3, 1.54, 0.13, 'leaf']] as const) {
    decal(b, wall, [[x, y - size], [x + size * 0.7, y - size * 0.3], [x + size * 0.5, y + size * 0.5], [x - size * 0.4, y + size * 0.6], [x - size * 0.7, y - size * 0.2]], of(hue), LIFT * (1 + (hue === 'leaf' ? 1 : hue === 'leafLight' ? 2 : 0)));
  }
};

export const STREET_POSTS: Readonly<Record<StreetMaterial, Build>> = {
  cladding: (b) => post(b, 0.1, STEEL, 0.34),
  blockwork: (b) => post(b, 0.1, STONE, 0.36),
  brick: (b) => post(b, 0.09, STONE, 0.34),
};

const ENAMELLED: Finish = { face: toned('paintwork'), top: of('enamelLight'), under: of('enamelDeep'), side: of('enamelDark') };

export const corporateShell = (b: ModelBuilder, opening: Opening | null): void => {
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

export const BADGE_BUILDS: Readonly<Record<(typeof BADGES)[number], Build>> = {
  brand: (b) => mark(b, south(0, 1.82, 0.06), 'mcorp', { size: 0.62, weight: 0.12, lift: LIFT }, of('graphite')),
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

export const corporatePost: Build = (b) => post(b, 0.14, DARK, 0.44, 'amber');
