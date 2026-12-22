import type { ModelBuilder } from '../builder.ts';
import { chamfered, decal, louvres, patch, pipe, type Finish, type Panel } from '../hardware.ts';
import { occupant } from '../props/parts.ts';
import { AMBER, bolted, chevronRow, DARK, ENAMEL, glint, GREY, LIFT, lit, of, screen, slide, SOFT, south, STEEL, under, type Neon, type Pair } from '../scenery.ts';
import { mark, script } from '../signage.ts';
import { backing, crown, ink, ledge, moulding, post, skirt, strip, toned, type FaceLayer } from './face.ts';

const CLEAN: Finish = { ...ENAMEL, face: toned('paintwork') };
const [LOWER, UPPER]: readonly Pair[] = [[0.82, 1.04], [1.96, 0.78]];

function frame(b: ModelBuilder): void {
  skirt(b, 0.27, 0.1, DARK);
  strip(b, 0.17, 0.028, 0.1, 'amber');
  backing(b, 0.27, 2.4, of('graphite'));
  moulding(b, [[0, 2.4], [0.26, 2.4], [0.26, 2.54], [0.22, 2.54], [0.22, 2.46], [0, 2.46]], STEEL);
  patch(b, under(0, 2.4, 0.18), [0, 0], [0.8, 0.07], lit('cold'), LIFT);
  for (const [z, y, radius, hue] of [[0.05, 2.54, 0.045, 'hazard'], [0.15, 2.52, 0.032, 'steelLight']] as const) pipe(b, [[-0.5, y, z], [0.5, y, z]], { radius, sides: 4, paint: of(hue) });
  backing(b, 2.46, 2.8, of('graphiteDeep'));
  crown(b, 2.8, 0.09, SOFT);
}

const lower = (b: ModelBuilder, x = 0, wide = 0.97, look: Finish = CLEAN): Panel => bolted(b, south(x, LOWER![0], 0), [0, 0], [wide, LOWER![1]], 0.055, 0.025, look);
const upper = (b: ModelBuilder, x = 0, wide = 0.97, look: Finish = CLEAN): Panel => bolted(b, south(x, UPPER![0], 0), [0, 0], [wide, UPPER![1]], 0.055, 0.025, look);
const band = (b: ModelBuilder): Panel => {
  ledge(b, 1.38, 0.16, 0.07, AMBER);
  return south(0, 1.46, 0.07);
};

function plain(b: ModelBuilder): void {
  frame(b);
  lower(b);
  upper(b);
  band(b);
}

const NOTICES: readonly (readonly [string, string, string])[] = [['DO NOT', 'ANSWER', 'IT'], ['EYES', 'ON THE', 'FLOOR'], ['COUNT', 'YOUR', 'TEAM'], ['NO', 'LONE', 'WORK']];

const coded = (code: string) => (b: ModelBuilder): void => {
  plain(b);
  script(b, south(0, 1.98, 0.055), code, { size: code.length > 2 ? 0.34 : 0.46, weight: 0.075, lift: LIFT }, of('graphite'));
};

const MODULES = {
  plain,
  split: (b) => {
    frame(b);
    for (const x of [-0.245, 0.245]) lower(b, x, 0.47);
    upper(b);
    for (const y of [-0.34, 0.34]) for (const x of [-0.38, 0.38]) patch(b, south(x, 1.96 + y * 0.85, 0.055), [0, 0], [0.05, 0.05], of('enamelDark'), LIFT);
    band(b);
  },
  labelled: (b) => {
    plain(b);
    script(b, south(-0.06, 1.46, 0.07), 'SECTOR', { size: 0.085, lift: LIFT }, ink);
    patch(b, south(0.38, 1.46, 0.07), [0, 0], [0.12, 0.05], ink, LIFT);
    for (const x of [-0.3, 0, 0.3]) patch(b, south(x, 0.42, 0.055), [0, 0], [0.16, 0.035], of('enamelDark'), LIFT);
  },
  grille: (b) => {
    frame(b);
    lower(b);
    band(b);
    louvres(b, upper(b, 0, 0.97, DARK), [0, 0], [0.8, 0.6], 6, of('graphiteLight'), LIFT);
  },
  cabinet: (b) => {
    frame(b);
    upper(b);
    band(b);
    const box = bolted(b, south(0, 0.86, 0), [0, 0], [0.82, 0.96], 0.2, 0.04, GREY);
    const door = bolted(b, box, [-0.1, 0], [0.54, 0.82], 0.025, 0.015, SOFT);
    mark(b, door, 'bolt', { y: 0.16, size: 0.26, weight: 0.05, lift: LIFT }, of('hazard'));
    louvres(b, door, [0, -0.22], [0.36, 0.18], 3, ink, LIFT);
    for (const [y, neon] of [[0.32, 'green'], [0.2, 'amber'], [0.08, 'red']] as const) glint(b, box, [0.3, y], [0.08, 0.06], neon);
    pipe(b, [[0.3, 1.34, 0.1], [0.3, 2.42, 0.1]], { radius: 0.04, sides: 5, paint: of('steel') });
    pipe(b, [[0.18, 1.34, 0.09], [0.18, 2.42, 0.09]], { radius: 0.028, sides: 4, paint: of('hazard') });
  },
  lockers: (b) => {
    frame(b);
    for (let row = 0; row < 3; row++) for (const x of [-0.245, 0.245]) {
      const taken = row * 2 + (x > 0 ? 1 : 0);
      const face = bolted(b, south(x, 0.64 + row * 0.7, 0), [0, 0], [0.47, 0.67], 0.09, 0.025, CLEAN);
      const slot = bolted(b, face, [0.13, -0.02], [0.07, 0.26], 0.03, 0.01, DARK);
      glint(b, slot, [0, 0.08], [0.04, 0.04], taken === 3 ? 'red' : taken === 5 ? 'amber' : 'green');
      patch(b, face, [-0.07, 0.2], [0.22, 0.09], of('graphite'), LIFT);
      patch(b, face, [-0.07, -0.22], [0.24, 0.03], of('enamelDark'), LIFT);
    }
  },
  window: (b) => {
    frame(b);
    lower(b);
    const box = bolted(b, south(0, 1.86, 0), [0, 0], [1.0, 1.0], 0.1, 0.04, DARK);
    patch(b, box, [0, 0], [0.94, 0.82], lit('dimCyan'), LIFT);
    patch(b, box, [0, -0.35], [0.94, 0.12], of('glass'), LIFT * 2);
    glint(b, box, [0.26, 0.1], [0.2, 0.14], 'cyan', LIFT * 2);
    patch(b, box, [0.26, 0.02], [0.03, 0.02], of('glass'), LIFT * 2);
    occupant(b, box, -0.14, -0.41, LIFT * 3);
    for (const x of [-0.47, 0.47]) patch(b, box, [x, 0], [0.04, 0.82], of('graphite'), LIFT * 4);
  },
  screens: (b) => {
    plain(b);
    const box = bolted(b, south(0, 1.94, 0.05), [0, 0], [0.84, 0.62], 0.08, 0.03, DARK);
    screen(b, slide(box, -0.15, 0), [0.46, 0.5], 'cyan', 5);
    screen(b, slide(box, 0.26, 0.13), [0.24, 0.22], 'amber', 2);
    screen(b, slide(box, 0.26, -0.13), [0.24, 0.22], 'green', 3);
  },
  hazard: (b) => {
    frame(b);
    upper(b);
    band(b);
    const box = lower(b, 0, 0.97, SOFT);
    chevronRow(b, box, [0, 0.3], 4, [0.23, 0.26], of('hazard'), LIFT);
    louvres(b, box, [0, -0.18], [0.7, 0.42], 5, ink, LIFT);
  },
} satisfies Record<string, (b: ModelBuilder) => void>;

const noticed = (lines: readonly [string, string, string], neon: Neon | null) => (b: ModelBuilder): void => {
  plain(b);
  const sign = bolted(b, south(0, 1.96, 0.05), [0, 0], [0.76, 0.6], 0.03, 0.012, neon ? DARK : AMBER);
  if (neon) decal(b, sign, chamfered([0, 0], [0.7, 0.54], 0.06), of('glass'), LIFT);
  else patch(b, sign, [0, 0.19], [0.7, 0.16], ink, LIFT);
  lines.forEach((line, row) => script(b, sign, line, { y: 0.19 - row * 0.185, size: 0.11, lift: LIFT * 2 }, neon ? lit(neon) : row === 0 ? of('hazard') : ink));
};

export interface FacilitySpot {
  readonly pick: number;
  readonly run: number;
  readonly detail: number;
  readonly code: string;
}

const layer = (name: string, build: (b: ModelBuilder) => void): FaceLayer[] => [{ key: `facility:${name}`, build }];

export function facilityFace({ pick, run, detail, code }: FacilitySpot): FaceLayer[] {
  if (run < 0.1) return layer('lockers', MODULES.lockers);
  if (run < 0.17) return layer('window', MODULES.window);
  if (pick < 0.4) return layer('plain', MODULES.plain);
  if (pick < 0.55) return layer('split', MODULES.split);
  if (pick < 0.65) return layer('labelled', MODULES.labelled);
  if (pick < 0.74) return layer('grille', MODULES.grille);
  if (pick < 0.8) return layer('cabinet', MODULES.cabinet);
  if (pick < 0.85) return layer('screens', MODULES.screens);
  if (pick < 0.9) return layer('hazard', MODULES.hazard);
  if (pick < 0.94) {
    const index = Math.floor(detail * NOTICES.length * 2);
    return layer(`notice${index}`, noticed(NOTICES[index % NOTICES.length]!, index < NOTICES.length ? null : 'red'));
  }
  return layer(`code ${code}`, coded(code));
}

export const facilityPost = (b: ModelBuilder): void => post(b, 0.13, DARK, 0.34, 'red');
