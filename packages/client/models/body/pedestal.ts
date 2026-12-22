import { sculpt } from './body.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { prism } from './cladding.ts';
import type { Row } from './frame.ts';
import { disc, panelAt } from '../kit/hardware.ts';
import type { ModelData, Point } from '../../src/lowpoly/model.ts';
import { gearPaint } from './plating.ts';

const SIDES = 24;
const UP: Point = [0, 1, 0];

const around = (radius: number, y: number, step: number): Point => [Math.cos((step / SIDES) * Math.PI * 2) * radius, y, Math.sin((step / SIDES) * Math.PI * 2) * radius];
const ring = (radius: number, y: number): Row => Array.from({ length: SIDES }, (_, step) => around(radius, y, step));

function segment(b: ModelBuilder, step: number, inner: number, outer: number, y: number, tone: 'glow' | 'signal' | 'steel'): void {
  b.newSurface();
  b.facet([around(inner, y, step + 0.08), around(outer, y, step + 0.08), around(outer, y, step + 0.92), around(inner, y, step + 0.92)], UP, gearPaint(tone, { flat: true }));
  b.newSurface();
}

export const pedestalModel = (): ModelData =>
  sculpt((b) => {
    prism(b, [ring(72, -14), ring(80, -10), ring(80, -4), ring(76, -1)], (_facing, band) => (band === 1 ? 'graphite' : 'graphiteLight'), ['graphiteDeep', 'graphite']);
    disc(b, panelAt([0, -0.9, 0], UP, [0, 0, 1]), 62, SIDES, gearPaint('graphiteDeep'));
    for (let step = 0; step < SIDES; step++) segment(b, step, 65, 70, -0.6, step % 6 === 0 ? 'steel' : step > SIDES * 0.6 && step < SIDES * 0.9 ? 'signal' : 'glow');
    for (let step = 0; step < SIDES; step += 3) segment(b, step, 40, 41.4, -0.6, 'steel');
  });
