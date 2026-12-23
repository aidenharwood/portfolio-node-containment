import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, hoop, panelAt, patch, pipe, symbol } from '../../kit/hardware.ts';
import { BRIGHT, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { torsoRow, type Frame } from '../frame.ts';
import { fin, shard } from '../ornament.ts';
import { AHEAD, gearPaint, type GearTone } from '../plating.ts';

type Place = (x: number, y: number, z: number) => Point;

const onBelt = (hook: GearTone, build: (b: ModelBuilder, at: Place) => void) => (b: ModelBuilder, body: Frame): void => {
  const [x, , z] = torsoRow(body, 128, 6)[2]!;
  const at: Place = (dx, y, dz) => [x + 4 + dx, y, z + 2 + dz];
  b.part(JOINT.pelvis, () => {
    pipe(b, [at(-7, 132, -1), at(-1, 130, 0), at(0, 122, 0)], { radius: 0.9, sides: 4, paint: gearPaint(hook) });
    build(b, at);
  });
};

const posts = (b: ModelBuilder, at: Place, reach: number, low: number, high: number, tone: GearTone): void => {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) pipe(b, [at(dx * reach, low, dz * reach), at(dx * reach, high, dz * reach)], { radius: 0.7, sides: 3, paint: gearPaint(tone) });
};

const jar = onBelt('steelLight', (b, at) => {
  barrel(b, at(0, 102, 0), at(0, 122, 0), turned([[0, 5, 'sheen'], [0.16, 5.4, 'glow'], [0.44, 5.4, 'sheen'], [0.76, 4.4, 'rust'], [0.94, 4.6, 'steelLight'], [1, 4, 'steelLight']]), { sides: 7, start: gearPaint('sheen'), end: gearPaint('rust'), flat: true });
  posts(b, at, 5.6, 104, 118, 'strap');
});

const bulkhead = onBelt('graphiteLight', (b, at) => {
  barrel(b, at(0, 98, 0), at(0, 123, 0), turned([[0, 5, 'graphite'], [0.14, 7, 'hazard'], [0.24, 5, 'glow'], [0.7, 5, 'graphite'], [0.72, 7, 'main'], [0.9, 5, 'light'], [1, 3, 'light']]), { sides: 8, start: gearPaint('graphiteDeep'), end: gearPaint('graphiteLight'), flat: true });
  posts(b, at, 6.4, 102, 116, 'graphiteLight');
});

const field = onBelt('steel', (b, at) => {
  barrel(b, at(0, 98, 0), at(0, 122, 0), turned([[0, 5, 'graphiteDeep'], [0.12, 6.4, 'main'], [0.24, 4.6, 'glow'], [0.7, 4.6, 'main'], [0.86, 6.4, 'light'], [1, 2, 'graphite']]), { sides: 6, start: gearPaint('graphiteDeep'), end: gearPaint('graphite'), flat: true });
  posts(b, at, 5.6, 103, 116, 'graphite');
});

const angler = onBelt('light', (b, at) => {
  barrel(b, at(0, 98, 0), at(0, 122, 0), turned([[0, 2, 'glowDeep'], [0.25, 7, 'glow'], [0.55, 7.4, 'glowLight'], [0.76, 4.4, 'glowLight'], [1, 2, 'glowLight']]), { sides: 8, start: gearPaint('glowDeep'), end: gearPaint('glow'), flat: true });
  for (let step = 0; step < 4; step++) {
    const turn = ((step + 0.5) / 4) * Math.PI * 2;
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    fin(b, [at(x * 3, 121, z * 3), at(x * 8, 110, z * 8), at(x * 13, 94, z * 13), at(x * 10, 114, z * 10)], 1.6, BRIGHT);
  }
});

const paper = onBelt('gold', (b, at) => {
  barrel(b, at(0, 92, 0), at(0, 122, 0), turned([[0, 5, 'gold'], [0.1, 5, 'glowDeep'], [0.24, 8.6, 'glow'], [0.5, 9.4, 'glow'], [0.76, 8.6, 'glowDeep'], [0.9, 5, 'gold'], [1, 4, 'gold']]), { sides: 9, start: gearPaint('gold'), end: gearPaint('goldLight'), flat: true });
  symbol(b, panelAt(at(0, 107, 9.4), AHEAD), 'eye', { cell: 1.4, lift: 0.6 }, gearPaint('graphiteDeep', { priority: 2 }));
  pipe(b, [at(0, 92, 0), at(0, 86, 0.6), at(0, 78, 0)], { radius: [0.8, 2, 1.4], sides: 4, paint: gearPaint('cloth') });
});

const star = onBelt('gold', (b, at) => {
  hoop(b, panelAt(at(0, 108, 0), AHEAD), [10, 12.4], 1.8, 8, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  hoop(b, panelAt(at(0, 108, 0), [1, 0.3, 0]), [12.6, 14.4], 1.4, 8, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  for (const [x, y, z, long] of [[0, 1, 0, 11], [0, -1, 0, 24], [1, 0, 0, 9], [-1, 0, 0, 9], [0, 0, 1, 9], [0, 0, -1, 9]] as const) shard(b, at(x * 1.6, 108 + y * 1.6, z * 1.6), at(x * long, 108 + y * long, z * long), 3.2);
  patch(b, panelAt(at(0, 121, 1), AHEAD), [0, 0], [3, 3], gearPaint('goldLight'), 0.8);
});

export const LANTERNS: Tiered = { scrap: jar, ferro: bulkhead, plasteel: field, duralloy: angler, sinter: paper, vaultGlass: star };
