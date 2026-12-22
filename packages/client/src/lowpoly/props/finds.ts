import type { WorldObjectModel } from '@containment/shared';
import type { ModelBuilder, Paint, Point } from '../builder.ts';
import { barrel, byFacing, curve, decal, disc, hoop, hull, louvres, panelAt, patch, pipe, ribbon, slab, slabLook, type Finish, type Outline, type Panel } from '../hardware.ts';
import {
  AMBER, BLUE, bolted, cable, chevronRow, CRIMSON, cuboid, DARK, east, ENAMEL, floor, glint, GREY, hatchTape, LIFT, lit, moulded, north, OBSIDIAN, of, pane, PLUM, ringAt, RUST, skin, slide, SOFT, south, STEEL, STONE, TEAL, turnedProfile, west, WOOD, type Hue, type Neon, type Pair,
} from '../scenery.ts';
import { fitted, mark, script } from '../signage.ts';
import { crown, lump, rock, spike, TUFT, type Tones } from './growth.ts';
import { blink, both, buzz, diceOf, flicker, prop, pump, slide as drift, spin, sway, type PropDesign } from './kit.ts';
import { beacon, paper, plate } from './parts.ts';
import { smear } from './sites.ts';

const SHARD: Finish = { face: of('shard'), top: of('shardLight'), under: of('shardDeep'), side: of('shardDeep') };
const RED: Tones = ['scarletLight', 'scarlet', 'scarletDeep'];
const SCRUB: Tones = ['moss', 'leaf', 'leafDeep'];

const word = (b: ModelBuilder, panel: Panel, text: string, wide: number, tall: number, paint: Paint): void => script(b, panel, text, { size: fitted(text, wide, tall), lift: LIFT }, paint);

const surveyLocker = prop((b, moving) => {
  cuboid(b, [0, 0, -0.14], [0.6, 0.08, 0.5], 0.02, GREY);
  slab(b, [-0.08, 0.08, -0.3], [0.08, 1.62, -0.16], 0, slabLook(STEEL));
  const face = bolted(b, south(0, 0.98, -0.16), [0, 0], [0.76, 0.92], 0.38, 0.04, BLUE);
  hatchTape(b, face, [0, 0.36], [0.64, 0.1]);
  mark(b, face, 'directorate', { x: -0.22, y: 0.19, size: 0.17, weight: 0.045, lift: LIFT }, of('ink'));
  const latch = bolted(b, face, [0.1, -0.16], [0.4, 0.4], 0.05, 0.02, DARK);
  for (let dot = 0; dot < 9; dot++) patch(b, latch, [-0.11 + (dot % 3) * 0.11, 0.11 - Math.floor(dot / 3) * 0.11], [0.06, 0.06], of('graphiteLight'), LIFT);
  ribbon(b, latch, [[-0.11, 0.11], [0, 0.11], [0, 0], [0.11, 0]], 0.03, lit('dimWarm'), { lift: LIFT * 2 });
  moving([0.21, 0.82, 0.27], blink(1.6), (part) => patch(part, south(0, 0, 0), [0, 0], [0.06, 0.06], lit('amber'), LIFT * 3));
});

const titheBox = prop((b) => {
  for (const x of [-0.32, 0.32]) slab(b, [x - 0.07, 0, -0.3], [x + 0.07, 0.08, 0.3], 0, slabLook(DARK));
  cuboid(b, [0, 0.08, 0], [0.86, 0.8, 0.66], 0.05, RUST);
  const door = bolted(b, south(0, 0.48, 0.33), [0, 0], [0.7, 0.64], 0.05, 0.03, { face: of('graphiteLight'), top: of('steel'), under: of('graphite'), side: of('rustDeep') });
  mark(b, door, 'directorate', { x: -0.17, y: 0.1, size: 0.2, weight: 0.05, lift: LIFT }, of('ochre'));
  word(b, slide(door, -0.17, -0.14), 'TITHE', 0.26, 0.09, of('ochre'));
  const dial = slide(door, 0.17, 0.02);
  hoop(b, dial, [0.07, 0.11], 0.04, 10, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
  for (const turn of [0.3, 1.87]) b.at({}, () => ribbon(b, slide(dial, 0, 0, 0.03), [[-Math.cos(turn) * 0.14, -Math.sin(turn) * 0.14], [Math.cos(turn) * 0.14, Math.sin(turn) * 0.14]], 0.028, of('steelLight'), { lift: LIFT, depth: 0.024 }));
  decal(b, door, [[-0.35, 0.32], [-0.31, 0.02], [-0.26, 0.2], [-0.18, 0.32]], of('rust'), LIFT);
  decal(b, door, [[0.35, -0.32], [0.24, -0.32], [0.3, -0.1]], of('rust'), LIFT);
  for (const y of [0.24, 0.72]) slab(b, [-0.4, y - 0.05, 0.32], [-0.34, y + 0.05, 0.4], 0, slabLook(STEEL));
});

const lockbox = prop((b, moving) => {
  slab(b, [-0.36, 0, -0.32], [0.36, 0.08, 0.32], 0, slabLook(DARK));
  cuboid(b, [0, 0.08, 0], [0.62, 0.9, 0.52], 0.05, PLUM);
  slab(b, [-0.34, 0.9, -0.29], [0.34, 1.0, 0.29], 0.02, slabLook({ face: of('ochre'), top: of('straw'), under: of('hazardDeep'), side: of('hazardDeep') }));
  const face = south(0, 0.5, 0.26);
  script(b, face, 'AC', { y: 0.27, size: 0.15, lift: LIFT }, of('ochre'));
  const pad = bolted(b, face, [0, -0.1], [0.36, 0.52], 0.05, 0.02, DARK);
  patch(b, pad, [0, 0.17], [0.28, 0.1], lit('dimPink'), LIFT);
  for (let key = 0; key < 12; key++) patch(b, pad, [-0.09 + (key % 3) * 0.09, 0.06 - Math.floor(key / 3) * 0.08], [0.06, 0.052], lit(key === 4 || key === 7 ? 'pink' : 'warm'), LIFT);
  moving([-0.08, 0.57, 0.31], blink(2.2), (part) => patch(part, south(0, 0, 0), [0, 0], [0.05, 0.06], lit('pink'), LIFT * 2));
});

const fallenLocker = (look: Finish, tilt: number, text: string, ink: Hue, neon: Neon | null): PropDesign => prop((b) => {
  const dice = diceOf(text.length * 13);
  b.at({ y: 0.03, z: -0.02, roll: tilt, pitch: -0.1 }, () => {
    slab(b, [-0.36, 0.06, -0.26], [0.36, 1.46, 0.2], 0.03, slabLook(look));
    const door = bolted(b, south(0, 0.78, 0.2), [0, 0], [0.62, 1.26], 0.05, 0.025, look);
    louvres(b, door, [0, 0.46], [0.36, 0.16], 3, of('graphiteDeep'), LIFT);
    patch(b, door, [0, 0.2], [0.52, 0.2], of('graphiteDeep'), LIFT);
    script(b, slide(door, 0, 0.2), text, { size: fitted(text, 0.44, 0.13), lift: LIFT * 2 }, of(ink));
    const lock = slide(door, 0.12, -0.14);
    hoop(b, lock, [0.07, 0.11], 0.05, 9, { face: of('steelLight'), outer: of('steel'), inner: of('graphite') });
    disc(b, lock, 0.04, 6, neon ? lit(neon) : of('steelLight'), LIFT);
    hatchTape(b, door, [0, -0.5], [0.54, 0.1]);
    for (const [x, y] of [[-0.26, 0.56], [0.26, 0.56], [-0.26, -0.38], [0.26, -0.38]] as const) disc(b, slide(door, x, y), 0.022, 5, of('steelLight'), LIFT);
  });
  for (const [x, z, size] of [[-0.3, 0.26, 0.16], [0.28, 0.24, 0.14], [0.36, -0.2, 0.14]] as const) rock(b, dice, [x, 0, z], [size, size * 0.8, size], STONE, 5);
});

const reliquary = prop((b, moving) => {
  hull(b, [ringAt(0, 0, 0, 0.42), ringAt(0, 0.16, 0, 0.44), ringAt(0, 0.44, 0, 0.3), ringAt(0, 0.52, 0, 0.34)], byFacing(OBSIDIAN), [null, lit('dimViolet')]);
  const seam = south(0, 0.3, 0.375);
  ribbon(b, seam, [[-0.16, 0.06], [-0.08, -0.04], [0, 0.06], [0.08, -0.04], [0.16, 0.06]], 0.026, lit('violet'), { lift: LIFT });
  moving([0, 0.6, 0], drift('y', 0.03, 1.1), (part) => {
    hull(part, [ringAt(0, 0, 0, 0.32), ringAt(0, 0.12, 0, 0.36), ringAt(0, 0.46, 0, 0.12)], byFacing(OBSIDIAN), [lit('violet'), lit('violet')]);
    for (const turn of [0, 1, 2, 3]) part.at({ yaw: (turn * Math.PI) / 2 }, () => ribbon(part, panelAt([0, 0.3, 0.245], [0, 0.576, 0.816]), [[0, -0.13], [0, 0.12]], 0.024, lit('violet'), { lift: LIFT }));
  });
  moving([0, 0.56, 0], blink(1.1, 0, -0.7), (part) => hull(part, [ringAt(0, -0.03, 0, 0.14), ringAt(0, 0.03, 0, 0.14)], () => lit('violet')));
});

const vaultDrawer = prop((b, moving) => {
  moulded(b, [[-0.5, 0], [0.5, 0], [0.5, 0.98], [0.3, 1.2], [-0.34, 1.12], [-0.5, 0.86]], -0.42, 0.06, 0.04, OBSIDIAN);
  for (const [x, y, wide] of [[-0.3, 0.94, 0.24], [0.32, 0.2, 0.22]] as const) patch(b, south(x, y, 0.06), [0, 0], [wide, 0.024], lit('dimViolet'), LIFT);
  const recess = south(0, 0.54, 0.06);
  plate(b, recess, [0, 0], [0.84, 0.52], 0.05, of('graphiteDeep'));
  const face = bolted(b, recess, [0, 0], [0.76, 0.44], 0.26, 0.03, STEEL);
  slab(b, [-0.24, 0.42, 0.34], [0.0, 0.47, 0.4], 0, slabLook(DARK));
  word(b, slide(face, -0.12, 0.08), 'V-07', 0.3, 0.12, of('graphiteDeep'));
  const lock = bolted(b, face, [0.22, 0], [0.22, 0.32], 0.05, 0.02, OBSIDIAN);
  moving([0.22, 0.56, 0.37], blink(0.9, 0, -0.6), (part) => {
    hoop(part, south(0, 0, 0), [0.04, 0.07], LIFT * 2, 8, { face: lit('violet') });
    patch(part, south(0, -0.1, 0), [0, 0], [0.02, 0.06], lit('violet'), LIFT * 2);
  });
  patch(b, lock, [0, 0.12], [0.1, 0.02], of('steelLight'), LIFT);
});

const roster = prop((b, moving) => {
  slab(b, [-0.48, 0, -0.48], [0.48, 0.05, 0.46], 0, slabLook(DARK));
  chevronRow(b, south(0, 0.025, 0.46), [0, 0], 6, [0.16, 0.05], of('hazard'));
  slab(b, [-0.32, 0.05, -0.42], [0.32, 1.44, 0.0], 0.025, slabLook(SOFT));
  for (let drawer = 0; drawer < 4; drawer++) {
    const open = drawer === 2 ? 0.24 : 0.03;
    const face = bolted(b, south(0, 0.24 + drawer * 0.34, 0), [0, 0], [0.58, 0.3], open, 0.015, SOFT);
    patch(b, face, [0, -0.06], [0.2, 0.045], of('steelLight'), 0.02);
    patch(b, face, [0, 0.06], [0.24, 0.07], of('cream'), LIFT);
  }
  for (const [z, lift, hue] of [[0.06, 0.05, 'cream'], [0.12, 0.07, 'straw'], [0.18, 0.09, 'ink']] as const) slab(b, [-0.22, 0.98, z - 0.012], [0.22, 1.05 + lift, z + 0.012], 0, of(hue));
  patch(b, south(0.12, 1.09, 0.192), [0, 0], [0.1, 0.07], of('graphite'), LIFT);
  word(b, south(0, 1.36, 0.012), 'KST-000', 0.4, 0.06, of('ink'));
  for (const x of [-0.45, 0.45]) {
    slab(b, [x - 0.03, 0.05, 0.36], [x + 0.03, 1.6, 0.42], 0, slabLook(DARK));
    glint(b, south(x, 0.82, 0.42), [0, 0], [0.024, 1.4], 'cyan');
  }
  slab(b, [-0.48, 1.6, 0.34], [0.48, 1.68, 0.44], 0, slabLook(DARK));
  moving([0, 0.82, 0.39], buzz(0.5), (part) => {
    for (const panel of [south(0, 0, 0), north(0, 0, 0)]) patch(part, panel, [0, 0], [0.84, 1.52], pane('tint', 0.2), 0);
    for (const y of [-0.5, 0.1, 0.6]) patch(part, south(0, y, 0), [0, 0], [0.84, 0.012], lit('dimCyan'), LIFT);
  });
});

const filmReel = prop((b, moving) => {
  hull(b, [ringAt(0, 0, 0, 0.34), ringAt(0, 0.08, 0, 0.3)], byFacing(DARK), [null, of('graphiteLight')]);
  slab(b, [-0.05, 0.08, -0.08], [0.05, 0.62, -0.02], 0, slabLook(STEEL));
  const strip: Outline = [[0.34, 0.56], [0.42, 0.24], [0.36, 0.05], [0.12, 0.03], [-0.1, 0.05], [-0.34, 0.03], [-0.46, 0.05]];
  ribbon(b, south(0, 0, 0.1), strip, 0.028, of('graphiteDeep'), { depth: 0.12, side: of('barkDeep') });
  for (const [x, y] of [[0.24, 0.036], [0.02, 0.036], [-0.22, 0.036]] as const) glint(b, floor(x, y + 0.016, 0.04), [0, 0], [0.1, 0.07], 'warm');
  moving([0, 0.62, 0], spin(1.7, 'z'), (part) => {
    for (const z of [-0.06, 0.06]) hoop(part, south(0, 0, z), [0.27, 0.36], 0.03, 12, { face: of('steelLight'), outer: of('steel'), inner: of('steel'), back: of('steelLight') });
    barrel(part, [0, 0, -0.06], [0, 0, 0.06], [[0, 0.25, of('graphiteDeep')], [1, 0.25, of('graphiteDeep')]], { sides: 12, start: of('graphite'), end: of('graphite') });
    for (const angle of [0, 2.09, 4.19]) for (const panel of [south(Math.cos(angle) * 0.16, Math.sin(angle) * 0.16, 0.06), north(Math.cos(angle) * 0.16, Math.sin(angle) * 0.16, -0.06)]) disc(part, panel, 0.07, 7, lit('amber'), LIFT);
    for (const panel of [south(0, 0, 0.06), north(0, 0, -0.06)]) disc(part, panel, 0.05, 6, of('ink'), LIFT);
  });
});

const casualtyLedger = prop((b) => {
  slab(b, [-0.46, 0, -0.36], [0.46, 0.08, 0.3], 0, slabLook(DARK));
  slab(b, [-0.48, 0.08, -0.38], [0.48, 0.74, 0.32], 0, slabLook(ENAMEL));
  for (const x of [-0.24, 0.24]) patch(b, south(x, 0.42, 0.32), [0, 0], [0.42, 0.56], of('enamelDeep'), LIFT);
  slab(b, [-0.5, 0.74, -0.42], [0.5, 0.82, 0.4], 0, slabLook(DARK));
  b.at({ x: 0.02, y: 0.82, z: 0.02, yaw: 0.14 }, () => {
    slab(b, [-0.36, 0, -0.25], [0.36, 0.04, 0.25], 0, slabLook(CRIMSON));
    for (const way of [-1, 1]) {
      slab(b, [way > 0 ? 0.01 : -0.33, 0.04, -0.22], [way > 0 ? 0.33 : -0.01, 0.11, 0.22], 0, { front: of('straw'), back: of('straw'), side: of('straw'), top: of('cream') });
      for (let line = 0; line < 7; line++) patch(b, floor(way * 0.17, 0.11, 0), [0, 0.16 - line * 0.052], [0.25, 0.016], of('graphite'), LIFT);
    }
    slab(b, [-0.37, 0.0, -0.05], [-0.33, 0.13, 0.05], 0, slabLook(STEEL));
  });
  cable(b, [-0.34, 0.9, 0.02], [-0.44, 0.5, 0.36], 0.12, 0.022, of('steelLight'), 5);
  slab(b, [-0.49, 0.44, 0.31], [-0.39, 0.54, 0.38], 0, slabLook(STEEL));
  glint(b, south(-0.44, 0.49, 0.38), [0, 0], [0.03, 0.03], 'red');
});

const glassCradle = prop((b, moving) => {
  const dice = diceOf(9);
  hull(b, lump(dice, [0, 0, 0], [0.44, 0.24, 0.44], 8, [[0, 1], [0.6, 0.8], [1, 0.5]], 0.1), byFacing(SHARD), [null, lit('dimWarm')]);
  for (let rib = 0; rib < 7; rib++) {
    const turn = (rib / 7) * Math.PI * 2 + 0.2;
    const tall = 0.86 + (rib % 3) * 0.2;
    b.at({ yaw: turn }, () => moulded(b, [[0.18, 0.1], [0.34, 0.08], [0.5, 0.44], [0.48, tall], [0.42, tall - 0.24], [0.38, 0.5]], -0.05, 0.05, 0, SHARD, [of('shardDeep'), of('shardLight')]));
  }
  moving([0, 0.26, 0], both(drift('y', 0.02, 0.9), blink(0.7, 0, -0.95)), (part) => disc(part, floor(0, 0, 0), 0.2, 9, lit('warm'), LIFT));
  for (const [index, x, z] of [[0, 0.1, 0.04], [1, -0.1, -0.06], [2, 0.02, 0.12]] as const) moving([x, 0.5 + index * 0.14, z], both(drift('y', 0.08, 0.8, index * 2), spin(0.6)), (part) => hull(part, [ringAt(0, -0.03, 0, 0.004), ringAt(0, 0, 0, 0.03), ringAt(0, 0.03, 0, 0.004)], () => lit('warm')));
});

const nullConsole = prop((b, moving) => {
  const dice = diceOf(15);
  rock(b, dice, [0, 0, -0.06], [0.52, 0.66, 0.42], OBSIDIAN, 7);
  spike(b, dice, [-0.36, 0, -0.26], 0.13, 1.5, [-0.08, -0.04], () => of('obsidianLight'));
  spike(b, dice, [0.38, 0, -0.22], 0.12, 1.16, [0.1, -0.04], () => of('obsidianLight'));
  slab(b, [-0.4, 0.62, -0.24], [0.4, 0.72, 0.34], 0.02, slabLook(ENAMEL));
  const keys = floor(0, 0.72, 0.2);
  for (let key = 0; key < 14; key++) patch(b, keys, [-0.27 + (key % 7) * 0.09, 0.05 - Math.floor(key / 7) * 0.09], [0.066, 0.06], of(key === 9 ? 'crimson' : 'graphite'), LIFT);
  b.at({ y: 0.72, z: -0.08, pitch: -0.14 }, () => {
    slab(b, [-0.4, 0, -0.08], [0.4, 0.62, 0.02], 0.025, slabLook(ENAMEL));
    const glass = south(0, 0.33, 0.02);
    patch(b, glass, [0, 0], [0.7, 0.5], of('glass'), LIFT);
    word(b, slide(glass, 0, 0.17, LIFT), 'BREACHES', 0.58, 0.09, lit('red'));
    for (let row = 0; row < 6; row++) for (const x of [-0.17, 0.17]) patch(b, glass, [x, 0.07 - row * 0.05], [0.2 + ((row * 7) % 5) * 0.02, 0.018], lit(row === 3 && x > 0 ? 'red' : 'dimPink'), LIFT * 2);
  });
  moving([0.3, 1.36, -0.14], blink(1.3), (part) => beacon(part, [0, 0, 0], 'red', 0.03));
});

const sealedDoor = prop((b, moving) => {
  slab(b, [-1, 0, -0.42], [1, 0.1, 0.42], 0.03, slabLook(GREY));
  for (const x of [-0.82, 0.82]) slab(b, [x - 0.17, 0.1, -0.3], [x + 0.17, 2.94, 0.3], 0.04, slabLook(DARK));
  slab(b, [-1, 2.62, -0.32], [1, 3.06, 0.32], 0.05, slabLook(SOFT));
  slab(b, [-0.65, 0.1, -0.1], [0.65, 2.62, 0.1], 0, slabLook(STEEL));
  for (const [panel, frame] of [[south(0, 1.34, 0.1), south(0, 2.84, 0.32)], [north(0, 1.34, -0.1), north(0, 2.84, -0.32)]] as const) {
    const leaf = bolted(b, panel, [0, 0], [1.16, 2.34], 0.08, 0.04, SOFT);
    for (const y of [-0.8, 0.8]) patch(b, leaf, [0, y], [0.96, 0.05], of('graphiteDeep'), LIFT);
    for (const way of [1, -1]) {
      ribbon(b, leaf, [[-0.52 * way, -0.86], [0.52 * way, 0.86]], 0.16, of('hazard'), { lift: LIFT * (way > 0 ? 2 : 3) });
      for (const share of [-0.74, -0.44, 0.44, 0.74]) ribbon(b, slide(leaf, 0.52 * way * share, 0.86 * share), [[-0.05, 0.03 * way], [0.05, -0.03 * way]], 0.05, of('graphiteDeep'), { lift: LIFT * 4 });
    }
    const seal = bolted(b, leaf, [0, 0], [0.42, 0.42], 0.05, 0.02, ENAMEL);
    mark(b, seal, 'directorate', { size: 0.24, weight: 0.055, lift: LIFT }, of('crimson'));
    plate(b, frame, [0, 0], [1.1, 0.26], 0.05, of('glass'));
    word(b, slide(frame, 0, 0, LIFT), 'SEALED', 0.8, 0.17, lit('red'));
  }
  for (const x of [-0.82, 0.82]) for (const z of [0.3, -0.3]) glint(b, z > 0 ? south(x, 1.5, z) : north(x, 1.5, z), [0, 0], [0.05, 1.7], 'red');
  moving([0, 3.06, 0], blink(1.1, 0, -0.5), (part) => beacon(part, [0, 0, 0], 'red', 0.09));
});

const cableDrum = prop((b) => {
  const wound: readonly (readonly [number, Hue])[] = [[-0.2, 'graphite'], [-0.1, 'rubber'], [0, 'graphite'], [0.1, 'rubber'], [0.2, 'graphite']];
  barrel(b, [-0.26, 0.44, 0], [0.26, 0.44, 0], wound.flatMap(([x, hue]) => [[(x + 0.212) / 0.52, 0.29, of(hue)], [(x + 0.308) / 0.52, 0.31, of(hue)]] as const), { sides: 10, flat: true });
  for (const x of [-0.3, 0.3]) {
    barrel(b, [x - 0.04, 0.44, 0], [x + 0.04, 0.44, 0], [[0, 0.44, of('hazardDeep')], [1, 0.44, of('hazardDeep')]], { sides: 12, start: of('hazard'), end: of('hazard'), flat: true });
    const panel = x > 0 ? east(x + 0.04, 0.44, 0) : west(x - 0.04, 0.44, 0);
    disc(b, panel, 0.09, 8, of('graphiteDeep'), LIFT);
    for (const angle of [0.4, 1.97, 3.54, 5.11]) ribbon(b, panel, [[Math.cos(angle) * 0.14, Math.sin(angle) * 0.14], [Math.cos(angle) * 0.36, Math.sin(angle) * 0.36]], 0.05, of('hazardDeep'), { lift: LIFT });
  }
  pipe(b, curve([[0.06, 0.66, 0.18], [0.08, 0.36, 0.36], [0.02, 0.04, 0.42], [-0.2, 0.03, 0.46], [-0.36, 0.03, 0.34]], 2), { radius: 0.035, sides: 5, paint: of('rubber'), caps: of('ochre') });
  for (const z of [-0.3, 0.3]) b.at({ z, x: 0.3, pitch: z > 0 ? 0.3 : -0.3 }, () => slab(b, [-0.1, 0, -0.05], [0.1, 0.1, 0.05], 0, slabLook(DARK)));
});

const crusherHousing = prop((b) => {
  slab(b, [-0.46, 0, -0.3], [0.46, 0.1, 0.3], 0, slabLook(DARK));
  const [half, wall] = [0.24, { face: of('rustLight'), outer: of('rust'), inner: of('graphiteDeep'), back: of('rustDeep') }];
  const rim = south(-0.04, 0.5, -half);
  hoop(b, rim, [0.26, 0.42], half * 2, 12, wall, [0.02, 0.44]);
  b.at({ x: 0.08, y: -0.02, roll: -0.16 }, () => hoop(b, south(0, 0.5, -half), [0.26, 0.42], half * 2, 12, wall, [0.5, 0.95]));
  for (const [x, y] of [[-0.4, 0.62], [-0.2, 0.84], [0.12, 0.84], [0.28, 0.18], [-0.3, 0.22]] as const) disc(b, south(x, y, half), 0.026, 5, of('steelLight'), LIFT * 2);
  barrel(b, [0.0, 0.46, -0.34], [0.0, 0.46, 0.34], [[0, 0.07, of('steelLight')], [0.16, 0.07, of('steelLight')], [0.161, 0.16, of('steel')], [0.84, 0.16, of('steel')], [0.841, 0.07, of('steelLight')], [1, 0.07, of('steelLight')]], { sides: 8, start: of('steel'), end: of('graphiteDeep'), flat: true });
  for (let tooth = 0; tooth < 6; tooth++) b.at({ y: 0.46, roll: (tooth / 6) * Math.PI * 2 }, () => slab(b, [-0.04, 0.14, -0.18], [0.04, 0.24, 0.18], 0, slabLook(STEEL)));
  hatchTape(b, south(0, 0.05, 0.3), [0, 0], [0.86, 0.08]);
});

const hullPlate = prop((b, moving) => {
  b.at({ x: 0.06, z: -0.16, pitch: -0.36, yaw: 0.12 }, () => {
    moulded(b, [[-0.46, 0], [0.38, 0], [0.42, 0.7], [0.2, 1.12], [-0.08, 0.98], [-0.42, 1.2]], -0.05, 0.03, 0.015, TEAL);
    const face = south(0, 0, 0.03);
    for (const [x, y] of [[-0.36, 0.1], [-0.12, 0.1], [0.12, 0.1], [0.32, 0.1], [0.34, 0.4], [0.34, 0.64], [-0.36, 0.4], [-0.36, 0.74], [-0.36, 1.0]] as const) disc(b, slide(face, x, y), 0.03, 6, of('tealLight'), LIFT);
    script(b, slide(face, -0.02, 0.52), 'M7', { size: 0.26, weight: 0.06, lift: LIFT }, of('ink'));
    decal(b, face, [[-0.42, 1.2], [-0.4, 0.9], [-0.28, 1.02], [-0.2, 0.86], [-0.08, 0.98]], of('rust'), LIFT);
    ribbon(b, face, [[0.42, 0.7], [0.2, 1.12], [-0.08, 0.98]], 0.026, lit('dimWarm'), { lift: LIFT * 2 });
  });
  b.at({ x: -0.14, z: 0.24, pitch: -0.9, yaw: 0.6 }, () => slab(b, [-0.26, 0, -0.03], [0.24, 0.42, 0.03], 0, slabLook(RUST)));
  b.at({ x: 0.3, z: 0.32, yaw: -0.3 }, () => {
    barrel(b, [0, 0, 0], [0, 0.26, 0], [[0, 0.07, of('crimson')], [0.8, 0.07, of('crimson')], [1, 0.03, of('steelLight')]], { sides: 7, end: of('steelLight') });
    cable(b, [0, 0.26, 0], [-0.24, 0.06, -0.12], 0.04, 0.014, of('rubber'), 4);
  });
  moving([0.16, 1.0, -0.42], blink(5, 0, 0.3), (part) => hull(part, [ringAt(0, -0.02, 0, 0.004), ringAt(0, 0, 0, 0.024), ringAt(0, 0.02, 0, 0.004)], () => lit('warm')));
});

const rivetSeam = prop((b, moving) => {
  slab(b, [-0.5, 0, -0.1], [0.06, 1.12, 0], 0.01, slabLook(BLUE));
  slab(b, [-0.06, 0.06, 0], [0.5, 1.0, 0.08], 0.01, slabLook(RUST));
  for (const [panel, way] of [[south(0, 0, 0.08), 1], [north(0, 0, -0.1), -1]] as const) for (let row = 0; row < 7; row++) disc(b, slide(panel, 0, 0.14 + row * 0.13), 0.032, 6, of(way > 0 ? 'rustLight' : 'blueLight'), LIFT);
  for (const [x, y] of [[0.42, 0.14], [0.42, 0.5], [0.42, 0.88]] as const) disc(b, south(x, y, 0.08), 0.026, 5, of('rustLight'), LIFT);
  for (const [x, y] of [[-0.42, 0.14], [-0.42, 0.56], [-0.42, 1.0]] as const) disc(b, south(x, y, 0), 0.026, 5, of('blueLight'), LIFT);
  for (const x of [-0.3, 0.3]) {
    pipe(b, [[x, 0.76, -0.08], [x, 0.03, -0.44]], { radius: 0.035, sides: 4, paint: of('steelLight') });
    slab(b, [x - 0.08, 0, -0.48], [x + 0.08, 0.05, -0.38], 0, slabLook(DARK));
  }
  decal(b, floor(0, 0, 0.26), [[-0.2, -0.08], [0.04, -0.12], [0.22, -0.02], [0.16, 0.1], [-0.12, 0.12]], of('teal'), LIFT);
  moving([0, 0.52, 0.12], pump('y', -0.4, 1.2), (part) => hull(part, [ringAt(0, -0.02, 0, 0.02), ringAt(0, 0.05, 0, 0.004)], () => of('shardLight'), [of('shardLight'), null]));
});

const cellSalvage = prop((b, moving) => {
  b.at({ x: -0.08, z: -0.16, pitch: -0.5, yaw: 0.16 }, () => {
    slab(b, [-0.36, 0, -0.04], [0.36, 0.78, 0.04], 0.02, slabLook(ENAMEL));
    hatchTape(b, south(0, 0.68, 0.04), [0, 0], [0.62, 0.1]);
    script(b, south(-0.06, 0.4, 0.04), 'C-', { size: 0.22, weight: 0.05, lift: LIFT }, of('graphite'));
    decal(b, south(0, 0, 0.04), [[0.36, 0.2], [0.36, 0.56], [0.2, 0.4], [0.26, 0.3]], of('graphiteDeep'), LIFT);
  });
  b.at({ x: 0.2, y: 0.02, z: 0.2, yaw: -0.5, roll: 0.1 }, () => {
    slab(b, [-0.24, 0, -0.18], [0.24, 0.12, 0.18], 0.02, slabLook(DARK));
    patch(b, floor(0, 0.12, 0), [0, 0], [0.34, 0.22], of('steel'), LIFT);
    for (const x of [-0.1, 0, 0.1]) patch(b, floor(x, 0.12, 0), [0, 0], [0.05, 0.14], of('hazard'), LIFT * 2);
  });
  b.at({ x: -0.28, y: 0.02, z: 0.22, yaw: 0.7, pitch: -1.2 }, () => slab(b, [-0.16, 0, -0.025], [0.18, 0.34, 0.025], 0, slabLook(ENAMEL)));
  for (const [x, hue] of [[0.02, 'crimson'], [0.08, 'hazard'], [-0.04, 'tealLight']] as const) pipe(b, curve([[x, 0.34, -0.12], [x + 0.06, 0.38, 0.12], [x + 0.02, 0.1, 0.28], [x - 0.08, 0.03, 0.4]], 2), { radius: 0.014, sides: 3, paint: of(hue), caps: of('ochre') });
  moving([0.3, 0.4, -0.12], flicker(1.6), (part) => part.at({ roll: 0.8, yaw: 0.3 }, () => slab(part, [-0.26, -0.03, -0.03], [0.26, 0.03, 0.03], 0, { front: lit('cyan'), top: lit('cyan'), back: of('steel'), side: of('graphiteDeep'), bottom: of('steel') })));
});

const sprungDoor = prop((b) => {
  slab(b, [-0.46, 0, -0.32], [0.46, 0.08, -0.12], 0, slabLook(DARK));
  for (const x of [-0.43, 0.43]) slab(b, [x - 0.05, 0.08, -0.29], [x + 0.05, 1.5, -0.17], 0, slabLook(STEEL));
  slab(b, [-0.48, 1.5, -0.3], [0.48, 1.64, -0.16], 0, slabLook(AMBER));
  const wing = (height: number): void => {
    for (const x of [-0.35, 0.35]) slab(b, [x - 0.045, 0, -0.035], [x + 0.045, height, 0.035], 0, slabLook(STEEL));
    for (const x of [-0.21, -0.07, 0.07, 0.21]) slab(b, [x - 0.022, 0, -0.02], [x + 0.022, height, 0.02], 0, { front: of('steelLight'), back: of('steelLight'), side: of('steel') });
  };
  b.at({ y: 0.1, z: -0.12, pitch: 0.1, roll: 0.04 }, () => {
    slab(b, [-0.39, 0, -0.045], [0.39, 0.16, 0.045], 0, slabLook(SOFT));
    hatchTape(b, south(0, 0.08, 0.045), [0, 0], [0.7, 0.1]);
    wing(0.74);
    slab(b, [-0.39, 0.7, -0.045], [0.39, 0.78, 0.045], 0, { front: lit('orange'), back: lit('orange'), side: of('steel'), top: lit('orange'), bottom: of('steel') });
    b.at({ y: 0.74, pitch: 0.72 }, () => {
      wing(0.56);
      slab(b, [-0.39, 0.52, -0.045], [0.39, 0.62, 0.045], 0, slabLook(SOFT));
    });
  });
  for (const y of [0.32, 1.12]) slab(b, [-0.5, y, -0.18], [-0.38, y + 0.12, -0.06], 0, slabLook(RUST));
  b.at({ x: 0.26, z: 0.34, yaw: 0.5 }, () => cuboid(b, [0, 0, 0], [0.2, 0.08, 0.14], 0, STEEL));
});

const vaultResidue = prop((b, moving, variant) => {
  const dice = diceOf(variant * 17 + 4);
  const splash = (reach: number): Outline => Array.from({ length: 10 }, (_, index): Pair => {
    const [angle, far] = [(index / 10) * Math.PI * 2, reach * dice(0.72, 1.08)];
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });
  decal(b, floor(0, 0, 0), splash(0.46), of('graphiteDeep'), LIFT);
  for (const [x, z, size] of [[0, 0, 0.28], [0.26, 0.16, 0.16], [-0.26, 0.12, 0.17], [-0.12, -0.26, 0.15], [0.2, -0.22, 0.13]] as const) rock(b, dice, [x, 0, z], [size, size * 0.62, size], OBSIDIAN, 6);
  for (const [x, z, tall] of [[-0.06, -0.04, 0.46], [0.12, 0.06, 0.34], [-0.2, 0.18, 0.26]] as const) spike(b, dice, [x, 0.06, z], 0.07, tall, [dice(-0.1, 0.1), dice(-0.1, 0.1)], (facing) => of(facing[0] > 0.2 ? 'obsidianLight' : facing[2] > 0.4 ? 'shard' : 'obsidian'));
  moving([0.02, 0.19, 0.2], blink(0.8, 0, -0.4), (part) => patch(part, panelAt([0, 0, 0], [0, 0.8, 0.6]), [0, 0], [0.12, 0.03], lit('cold'), LIFT));
});

const magpieNest = prop((b, moving) => {
  const dice = diceOf(23);
  const twig: readonly Hue[] = ['bark', 'barkDeep', 'steelLight', 'bark', 'rubber', 'bone'];
  hull(b, lump(dice, [0, 0, 0], [0.42, 0.16, 0.4], 9, [[0, 0.8], [1, 1]], 0.08), byFacing(WOOD), [null, of('barkDeep')]);
  for (let index = 0; index < 26; index++) {
    const angle = (index / 26) * Math.PI * 2;
    const [y, spread, reach] = [0.08 + (index % 4) * 0.07, dice(0.36, 0.6), 0.34 + (index % 3) * 0.05];
    const end = (turn: number, lift: number): Point => [Math.cos(turn) * reach, y + lift, Math.sin(turn) * reach];
    pipe(b, [end(angle - spread, dice(-0.03, 0.05)), end(angle + spread, dice(0, 0.12))], { radius: 0.024, sides: 3, paint: of(twig[index % twig.length]!) });
  }
  for (const [x, z, turn, hue] of [[0.12, 0.08, 0.4, 'leafLight'], [-0.14, 0.12, -0.7, 'hazard'], [0.02, -0.14, 1.6, 'tealLight'], [-0.18, -0.06, 2.4, 'rose']] as const) b.at({ x, y: 0.18, z, yaw: turn, pitch: 0.24 }, () => {
    slab(b, [-0.08, 0, -0.1], [0.08, 0.02, 0.1], 0, { top: of(hue), side: of('cream'), front: of('cream'), back: of('cream') });
    patch(b, floor(0, 0.02, 0), [0, -0.02], [0.08, 0.07], of('cream'), LIFT);
  });
  for (const [x, z] of [[0.06, -0.02], [-0.06, 0.03]] as const) hull(b, [ringAt(x, 0.16, z, 0.04), ringAt(x, 0.22, z, 0.06), ringAt(x, 0.3, z, 0.02)], byFacing({ face: of('shardLight'), top: of('ink'), under: of('shard'), side: of('shard') }), [null, of('ink')]);
  moving([0.36, 0.34, 0.18], sway('z', 0.08, 1.2), (part) => {
    const cloth: Outline = [[-0.02, 0.02], [-0.02, -0.26], [0.1, -0.3], [0.2, -0.22], [0.18, 0.0]];
    decal(part, south(0, 0, 0), cloth, of('ink'), 0);
    decal(part, north(0, 0, 0), cloth.map(([x, y]): Pair => [-x, y]).reverse(), of('enamelDeep'), 0);
    patch(part, south(0.08, -0.1, 0), [0, 0], [0.16, 0.03], of('crimson'), LIFT);
  });
});

const grainBin = prop((b) => {
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) pipe(b, [[x * 0.38, 0, z * 0.34], [x * 0.32, 0.64, z * 0.28]], { radius: 0.035, sides: 4, paint: of('steel'), caps: of('graphite') });
  hull(b, [ringAt(0, 0.24, 0, 0.12), ringAt(0, 0.54, 0, 0.42, 0.14, 0.88), ringAt(0, 1.24, 0, 0.42, 0.14, 0.88), ringAt(0, 1.42, 0, 0.2, 0.08, 0.88)], (facing, band) => (band === 0 ? of('graphiteLight') : facing[1] > 0.45 ? of('leafLight') : of('cream')), [of('graphiteDeep'), of('leaf')]);
  for (const panel of [south(0, 0.98, 0.37), north(0, 0.98, -0.37)]) {
    patch(b, panel, [0, 0], [0.56, 0.3], of('leaf'), LIFT);
    word(b, slide(panel, 0, 0, LIFT), 'CO-OP', 0.44, 0.14, of('cream'));
  }
  const door = bolted(b, south(0, 0.66, 0.37), [0, 0], [0.26, 0.2], 0.03, 0.01, STEEL);
  patch(b, door, [0, 0], [0.12, 0.03], of('graphiteDeep'), LIFT);
  slab(b, [-0.09, 0.14, -0.08], [0.09, 0.26, 0.08], 0, slabLook(STEEL));
  crown(b, diceOf(4), [0.02, 0.02, 0.04], [0.16, 0.06, 0.14], ['straw', 'straw', 'strawDeep'], 6, TUFT);
  slab(b, [0.33, 0.24, 0.14], [0.36, 1.3, 0.17], 0, of('steelLight'));
});

const courierDrop = prop((b, moving) => {
  cuboid(b, [0, 0, 0], [0.5, 0.08, 0.42], 0.02, DARK);
  slab(b, [-0.05, 0.08, -0.05], [0.05, 0.58, 0.05], 0, slabLook(STEEL));
  turnedProfile(b, [[-0.2, 0.56], [0.2, 0.56], [0.2, 1.16], [0.1, 1.3], [-0.2, 1.24]], -0.28, 0.28, 0.02, PLUM);
  const face = south(0, 0.88, 0.2);
  patch(b, face, [0, 0.18], [0.42, 0.09], of('graphiteDeep'), LIFT);
  glint(b, face, [0, 0.11], [0.42, 0.02], 'lime');
  mark(b, slide(face, 0, 0.0), 'arrow', { size: 0.13, weight: 0.034, lift: LIFT }, lit('lime'));
  word(b, slide(face, 0, -0.18), 'DROP', 0.38, 0.12, of('ink'));
  paper(b, west(-0.28, 0.9, 0.0), [0, 0], [0.18, 0.24], 3);
  moving([0.2, 1.22, 0.02], blink(2.4, 0, 0.2), (part) => beacon(part, [0, 0, 0], 'lime', 0.03));
  b.at({ x: 0.3, z: 0.24, yaw: 0.4 }, () => cuboid(b, [0, 0, 0], [0.2, 0.14, 0.16], 0, { face: of('strawDeep'), top: of('straw'), under: of('strawDeep'), side: of('strawDeep') }));
});

const salvageCage = prop((b) => {
  slab(b, [-0.46, 0, -0.38], [0.46, 0.09, 0.38], 0, slabLook(RUST));
  cuboid(b, [-0.16, 0.09, -0.06], [0.34, 0.3, 0.34], 0, BLUE);
  cuboid(b, [0.2, 0.09, 0.02], [0.26, 0.2, 0.3], 0, AMBER);
  barrel(b, [0.18, 0.36, -0.2], [0.18, 0.36, 0.16], [[0, 0.09, of('steelLight')], [1, 0.09, of('steel')]], { sides: 7, start: of('steelLight'), end: of('graphiteDeep') });
  for (const y of [0.4, 0.78]) for (const z of [-0.36, 0.36]) slab(b, [-0.45, y - 0.025, z - 0.015], [0.45, y + 0.025, z + 0.015], 0, of('steel'));
  for (const y of [0.4, 0.78]) for (const x of [-0.44, 0.44]) slab(b, [x - 0.015, y - 0.025, -0.36], [x + 0.015, y + 0.025, 0.36], 0, of('steel'));
  for (const x of [-0.44, -0.22, 0, 0.22, 0.44]) for (const z of [-0.36, 0.36]) slab(b, [x - 0.02, 0.09, z - 0.02], [x + 0.02, 0.84, z + 0.02], 0, of('steelLight'));
  for (const z of [-0.12, 0.12]) for (const x of [-0.44, 0.44]) slab(b, [x - 0.02, 0.09, z - 0.02], [x + 0.02, 0.84, z + 0.02], 0, of('steelLight'));
  b.at({ y: 0.84, roll: 0.04 }, () => {
    slab(b, [-0.48, 0, -0.4], [0.48, 0.06, 0.4], 0, slabLook(TEAL));
    decal(b, floor(0, 0.06, 0), [[-0.48, 0.4], [-0.44, 0.1], [-0.2, 0.2], [-0.06, 0.4]], of('rust'), LIFT);
  });
  cable(b, [-0.3, 0.62, 0.4], [0.3, 0.56, 0.4], 0.12, 0.026, of('steelLight'), 6);
  const lock = bolted(b, south(0.02, 0.5, 0.39), [0, 0], [0.16, 0.15], 0.05, 0.01, AMBER);
  pipe(b, [[-0.06, 0.6, 0.45], [0.05, 0.56, 0.47], [0.09, 0.66, 0.46]], { radius: 0.012, sides: 3, paint: of('steelLight') });
  patch(b, lock, [0, -0.01], [0.03, 0.06], of('graphiteDeep'), LIFT);
});

const glassCairn = prop((b, moving) => {
  const dice = diceOf(31);
  for (const [x, z, size, tall] of [[-0.26, 0.06, 0.2, 0.34], [0.26, 0.04, 0.2, 0.36], [0, -0.24, 0.24, 0.42], [-0.2, -0.2, 0.18, 0.3], [0.22, -0.22, 0.17, 0.3]] as const) rock(b, dice, [x, 0, z], [size, tall, size], SHARD, 6);
  rock(b, dice, [0, 0.36, -0.08], [0.32, 0.22, 0.26], OBSIDIAN, 7);
  rock(b, dice, [0.02, 0.56, -0.08], [0.2, 0.2, 0.18], SHARD, 6);
  spike(b, dice, [0, 0.7, -0.08], 0.09, 0.36, [0.04, 0], (facing) => of(facing[0] > 0.1 ? 'shardLight' : 'shard'));
  patch(b, south(0, 0.18, 0.02), [0, 0], [0.24, 0.3], lit('dimWarm'), LIFT);
  b.at({ x: 0.02, z: 0.14, yaw: 0.3 }, () => {
    cuboid(b, [0, 0, 0], [0.16, 0.1, 0.12], 0, { face: of('strawDeep'), top: of('straw'), under: of('strawDeep'), side: of('strawDeep') });
    patch(b, floor(0, 0.1, 0), [0, 0], [0.025, 0.12], of('crimson'), LIFT);
  });
  moving([0, 0.22, 0.06], flicker(0.6), (part) => hull(part, [ringAt(0, -0.05, 0, 0.03), ringAt(0, 0, 0, 0.045), ringAt(0, 0.07, 0, 0.006)], () => lit('warm')));
});

const deadDrop = prop((b) => {
  const dice = diceOf(19);
  b.at({ x: -0.08, z: -0.06, yaw: 0.1 }, () => moulded(b, [[-0.4, 0], [-0.06, 0], [-0.1, 0.7], [-0.22, 0.94], [-0.42, 0.78]], -0.22, 0.2, 0.03, OBSIDIAN));
  b.at({ x: 0.08, z: -0.06, yaw: -0.08 }, () => {
    moulded(b, [[0.06, 0], [0.42, 0], [0.42, 0.62], [0.3, 0.84], [0.04, 0.7]], -0.22, 0.2, 0.03, OBSIDIAN);
    for (const way of [1, -1]) ribbon(b, south(0.23, 0.42, 0.2), [[-0.1 * way, -0.12], [0.1 * way, 0.12]], 0.036, of('ink'), { lift: LIFT * (way > 0 ? 1 : 2) });
  });
  slab(b, [-0.16, 0, -0.2], [0.16, 0.66, -0.12], 0, slabLook(OBSIDIAN));
  const box = bolted(b, south(0, 0.22, -0.12), [0, 0], [0.24, 0.34], 0.2, 0.015, STEEL);
  hatchTape(b, box, [0, 0.1], [0.2, 0.05]);
  patch(b, box, [0, -0.04], [0.1, 0.03], of('graphiteDeep'), LIFT);
  for (const [x, z, size] of [[-0.32, 0.26, 0.1], [0.24, 0.28, 0.12]] as const) rock(b, dice, [x, 0, z], [size, size * 0.7, size], OBSIDIAN, 5);
});

const tideWeed = prop((b, moving, variant) => {
  const dice = diceOf(variant * 33 + 8);
  hull(b, lump(dice, [0, 0, 0], [0.4, 0.1, 0.38], 7, [[0, 1], [1, 0.5]], 0.16), byFacing({ face: of('tealDeep'), top: of('pineDeep'), under: of('tealDeep'), side: of('tealDeep') }), [null, of('pineDeep')]);
  for (let strand = 0; strand < 7; strand++) {
    const [angle, reach, tall] = [(strand / 7) * 6.28, 0.12 + (strand % 3) * 0.09, dice(0.5, 0.96)];
    moving([Math.cos(angle) * reach, 0.05, Math.sin(angle) * reach], both(sway('z', 0.16, 0.9, strand), sway('x', 0.1, 0.7, strand * 2)), (part) => {
      const bend = dice(-0.12, 0.12);
      const path = curve([[0, 0, 0], [bend, tall * 0.4, 0.03], [-bend, tall * 0.74, -0.02], [bend * 1.4, tall, 0.02]], 2);
      pipe(part, path, { radius: path.map((_, step) => 0.042 - (step / (path.length - 1)) ** 2 * 0.036), sides: 4, paint: of((['pine', 'teal', 'pineDeep'] as const)[strand % 3]!) });
      if (strand % 3 === 0) hull(part, [ringAt(-bend, tall * 0.7, 0.04, 0.02), ringAt(-bend, tall * 0.75, 0.04, 0.05), ringAt(-bend, tall * 0.82, 0.04, 0.01)], byFacing({ face: of('ochre'), top: of('straw'), under: of('barkDeep'), side: of('ochre') }));
    });
  }
});

const redMoss = prop((b, moving, variant) => {
  const dice = diceOf(variant * 37 + 3);
  for (const [x, z, size, tall] of [[0, 0, 0.3, 0.26], [-0.28, 0.16, 0.18, 0.15], [0.28, 0.12, 0.19, 0.17], [0.1, -0.28, 0.2, 0.17], [-0.22, -0.2, 0.17, 0.13]] as const) crown(b, dice, [x, 0, z], [size, tall, size], RED, 7, TUFT);
  for (let stalk = 0; stalk < 6; stalk++) {
    const [angle, reach] = [stalk * 1.05 + dice(-0.2, 0.2), dice(0.06, 0.26)];
    moving([Math.cos(angle) * reach, 0.16, Math.sin(angle) * reach], sway('x', 0.12, 1.1, stalk * 0.4), (part) => {
      pipe(part, [[0, 0, 0], [0.01, 0.12, 0.03], [0.02, 0.2, 0.1]], { radius: [0.014, 0.01, 0.008], sides: 3, paint: of('scarletDeep') });
      hull(part, [ringAt(0.02, 0.18, 0.1, 0.012), ringAt(0.02, 0.215, 0.11, 0.03), ringAt(0.02, 0.25, 0.12, 0.008)], () => lit(stalk % 2 ? 'red' : 'orange'));
    });
  }
});

const vaultBloom = prop((b, moving, variant) => {
  const dice = diceOf(variant * 43 + 5);
  crown(b, dice, [0, 0, 0], [0.34, 0.14, 0.3], ['shard', 'shardDeep', 'obsidian'], 7, TUFT);
  for (const [index, [x, z, tall]] of ([[-0.18, 0.1, 0.44], [0.16, 0.14, 0.36], [0.02, -0.06, 0.62], [-0.28, -0.12, 0.34], [0.28, -0.1, 0.5]] as const).entries()) moving([x, 0.04, z], sway('x', 0.05, 0.8, index), (part) => {
    pipe(part, [[0, 0, 0], [dice(-0.03, 0.03), tall * 0.6, -0.02], [0, tall, 0.03]], { radius: [0.02, 0.016, 0.012], sides: 4, paint: of('teal') });
    const head = panelAt([0, tall, 0.05], [0, 0.42, 1]);
    for (let petal = 0; petal < 5; petal++) {
      const angle = (petal / 5) * Math.PI * 2 + 0.3;
      const spoke = (turn: number, reach: number): Pair => [Math.cos(angle + turn) * reach, Math.sin(angle + turn) * reach];
      const outline = [spoke(0, 0.02), spoke(-0.44, 0.08), spoke(0, 0.15), spoke(0.44, 0.08)];
      decal(part, head, outline, of(petal % 2 ? 'ink' : 'cream'), LIFT);
      decal(part, { ...head, right: [-1, 0, 0], out: [0, -0.387, -0.922] }, outline.map(([u, v]): Pair => [-u, v]).reverse(), of('enamelDeep'), LIFT);
    }
    disc(part, head, 0.032, 6, lit('cold'), LIFT * 2);
  });
});

const stillPool = prop((b, moving) => {
  const dice = diceOf(29);
  const shore = Array.from({ length: 11 }, (_, index): Pair => {
    const [angle, far] = [(index / 11) * Math.PI * 2, dice(0.4, 0.48)];
    return [Math.cos(angle) * far, Math.sin(angle) * far];
  });
  decal(b, floor(0, 0, 0), shore, of('shardDeep'), LIFT);
  decal(b, floor(0, 0, 0), shore.map(([x, y]): Pair => [x * 0.86, y * 0.86]), of('obsidianLight'), LIFT * 2);
  decal(b, floor(0, 0, 0), [[0, 0.3], [-0.045, 0], [0, -0.3], [0.045, 0]], of('obsidian'), LIFT * 3);
  for (const [index, [x, z]] of ([[-0.4, 0.14], [0.36, 0.26], [0.3, -0.34], [-0.26, -0.36]] as const).entries()) rock(b, dice, [x, 0, z], [0.1, 0.08 + index * 0.01, 0.09], STONE, 5);
  moving([0, 0.012, -0.24], blink(0.6, 0, -0.95), (part) => {
    disc(part, floor(0, 0, 0), 0.05, 8, lit('cold'), LIFT * 3);
    for (const turn of [0, Math.PI / 2]) ribbon(part, floor(0, 0, 0), [[-Math.cos(turn) * 0.12, -Math.sin(turn) * 0.12], [Math.cos(turn) * 0.12, Math.sin(turn) * 0.12]], 0.02, lit('violet'), { lift: LIFT * 2 });
  });
});

const seedDrawer = prop((b) => {
  const dice = diceOf(51);
  slab(b, [-0.46, 0, -0.36], [0.46, 0.4, 0.26], 0, { front: null, back: of('graphiteLight'), side: of('steel'), top: null });
  const face = bolted(b, south(0, 0.2, 0.26), [0, 0], [0.94, 0.42], 0.05, 0.015, STEEL);
  patch(b, face, [0, -0.02], [0.32, 0.06], of('graphiteDeep'), LIFT);
  patch(b, face, [-0.3, 0.12], [0.26, 0.1], of('cream'), LIFT);
  mark(b, slide(face, 0.32, 0.08), 'directorate', { size: 0.13, weight: 0.03, lift: LIFT }, of('leafDeep'));
  for (const x of [-0.46, 0.46]) slab(b, [x - 0.015, 0.02, -0.36], [x + 0.015, 0.42, 0.26], 0, slabLook(STEEL));
  hull(b, lump(dice, [0, 0.3, -0.05], [0.43, 0.08, 0.28], 8, [[0, 1], [1, 0.7]], 0.08), byFacing({ face: of('barkDeep'), top: of('bark'), under: of('barkDeep'), side: of('barkDeep') }), [null, of('barkDeep')]);
  crown(b, dice, [-0.28, 0, 0.38], [0.16, 0.07, 0.1], ['bark', 'barkDeep', 'barkDeep'], 6, TUFT);
  for (const [x, z, hue] of [[-0.26, -0.1, 'leafLight'], [-0.06, 0.04, 'leaf'], [0.14, -0.14, 'leafLight'], [0.3, 0.02, 'leaf']] as const) {
    pipe(b, [[x, 0.34, z], [x + 0.01, 0.5, z]], { radius: 0.013, sides: 3, paint: of('leafDeep') });
    for (const way of [-1, 1]) b.at({ x: x + 0.01, y: 0.48, z, roll: way * 0.5 }, () => slab(b, [way > 0 ? 0 : -0.1, -0.008, -0.03], [way > 0 ? 0.1 : 0, 0.008, 0.03], 0, of(hue)));
  }
  for (const [x, turn] of [[0.36, 0.5], [0.22, -0.4]] as const) b.at({ x, z: 0.42, yaw: turn }, () => slab(b, [-0.05, 0, -0.06], [0.05, 0.015, 0.06], 0, { top: of('straw'), side: of('cream'), front: of('cream'), back: of('cream') }));
});

const kitBag = prop((b) => {
  const canvas: Finish = { face: of('moss'), top: of('straw'), under: of('barkDeep'), side: of('strawDeep') };
  b.at({ yaw: 0.16 }, () => {
    barrel(b, [-0.42, 0.22, 0], [0.42, 0.22, 0], [[0, 0.14, canvas.side], [0.1, 0.21, canvas.face], [0.3, 0.22, canvas.face], [0.7, 0.21, canvas.face], [0.9, 0.2, canvas.face], [1, 0.13, canvas.side]], { sides: 9, start: canvas.side, end: canvas.side, flat: true });
    for (const x of [-0.2, 0.2]) hoop(b, east(x - 0.03, 0.22, 0), [0.2, 0.235], 0.06, 9, { face: of('leafLight'), outer: of('leafLight'), inner: null, back: of('leafLight') });
    pipe(b, curve([[-0.2, 0.42, 0.06], [-0.1, 0.56, 0.1], [0.1, 0.56, 0.1], [0.2, 0.42, 0.06]], 2), { radius: 0.025, sides: 4, paint: of('leafLight') });
    const side = panelAt([0, 0.25, 0.222], [0, 0.1, 1]);
    const stamp = bolted(b, side, [0, 0], [0.4, 0.17], 0.014, 0, { face: of('cream'), top: of('cream'), under: of('strawDeep'), side: of('strawDeep') });
    script(b, stamp, 'KIT', { x: -0.075, size: 0.09, lift: LIFT }, of('graphite'));
    mark(b, slide(stamp, 0.13, 0), 'directorate', { size: 0.08, weight: 0.02, lift: LIFT * 2 }, of('crimson'));
    slab(b, [-0.36, 0.415, -0.03], [0.36, 0.435, 0.0], 0, of('steelLight'));
  });
  b.at({ x: 0.3, z: 0.32, yaw: 0.7 }, () => {
    barrel(b, [-0.12, 0.05, 0], [0.12, 0.05, 0], [[0, 0.05, of('graphite')], [0.7, 0.05, of('hazard')], [0.72, 0.06, of('graphite')], [1, 0.06, of('graphite')]], { sides: 7, start: of('graphiteDeep'), end: lit('warm') });
  });
});

const liftBook = prop((b, moving) => {
  slab(b, [-0.4, 0, -0.34], [0.4, 0.08, 0.26], 0, slabLook(DARK));
  slab(b, [-0.38, 0.08, -0.32], [0.38, 0.66, 0.22], 0.02, slabLook(GREY));
  for (const x of [-0.18, 0.18]) {
    const door = bolted(b, south(x, 0.36, 0.22), [0, 0], [0.33, 0.5], 0.03, 0.012, GREY);
    patch(b, door, [x > 0 ? -0.11 : 0.11, 0], [0.03, 0.14], of('steelLight'), LIFT);
  }
  slab(b, [-0.4, 0.66, -0.34], [0.4, 0.72, 0.26], 0, slabLook(STEEL));
  b.at({ y: 0.74, z: -0.04, pitch: 0.2 }, () => {
    slab(b, [-0.27, 0, -0.2], [0.27, 0.04, 0.2], 0, slabLook(BLUE));
    slab(b, [-0.24, 0.04, -0.18], [0.24, 0.12, 0.18], 0, { front: of('strawDeep'), back: of('strawDeep'), side: of('strawDeep'), top: of('straw') });
    for (let line = 0; line < 5; line++) for (const x of [-0.12, 0.12]) patch(b, floor(x, 0.12, 0), [0, 0.12 - line * 0.055], [0.17 - (line % 2) * 0.04, 0.014], of('barkDeep'), LIFT);
    decal(b, floor(0, 0.12, 0), [[0.24, -0.18], [0.24, 0.04], [0.12, -0.04], [0.06, -0.18]], of('ochre'), LIFT * 2);
  });
  for (const x of [-0.37, 0.37]) for (const z of [-0.31, 0.23]) slab(b, [x - 0.02, 0.72, z - 0.02], [x + 0.02, 1.14, z + 0.02], 0, slabLook(STEEL));
  slab(b, [-0.4, 1.14, -0.34], [0.4, 1.2, 0.26], 0, slabLook(DARK));
  for (const [panel, wide] of [[south(0, 0.93, 0.23), 0.7], [north(0, 0.93, -0.31), 0.7], [east(0.37, 0.93, -0.04), 0.5], [west(-0.37, 0.93, -0.04), 0.5]] as const) patch(b, panel, [0, 0], [wide, 0.42], pane('tint', 0.22), 0);
  moving([0, 1.12, -0.04], flicker(1.2), (part) => slab(part, [-0.26, -0.01, -0.04], [0.26, 0.016, 0.04], 0, lit('cold')));
});

const paddedCell = prop((b, moving) => {
  slab(b, [-0.5, 0, -0.5], [0.5, 0.08, 0.5], 0, slabLook(DARK));
  chevronRow(b, south(0, 0.04, 0.5), [0, 0], 6, [0.16, 0.08], of('hazard'));
  const pads: readonly (readonly [Panel, number])[] = [[south(0, 0.98, -0.42), 0.8], [east(-0.42, 0.98, 0.0), 0.8], [west(0.42, 0.98, 0.0), 0.8]];
  slab(b, [-0.5, 0.08, -0.5], [0.5, 1.9, -0.42], 0, slabLook(SOFT));
  for (const x of [-0.46, 0.46]) slab(b, [x - 0.04, 0.08, -0.42], [x + 0.04, 1.9, 0.42], 0, slabLook(SOFT));
  for (const [panel, wide] of pads) for (const x of [-0.25, 0.25]) for (const y of [-0.66, -0.22, 0.22, 0.66]) bolted(b, panel, [x * (wide / 0.8) * 0.8, y], [0.38, 0.4], 0.04, 0.03, { face: of('cream'), top: of('ink'), under: of('straw'), side: of('straw') });
  slab(b, [-0.5, 1.9, -0.5], [0.5, 2.02, 0.46], 0.02, slabLook(AMBER));
  slab(b, [-0.5, 0.08, 0.38], [-0.42, 1.9, 0.46], 0, slabLook(DARK));
  slab(b, [0.42, 0.08, 0.38], [0.5, 1.9, 0.46], 0, slabLook(DARK));
  word(b, south(0, 1.96, 0.46), 'KST-114', 0.5, 0.07, of('graphiteDeep'));
  slab(b, [-0.38, 1.72, -0.06], [0.38, 1.75, -0.03], 0, of('steelLight'));
  moving([0, 1.7, -0.04], sway('y', 0.12, 0.5), (part) => {
    pipe(part, curve([[0, 0.06, 0], [0.03, 0.02, 0], [0, -0.04, 0]], 2), { radius: 0.01, sides: 3, paint: of('steelLight') });
    const coat: Finish = { face: of('graphiteLight'), top: of('steel'), under: of('graphiteDeep'), side: of('graphite') };
    moulded(part, [[-0.2, -0.98], [0.2, -0.98], [0.15, -0.5], [0.19, -0.14], [0.06, -0.05], [-0.06, -0.05], [-0.19, -0.14], [-0.15, -0.5]], -0.08, 0.08, 0.02, coat, [of('graphite'), of('graphiteLight')]);
    for (const way of [-1, 1]) pipe(part, [[way * 0.19, -0.16, 0], [way * 0.25, -0.42, 0.02], [way * 0.24, -0.66, 0.05]], { radius: [0.055, 0.05, 0.05], sides: 5, paint: of('graphiteLight'), caps: of('graphiteDeep') });
    slab(part, [-0.09, -0.12, -0.13], [0.09, 0.02, -0.06], 0, slabLook(coat));
    patch(part, south(0, -0.54, 0.08), [0, 0], [0.012, 0.8], of('graphiteDeep'), LIFT);
    for (const y of [-0.3, -0.44, -0.58]) disc(part, south(0.05, y, 0.08), 0.016, 5, of('ochre'), LIFT);
  });
  patch(b, south(0, 0.98, 0.42), [0, 0], [0.84, 1.8], pane('tint', 0.16), 0);
  glint(b, south(0.46, 1.1, 0.46), [0, 0], [0.04, 0.1], 'amber');
});

const cryoPod = prop((b, moving) => {
  const dice = diceOf(61);
  b.at({ y: 0.56, yaw: 0.16, pitch: 0.5 }, () => {
    barrel(b, [0, 0, -0.52], [0, 0, 0.56], [[0, 0.2, of('enamelDeep')], [0.1, 0.32, of('enamel')], [0.3, 0.35, of('enamelLight')], [0.78, 0.35, of('enamel')], [0.9, 0.3, of('enamelLight')], [1, 0.18, of('enamelDeep')]], { sides: 10, start: of('graphite'), end: of('graphite'), flat: true });
    for (const z of [-0.34, 0.4]) hoop(b, south(0, 0, z), [0.34, 0.39], 0.07, 10, { face: of('steelLight'), outer: of('steel'), inner: null, back: of('graphite') });
    const lid = floor(0, 0.335, 0.03);
    plate(b, lid, [0, 0], [0.4, 0.66], 0.1, of('graphiteDeep'), LIFT);
    plate(b, lid, [0, 0], [0.34, 0.6], 0.09, lit('dimCyan'), LIFT * 2);
    plate(b, lid, [0.0, 0.14], [0.13, 0.15], 0.04, of('shardDeep'), LIFT * 3);
    plate(b, lid, [0.0, -0.1], [0.22, 0.28], 0.05, of('shardDeep'), LIFT * 3);
    decal(b, lid, [[-0.17, -0.3], [0.17, -0.3], [0.06, -0.2], [-0.02, -0.25], [-0.17, -0.12]], of('ink'), LIFT * 4);
    word(b, panelAt([0.33, 0.06, 0.02], [1, 0.3, 0]), 'MERIDIAN 7', 0.5, 0.07, of('blue'));
  });
  for (const [x, z, size] of [[-0.32, 0.24, 0.2], [0.34, 0.26, 0.18], [0.02, 0.36, 0.2], [-0.32, -0.16, 0.22], [0.34, -0.16, 0.22], [0, -0.28, 0.26]] as const) rock(b, dice, [x, 0, z], [size, size * 0.8, size], STONE, 5);
  moving([0.02, 1.02, -0.28], blink(1), (part) => beacon(part, [0, 0, 0], 'cyan', 0.03));
});

const lockGear = prop((b) => {
  slab(b, [-0.42, 0, -0.3], [0.42, 0.1, 0.22], 0, slabLook(DARK));
  b.at({ y: 0.1, z: 0.12, pitch: -0.34 }, () => {
    const hub = south(0, 0.46, 0.05);
    hoop(b, hub, [0.27, 0.37], 0.12, 14, { face: of('rustLight'), outer: of('rust'), inner: of('rustDeep'), back: of('rustDeep') });
    for (let tooth = 0; tooth < 14; tooth++) b.at({ y: 0.46, roll: (tooth / 14) * Math.PI * 2 }, () => slab(b, [-0.042, 0.35, -0.07], [0.042, 0.46, 0.05], 0, slabLook(RUST)));
    for (let spoke = 0; spoke < 5; spoke++) b.at({ y: 0.46, roll: (spoke / 5) * Math.PI * 2 }, () => slab(b, [-0.04, 0.06, -0.05], [0.04, 0.29, 0.03], 0, slabLook(RUST)));
    hoop(b, slide(hub, 0, 0, 0.03), [0.045, 0.12], 0.17, 9, { face: of('steelLight'), outer: of('steel'), inner: of('graphiteDeep'), back: of('graphite') });
    for (let bolt = 0; bolt < 5; bolt++) disc(b, slide(hub, Math.cos(bolt * 1.257 + 0.3) * 0.32, Math.sin(bolt * 1.257 + 0.3) * 0.32), 0.022, 5, of('steelLight'), LIFT);
  });
  for (const x of [-0.24, 0.24]) pipe(b, [[x, 0.1, -0.26], [x, 0.58, -0.1]], { radius: 0.035, sides: 4, paint: of('steel') });
  b.at({ x: 0.34, z: 0.36, yaw: 0.8 }, () => cuboid(b, [0, 0, 0], [0.2, 0.07, 0.08], 0, STEEL));
});

const splitContainer = prop((b) => {
  const [half, tall] = [0.46, 1.1];
  slab(b, [-half, 0.06, -0.44], [half, tall, -0.38], 0, { front: skin('corrugated', 'plum', 1), back: skin('corrugated', 'plumLight', 1), side: of('plumDeep'), top: of('plumLight') });
  slab(b, [half - 0.06, 0.06, -0.38], [half, tall, 0.4], 0, { left: of('plumDeep'), right: skin('corrugated', 'plumLight', 1), front: of('plumDeep'), back: null, top: of('plumLight') });
  slab(b, [-half, 0, -0.44], [half, 0.08, 0.42], 0, slabLook(DARK));
  b.at({ x: -half, y: 0.06, z: -0.38, roll: 0.14 }, () => slab(b, [0, 0, 0], [0.05, tall - 0.08, 0.74], 0, { left: skin('corrugated', 'plumLight', 1), right: of('plumDeep'), front: of('plumDeep'), back: null, top: of('plumLight') }));
  b.at({ y: tall, z: -0.02, pitch: -0.12, roll: -0.05 }, () => slab(b, [-0.44, 0, -0.42], [half, 0.05, 0.42], 0, slabLook(PLUM)));
  for (const [x, z] of [[half - 0.03, 0.4], [half - 0.03, -0.42], [-half + 0.03, -0.42]] as const) slab(b, [x - 0.04, 0, z - 0.04], [x + 0.04, tall + 0.03, z + 0.04], 0, slabLook({ face: of('ochre'), top: of('straw'), under: of('hazardDeep'), side: of('hazardDeep') }));
  const livery = east(half, 0.66, 0);
  patch(b, livery, [0, 0], [0.5, 0.4], of('plumDeep'), LIFT);
  script(b, livery, 'AC', { size: 0.24, lift: LIFT * 2 }, of('ochre'));
  cuboid(b, [0.12, 0.08, -0.08], [0.4, 0.34, 0.4], 0, { face: of('strawDeep'), top: of('straw'), under: of('strawDeep'), side: of('strawDeep') });
  b.at({ x: 0.1, y: 0.42, z: -0.12, yaw: 0.3 }, () => cuboid(b, [0, 0, 0], [0.3, 0.22, 0.26], 0, TEAL));
  b.at({ x: -0.18, y: 0.08, z: 0.24, yaw: 0.5, roll: 0.16 }, () => cuboid(b, [0, 0, 0], [0.26, 0.2, 0.22], 0, CRIMSON));
  b.at({ x: 0.2, y: 0.08, z: 0.34, yaw: -0.3 }, () => {
    slab(b, [-0.14, 0, -0.08], [0.14, 0.04, 0.08], 0, slabLook(BLUE));
    slab(b, [-0.12, 0.04, -0.07], [0.12, 0.09, 0.07], 0, slabLook(ENAMEL));
  });
});

const openFridge = prop((b, moving) => {
  slab(b, [-0.36, 0, -0.44], [0.3, 0.06, 0.02], 0, slabLook(DARK));
  slab(b, [-0.36, 0.06, -0.44], [0.3, 1.46, -0.38], 0, slabLook(ENAMEL));
  for (const x of [-0.33, 0.27]) slab(b, [x - 0.03, 0.06, -0.38], [x + 0.03, 1.46, 0.04], 0, slabLook(ENAMEL));
  slab(b, [-0.36, 1.4, -0.44], [0.3, 1.5, 0.04], 0.015, slabLook(ENAMEL));
  patch(b, south(-0.03, 0.74, -0.38), [0, 0], [0.54, 1.32], lit('warm'), LIFT);
  for (const [y, hues] of [[0.36, ['leafLight', 'crimson', 'hazard']], [0.7, ['tealLight', 'rose']], [1.04, ['ochre', 'leafLight', 'plumLight']]] as const) {
    slab(b, [-0.3, y - 0.03, -0.38], [0.24, y, -0.02], 0, of('steelLight'));
    for (const [index, hue] of hues.entries()) slab(b, [-0.24 + index * 0.17, y, -0.3], [-0.13 + index * 0.17, y + 0.14 + (index % 2) * 0.05, -0.18], 0, of(hue));
  }
  b.at({ x: 0.3, y: 0.06, z: 0.03, yaw: -1.9 }, () => {
    slab(b, [-0.62, 0, -0.06], [0, 1.4, 0.03], 0.02, slabLook(ENAMEL));
    const front = north(-0.31, 0.92, -0.06);
    for (const x of [-0.12, 0.12]) patch(b, front, [x, 0.12], [0.07, 0.12], lit('pink'), LIFT);
    ribbon(b, front, [[-0.18, -0.04], [-0.1, -0.13], [0.1, -0.13], [0.18, -0.04]], 0.05, lit('pink'), { lift: LIFT });
    script(b, slide(front, 0, -0.42), 'AC', { size: 0.12, lift: LIFT }, of('ochre'));
    slab(b, [-0.58, 0.3, 0.03], [-0.04, 0.42, 0.12], 0, slabLook(STEEL));
    barrel(b, [-0.2, 0.34, 0.08], [-0.2, 0.56, 0.08], [[0, 0.045, of('leafLight')], [0.7, 0.045, of('leafLight')], [1, 0.02, of('ink')]], { sides: 6, end: of('ink') });
  });
  cable(b, [-0.3, 0.1, -0.44], [-0.44, 0.02, 0.3], 0.02, 0.016, of('rubber'), 5);
  slab(b, [-0.47, 0, 0.28], [-0.41, 0.05, 0.36], 0, slabLook(DARK));
  moving([-0.03, 1.38, -0.1], flicker(1), (part) => slab(part, [-0.2, -0.02, -0.03], [0.2, 0.01, 0.03], 0, lit('cold')));
});

const cultureBench = prop((b, moving, variant) => {
  const dice = diceOf(variant * 9 + 2);
  slab(b, [-0.48, 0, -0.4], [0.48, 0.08, 0.3], 0, slabLook(DARK));
  for (const x of [-0.43, 0.43]) slab(b, [x - 0.05, 0.08, -0.4], [x + 0.05, 0.78, 0.3], 0, slabLook(ENAMEL));
  slab(b, [-0.38, 0.3, -0.36], [0.38, 0.35, 0.26], 0, slabLook(STEEL));
  slab(b, [-0.5, 0.78, -0.44], [0.5, 0.85, 0.38], 0, slabLook(ENAMEL));
  const tray = (x: number, y: number, z: number, wide: number, deep: number): void => {
    slab(b, [x - wide / 2, y, z - deep / 2], [x + wide / 2, y + 0.07, z + deep / 2], 0, slabLook(DARK));
    patch(b, floor(x, y + 0.07, z), [0, 0], [wide - 0.05, deep - 0.05], lit('dimGreen'), LIFT);
    for (let strand = 0; strand < 7; strand++) {
      const [u, v, tall] = [x + dice(-0.4, 0.4) * wide, z + dice(-0.38, 0.38) * deep, dice(0.1, 0.22)];
      pipe(b, [[u, y + 0.06, v], [u + dice(-0.03, 0.03), y + 0.06 + tall * 0.6, v], [u + dice(-0.07, 0.07), y + 0.06 + tall, v + 0.03]], { radius: [0.02, 0.014, 0.006], sides: 3, paint: of(strand % 3 ? 'ink' : 'cream') });
    }
  };
  for (const x of [-0.25, 0.25]) for (const z of [-0.2, 0.16]) tray(x, 0.85, z, 0.44, 0.3);
  tray(0, 0.35, 0.06, 0.6, 0.34);
  for (const x of [-0.45, 0.45]) slab(b, [x - 0.02, 0.85, -0.42], [x + 0.02, 1.4, -0.38], 0, slabLook(STEEL));
  slab(b, [-0.48, 1.38, -0.42], [0.48, 1.44, -0.1], 0, slabLook(DARK));
  moving([0, 1.37, -0.2], flicker(0.7), (part) => slab(part, [-0.42, -0.02, -0.05], [0.42, 0.01, 0.05], 0, lit('green')));
});

const patientChart = prop((b) => {
  for (const x of [-0.42, 0.42]) {
    slab(b, [x - 0.03, 0, -0.14], [x + 0.03, 0.04, 0.14], 0, slabLook(DARK));
    pipe(b, [[x, 0.04, 0], [x, 0.98, 0]], { radius: 0.03, sides: 6, paint: of('steelLight') });
  }
  pipe(b, [[-0.42, 0.98, 0], [0.42, 0.98, 0]], { radius: 0.03, sides: 6, paint: of('steelLight') });
  pipe(b, [[-0.42, 0.34, 0], [0.42, 0.34, 0]], { radius: 0.024, sides: 6, paint: of('steel') });
  for (const x of [-0.24, 0.24]) pipe(b, [[x, 0.34, 0], [x, 0.98, 0]], { radius: 0.014, sides: 4, paint: of('steel') });
  b.at({ y: 0.96, z: 0.05, pitch: -0.12, roll: 0.04 }, () => {
    slab(b, [-0.23, -0.6, -0.015], [0.23, 0.04, 0.015], 0, slabLook(WOOD));
    slab(b, [-0.09, -0.02, 0], [0.09, 0.07, 0.05], 0, slabLook(STEEL));
    const sheet = south(0, -0.3, 0.015);
    patch(b, sheet, [0, 0], [0.4, 0.54], of('ink'), LIFT);
    patch(b, sheet, [0, 0.2], [0.34, 0.06], of('tealLight'), LIFT * 2);
    for (const [y, wide] of [[0.12, 0.3], [0.08, 0.24]] as const) patch(b, sheet, [-0.01, y], [wide, 0.016], of('graphiteLight'), LIFT * 2);
    for (const x of [-0.07, 0.07]) patch(b, sheet, [x, -0.03], [0.034, 0.05], of('crimson'), LIFT * 2);
    ribbon(b, sheet, [[-0.13, -0.1], [-0.07, -0.17], [0.07, -0.17], [0.13, -0.1]], 0.028, of('crimson'), { lift: LIFT * 2 });
  });
});

const titheDesk = prop((b) => {
  const dice = diceOf(47);
  for (const x of [-0.36, 0.36]) {
    slab(b, [x - 0.1, 0, -0.3], [x + 0.1, 0.68, 0.24], 0, slabLook(WOOD));
    for (const y of [0.18, 0.42]) patch(b, south(x, y, 0.24), [0, 0], [0.15, 0.17], of('bone'), LIFT);
  }
  slab(b, [-0.5, 0.68, -0.36], [0.5, 0.76, 0.32], 0, slabLook(WOOD));
  b.at({ x: 0.02, y: 0.76, z: 0.0, yaw: -0.16 }, () => {
    slab(b, [-0.3, 0, -0.21], [0.3, 0.03, 0.21], 0, slabLook(BLUE));
    for (const way of [-1, 1]) {
      slab(b, [way > 0 ? 0.01 : -0.27, 0.03, -0.18], [way > 0 ? 0.27 : -0.01, 0.08, 0.18], 0, { front: of('straw'), back: of('straw'), side: of('straw'), top: of('cream') });
      for (let line = 0; line < 5; line++) patch(b, floor(way * 0.14, 0.08, 0), [0, 0.12 - line * 0.055], [0.2, 0.016], of('graphite'), LIFT);
    }
  });
  for (const [x, z, bend] of [[-0.42, 0.34, 0.16], [0.06, 0.38, -0.12], [0.44, 0.3, -0.2], [-0.46, -0.3, 0.1]] as const) {
    pipe(b, curve([[x, 0, z], [x + bend * 0.4, 0.42, z + 0.04], [x + bend, 0.82, z - 0.06], [x + bend * 1.8, 0.78, z - 0.24]], 2), { radius: 0.02, sides: 4, paint: of('leafDeep') });
    crown(b, dice, [x + bend * 0.5, 0.36, z + 0.05], [0.12, 0.1, 0.1], SCRUB, 5);
    crown(b, dice, [x + bend * 1.4, 0.82, z - 0.14], [0.1, 0.07, 0.1], SCRUB, 5);
  }
  crown(b, dice, [-0.1, 0.02, 0.36], [0.24, 0.16, 0.12], SCRUB, 6, TUFT);
});

const bunkFrame = prop((b) => {
  b.at({ roll: 0.05 }, () => {
    for (const x of [-0.42, 0.42]) for (const z of [-0.44, 0.44]) slab(b, [x - 0.03, 0.02, z - 0.03], [x + 0.03, 1.46, z + 0.03], 0, slabLook(STEEL));
    for (const y of [0.42, 1.06]) {
      for (const z of [-0.44, 0.44]) slab(b, [-0.42, y - 0.035, z - 0.02], [0.42, y + 0.035, z + 0.02], 0, slabLook(RUST));
      for (const x of [-0.42, 0.42]) slab(b, [x - 0.02, y - 0.035, -0.44], [x + 0.02, y + 0.035, 0.44], 0, slabLook(RUST));
      for (let slat = 0; slat < 5; slat++) if (y < 1 || slat !== 3) slab(b, [-0.41, y - 0.01, -0.34 + slat * 0.17 - 0.03], [0.41, y + 0.02, -0.34 + slat * 0.17 + 0.03], 0, slabLook(SOFT));
    }
    for (const z of [-0.44, 0.44]) slab(b, [-0.42, 1.4, z - 0.02], [0.42, 1.46, z + 0.02], 0, slabLook(STEEL));
    for (const [x, long] of [[-0.3, 0.12], [-0.14, 0.1], [0.02, 0.14], [0.2, 0.1], [0.33, 0.08]] as const) patch(b, south(x, 1.43, 0.46), [0, 0], [long, 0.018], of('graphiteDeep'), LIFT);
    patch(b, south(-0.2, 0.42, 0.46), [0, 0], [0.24, 0.06], of('cream'), LIFT);
    script(b, south(-0.2, 0.42, 0.46), 'B-41', { size: 0.045, lift: LIFT * 2 }, of('graphite'));
  });
  b.at({ x: 0.1, y: 0.46, z: 0.06, pitch: 0.08, yaw: 0.2 }, () => slab(b, [-0.3, 0, -0.26], [0.26, 0.08, 0.24], 0.03, slabLook({ face: of('enamelDeep'), top: of('enamel'), under: of('enamelDark'), side: of('enamelDark') })));
});

export const FINDS = {
  surveyLocker, titheBox, lockbox, strongroomLocker: fallenLocker(STEEL, 0.2, 'M-12', 'steelLight', 'cyan'), reliquary, vaultDrawer, roster, filmReel, casualtyLedger, glassCradle, nullConsole, sealedDoor,
  cableDrum, crusherHousing, hullPlate, rivetSeam, cellSalvage, sprungDoor, vaultResidue, magpieNest, grainBin, courierDrop, salvageCage, glassCairn, deadDrop, tideWeed, redMoss, vaultBloom,
  amberTrace: smear('amber', 'dimWarm'), violetTrace: smear('violet', 'dimViolet'), redTrace: smear('red', 'dimPink'), greenTrace: smear('green', 'dimGreen'), stillPool,
  seedDrawer, kitBag, liftBook, purserLocker: fallenLocker(RUST, -0.16, 'PURSER', 'cream', null), sentryLocker: fallenLocker(SOFT, 0.12, 'MORENO', 'hazard', 'red'), paddedCell, cryoPod, lockGear, splitContainer, openFridge, cultureBench, patientChart, titheDesk, bunkFrame,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
