import type { WeaponKind } from '@containment/shared';
import type { Point } from '../../src/lowpoly/model.ts';
import { JOINT } from '../../src/lowpoly/joints.ts';
import { Euler, Vector3 } from 'three';
import type { ModelBuilder } from '../kit/builder.ts';
import { block, BRIGHT, chevrons, FRAME, hose, METAL, PALE, prism, SHELL, toneBy, turned, type Cladding } from './cladding.ts';
import type { Frame, Row } from './frame.ts';
import { barrel, curve, disc, drawn, hoop, louvres, panelAt, patch, pipe, ribbon, sag, stencil, type Outline, type Panel } from '../kit/hardware.ts';
import { AHEAD, gearPaint, gripOf } from './plating.ts';
import { PLANTED_ROLL, RIFLE_TILT } from './figure.ts';

type Build = (b: ModelBuilder) => void;

const FLANKS = [1, -1] as const;
const RUBBER: Cladding = { face: 'rubber', top: 'graphiteLight', under: 'rubber', side: 'rubber' };
const GLOWING: Cladding = { face: 'glow', top: 'glow', under: 'glow', side: 'glow' };

const flank = (side: 1 | -1, x: number, y: number, z: number): Panel => panelAt([side * x, y, z], [side, 0, 0]);
const lengthwise = (side: 1 | -1, x: number, y: number, z: number): Panel => panelAt([side * x, y, z], [side, 0, 0], [0, 0, 1]);
const across = (z: number, facing: 1 | -1 = 1): Panel => panelAt([0, 0, z], [0, 0, facing], [0, 1, 0]);

function profiled(b: ModelBuilder, side: Outline, half: number, bevel: number, cladding: Cladding, x = 0): void {
  const outline = side.map(([z, y]) => [-z, y] as const);
  b.at({ x, yaw: Math.PI / 2 }, () => prism(b, drawn(outline, -half, half, bevel), toneBy(cladding), [cladding.face, cladding.face]));
}

function pistolGrip(b: ModelBuilder, foot: number, half = 2.4): void {
  profiled(b, [[foot * 0.3 - 4.4, foot], [foot * 0.3 + 4, foot], [4.6, 3], [-3.8, 3]], half, 0, RUBBER);
  profiled(b, [[foot * 0.3 - 5.2, foot - 2.4], [foot * 0.3 + 4.6, foot - 2.4], [foot * 0.3 + 4.2, foot], [foot * 0.3 - 4.8, foot]], half + 0.6, 0, METAL);
}

const bore = (b: ModelBuilder, y: number, z: number, radius: number): void => disc(b, panelAt([0, y, z], AHEAD), radius, 6, gearPaint('glow'), 0.6);

function shockBaton(b: ModelBuilder): void {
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

function railRifle(b: ModelBuilder): void {
  prism(b, drawn([[-4, 1], [4, 1], [4.6, 9], [2.6, 13], [-2.6, 13], [-4.6, 9]], -24, 14, 1.6), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : facing[1] < -0.4 ? 'graphiteDeep' : 'main'), ['graphite', 'graphite']);
  block(b, [-3, -2, -31], [3, 12, -24], 0, RUBBER);
  prism(b, drawn([[-3, 2], [3, 2], [3.4, 8], [-3.4, 8]], 13, 36, 0), (facing) => (facing[1] > 0.4 ? 'graphiteLight' : 'graphite'), [null, 'graphiteDeep']);
  block(b, [-2.4, 8, 14], [2.4, 11.6, 70], 0, METAL);
  block(b, [-2.4, -0.6, 30], [2.4, 3, 70], 0, METAL);
  block(b, [-1, 4, 36], [1, 7.4, 70], 0, GLOWING);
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

function trace(b: ModelBuilder, from: number, to: number, radius: number): void {
  const ring = (z: number, reach: number, turn: number, x: number, y: number): Row => Array.from({ length: 4 }, (_, corner): Point => [x + Math.cos(turn + (corner / 4) * Math.PI * 2) * reach, y + Math.sin(turn + (corner / 4) * Math.PI * 2) * reach, z]);
  const at = (share: number): number => from + (to - from) * share;
  prism(b, [ring(at(0), 0.5, 0.3, 0.8, 0), ring(at(0.36), radius, 0.3, -0.6, 0.6), ring(at(0.68), radius * 0.72, 0.7, 0.8, -0.8), ring(at(1), 0.4, 1, -0.4, 0.8)], (facing, band) => (facing[0] * facing[1] > 0 || band === 1 ? 'glow' : 'sheen'));
}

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

const ELEMENTS = [[70, 21], [82, 18], [93, 15], [103, 12.5], [112, 10], [120, 8]] as const;

function antenna(b: ModelBuilder): void {
  barrel(b, [0, 0, -138], [0, 0, 46], turned([[0, 5, 'rubber'], [0.06, 4.2, 'graphiteLight'], [0.07, 3, 'graphiteLight'], [0.62, 3, 'graphiteLight'], [0.625, 4.2, 'steel'], [0.655, 4.2, 'steel'], [0.66, 2.8, 'rubber'], [0.84, 3.2, 'graphiteLight'], [1, 3.2, 'graphiteLight']]), { sides: 6, start: gearPaint('rubber'), flat: true });
  block(b, [-5.6, -5.4, -88], [5.6, 7.4, -58], 1.8, FRAME);
  for (const z of [-84, -66]) block(b, [-6.6, -6.4, z], [6.6, 8.4, z + 4], 0, METAL);
  hose(b, curve([[0, 7.4, -60], [0, 12, -48], [0, 9, -34], [0, 3, -24]], 2), 1.5, undefined, ['hazard', 'graphiteDeep']);
  profiled(b, [[42, -8], [46, -11], [58, -11], [62, -6], [62, 10], [54, 14], [46, 14], [42, 9]], 6.4, 1.8, SHELL);
  block(b, [-1.8, -1.8, 60], [1.8, 1.8, 128], 0, METAL);
  for (const [z, half] of ELEMENTS) {
    block(b, [-1.5, -half, z], [1.5, half, z + 3], 0, BRIGHT);
    for (const side of FLANKS) block(b, [-2, side > 0 ? half : -half - 3, z - 0.5], [2, side > 0 ? half + 3 : -half, z + 3.5], 0, GLOWING);
  }
  barrel(b, [0, 0, 126], [0, 0, 134], turned([[0, 3.6, 'graphite'], [0.5, 3.6, 'graphiteDeep'], [1, 1.6, 'graphiteDeep']]), { sides: 6, end: gearPaint('glow'), flat: true });
  for (const side of FLANKS) {
    const face = flank(side, 6.4, 1.5, 52);
    patch(b, face, [0, 1], [8, 12], gearPaint('glass'), 0.6);
    for (const [y, long] of [[4, 5], [1, 3], [-2, 6]] as const) patch(b, face, [0, y], [long, 1.4], gearPaint('glow'), 1.2);
    patch(b, lengthwise(side, 5.6, 1, -73), [0, 0], [6, 16], gearPaint('hazard'), 0.6);
  }
}

interface Hold {
  readonly pitch?: number;
  readonly roll?: number;
}

export interface Weapon {
  readonly build: Build;
  readonly hold: Hold;
  readonly tip: Point;
}

const SHAFT: Hold = {};
const GUN: Hold = { pitch: RIFLE_TILT };

export type ArsenalKind = Extract<WeaponKind, 'baton' | 'blade' | 'maul' | 'pistol' | 'carbine' | 'rifle' | 'focus' | 'resonator' | 'antenna'>;

export const ARSENAL: Readonly<Record<ArsenalKind, Weapon>> = {
  baton: { build: shockBaton, hold: SHAFT, tip: [0, 0, 70] },
  blade: { build: monoblade, hold: SHAFT, tip: [0, -9, 122] },
  maul: { build: powerHammer, hold: { roll: PLANTED_ROLL }, tip: [0, -27, 106] },
  pistol: { build: coilPistol, hold: GUN, tip: [0, 9, 46] },
  carbine: { build: pulseCarbine, hold: GUN, tip: [0, 7.5, 59] },
  rifle: { build: railRifle, hold: GUN, tip: [0, 6, 73] },
  focus: { build: psiFocus, hold: SHAFT, tip: [0, 0, 73] },
  resonator: { build: resonator, hold: SHAFT, tip: [0, 0, 88] },
  antenna: { build: antenna, hold: SHAFT, tip: [0, 0, 132] },
};

export const wield = (kind: ArsenalKind) => (b: ModelBuilder, body: Frame): void => {
  const { build, hold } = ARSENAL[kind];
  const [x, y, z] = gripOf(body);
  b.part(JOINT.handR, () => b.at({ x, y, z, ...hold }, () => build(b)));
  b.newSurface();
};

const FIST_TIP: Point = [0, 0, 6];

export function tipOf(kind: ArsenalKind | null, body: Frame): Point {
  const { hold, tip } = kind ? ARSENAL[kind] : { hold: SHAFT, tip: FIST_TIP };
  const [x, y, z] = gripOf(body);
  const at = new Vector3(...tip).applyEuler(new Euler(hold.pitch ?? 0, 0, hold.roll ?? 0, 'YXZ'));
  return [x + at.x, y + at.y, z + at.z];
}
