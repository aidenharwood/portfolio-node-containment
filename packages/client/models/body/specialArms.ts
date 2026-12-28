import type { ModelBuilder } from '../kit/builder.ts';
import { barrel, curve, drawn, louvres, panelAt, patch, pipe, sag, stencil } from '../kit/hardware.ts';
import { block, chevrons, FRAME, hose, METAL, PALE, prism, SHELL, toneBy, turned, type Cladding } from './cladding.ts';
import { AHEAD, gearPaint } from './plating.ts';
import { bore, flank, FLANKS, GLOWING, lengthwise, pistolGrip, profiled, RUBBER } from './weaponKit.ts';

const STEEL: Cladding = { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'steelLight' };
const HAZARD_BLOCK: Cladding = { face: 'hazard', top: 'hazard', under: 'hazard', side: 'hazard' };

export function vibroknife(b: ModelBuilder): void {
  prism(b, drawn([[-2.4, -3.4], [2.4, -3.4], [3, 0], [2.4, 3.6], [-2.4, 3.6], [-3, 0]], -14, 11, 0), () => 'rubber', ['rubber', null]);
  for (const z of [-10, -3, 4]) prism(b, drawn([[-2.9, -4], [2.9, -4], [3.6, 0], [2.9, 4.2], [-2.9, 4.2], [-3.6, 0]], z, z + 2.6, 0), () => 'graphiteLight', ['graphiteDeep', 'graphiteDeep']);
  block(b, [-3.4, -4.8, -20], [3.4, 5, -14], 1.2, METAL);
  profiled(b, [[10, -6], [22, -8], [26, -5], [26, 7], [13, 9], [10, 6]], 4.4, 1.4, SHELL);
  profiled(b, [[26, -5], [52, -5], [66, 3.4], [57, 6.4], [26, 6.4]], 1.6, 0, STEEL);
  profiled(b, [[26, 3.6], [46, 3.6], [42, 8.6], [26, 8.6]], 2.4, 0, FRAME);
  prism(b, [[[-1.4, -5, 26], [1.4, -5, 26], [0.3, -8, 26], [-0.3, -8, 26]], [[-1.4, -5, 52], [1.4, -5, 52], [0.3, -7, 54], [-0.3, -7, 54]]], () => 'glow', ['glow', 'glow']);
  for (const side of FLANKS) {
    patch(b, flank(side, 4.4, 1, 18), [0, 0], [8, 3], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4.4, -4, 19), [0, 0], [7, 2], gearPaint('hazard'), 0.6);
    for (const z of [32, 40, 48]) patch(b, flank(side, 1.6, -0.6, z), [0, 0], [4, 2.4], gearPaint('graphiteDeep'), 0.6);
  }
}

export function shockLance(b: ModelBuilder): void {
  barrel(b, [0, 0, -92], [0, 0, 74], turned([[0, 4.8, 'rubber'], [0.05, 3.2, 'graphiteLight'], [0.3, 3.2, 'graphiteLight'], [0.305, 4.2, 'steel'], [0.33, 4.2, 'steel'], [0.335, 2.8, 'rubber'], [0.62, 3.4, 'hazard'], [0.66, 3.4, 'graphiteLight'], [1, 3.4, 'graphiteLight']]), { sides: 6, start: gearPaint('rubber'), flat: true });
  block(b, [-5.4, -5.4, -76], [5.4, 7, -50], 1.6, FRAME);
  hose(b, curve([[0, 7, -54], [0, 11, -42], [0, 8, -28], [0, 3, -20]], 2), 1.5, undefined, ['hazard', 'graphiteDeep']);
  profiled(b, [[70, -9], [76, -13], [94, -13], [98, -8], [98, 8], [94, 13], [76, 13], [70, 9]], 6, 1.8, SHELL);
  barrel(b, [0, 0, 97], [0, 0, 106], turned([[0, 6.4, 'steel'], [0.5, 6.4, 'graphiteDeep'], [1, 3, 'graphiteDeep']]), { sides: 6, end: gearPaint('glow'), flat: true });
  for (const way of FLANKS) {
    profiled(b, [[94, way * 7], [100, way * 13], [116, way * 13], [134, way * 5], [118, way * 7]], 2, 0, STEEL);
    block(b, [-2.8, way > 0 ? 9 : -14, 101], [2.8, way > 0 ? 14 : -9, 107], 0, GLOWING);
  }
  pipe(b, [[0, -7, 118], [1.4, -3, 120], [-1.4, 1, 117], [1, 4, 120], [0, 7, 118]], { radius: 0.9, sides: 3, paint: gearPaint('glow') });
  for (const side of FLANKS) {
    const head = flank(side, 6, 0, 84);
    patch(b, head, [0, 0], [16, 4], gearPaint('glow'), 0.6);
    chevrons(b, flank(side, 6, -8, 84), 3, 5, 2.4, 1.8, 'hazard');
    patch(b, lengthwise(side, 5.4, 1, -63), [0, 0], [6, 14], gearPaint('graphiteDeep'), 0.6);
    patch(b, lengthwise(side, 5.4, 1, -63), [0, 2], [3, 6], gearPaint('glow'), 1.2);
  }
}

export function arcCleaver(b: ModelBuilder): void {
  barrel(b, [0, 0, -30], [0, 0, 50], turned([[0, 4, 'graphiteLight'], [0.07, 2.6, 'rubber'], [0.36, 3.6, 'graphiteLight'], [0.4, 2.6, 'rubber'], [0.7, 3.6, 'steel'], [1, 3.6, 'steel']]), { sides: 6, start: gearPaint('steel'), flat: true });
  profiled(b, [[44, -9], [50, -13], [60, -13], [60, 13], [50, 13], [44, 8]], 5.6, 1.6, FRAME);
  profiled(b, [[58, -21], [118, -25], [126, -16], [122, 6], [112, 13], [58, 13]], 2.6, 0, SHELL);
  profiled(b, [[60, 9], [110, 9], [104, 17], [60, 17]], 4.2, 1.2, PALE);
  prism(b, [[[-2.6, -20.6, 60], [2.6, -20.6, 60], [0.4, -28, 60], [-0.4, -28, 60]], [[-2.6, -24.6, 117], [2.6, -24.6, 117], [0.4, -32, 121], [-0.4, -32, 121]]], () => 'glow', ['glow', 'glow']);
  for (const z of [70, 98]) block(b, [-3.8, -17, z], [3.8, 11, z + 5], 0, METAL);
  for (const side of FLANKS) {
    const face = flank(side, 2.6, -5, 87);
    patch(b, face, [0, 4], [18, 3], gearPaint('graphiteDeep'), 0.6);
    patch(b, face, [0, -4], [18, 5], gearPaint('hazard'), 0.6);
    patch(b, flank(side, 5.6, 0, 52), [0, 0], [6, 14], gearPaint('glow'), 0.6);
    louvres(b, flank(side, 4.2, 13, 84), [0, 0], [34, 5], 2, gearPaint('graphiteDeep'), 0.6);
  }
  hose(b, curve([[0, 3, 30], [0, 13, 38], [0, 17, 52], [0, 14, 62]], 2), 1.8);
}

export function needler(b: ModelBuilder): void {
  pistolGrip(b, -12);
  profiled(b, [[-18, 5], [-12, 2.4], [18, 2.4], [21, 5], [21, 13], [16, 17], [-13, 17], [-18, 13]], 4.4, 1.4, SHELL);
  profiled(b, [[13, -17], [21, -17], [23, 4], [13, 4]], 2.6, 0, PALE);
  barrel(b, [0, 9.4, 20], [0, 9.4, 44], turned([[0, 4.6, 'graphite'], [0.5, 4.6, 'graphiteLight'], [0.52, 3.2, 'graphiteDeep'], [0.72, 3.2, 'steel'], [1, 3.2, 'steel']]), { sides: 6, end: gearPaint('graphiteDeep'), flat: true });
  bore(b, 9.4, 44, 2);
  for (const [z, reach] of [[-24, 0], [-34, 0]] as const) block(b, [-1.2, 8 + reach, z], [1.2, 11 + reach, z + 12], 0, METAL);
  block(b, [-3, -1, -38], [3, 13, -33], 0, RUBBER);
  block(b, [-1.4, 16.4, -9], [1.4, 20, 14], 0, FRAME);
  block(b, [-0.9, 19, 9], [0.9, 23, 12], 0, HAZARD_BLOCK);
  profiled(b, [[1, -5], [13, -5], [13, -3.4], [1, -3.4]], 0.9, 0, FRAME);
  for (const side of FLANKS) {
    for (const y of [-13, -8, -3]) patch(b, flank(side, 2.6, y, 17.4), [0, 0], [4.4, 2.6], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4.4, 12, 0), [0, 0], [22, 2.4], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4.4, 7, 7), [0, 0], [7, 3], gearPaint('graphiteDeep'), 0.6);
    patch(b, flank(side, 4.4, 8, -9), [0, 0], [3, 6], gearPaint('hazard'), 0.6);
  }
}

export function scattergun(b: ModelBuilder): void {
  pistolGrip(b, -12, 2.6);
  profiled(b, [[-42, -9], [-36, -12], [-16, -2], [-8, 2], [-8, 14], [-30, 12], [-42, 7]], 4, 1.4, PALE);
  profiled(b, [[-46, -10], [-42, -11], [-42, 8], [-46, 7]], 4.4, 0, RUBBER);
  profiled(b, [[-12, 1], [16, 1], [20, 5], [20, 15], [14, 18], [-12, 18]], 6.4, 1.8, SHELL);
  for (const x of [-4.6, 4.6]) {
    barrel(b, [x, 11, 18], [x, 11, 62], turned([[0, 4.4, 'graphiteLight'], [0.8, 4.4, 'graphiteDeep'], [0.82, 5.4, 'steel'], [1, 5.4, 'steel']]), { sides: 6, end: gearPaint('graphiteDeep'), flat: true });
    bore(b, 11, 62, 3.2, x);
  }
  block(b, [-1.6, 14, 18], [1.6, 17.4, 58], 0, FRAME);
  block(b, [-6.4, 1.4, 26], [6.4, 9, 46], 1.6, RUBBER);
  for (const z of [30, 35, 40]) block(b, [-7, 1, z], [7, 5, z + 2], 0, FRAME);
  block(b, [-1, 17, 53], [1, 20.4, 56], 0, HAZARD_BLOCK);
  patch(b, panelAt([0, 10, 20], AHEAD), [0, 0], [3, 8], gearPaint('graphiteDeep'), 0.6);
  for (const side of FLANKS) {
    for (const z of [-6, 0, 6]) block(b, [side > 0 ? 6 : -9.4, 6.6, z - 1.8], [side > 0 ? 9.4 : -6, 11.4, z + 1.8], 0, HAZARD_BLOCK);
    patch(b, flank(side, 6.4, 15, 2), [0, 0], [18, 2], gearPaint('glow'), 0.6);
    patch(b, flank(side, 6.4, 4.4, 11), [0, 0], [7, 3], gearPaint('graphiteDeep'), 0.6);
    stencil(b, flank(side, 4, 1, -27), '12', { cell: 2, lift: 0.6 }, gearPaint('graphiteDeep'));
  }
  pipe(b, sag([4, -2, -40], [5, 2, 40], 20, 6), { radius: 1.3, sides: 4, paint: (segment) => gearPaint(segment === 2 ? 'hazard' : 'graphiteDeep') });
}
