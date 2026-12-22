import { LAMP_HEIGHT } from '../../src/lowpoly/wallSet.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { WALL_TOP } from '../../src/lowpoly/wallSet.ts';
import { barrel, pipe, slab, slabLook } from '../kit/hardware.ts';
import { bolted, cuboid, DARK, glint, lit, of, SOFT, south, STEEL } from '../kit/scenery.ts';

const TUBES = [-0.075, 0.075] as const;

export const wallLamp = (failing: boolean) => (b: ModelBuilder): void => {
  bolted(b, south(0, LAMP_HEIGHT, 0), [0, 0], [0.36, 0.6], 0.04, 0.02, DARK);
  for (const y of [LAMP_HEIGHT + 0.21, LAMP_HEIGHT - 0.28]) cuboid(b, [0, y, 0.095], [0.32, 0.07, 0.13], 0.022, SOFT);
  for (const [index, x] of TUBES.entries()) {
    const paint = failing ? (index ? of('graphiteLight') : lit('orange')) : lit('warm');
    barrel(b, [x, LAMP_HEIGHT - 0.21, 0.095], [x, LAMP_HEIGHT + 0.21, 0.095], [[0, 0.038, paint], [1, 0.038, paint]], { sides: 6, flat: true });
  }
  for (const y of [LAMP_HEIGHT - 0.08, LAMP_HEIGHT + 0.06]) slab(b, [-0.15, y, 0.142], [0.15, y + 0.022, 0.158], 0, slabLook(STEEL, { back: null }));
  pipe(b, [[0.11, LAMP_HEIGHT + 0.28, 0.05], [0.11, WALL_TOP - 0.12, 0.05]], { radius: 0.02, sides: 4, paint: of('rubber') });
  glint(b, south(-0.1, LAMP_HEIGHT - 0.245, 0.16), [0, 0], [0.05, 0.024], failing ? 'red' : 'green');
};
