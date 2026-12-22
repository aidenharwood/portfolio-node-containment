import type { WorldObjectModel } from '@containment/shared';
import { barrel, byFacing, curve, decal, disc, hoop, hull, panelAt, patch, pipe, ribbon, slab, slabLook, type Outline } from '../kit/hardware.ts';
import {
  AMBER, BLUE, cable, cuboid, DARK, east, ENAMEL, floor, hatchTape, LIFT, lit, moulded, north, OBSIDIAN, of, ringAt, RUST, slide, SOFT, south, STEEL,
  TEAL, west, type Hue, type Pair,
} from '../kit/scenery.ts';
import { script } from '../kit/signage.ts';
import { crown, lump, rock, spike, TUFT, type Tones } from './growth.ts';
import { blink, both, diceOf, flicker, prop, pump, sway, type PropDesign } from './kit.ts';
import { smear } from './sites.ts';
const RED: Tones = ['scarletLight', 'scarlet', 'scarletDeep'];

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

export const FINDS = {
  cableDrum, crusherHousing, hullPlate, rivetSeam, cellSalvage, sprungDoor, vaultResidue, tideWeed, redMoss, vaultBloom,
  amberTrace: smear('amber', 'dimWarm'), violetTrace: smear('violet', 'dimViolet'), redTrace: smear('red', 'dimPink'),
  greenTrace: smear('green', 'dimGreen'), lockGear, cultureBench,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
