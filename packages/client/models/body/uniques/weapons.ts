import type { EquipmentSlot } from '@containment/shared';
import type { Point } from '../../../src/lowpoly/model.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, chamfered, disc, drawn, hoop, panelAt, patch, pipe, plate, ribbon, spot, stencil } from '../../kit/hardware.ts';
import { held, type ArsenalKind } from '../arsenal.ts';
import { across, flank, FLANKS, flat, keen, pistolGrip, profiled, type Forge } from '../arsenal/kit.ts';
import { block, BRIGHT, chevrons, FRAME, METAL, prism, SHELL, toneBy, turned } from '../cladding.ts';
import { fin, horn, rivets, spike } from '../ornament.ts';
import { AHEAD, gearPaint, type GearTone } from '../plating.ts';

const grip = (b: ModelBuilder, wrap: GearTone, collar: GearTone, from = -20, to = 13): void => barrel(b, [0, 0, from], [0, 0, to], turned([[0, 3.8, collar], [0.1, 3.8, collar], [0.11, 2.8, wrap], [0.5, 3.2, wrap], [0.55, 2.8, wrap], [1, 3, wrap]]), { sides: 6, start: gearPaint(collar), end: gearPaint(collar), flat: true });

const haltSign: Forge = (b) => {
  barrel(b, [0, 0, -138], [0, 0, 122], turned([[0, 3.4, 'rust'], [0.04, 2.8, 'steelLight'], [0.46, 3.4, 'strap'], [0.6, 2.8, 'steelLight'], [1, 2.8, 'steel']]), { sides: 6, start: gearPaint('rust'), end: gearPaint('steel'), flat: true });
  const centre: Point = [0, 0, 98];
  const eight = Array.from({ length: 8 }, (_, step): readonly [number, number] => [Math.cos(((step + 0.5) / 8) * Math.PI * 2) * 27, Math.sin(((step + 0.5) / 8) * Math.PI * 2) * 27]);
  for (const side of FLANKS) {
    const face = panelAt([side * 2.6, centre[1], centre[2]], [side, 0, 0], [0, 0, 1]);
    plate(b, { outline: eight.map(([x, y]) => spot(face, x, y)), lift: [side * 1.8, 0, 0] }, { face: gearPaint('ink'), side: gearPaint('steelLight') });
    plate(b, { outline: eight.map(([x, y]) => spot(face, x * 0.9, y * 0.9, 1.4)), lift: [side * 1.4, 0, 0] }, { face: gearPaint('main'), side: gearPaint('main') });
    stencil(b, face, 'HALT', { cell: 2.4, lift: 3.4 }, gearPaint('ink'));
    rivets(b, face, [[0, 20], [0, -20]], 3, 3.4);
  }
  for (const turn of [0.1, 0.34, 0.62, 0.86]) spike(b, [0, Math.sin(turn * Math.PI * 2) * 23, 98 + Math.cos(turn * Math.PI * 2) * 23], [0, Math.sin(turn * Math.PI * 2) * 35, 98 + Math.cos(turn * Math.PI * 2) * 33], 3, ['steelLight', 'edge'], 3);
};

const borrowedEye: Forge = (b) => {
  barrel(b, [0, 0, -6], [0, 0, 12], turned([[0, 3.6, 'strap'], [0.6, 4.6, 'strap'], [1, 5.6, 'steelLight']]), { sides: 7, start: gearPaint('strap'), end: gearPaint('steel'), flat: true });
  barrel(b, [0, -11, 38], [0, 13, 38], turned([[0, 5, 'ink'], [0.24, 11.4, 'ink'], [0.5, 13, 'ink'], [0.76, 11.4, 'ink'], [1, 5, 'ink']]), { sides: 10, start: gearPaint('ink'), end: gearPaint('ink'), flat: true });
  for (const side of FLANKS) {
    const iris = panelAt([side * 12.4, 1, 38], [side, 0, 0]);
    disc(b, iris, 7.4, 9, gearPaint('main'), 0.8);
    disc(b, iris, 5.4, 8, gearPaint('glow'), 1.2);
    disc(b, iris, 2.8, 7, gearPaint('graphiteDeep'), 1.6);
    disc(b, { ...iris, centre: spot(iris, 2, 2) }, 1.4, 5, gearPaint('ink'), 2);
  }
  for (const [y, sway] of [[4, 5], [-2, -6], [1, 2]] as const) pipe(b, [[sway * 0.4, y, 27], [sway, y + 3, 20], [-sway * 0.4, y * 0.5, 13]], { radius: [2, 1.3, 1], sides: 4, paint: gearPaint('main', { flat: true }) });
};

const finalNotice: Forge = (b) => {
  grip(b, 'graphiteDeep', 'signal', -14, 9);
  flat(b, [[8, 0], [16, -9], [62, 0], [16, 9]], 1.6, { face: 'ink', top: 'ink', under: 'bone', side: 'bone' });
  for (const side of FLANKS) {
    fin(b, [[side * 1, 0, 9], [side * 1, 0, 60], [side * 8, 6, 14]], 1.2, { face: 'ink', top: 'ink', under: 'bone', side: 'bone' });
    const face = flank(side, 1, -3, 26);
    patch(b, face, [0, 0], [16, 1.2], gearPaint('graphiteDeep'), 0.8);
    patch(b, face, [side * 4, -2.4], [9, 1.2], gearPaint('signal'), 0.8);
  }
  barrel(b, [0, 6, 14], [0, 6, 18], turned([[0, 3.4, 'signal'], [1, 3, 'signal']]), { sides: 7, start: gearPaint('signal'), end: gearPaint('signal') });
};

const loudhailer: Forge = (b) => {
  pistolGrip(b, -13, 2.8);
  barrel(b, [0, 9, -24], [0, 9, 60], turned([[0, 6, 'graphite'], [0.12, 9, 'ink'], [0.34, 8, 'main'], [0.5, 9, 'main'], [0.52, 9.4, 'ink'], [0.6, 11, 'ink'], [0.94, 22, 'main'], [1, 23, 'light']]), { sides: 11, start: gearPaint('steel'), flat: true });
  barrel(b, [0, 9, 59], [0, 9, 44], turned([[0, 21.6, 'graphite'], [1, 8, 'graphiteDeep']]), { sides: 11, end: gearPaint('glow') });
  barrel(b, [0, 9, 42], [0, 9, 58], turned([[0, 4, 'steelLight'], [0.7, 6, 'steelLight'], [1, 4, 'steelLight']]), { sides: 7, end: gearPaint('steel'), flat: true });
  pipe(b, [[0, 17, -12], [0, 26, -6], [0, 26, 14], [0, 18, 22]], { radius: 2, sides: 5, paint: gearPaint('graphiteLight') });
  for (const side of FLANKS) {
    patch(b, flank(side, 8.8, 10, 0), [0, 0], [12, 4], gearPaint('signal'), 0.8);
    chevrons(b, flank(side, 9, 3, 10), 2, 5, 3, 2, 'hazard', 1);
  }
};

const tuningFork: Forge = (b) => {
  barrel(b, [0, 0, -138], [0, 0, 54], turned([[0, 5, 'light'], [0.05, 3, 'main'], [0.6, 3, 'main'], [0.62, 4.4, 'light'], [0.66, 3, 'cloth'], [0.86, 3, 'cloth'], [0.88, 4.6, 'light'], [1, 4.6, 'main']]), { sides: 8, start: gearPaint('light'), end: gearPaint('main'), flat: true });
  for (const way of FLANKS) pipe(b, [[0, 0, 52], [0, way * 11, 60], [0, way * 14, 74], [0, way * 14, 100], [0, way * 13, 126]], { radius: [4.6, 4.4, 4, 4, 3.6], sides: 6, paint: (segment) => gearPaint(segment === 3 ? 'edge' : segment === 2 ? 'light' : 'main', { flat: true }) });
  for (const [z, reach] of [[78, 7], [92, 8.6], [106, 7]] as const) ribbon(b, panelAt([0.6, 0, z], [1, 0, 0]), [[-3, -reach], [2, -reach * 0.4], [-2, reach * 0.3], [3, reach]], 1.4, gearPaint('glow'), { lift: 0 });
  for (const [z, reach] of [[78, 7], [92, 8.6], [106, 7]] as const) ribbon(b, panelAt([-0.6, 0, z], [-1, 0, 0]), [[-3, -reach], [2, -reach * 0.4], [-2, reach * 0.3], [3, reach]], 1.4, gearPaint('glow'), { lift: 0 });
};

const umbrella: Forge = (b) => {
  pistolGrip(b, -11, 2.2, { face: 'strap', top: 'strap', under: 'rubber', side: 'rubber' });
  block(b, [-2.6, 2, -14], [2.6, 10, 10], 1, METAL);
  barrel(b, [0, 6, -34], [0, 6, 90], turned([[0, 2, 'steelLight'], [0.9, 2, 'steel'], [0.92, 1.4, 'edge'], [1, 1.4, 'edge']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('glow') });
  pipe(b, [[0, 6, -32], [0, 6, -42], [0, 0, -47], [0, -7, -43]], { radius: 2.6, sides: 6, paint: gearPaint('strap', { flat: true }) });
  const [rib, tip]: readonly [Point[], Point] = [Array.from({ length: 8 }, (_, step): Point => [Math.cos((step / 8) * Math.PI * 2) * 11, 6 + Math.sin((step / 8) * Math.PI * 2) * 11, 26]), [0, 6, 80]];
  const inner = rib.map(([x, y]): Point => [x * 0.5, 6 + (y - 6) * 0.5, 38]);
  const hub = rib.map(([x, y]): Point => [x * 0.12, 6 + (y - 6) * 0.12, 79]);
  prism(b, [inner, rib, hub], (facing, bandIndex) => (bandIndex === 0 ? 'clothDeep' : Math.abs(facing[0]) > Math.abs(facing[1]) ? 'main' : 'cloth'), ['clothDeep', 'main']);
  for (const [index, [x, y, z]] of rib.entries()) if (index % 2 === 0) pipe(b, [[x * 1.04, 6 + (y - 6) * 1.04, z - 2], [tip[0] + x * 0.14, 6 + (y - 6) * 0.14, 79]], { radius: 0.8, sides: 3, paint: gearPaint('steelLight') });
};

const openLate: Forge = (b) => {
  grip(b, 'rubber', 'steelLight', -24, 12);
  block(b, [-4.4, -8, 11], [4.4, 9, 24], 1.4, FRAME);
  profiled(b, [[23, -3], [112, -3], [116, 0], [112, 3], [23, 3]], 1.2, 0, FRAME);
  const tube = (points: readonly (readonly [number, number])[], tone: GearTone): void => pipe(b, points.map(([z, y]): Point => [0, y, z]), { radius: 1.5, sides: 5, paint: gearPaint(tone) });
  tube([[22, -7], [104, -7], [124, 0], [104, 7], [22, 7]], 'glow');
  tube([[28, -11], [100, -11]], 'glowDeep');
  tube([[28, 11], [90, 11]], 'signal');
  for (const side of FLANKS) {
    const face = panelAt([side * 1.4, 0, 66], [side, 0, 0]);
    const stamped = side === 1 ? { ...face, right: [0, 0, -1] as const } : { ...face, right: [0, 0, 1] as const };
    for (const [word, x] of [['OPEN', -21], ['LATE', 21]] as const) stencil(b, stamped, word, { cell: 2, x, lift: 0.8 }, gearPaint('glowLight'));
    patch(b, flank(side, 4.4, 0, 17), [0, 0], [7, 10], gearPaint('hazard'), 0.7);
  }
  for (const z of [30, 62, 94]) block(b, [-1.4, -12, z], [1.4, 12, z + 2.4], 0, METAL);
};

const highScore: Forge = (b) => {
  profiled(b, [[-7, -14], [3, -14], [5, 4], [-5, 4]], 3.4, 1, SHELL);
  profiled(b, [[-14, 2], [18, 2], [24, 7], [20, 17], [-10, 17], [-16, 11]], 5, 2, SHELL);
  profiled(b, [[18, 4], [44, 5], [46, 9], [44, 14], [18, 15]], 3.6, 1.4, { face: 'ink', top: 'ink', under: 'coat', side: 'coat' });
  barrel(b, [0, 9.4, 44], [0, 9.4, 50], turned([[0, 4.4, 'signal'], [1, 5, 'signal']]), { sides: 8, end: gearPaint('glow') });
  block(b, [-1.6, 16, -6], [1.6, 21, 0], 0, { face: 'ink', top: 'ink', under: 'coat', side: 'coat' });
  for (const side of FLANKS) {
    stencil(b, side === 1 ? { ...flank(side, 5, 10, 2), right: [0, 0, -1] } : flank(side, 5, 10, 2), '1UP', { cell: 1.5, lift: 0.8 }, gearPaint('ink'));
    for (const [z, tone] of [[24, 'glow'], [30, 'hazard'], [36, 'signal']] as const) patch(b, flank(side, 3.6, 9.6, z), [0, 0], [3, 3], gearPaint(tone), 0.8);
  }
  pipe(b, [[0, -14, -5], [0, -24, -9], [4, -30, -2], [2, -38, -8]], { radius: 1.1, sides: 4, paint: gearPaint('graphite') });
};

const chewToy: Forge = (b) => {
  barrel(b, [0, 0, -26], [0, 0, 106], turned([[0, 5, 'boneDeep'], [0.06, 4.4, 'bone'], [0.4, 3.6, 'bone'], [0.8, 5, 'bone'], [1, 8, 'bone']]), { sides: 7, start: gearPaint('boneDeep'), end: gearPaint('bone'), flat: true });
  for (const way of FLANKS) {
    barrel(b, [0, way * 10, 92], [0, way * 10, 124], turned([[0, 6, 'boneDeep'], [0.3, 11.6, 'bone'], [0.7, 11.6, 'bone'], [1, 6, 'boneDeep']]), { sides: 8, start: gearPaint('boneDeep'), end: gearPaint('bone'), flat: true });
    barrel(b, [0, way * 4, -32], [0, way * 4, -22], turned([[0, 2, 'bone'], [0.4, 4.6, 'bone'], [1, 3, 'boneDeep']]), { sides: 6, start: gearPaint('bone'), end: gearPaint('bone'), flat: true });
  }
  for (const z of [-10, 0, 10]) barrel(b, [0, 0, z], [0, 0, z + 4], turned([[0, 4.8, 'signal'], [1, 4.8, 'signal']]), { sides: 7, start: gearPaint('signal'), end: gearPaint('signal') });
  for (const side of FLANKS) for (const [y, z] of [[13, 104], [-7, 112], [2, 96]] as const) patch(b, flank(side, 11, y, z), [0, 0], [2, 4], gearPaint('graphiteDeep'), 0.8);
  barrel(b, [0, -3, 24], [0, -14, 24], turned([[0, 1.4, 'steelLight'], [0.3, 6, 'gold'], [1, 6, 'goldLight']]), { sides: 8, end: gearPaint('goldLight'), flat: true });
};

const ripCord: Forge = (b) => {
  grip(b, 'rubber', 'steel', -28, 14);
  block(b, [-10, -14, 12], [10, 16, 38], 2.6, SHELL);
  for (const y of [-6, 0, 6]) block(b, [10, y - 1.6, 16], [13, y + 1.6, 34], 0, METAL);
  barrel(b, [-10, 3, 25], [-16, 3, 25], turned([[0, 8, 'graphite'], [0.7, 8, 'steelLight'], [1, 5, 'steelLight']]), { sides: 8, end: gearPaint('hazard'), flat: true });
  profiled(b, [[36, -9], [112, -9], [121, 0], [112, 9], [36, 9]], 2, 0, METAL);
  const chain: readonly (readonly [number, number, number])[] = [...Array.from({ length: 9 }, (_, step) => [40 + step * 8.6, -9, -1] as const), [118, 0, 0] as const, ...Array.from({ length: 9 }, (_, step) => [108.8 - step * 8.6, 9, 1] as const)];
  for (const [index, [z, y, way]] of chain.entries()) flat(b, way === 0 ? [[z, -4], [z + 7, 0], [z, 4]] : [[z - 3, y], [z + 4, y], [z + (way < 0 ? 5 : -3), y + way * 6]], 3.4, index % 2 ? { face: 'light', top: 'edge', under: 'main', side: 'edge' } : { face: 'steelLight', top: 'steelLight', under: 'steel', side: 'edge' });
  for (const side of FLANKS) {
    patch(b, flank(side, 2, 0, 74), [0, 0], [60, 3], gearPaint('hazard'), 0.7);
    patch(b, flank(side, 10, 11, 25), [0, 0], [18, 3], gearPaint('glow'), 0.7);
  }
  barrel(b, [0, 15, 18], [0, 26, 12], turned([[0, 3, 'graphiteLight'], [1, 3.6, 'graphiteLight']]), { sides: 6, end: gearPaint('glow'), flat: true });
  pipe(b, [[0, 16, 30], [0, 27, 26], [0, 27, 16]], { radius: 1.6, sides: 4, paint: gearPaint('rubber') });
};

const stapler: Forge = (b) => {
  pistolGrip(b, -12, 2.8);
  profiled(b, [[-22, 1], [46, 1], [48, 5], [46, 7], [-22, 7]], 4, 0.8, METAL);
  profiled(b, [[-26, 9], [36, 8], [50, 10], [50, 15], [30, 20], [-20, 19], [-28, 14]], 5.6, 2.4, SHELL);
  barrel(b, [-6, 8, -20], [6, 8, -20], turned([[0, 5, 'steelLight'], [1, 5, 'steelLight']]), { sides: 8, start: gearPaint('steel'), end: gearPaint('steel') });
  block(b, [-3, 3, 46], [3, 10, 51], 0, METAL);
  disc(b, panelAt([0, 6, 51], AHEAD), 2, 5, gearPaint('glow'), 0.8);
  for (const side of FLANKS) {
    patch(b, flank(side, 5.6, 13, 6), [0, 0], [34, 2], gearPaint('ink'), 0.7);
    patch(b, flank(side, 5.6, 16.6, -12), [0, 0], [9, 2.4], gearPaint('glow'), 0.7);
  }
};

const bargeAnchor: Forge = (b) => {
  barrel(b, [0, 0, -28], [0, 0, 112], turned([[0, 5, 'rust'], [0.05, 3.4, 'strap'], [0.34, 3.4, 'strap'], [0.36, 6, 'main'], [0.42, 5, 'main'], [0.9, 7, 'light'], [1, 5, 'edge']]), { sides: 6, start: gearPaint('rust'), end: gearPaint('main'), flat: true });
  hoop(b, panelAt([0, 0, -36], [1, 0, 0]), [5, 8.4], 3, 10, { face: gearPaint('main'), back: gearPaint('main'), outer: gearPaint('light'), inner: gearPaint('deep') });
  block(b, [-4, -28, 26], [4, 28, 34], 1.4, SHELL);
  for (const way of FLANKS) {
    pipe(b, [[0, 0, 110], [0, way * 20, 105], [0, way * 36, 90], [0, way * 42, 72]], { radius: [7, 6, 5, 3], sides: 6, paint: (segment) => gearPaint(segment === 1 ? 'light' : 'main', { flat: true }) });
    flat(b, [[88, way * 27], [82, way * 52], [54, way * 44], [70, way * 34]], 5, BRIGHT, 'edge');
    barrel(b, [0, way * 28, 30], [0, way * 33, 30], turned([[0, 5, 'light'], [1, 3.4, 'light']]), { sides: 6, end: gearPaint('steelLight'), flat: true });
  }
  for (const [z, x] of [[44, 6], [54, -6], [64, 6]] as const) hoop(b, panelAt([x, 0, z], [1, 0.3, 0.6]), [3, 5.4], 2, 7, { face: gearPaint('steelLight'), back: gearPaint('steel'), outer: gearPaint('steelLight'), inner: gearPaint('steel') });
  for (const side of FLANKS) patch(b, flank(side, 5.6, 0, 86), [0, 0], [18, 3], gearPaint('glow'), 1.4);
};

const deadChannel: Forge = (b) => {
  barrel(b, [0, 0, -6], [0, 0, 12], turned([[0, 3.6, 'graphiteDeep'], [0.6, 4.6, 'graphite'], [1, 6, 'light']]), { sides: 7, start: gearPaint('graphiteDeep'), end: gearPaint('glow'), flat: true });
  for (const [x, y, z, size, tilt] of [[0, 0, 42, 13, 0], [-20, 16, 34, 6, 0.4], [18, -15, 50, 7, -0.5], [9, 23, 54, 5, 0.8]] as const) b.at({ x, y, z, roll: tilt }, () => {
    block(b, [-size, -size * 0.86, -size * 0.8], [size, size * 0.86, size * 0.8], size * 0.2, SHELL);
    for (const side of FLANKS) {
      const screen = panelAt([side * size, 0, 0], [side, 0, 0]);
      patch(b, screen, [0, 0], [size * 1.2, size * 1.24], gearPaint('graphiteDeep'), 0.6);
      for (const [index, up] of [0.42, 0.2, 0, -0.2, -0.42].entries()) patch(b, screen, [((index * 3) % 5 - 2) * size * 0.06, up * size], [size * (0.7 + ((index * 2) % 3) * 0.14), size * 0.11], gearPaint(index % 2 ? 'glowLight' : 'glow', { priority: 2 }), 1.1);
    }
  });
  for (const side of FLANKS) pipe(b, [[0, 10, 42], [side * 9, 26, 40]], { radius: 0.9, sides: 4, paint: gearPaint('steelLight') });
};

const rentDay: Forge = (b) => {
  barrel(b, [0, 0, -138], [0, 0, 112], turned([[0, 5, 'gold'], [0.03, 3, 'cloth'], [0.3, 3, 'cloth'], [0.31, 4.4, 'goldLight'], [0.33, 3, 'clothLight'], [0.6, 3.2, 'clothLight'], [0.61, 4.4, 'goldLight'], [0.63, 3, 'cloth'], [0.95, 3.4, 'goldLight'], [1, 5, 'gold']]), { sides: 7, start: gearPaint('gold'), end: gearPaint('goldLight'), flat: true });
  const back: readonly (readonly [number, number])[] = [[118, 4], [124, -22], [114, -50], [90, -74], [58, -88]];
  const edge: readonly (readonly [number, number])[] = [[98, 4], [104, -18], [98, -42], [80, -64], [58, -88]];
  for (let step = 0; step < 4; step++) flat(b, [edge[step]!, back[step]!, back[step + 1]!, edge[step + 1]!].filter((point, index, all) => all.findIndex(([z, y]) => z === point[0] && y === point[1]) === index), 3, step % 2 ? SHELL : BRIGHT);
  for (let step = 0; step < 3; step++) keen(b, [edge[step]!, edge[step + 1]!], -3);
  prism(b, drawn(chamfered([0, 0], [13, 18], 3), 96, 114, 2), toneBy({ face: 'gold', top: 'goldLight', under: 'gold', side: 'gold' }), ['gold', 'goldLight']);
  horn(b, [[0, 8, 108], [0, 22, 110], [0, 33, 117], [0, 36, 126]], 4, ['gold', 'goldLight']);
  for (const side of FLANKS) disc(b, panelAt([side * 6.6, 0, 105], [side, 0, 0]), 4, 8, gearPaint('glow'), 0.8);
  for (const [y, long] of [[-3, 22], [3, 16]] as const) plate(b, { outline: [[-1, y - 3, 94], [-1, y + 3, 94], [-2, y * 2 + 3, 94 - long], [-2, y * 2 - 3, 94 - long]], lift: [1, 0, 0] }, { face: gearPaint('ink'), side: gearPaint('bone') });
};

const settledStamp: Forge = (b) => {
  barrel(b, [0, 0, -26], [0, 0, 88], turned([[0, 6, 'strap'], [0.06, 3, 'strap'], [0.34, 3.6, 'rubber'], [0.6, 3, 'strap'], [0.8, 5, 'goldLight'], [0.84, 4, 'gold'], [1, 9, 'gold']]), { sides: 8, start: gearPaint('strap'), end: gearPaint('gold'), flat: true });
  block(b, [-14, -26, 86], [14, 26, 104], 3, SHELL);
  block(b, [-12, -24, 103], [12, 24, 114], 0, METAL);
  block(b, [-13, -25, 113], [13, 25, 121], 0.8, { face: 'signal', top: 'signal', under: 'signal', side: 'signal' });
  for (const side of FLANKS) {
    const face = panelAt([side * 14, 0, 95], [side, 0, 0]);
    stencil(b, { ...face, right: [0, -side, 0], up: [0, 0, -1] }, 'SETTLED', { cell: 1.5, lift: 0.8 }, gearPaint('ink'));
  }
  const print = across(121);
  stencil(b, { ...print, right: [0, 1, 0], up: [1, 0, 0] }, 'PAID', { cell: 2.4, lift: 0.8 }, gearPaint('graphiteDeep'));
  for (const y of [-16, 16]) spike(b, [0, y, 86], [0, y * 1.3, 72], 3.4, ['gold', 'goldLight']);
};

interface UniqueWeapon {
  readonly slot: EquipmentSlot;
  readonly hides: readonly [];
  readonly build: ReturnType<typeof held>;
}

const weapon = (kind: ArsenalKind, forge: Forge): UniqueWeapon => ({ slot: 'primary', hides: [], build: held(kind, forge) });

export const UNIQUE_WEAPONS = {
  'halt-sign': weapon('polearm', haltSign),
  'borrowed-eye': weapon('orb', borrowedEye),
  'final-notice': weapon('knife', finalNotice),
  'loudhailer': weapon('scattergun', loudhailer),
  'tuning-fork': weapon('resonator', tuningFork),
  'fair-weather-friend': weapon('rifle', umbrella),
  'open-late': weapon('blade', openLate),
  'high-score': weapon('pistol', highScore),
  'chew-toy': weapon('maul', chewToy),
  'rip-cord': weapon('greatblade', ripCord),
  'paper-trail': weapon('pistol', stapler),
  'barge-anchor': weapon('maul', bargeAnchor),
  'dead-channel': weapon('orb', deadChannel),
  'rent-day': weapon('polearm', rentDay),
  'bailiffs-stamp': weapon('maul', settledStamp),
} as const;
