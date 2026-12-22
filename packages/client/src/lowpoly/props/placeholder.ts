import { hoop, slab, slabLook } from '../hardware.ts';
import { DARK, floor, LIFT, lit, pane } from '../scenery.ts';
import { both, prop, slide as drift, spin, type PropDesign } from './kit.ts';

const placeholder = prop((b, moving) => {
  slab(b, [-0.4, 0, -0.4], [0.4, 0.12, 0.4], 0.02, slabLook(DARK));
  hoop(b, floor(0, 0.12, 0), [0.24, 0.3], LIFT, 10, { face: lit('cyan') });
  moving([0, 0.56, 0], both(spin(0.6), drift('y', 0.04, 1.4)), (part) => {
    const glass = pane('tint', 0.4);
    slab(part, [-0.24, -0.24, -0.24], [0.24, 0.24, 0.24], 0, { front: glass, back: glass, side: glass, top: glass, bottom: glass });
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(part, [x * 0.24 - 0.015, -0.25, z * 0.24 - 0.015], [x * 0.24 + 0.015, 0.25, z * 0.24 + 0.015], 0, lit('cyan'));
    for (const y of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) {
      slab(part, [-0.24, y - 0.015, z - 0.015], [0.24, y + 0.015, z + 0.015], 0, lit('cyan'));
      slab(part, [z - 0.015, y - 0.015, -0.24], [z + 0.015, y + 0.015, 0.24], 0, lit('cyan'));
    }
  });
});

export const PLACEHOLDER = { placeholder } as const satisfies Readonly<Record<string, PropDesign>>;
