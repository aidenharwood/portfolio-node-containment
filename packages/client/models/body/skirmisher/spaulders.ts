import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, drawn, panelAt, panelOf, patch, pipe, plate, spot, stencil } from '../../kit/hardware.ts';
import { armShift, BRIGHT, cladLook, CLOTH, FRAME, METAL, prism, SHELL, toneBy, turned, type Cladding } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { limbOf, type Frame, type Side } from '../frame.ts';
import { BONE, CRYSTAL, fin, GOLD, rivets, shard, SOLID_CRYSTAL, spike, STRAP } from '../ornament.ts';
import { gearPaint } from '../plating.ts';

type Place = (x: number, y: number, z: number) => Point;
type Shoulder = (b: ModelBuilder, at: Place, side: Side) => void;

const onShoulders = (build: Shoulder) => (b: ModelBuilder, body: Frame): void => {
  const slide = armShift(body);
  b.mirror((side) => b.part(limbOf(side).upperArm, () => build(b, (x, y, z) => [x + slide, y, z], side)));
};

const CAP = [[17, 197], [34, 194], [46, 183], [46, 167], [38, 164], [24, 176]] as const;

function cap(b: ModelBuilder, at: Place, cladding: Cladding, depth = 0, profile: readonly (readonly [number, number])[] = CAP): void {
  prism(b, drawn(profile.map(([x, y]) => [at(x, y, 0)[0], y] as const), 14 + depth, -16 - depth, 2.6), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(cladding)(facing)), [cladding.face, cladding.under]);
}

const cans: Shoulder = (b, at, side) => {
  if (side === -1) {
    cap(b, at, { ...STRAP, top: 'cloth' });
    for (const z of [-9, 0, 9]) pipe(b, [at(19, 199, z), at(36, 196, z), at(48, 184, z), at(48, 168, z)], { radius: 1.4, sides: 4, paint: gearPaint('cloth', { flat: true }) });
    return;
  }
  cap(b, at, SHELL);
  for (const [index, z] of [-11, -1, 9].entries()) barrel(b, at(39, 194, z), at(50, 178, z), turned([[0, 4.6, 'steelLight'], [0.14, 5, index === 1 ? 'hazard' : 'rust'], [1, 5, 'steelLight']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steel'), flat: true });
};

const padded: Shoulder = (b, at, side) => {
  cap(b, at, SHELL, 2);
  for (const [y, grow] of [[188, 0], [177, 2]] as const) plate(b, { outline: [at(46 + grow, y - 9, 13), at(46 + grow, y - 9, -15), at(44 + grow, y + 2, -15), at(44 + grow, y + 2, 13)], lift: [3.6, 0.6, 0], bevel: 1.6 }, cladLook(y === 188 ? BRIGHT : { ...CLOTH, face: 'cloth' }));
  patch(b, panelAt(at(51.6, 172, -1), [1, 0, 0]), [0, 0], [24, 3], gearPaint('ink'), 0.8);
  if (side === 1) patch(b, panelAt(at(50, 183, -1), [1, 0.1, 0]), [0, 0], [8, 3], gearPaint('glow'), 0.8);
};

const kitted: Shoulder = (b, at, side) => {
  cap(b, at, BRIGHT, 2);
  const face = panelOf(plate(b, { outline: [at(47, 168, 13), at(47, 168, -15), at(47.6, 185, -15), at(47.6, 185, 13)], lift: [3, 0, 0], bevel: 1.2 }, cladLook(SHELL)));
  if (side === 1) stencil(b, face, '24', { cell: 2.2, lift: 0.7 }, gearPaint('graphiteDeep'));
  else patch(b, face, [0, 2], [16, 3], gearPaint('glow'), 0.7);
  rivets(b, face, [[-11, -6], [11, -6]], 2);
  barrel(b, at(34, 199, -12), at(34, 199, 8), turned([[0, 3.4, 'graphite'], [0.7, 3.4, 'graphiteLight'], [1, 2.8, 'graphiteLight']]), { sides: 6, start: gearPaint('graphiteDeep'), end: gearPaint(side === 1 ? 'ink' : 'glow') });
};

const finned: Shoulder = (b, at) => {
  cap(b, at, BRIGHT, 1);
  fin(b, [at(24, 199, 8), at(42, 192, 8), at(58, 206, -28), at(38, 212, -30)], 2.4, SHELL, 'glow');
  fin(b, [at(47, 184, 9), at(48, 171, 8), at(63, 184, -28), at(55, 192, -18)], 2.4, METAL, 'glow');
};

const skulled: Shoulder = (b, at) => {
  cap(b, at, SHELL, 2);
  const skull = [[-7, 6], [7, 6], [8, -1], [4.6, -5], [4, -10], [-4, -10], [-4.6, -5], [-8, -1]] as const;
  const face = panelAt(at(46, 184, -1), [1, 0.35, 0.1]);
  plate(b, { outline: skull.map(([x, y]) => spot(face, x, y)), lift: spot({ ...face, centre: [0, 0, 0] }, 0, 0, 6), bevel: 2 }, cladLook(BONE));
  for (const x of [-3.4, 3.4]) patch(b, face, [x, 0], [3, 3], gearPaint('glow'), 6.6);
  for (const x of [-2, 0, 2]) patch(b, face, [x, -7], [0.9, 3], gearPaint('graphiteDeep'), 6.6);
  for (const [z, reach] of [[12, 0.8], [-1, 1.1], [-14, 0.8]] as const) spike(b, at(30, 196, z), at(32 + 9 * reach, 196 + 22 * reach, z * 1.2), 3.4, ['dark', 'edge']);
  plate(b, { outline: [at(47, 172, 13), at(47, 172, -15), at(51, 158, -13), at(51, 158, 11)], lift: [2.4, 0.4, 0], bevel: 0.8 }, cladLook(FRAME));
};

const plumed: Shoulder = (b, at) => {
  cap(b, at, GOLD, 1);
  for (const [index, [x, y, z, tx, ty, tz]] of ([[30, 196, 9, 44, 214, 16], [36, 194, 2, 58, 214, 2], [40, 191, -7, 64, 208, -16], [45, 184, 8, 66, 188, 14], [47, 180, -3, 70, 184, -8], [47, 174, 5, 62, 164, 10], [47, 171, -8, 62, 160, -16]] as const).entries()) shard(b, at(x, y, z), at(tx, ty, tz), 4, index % 2 ? SOLID_CRYSTAL : CRYSTAL);
};

export const SPAULDERS: Tiered = { scrap: onShoulders(cans), ferro: onShoulders(padded), plasteel: onShoulders(kitted), duralloy: onShoulders(finned), sinter: onShoulders(skulled), vaultGlass: onShoulders(plumed) };
