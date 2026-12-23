import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, chamfered, drawn, hoop, louvres, panelAt, patch, pipe, ribbon, sag, stencil } from '../../kit/hardware.ts';
import { block, BRIGHT, chevrons, FRAME, METAL, PALE, prism, SHELL, toneBy, turned, type Cladding } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { CRYSTAL, GOLD, horn, LIT, rivets, RUBBER, shard, SOLID_CRYSTAL, spike, STRAP } from '../ornament.ts';
import { AHEAD, gearPaint, type GearTone } from '../plating.ts';
import { across, bore, flank, FLANKS, flat, pistolGrip, profiled, type Forge } from './kit.ts';

interface Bore {
  readonly from: number;
  readonly to: number;
  readonly y: number;
  readonly radius: number;
}

const pipeBarrel = (b: ModelBuilder, { from, to, y, radius }: Bore, x = 0): void => {
  barrel(b, [x, y, from], [x, y, to], turned([[0, radius, 'steel'], [0.3, radius, 'rust'], [0.6, radius * 1.24, 'steelLight'], [0.68, radius, 'steel'], [0.88, radius, 'steelLight'], [1, radius * 1.4, 'steelLight']]), { sides: 7, end: gearPaint('graphiteDeep'), flat: true });
};

const ventedBarrel = (b: ModelBuilder, { from, to, y, radius }: Bore, x = 0): void => {
  prism(b, drawn(chamfered([x, y], [radius * 2.3, radius * 2.3], radius * 0.5), from, to - 8, 0), toneBy(FRAME), [null, 'graphiteDeep']);
  prism(b, drawn(chamfered([x, y], [radius * 3, radius * 3], radius * 0.7), to - 9, to, 1), toneBy(METAL), ['steel', 'steelLight']);
  for (let slot = from + 4; slot < to - 12; slot += 6) for (const side of FLANKS) patch(b, panelAt([x + side * radius * 1.15, y, slot], [side, 0, 0]), [0, 0], [3, radius], gearPaint('glow'), 0.8);
  barrel(b, [x, y, to - 0.4], [x, y, to + 0.6], turned([[0, radius * 0.9, 'graphiteDeep'], [1, radius * 0.9, 'graphiteDeep']]), { sides: 6, end: gearPaint('glow') });
};

const sleekBarrel = (b: ModelBuilder, { from, to, y, radius }: Bore, x = 0): void => {
  prism(b, drawn([[x - radius, y - radius * 0.6], [x, y - radius * 1.3], [x + radius, y - radius * 0.6], [x + radius * 0.8, y + radius], [x - radius * 0.8, y + radius]], from, to, 1.4), toneBy(BRIGHT), ['main', 'graphiteDeep']);
  flat(b, [[from + 2, y + radius * 0.8], [to - 4, y + radius * 0.8], [to - 14, y + radius * 2.4], [from - 4, y + radius * 3]], 1.8, SHELL, 'glow', x);
  bore(b, y, to, radius * 0.7);
};

const dragonBarrel = (b: ModelBuilder, { from, to, y, radius }: Bore, x = 0): void => {
  barrel(b, [x, y, from], [x, y, to - 8], turned([[0, radius * 1.2, 'graphiteDeep'], [0.3, radius, 'graphite'], [0.32, radius * 1.5, 'main'], [0.44, radius, 'graphite'], [0.62, radius * 1.5, 'main'], [0.74, radius, 'graphite'], [1, radius * 1.3, 'main']]), { sides: 7, flat: true });
  for (const way of FLANKS) profiled(b, way === 1 ? [[to - 12, y + 1], [to + 4, y + radius * 0.8], [to, y + radius * 1.9], [to - 12, y + radius * 2.2]] : [[to - 12, y - 1], [to - 12, y - radius * 2], [to - 2, y - radius * 1.8], [to + 2, y - radius * 0.9]], radius * 1.3, 0.8, { face: 'edge', top: 'edge', under: 'main', side: 'main' }, x);
  for (const side of FLANKS) spike(b, [x + side * radius * 0.8, y + radius, to + 1], [x + side * radius * 0.8, y - radius * 0.2, to + 2], 1.2, ['bone', 'bone']);
  bore(b, y, to - 7, radius * 0.9);
};

const prismBarrel = (b: ModelBuilder, { from, to, y, radius }: Bore): void => {
  shard(b, [0, y, to], [0, y, from], radius * 1.2, ['glowLight', 'glow', 'glow'], 5);
  for (let step = 0; step < 3; step++) {
    const turn = (step / 3) * Math.PI * 2 + Math.PI / 6;
    const [dx, dy] = [Math.cos(turn) * radius * 1.9, Math.sin(turn) * radius * 1.9];
    shard(b, [dx, y + dy, from], [dx * 0.8, y + dy * 0.8, to + 2], radius * 0.8, SOLID_CRYSTAL);
  }
  for (const share of [0.12, 0.62]) hoop(b, across(from + (to - from) * share, 1, y), [radius * 1.9, radius * 2.7], 2, 8, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
};

const sights = (b: ModelBuilder, form: 'scrap' | 'ferro' | 'duralloy' | 'sinter' | 'vaultGlass', y: number, z: number): void => {
  if (form === 'scrap') {
    barrel(b, [0, y + 4, z - 8], [0, y + 4, z + 8], turned([[0, 3, 'steel'], [0.2, 3.6, 'strap'], [0.6, 3, 'steelLight'], [1, 3.6, 'steelLight']]), { sides: 7, start: gearPaint('graphiteDeep'), end: gearPaint('glow'), flat: true });
    block(b, [-1.4, y - 1, z - 3], [1.4, y + 2, z + 3], 0, STRAP);
  }
  if (form === 'ferro') {
    block(b, [-3, y, z - 9], [3, y + 7, z + 9], 1.2, FRAME);
    patch(b, panelAt([0, y + 3.6, z + 9], AHEAD), [0, 0], [4, 4], gearPaint('glow'), 0.6);
    patch(b, panelAt([0, y + 3.6, z - 9], [0, 0, -1]), [0, 0], [4, 4], gearPaint('glow'), 0.6);
  }
  if (form === 'duralloy') flat(b, [[z - 10, y], [z + 10, y], [z + 2, y + 8], [z - 16, y + 11]], 2.4, PALE, 'glow');
  if (form === 'sinter') for (const side of FLANKS) horn(b, [[side * 2, y, z + 6], [side * 6, y + 5, z], [side * 7, y + 11, z - 10], [side * 4, y + 14, z - 20]], 2.2, ['gold', 'goldLight'], 4);
  if (form === 'vaultGlass') {
    shard(b, [0, y, z + 6], [0, y + 14, z - 14], 3);
    block(b, [-2, y - 1, z - 8], [2, y + 2, z + 8], 0.8, GOLD);
  }
};

const scrapPistol: Forge = (b) => {
  pistolGrip(b, -11, 2.6, STRAP);
  profiled(b, [[-12, 4], [14, 3], [16, 13], [-10, 15]], 3.8, 0.8, { face: 'rust', top: 'main', under: 'deep', side: 'deep' });
  pipeBarrel(b, { from: 12, to: 46, y: 9, radius: 3.2 });
  for (const z of [18, 24]) barrel(b, [0, 9, z], [0, 9, z + 3], turned([[0, 5, 'copper'], [1, 5, 'copper']]), { sides: 7, start: gearPaint('copper'), end: gearPaint('copper') });
  sights(b, 'scrap', 14, 0);
  for (const side of FLANKS) {
    patch(b, flank(side, 3.8, 9, 3), [0, 0], [10, 3], gearPaint('strap'), 0.7);
    rivets(b, flank(side, 3.8, 9, 3), [[-8, 3], [8, -2]], 2);
  }
  pipe(b, [[3, 13, -6], [6, 17, 4], [3, 13, 16]], { radius: 0.9, sides: 3, paint: gearPaint('signal') });
};

const riotPistol: Forge = (b) => {
  pistolGrip(b, -12, 3);
  profiled(b, [[-14, 3], [16, 2], [18, 16], [-10, 17], [-15, 12]], 4.8, 1.4, SHELL);
  barrel(b, [0, 9, 0], [0, 9, 15], turned([[0, 7, 'graphite'], [0.1, 7.8, 'graphiteLight'], [0.9, 7.8, 'graphite'], [1, 7, 'graphite']]), { sides: 6, start: gearPaint('graphiteDeep'), end: gearPaint('graphiteDeep'), flat: true });
  ventedBarrel(b, { from: 16, to: 46, y: 9.4, radius: 4 });
  sights(b, 'ferro', 16, -2);
  for (const side of FLANKS) patch(b, flank(side, 4.8, 13, -6), [0, 0], [8, 3], gearPaint('hazard'), 0.7);
};

function coilPistol(b: ModelBuilder): void {
  pistolGrip(b, -11);
  profiled(b, [[-14, 6], [-10, 3], [14, 3], [16, 6], [16, 13], [12, 16], [-10, 16], [-14, 12]], 4, 1.4, SHELL);
  barrel(b, [-6, 11, -9], [6, 11, -9], turned([[0, 3.6, 'glow'], [0.12, 5, 'graphiteLight'], [0.34, 5, 'graphiteDeep'], [0.66, 5, 'graphiteLight'], [0.88, 3.6, 'glow'], [1, 3.6, 'glow']]), { sides: 8, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
  const windings = [0, 1, 2, 3, 4].flatMap((turn) => [[turn / 5, 3, 'graphiteDeep'], [turn / 5 + 0.03, 5, 'copper'], [turn / 5 + 0.15, 5, 'copper'], [turn / 5 + 0.18, 3, 'graphiteDeep']] as const);
  barrel(b, [0, 9, 15], [0, 9, 39], turned([...windings, [1, 3, 'graphiteDeep']]), { sides: 6, flat: true });
  block(b, [-1.8, 14.4, -2], [1.8, 17.4, 42], 0, PALE);
  block(b, [-1.6, 1.6, 12], [1.6, 4.6, 41], 0, FRAME);
  block(b, [-4.8, 2.6, 38], [4.8, 16, 46], 1.6, METAL);
  bore(b, 9, 46, 2.6);
  block(b, [-0.9, 16.4, 38], [0.9, 20, 41], 0, { face: 'hazard', top: 'hazard', under: 'hazard', side: 'hazard' });
  for (const x of [-2.2, 2.2]) block(b, [x - 0.8, 16, -8], [x + 0.8, 19.4, -5], 0, FRAME);
  profiled(b, [[13, -4], [14.6, -4], [14.6, 3.4], [13, 3.4]], 0.9, 0, FRAME);
  profiled(b, [[1, -5], [14.6, -5], [14.6, -3.4], [1, -3.4]], 0.9, 0, FRAME);
  for (const side of FLANKS) {
    patch(b, flank(side, 4, 11, 5), [0, 0], [11, 2.4], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4, 6.4, 7), [0, 0], [6, 2], gearPaint('graphiteDeep'), 0.6);
    patch(b, flank(side, 4.8, 9, 42), [0, 0], [3, 8], gearPaint('hazard'), 0.6);
  }
}

const needler: Forge = (b) => {
  pistolGrip(b, -12, 2.2, { face: 'graphiteDeep', top: 'graphite', under: 'graphiteDeep', side: 'graphiteDeep' });
  profiled(b, [[-20, 9], [-10, 3], [16, 3], [24, 8], [16, 15], [-12, 15]], 3.6, 1.6, BRIGHT);
  sleekBarrel(b, { from: 16, to: 47, y: 9, radius: 3 });
  flat(b, [[-8, 13], [6, 14], [-12, 27], [-26, 24]], 2.2, SHELL, 'glow');
  for (const side of FLANKS) patch(b, flank(side, 3.6, 9, 4), [0, 0], [18, 2.4], gearPaint('glow'), 0.7);
};

const wyrmPistol: Forge = (b) => {
  pistolGrip(b, -12, 2.6, { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' });
  profiled(b, [[-14, 4], [16, 3], [18, 14], [-10, 16]], 4.2, 1.4, SHELL);
  dragonBarrel(b, { from: 14, to: 46, y: 9, radius: 3.6 });
  sights(b, 'sinter', 14, 8);
  for (const side of FLANKS) {
    patch(b, flank(side, 4.2, 9.6, 2), [0, 0], [14, 3], gearPaint('glow'), 0.7);
    spike(b, [side * 3, 12, -12], [side * 5, 15, -24], 2.2, ['dark', 'edge']);
  }
};

const starPistol: Forge = (b) => {
  pistolGrip(b, -11, 2.4, { face: 'glass', top: 'sheen', under: 'glass', side: 'glass' });
  profiled(b, [[-14, 6], [-8, 2], [14, 3], [18, 9], [12, 16], [-10, 15]], 3.8, 1.6, GOLD);
  prismBarrel(b, { from: 17, to: 48, y: 9, radius: 3 });
  shard(b, [0, 14, 2], [0, 28, -18], 4);
  for (const side of FLANKS) {
    patch(b, flank(side, 3.8, 9, 2), [0, 0], [12, 4], gearPaint('glow'), 0.7);
    shard(b, [side * 3, 13, -6], [side * 9, 20, -22], 2.6, SOLID_CRYSTAL);
  }
};

export const PISTOLS: Tiered<Forge> = { scrap: scrapPistol, ferro: riotPistol, plasteel: coilPistol, duralloy: needler, sinter: wyrmPistol, vaultGlass: starPistol };

const sling = (b: ModelBuilder, tone: GearTone, light: GearTone, from = -38, to = 46): void => pipe(b, sag([4.6, 2, from], [4.6, 2, to], 22, 6), { radius: 1.3, sides: 4, paint: (segment) => gearPaint(segment === 2 ? light : tone) });

const magazine = (b: ModelBuilder, cladding: Cladding, z: number, foot = -19, half = 3): void => {
  profiled(b, [[z - 6, foot], [z + 6, foot], [z + 8, -1], [z - 6, -1]], half, 0, cladding);
  for (const side of FLANKS) patch(b, flank(side, half, foot + 8, z), [0, 0], [7, 5], gearPaint('glow'), 0.7);
};

const scrapCarbine: Forge = (b) => {
  pistolGrip(b, -12, 2.6, STRAP);
  profiled(b, [[-42, -4], [-20, 1], [-20, 11], [-42, 9]], 3, 0.8, STRAP);
  profiled(b, [[-21, -1], [24, 1], [24, 14], [-21, 15]], 4.6, 1, { face: 'main', top: 'light', under: 'deep', side: 'rust' });
  pipeBarrel(b, { from: 22, to: 59, y: 7.5, radius: 3.4 });
  barrel(b, [0, -4, 14], [0, -18, 12], turned([[0, 5, 'steelLight'], [0.2, 6.4, 'hazard'], [0.8, 6.4, 'steelLight'], [1, 5, 'steelLight']]), { sides: 8, end: gearPaint('steel'), flat: true });
  sights(b, 'scrap', 14, -4);
  block(b, [-3, 1, 32], [3, 4, 46], 0.8, STRAP);
  for (const side of FLANKS) {
    rivets(b, flank(side, 4.6, 7, 0), [[-16, 4], [16, 4], [-16, -4], [16, -4]], 2.2);
    patch(b, flank(side, 4.6, 8, 2), [0, 0], [16, 3], gearPaint('glow'), 0.7);
  }
  sling(b, 'strap', 'cloth');
};

const riotCarbine: Forge = (b) => {
  pistolGrip(b, -12, 2.8);
  profiled(b, [[-44, -6], [-26, -4], [-20, 2], [-20, 13], [-44, 12]], 4.4, 1.4, FRAME);
  profiled(b, [[-22, -4], [26, 0], [26, 16], [-22, 17]], 5.6, 1.6, SHELL);
  ventedBarrel(b, { from: 25, to: 59, y: 7.8, radius: 4.6 });
  magazine(b, METAL, 11, -21, 3.4);
  sights(b, 'ferro', 16, 0);
  for (const side of FLANKS) {
    chevrons(b, flank(side, 5.6, 9, -10), 2, 7, 4, 2.6, 'hazard', 0.7);
    rivets(b, flank(side, 5.6, 7, 12), [[-10, 5], [10, 5], [-10, -5], [10, -5]], 2.2);
  }
  sling(b, 'graphiteDeep', 'hazard');
};

function pulseCarbine(b: ModelBuilder): void {
  pistolGrip(b, -12, 2.6);
  profiled(b, [[-40, -3], [-34, -7], [-22, -6], [10, 1], [22, 3], [22, 12], [14, 16], [-30, 16], [-40, 11]], 4.8, 1.6, SHELL);
  profiled(b, [[-44, -3], [-40, -4], [-40, 12], [-44, 11]], 4, 0, RUBBER);
  profiled(b, [[-31, -19], [-19, -19], [-16, -4], [-31, -5]], 3.4, 0, PALE);
  prism(b, drawn([[-3.4, 1], [3.4, 1], [5, 4], [5, 11], [3.4, 14], [-3.4, 14], [-5, 11], [-5, 4]], 20, 52, 1.4), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : facing[1] < -0.4 ? 'graphiteDeep' : 'graphite'), [null, 'graphiteDeep']);
  block(b, [-3.6, 3.4, 51], [3.6, 11.6, 59], 1, METAL);
  bore(b, 7.5, 59, 2.4);
  block(b, [-2, 15.4, -28], [2, 18.6, 40], 0, FRAME);
  profiled(b, [[-14, 18], [10, 18], [10, 25], [6, 27], [-10, 27], [-14, 24]], 3.4, 1, PALE);
  patch(b, panelAt([0, 22.4, 10], AHEAD), [0, 0], [5, 5], gearPaint('glow'), 0.6);
  patch(b, panelAt([0, 22, -14], [0, 0, -1]), [0, 0], [4, 4], gearPaint('glow'), 0.6);
  profiled(b, [[25, -10], [31, -10], [36, 1.4], [27, 1.4]], 2.4, 0, RUBBER);
  for (const side of FLANKS) {
    const vents: readonly number[] = [27, 35.5, 44];
    for (const z of vents) ribbon(b, flank(side, 5, 7.5, z), [[-1.6 * side, -2.6], [1.6 * side, 2.6]], 3, gearPaint('glow'), { lift: 0.6 });
    patch(b, flank(side, 3.4, -12, -24.4), [0, 0], [8, 9], gearPaint('glow'), 0.6);
    for (const y of [-14, -10]) patch(b, flank(side, 3.4, y, -24.4), [0, 0], [8, 1], gearPaint('graphiteDeep'), 1.2);
    stencil(b, flank(side, 4.8, 7, -22), '03', { cell: 2, lift: 0.6 }, gearPaint('graphiteDeep'));
    patch(b, flank(side, 4.8, 9, 2), [0, 0], [16, 2], gearPaint('glow'), 0.6);
    patch(b, flank(side, 4.8, 8, 17), [0, 0], [3, 8], gearPaint('hazard'), 0.6);
  }
  pipe(b, sag([4.6, 2, -38], [4.6, 2, 46], 22, 6), { radius: 1.3, sides: 4, paint: (segment) => gearPaint(segment === 2 ? 'hazard' : 'graphiteDeep') });
}

const tidalCarbine: Forge = (b) => {
  pistolGrip(b, -12, 2.4, { face: 'graphiteDeep', top: 'graphite', under: 'graphiteDeep', side: 'graphiteDeep' });
  flat(b, [[-22, 2], [-22, 13], [-50, 19], [-42, 4], [-46, -8]], 5, SHELL, 'glow');
  profiled(b, [[-26, 6], [-18, -3], [22, -1], [32, 7], [22, 15], [-18, 15]], 4.6, 1.8, BRIGHT);
  sleekBarrel(b, { from: 28, to: 60, y: 7.5, radius: 3.6 });
  magazine(b, PALE, -10, -17, 2.8);
  flat(b, [[10, -1], [26, 0], [16, -16], [4, -14]], 2.6, METAL, 'glow');
  sights(b, 'duralloy', 14, 2);
  for (const side of FLANKS) patch(b, flank(side, 4.6, 7, 2), [0, 0], [30, 2.6], gearPaint('glow'), 0.7);
};

const wyrmCarbine: Forge = (b) => {
  pistolGrip(b, -12, 2.6, { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' });
  profiled(b, [[-46, -8], [-36, -4], [-20, 1], [-20, 12], [-46, 13]], 3.8, 1.2, SHELL);
  profiled(b, [[-22, -3], [22, 0], [22, 15], [-22, 16]], 5, 1.6, { face: 'graphite', top: 'graphiteLight', under: 'graphiteDeep', side: 'graphiteDeep' });
  for (const z of [-16, -4, 8]) profiled(b, [[z, 1], [z + 10, 1], [z + 12, 15], [z + 2, 17]], 5.8, 1, z === -4 ? BRIGHT : SHELL);
  dragonBarrel(b, { from: 20, to: 60, y: 7.5, radius: 4.2 });
  magazine(b, { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' }, 6, -20, 3);
  sights(b, 'sinter', 15, 14);
  for (const side of FLANKS) spike(b, [side * 4, 4, -40], [side * 9, 4, -52], 2.6, ['dark', 'edge']);
};

const starCarbine: Forge = (b) => {
  pistolGrip(b, -12, 2.4, { face: 'glass', top: 'sheen', under: 'glass', side: 'glass' });
  profiled(b, [[-24, 7], [-16, -2], [20, -1], [28, 7], [18, 16], [-16, 16]], 4.6, 1.8, GOLD);
  prismBarrel(b, { from: 27, to: 61, y: 7.5, radius: 3.6 });
  for (const [y, tip] of [[9, -52], [2, -44]] as const) shard(b, [0, y, -20], [0, y - 4, tip], 4.4, y === 9 ? CRYSTAL : SOLID_CRYSTAL);
  shard(b, [0, -1, -4], [0, -22, 4], 4.4);
  sights(b, 'vaultGlass', 16, 6);
  for (const side of FLANKS) {
    patch(b, flank(side, 4.6, 7, 2), [0, 0], [22, 5], gearPaint('glow'), 0.7);
    shard(b, [side * 4, 13, 10], [side * 12, 20, -12], 3, SOLID_CRYSTAL);
  }
};

export const CARBINES: Tiered<Forge> = { scrap: scrapCarbine, ferro: riotCarbine, plasteel: pulseCarbine, duralloy: tidalCarbine, sinter: wyrmCarbine, vaultGlass: starCarbine };

const scope = (b: ModelBuilder, y: number, from: number, to: number, radius: number, tones: readonly [GearTone, GearTone]): void => {
  barrel(b, [0, y, from], [0, y, to], turned([[0, radius * 1.1, tones[0]], [0.16, radius * 0.8, tones[1]], [0.7, radius * 0.8, tones[0]], [0.76, radius * 1.3, tones[0]], [1, radius * 1.3, tones[1]]]), { sides: 7, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
};

const rails = (b: ModelBuilder, cladding: Cladding, from: number, to: number, gap: number, half = 2.2): void => {
  for (const way of FLANKS) block(b, [-half, 6 + (way === 1 ? gap / 2 : -gap / 2 - 3.6), from], [half, 6 + (way === 1 ? gap / 2 + 3.6 : -gap / 2), to], 0, cladding);
  block(b, [-0.9, 6 - gap / 2 + 0.4, from + 4], [0.9, 6 + gap / 2 - 0.4, to - 1], 0, LIT);
};

const scrapRifle: Forge = (b) => {
  pistolGrip(b, -11, 2.4, STRAP);
  profiled(b, [[-38, -5], [-16, 2], [-16, 10], [-38, 8]], 2.8, 0.8, STRAP);
  profiled(b, [[-18, 0], [18, 1], [18, 12], [-18, 13]], 3.8, 1, { face: 'rust', top: 'main', under: 'deep', side: 'deep' });
  rails(b, { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'rust' }, 16, 74, 4);
  for (const z of [26, 44, 62]) prism(b, drawn([[-3.4, -2], [3.4, -2], [3.4, 14], [-3.4, 14]], z, z + 4, 0), () => 'strap', ['strap', 'strap']);
  scope(b, 18, -14, 12, 3.4, ['steelLight', 'rust']);
  block(b, [-1.4, 12, -4], [1.4, 16, 0], 0, METAL);
  for (const x of [-3, 3]) pipe(b, [[x * 0.6, -1, 56], [x * 2.4, -14, 60]], { radius: 1, sides: 4, paint: gearPaint('steelLight') });
};

const riotRifle: Forge = (b) => {
  pistolGrip(b, -12, 2.8);
  profiled(b, [[-40, -7], [-24, -5], [-16, 1], [-16, 12], [-40, 11]], 4, 1.4, FRAME);
  profiled(b, [[-18, -3], [20, -1], [20, 14], [-18, 15]], 5.2, 1.6, SHELL);
  rails(b, FRAME, 18, 70, 5, 3.4);
  for (const z of [30, 48]) prism(b, drawn(chamfered([0, 6], [12, 17], 2.4), z, z + 7, 0), toneBy(SHELL), ['main', 'main']);
  prism(b, drawn(chamfered([0, 6], [11, 16], 2.4), 66, 75, 1), toneBy(METAL), ['steel', 'steelLight']);
  bore(b, 6, 75, 3);
  sights(b, 'ferro', 15, -2);
  magazine(b, METAL, 10, -15, 3);
  for (const side of FLANKS) chevrons(b, flank(side, 5.2, 6, 1), 3, 7, 4, 2.6, 'hazard', 0.7);
};

function railRifle(b: ModelBuilder): void {
  prism(b, drawn([[-4, 1], [4, 1], [4.6, 9], [2.6, 13], [-2.6, 13], [-4.6, 9]], -24, 14, 1.6), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : facing[1] < -0.4 ? 'graphiteDeep' : 'main'), ['graphite', 'graphite']);
  block(b, [-3, -2, -31], [3, 12, -24], 0, RUBBER);
  prism(b, drawn([[-3, 2], [3, 2], [3.4, 8], [-3.4, 8]], 13, 36, 0), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : 'graphite'), [null, 'graphiteDeep']);
  block(b, [-2.4, 8, 14], [2.4, 11.6, 70], 0, METAL);
  block(b, [-2.4, -0.6, 30], [2.4, 3, 70], 0, METAL);
  block(b, [-1, 4, 36], [1, 7.4, 70], 0, LIT);
  block(b, [-3.4, -1.6, 68], [3.4, 12.6, 73], 0, FRAME);
  block(b, [-2.6, 15, -12], [2.6, 21, 9], 0, FRAME);
  block(b, [-1.4, 12, -6], [1.4, 15, 3], 0, PALE);
  patch(b, panelAt([0, 18, 9], AHEAD), [0, 0], [4, 4], gearPaint('glow'), 0.6);
  block(b, [-1.8, -9, -4], [1.8, 2, 2], 0, RUBBER);
  block(b, [-2.4, -10, 7], [2.4, 1, 14], 0, PALE);
  for (const side of FLANKS) {
    const face = flank(side, 4.6, 5, -4);
    patch(b, face, [side * 6, 0], [3, 6], gearPaint('hazard'), 0.6);
    patch(b, face, [side * -4, 1], [12, 2], gearPaint('graphiteDeep'), 0.6);
    patch(b, flank(side, 2.4, -4, 10.5), [0, 0], [3, 6], gearPaint('glow'), 0.6);
  }
}

const harpoon: Forge = (b) => {
  pistolGrip(b, -12, 2.4, { face: 'graphiteDeep', top: 'graphite', under: 'graphiteDeep', side: 'graphiteDeep' });
  flat(b, [[-16, 1], [-16, 12], [-46, 16], [-38, 3], [-42, -10]], 4.4, SHELL, 'glow');
  profiled(b, [[-20, 6], [-14, -2], [16, -1], [26, 6], [16, 13], [-14, 14]], 4, 1.6, BRIGHT);
  rails(b, { face: 'light', top: 'edge', under: 'main', side: 'main' }, 20, 66, 5);
  for (const [z, reach] of [[34, 15], [52, 12]] as const) for (const way of FLANKS) flat(b, [[z, 6 + way * 5], [z + 10, 6 + way * 5], [z - 6, 6 + way * reach], [z - 14, 6 + way * (reach + 1)]], 1.8, PALE, 'glow');
  flat(b, [[64, 3], [74, 1], [90, 6], [74, 11], [64, 9]], 2.6, METAL, 'glow');
  scope(b, 19, -16, 12, 3.2, ['light', 'main']);
  block(b, [-1.4, 13, -4], [1.4, 17, 2], 0, PALE);
};

const judgement: Forge = (b) => {
  pistolGrip(b, -12, 2.6, { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' });
  profiled(b, [[-44, -8], [-34, -3], [-16, 0], [-16, 11], [-44, 12]], 3.6, 1.2, SHELL);
  profiled(b, [[-18, -2], [20, 0], [20, 13], [-18, 14]], 4.6, 1.4, { face: 'graphite', top: 'graphiteLight', under: 'graphiteDeep', side: 'graphiteDeep' });
  rails(b, GOLD, 18, 64, 5, 2.4);
  for (const z of [24, 36, 48]) profiled(b, [[z, -2], [z + 7, -3], [z + 9, 15], [z + 2, 16]], 4.4, 0.8, z === 36 ? BRIGHT : SHELL);
  dragonBarrel(b, { from: 58, to: 76, y: 6, radius: 4 });
  sights(b, 'sinter', 13, 14);
  scope(b, 19, -16, 6, 3, ['gold', 'graphite']);
  for (const x of [-3, 3]) spike(b, [x, 0, 50], [x * 3, -13, 60], 1.8, ['dark', 'edge']);
  pipe(b, [[0, -7, -42], [0, -20, -44], [3, -30, -40]], { radius: [1, 2, 0.6], sides: 4, paint: gearPaint('cloth') });
};

const horizon: Forge = (b) => {
  pistolGrip(b, -11, 2.4, { face: 'glass', top: 'sheen', under: 'glass', side: 'glass' });
  profiled(b, [[-18, 6], [-12, -2], [14, -1], [22, 6], [14, 13], [-12, 14]], 4, 1.6, GOLD);
  shard(b, [0, 6, 20], [0, 6, 92], 3.4, ['glowLight', 'glow', 'glow'], 5);
  for (const way of FLANKS) {
    flat(b, [[18, 6 + way * 3], [26, 6 + way * 10], [62, 6 + way * 8], [80, 6 + way * 4]], 2.6, way === 1 ? BRIGHT : SHELL);
    shard(b, [0, 6 + way * 7, 34], [0, 6 + way * 20, 18], 3, SOLID_CRYSTAL);
  }
  for (const z of [34, 54, 72]) hoop(b, across(z, 1, 6), [8, 10.4], 1.8, 10, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  shard(b, [0, 7, -16], [0, 4, -50], 5);
  shard(b, [0, 0, -14], [0, -10, -36], 3.4, SOLID_CRYSTAL);
  sights(b, 'vaultGlass', 14, 4);
};

export const RIFLES: Tiered<Forge> = { scrap: scrapRifle, ferro: riotRifle, plasteel: railRifle, duralloy: harpoon, sinter: judgement, vaultGlass: horizon };

const stubby: Forge = (b) => {
  pistolGrip(b, -12, 2.8, STRAP);
  profiled(b, [[-34, -8], [-16, 0], [-16, 11], [-34, 7]], 3.4, 1, STRAP);
  profiled(b, [[-18, -1], [12, 0], [12, 15], [-18, 15]], 5.6, 1, { face: 'main', top: 'light', under: 'deep', side: 'rust' });
  for (const x of [-4, 4]) pipeBarrel(b, { from: 10, to: 56, y: 9, radius: 3.6 }, x);
  for (const z of [22, 40]) prism(b, drawn([[-9, 4], [9, 4], [9, 14], [-9, 14]], z, z + 4, 0), () => 'strap', ['strap', 'strap']);
  block(b, [-6, 1, 26], [6, 5, 42], 1, STRAP);
  for (const side of FLANKS) patch(b, flank(side, 5.6, 8, -4), [0, 0], [12, 4], gearPaint('hazard'), 0.7);
  patch(b, panelAt([0, 15, -4], [0, 1, 0], [0, 0, 1]), [0, 0], [4, 8], gearPaint('glow'), 0.7);
};

const breacher: Forge = (b) => {
  pistolGrip(b, -12, 3);
  profiled(b, [[-40, -7], [-22, -5], [-16, 1], [-16, 13], [-40, 12]], 4.6, 1.4, FRAME);
  profiled(b, [[-18, -3], [16, -2], [16, 17], [-18, 17]], 7, 2, SHELL);
  for (const x of [-4.6, 4.6]) ventedBarrel(b, { from: 14, to: 58, y: 10, radius: 3.6 }, x);
  prism(b, drawn(chamfered([0, 1], [15, 9], 2.4), 24, 44, 1), toneBy({ face: 'hazard', top: 'hazard', under: 'graphiteDeep', side: 'graphiteDeep' }), ['hazard', 'hazard']);
  barrel(b, [0, -5, 4], [0, -5, 20], turned([[0, 7, 'graphite'], [0.2, 8.4, 'steel'], [0.8, 8.4, 'graphite'], [1, 7, 'graphite']]), { sides: 8, start: gearPaint('graphiteDeep'), end: gearPaint('steel'), flat: true });
  for (const side of FLANKS) rivets(b, flank(side, 7, 7, -1), [[-12, 6], [12, 6], [-12, -6], [12, -6]], 2.4);
  sights(b, 'ferro', 17, -6);
};

const crowdBreaker: Forge = (b) => {
  pistolGrip(b, -12, 2.8);
  profiled(b, [[-42, -4], [-34, -8], [-18, -4], [-18, 14], [-42, 12]], 4.4, 1.6, SHELL);
  profiled(b, [[-20, -2], [18, 0], [22, 6], [18, 17], [-20, 17]], 6.4, 2, BRIGHT);
  prism(b, drawn([[-8, 2], [8, 2], [9.4, 8], [8, 15], [-8, 15], [-9.4, 8]], 18, 58, 2), toneBy(FRAME), [null, 'graphiteDeep']);
  for (const x of [-4, 4]) barrel(b, [x, 8.4, 57], [x, 8.4, 62], turned([[0, 3.8, 'steel'], [1, 3.8, 'steelLight']]), { sides: 8, end: gearPaint('glow'), flat: true });
  profiled(b, [[22, -4], [42, -4], [44, 3], [20, 3]], 5, 1.2, RUBBER);
  for (const side of FLANKS) {
    louvres(b, flank(side, 9.4, 8, 38), [0, 0], [26, 6], 3, gearPaint('glow'), 0.4);
    stencil(b, flank(side, 6.4, 8, -4), '12', { cell: 2, lift: 0.7 }, gearPaint('graphiteDeep'));
    patch(b, flank(side, 4.4, 5, -30), [0, 0], [12, 3], gearPaint('hazard'), 0.7);
  }
};

const undertow: Forge = (b) => {
  pistolGrip(b, -12, 2.6, { face: 'graphiteDeep', top: 'graphite', under: 'graphiteDeep', side: 'graphiteDeep' });
  flat(b, [[-18, 1], [-18, 14], [-46, 20], [-38, 5], [-42, -8]], 5.4, SHELL, 'glow');
  profiled(b, [[-22, 7], [-16, -2], [14, -1], [22, 8], [14, 16], [-16, 16]], 6, 2, BRIGHT);
  prism(b, [[[-6, 4, 18], [6, 4, 18], [6, 13, 18], [-6, 13, 18]], [[-15, 3, 56], [15, 3, 56], [13, 14, 56], [-13, 14, 56]]], toneBy(SHELL), [null, 'graphiteDeep']);
  for (const x of [-8, 0, 8]) barrel(b, [x, 8.6, 55], [x, 8.6, 60], turned([[0, 3.2, 'steelLight'], [1, 3.6, 'steelLight']]), { sides: 6, end: gearPaint('glow'), flat: true });
  for (const side of FLANKS) flat(b, [[24, 7], [46, 5], [52, 18], [30, 19]], 2, PALE, 'glow', side * 11);
  flat(b, [[-6, 15], [14, 15], [2, 29], [-16, 27]], 2.6, METAL, 'glow');
  for (const side of FLANKS) patch(b, flank(side, 6, 7, 0), [0, 0], [22, 3], gearPaint('glow'), 0.7);
};

const gorgon: Forge = (b) => {
  pistolGrip(b, -12, 2.8, { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' });
  profiled(b, [[-42, -8], [-32, -3], [-16, 0], [-16, 13], [-42, 13]], 4.2, 1.4, SHELL);
  profiled(b, [[-18, -2], [16, 0], [16, 17], [-18, 17]], 6.4, 2, { face: 'graphite', top: 'graphiteLight', under: 'graphiteDeep', side: 'graphiteDeep' });
  profiled(b, [[12, 0], [46, -4], [60, 0], [58, 5], [12, 7]], 9, 1.6, SHELL);
  profiled(b, [[12, 9], [58, 11], [62, 16], [40, 24], [12, 19]], 9.6, 2, BRIGHT);
  profiled(b, [[16, 5], [52, 4], [52, 12], [16, 11]], 6, 0, LIT);
  for (const side of FLANKS) {
    for (const [z, x] of [[56, 7], [47, 8.4]] as const) {
      spike(b, [side * x, 13, z], [side * x, 5.4, z + 2], 2, ['bone', 'bone']);
      spike(b, [side * x, 2, z - 3], [side * x, 9, z - 1], 1.8, ['bone', 'bone']);
    }
    horn(b, [[side * 7, 20, 26], [side * 15, 26, 20], [side * 17, 32, 6], [side * 12, 35, -8]], 3.4, ['gold', 'goldLight'], 5);
    patch(b, flank(side, 9.6, 17, 42), [0, 0], [6, 3.4], gearPaint('glow'), 0.7);
  }
};

const supernova: Forge = (b) => {
  pistolGrip(b, -11, 2.6, { face: 'glass', top: 'sheen', under: 'glass', side: 'glass' });
  profiled(b, [[-20, 8], [-14, -2], [14, -1], [22, 8], [14, 17], [-14, 17]], 6, 2, GOLD);
  shard(b, [0, 8, 18], [0, 8, 66], 5, ['glowLight', 'glowLight', 'glow'], 6);
  for (let step = 0; step < 6; step++) {
    const turn = ((step + 0.5) / 6) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    shard(b, [x * 6, 8 + y * 6, 20], [x * 17, 8 + y * 15, 62], 4, step % 2 ? SOLID_CRYSTAL : CRYSTAL);
  }
  hoop(b, across(38, 1, 8), [13.6, 16.4], 2.4, 12, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  for (const [y, tip] of [[12, -48], [4, -40]] as const) shard(b, [0, y, -16], [0, y - 5, tip], 5, y === 12 ? CRYSTAL : SOLID_CRYSTAL);
  shard(b, [0, 16, 4], [0, 33, -16], 4);
  for (const side of FLANKS) patch(b, flank(side, 6, 8, 0), [0, 0], [14, 7], gearPaint('glow'), 0.7);
};

export const SCATTERGUNS: Tiered<Forge> = { scrap: stubby, ferro: breacher, plasteel: crowdBreaker, duralloy: undertow, sinter: gorgon, vaultGlass: supernova };
