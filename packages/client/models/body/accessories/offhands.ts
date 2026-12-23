import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, chamfered, disc, hoop, panelAt, patch, pipe, plate, spot, type Outline, type Panel } from '../../kit/hardware.ts';
import { block, BRIGHT, chevrons, cladLook, FRAME, METAL, mount, OUTWARD, PALE, SHELL, turned, type Cladding } from '../cladding.ts';
import type { Tiered } from '../forms.ts';
import { ARM, armRow, type Frame } from '../frame.ts';
import { cornersOf, CRYSTAL, fin, GOLD, horn, rivets, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { AHEAD, gearPaint, gripOf } from '../plating.ts';

const onForearm = (build: (b: ModelBuilder, face: Panel) => void) => (b: ModelBuilder, body: Frame): void => {
  const outer = armRow(body, 137, 3)[ARM.outer]!;
  b.part(JOINT.forearmL, () => build(b, panelAt([outer[0], 137, outer[2]], OUTWARD)));
};

function board(b: ModelBuilder, face: Panel, outline: Outline, from: number, depth: number, bevel: number, cladding: Cladding): void {
  plate(b, { outline: outline.map(([x, y]) => spot(face, x, y, from)), lift: [depth, 0, 0], bevel }, cladLook(cladding));
}

const strut = (b: ModelBuilder, face: Panel, reach: number): void => {
  for (const y of [-6, 6]) block(b, [face.centre[0] - 2, face.centre[1] + y - 1.6, face.centre[2] - 5], [face.centre[0] + reach, face.centre[1] + y + 1.6, face.centre[2] + 5], 0, FRAME);
};

const binLid = onForearm((b, face) => {
  strut(b, face, 5);
  barrel(b, spot(face, 0, 0, 4), spot(face, 0, 0, 10), turned([[0, 21, 'steel'], [0.24, 21, 'steelLight'], [0.3, 19, 'main'], [0.9, 13, 'light'], [1, 11, 'steelLight']]), { sides: 11, start: gearPaint('steel'), end: gearPaint('main'), flat: true });
  pipe(b, [spot(face, -6, 0, 10), spot(face, -5, 0, 14), spot(face, 5, 0, 14), spot(face, 6, 0, 10)], { radius: 1.4, sides: 4, paint: gearPaint('steelLight') });
  patch(b, face, [3, -7], [9, 5], gearPaint('strap', { priority: 2 }), 10.4);
});

const riotBuckler = onForearm((b, face) => {
  strut(b, face, 5);
  board(b, face, chamfered([0, 0], [34, 52], 6), 4, 5, 1.6, SHELL);
  board(b, face, chamfered([0, 14], [20, 11], 2), 8.4, 1.4, 0.4, { face: 'glass', top: 'steelLight', under: 'steel', side: 'steelLight' });
  const front = { ...face, centre: spot(face, 0, 0, 9) };
  chevrons(b, { ...front, centre: spot(front, 0, -4) }, 3, 8, 6, 3.6, 'hazard');
  rivets(b, front, cornersOf(26, 42), 2.4);
  patch(b, front, [0, -18], [18, 3], gearPaint('glow'), 0.8);
});

const hardlight = onForearm((b, face) => {
  strut(b, face, 5);
  board(b, face, [[-15, 8], [-15, -10], [0, -28], [15, -10], [15, 8], [0, 26]], 4, 5, 2, BRIGHT);
  board(b, face, [[-9, 6], [-9, -7], [0, -18], [9, -7], [9, 6], [0, 16]], 8.6, 2, 1, FRAME);
  disc(b, face, 5, 8, gearPaint('glow'), 11.2);
  for (const side of [1, -1]) patch(b, face, [side * 12, -1], [1.8, 14], gearPaint('glow'), 9.6);
});

const bladed = onForearm((b, face) => {
  strut(b, face, 5);
  board(b, face, [[-13, 16], [-11, -12], [0, -40], [11, -12], [13, 16], [0, 28]], 4, 5, 2, BRIGHT);
  board(b, face, [[-3, 18], [-3, -14], [0, -30], [3, -14], [3, 18]], 8.6, 3, 1, METAL);
  for (const side of [1, -1]) {
    fin(b, [spot(face, side * 10, 14, 6), spot(face, side * 10, -4, 6), spot(face, side * 23, 25, 8), spot(face, side * 16, 32, 8)], 2.4, SHELL, 'glow');
    patch(b, face, [side * 7, 0], [1.8, 20], gearPaint('glow'), 9.6);
  }
});

const demonFace = onForearm((b, face) => {
  strut(b, face, 5);
  board(b, face, [[-18, 14], [-16, -10], [-7, -26], [7, -26], [16, -10], [18, 14], [8, 22], [-8, 22]], 4, 6, 2.4, SHELL);
  for (const side of [1, -1]) {
    plate(b, { outline: [[2, 2], [11, 8], [12, 3], [4, -2]].map(([x, y]) => spot(face, side * x!, y!, 9.6)), lift: [1.6, 0, 0] }, { face: gearPaint('glow'), side: gearPaint('glow') });
    horn(b, [spot(face, side * 10, 18, 7), spot(face, side * 20, 28, 10), spot(face, side * 20, 42, 12), spot(face, side * 13, 50, 12)], 4, ['gold', 'goldLight']);
    for (const x of [4, 10]) spike(b, spot(face, side * x, -10, 9), spot(face, side * x, -20 + x * 0.4, 14), 2, ['bone', 'bone']);
  }
  board(b, face, [[-13, -7], [13, -7], [9, -19], [-9, -19]], 9.4, 1.4, 0.4, { face: 'graphiteDeep', top: 'dark', under: 'dark', side: 'dark' });
  board(b, face, [[-2.4, 0], [2.4, 0], [3.4, -6], [-3.4, -6]], 9.4, 4, 1.2, BRIGHT);
});

const prismWall = onForearm((b, face) => {
  strut(b, face, 6);
  hoop(b, { ...face, centre: spot(face, 0, 0, 5) }, [15, 19], 3.4, 10, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  board(b, face, [[-8, 0], [0, -12], [8, 0], [0, 12]], 5, 8, 5, { face: 'glowLight', top: 'glowLight', under: 'glowDeep', side: 'glow' });
  for (let step = 0; step < 10; step++) {
    const turn = (step / 10) * Math.PI * 2 + Math.PI / 2;
    const [x, y, long] = [Math.cos(turn), Math.sin(turn), step % 5 === 0 ? 44 : step % 2 ? 34 : 29];
    shard(b, spot(face, x * 16, y * 16, 6.6), spot(face, x * long, y * long, 6.6), 4, step % 2 ? CRYSTAL : SOLID_CRYSTAL);
  }
});

const tapedPhone = onForearm((b, face) => {
  const [px, py, pz] = face.centre;
  block(b, [px - 0.4, py - 9, pz - 6.5], [px + 3, py + 11, pz + 6.5], 0.8, { face: 'graphiteDeep', top: 'steelLight', under: 'steel', side: 'steelLight' });
  const phone = { ...face, centre: spot(face, 0, 1, 3) };
  patch(b, phone, [0, 2], [9, 11], gearPaint('glowDeep'), 0.5);
  for (const [x, y, wide] of [[0, 5, 6], [-1, 1.6, 4]] as const) patch(b, phone, [x, y], [wide, 1.2], gearPaint('glow', { priority: 2 }), 0.9);
  patch(b, phone, [0, -7], [11, 3.4], gearPaint('strap', { priority: 2 }), 0.9);
  pipe(b, [spot(face, -4, 11, 2), spot(face, -6, 19, 3), spot(face, 2, 25, 4), spot(face, 6, 18, 3), spot(face, 0, 11, 2)], { radius: 0.9, sides: 4, paint: gearPaint('steelLight') });
});

const wristDeck = onForearm((b, face) => {
  const deck = mount(b, face, [0, 0], [15, 22], 5, 2, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
  patch(b, deck, [0, 2], [11, 12], gearPaint('graphiteDeep'), 0.5);
  hoop(b, { ...deck, centre: spot(deck, 0, 2, 0.6) }, [2.6, 4], 0.4, 8, { face: gearPaint('glow') });
  patch(b, deck, [0, -7.6], [9, 2], gearPaint('main'), 0.6);
  block(b, spot(face, -4, 12, 1), spot(face, 4, 16, 5), 0.6, SHELL);
});

const rangefinder = onForearm((b, face) => {
  mount(b, face, [0, 0], [14, 22], 5, 1.4, FRAME);
  for (const [y, radius] of [[5, 4.4], [-5, 3.4]] as const) barrel(b, spot(face, 6, y, 7), spot(face, -13, y, 7), turned([[0, radius * 0.8, 'graphiteLight'], [0.2, radius, 'main'], [0.8, radius, 'light'], [1, radius * 1.1, 'graphiteLight']]), { sides: 7, start: gearPaint('graphiteDeep'), end: gearPaint('glow'), flat: true });
  patch(b, face, [0, -10], [8, 1.4], gearPaint('hazard'), 5.6);
});

const finSight = onForearm((b, face) => {
  mount(b, face, [0, 0], [12, 24], 4.6, 1.6, BRIGHT);
  barrel(b, spot(face, 7, 2, 8), spot(face, -16, 2, 8), turned([[0, 3.4, 'graphiteLight'], [0.3, 5, 'main'], [0.8, 5, 'light'], [1, 3.4, 'light']]), { sides: 6, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
  for (const side of [1, -1]) fin(b, [spot(face, 2, 2, 9), spot(face, -7, 2, 9), spot(face, 4, 2 + side * 21, 14), spot(face, 12, 2 + side * 17, 13)], 1.8, PALE, 'glow');
});

const seekerEye = onForearm((b, face) => {
  mount(b, face, [0, 0], [13, 20], 4.4, 1.4, SHELL);
  const eye = spot(face, 0, 20, 14);
  barrel(b, [eye[0], eye[1], eye[2] - 8], [eye[0], eye[1], eye[2] + 9], turned([[0, 3, 'dark'], [0.3, 8, 'main'], [0.7, 8, 'light'], [1, 5, 'graphiteDeep']]), { sides: 8, start: gearPaint('dark'), end: gearPaint('glow'), flat: true });
  for (let step = 0; step < 4; step++) {
    const turn = (step / 4 + 0.125) * Math.PI * 2;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    fin(b, [[eye[0] + x * 7, eye[1] + y * 7, eye[2] + 4], [eye[0] + x * 7, eye[1] + y * 7, eye[2] - 5], [eye[0] + x * 17, eye[1] + y * 17, eye[2] - 14], [eye[0] + x * 14, eye[1] + y * 14, eye[2] - 3]], 1.6, METAL, 'glow');
  }
  pipe(b, [spot(face, 0, 6, 4), spot(face, 0, 12, 9), spot(face, 0, 14, 13)], { radius: 1.4, sides: 4, paint: gearPaint('glow') });
});

const starCompass = onForearm((b, face) => {
  mount(b, face, [0, 0], [12, 18], 4, 1.6, GOLD);
  const hub = { ...face, centre: spot(face, 0, 6, 13) };
  hoop(b, hub, [13, 15.4], 1.8, 10, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
  hoop(b, panelAt(hub.centre, [0.4, 0.5, 0.75]), [17, 18.6], 1.4, 10, { face: gearPaint('glow'), back: gearPaint('glow'), outer: gearPaint('glowLight'), inner: gearPaint('glowDeep') });
  for (const [turn, long] of [[0, 21], [0.25, 11], [0.5, 14], [0.75, 11]] as const) shard(b, spot(hub, 0, 0), spot(hub, Math.sin(turn * Math.PI * 2) * long, Math.cos(turn * Math.PI * 2) * long), 3, turn === 0 ? CRYSTAL : SOLID_CRYSTAL);
});

type Hung = (b: ModelBuilder, at: (x: number, y: number, z: number) => Point) => void;

const HANG = 40;

const inOffhand = (build: Hung, chain: 'strap' | 'steelLight' | 'gold' = 'steelLight') => (b: ModelBuilder, body: Frame): void => {
  const [x, y, z] = gripOf(body);
  b.part(JOINT.handL, () => {
    const at = (dx: number, dy: number, dz: number): Point => [-x + dx, y - HANG + dy, z + dz];
    pipe(b, [[-x, y + 4, z + 6], [-x, y - 6, z + 7], at(0, 16, 2), at(0, 12, 0)], { radius: 1, sides: 4, paint: (segment) => gearPaint(segment % 2 ? 'graphiteLight' : chain) });
    build(b, at);
  });
};

const cage = (b: ModelBuilder, at: (x: number, y: number, z: number) => Point, radius: number, low: number, high: number, count: number, paint: Parameters<typeof gearPaint>[0]): void => {
  for (let step = 0; step < count; step++) {
    const turn = ((step + 0.5) / count) * Math.PI * 2;
    pipe(b, [at(Math.cos(turn) * radius * 0.7, low, Math.sin(turn) * radius * 0.7), at(Math.cos(turn) * radius, (low + high) / 2, Math.sin(turn) * radius), at(Math.cos(turn) * radius * 0.6, high, Math.sin(turn) * radius * 0.6)], { radius: 0.9, sides: 3, paint: gearPaint(paint) });
  }
};

const tinCenser = inOffhand((b, at) => {
  barrel(b, at(0, -14, 0), at(0, 11, 0), turned([[0, 7, 'steelLight'], [0.1, 7.4, 'main'], [0.36, 7.4, 'glow'], [0.44, 7.4, 'steelLight'], [0.6, 7.4, 'glow'], [0.68, 7.4, 'main'], [0.92, 7.4, 'steelLight'], [1, 6, 'steelLight']]), { sides: 8, start: gearPaint('steel'), end: gearPaint('steel'), flat: true });
  patch(b, panelAt(at(0, 2, 8), AHEAD), [0, 0], [9, 6], gearPaint('strap'), 0.4);
}, 'strap');

const capsule = inOffhand((b, at) => {
  barrel(b, at(0, -16, 0), at(0, 12, 0), turned([[0, 5, 'coat'], [0.14, 7.6, 'ink'], [0.28, 5.4, 'glow'], [0.72, 5.4, 'glowLight'], [0.74, 7.6, 'ink'], [0.9, 5, 'main'], [1, 3, 'main']]), { sides: 8, start: gearPaint('coatDeep'), end: gearPaint('steel'), flat: true });
  cage(b, at, 8, -9, 5, 4, 'steelLight');
});

const canister = inOffhand((b, at) => {
  barrel(b, at(0, -17, 0), at(0, 12, 0), turned([[0, 6, 'graphite'], [0.12, 8.4, 'main'], [0.24, 8.4, 'graphiteDeep'], [0.25, 5, 'glow'], [0.5, 6, 'glowLight'], [0.74, 5, 'graphiteDeep'], [0.75, 8.4, 'main'], [0.88, 6, 'graphiteLight'], [1, 3, 'graphiteLight']]), { sides: 8, start: gearPaint('graphiteDeep'), end: gearPaint('steel'), flat: true });
  cage(b, at, 9, -11, 5, 4, 'hazard');
});

const pearlClaw = inOffhand((b, at) => {
  barrel(b, at(0, -11, 0), at(0, 7, 0), turned([[0, 3, 'glowDeep'], [0.25, 8, 'glow'], [0.55, 9, 'glow'], [0.8, 7, 'glowLight'], [1, 2.4, 'glowLight']]), { sides: 8, start: gearPaint('glowDeep'), end: gearPaint('glowLight'), flat: true });
  for (let step = 0; step < 4; step++) {
    const turn = ((step + 0.5) / 4) * Math.PI * 2;
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    horn(b, [at(x * 2, 12, z * 2), at(x * 11, 7, z * 11), at(x * 12, -6, z * 12), at(x * 5, -17, z * 5)], 2.4, ['light', 'edge'], 4);
  }
});

const thornCenser = inOffhand((b, at) => {
  barrel(b, at(0, -13, 0), at(0, 12, 0), turned([[0, 3, 'gold'], [0.22, 8, 'main'], [0.4, 9, 'glow'], [0.56, 9, 'main'], [0.76, 7, 'goldLight'], [1, 2, 'goldLight']]), { sides: 7, start: gearPaint('gold'), end: gearPaint('goldLight'), flat: true });
  for (let step = 0; step < 6; step++) {
    const turn = (step / 6) * Math.PI * 2;
    spike(b, at(Math.cos(turn) * 7, -1, Math.sin(turn) * 7), at(Math.cos(turn) * 17, step % 2 ? 7 : -5, Math.sin(turn) * 17), 2.2, ['dark', 'edge']);
  }
  for (const x of [-4, 4]) plate(b, { outline: [at(x - 2.4, -12, 3), at(x + 2.4, -12, 3), at(x + 3, -28, 4), at(x - 1.8, -28, 4)], lift: [0, 0, 1] }, { face: gearPaint('ink'), side: gearPaint('bone') });
}, 'gold');

const captiveStar = inOffhand((b, at) => {
  for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const) shard(b, at(x * 2, -2 + y * 2, z * 2), at(x * 13, -2 + y * (y < 0 ? 26 : 13), z * 13), 4, y === 0 ? CRYSTAL : ['glowLight', 'glowLight', 'glow']);
  for (const [out, tone] of [[[0.5, 1, 0.2], 'gold'], [[-0.7, 0.6, 0.4], 'light']] as const) hoop(b, panelAt(at(0, -2, 0), out, [0, 0, 1]), [15, 17.4], 1.6, 9, { face: gearPaint(tone), back: gearPaint(tone), outer: gearPaint(tone === 'gold' ? 'goldLight' : 'edge'), inner: gearPaint(tone) });
}, 'gold');

export const ARM_SHIELDS: Tiered = { scrap: binLid, ferro: riotBuckler, plasteel: hardlight, duralloy: bladed, sinter: demonFace, vaultGlass: prismWall };
export const TARGETERS: Tiered = { scrap: tapedPhone, ferro: wristDeck, plasteel: rangefinder, duralloy: finSight, sinter: seekerEye, vaultGlass: starCompass };
export const RELIQUARIES: Tiered = { scrap: tinCenser, ferro: capsule, plasteel: canister, duralloy: pearlClaw, sinter: thornCenser, vaultGlass: captiveStar };
