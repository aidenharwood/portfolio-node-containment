import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, curve, drawn, hoop, louvres, panelAt, patch, pipe, plate, spot, symbol } from '../../kit/hardware.ts';
import { block, BRIGHT, chevrons, cladLook, FRAME, hose, METAL, mount, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { CRYSTAL, fin, GOLD, rivets, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint } from '../plating.ts';

const HARNESS = [[-11, 152], [11, 152], [15, 157], [15, 185], [10, 190], [-10, 190], [-15, 185], [-15, 157]] as const;

const mountOn = (b: ModelBuilder): void => prism(b, drawn(HARNESS, -18, -25, 0), () => 'graphite', ['graphiteDeep', 'graphiteDeep']);

const onTheBack = (build: (b: ModelBuilder) => void) => (b: ModelBuilder): void => {
  b.part(JOINT.chest, () => {
    mountOn(b);
    build(b);
  });
};

function carDoor(b: ModelBuilder): void {
  const outline = [[-19, 140], [18, 137], [22, 170], [16, 196], [-12, 198], [-21, 176]] as const;
  prism(b, drawn(outline, -25, -31, 1.4), toneBy(SHELL), ['graphiteDeep', 'main']);
  const rear = panelAt([0, 168, -31], BEHIND);
  plate(b, { outline: ([[-12, 176, -31], [14, 176, -31], [11, 192, -31], [-9, 193, -31]] as const), lift: [0, 0, -1.6], bevel: 0.6 }, cladLook({ face: 'glass', top: 'steel', under: 'steel', side: 'steel' }));
  block(b, [-14, 164, -35], [-5, 168, -31], 0, METAL);
  patch(b, rear, [2, -14], [30, 4], gearPaint('hazard'), 0.8);
  patch(b, rear, [-3, -21], [14, 6], gearPaint('rust'), 0.8);
  rivets(b, rear, [[-16, -26], [15, -24], [17, 5], [-17, 4]], 2.4, 0.8);
  pipe(b, [[17, 142, -28], [22, 158, -27], [21, 190, -27], [23, 212, -29]], { radius: 1.8, sides: 5, paint: (segment) => gearPaint(segment === 2 ? 'steelLight' : 'rust') });
}

function stormShield(b: ModelBuilder): void {
  const rows = [[-1, 26], [-0.55, 31], [0.55, 31], [1, 26]] as const;
  const rings = [132, 137, 198, 203].map((y, index) => {
    const wide = index === 0 || index === 3 ? 18 : 23;
    const at = (reach: number, depth: number, inset: number): readonly [number, number, number] => [reach * (wide - inset), y, -depth];
    return [...rows.map(([reach, depth]) => at(reach, depth + 4, 0)), ...[...rows].reverse().map(([reach, depth]) => at(reach, depth, 0))];
  });
  prism(b, rings, (facing) => (facing[2] > 0.4 ? 'graphiteDeep' : toneBy(SHELL)(facing)), ['dark', 'light']);
  const rear = panelAt([0, 168, -35], BEHIND);
  mount(b, rear, [0, 17], [18, 9], 1.6, 0.6, { face: 'glass', top: 'steel', under: 'steel', side: 'steel' });
  patch(b, rear, [0, 17], [14, 1.6], gearPaint('glow'), 2.4);
  const bar = mount(b, rear, [0, -4], [22, 13], 2.4, 1, FRAME);
  chevrons(b, bar, 3, 7, 5, 3, 'hazard', 0.6);
  rivets(b, rear, [[-11, 30], [11, 30], [-11, -31], [11, -31], [-11, -18], [11, -18]], 2.6, 0.8);
  for (const x of [-19, 19]) barrel(b, [x, 148, -24], [x, 186, -24], turned([[0, 3, 'steel'], [0.08, 4.4, 'hazard'], [0.8, 4.4, 'steelLight'], [1, 2, 'steelLight']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steel'), flat: true });
}

function generator(b: ModelBuilder): void {
  prism(b, [...drawn(HARNESS, -24, -36, 0), drawn(HARNESS, -40, -41, 4)[0]!], toneBy(SHELL), [null, 'main']);
  const rear = panelAt([0, 171, -40], BEHIND);
  barrel(b, spot(rear, 0, 4), spot(rear, 0, 4, 4), turned([[0, 8, 'graphiteLight'], [0.7, 7, 'glow'], [0.7, 4.4, 'graphiteDeep'], [1, 3, 'graphiteDeep']]), { sides: 8, turn: Math.PI / 8, end: gearPaint('steel'), flat: true });
  louvres(b, rear, [0, -11], [14, 5], 2, gearPaint('graphiteDeep'), 0.6);
  b.mirror(() => {
    barrel(b, [13, 184, -30], [21, 221, -34], turned([[0, 4, 'graphiteLight'], [0.3, 2.8, 'graphiteDeep'], [0.62, 2.8, 'glow'], [0.9, 2.8, 'graphiteLight'], [1, 1.6, 'graphiteLight']]), { sides: 5, end: gearPaint('steel') });
    hose(b, curve([[12, 158, -32], [21, 154, -26], [22, 158, -13]], 2), 2);
  });
}

function bladeArray(b: ModelBuilder): void {
  const spine = [[-7, 146], [7, 146], [10, 166], [7, 194], [-7, 194], [-10, 166]] as const;
  prism(b, [...drawn(spine, -25, -34, 0), drawn(spine, -39, -40, 4)[0]!], toneBy(BRIGHT), [null, 'light']);
  const rear = panelAt([0, 170, -39], BEHIND);
  for (const y of [-14, -5, 4, 13]) patch(b, rear, [0, y], [7, 3], gearPaint('glow'), 0.7);
  b.mirror(() => {
    fin(b, [[6, 190, -30], [12, 180, -30], [44, 232, -48], [22, 218, -40]], 3, SHELL, 'glow');
    fin(b, [[8, 176, -30], [12, 166, -30], [52, 200, -52], [30, 196, -42]], 2.8, BRIGHT, 'glow');
    fin(b, [[8, 162, -30], [10, 152, -30], [46, 162, -50], [28, 166, -42]], 2.6, METAL, 'glow');
  });
}

function warBanners(b: ModelBuilder): void {
  prism(b, [...drawn(HARNESS, -24, -33, 0), drawn(HARNESS, -36, -37, 3)[0]!], toneBy(SHELL), [null, 'main']);
  const rear = panelAt([0, 171, -36], BEHIND);
  hoop(b, rear, [5, 10], 3, 10, { face: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('glow') });
  symbol(b, rear, 'eye', { cell: 1.4, lift: 0.9 }, gearPaint('glow'));
  b.mirror(() => {
    pipe(b, [[12, 150, -30], [16, 190, -34], [19, 238, -39]], { radius: 1.8, sides: 5, paint: (segment) => gearPaint(segment === 0 ? 'steel' : 'graphiteLight') });
    spike(b, [19, 236, -39], [19.6, 249, -40], 3, ['gold', 'goldLight']);
    pipe(b, [[19, 232, -38], [43, 234, -38]], { radius: 1.4, sides: 4, paint: gearPaint('gold') });
    const cloth = [[21, 231, -38], [42, 233, -38], [44, 200, -40], [41, 164, -46], [33, 176, -44], [23, 166, -44], [21, 200, -39]] as const;
    plate(b, { outline: cloth, lift: [0, 0, -1.6] }, { face: gearPaint('cloth'), back: gearPaint('clothLight'), side: gearPaint('clothDeep') });
    for (const [y, wide] of [[222, 12], [213, 7], [204, 12]] as const) for (const [z, out] of [[-40.6, BEHIND], [-37, AHEAD]] as const) patch(b, panelAt([32, y, z], out), [0, 0], [wide, 3], gearPaint('glow'), 0.8);
    spike(b, [13, 188, -30], [22, 206, -40], 3.4, ['dark', 'edge']);
  });
}

function solarRing(b: ModelBuilder): void {
  const spine = [[-8, 152], [8, 152], [11, 170], [8, 192], [-8, 192], [-11, 170]] as const;
  prism(b, [...drawn(spine, -25, -32, 0), drawn(spine, -36, -37, 4)[0]!], toneBy(GOLD), [null, 'gold']);
  const rear = panelAt([0, 178, -36], BEHIND);
  plate(b, { outline: [[0, -14], [6, 0], [0, 14], [-6, 0]].map(([x, y]) => spot(rear, x!, y!)), lift: [0, 0, -5], bevel: 4 }, cladLook({ face: 'glow', top: 'glow', under: 'glow', side: 'gold' }));
  const ring = panelAt([0, 186, -44], BEHIND);
  hoop(b, ring, [42, 47], 2.4, 14, { face: gearPaint('gold'), back: gearPaint('goldLight'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  hoop(b, panelAt([0, 186, -44.6], BEHIND), [39.2, 41.2], 1.2, 14, { face: gearPaint('glow'), back: gearPaint('glow'), outer: gearPaint('glowLight'), inner: gearPaint('glowDeep') });
  for (let spoke = 0; spoke < 8; spoke++) {
    const turn = ((spoke + 0.5) / 8) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    const long = 61;
    shard(b, spot(ring, x * 44, y * 44, 1), spot(ring, x * long, y * long, 1), 4.4, spoke % 2 ? CRYSTAL : SOLID_CRYSTAL);
  }
  b.mirror(() => pipe(b, [[7, 182, -34], [22, 196, -42], [36, 208, -44]], { radius: [2.4, 2, 1.4], sides: 4, paint: gearPaint('goldLight') }));
}

export const BARRIERS: Tiered = { scrap: onTheBack(carDoor), ferro: onTheBack(stormShield), plasteel: onTheBack(generator), duralloy: onTheBack(bladeArray), sinter: onTheBack(warBanners), vaultGlass: onTheBack(solarRing) };
