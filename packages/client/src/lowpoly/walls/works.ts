import type { ModelBuilder } from '../builder.ts';
import { barrel, decal, disc, hoop, louvres, patch, pipe, ribbon, type Finish } from '../hardware.ts';
import { bolted, cross, cuboid, DARK, ENAMEL, glint, GREY, LIFT, lit, of, run, slide, SOFT, south, STEEL, type Neon } from '../scenery.ts';
import { script } from '../signage.ts';
import { backing, crown, GLOWING, ink, ledge, moulding, post, SHINE, skirt, toned, type FaceLayer, type Opening } from './face.ts';
import { openingOf, ribbonWindow, runKey, type WindowRun } from '../glazing.ts';

type Build = (b: ModelBuilder) => void;

const PLATED: Finish = { face: toned('deck'), top: of('steelLight'), under: ink, side: of('graphite') };
const GLAZED: Finish = { face: toned('glaze'), top: of('enamelLight'), under: ink, side: of('graphite') };
const CLEAN: Finish = { ...ENAMEL, face: toned('paintwork') };

const lampStrip = (b: ModelBuilder, y: number): void => {
  ledge(b, y, 0.14, 0.05, DARK);
  patch(b, south(-0.04, y + 0.07, 0.05), [0, 0], [0.78, 0.06], SHINE, LIFT);
};

const flood = (b: ModelBuilder, opening: Opening | null): void => {
  skirt(b, 0.5, 0.09, DARK);
  patch(b, south(0, 0.36, 0.09), [0, 0], [1, 0.05], GLOWING, LIFT);
  backing(b, 0.5, 2.8, of('graphiteDeep'), opening);
  if (opening) {
    bolted(b, south(0, 0.95, 0), [0, 0], [0.97, 0.76], 0.05, 0.025, PLATED);
  } else {
    bolted(b, south(0, 1.16, 0), [0, 0], [0.97, 1.18], 0.05, 0.025, PLATED);
    bolted(b, south(0, 2.02, 0), [0, 0], [0.97, 0.46], 0.05, 0.025, PLATED);
  }
  moulding(b, [[0, 0.5], [0.055, 0.5], [0.055, 0.72], [0.052, 0.78]], of('tealDeep'));
  lampStrip(b, 2.34);
  crown(b, 2.72, 0.09, STEEL);
};

const FLOOD: Readonly<Record<string, Build>> = {
  rib: (b) => {
    cuboid(b, [0, 0, 0.02], [0.26, 2.98, 0.2], 0.03, SOFT);
    glint(b, south(0, 1.4, 0.12), [0, 0], [0.06, 1.2], 'cold');
  },
  porthole: (b) => {
    const wall = south(0, 1.52, 0.05);
    hoop(b, wall, [0.28, 0.4], 0.08, 12, { face: of('steel'), outer: of('steelLight'), inner: ink });
    disc(b, wall, 0.29, 12, lit('night'), LIFT);
    decal(b, wall, [[-0.24, -0.1], [-0.08, -0.16], [0.1, -0.06], [0.24, -0.12], [0.18, 0.02], [-0.02, 0.06], [-0.2, 0]], lit('dimCyan'), LIFT * 2);
    for (let bolt = 0; bolt < 6; bolt++) patch(b, slide(wall, Math.cos((bolt / 6) * Math.PI * 2 + 0.5) * 0.34, Math.sin((bolt / 6) * Math.PI * 2 + 0.5) * 0.34, 0.08), [0, 0], [0.05, 0.05], ink, LIFT);
  },
  valve: (b) => {
    run(b, [[0.22, 0.5, 0.12], [0.22, 2.3, 0.12]], 0.07, 'steel', 'hazard');
    const wheel = south(0.22, 1.2, 0.22);
    hoop(b, wheel, [0.13, 0.17], 0.03, 10, { face: of('crimson'), outer: of('crimson'), inner: ink });
    for (const roll of [0, Math.PI / 2]) ribbon(b, wheel, [[-Math.cos(roll) * 0.14, -Math.sin(roll) * 0.14], [Math.cos(roll) * 0.14, Math.sin(roll) * 0.14]], 0.03, of('crimson'), { lift: LIFT });
    barrel(b, [0.22, 1.2, 0.14], [0.22, 1.2, 0.24], [[0, 0.035, of('steelLight')], [1, 0.035, of('steelLight')]], { sides: 6, end: of('steelLight') });
  },
  gauges: (b) => {
    const box = bolted(b, south(-0.06, 1.5, 0.05), [0, 0], [0.74, 0.5], 0.08, 0.025, DARK);
    for (const [x, neon, turn] of [[-0.2, 'cyan', 0.6], [0.14, 'amber', 2.2]] as const) {
      const dial = slide(box, x, 0.05);
      disc(b, dial, 0.13, 10, of('ink'), LIFT);
      ribbon(b, dial, [[0, 0], [Math.cos(turn) * 0.1, Math.sin(turn) * 0.1]], 0.022, of('crimson'), { lift: LIFT * 2 });
      glint(b, box, [x, -0.17], [0.16, 0.04], neon);
    }
  },
  code: (b) => script(b, south(0, 1.36, 0.05), 'S4', { size: 0.5, weight: 0.09, lift: LIFT }, of('ink')),
  level: (b) => {
    const wall = south(0.2, 1.24, 0.05);
    patch(b, wall, [0, 0], [0.16, 1.0], of('ink'), LIFT);
    for (let step = 0; step < 6; step++) patch(b, wall, [step % 2 ? 0.03 : 0, -0.42 + step * 0.17], [step % 2 ? 0.08 : 0.14, 0.03], ink, LIFT * 2);
    patch(b, wall, [0, 0.18], [0.24, 0.05], of('crimson'), LIFT * 3);
  },
};

const clinic = (b: ModelBuilder, opening: Opening | null): void => {
  skirt(b, 0.2, 0.06, DARK);
  backing(b, 0.2, 2.8, of('graphite'), opening);
  bolted(b, south(0, 0.66, 0), [0, 0], [0.98, 0.88], 0.045, 0.02, GLAZED);
  ledge(b, 1.12, 0.08, 0.05, SOFT);
  patch(b, south(0, 1.16, 0.05), [0, 0], [1, 0.03], GLOWING, LIFT);
  if (!opening) bolted(b, south(0, 1.76, 0), [0, 0], [0.98, 1.1], 0.045, 0.02, CLEAN);
  lampStrip(b, 2.34);
  crown(b, 2.72, 0.08, ENAMEL);
};

const CLINIC: Readonly<Record<string, Build>> = {
  rail: (b) => {
    pipe(b, [[-0.5, 0.95, 0.13], [0.5, 0.95, 0.13]], { radius: 0.03, sides: 5, paint: of('steelLight') });
    for (const x of [-0.3, 0.3]) cuboid(b, [x, 0.92, 0.07], [0.05, 0.05, 0.14], 0, STEEL);
  },
  monitor: (b) => {
    const frame = bolted(b, south(0, 1.72, 0.045), [0, 0], [0.76, 0.54], 0.08, 0.03, DARK);
    patch(b, frame, [0, 0], [0.66, 0.44], of('glass'), LIFT);
    ribbon(b, frame, [[-0.3, 0.02], [-0.12, 0.02], [-0.06, 0.16], [0.02, -0.14], [0.08, 0.02], [0.3, 0.02]], 0.022, lit('green'), { lift: LIFT * 2 });
    glint(b, frame, [-0.2, -0.16], [0.16, 0.04], 'amber', LIFT * 2);
  },
  cross: (b) => cross(b, south(0, 1.76, 0.045), [0, 0], 0.5, of('teal')),
  cabinet: (b) => {
    const box = bolted(b, south(0, 1.74, 0), [0, 0], [0.74, 0.66], 0.2, 0.025, GREY);
    patch(b, box, [0, 0.02], [0.62, 0.5], lit('dimGreen'), LIFT);
    for (const y of [-0.08, 0.14]) patch(b, box, [0, y], [0.62, 0.03], ink, LIFT * 2);
    for (const [x, y, hue] of [[-0.2, -0.03, 'ink'], [0, -0.02, 'crimson'], [0.18, -0.03, 'ink'], [-0.1, 0.19, 'hazard'], [0.14, 0.2, 'ink']] as const) patch(b, box, [x, y], [0.09, 0.09], of(hue), LIFT * 3);
  },
  code: (b) => script(b, south(0, 1.78, 0.045), 'C4', { size: 0.46, weight: 0.08, lift: LIFT }, of('graphite')),
  chart: (b) => {
    const frame = bolted(b, south(0.1, 1.66, 0.045), [0, 0], [0.34, 0.46], 0.03, 0.01, STEEL);
    patch(b, frame, [0, 0], [0.28, 0.4], of('ink'), LIFT);
    for (let line = 0; line < 4; line++) patch(b, frame, [-0.02, 0.12 - line * 0.08], [0.2, 0.025], of(line === 2 ? 'crimson' : 'steel'), LIFT * 2);
  },
  outlet: (b) => {
    const strip0 = bolted(b, south(0, 1.36, 0.045), [0, 0], [0.7, 0.18], 0.04, 0.015, SOFT);
    for (const [x, neon] of [[-0.24, 'green'], [0, 'cyan'], [0.24, 'amber']] as const) {
      disc(b, slide(strip0, x, 0), 0.055, 8, ink, LIFT);
      glint(b, strip0, [x + 0.09, 0.03], [0.03, 0.03], neon as Neon);
    }
    louvres(b, bolted(b, south(0, 2.12, 0.045), [0, 0], [0.5, 0.2], 0.03, 0.01, SOFT), [0, 0], [0.4, 0.12], 2, ink, LIFT);
  },
};

export interface WorksSpot {
  readonly along: number;
  readonly pick: number;
  readonly detail: number;
  readonly accent: number;
  readonly window: WindowRun | null;
}

export function worksFace(clinical: boolean, { along, pick, detail, accent, window }: WorksSpot): FaceLayer[] {
  const hole = window && openingOf('ribbon', window);
  const layers: FaceLayer[] = [{ key: `${clinical ? 'clinic' : 'flood'}:${window ? runKey(window) : ''}`, build: (b) => (clinical ? clinic : flood)(b, hole), glow: accent }];
  if (window) return [...layers, { key: `lookout:${clinical}:${runKey(window)}`, build: ribbonWindow(window, true, clinical ? ENAMEL : STEEL, false) }];
  if (!clinical && ((along % 4) + 4) % 4 === 0) return [...layers, { key: 'flood:rib', build: FLOOD.rib! }];
  if (pick >= 0.6) return layers;
  const sets = clinical ? CLINIC : FLOOD;
  const names = Object.keys(sets).filter((name) => name !== 'rib');
  const name = names[Math.min(names.length - 1, Math.floor(detail * names.length))]!;
  return [...layers, { key: `${clinical ? 'clinic' : 'flood'}:${name}`, build: sets[name]! }];
}

export const worksPost = (clinical: boolean): Build => (b) => post(b, 0.13, clinical ? GREY : DARK, 0.5, clinical ? null : 'cyan');
