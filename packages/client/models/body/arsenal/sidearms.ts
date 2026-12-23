import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, chamfered, drawn, hoop, panelAt, patch, pipe, ribbon } from '../../kit/hardware.ts';
import { block, BRIGHT, FRAME, METAL, PALE, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { CRYSTAL, fin, GOLD, rivets, RUBBER, shard, SOLID_CRYSTAL, spike, STRAP } from '../ornament.ts';
import { gearPaint, type GearTone } from '../plating.ts';
import { across, flank, FLANKS, flat, keen, profiled, type Forge } from './kit.ts';

const wrapped = (b: ModelBuilder, from: number, to: number, radius: number, tones: readonly [GearTone, GearTone], pommel: GearTone = 'steel'): void => {
  const count = Math.max(3, Math.round((to - from) / 5));
  const turns = Array.from({ length: count }, (_, step) => [[0.08 + (step / count) * 0.92, radius, tones[step % 2]!], [0.08 + ((step + 0.9) / count) * 0.92, radius * (step % 2 ? 1.1 : 0.94), tones[step % 2]!]] as const).flat();
  barrel(b, [0, 0, from], [0, 0, to], turned([[0, radius * 1.4, pommel], [0.07, radius * 1.4, pommel], ...turns]), { sides: 6, start: gearPaint(pommel), end: gearPaint(tones[0]), flat: true });
};

const pipeBaton: Forge = (b) => {
  wrapped(b, -17, 14, 2.8, ['strap', 'rubber'], 'rust');
  barrel(b, [0, 0, 12], [0, 0, 60], turned([[0, 3, 'steelLight'], [0.2, 3, 'rust'], [0.24, 4, 'steel'], [0.32, 4, 'main'], [0.9, 4, 'steelLight'], [1, 4.6, 'steelLight']]), { sides: 7, end: gearPaint('graphiteDeep'), flat: true });
  for (const z of [30, 36, 42, 48]) barrel(b, [0, 0, z], [0, 0, z + 3], turned([[0, 5.4, 'copper'], [1, 5.4, 'copper']]), { sides: 7, start: gearPaint('copper'), end: gearPaint('copper') });
  block(b, [-3, 3, 16], [3, 10, 28], 0.8, { face: 'hazard', top: 'graphiteDeep', under: 'hazard', side: 'hazard' });
  pipe(b, [[0, 9, 27], [2, 10, 33], [1, 6, 40]], { radius: 0.8, sides: 3, paint: gearPaint('signal') });
  for (const x of [-2.4, 2.4]) spike(b, [x, 0, 59], [x * 1.4, 0, 70], 1.6, ['steel', 'glow']);
};

const riotBaton: Forge = (b) => {
  wrapped(b, -20, 14, 3, ['rubber', 'graphite']);
  barrel(b, [0, 0, 13], [0, 0, 66], turned([[0, 5, 'main'], [0.24, 5, 'hazard'], [0.32, 5, 'main'], [0.4, 5, 'hazard'], [0.48, 5, 'main'], [0.8, 5.4, 'light'], [0.86, 6.4, 'light'], [1, 6, 'edge']]), { sides: 8, start: gearPaint('deep'), end: gearPaint('steel'), flat: true });
  barrel(b, [0, 4, 16], [0, 21, 16], turned([[0, 2.6, 'graphiteLight'], [0.2, 2.4, 'rubber'], [0.85, 3.2, 'steel'], [1, 3, 'steel']]), { sides: 6, end: gearPaint('steelLight'), flat: true });
  for (const side of FLANKS) patch(b, flank(side, 5, 0, 47), [0, 0], [10, 3], gearPaint('glow'), 0.8);
  for (const y of [-3, 3]) spike(b, [0, y, 65], [0, y * 1.2, 72], 1.8, ['steelLight', 'glow']);
};

function stunBaton(b: ModelBuilder): void {
  barrel(b, [0, 0, -18], [0, 0, 13], turned([[0, 3.8, 'steel'], [0.12, 3.8, 'steel'], [0.13, 2.8, 'rubber'], [0.4, 3.3, 'rubber'], [0.46, 2.7, 'rubber'], [0.7, 3.3, 'rubber'], [0.76, 2.7, 'rubber'], [1, 2.8, 'rubber']]), { sides: 6, start: gearPaint('graphiteDeep'), flat: true });
  prism(b, drawn([[-4.4, -4], [4.4, -4], [5.2, 0], [4.4, 5], [-4.4, 5], [-5.2, 0]], 12, 28, 1.8), toneBy(SHELL), ['graphiteDeep', 'dark']);
  block(b, [-2.6, 4, 17], [2.6, 17, 23], 0, RUBBER);
  block(b, [-3.4, 17, 16], [3.4, 20, 24], 0, METAL);
  barrel(b, [0, 0.4, 28], [0, 0.4, 50], turned([[0, 5.2, 'graphiteLight'], [0.1, 5.2, 'graphiteDeep'], [0.11, 3, 'glow'], [0.3, 3, 'graphiteDeep'], [0.31, 5.2, 'graphiteLight'], [0.41, 5.2, 'graphiteDeep'], [0.42, 3, 'glow'], [0.61, 3, 'graphiteDeep'], [0.62, 5.2, 'graphiteLight'], [0.72, 5.2, 'graphiteDeep'], [0.73, 3, 'glow'], [1, 3, 'glow']]), { sides: 6, flat: true });
  block(b, [-5, -5.6, 49], [5, 6.4, 57], 1.4, FRAME);
  for (const y of [-3.4, 4.2]) prism(b, [[[-1.8, y - 1.6, 56], [1.8, y - 1.6, 56], [1.8, y + 1.6, 56], [-1.8, y + 1.6, 56]], [[-1.2, y - 1, 70], [1.2, y - 1, 70], [1.2, y + 1, 70], [-1.2, y + 1, 70]]], toneBy(BRIGHT), [null, 'edge']);
  pipe(b, [[0, -2.6, 67], [0.8, -0.8, 69], [-0.8, 1.4, 66], [0, 3.4, 68]], { radius: 0.8, sides: 3, paint: gearPaint('glow') });
  for (const side of FLANKS) {
    patch(b, flank(side, 4.9, 1, 17.5), [0, 0], [3, 5], gearPaint('hazard'), 0.8);
    patch(b, flank(side, 4.9, 1, 23), [0, 0], [4, 3], gearPaint('glow'), 0.8);
    patch(b, flank(side, 5, 0.4, 53), [0, 0], [4.4, 7], gearPaint('hazard'), 0.6);
  }
}

const trident: Forge = (b) => {
  wrapped(b, -20, 13, 2.6, ['graphiteDeep', 'graphite'], 'light');
  prism(b, drawn([[-4, -5], [4, -5], [5, 0], [4, 5], [-4, 5], [-5, 0]], 12, 34, 2), toneBy(BRIGHT), ['light', 'light']);
  barrel(b, [0, 0, 33], [0, 0, 44], turned([[0, 3.4, 'glow'], [0.5, 2.4, 'glow'], [1, 3.4, 'glow']]), { sides: 6 });
  block(b, [-5, -11, 42], [5, 11, 48], 1.6, SHELL);
  for (const [y, tip, lean] of [[-9, 74, -13], [0, 82, 0], [9, 74, 13]] as const) flat(b, [[46, y - 2.4], [46, y + 2.4], [tip - 12, lean + 2], [tip, lean], [tip - 12, lean - 2]], 2, METAL, 'glow');
  for (const side of FLANKS) fin(b, [[side * 4, 3, 16], [side * 4, 3, 30], [side * 13, 9, 9], [side * 9, 6, 6]], 1.8, PALE, 'glow');
};

const kanabo: Forge = (b) => {
  wrapped(b, -22, 13, 2.8, ['cloth', 'clothDeep'], 'gold');
  barrel(b, [0, 0, 12], [0, 0, 76], turned([[0, 4.4, 'gold'], [0.06, 4, 'graphiteDeep'], [0.1, 5, 'main'], [0.5, 6.6, 'light'], [0.9, 8, 'main'], [1, 6, 'edge']]), { sides: 8, end: gearPaint('gold'), flat: true });
  for (const [ring, z] of [28, 42, 56, 69].entries()) for (let step = 0; step < 4; step++) {
    const turn = ((step + (ring % 2) * 0.5) / 4) * Math.PI * 2;
    const [x, y, reach] = [Math.cos(turn), Math.sin(turn), 5 + ring];
    spike(b, [x * (reach - 1), y * (reach - 1), z], [x * (reach + 7), y * (reach + 7), z + 2], 2.2, ['dark', ring % 2 ? 'glow' : 'edge']);
  }
  pipe(b, [[0, -3, -22], [0, -11, -27], [2, -20, -26]], { radius: [1, 2.2, 1], sides: 4, paint: gearPaint('cloth') });
};

const starMace: Forge = (b) => {
  wrapped(b, -20, 14, 2.6, ['glass', 'sheen'], 'gold');
  barrel(b, [0, 0, 13], [0, 0, 42], turned([[0, 5, 'gold'], [0.14, 2.6, 'goldLight'], [0.8, 2.6, 'gold'], [0.86, 5.4, 'goldLight'], [1, 3, 'goldLight']]), { sides: 6, end: gearPaint('gold'), flat: true });
  shard(b, [0, 0, 44], [0, 0, 88], 7.4);
  shard(b, [0, 0, 60], [0, 0, 40], 4);
  for (let step = 0; step < 6; step++) {
    const turn = (step / 6) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    shard(b, [x * 6, y * 6, 54], [x * 19, y * 19, 62 + (step % 2) * 9], 3.4, step % 2 ? SOLID_CRYSTAL : CRYSTAL);
  }
  hoop(b, across(48), [10, 12.4], 2, 12, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
};

export const BATONS: Tiered<Forge> = { scrap: pipeBaton, ferro: riotBaton, plasteel: stunBaton, duralloy: trident, sinter: kanabo, vaultGlass: starMace };

const shiv: Forge = (b) => {
  wrapped(b, -13, 9, 2.6, ['strap', 'cloth'], 'strap');
  flat(b, [[8, -3], [30, -4.4], [44, 1.4], [26, 4], [8, 3]], 1.8, { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'edge' });
  for (const z of [14, 21]) spike(b, [0, 3.4, z], [0, 7, z - 3], 1.6, ['steel', 'steelLight']);
  patch(b, flank(1, 1, 0, 19), [0, 0], [12, 2], gearPaint('glow'), 0.8);
};

const trenchKnife: Forge = (b) => {
  wrapped(b, -12, 10, 2.8, ['rubber', 'graphite']);
  profiled(b, [[-13, -10], [11, -10], [11, -7], [-13, -7]], 2.4, 0, SHELL);
  for (const z of [-9, -1, 7]) spike(b, [0, -9, z], [0, -16, z], 2.6, ['main', 'light']);
  block(b, [-3.4, -10, 9], [3.4, 6, 13], 0.8, SHELL);
  flat(b, [[12, -4], [38, -4], [50, 2], [44, 5], [12, 5]], 2.2, METAL, 'steelLight');
  for (const side of FLANKS) patch(b, flank(side, 1.2, 1.4, 27), [0, 0], [20, 2], gearPaint('glow'), 0.8);
};

const fieldKnife: Forge = (b) => {
  wrapped(b, -14, 9, 2.6, ['rubber', 'graphiteLight']);
  prism(b, drawn([[-3, -5], [3, -5], [3.6, 0], [3, 5], [-3, 5], [-3.6, 0]], 8, 15, 1), toneBy(SHELL), ['main', 'light']);
  flat(b, [[14, -3.4], [42, -3.4], [54, 3.4], [36, 4.6], [14, 4.6]], 2, { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'steel' });
  keen(b, [[16, -3.4], [42, -3.4], [54, 3.2]], -1.8);
  for (const z of [18, 23, 28]) profiled(b, [[z, 4.4], [z + 3, 4.4], [z + 2, 7]], 1, 0, METAL);
  for (const side of FLANKS) patch(b, flank(side, 1, 1, 26), [0, 0], [14, 1.6], gearPaint('graphiteDeep'), 0.8);
};

const karambit: Forge = (b) => {
  wrapped(b, -10, 9, 2.6, ['graphiteDeep', 'graphite'], 'light');
  hoop(b, panelAt([0, 0, -15], [1, 0, 0]), [4, 6.4], 2.4, 10, { face: gearPaint('light'), back: gearPaint('light'), outer: gearPaint('edge'), inner: gearPaint('main') });
  const curveOut: readonly (readonly [number, number])[] = [[8, 4], [24, 8], [40, 4], [52, -8], [56, -22]];
  const curveIn: readonly (readonly [number, number])[] = [[8, -4], [22, -2], [34, -6], [44, -14], [56, -22]];
  for (let step = 0; step < 4; step++) flat(b, [curveIn[step]!, curveOut[step]!, curveOut[step + 1]!, curveIn[step + 1]!].filter((point, index, all) => all.findIndex(([z, y]) => z === point[0] && y === point[1]) === index), 2, step % 2 ? SHELL : BRIGHT);
  keen(b, curveIn, -1.8);
  fin(b, [[0, 6, 14], [0, 8, 26], [0, 18, 8]], 1.8, PALE, 'glow');
};

const tanto: Forge = (b) => {
  wrapped(b, -17, 9, 2.6, ['cloth', 'graphiteDeep'], 'gold');
  prism(b, drawn(chamfered([0, 0], [9, 13], 2.4), 8, 11.4, 0.8), toneBy(GOLD), ['gold', 'goldLight']);
  flat(b, [[11, -3.6], [44, -3.6], [58, 5], [11, 4]], 2.4, { face: 'edge', top: 'edge', under: 'light', side: 'light' });
  keen(b, [[12, -3.6], [44, -3.6], [58, 4.6]], -2);
  for (const side of FLANKS) spike(b, [side * 4, 0, 12], [side * 10, 0, 30], 2, ['dark', 'edge']);
  pipe(b, [[0, 0, -17], [0, -9, -21], [3, -17, -19]], { radius: [0.8, 1.8, 0.8], sides: 4, paint: gearPaint('cloth') });
};

const splinter: Forge = (b) => {
  wrapped(b, -13, 9, 2.4, ['glass', 'sheen'], 'goldLight');
  prism(b, drawn([[-3.4, -7], [3.4, -7], [4.4, 0], [3.4, 7], [-3.4, 7], [-4.4, 0]], 8, 13, 1.4), toneBy(GOLD), ['gold', 'goldLight']);
  shard(b, [0, 0, 13], [0, 0, 62], 5.4);
  for (const [y, z, tz] of [[8, 16, 40], [-8, 16, 34]] as const) shard(b, [0, y, z], [0, y * 1.5, tz], 2.8, SOLID_CRYSTAL);
  shard(b, [0, 0, -14], [0, 0, -28], 3);
};

export const KNIVES: Tiered<Forge> = { scrap: shiv, ferro: trenchKnife, plasteel: fieldKnife, duralloy: karambit, sinter: tanto, vaultGlass: splinter };

const jawMachete: Forge = (b) => {
  wrapped(b, -22, 13, 2.8, ['strap', 'rubber'], 'rust');
  flat(b, [[12, -4], [60, -7], [92, -6], [104, 2], [92, 8], [12, 5]], 2.2, { face: 'rust', top: 'main', under: 'deep', side: 'steelLight' });
  for (let tooth = 0; tooth < 8; tooth++) flat(b, [[24 + tooth * 9, -5], [32 + tooth * 9, -5], [26 + tooth * 9, -11]], 1.6, METAL, 'edge');
  block(b, [-3, -6, 11], [3, 7, 20], 0.8, STRAP);
  barrel(b, [0, 9, 20], [0, 9, 44], turned([[0, 3, 'steel'], [0.1, 3, 'glow'], [0.7, 3, 'steelLight'], [1, 2, 'steelLight']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steel') });
  for (const side of FLANKS) rivets(b, flank(side, 1.1, 2, 60), [[-24, 0], [0, 0], [24, 0]], 2.4);
};

const cutlass: Forge = (b) => {
  wrapped(b, -22, 13, 3, ['rubber', 'graphiteLight']);
  profiled(b, [[-22, -14], [14, -14], [14, -10], [-22, -10]], 3, 0.8, SHELL);
  for (const z of [-22, 11]) profiled(b, [[z, -13], [z + 4, -13], [z + 4, 0], [z, 0]], 2.4, 0, SHELL);
  block(b, [-4.4, -8, 12], [4.4, 9, 22], 1.4, SHELL);
  flat(b, [[21, -7], [96, -9], [112, 4], [104, 9], [21, 7]], 3, { face: 'light', top: 'edge', under: 'main', side: 'edge' });
  for (const side of FLANKS) {
    patch(b, flank(side, 1.6, 4, 62), [0, 0], [66, 2.4], gearPaint('graphiteDeep'), 0.8);
    patch(b, flank(side, 4.4, 1, 17), [0, 0], [5, 8], gearPaint('hazard'), 0.8);
    patch(b, flank(side, 1.6, 0, 40), [0, 0], [22, 2.4], gearPaint('glow'), 0.9);
  }
};

function monoblade(b: ModelBuilder): void {
  prism(b, drawn([[-2.4, -3.2], [2.4, -3.2], [3, 0], [2.4, 3.4], [-2.4, 3.4], [-3, 0]], -24, 12, 0), () => 'rubber', ['rubber', null]);
  for (const z of [-17, -9, 6]) prism(b, drawn([[-2.9, -3.8], [2.9, -3.8], [3.6, 0], [2.9, 4], [-2.9, 4], [-3.6, 0]], z, z + 2.4, 0), () => 'graphiteLight', ['graphiteDeep', 'graphiteDeep']);
  block(b, [-3.2, -4.6, -30], [3.2, 4.8, -24], 1.2, METAL);
  profiled(b, [[11, -5], [27, -9], [31, -9], [31, 8.6], [15, 8.6], [11, 5]], 4, 1.4, SHELL);
  profiled(b, [[31, 2], [104, 2], [98, 8], [31, 8]], 2, 0, FRAME);
  profiled(b, [[31, -4.4], [115, -4.4], [105, 3], [31, 3]], 1.2, 0, { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'steelLight' });
  prism(b, [[[-1.2, -4.4, 31], [1.2, -4.4, 31], [0.3, -9.6, 31], [-0.3, -9.6, 31]], [[-1.2, -4.4, 115], [1.2, -4.4, 115], [0.3, -9.6, 122], [-0.3, -9.6, 122]]], () => 'glow', ['glow', 'glow']);
  for (const side of FLANKS) {
    const face = flank(side, 1.2, 0, 0);
    for (let score = 0; score < 5; score++) {
      const z = 46 + score * 14;
      ribbon(b, face, [[-side * (z + 5), -4.2], [-side * z, 1.8]], 1.2, gearPaint('graphiteLight'), { lift: 0.6 });
    }
    for (let vent = 0; vent < 4; vent++) patch(b, flank(side, 2, 5, 44 + vent * 14), [0, 0], [8, 2], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4, 3, 24), [0, 0], [8, 3], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4, -3.4, 25), [0, 0], [7, 2], gearPaint('graphiteDeep'), 0.6);
    patch(b, flank(side, 4, 0, 16), [0, 0], [3, 8], gearPaint('hazard'), 0.6);
  }
}

const tideSabre: Forge = (b) => {
  wrapped(b, -24, 12, 2.6, ['graphiteDeep', 'graphite'], 'light');
  profiled(b, [[11, -6], [26, -9], [30, 0], [26, 11], [14, 9]], 3.6, 1.4, BRIGHT);
  const back: readonly (readonly [number, number])[] = [[28, 8], [56, 7], [84, 12], [112, 26]];
  const edge: readonly (readonly [number, number])[] = [[28, -6], [56, -9], [84, -5], [112, 10]];
  for (let step = 0; step < 3; step++) flat(b, [edge[step]!, back[step]!, back[step + 1]!, edge[step + 1]!], 2.2, step === 1 ? SHELL : BRIGHT);
  flat(b, [[112, 10], [112, 26], [134, 38]], 2.2, BRIGHT);
  keen(b, [...edge, [134, 38]], -2.4);
  for (const [z, y] of [[34, 7], [54, 7]] as const) flat(b, [[z, y], [z + 14, y], [z - 4, y + 15]], 2, PALE, 'glow');
};

const redKatana: Forge = (b) => {
  wrapped(b, -30, 12, 2.6, ['cloth', 'graphiteDeep'], 'gold');
  prism(b, drawn(chamfered([0, 0], [14, 19], 4), 11, 15, 1), toneBy(GOLD), ['gold', 'goldLight']);
  const back: readonly (readonly [number, number])[] = [[14, 4], [50, 5], [86, 9], [120, 17]];
  const edge: readonly (readonly [number, number])[] = [[14, -4], [50, -3.4], [86, 0.6], [120, 8]];
  for (let step = 0; step < 3; step++) flat(b, [edge[step]!, back[step]!, back[step + 1]!, edge[step + 1]!], 2.4, { face: 'edge', top: 'edge', under: 'light', side: 'graphiteDeep' });
  flat(b, [[120, 8], [120, 17], [136, 24]], 2.4, { face: 'edge', top: 'edge', under: 'light', side: 'light' });
  keen(b, [...edge, [136, 24]], -2.6);
  block(b, [-2.4, -5, 14], [2.4, 5.4, 22], 0.6, GOLD);
  for (const side of FLANKS) for (const z of [34, 46, 58]) patch(b, flank(side, 1.3, 1, z), [0, 0], [6, 2.4], gearPaint('glow'), 0.8);
  pipe(b, [[0, 0, -30], [0, -12, -36], [4, -26, -33], [2, -38, -36]], { radius: [1, 2.2, 1.8, 0.6], sides: 4, paint: gearPaint('cloth') });
};

const prismBlade: Forge = (b) => {
  wrapped(b, -25, 12, 2.6, ['glass', 'sheen'], 'goldLight');
  prism(b, drawn([[-3.4, -13], [3.4, -13], [4.6, 0], [3.4, 13], [-3.4, 13], [-4.6, 0]], 11, 17, 1.6), toneBy(GOLD), ['gold', 'goldLight']);
  for (const way of FLANKS) shard(b, [0, way * 11, 14], [0, way * 25, 30], 3.4, way === 1 ? CRYSTAL : SOLID_CRYSTAL);
  const lit = { face: 'glow', top: 'glowLight', under: 'glowDeep', side: 'glowLight' } as const;
  for (const [index, [from, to]] of ([[18, 46], [49, 78], [81, 106]] as const).entries()) {
    const half = 7.4 - index * 1.2;
    flat(b, [[from, 0], [from + 6, -half], [to - 3, -half + 1], [to, 0], [to - 3, half - 1], [from + 6, half]], 3, index === 1 ? BRIGHT : lit);
  }
  flat(b, [[109, 0], [114, -4.4], [138, 0], [114, 4.4]], 2.6, lit);
  shard(b, [0, 0, -26], [0, 0, -42], 3.4);
};

export const BLADES: Tiered<Forge> = { scrap: jawMachete, ferro: cutlass, plasteel: monoblade, duralloy: tideSabre, sinter: redKatana, vaultGlass: prismBlade };
