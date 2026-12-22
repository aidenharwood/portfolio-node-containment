import type { ModelBuilder, Paint } from '../src/lowpoly/builder.ts';
import type { Point } from '../src/lowpoly/model.ts';
import { colourOf } from '../src/lowpoly/colour.ts';
import { hull, ribbon, type Outline } from '../src/lowpoly/hardware.ts';
import { DARK, south } from '../src/lowpoly/scenery.ts';

const TALL = 0.2;
const WIDE = 0.16;
const DIAMOND: Outline = [[0, -TALL], [WIDE, 0], [0, TALL], [-WIDE, 0]];

export const QUEST_MARKERS = {
  available: ['#ffad31', '#fff1a8'],
  objective: ['#25ddea', '#c8f6ff'],
  target: ['#ff5e3a', '#ffc4a8'],
} as const;

export const questMarker = (kind: keyof typeof QUEST_MARKERS) => (b: ModelBuilder): void => {
  const [outer, inner] = QUEST_MARKERS[kind].map((hex): Paint => ({ colour: colourOf(hex), glow: true })) as [Paint, Paint];
  for (let quarter = 0; quarter < 4; quarter++) {
    b.at({ yaw: (quarter * Math.PI) / 2 }, () => ribbon(b, south(0, 0, 0), DIAMOND, 0.045, outer, { closed: true, depth: 0.022, side: DARK.face }));
  }
  const ring = (y: number, half: number): Point[] => [[half, y, 0], [0, y, half], [-half, y, 0], [0, y, -half]];
  hull(b, [ring(-0.09, 0.002), ring(0, 0.065), ring(0.09, 0.002)], () => inner);
};
