import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, drawn, panelAt, panelOf, patch, plate, spot, stencil } from '../../kit/hardware.ts';
import { armShift, block, BRIGHT, chevrons, cladLook, flushLook, FRAME, METAL, prism, SHELL, toneBy, turned, type Cladding } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { limbOf, type Frame, type Side } from '../frame.ts';
import { cornersOf, CRYSTAL, fin, GOLD, rivets, RUBBER, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { gearPaint } from '../plating.ts';

type Shoulder = (b: ModelBuilder, at: (x: number, y: number, z: number) => Point, side: Side) => void;

const onBothShoulders = (build: Shoulder) => (b: ModelBuilder, body: Frame): void => {
  const slide = armShift(body);
  b.mirror((side) => b.part(limbOf(side).upperArm, () => build(b, (x, y, z) => [x + slide, y, z], side)));
};

const PLATE = [[16, 199], [36, 196], [49, 185], [49, 166], [40, 163], [22, 177]] as const;

function shell(b: ModelBuilder, at: (x: number, y: number, z: number) => Point, profile: readonly (readonly [number, number])[], from: number, to: number, cut: number, cladding: Cladding): void {
  prism(b, drawn(profile.map(([x, y]) => [at(x, y, 0)[0], y] as const), from, to, cut), (facing) => (facing[1] < -0.3 || facing[0] < -0.5 ? 'graphiteDeep' : toneBy(cladding)(facing)), [cladding.face, cladding.under]);
}

const hubcap: Shoulder = (b, at, side) => {
  if (side === 1) {
    shell(b, at, PLATE, 15, -18, 1, SHELL);
    const [hub, rim] = [at(43, 183, -1), at(50, 188, -1)];
    barrel(b, hub, rim, turned([[0, 15, 'steel'], [0.3, 15, 'steelLight'], [0.5, 11, 'rust'], [1, 7, 'steelLight']]), { sides: 10, start: gearPaint('steel'), end: gearPaint('hazard'), flat: true });
    return;
  }
  for (const [x, y] of [[24, 191], [32, 184], [37, 174]] as const) prism(b, drawn([[x, y - 5], [x + 12, y - 9], [x + 15, y + 3], [x + 1, y + 9]].map(([u, v]) => [at(u!, v!, 0)[0], v!] as const), 17, -20, 1.4), toneBy(RUBBER), ['rubber', 'rubber']);
  for (const z of [-12, -4, 4, 12]) block(b, at(33, 194, z - 1.6), at(43, 199, z + 1.6), 0, RUBBER);
};

const slabs: Shoulder = (b, at, side) => {
  shell(b, at, PLATE, 16, -19, 2, SHELL);
  for (const [y, grow] of [[190, 0], [177, 2.4], [164, 0.4]] as const) {
    const face = panelOf(plate(b, { outline: [at(47 + grow, y - 8, 14), at(47 + grow, y - 8, -17), at(47 + grow, y + 4, -17), at(47 + grow, y + 4, 14)], lift: [4, 0, 0], bevel: 1.4 }, cladLook(y === 177 ? BRIGHT : SHELL)));
    rivets(b, face, [[-12, 0], [12, 0]], 2.2);
    if (y === 177) chevrons(b, face, 3, 6, 4, 2.4, side === 1 ? 'hazard' : 'graphiteDeep', 0.9);
  }
  plate(b, { outline: [at(14, 200, 11), at(36, 198, 11), at(36, 198, -14), at(14, 200, -14)], lift: [0, 3.4, 0], bevel: 1.2 }, cladLook(FRAME));
};

const marine: Shoulder = (b, at, side) => {
  shell(b, at, [[15, 200], [28, 203], [42, 199], [52, 188], [53, 172], [47, 163], [30, 170]], 18, -21, 5, SHELL);
  const rim = plate(b, { outline: [at(51.6, 165, 13), at(51.6, 165, -16), at(52.6, 184, -14), at(52.6, 184, 11)], lift: [2.6, 0, 0], bevel: 1.2 }, flushLook(BRIGHT));
  const face = panelOf(rim);
  if (side === 1) stencil(b, face, '07', { cell: 2.4, lift: 0.7 }, gearPaint('graphiteDeep'));
  else chevrons(b, face, 3, 6, 5, 3, 'hazard');
  patch(b, panelAt(at(38, 186, 18), [0, 0, 1]), [0, 0], [14, 2.4], gearPaint('glow'), 0.6);
};

const swept: Shoulder = (b, at) => {
  shell(b, at, [[16, 200], [34, 200], [50, 188], [47, 165], [38, 163], [22, 176]], 15, -18, 3, BRIGHT);
  fin(b, [at(20, 201, 10), at(46, 194, 12), at(66, 214, -34), at(36, 214, -26)], 2.8, SHELL, 'glow');
  fin(b, [at(48, 187, 12), at(49, 176, 10), at(68, 190, -34), at(56, 196, -16)], 2.6, BRIGHT, 'glow');
  fin(b, [at(48, 174, 9), at(47, 165, 7), at(62, 170, -28), at(53, 178, -14)], 2.4, METAL, 'edge');
};

const warlord: Shoulder = (b, at) => {
  shell(b, at, [[16, 201], [36, 201], [50, 190], [48, 176], [38, 172], [22, 180]], 17, -20, 3, SHELL);
  for (const [index, y] of [184, 174, 164, 154].entries()) {
    const x = 49 + index * 2.2;
    plate(b, { outline: [at(x + 1.8, y - 10, 17 + index), at(x + 1.8, y - 10, -20 - index), at(x, y + 1, -19 - index), at(x, y + 1, 16 + index)], lift: [3, 0.6, 0] }, cladLook(index % 2 ? BRIGHT : SHELL));
    patch(b, panelAt(at(x + 4.4, y - 4, -1.5), [1, 0, 0]), [0, 0], [4, 5], gearPaint('cloth'), 0.6);
  }
  for (const [z, reach] of [[10, 0.8], [-2, 1.15], [-14, 0.8]] as const) spike(b, at(33, 199, z), at(33 + 13 * reach, 199 + 25 * reach, z - 3), 4.6, ['dark', 'edge'], 5);
};

const seraph: Shoulder = (b, at) => {
  shell(b, at, [[16, 201], [34, 202], [49, 190], [49, 168], [40, 163], [22, 176]], 16, -19, 4, BRIGHT);
  plate(b, { outline: [at(18, 201, 14), at(36, 201, 14), at(36, 201, -16), at(18, 201, -16)], lift: [0, 2.6, 0], bevel: 1.2 }, cladLook(GOLD));
  plate(b, { outline: [at(50, 168, 10), at(50, 168, -13), at(50, 187, -13), at(50, 187, 10)], lift: [2.4, 0, 0], bevel: 1.2 }, cladLook(GOLD));
  for (const [x, z, tx, ty, tz, r] of [[26, 8, 28, 226, 11, 4], [33, 1, 43, 236, 0, 5], [40, -7, 60, 226, -10, 4.8], [45, -10, 70, 208, -20, 4.2], [48, -4, 68, 188, -14, 3.4]] as const) shard(b, at(x, 194, z), at(tx, ty, tz), r, r > 4.5 ? SOLID_CRYSTAL : CRYSTAL);
  const face = panelAt(at(52.4, 177, -1.5), [1, 0, 0]);
  plate(b, { outline: cornersOf(8, 8).map(([x, y]) => spot(face, (x - y) * 0.7, (x + y) * 0.7)), lift: [3, 0, 0], bevel: 2 }, cladLook({ face: 'glow', top: 'glow', under: 'glow', side: 'gold' }));
};

export const PAULDRONS: Tiered = {
  scrap: onBothShoulders(hubcap),
  ferro: onBothShoulders(slabs),
  plasteel: onBothShoulders(marine),
  duralloy: onBothShoulders(swept),
  sinter: onBothShoulders(warlord),
  vaultGlass: onBothShoulders(seraph),
};
