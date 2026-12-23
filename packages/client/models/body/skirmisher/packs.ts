import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, disc, drawn, panelAt, patch, pipe, plate, spot } from '../../kit/hardware.ts';
import { block, BRIGHT, cladLook, CLOTH, FRAME, hose, METAL, mount, OUTWARD, PALE, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { CRYSTAL, fin, GOLD, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { BEHIND, gearPaint } from '../plating.ts';

const FRAME_PROFILE = [[-12, 148], [12, 148], [14, 152], [14, 181], [10, 187], [-10, 187], [-14, 181], [-14, 152]] as const;

const slung = (build: (b: ModelBuilder) => void) => (b: ModelBuilder): void => {
  b.part(JOINT.chest, () => {
    prism(b, drawn(FRAME_PROFILE, -13, -21, 0), () => 'graphite', ['graphiteDeep', 'graphiteDeep']);
    build(b);
  });
};

function scrounger(b: ModelBuilder): void {
  const sack = [[-15, 146], [14, 143], [19, 156], [17, 176], [11, 190], [-9, 192], [-18, 178], [-19, 158]] as const;
  prism(b, drawn(sack, -20, -40, 5), toneBy({ face: 'main', top: 'light', under: 'deep', side: 'deep' }), ['deep', 'main']);
  barrel(b, [-21, 199, -27], [21, 197, -27], turned([[0, 6, 'clothLight'], [0.2, 6.6, 'strap'], [0.27, 6.4, 'cloth'], [0.72, 6.4, 'strap'], [0.79, 6.4, 'cloth'], [1, 6, 'cloth']]), { sides: 7, start: gearPaint('clothDeep'), end: gearPaint('clothDeep'), flat: true });
  const rear = panelAt([2, 168, -40], BEHIND);
  barrel(b, spot(rear, 6, -6, -0.6), spot(rear, 6, -6, 3), turned([[0, 7, 'steel'], [0.8, 8, 'steelLight'], [1, 7.4, 'graphite']]), { sides: 9, end: gearPaint('graphiteDeep'), flat: true });
  block(b, [-12, 171, -43], [-9, 185, -40], 0, METAL);
  patch(b, rear, [-6, 5], [10, 9], gearPaint('cloth', { priority: 2 }), 0.8);
  patch(b, rear, [-6, 5], [6, 1.4], gearPaint('strap', { priority: 3 }), 1.2);
  for (const x of [-11, 9]) pipe(b, [[x, 192, -24], [x, 186, -41.6], [x, 160, -42], [x, 145, -36]], { radius: 1.4, sides: 4, paint: gearPaint('strap', { flat: true }) });
  barrel(b, [21, 150, -28], [21, 168, -28], turned([[0, 4, 'steel'], [0.7, 4, 'glowDeep'], [0.72, 2.4, 'steelLight'], [1, 2, 'steelLight']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steel') });
}

function dispatch(b: ModelBuilder): void {
  const slab = [[-13, 144], [13, 144], [16, 150], [16, 186], [11, 194], [-11, 194], [-16, 186], [-16, 150]] as const;
  prism(b, [...drawn(slab, -20, -30, 0), drawn(slab, -34, -35, 4)[0]!], toneBy(SHELL), ['graphiteDeep', 'main']);
  const rear = panelAt([0, 170, -34], BEHIND);
  patch(b, rear, [0, 10], [26, 4], gearPaint('ink'), 0.7);
  patch(b, rear, [0, 4], [26, 2], gearPaint('glow'), 0.7);
  mount(b, rear, [0, -10], [18, 14], 3, 1.2, { ...CLOTH, face: 'cloth' });
  patch(b, rear, [0, -7], [18, 1.6], gearPaint('ink'), 3.6);
  b.mirror(() => {
    barrel(b, [21, 142, -24], [21, 196, -26], turned([[0, 4.6, 'graphite'], [0.08, 5.2, 'ink'], [0.2, 5.2, 'main'], [0.84, 5.2, 'ink'], [0.94, 5.2, 'graphiteLight'], [1, 4, 'graphiteLight']]), { sides: 7, start: gearPaint('graphiteDeep'), end: gearPaint('graphiteDeep'), flat: true });
  });
  pipe(b, [[-14, 190, -26], [-15, 214, -28], [-15, 236, -30]], { radius: [1.4, 1, 0.6], sides: 4, paint: (segment) => gearPaint(segment === 1 ? 'glow' : 'graphiteLight') });
}

function reconPack(b: ModelBuilder): void {
  prism(b, [...drawn(FRAME_PROFILE, -21, -29, 0), drawn(FRAME_PROFILE, -33, -34, 4)[0]!], toneBy(SHELL), [null, 'main']);
  const rear = panelAt([0, 168, -33], BEHIND);
  const bay = mount(b, rear, [0, 3], [17, 17], 2, 1, FRAME);
  for (const [x, tall] of [[-5, 12], [0, 12], [5, 7]] as const) patch(b, bay, [x, tall / 2 - 6], [3, tall], gearPaint('glow'), 0.6);
  patch(b, rear, [0, -11], [16, 2], gearPaint('hazard'), 0.6);
  barrel(b, [-15, 143, -24], [15, 143, -24], turned([[0, 5, 'clothLight'], [0.2, 5, 'graphiteDeep'], [0.26, 5, 'cloth'], [0.74, 5, 'graphiteDeep'], [0.8, 5, 'clothLight'], [1, 5, 'clothLight']]), { sides: 6, start: gearPaint('clothDeep'), end: gearPaint('clothDeep') });
  prism(b, [[[-12, 184, -26], [-10, 184, -26], [-11, 184, -24]], [[-15, 226, -30], [-14, 226, -30], [-14.5, 226, -29]]], () => 'graphiteDeep', [null, 'signal']);
  mount(b, panelAt([13, 166, -22], OUTWARD), [0, 0], [9, 20], 5, 1.2, PALE);
  hose(b, curve([[12, 184, -24], [17, 193, -22], [15, 199, -15]], 2), 1.8);
}

function turbines(b: ModelBuilder): void {
  const spine = [[-7, 148], [7, 148], [9, 168], [6, 196], [-6, 196], [-9, 168]] as const;
  prism(b, [...drawn(spine, -20, -30, 0), drawn(spine, -35, -36, 3)[0]!], toneBy(BRIGHT), [null, 'light']);
  const rear = panelAt([0, 172, -35], BEHIND);
  for (const y of [-12, -4, 4, 12]) patch(b, rear, [0, y], [6, 2.4], gearPaint('glow'), 0.7);
  b.mirror(() => {
    barrel(b, [19, 146, -31], [16, 193, -28], turned([[0, 6, 'graphiteDeep'], [0.08, 9.6, 'graphiteLight'], [0.18, 9.6, 'main'], [0.72, 9.6, 'light'], [0.86, 8, 'graphiteLight'], [1, 4, 'graphiteLight']]), { sides: 8, start: gearPaint('glow'), end: gearPaint('steel'), flat: true });
    fin(b, [[25, 184, -30], [27, 156, -32], [44, 142, -52], [36, 166, -44]], 2.4, SHELL, 'glow');
    disc(b, panelAt([19, 145.6, -31], [0, -1, 0], [0, 0, 1]), 6, 8, gearPaint('glow'), 0.4);
    hose(b, curve([[14, 190, -28], [18, 200, -20], [13, 197, -8]], 2), 2, undefined, ['rubber', 'graphiteLight']);
  });
  fin(b, [[0, 196, -24], [0, 176, -35], [0, 182, -56], [0, 206, -48]], 2.4, METAL, 'glow');
}

function executioner(b: ModelBuilder): void {
  prism(b, [...drawn(FRAME_PROFILE, -21, -28, 0), drawn(FRAME_PROFILE, -32, -33, 4)[0]!], toneBy(FRAME), [null, 'graphite']);
  const rear = panelAt([0, 168, -32], BEHIND);
  for (const [x, y] of [[0, 9], [0, -1], [0, -11]] as const) plate(b, { outline: [[-8, -4], [8, -4], [6, 5], [-6, 5]].map(([u, v]) => spot(rear, x + u!, y + v!)), lift: [0, 0, -3], bevel: 1 }, cladLook(SHELL));
  patch(b, rear, [0, -1], [2, 26], gearPaint('glow'), 3.6);
  b.mirror(() => {
    pipe(b, [[-16, 142, -37], [10, 186, -37], [22, 208, -38]], { radius: 2, sides: 5, paint: (segment) => gearPaint(segment === 0 ? 'cloth' : 'graphiteLight') });
    const sickle: readonly Point[] = [[20, 204, -39], [24, 211, -39], [44, 214, -41], [62, 202, -44], [70, 178, -48], [58, 194, -44], [42, 203, -41]];
    for (let step = 0; step < 3; step++) fin(b, [sickle[step === 0 ? 0 : 7 - step]!, sickle[step + 1]!, sickle[step + 2]!, sickle[6 - step]!].filter((point, index, all) => all.indexOf(point) === index), 2.2, METAL, 'glow');
    spike(b, [10, 188, -26], [18, 206, -34], 3, ['dark', 'edge']);
    barrel(b, [12, 150, -30], [13, 138, -37], turned([[0, 4, 'graphiteLight'], [0.7, 5.4, 'graphite'], [1, 5.4, 'graphite']]), { sides: 7, end: gearPaint('glow'), flat: true });
  });
}

function glasswing(b: ModelBuilder): void {
  const spine = [[-7, 150], [7, 150], [10, 170], [7, 194], [-7, 194], [-10, 170]] as const;
  prism(b, [...drawn(spine, -20, -28, 0), drawn(spine, -32, -33, 4)[0]!], toneBy(GOLD), [null, 'gold']);
  const rear = panelAt([0, 173, -32], BEHIND);
  plate(b, { outline: [[0, -15], [6, 0], [0, 15], [-6, 0]].map(([x, y]) => spot(rear, x!, y!)), lift: [0, 0, -5], bevel: 4 }, cladLook({ face: 'glow', top: 'glowLight', under: 'glowDeep', side: 'glowDeep' }));
  b.mirror(() => {
    pipe(b, [[7, 186, -28], [24, 204, -38], [44, 212, -44]], { radius: [3, 2.4, 1.4], sides: 5, paint: gearPaint('goldLight', { flat: true }) });
    for (const [index, [x, y, z, tx, ty, tz, r]] of ([[44, 212, -44, 74, 246, -56, 5], [38, 210, -42, 84, 220, -60, 5.4], [31, 208, -40, 82, 190, -60, 5.6], [25, 204, -38, 70, 162, -56, 5.4], [18, 198, -35, 54, 138, -50, 5], [12, 191, -31, 36, 124, -44, 4.4]] as const).entries()) shard(b, [x, y, z], [tx, ty, tz], r, index % 2 ? SOLID_CRYSTAL : CRYSTAL);
  });
}

export const PACKS: Tiered = { scrap: slung(scrounger), ferro: slung(dispatch), plasteel: slung(reconPack), duralloy: slung(turbines), sinter: slung(executioner), vaultGlass: slung(glasswing) };
