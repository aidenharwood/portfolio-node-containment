import type { ModelBuilder } from '../kit/builder.ts';
import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, panelAt, patch, slab } from '../kit/hardware.ts';
import { chevronRow, cuboid, DARK, glint, lit, of, pane, slide, south, STEEL, type Hue, type Pair } from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';
import { blink, buzz, prop, type PropDesign } from './kit.ts';

type Band = 'under' | 'skirt' | 'body' | 'stripe' | 'waist' | 'window' | 'cant' | 'shoulder' | 'roof';

const SECTION: readonly { readonly at: Pair; readonly band: Band }[] = [
  { at: [-0.5, 0.17], band: 'under' },
  { at: [0.26, 0.17], band: 'skirt' },
  { at: [0.42, 0.36], band: 'body' },
  { at: [0.46, 0.6], band: 'stripe' },
  { at: [0.462, 0.69], band: 'waist' },
  { at: [0.46, 0.8], band: 'window' },
  { at: [0.42, 1.36], band: 'cant' },
  { at: [0.36, 1.48], band: 'shoulder' },
  { at: [0.18, 1.62], band: 'roof' },
  { at: [-0.5, 1.68], band: 'roof' },
];

const PAINTS: Readonly<Record<Band, Hue>> = { under: 'graphiteDeep', skirt: 'graphite', body: 'enamel', stripe: 'blueLight', waist: 'enamelLight', window: 'tint', cant: 'enamelLight', shoulder: 'enamel', roof: 'enamelDeep' };
const paintOf = (band: Band, glazed: boolean) => (band === 'stripe' ? lit('cyan') : band === 'window' ? (glazed ? pane('tint', 0.36) : of('glass')) : of(PAINTS[band], { flat: true }));

interface Station {
  readonly x: number;
  readonly out: number;
  readonly high: number;
}

const placed = ({ x, out, high }: Station): Point[] => SECTION.map(({ at: [z, y] }): Point => [x, 0.17 + (y - 0.17) * high, -0.5 + (z + 0.5) * out]);

function shell(b: ModelBuilder, from: Station, to: Station, open: readonly Band[] = [], glazed = true): void {
  const [near, far] = [placed(from), placed(to)];
  b.newSurface();
  for (let index = 0; index + 1 < SECTION.length; index++) {
    const { band } = SECTION[index]!;
    if (open.includes(band)) continue;
    const corners = [near[index]!, far[index]!, far[index + 1]!, near[index + 1]!];
    const outward: Point = band === 'under' ? [0, -1, 0] : band === 'roof' || band === 'shoulder' ? [0, 1, 0.3] : [0, 0, 1];
    b.lined(of('enamelDark', { flat: true }), () => b.facet(corners, outward, paintOf(band, glazed)));
  }
  b.newSurface();
}

function track(b: ModelBuilder): void {
  slab(b, [-0.5, 0, -0.5], [0.5, 0.07, 0.3], 0, { front: of('graphite'), top: of('graphiteLight') });
  slab(b, [-0.5, 0.07, -0.14], [0.5, 0.12, 0.1], 0, { front: of('steel'), back: of('steel'), top: of('steelLight') });
  glint(b, south(0, 0.035, 0.3), [0, 0], [1, 0.024], 'cyan', 0.002);
}

function cabin(b: ModelBuilder, x0: number, x1: number, seat: boolean): void {
  slab(b, [x0, 0.3, -0.5], [x1, 0.35, 0.4], 0, { top: of('graphiteLight') });
  b.newSurface();
  for (const [low, high, z0, z1, hue] of [[0.35, 0.8, 0.38, 0.4, 'enamelDark'], [1.34, 1.46, 0.36, 0.32, 'enamelDeep']] as const) b.facet([[x0, low, z0], [x1, low, z0], [x1, high, z1], [x0, high, z1]], [0, 0, -1], of(hue, { flat: true }));
  b.facet([[x0, 1.46, 0.32], [x1, 1.46, 0.32], [x1, 1.6, -0.5], [x0, 1.6, -0.5]], [0, -1, 0], of('enamel', { flat: true }));
  b.newSurface();
  patch(b, panelAt([(x0 + x1) / 2, 1.55, -0.2], [0, -1, -0.17], [0, 0, 1]), [0, 0], [x1 - x0, 0.06], lit('cold'), 0.02);
  if (!seat) return;
  slab(b, [x0 + 0.04, 0.35, 0.06], [x1 - 0.04, 0.58, 0.38], 0.02, { front: of('graphite'), back: of('blueDeep'), side: of('graphite'), top: of('blueLight') });
  slab(b, [x0 + 0.04, 0.58, 0.3], [x1 - 0.04, 0.96, 0.38], 0.02, { front: of('graphite'), back: of('blue'), side: of('graphite'), top: of('blueLight') });
}

const RAILHEAD = 0.17;
const TALL = 1.85;
const HEADROOM = { y: RAILHEAD * (1 - TALL), scale: [1, TALL, 1] } as const;
const raised = (y: number): number => RAILHEAD + (y - RAILHEAD) * TALL;

const FULL = (x: number): Station => ({ x, out: 1, high: 1 });

const mullion = (b: ModelBuilder, x: number, half = 0.035): void => {
  b.facet([[x - half, 0.8, 0.468], [x + half, 0.8, 0.468], [x + half, 1.36, 0.428], [x - half, 1.36, 0.428]], [0, 0, 1], of('enamelLight', { flat: true }));
};

export const tramWindow = prop((b) => {
  track(b);
  b.at(HEADROOM, () => {
    shell(b, FULL(-0.5), FULL(0.5));
    cabin(b, -0.5, 0.5, true);
    b.newSurface();
    mullion(b, -0.47);
    mullion(b, 0.47);
    slab(b, [-0.3, 0.2, -0.3], [0.3, 0.3, 0.36], 0.02, { front: of('steel'), side: of('graphite'), bottom: of('graphiteDeep') });
    slab(b, [-0.36, 1.62, -0.5], [0.36, 1.74, -0.06], 0.02, { front: of('enamelDark'), side: of('enamelDark'), top: of('enamelDeep') });
  });
});

export const tramDoor = prop((b, moving) => {
  track(b);
  b.at(HEADROOM, () => {
    const DOOR = 0.36;
    shell(b, FULL(-0.5), FULL(-DOOR), [], false);
    shell(b, FULL(DOOR), FULL(0.5), [], false);
    shell(b, FULL(-DOOR), FULL(DOOR), ['skirt', 'body', 'stripe', 'waist', 'window']);
    cabin(b, -0.5, 0.5, false);
    slab(b, [-DOOR, 0.2, 0.2], [DOOR, 0.34, 0.5], 0.02, { front: of('graphite'), side: of('graphite'), top: of('steel') });
    chevronRow(b, south(0, 0.27, 0.5), [0, 0], 5, [0.14, 0.1], of('hazard'));
    for (const side of [-1, 1]) {
      const x = side * 0.178;
      slab(b, [x - 0.165, 0.35, 0.39], [x + 0.165, 0.82, 0.43], 0.01, { front: of('enamel'), back: of('enamelDark'), side: of('graphite') });
      slab(b, [x - 0.165, 0.82, 0.385], [x - 0.125, 1.38, 0.42], 0, of('enamel'));
      slab(b, [x + 0.125, 0.82, 0.385], [x + 0.165, 1.38, 0.42], 0, of('enamel'));
      slab(b, [x - 0.165, 1.3, 0.385], [x + 0.165, 1.38, 0.42], 0, of('enamel'));
      slab(b, [x - 0.13, 0.82, 0.395], [x + 0.13, 1.3, 0.405], 0, { front: pane('tint', 0.42) });
      glint(b, south(x, 0.645, 0.43), [0, 0], [0.33, 0.09], 'cyan');
      slab(b, [side * 0.385 - 0.03, 0.34, 0.38], [side * 0.385 + 0.03, 1.44, 0.475], 0.01, of('graphiteLight'));
    }
    slab(b, [-0.42, 1.38, 0.34], [0.42, 1.48, 0.47], 0.01, { front: of('graphite'), side: of('graphite'), top: of('graphiteLight'), bottom: of('graphiteDeep') });
    barrel(b, [0.08, 0.35, -0.12], [0.08, 1.58, -0.12], [[0, 0.018, of('hazard')], [1, 0.018, of('hazard')]], { sides: 5 });
  });
  moving([0, raised(1.43), 0.47], blink(0.8, 0, -0.6), (part) => glint(part, south(0, 0, 0), [0, 0], [0.66, 0.05], 'amber'));
});

const NOSE: readonly Station[] = [{ x: -0.5, out: 0.66, high: 0.5 }, { x: -0.44, out: 0.8, high: 0.68 }, { x: -0.28, out: 0.94, high: 0.9 }, { x: -0.08, out: 1, high: 1 }];

const nose = (way: 1 | -1): PropDesign => prop((b, moving) => {
  const turned = (station: Station): Station => ({ ...station, x: station.x * way });
  const outward: Point = [-way, 0, 0];
  const face = panelAt([-0.5 * way, 0, 0], outward);
  const front = (z: number, y: number): Pair => [z * way, y];
  track(b);
  b.at(HEADROOM, () => {
    NOSE.slice(0, -1).forEach((station, index) => shell(b, turned(station), turned(NOSE[index + 1]!), [], index > 1));
    shell(b, turned(NOSE.at(-1)!), FULL(0.5 * way));
    cabin(b, Math.min(-0.2 * way, 0.5 * way), Math.max(-0.2 * way, 0.5 * way), true);
    b.newSurface();
    mullion(b, -0.08 * way);
    mullion(b, 0.47 * way);
    const tip = placed(turned(NOSE[0]!));
    const row = (index: number): Point => tip[index]!;
    const centre = (index: number): Point => [tip[index]![0], tip[index]![1], -0.5];
    b.newSurface();
    for (const [low, high, paint] of [[1, 2, of('graphite')], [2, 3, of('enamel')], [3, 4, lit('cyan')], [4, 5, of('enamelLight')], [5, 9, of('glass')]] as const) {
      const top = high === 9 ? [row(6), row(7), row(8)] : [row(high)];
      b.facet([centre(low), row(low), ...top, centre(high)], outward, { flat: true, ...paint });
    }
    b.newSurface();
    cuboid(b, [-0.5 * way, 0.18, -0.24], [0.1, 0.13, 0.5], 0.02, STEEL);
    chevronRow(b, slide(face, ...front(-0.24, 0.245), 0.05), [0, 0], 4, [0.12, 0.09], of('hazard'));
    slab(b, [Math.min(0.1 * way, 0.46 * way), 1.62, -0.5], [Math.max(0.1 * way, 0.46 * way), 1.74, -0.06], 0.02, { front: of('enamelDark'), side: of('enamelDark'), top: of('enamelDeep') });
    cuboid(b, [-0.1 * way, 1.66, -0.42], [0.08, 0.12, 0.08], 0.01, DARK);
  });
  moving([0, 0, 0], blink(0.6, 0, -0.97), (part) => {
    part.at(HEADROOM, () => {
      glint(part, slide(face, ...front(-0.02, 0.345)), [0, 0], [0.14, 0.05], 'warm', 0.012);
      glint(part, panelAt([-0.4 * way, 0.42, 0.33], [-way * 0.7, 0, 1]), [0, 0], [0.09, 0.05], 'warm', 0.02);
    });
  });
  moving([0, 0, 0], buzz(0.8), (part) => {
    const board = panelAt([-0.2 * way, raised(1.54), -0.24], [-way, 0.27, 0], [0, 0, way]);
    patch(part, board, [0, 0], [0.56, 0.22], of('glass'), 0.05);
    script(part, board, way === 1 ? 'W1' : 'C0', { size: 0.15, lift: 0.06 }, lit('amber'));
  });
});

export const tramNoseLeft = nose(1);
export const tramNoseRight = nose(-1);

export const TRAM = { tramWindow, tramDoor, tramNoseLeft, tramNoseRight } as const satisfies Readonly<Record<string, PropDesign>>;
