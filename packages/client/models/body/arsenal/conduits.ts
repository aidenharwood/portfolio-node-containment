import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, chamfered, curve, drawn, hoop, louvres, panelAt, patch, pipe, plate } from '../../kit/hardware.ts';
import { block, BRIGHT, cladLook, FRAME, hose, METAL, PALE, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import type { Row } from '../frame.ts';
import { CRYSTAL, fin, GOLD, horn, shard, SOLID_CRYSTAL, spike, type Facets } from '../ornament.ts';
import { gearPaint, type GearTone } from '../plating.ts';
import { across, flank, FLANKS, flat, lengthwise, profiled, type Forge } from './kit.ts';

function trace(b: ModelBuilder, from: number, to: number, radius: number): void {
  const ring = (z: number, reach: number, turn: number, x: number, y: number): Row => Array.from({ length: 4 }, (_, corner): Point => [x + Math.cos(turn + (corner / 4) * Math.PI * 2) * reach, y + Math.sin(turn + (corner / 4) * Math.PI * 2) * reach, z]);
  const at = (share: number): number => from + (to - from) * share;
  prism(b, [ring(at(0), 0.5, 0.3, 0.8, 0), ring(at(0.36), radius, 0.3, -0.6, 0.6), ring(at(0.68), radius * 0.72, 0.7, 0.8, -0.8), ring(at(1), 0.4, 1, -0.4, 0.8)], (facing, band) => (facing[0] * facing[1] > 0 || band === 1 ? 'glow' : 'sheen'));
}

const handle = (b: ModelBuilder, wrap: GearTone, collar: GearTone, from = -17, to = 14): void => barrel(b, [0, 0, from], [0, 0, to], turned([[0, 3.8, collar], [0.12, 3.8, collar], [0.13, 2.8, wrap], [0.42, 3.3, wrap], [0.48, 2.7, wrap], [0.74, 3.3, wrap], [0.8, 2.7, wrap], [1, 2.8, wrap]]), { sides: 6, start: gearPaint(collar), end: gearPaint(collar), flat: true });

const ring = (b: ModelBuilder, z: number, radius: number, wide: number, tones: readonly [GearTone, GearTone], out: Point = [0, 0, 1], sides = 12): void =>
  hoop(b, panelAt([0, 0, z], out, [0, 1, 0]), [radius, radius + wide], 2, sides, { face: gearPaint(tones[0]), back: gearPaint(tones[0]), outer: gearPaint(tones[1]), inner: gearPaint(tones[0]) });

const coatHanger: Forge = (b) => {
  handle(b, 'strap', 'copper');
  for (const z of [14, 19, 24]) barrel(b, [0, 0, z], [0, 0, z + 3.4], turned([[0, 5, 'copper'], [1, 5, 'copper']]), { sides: 7, start: gearPaint('copper'), end: gearPaint('copper') });
  for (const way of FLANKS) pipe(b, [[0, way * 3, 26], [0, way * 13, 36], [0, way * 13, 52], [0, way * 4, 62]], { radius: 1.3, sides: 4, paint: gearPaint('steelLight') });
  trace(b, 32, 58, 5.4);
  pipe(b, [[3, 0, 26], [7, 2, 38], [2, 0, 46]], { radius: 0.8, sides: 3, paint: gearPaint('signal') });
  barrel(b, [0, 0, 60], [0, 0, 70], turned([[0, 2, 'steel'], [0.4, 5, 'steelLight'], [1, 6, 'steelLight']]), { sides: 7, end: gearPaint('glow'), flat: true });
};

const isolator: Forge = (b) => {
  handle(b, 'rubber', 'steel');
  prism(b, drawn(chamfered([0, 0], [15, 20], 4), 13, 26, 2), toneBy(SHELL), ['main', 'light']);
  barrel(b, [0, 0, 26], [0, 0, 62], turned([[0, 7, 'ink'], [0.12, 7, 'ink'], [0.13, 5.4, 'glow'], [0.5, 6, 'glowLight'], [0.87, 5.4, 'ink'], [0.88, 7, 'ink'], [1, 7, 'steelLight']]), { sides: 8, end: gearPaint('steelLight'), flat: true });
  for (const [x, y] of [[7, 0], [-7, 0], [0, 7], [0, -7]] as const) pipe(b, [[x, y, 26], [x * 1.1, y * 1.1, 44], [x, y, 62]], { radius: 1.1, sides: 4, paint: gearPaint('steelLight') });
  prism(b, drawn(chamfered([0, 0], [16, 16], 5), 61, 71, 2), toneBy({ face: 'ink', top: 'ink', under: 'steel', side: 'steel' }), ['ink', 'graphiteDeep']);
  ring(b, 71, 3, 2, ['glow', 'glow'], [0, 0, 1], 8);
};

function psiFocus(b: ModelBuilder): void {
  barrel(b, [0, 0, -17], [0, 0, 14], turned([[0, 3.8, 'graphiteLight'], [0.12, 3.8, 'graphiteLight'], [0.13, 2.8, 'rubber'], [0.42, 3.3, 'rubber'], [0.48, 2.7, 'rubber'], [0.74, 3.3, 'rubber'], [0.8, 2.7, 'rubber'], [1, 2.8, 'rubber']]), { sides: 6, start: gearPaint('graphiteDeep'), flat: true });
  profiled(b, [[12, -8], [16, -15], [27, -15], [27, 15], [16, 15], [12, 8]], 5, 1.6, SHELL);
  for (const y of [-15, 10]) block(b, [-3, y, 26], [3, y + 5, 58], 0, FRAME);
  profiled(b, [[57, -15], [63, -15], [67, -10], [67, 10], [63, 15], [57, 15]], 4.6, 1.4, BRIGHT);
  for (const [from, to] of [[27, 31], [57, 53]] as const) barrel(b, [0, 0, from], [0, 0, to], turned([[0, 5.4, 'steel'], [1, 3.4, 'steel']]), { sides: 6, end: gearPaint('glow'), flat: true });
  trace(b, 32, 52, 5.4);
  prism(b, drawn([[-1.4, 5.6], [0.6, 5], [1, 7.4]], 36, 41, 0), () => 'glow', ['glow', 'glow']);
  prism(b, drawn([[0.8, -7.8], [2, -6], [-0.8, -5.8]], 43, 47, 0), () => 'glow', ['glow', 'glow']);
  barrel(b, [0, 0, 67], [0, 0, 73], turned([[0, 6.4, 'graphite'], [0.6, 6.4, 'graphiteDeep'], [1, 5, 'graphiteDeep']]), { sides: 8, end: gearPaint('glow'), flat: true });
  for (const side of FLANKS) {
    patch(b, flank(side, 5, 5, 21), [0, 0], [6, 12], gearPaint('glass'), 0.6);
    for (const [y, tall] of [[2, 2], [5, 4], [8, 3]] as const) patch(b, flank(side, 5, y, 21), [0, 0], [tall, 1.4], gearPaint('glow'), 1.2);
    patch(b, flank(side, 5, -7, 21), [0, 0], [6, 5], gearPaint('hazard'), 0.6);
    for (const y of [-12.5, 12.5]) patch(b, lengthwise(side, 3, y, 42), [0, 0], [2, 22], gearPaint('steel'), 0.6);
  }
  hose(b, curve([[0, 0, -17], [0, 6, -25], [0, 15, -14], [0, 17, 4], [0, 14, 16]], 2), 1.4);
}

const anemone: Forge = (b) => {
  handle(b, 'graphiteDeep', 'light');
  barrel(b, [0, 0, 13], [0, 0, 30], turned([[0, 4, 'light'], [0.5, 8, 'main'], [1, 5, 'light']]), { sides: 7, end: gearPaint('glow'), flat: true });
  shard(b, [0, 0, 32], [0, 0, 62], 6);
  for (let step = 0; step < 6; step++) {
    const turn = (step / 6) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    horn(b, [[x * 5, y * 5, 24], [x * 15, y * 15, 38], [x * 15, y * 15, 56], [x * 7, y * 7, 72]], 2.6, step % 2 ? ['light', 'edge'] : ['main', 'glow'], 4);
  }
};

const bloodSeal: Forge = (b) => {
  handle(b, 'cloth', 'gold', -20);
  barrel(b, [0, 0, 13], [0, 0, 24], turned([[0, 4, 'gold'], [0.5, 8, 'goldLight'], [1, 5, 'gold']]), { sides: 8, end: gearPaint('gold'), flat: true });
  const face = panelAt([0, 0, 47], [1, 0, 0]);
  hoop(b, face, [15, 19], 3, 14, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  barrel(b, [-3, 0, 47], [6, 0, 47], turned([[0, 5, 'main'], [0.3, 9, 'light'], [0.7, 9, 'main'], [1, 5, 'graphiteDeep']]), { sides: 8, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
  for (let step = 0; step < 8; step++) {
    const turn = (step / 8) * Math.PI * 2;
    if (step === 6) continue;
    spike(b, [1.5, Math.sin(turn) * 18, 47 + Math.cos(turn) * 18], [1.5, Math.sin(turn) * 30, 47 + Math.cos(turn) * 28], 2.6, step % 2 ? ['dark', 'edge'] : ['gold', 'glow']);
  }
  for (const y of [-6, 6]) plate(b, { outline: [[-1, y - 2.4, 20], [-1, y + 2.4, 20], [-2, y * 2.2 + 2, 2], [-2, y * 2.2 - 2.8, 2]], lift: [1, 0, 0] }, { face: gearPaint('ink'), side: gearPaint('bone') });
};

const fallenStar: Forge = (b) => {
  handle(b, 'glass', 'goldLight');
  prism(b, drawn([[-5, -7], [5, -7], [6, 0], [5, 7], [-5, 7], [-6, 0]], 13, 21, 2), toneBy(GOLD), ['gold', 'goldLight']);
  const centre = 47;
  for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const) shard(b, [x * 2, y * 2, centre + z * 2], [x * 16, y * 24, centre + z * (z > 0 ? 28 : 18)], 5, y === 0 ? CRYSTAL : ['glowLight', 'glow', 'glow']);
  ring(b, centre, 19, 3, ['gold', 'goldLight'], [0.3, 0.4, 1], 14);
  ring(b, centre, 24, 2, ['light', 'edge'], [0.9, -0.3, 0.5], 14);
};

export const FOCI: Tiered<Forge> = { scrap: coatHanger, ferro: isolator, plasteel: psiFocus, duralloy: anemone, sinter: bloodSeal, vaultGlass: fallenStar };

const HOVER = 40;

const globe = (b: ModelBuilder, radius: number, [lit, plain, shaded]: readonly [GearTone, GearTone, GearTone], sides = 8): void =>
  barrel(b, [0, 0, HOVER - radius], [0, 0, HOVER + radius], turned([[0, radius * 0.3, shaded], [0.14, radius * 0.72, plain], [0.38, radius, plain], [0.64, radius, lit], [0.88, radius * 0.7, lit], [1, radius * 0.3, lit]]), { sides, start: gearPaint(shaded), end: gearPaint(lit), flat: true });

const moonlet = (b: ModelBuilder, radius: number, [x, y, z]: Point): void =>
  barrel(b, [x, y, z - radius], [x, y, z + radius], turned([[0, radius * 0.4, 'main'], [0.5, radius, 'light'], [1, radius * 0.4, 'edge']]), { sides: 6, start: gearPaint('main'), end: gearPaint('edge'), flat: true });

const palm = (b: ModelBuilder, body: GearTone, light: GearTone): void => barrel(b, [0, 0, -6], [0, 0, 14], turned([[0, 3.6, body], [0.5, 4.4, body], [0.55, 6.4, light], [0.85, 6.4, body], [1, 4, light]]), { sides: 8, start: gearPaint(body), end: gearPaint('glow'), flat: true });

const scrapSwarm: Forge = (b) => {
  palm(b, 'strap', 'copper');
  globe(b, 7, ['glowLight', 'glow', 'glowDeep'], 6);
  for (const [x, y, z, size, tone] of [[13, 4, 36, 4, 'rust'], [-11, 9, 44, 5, 'steelLight'], [2, -14, 42, 4, 'main'], [-8, -7, 28, 3, 'steel'], [7, 12, 52, 3.4, 'main']] as const) block(b, [x - size, y - size * 0.6, z - size * 0.8], [x + size, y + size * 0.6, z + size * 0.8], 0.8, { face: tone, top: 'steelLight', under: 'steel', side: 'steel' });
  pipe(b, [[0, 0, 14], [4, 5, 22], [-2, 3, 30], [0, 0, 34]], { radius: 0.9, sides: 3, paint: gearPaint('copper') });
};

const gimbal: Forge = (b) => {
  palm(b, 'ink', 'main');
  globe(b, 9, ['glowLight', 'glow', 'glowDeep']);
  ring(b, HOVER, 13, 3.4, ['ink', 'coat'], [1, 0, 0], 12);
  ring(b, HOVER, 17.6, 2.4, ['main', 'light'], [0.3, 1, 0.2], 12);
  for (const y of [-15, 15]) block(b, [-2.4, y - 2, HOVER - 2.4], [2.4, y + 2, HOVER + 2.4], 0.8, METAL);
};

const orbiter: Forge = (b) => {
  palm(b, 'graphite', 'light');
  globe(b, 10, ['light', 'main', 'deep'], 8);
  ring(b, HOVER, 10.4, 1.6, ['glow', 'glow'], [0, 0, 1], 12);
  for (const side of FLANKS) {
    patch(b, panelAt([side * 9.4, 0, HOVER + 2], [side, 0, 0]), [0, 0], [6, 6], gearPaint('glow'), 1);
    prism(b, drawn([[side * 14, -7], [side * 19, -5], [side * 19, 5], [side * 14, 7]], HOVER - 6, HOVER + 6, 1), toneBy(PALE), ['graphiteLight', 'graphiteLight']);
  }
  for (const y of [-14, 14]) block(b, [-4, y - 2, HOVER - 5], [4, y + 2, HOVER + 5], 0.8, FRAME);
};

const jellyfish: Forge = (b) => {
  palm(b, 'graphiteDeep', 'light');
  barrel(b, [0, 0, 34], [0, 0, 56], turned([[0, 13, 'main'], [0.16, 14, 'light'], [0.55, 11, 'glow'], [0.86, 6, 'glowLight'], [1, 2, 'glowLight']]), { sides: 9, start: gearPaint('deep'), end: gearPaint('glowLight'), flat: true });
  for (let step = 0; step < 6; step++) {
    const turn = (step / 6) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    pipe(b, [[x * 9, y * 9, 36], [x * 12, y * 12, 26], [x * 9, y * 9, 16], [x * 13, y * 13, 6 - (step % 2) * 9]], { radius: [2, 1.6, 1.2, 0.5], sides: 4, paint: (segment) => gearPaint(step % 2 ? 'glow' : segment ? 'light' : 'main') });
  }
};

const devourer: Forge = (b) => {
  palm(b, 'graphiteDeep', 'gold');
  barrel(b, [0, 0, HOVER - 12], [0, 0, HOVER + 10], turned([[0, 4, 'dark'], [0.2, 10, 'main'], [0.55, 13, 'light'], [0.9, 10, 'main'], [1, 7.4, 'graphiteDeep']]), { sides: 8, start: gearPaint('dark'), end: gearPaint('graphiteDeep'), flat: true });
  barrel(b, [0, 0, HOVER + 9], [0, 0, HOVER + 13], turned([[0, 5, 'glow'], [1, 3, 'glowLight']]), { sides: 8, end: gearPaint('glowLight'), flat: true });
  for (let step = 0; step < 8; step++) {
    const turn = (step / 8) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    spike(b, [x * 8, y * 8, HOVER + 8], [x * 5, y * 5, HOVER + 19], 1.8, ['bone', 'bone']);
    spike(b, [x * 11, y * 11, HOVER], [x * 22, y * 22, HOVER - 10], 2.6, step % 2 ? ['gold', 'glow'] : ['dark', 'edge']);
  }
};

const orrery: Forge = (b) => {
  palm(b, 'glass', 'goldLight');
  globe(b, 9, ['glowLight', 'glow', 'glowDeep'], 10);
  ring(b, HOVER, 15, 2.6, ['gold', 'goldLight'], [0.4, 1, 0.3], 8);
  ring(b, HOVER, 21, 2.4, ['light', 'edge'], [-0.8, 0.5, 0.5], 10);
  ring(b, HOVER, 27, 2.4, ['gold', 'goldLight'], [0.2, -0.3, 1], 12);
  for (const [x, y, z, r] of [[16, 4, HOVER + 2, 4], [-14, -15, HOVER - 6, 3.4], [6, 26, HOVER, 4], [-24, 12, HOVER + 2, 3]] as const) moonlet(b, r, [x, y, z]);
  for (let step = 0; step < 4; step++) {
    const turn = ((step + 0.5) / 4) * Math.PI * 2;
    shard(b, [Math.cos(turn) * 29, Math.sin(turn) * 29, HOVER + 2], [Math.cos(turn) * 42, Math.sin(turn) * 42, HOVER + 4], 3, step % 2 ? CRYSTAL : SOLID_CRYSTAL);
  }
};

export const ORBS: Tiered<Forge> = { scrap: scrapSwarm, ferro: gimbal, plasteel: orbiter, duralloy: jellyfish, sinter: devourer, vaultGlass: orrery };

const staff = (b: ModelBuilder, to: number, metal: GearTone, wrap: GearTone, collar: GearTone, radius = 3): void =>
  barrel(b, [0, 0, -138], [0, 0, to], turned([[0, radius * 1.6, collar], [0.06, radius, metal], [0.6, radius, metal], [0.61, radius * 1.4, collar], [0.65, radius * 0.95, wrap], [0.84, radius, wrap], [0.85, radius * 1.4, collar], [0.88, radius, metal], [1, radius, metal]]), { sides: 6, start: gearPaint(collar), end: gearPaint(collar), flat: true });

const dishStaff: Forge = (b) => {
  staff(b, 66, 'strap', 'rubber', 'steel', 2.8);
  barrel(b, [0, 0, 62], [0, 0, 84], turned([[0, 5, 'steel'], [0.3, 9, 'rust'], [0.7, 19, 'steelLight'], [1, 24, 'steelLight']]), { sides: 9, end: gearPaint('steel'), flat: true });
  barrel(b, [0, 0, 84], [0, 0, 108], turned([[0, 1.6, 'copper'], [0.7, 1.6, 'copper'], [0.75, 4.4, 'glow'], [1, 2, 'glowLight']]), { sides: 6, end: gearPaint('glowLight'), flat: true });
  for (const turn of [0.3, 2.4, 4.5]) pipe(b, [[Math.cos(turn) * 20, Math.sin(turn) * 20, 82], [0, 0, 101]], { radius: 0.9, sides: 3, paint: gearPaint('steelLight') });
  for (const z of [36, 42, 48]) barrel(b, [0, 0, z], [0, 0, z + 3.4], turned([[0, 5, 'copper'], [1, 5, 'copper']]), { sides: 7, start: gearPaint('copper'), end: gearPaint('copper') });
  block(b, [-5, -5, -76], [5, 7, -56], 1, { face: 'main', top: 'light', under: 'deep', side: 'deep' });
  hose(b, curve([[0, 7, -58], [0, 12, -46], [0, 8, -34], [0, 3, -26]], 2), 1.2, undefined, ['hazard', 'signal']);
};

const pylon: Forge = (b) => {
  staff(b, 58, 'steelLight', 'rubber', 'ink');
  prism(b, drawn(chamfered([0, 0], [20, 24], 5), 52, 66, 2), toneBy(SHELL), ['main', 'light']);
  for (const [z, radius] of [[72, 17], [86, 14], [100, 11]] as const) ring(b, z, radius - 5, 5, z === 86 ? ['glow', 'glow'] : ['ink', 'coat'], [0, 0, 1], 12);
  barrel(b, [0, 0, 66], [0, 0, 112], turned([[0, 3, 'steelLight'], [0.8, 2, 'steelLight'], [0.82, 5, 'main'], [1, 3, 'light']]), { sides: 7, end: gearPaint('glow'), flat: true });
  for (const side of FLANKS) pipe(b, [[side * 8, 0, 64], [side * 11.6, 0, 74], [side * 8.6, 0, 102]], { radius: 1.2, sides: 4, paint: gearPaint('steelLight') });
};

function resonator(b: ModelBuilder): void {
  barrel(b, [0, 0, -138], [0, 0, 50], turned([[0, 5, 'rubber'], [0.06, 4.2, 'graphiteLight'], [0.07, 3.2, 'graphiteLight'], [0.62, 3.2, 'graphiteLight'], [0.625, 4.4, 'steel'], [0.655, 4.4, 'steel'], [0.66, 2.8, 'rubber'], [0.84, 3.2, 'graphiteLight'], [1, 3.2, 'graphiteLight']]), { sides: 6, start: gearPaint('rubber'), flat: true });
  block(b, [-6.4, -6, -92], [6.4, 8, -50], 1.8, FRAME);
  for (const z of [-86, -60]) block(b, [-7.4, -7, z], [7.4, 9, z + 5], 0, METAL);
  hose(b, curve([[0, 8, -54], [0, 13, -44], [0, 10, -32], [0, 3, -23]], 2), 1.6, undefined, ['hazard', 'graphiteDeep']);
  profiled(b, [[46, -9], [50, -12], [62, -12], [62, 25], [52, 25], [46, 18]], 7.4, 2, SHELL);
  block(b, [-5, 17, 61], [5, 25, 121], 0, FRAME);
  profiled(b, [[118, 25], [118, -12], [126, -12], [130, -8], [130, 20], [126, 25]], 7.4, 2, SHELL);
  for (const [from, to] of [[62, 70], [118, 110]] as const) barrel(b, [0, 0, from], [0, 0, to], turned([[0, 9, 'steel'], [0.4, 9, 'steelLight'], [1, 3.4, 'steelLight']]), { sides: 6, end: gearPaint('glow'), flat: true });
  barrel(b, [0, 0, 70], [0, 0, 110], turned([[0, 0.8, 'glow'], [0.5, 1.8, 'glow'], [1, 0.8, 'glow']]), { sides: 4, flat: true });
  for (const [z, inner, outer, tone] of [[76, 8, 13.6, 'ink'], [88, 9, 14.6, 'glow'], [100, 8, 13.6, 'ink']] as const) hoop(b, across(z), [inner, outer], 4, 8, { face: gearPaint(tone), back: gearPaint(tone), outer: gearPaint(tone), inner: gearPaint(tone === 'glow' ? 'glow' : 'steelLight') });
  for (const side of FLANKS) {
    const pack = lengthwise(side, 6.4, 1, -71);
    for (const [index, tone] of (['glow', 'glow', 'glow', 'graphiteLight'] as const).entries()) patch(b, pack, [0, -5 + index * 4], [7, 2], gearPaint(tone), 0.6);
    const face = flank(side, 7.4, 8, 54);
    patch(b, face, [0, 0], [9, 20], gearPaint('glass'), 0.6);
    for (const [y, long] of [[6, 4], [2, 6], [-2, 3], [-6, 5]] as const) patch(b, face, [0, y], [long, 1.6], gearPaint('glow'), 1.2);
    patch(b, flank(side, 7.4, -7, 54), [0, 0], [9, 4], gearPaint('hazard'), 0.6);
    louvres(b, lengthwise(side, 5, 21, 91), [0, 0], [4, 40], 3, gearPaint('graphiteLight'), 0.6);
    patch(b, flank(side, 7.4, 6, 124), [0, 0], [4, 18], gearPaint('hazard'), 0.6);
  }
  patch(b, panelAt([0, 25, 91], [0, 1, 0], [0, 0, 1]), [0, 0], [3, 44], gearPaint('glow'), 0.6);
}

const siren: Forge = (b) => {
  staff(b, 58, 'graphiteDeep', 'graphite', 'light');
  prism(b, drawn([[-5, -8], [5, -8], [6, 0], [5, 8], [-5, 8], [-6, 0]], 50, 66, 2), toneBy(BRIGHT), ['light', 'edge']);
  for (const way of FLANKS) {
    flat(b, [[64, way * 5], [70, way * 22], [104, way * 29], [92, way * 15]], 3.4, way === 1 ? BRIGHT : SHELL, 'glow');
    flat(b, [[92, way * 15], [104, way * 29], [126, way * 16], [110, way * 13]], 3, PALE, 'glow');
  }
  shard(b, [0, 0, 70], [0, 0, 118], 7);
  for (const side of FLANKS) fin(b, [[side * 5, -5, 54], [side * 5, 5, 54], [side * 18, 3, 30], [side * 13, -3, 34]], 2, METAL, 'glow');
  spike(b, [0, 0, -118], [0, 0, -139], 5, ['light', 'edge']);
};

const pontiff: Forge = (b) => {
  staff(b, 62, 'cloth', 'graphiteDeep', 'gold');
  barrel(b, [0, 0, 52], [0, 0, 68], turned([[0, 4, 'gold'], [0.5, 9, 'goldLight'], [1, 5, 'gold']]), { sides: 8, end: gearPaint('gold'), flat: true });
  const face = panelAt([-1.5, 0, 90], [1, 0, 0], [0, 0, 1]);
  hoop(b, face, [18, 22.6], 3, 14, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  for (const side of FLANKS) plate(b, { outline: [[side * 2, 0, 106], [side * 2, 11, 90], [side * 2, 0, 74], [side * 2, -11, 90]], lift: [side * 3, 0, 0], bevel: 2 }, cladLook(side === 1 ? SHELL : BRIGHT));
  barrel(b, [-6.4, 0, 90], [6.4, 0, 90], turned([[0, 4.6, 'glow'], [0.5, 5, 'glow'], [1, 4.6, 'glowLight']]), { sides: 8, start: gearPaint('glowLight'), end: gearPaint('glowLight'), flat: true });
  for (let step = 0; step < 9; step++) {
    const turn = ((step - 4) / 9) * Math.PI * 1.5;
    spike(b, [0, Math.sin(turn) * 21.6, 90 + Math.cos(turn) * 21.6], [0, Math.sin(turn) * 36, 90 + Math.cos(turn) * 36], 3, step % 2 ? ['gold', 'glow'] : ['dark', 'edge']);
  }
  for (const y of [-8, 8]) plate(b, { outline: [[-1, y - 3, 64], [-1, y + 3, 64], [-2, y * 1.7 + 2.4, 38], [-2, y * 1.7 - 3.4, 38]], lift: [1.2, 0, 0] }, { face: gearPaint('ink'), side: gearPaint('bone') });
};

const cathedral: Forge = (b) => {
  staff(b, 60, 'gold', 'glass', 'goldLight', 2.8);
  prism(b, drawn([[-5, -9], [5, -9], [7, 0], [5, 9], [-5, 9], [-7, 0]], 50, 62, 2), toneBy(GOLD), ['gold', 'goldLight']);
  shard(b, [0, 0, 72], [0, 0, 126], 10, ['glowLight', 'glow', 'glowDeep'] satisfies Facets, 5);
  shard(b, [0, 0, 74], [0, 0, 62], 5);
  for (let step = 0; step < 5; step++) {
    const turn = (step / 5) * Math.PI * 2 + Math.PI / 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    shard(b, [x * 17, y * 17, 72], [x * 21, y * 21, 108 + (step % 2) * 10], 4.6, step % 2 ? CRYSTAL : SOLID_CRYSTAL);
  }
  ring(b, 82, 23, 3, ['gold', 'goldLight'], [0, 0, 1], 12);
  ring(b, 98, 27, 2.4, ['light', 'edge'], [0.24, 0.2, 1], 12);
  shard(b, [0, 0, -112], [0, 0, -139], 5);
};

export const RESONATORS: Tiered<Forge> = { scrap: dishStaff, ferro: pylon, plasteel: resonator, duralloy: siren, sinter: pontiff, vaultGlass: cathedral };
