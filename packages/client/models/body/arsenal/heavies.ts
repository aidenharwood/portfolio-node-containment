import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, chamfered, curve, drawn, hoop, louvres, panelAt, patch, pipe, stencil } from '../../kit/hardware.ts';
import { block, BRIGHT, chevrons, FRAME, hose, METAL, PALE, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { CRYSTAL, fin, GOLD, rivets, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { gearPaint, type GearTone } from '../plating.ts';
import { across, flank, FLANKS, flat, keen, profiled, type Forge } from './kit.ts';

const shaft = (b: ModelBuilder, from: number, to: number, radius: number, metal: GearTone, wrap: GearTone, collar: GearTone = 'graphiteLight'): void => {
  barrel(b, [0, 0, from], [0, 0, to], turned([[0, radius * 1.3, collar], [0.03, radius, metal], [0.3, radius * 1.3, collar], [0.33, radius * 1.1, wrap], [0.62, radius * 1.3, collar], [0.65, radius, metal], [1, radius, metal]]), { sides: 6, start: gearPaint(collar), end: gearPaint(collar), flat: true });
};

const engineBlock: Forge = (b) => {
  shaft(b, -26, 96, 2.8, 'rust', 'strap', 'steel');
  block(b, [-11, -19, 90], [11, 13, 122], 1.4, { face: 'main', top: 'light', under: 'deep', side: 'deep' });
  for (const z of [97, 106, 115]) barrel(b, [0, 12, z], [0, 20, z], turned([[0, 4.6, 'steelLight'], [0.6, 4.6, 'steel'], [1, 3, 'steel']]), { sides: 7, end: gearPaint('graphiteDeep'), flat: true });
  block(b, [-13, -26, 94], [13, -18, 118], 1, METAL);
  for (const side of FLANKS) {
    rivets(b, flank(side, 11, -3, 106), [[-12, 11], [12, 11], [-12, -11], [12, -11]], 2.6);
    pipe(b, [[side * 10, 6, 94], [side * 17, 2, 100], [side * 17, -10, 110], [side * 11, -14, 116]], { radius: 2, sides: 5, paint: gearPaint('rust') });
  }
  patch(b, flank(1, 11, -4, 106), [0, 0], [14, 4], gearPaint('glow'), 0.9);
  for (const z of [84, 88]) barrel(b, [0, 0, z], [0, 0, z + 3], turned([[0, 5, 'strap'], [1, 5, 'strap']]), { sides: 6, start: gearPaint('strap'), end: gearPaint('strap') });
};

const pileDriver: Forge = (b) => {
  shaft(b, -26, 94, 3.2, 'steel', 'rubber');
  prism(b, drawn(chamfered([0, -2], [26, 34], 5), 86, 124, 3), toneBy(SHELL), ['main', 'light']);
  prism(b, drawn(chamfered([0, -2], [31, 39], 6), 92, 98, 0), toneBy(FRAME), ['graphite', 'graphite']);
  prism(b, drawn(chamfered([0, -2], [31, 39], 6), 112, 118, 0), toneBy(FRAME), ['graphite', 'graphite']);
  for (const side of FLANKS) {
    const face = panelAt([side * 13, -2, 105], [side, 0, 0], [0, 0, -1]);
    chevrons(b, face, 2, 9, 6, 3.6, 'hazard', 0.8);
    patch(b, panelAt([side * 13, -2, 89], [side, 0, 0]), [0, 0], [3, 16], gearPaint('glow'), 0.8);
  }
  for (const way of FLANKS) barrel(b, [0, -2 + way * 16, 105], [0, -2 + way * 26, 105], turned([[0, 9, 'steel'], [0.6, 9, 'steelLight'], [1, 7.6, 'steelLight']]), { sides: 8, end: gearPaint('steel'), flat: true });
};

function powerHammer(b: ModelBuilder): void {
  barrel(b, [0, 0, -26], [0, 0, 92], turned([[0, 3, 'graphiteLight'], [0.08, 2.4, 'rubber'], [0.33, 3.6, 'graphiteLight'], [0.37, 2.4, 'rubber'], [0.64, 3.2, 'steel'], [1, 3.2, 'steel']]), { sides: 6, start: gearPaint('steel') });
  block(b, [-5, -5, 56], [5, 5, 76], 0, FRAME);
  prism(b, drawn([[-9, -15], [9, -15], [9, 12], [6, 17], [-6, 17], [-9, 12]], 90, 122, 3), (facing) => (facing[1] > 0.5 ? 'deep' : facing[2] < -0.3 ? 'light' : 'main'), ['light', 'dark']);
  block(b, [-7, 16, 94], [7, 24, 118], 0, FRAME);
  for (const z of [98, 114]) barrel(b, [0, -13, z], [0, -24, z], turned([[0, 4, 'steelLight'], [1, 4, 'steelLight']]), { sides: 6 });
  block(b, [-12, -32, 87], [12, -23, 125], 2.4, METAL, { bottom: gearPaint('steelLight') });
  for (const side of FLANKS) {
    const down: Point = [0, 0, -1];
    const face = panelAt([side * 9, -1.5, 106], [side, 0, 0], down);
    stencil(b, face, '07', { cell: 3, y: 1.5, lift: 0.6 }, gearPaint('graphiteDeep'));
    patch(b, face, [0, -9], [22, 2], gearPaint('hazard'), 0.6);
    patch(b, panelAt([side * 5, 0, 66], [side, 0, 0], down), [0, 0], [5, 12], gearPaint('glow'), 0.6);
    const rim = panelAt([side * 12, -27.5, 106], [side, 0, 0], down);
    chevrons(b, { ...rim, right: rim.up, up: rim.right }, 4, 8, 3.4, 2, 'hazard');
    louvres(b, panelAt([side * 7, 20, 106], [side, 0, 0], [0, 1, 0]), [0, 0], [18, 5], 2, gearPaint('glow'), 0.6);
  }
  hose(b, curve([[0, 5, 62], [0, 14, 74], [0, 14, 92]], 2), 2);
}

const breaker: Forge = (b) => {
  shaft(b, -26, 104, 2.8, 'graphiteLight', 'graphiteDeep', 'light');
  prism(b, drawn([[-6, -10], [6, -10], [7.4, 0], [6, 10], [-6, 10], [-7.4, 0]], 88, 118, 3), toneBy(BRIGHT), ['light', 'edge']);
  flat(b, [[92, -8], [114, -8], [124, -34], [104, -42], [84, -36]], 4.4, SHELL);
  keen(b, [[84, -36], [104, -42], [124, -34]], -3, 2);
  flat(b, [[94, 8], [112, 8], [100, 36], [90, 40]], 4, PALE, 'glow');
  for (const side of FLANKS) {
    fin(b, [[side * 6, -4, 90], [side * 6, 6, 90], [side * 14, 4, 64], [side * 10, -2, 68]], 2, METAL, 'glow');
    patch(b, flank(side, 7.4, 0, 103), [0, 0], [18, 4], gearPaint('glow'), 0.8);
  }
};

const oniClub: Forge = (b) => {
  shaft(b, -28, 62, 3, 'graphite', 'cloth', 'gold');
  barrel(b, [0, 0, 56], [0, 0, 122], turned([[0, 5, 'gold'], [0.06, 6, 'graphiteDeep'], [0.12, 8, 'main'], [0.5, 12, 'light'], [0.86, 14.6, 'main'], [0.96, 13, 'edge'], [1, 9, 'gold']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('goldLight'), flat: true });
  for (const [ring, z] of [74, 90, 106].entries()) for (let step = 0; step < 6; step++) {
    const turn = ((step + (ring % 2) * 0.5) / 6) * Math.PI * 2;
    const [x, y, reach] = [Math.cos(turn), Math.sin(turn), 8 + ring * 2.4];
    spike(b, [x * reach, y * reach, z], [x * (reach + 12), y * (reach + 12), z + 3], 3.4, ['dark', ring === 1 ? 'glow' : 'edge']);
  }
  for (const x of [-3, 3]) pipe(b, [[x, 0, 56], [x * 2, -9, 50], [x * 2.4, -13, 38], [x * 3, -11, 28]], { radius: [1, 2, 1.6, 0.6], sides: 4, paint: gearPaint('cloth') });
};

const meteor: Forge = (b) => {
  shaft(b, -26, 92, 2.6, 'goldLight', 'glass', 'gold');
  shard(b, [0, 0, 84], [0, 0, 126], 15, CRYSTAL, 6);
  for (const [x, y, z, r] of [[0, 34, 112, 7], [0, -36, 112, 7.4], [24, 12, 104, 5.4], [-24, 12, 104, 5.4], [20, -20, 118, 5], [-20, -20, 118, 5]] as const) shard(b, [x * 0.2, y * 0.2, 104], [x, y, z], r, Math.abs(x) > 22 ? CRYSTAL : SOLID_CRYSTAL, 5);
  for (const [z, radius] of [[86, 12], [94, 16]] as const) hoop(b, across(z), [radius, radius + 3], 3, 12, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  shard(b, [0, 0, -26], [0, 0, -44], 4);
};

export const MAULS: Tiered<Forge> = { scrap: engineBlock, ferro: pileDriver, plasteel: powerHammer, duralloy: breaker, sinter: oniClub, vaultGlass: meteor };

const hilt = (b: ModelBuilder, wrap: GearTone, collar: GearTone, foot = -28): void => barrel(b, [0, 0, foot], [0, 0, 14], turned([[0, 4.6, collar], [0.1, 4.6, collar], [0.11, 2.8, wrap], [0.36, 3.2, wrap], [0.4, 2.8, wrap], [0.66, 3.2, wrap], [0.7, 2.8, wrap], [1, 3, wrap]]), { sides: 6, start: gearPaint(collar), end: gearPaint(collar), flat: true });

const girder: Forge = (b) => {
  hilt(b, 'strap', 'rust');
  for (const y of [-11, 9]) profiled(b, [[13, y], [116, y], [120, y + 3], [13, y + 3]], 5.4, 0, { face: 'main', top: 'light', under: 'deep', side: 'deep' });
  profiled(b, [[13, -9], [112, -9], [112, 10], [13, 10]], 1.4, 0, { face: 'rust', top: 'rust', under: 'rust', side: 'rust' });
  flat(b, [[24, -10], [118, -10], [122, -16], [28, -19]], 1.8, METAL, 'edge');
  for (const side of FLANKS) {
    rivets(b, flank(side, 1.4, 0, 60), [[-34, 0], [-18, 0], [-2, 0], [14, 0], [30, 0]], 3);
    patch(b, flank(side, 1.4, 0, 26), [0, 0], [10, 5], gearPaint('glow'), 0.9);
  }
  for (const z of [32, 78]) prism(b, drawn([[-6, -12], [6, -12], [6, 13], [-6, 13]], z, z + 6, 0), () => 'strap', ['strap', 'strap']);
};

const propeller: Forge = (b) => {
  hilt(b, 'rubber', 'steel');
  prism(b, drawn(chamfered([0, 0], [15, 26], 4), 12, 26, 2), toneBy(SHELL), ['main', 'light']);
  flat(b, [[25, -8], [44, -19], [96, -22], [120, -8], [120, 10], [96, 18], [44, 14], [25, 8]], 4.4, { face: 'main', top: 'light', under: 'deep', side: 'steelLight' });
  for (const side of FLANKS) {
    profiled(b, [[30, -4], [104, -4], [108, 0], [104, 4], [30, 4]], 1.4, 0, FRAME, side * 2.6);
    patch(b, flank(side, 4, 0, 66), [0, 0], [56, 2.6], gearPaint('glow'), 0.8);
    rivets(b, flank(side, 2.2, 0, 72), [[-30, 11], [30, 11], [-30, -14], [30, -14]], 3);
    chevrons(b, flank(side, 7.6, 0, 19), 2, 5, 6, 3, 'hazard', 0.8);
  }
};

const reactorBlade: Forge = (b) => {
  hilt(b, 'rubber', 'graphiteLight');
  prism(b, drawn([[-7, -13], [7, -13], [8, 0], [7, 13], [-7, 13], [-8, 0]], 12, 30, 2.4), toneBy(BRIGHT), ['light', 'light']);
  for (const way of FLANKS) flat(b, way === 1 ? [[29, 3], [104, 3], [120, 11], [100, 15], [29, 13]] : [[29, -3], [29, -15], [106, -15], [123, -3]], 4, way === 1 ? SHELL : BRIGHT);
  keen(b, [[31, -15], [106, -15], [123, -3]], -2.8, 1.8);
  profiled(b, [[29, -2.4], [100, -2.4], [100, 2.4], [29, 2.4]], 1, 0, { face: 'glow', top: 'glow', under: 'glow', side: 'glow' });
  for (const z of [44, 62, 80]) block(b, [-2.8, -4.4, z], [2.8, 4.4, z + 7], 0.8, FRAME);
  for (const side of FLANKS) {
    patch(b, flank(side, 8, 0, 21), [0, 0], [8, 8], gearPaint('graphiteDeep'), 0.6);
    patch(b, flank(side, 8, 0, 21), [0, 0], [5, 5], gearPaint('glow', { priority: 2 }), 1);
  }
};

const leviathanEdge: Forge = (b) => {
  hilt(b, 'graphiteDeep', 'light');
  prism(b, drawn([[-5, -12], [5, -12], [6, 0], [5, 14], [-5, 14], [-6, 0]], 12, 26, 2), toneBy(BRIGHT), ['light', 'edge']);
  flat(b, [[25, -11], [70, -24], [122, -20], [96, 6], [25, 12]], 4, BRIGHT);
  flat(b, [[34, 9], [92, 5], [112, 20], [70, 17]], 3.4, SHELL, 'glow');
  keen(b, [[27, -11.6], [70, -24], [122, -20]], -3, 1.8);
  for (const z of [30, 48, 66]) flat(b, [[z, 8], [z + 13, 7], [z - 8, 25]], 2.4, PALE, 'glow');
  for (const side of FLANKS) {
    patch(b, flank(side, 2.2, -8, 66), [0, 0], [44, 2.4], gearPaint('glow'), 0.8);
    fin(b, [[side * 5, -4, 14], [side * 5, 5, 14], [side * 17, 3, -8], [side * 12, -3, -4]], 2.2, METAL, 'glow');
  }
};

const executionersEdge: Forge = (b) => {
  hilt(b, 'cloth', 'gold', -32);
  prism(b, drawn(chamfered([0, 0], [16, 34], 5), 12, 20, 2), toneBy(GOLD), ['gold', 'goldLight']);
  flat(b, [[19, -13], [104, -19], [124, -2], [112, 14], [19, 12]], 4.6, { face: 'edge', top: 'edge', under: 'light', side: 'light' });
  for (let tooth = 0; tooth < 5; tooth++) flat(b, [[26 + tooth * 17, 10], [40 + tooth * 17, 10], [44 + tooth * 17, 24 - tooth]], 3, { face: 'main', top: 'edge', under: 'deep', side: 'dark' }, 'edge');
  keen(b, [[21, -13.4], [104, -19], [124, -2]], -3.4, 2);
  for (const side of FLANKS) {
    for (const [z, wide] of [[40, 12], [56, 8], [72, 14], [90, 7]] as const) patch(b, flank(side, 2.4, -2, z), [0, 0], [wide, 5], gearPaint('glow'), 0.8);
    patch(b, flank(side, 2.4, -9, 64), [0, 0], [74, 1.6], gearPaint('graphiteDeep'), 0.8);
  }
  for (const x of [-3, 3]) pipe(b, [[x, -4, -32], [x * 2, -16, -34], [x * 3, -30, -28]], { radius: [1, 2.2, 0.8], sides: 4, paint: gearPaint('cloth') });
};

const monument: Forge = (b) => {
  hilt(b, 'glass', 'goldLight', -30);
  prism(b, drawn([[-5, -20], [5, -20], [7, 0], [5, 20], [-5, 20], [-7, 0]], 12, 21, 2.4), toneBy(GOLD), ['gold', 'goldLight']);
  for (const way of FLANKS) {
    flat(b, [[22, way * 4], [34, way * 19], [96, way * 15], [122, way * 3]], 4.4, way === 1 ? SHELL : BRIGHT);
    shard(b, [0, way * 18, 16], [0, way * 36, 38], 4.4, way === 1 ? CRYSTAL : SOLID_CRYSTAL);
    for (const z of [46, 66, 86]) shard(b, [0, way * 16, z], [0, way * 28, z + 14], 3);
  }
  shard(b, [0, 0, 20], [0, 0, 124], 5.4, ['glowLight', 'glow', 'glow']);
  hoop(b, across(30), [24, 26.6], 2, 14, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  shard(b, [0, 0, -30], [0, 0, -50], 4);
};

export const GREATBLADES: Tiered<Forge> = { scrap: girder, ferro: propeller, plasteel: reactorBlade, duralloy: leviathanEdge, sinter: executionersEdge, vaultGlass: monument };

const pole = (b: ModelBuilder, to: number, radius: number, metal: GearTone, wrap: GearTone, collar: GearTone): void =>
  barrel(b, [0, 0, -138], [0, 0, to], turned([[0, radius * 1.4, collar], [0.05, radius, metal], [0.42, radius, metal], [0.43, radius * 1.3, collar], [0.46, radius * 1.1, wrap], [0.68, radius * 1.1, wrap], [0.69, radius * 1.3, collar], [0.72, radius, metal], [1, radius, metal]]), { sides: 6, start: gearPaint(collar), end: gearPaint(collar), flat: true });

const broomSpear: Forge = (b) => {
  pole(b, 74, 2.4, 'strap', 'rubber', 'steel');
  flat(b, [[72, -4], [92, -7], [114, 0], [92, 6], [72, 4]], 2, { face: 'rust', top: 'main', under: 'deep', side: 'steelLight' });
  for (const z of [62, 68, 74]) barrel(b, [0, 0, z], [0, 0, z + 4], turned([[0, 4, 'strap'], [1, 3.6, 'strap']]), { sides: 6, start: gearPaint('strap'), end: gearPaint('strap') });
  barrel(b, [0, 6, 40], [0, 6, 60], turned([[0, 4, 'steel'], [0.1, 4, 'hazard'], [0.8, 4, 'steelLight'], [1, 2.4, 'steelLight']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('glow') });
  pipe(b, [[0, 7, 60], [3, 6, 70], [1, 3, 84]], { radius: 0.9, sides: 3, paint: gearPaint('signal') });
};

const riotPike: Forge = (b) => {
  pole(b, 76, 3, 'graphiteLight', 'rubber', 'steel');
  prism(b, drawn(chamfered([0, 0], [14, 18], 3), 68, 88, 2), toneBy(SHELL), ['main', 'light']);
  for (const way of FLANKS) flat(b, [[86, way * 5], [86, way * 9], [118, way * 9], [110, way * 5]], 3, METAL, 'steelLight');
  pipe(b, [[0, -6, 100], [0, -2, 104], [0, 2, 98], [0, 6, 103]], { radius: 1.2, sides: 4, paint: gearPaint('glow') });
  for (const side of FLANKS) chevrons(b, flank(side, 7, 0, 78), 2, 6, 5, 3, 'hazard', 0.8);
};

const shockLance: Forge = (b) => {
  pole(b, 72, 2.8, 'graphiteLight', 'rubber', 'light');
  prism(b, drawn([[-5, -7], [5, -7], [6, 0], [5, 7], [-5, 7], [-6, 0]], 62, 84, 2), toneBy(SHELL), ['main', 'light']);
  barrel(b, [0, 0, 84], [0, 0, 100], turned([[0, 6, 'graphiteLight'], [0.2, 3.4, 'glow'], [0.4, 6, 'graphiteLight'], [0.6, 3.4, 'glow'], [0.8, 5, 'graphiteLight'], [1, 3, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
  flat(b, [[98, -3.6], [114, -5], [126, 0], [114, 5], [98, 3.6]], 2.4, BRIGHT, 'glow');
  for (const side of FLANKS) patch(b, flank(side, 6, 0, 73), [0, 0], [12, 4], gearPaint('glow'), 0.8);
  hose(b, curve([[0, 6, 64], [0, 12, 54], [0, 9, 42], [0, 3, 34]], 2), 1.4);
};

const riptide: Forge = (b) => {
  pole(b, 70, 2.6, 'graphite', 'graphiteDeep', 'light');
  prism(b, drawn([[-4, -7], [4, -7], [5, 0], [4, 7], [-4, 7], [-5, 0]], 62, 76, 2), toneBy(BRIGHT), ['light', 'edge']);
  flat(b, [[74, -5], [94, -17], [126, -10], [106, 5], [74, 7]], 3, BRIGHT);
  keen(b, [[76, -6], [94, -17], [126, -10]], -2.6, 1.6);
  flat(b, [[74, 5], [88, 7], [78, 28], [70, 24]], 2.8, SHELL, 'glow');
  for (const side of FLANKS) fin(b, [[side * 4, -4, 66], [side * 4, 4, 66], [side * 15, 2, 44], [side * 11, -3, 48]], 2, PALE, 'glow');
  spike(b, [0, 0, -120], [0, 0, -139], 5, ['light', 'edge']);
};

const ogrePike: Forge = (b) => {
  pole(b, 70, 2.8, 'cloth', 'graphiteDeep', 'gold');
  barrel(b, [0, 0, 64], [0, 0, 78], turned([[0, 4, 'gold'], [0.5, 7, 'goldLight'], [1, 5, 'gold']]), { sides: 8, end: gearPaint('gold'), flat: true });
  flat(b, [[77, -4], [108, -5], [126, 0], [108, 5], [77, 4]], 3.4, { face: 'edge', top: 'edge', under: 'light', side: 'light' }, 'glow');
  for (const way of FLANKS) flat(b, [[78, way * 4], [84, way * 16], [112, way * 21], [96, way * 11]], 3, METAL, 'glow');
  for (const [x, y] of [[4, 2], [-4, 2], [0, -5]] as const) pipe(b, [[x, y, 66], [x * 2.4, y * 2, 54], [x * 2, y * 2.6, 40]], { radius: [1.4, 2.8, 0.6], sides: 4, paint: gearPaint('cloth') });
};

const comet: Forge = (b) => {
  pole(b, 72, 2.4, 'gold', 'glass', 'goldLight');
  shard(b, [0, 0, 72], [0, 0, 126], 7);
  for (const way of FLANKS) {
    flat(b, [[72, way * 3], [80, way * 18], [112, way * 24], [94, way * 9]], 2.8, way === 1 ? SHELL : BRIGHT);
    shard(b, [0, way * 17, 78], [0, way * 34, 100], 3.4, SOLID_CRYSTAL);
  }
  hoop(b, across(78), [12, 14.6], 2, 12, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  for (const side of FLANKS) shard(b, [side * 6, 0, 80], [side * 17, 0, 104], 3);
  shard(b, [0, 0, -112], [0, 0, -139], 5);
};

export const POLEARMS: Tiered<Forge> = { scrap: broomSpear, ferro: riotPike, plasteel: shockLance, duralloy: riptide, sinter: ogrePike, vaultGlass: comet };
