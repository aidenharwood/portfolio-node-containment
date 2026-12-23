import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, disc, drawn, hoop, panelAt, patch, pipe, plate } from '../../kit/hardware.ts';
import { armShift, block, BRIGHT, cladLook, FRAME, METAL, PALE, prism, toneBy, turned, type Cladding } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { limbOf, type Frame, type Side } from '../frame.ts';
import { CRYSTAL, fin, GOLD, shard, SOLID_CRYSTAL, spike, STRAP } from '../ornament.ts';
import { AHEAD, gearPaint } from '../plating.ts';

type Place = (x: number, y: number, z: number) => Point;
type Shoulder = (b: ModelBuilder, at: Place, side: Side) => void;

const onShoulders = (build: Shoulder) => (b: ModelBuilder, body: Frame): void => {
  const slide = armShift(body);
  b.mirror((side) => b.part(limbOf(side).upperArm, () => build(b, (x, y, z) => [x + slide, y, z], side)));
};

const DRAPED = [[16, 199], [32, 197], [43, 186], [44, 172], [38, 169], [22, 178]] as const;

const cap = (b: ModelBuilder, at: Place, cladding: Cladding, depth = 0): void =>
  prism(b, drawn(DRAPED.map(([x, y]) => [at(x, y, 0)[0], y] as const), 13 + depth, -15 - depth, 2.4), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(cladding)(facing)), [cladding.face, cladding.under]);

const coils: Shoulder = (b, at, side) => {
  cap(b, at, { ...STRAP, top: 'main' });
  for (const z of side === 1 ? [-9, 0, 9] : [-6, 6]) barrel(b, at(33, 192, z), at(43, 208, z), turned([[0, 3, 'copper'], [0.2, 4.4, 'copper'], [0.38, 3, 'copper'], [0.56, 4.4, 'copper'], [0.78, 1.4, 'steelLight'], [1, 1.4, 'glow']]), { sides: 5, end: gearPaint('glow'), flat: true });
  pipe(b, [at(43, 208, -9), at(48, 213, -3), at(43, 208, 0), at(48, 213, 5), at(43, 208, 9)], { radius: 0.8, sides: 3, paint: gearPaint(side === 1 ? 'glow' : 'copper') });
};

const pads: Shoulder = (b, at) => {
  cap(b, at, { face: 'main', top: 'light', under: 'deep', side: 'deep' }, 1);
  barrel(b, at(36, 189, -1), at(49, 182, -1), turned([[0, 15, 'coatDeep'], [0.5, 15, 'coat'], [0.8, 13, 'ink'], [1, 9, 'ink']]), { sides: 10, start: gearPaint('coatDeep'), end: gearPaint('graphiteDeep'), flat: true });
  disc(b, panelAt(at(49, 182, -1), [13, -7, 0]), 6, 10, gearPaint('glow'), 0.6);
};

const emitters: Shoulder = (b, at) => {
  cap(b, at, PALE, 1);
  block(b, at(22, 197, -11), at(40, 206, 9), 2, FRAME);
  patch(b, panelAt(at(31, 202, 9), AHEAD), [0, 0], [12, 3], gearPaint('glow'), 0.6);
  for (const z of [-6, 4]) barrel(b, at(38, 203, z), at(49, 211, z), turned([[0, 3.4, 'steel'], [0.6, 3.4, 'steelLight'], [0.62, 4.4, 'graphiteLight'], [1, 4.4, 'graphiteLight']]), { sides: 6, end: gearPaint('glow'), flat: true });
  plate(b, { outline: [at(44, 172, 9), at(44, 172, -11), at(44.6, 185, -11), at(44.6, 185, 9)], lift: [2.6, 0, 0], bevel: 1 }, cladLook(METAL));
};

const rays: Shoulder = (b, at) => {
  cap(b, at, BRIGHT);
  for (const [index, z] of [10, 2, -6, -14].entries()) fin(b, [at(30, 197, z), at(43, 187, z), at(62 - index * 2, 200 + index * 5, z - 12), at(46 - index * 2, 208 + index * 5, z - 12)], 2, index % 2 ? PALE : { face: 'main', top: 'light', under: 'deep', side: 'dark' }, 'glow');
};

const wards: Shoulder = (b, at, side) => {
  cap(b, at, { face: 'main', top: 'light', under: 'deep', side: 'dark' }, 1);
  plate(b, { outline: [at(18, 200, 13), at(35, 199, 13), at(35, 199, -15), at(18, 200, -15)], lift: [0, 2.6, 0], bevel: 1 }, cladLook(GOLD));
  for (const [z, reach] of [[10, 0.7], [-1, 1.2], [-12, 0.7]] as const) spike(b, at(32, 199, z), at(35 + 10 * reach, 201 + 26 * reach, z * 1.2), 3.2, reach > 1 ? ['gold', 'glow'] : ['dark', 'edge']);
  for (const [index, z] of [8, -1, -10].entries()) {
    const long = 20 + ((index + (side === 1 ? 0 : 1)) % 2) * 6;
    plate(b, { outline: [at(46, 178, z + 3), at(46, 178, z - 3), at(50, 178 - long, z - 3), at(50, 178 - long, z + 3)], lift: [1.2, 0.2, 0] }, { face: gearPaint('ink'), side: gearPaint('bone') });
    for (const step of [0.3, 0.5, 0.72]) patch(b, panelAt(at(47.4 + step * 4, 178 - long * step, z), [1, 0.2, 0]), [0, 0], [3.6, 1.4], gearPaint('glow'), 0.6);
  }
};

const satellites: Shoulder = (b, at) => {
  cap(b, at, GOLD, 1);
  const orb = at(44, 212, -2);
  barrel(b, [orb[0], orb[1] - 7, orb[2]], [orb[0], orb[1] + 7, orb[2]], turned([[0, 1.6, 'glowDeep'], [0.22, 5.4, 'glow'], [0.5, 7, 'glow'], [0.78, 5.4, 'glowLight'], [1, 1.6, 'glowLight']]), { sides: 7, start: gearPaint('glowDeep'), end: gearPaint('glowLight'), flat: true });
  hoop(b, panelAt(orb, [0.4, 1, 0.2], [0, 0, 1]), [11, 13.4], 1.6, 8, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  for (const [index, [x, y, z, tx, ty, tz]] of ([[44, 184, 9, 60, 178, 18], [46, 180, -2, 66, 172, -2], [44, 184, -12, 60, 178, -24]] as const).entries()) shard(b, at(x, y, z), at(tx, ty, tz), 3.6, index === 1 ? SOLID_CRYSTAL : CRYSTAL);
};

export const MANTLETS: Tiered = { scrap: onShoulders(coils), ferro: onShoulders(pads), plasteel: onShoulders(emitters), duralloy: onShoulders(rays), sinter: onShoulders(wards), vaultGlass: onShoulders(satellites) };
