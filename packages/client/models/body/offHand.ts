import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { ARM, armRow, type Frame, type Row } from './frame.ts';
import { barrel, drawn, louvres, panelAt, patch, pipe, plate } from '../kit/hardware.ts';
import { AHEAD, gearPaint, headFit, headLine, loop, shell } from './plating.ts';
import { armShift, block, BRIGHT, flushLook, FRAME, METAL, mount, panelOn, prism, SHELL, toneBy, turned } from './cladding.ts';

export function buckler(b: ModelBuilder, body: Frame): void {
  const outer = armRow(body, 139, 3)[ARM.outer]!;
  const face = outer[0] + 7;
  b.part(JOINT.forearmL, () => {
    block(b, [outer[0] - 4, 133, -4.4], [face + 1, 146, 4.4], 0, FRAME);
    const rim = (reach: number, tall: number, x: number): Row => [[x, 139 - tall, -reach * 0.5], [x, 139 - tall, reach * 0.5], [x, 139 - tall * 0.3, reach], [x, 139 + tall * 0.5, reach], [x, 139 + tall, reach * 0.45], [x, 139 + tall, -reach * 0.45], [x, 139 + tall * 0.5, -reach], [x, 139 - tall * 0.3, -reach]].map(([a, y, z]): Point => [a!, y!, z!]);
    plate(b, { outline: rim(17, 24, face), lift: [2.4, 0, 0], bevel: 0.8 }, { face: gearPaint('glow'), side: gearPaint('glow'), back: gearPaint('graphiteDeep') });
    const shield = plate(b, { outline: rim(14.6, 21, face + 2), lift: [3.4, 0, 0], bevel: 1.6 }, flushLook(SHELL));
    const front = panelOn(shield);
    const boss = mount(b, front, [0, 1], [13, 15], 3.4, 1.8, BRIGHT);
    patch(b, boss, [0, 2], [7, 2.4], gearPaint('glow'), 0.6);
    louvres(b, boss, [0, -3], [7, 5], 2, gearPaint('graphiteDeep'), 0.6);
    patch(b, front, [0, -13], [13, 2.4], gearPaint('hazard'), 0.6);
  });
}

export function spotterDrone(b: ModelBuilder, body: Frame): void {
  const slide = armShift(body);
  const x = 29 + slide;
  b.part(JOINT.chest, () => {
    block(b, [x - 2, 186, -5], [x + 2, 206, -1], 0, FRAME);
    prism(b, drawn([[x - 5, 205], [x + 5, 205], [x + 9, 211], [x + 5, 218], [x - 5, 218], [x - 9, 211]], -12, 8, 0), toneBy(SHELL), ['deep', 'main']);
    barrel(b, [x, 211, 7], [x, 211, 14], turned([[0, 5, 'graphiteDeep'], [0.5, 5.4, 'graphiteLight'], [1, 4.4, 'steel']]), { sides: 6, end: gearPaint('glow'), flat: true });
    for (const side of [1, -1] as const) {
      block(b, [x + side * 11 - 3.4, 209, -7], [x + side * 11 + 3.4, 213, 1], 0, METAL);
    }
    pipe(b, [[x - 3, 218, -7], [x - 5, 230, -11]], { radius: 0.8, sides: 4, paint: gearPaint('graphiteDeep') });
    block(b, [x - 6.2, 229, -12.2], [x - 3.8, 231.4, -9.8], 0, { face: 'signal', top: 'signal', under: 'signal', side: 'signal' });
    patch(b, panelAt([x, 207, -12], [0, 0, -1]), [0, 3], [9, 2.4], gearPaint('glow'), 0.6);
  });
}

export function combatRespirator(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      shell(b, [
        loop(line([[0, 193, 13], [6, 194, 11], [10, 200, 5]]), 'graphiteDeep'),
        loop(line([[0, 195, 20], [6, 196, 17], [11.4, 202, 8]]), 'main'),
        loop(line([[0, 205, 22.4], [6, 205, 18.4], [11.8, 208, 9.4]]), 'light'),
        loop(line([[0, 210, 18.6], [4.4, 209.4, 15.2], [11, 211, 9]])),
      ], { flat: true });
      const [x, y, z] = at([7.4, 199, 14]);
      barrel(b, [x, y, z], [x + 6, y - 3, z + 5], turned([[0, 4, 'graphite'], [0.3, 5, 'deep'], [0.8, 5, 'main'], [1, 3.8, 'graphiteDeep']]), { sides: 6, end: gearPaint('glow'), flat: true });
      pipe(b, line([[11, 206, 7], [13, 209, 1], [13, 212, -7]]), { radius: 1.2, sides: 4, paint: gearPaint('rubber') });
    });
    const vent = mount(b, panelAt(at([0, 200.6, 18]), AHEAD), [0, 0], [7, 6], 5, 1.2, FRAME);
    patch(b, vent, [0, 0], [4, 2], gearPaint('glow'), 0.6);
  });
}
