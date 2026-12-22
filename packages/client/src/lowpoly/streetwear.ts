import { mainSwaps } from './armour.ts';
import { fist, footRow, sculpt, shaftRow, SLOT, type Tone } from './body.ts';
import type { ModelBuilder, Paint, Point } from './builder.ts';
import { block, boxRing, casing, FRAME, hose, METAL, mount, OUTWARD, PALE, prism, toneBy, turned } from './cladding.ts';
import { colourOf } from './colour.ts';
import type { ColourSwaps, GearDefinition } from './config.ts';
import { earpiece, respirator } from './features.ts';
import { ARM, armholeSeam, armRow, FRAMES, JOINT, LEG, legRow, limbOf, moved, shoulderRing, TORSO, torsoFront, torsoRow, torsoSeam, wristSeam, type Fit, type Frame, type Physique, type Row } from './frame.ts';
import { barrel, curve, drawn, louvres, panelAt, patch, pipe, plate, spot, type Panel } from './hardware.ts';
import type { ModelData } from './model.ts';
import { AHEAD, BEHIND, GEAR_COLOUR, gearPaint, gripOf, headFit, headLine, onFront, type GearTone } from './plating.ts';

type Dye = { readonly slot: Tone } | GearTone;

const slot = (tone: Tone): Dye => ({ slot: tone });
const dyed = (dye: Dye): Paint => (typeof dye === 'string' ? gearPaint(dye) : { colour: SLOT[dye.slot] });

const TOP = slot('top');
const TOP_LIGHT = slot('topLight');
const TOP_DEEP = slot('topDeep');
const TRIM = slot('topTrim');

interface Band {
  readonly row: Row;
  readonly dye: Dye | null | readonly (Dye | null)[];
  readonly group: number;
}

function wrap(b: ModelBuilder, bands: readonly Band[], closed: boolean): void {
  b.newSurface();
  b.sheet({
    rows: bands.map(({ row }) => row),
    groups: bands.map(({ group }) => group),
    closed,
    paint: (band, column) => {
      const { dye } = bands[band]!;
      const chosen = Array.isArray(dye) ? (dye as readonly (Dye | null)[])[column] : (dye as Dye | null);
      return chosen ? dyed(chosen) : null;
    },
  });
  b.newSurface();
}

function visor(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const [low, high] = [line([[0, 208, 18.6], [7, 208, 17.4], [12.6, 209, 10], [14, 210, 0]]), line([[0, 216, 18.6], [7, 216, 17.4], [12.6, 216, 10], [14, 215, 0]])];
      const pushed = (row: Row, by: number): Row => row.map(([x, y, z]): Point => [x * (1 + by / 16), y, z + by * 0.8]);
      b.sheet({ rows: [low, pushed(low, 1.6)], paint: gearPaint('graphiteDeep', { flat: true }) });
      b.newSurface();
      b.sheet({ rows: [pushed(low, 1.6), pushed(high, 1.6)], paint: (_band, column) => gearPaint(column === 2 ? 'graphite' : 'glow', { flat: true }) });
      b.newSurface();
      b.sheet({ rows: [pushed(high, 1.6), high], paint: gearPaint('graphiteLight', { flat: true }) });
      b.newSurface();
    });
    const ear = mount(b, panelAt(line([[13.4, 212, -2]])[0]!, OUTWARD), [0, 0], [11, 13], 4, 1.2, FRAME);
    patch(b, ear, [0, 2], [6, 2], gearPaint('glow'), 0.6);
    pipe(b, line([[16, 206, 0], [15, 199, 9], [7, 197, 18]]), { radius: 0.8, sides: 3, paint: gearPaint('graphiteDeep') });
  });
}

interface JacketCut {
  readonly bare?: boolean;
  readonly band?: 'cross' | 'stripe';
  readonly long?: boolean;
  readonly plain?: boolean;
  readonly yoke?: boolean;
}

const cross = (b: ModelBuilder, panel: Panel, size: number, tone: GearTone, lift: number): void => {
  patch(b, panel, [0, 0], [size, size * 0.34], gearPaint(tone), lift);
  for (const way of [1, -1]) patch(b, panel, [0, way * size * 0.335], [size * 0.34, size * 0.33], gearPaint(tone), lift);
};

const shellJacket = ({ bare = false, band = 'stripe', long = false, plain = false, yoke = false }: JacketCut) => (b: ModelBuilder, body: Frame): void => {
  const { pelvis, chest } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const hem = long ? 112 : 132;
  const coat = [
    long ? on(130, 5.4).map(([x, , z]): Point => [x * 1.14, hem, z * 1.16]) : on(hem, 4.4),
    long ? on(130, 5.4).map(([x, , z]): Point => [x * 1.12, hem + 5, z * 1.14]) : on(hem + 6, 5),
    on(146, 4.6),
    on(161, 4.4),
    torsoSeam(body, 'chest', [3.4, 3.4, 1.4, 0.8, 1.4, 3.4, 3.4]),
    torsoSeam(body, 'yoke', [2.4, 2.4, 1.4, 1, 1.4, 2.4, 2.4]),
    torsoSeam(body, 'collar', 1.8),
  ] as const;
  const joints = [pelvis, pelvis, chest, chest, chest, chest, chest] as const;
  const [cap, capSide]: readonly [Dye, Dye] = yoke ? ['light', 'main'] : [TOP_LIGHT, TOP];
  b.mirror((side) => {
    const front = side === 1 ? TOP : TRIM;
    const fill = (inner: Dye): readonly (Dye | null)[] => [front, inner, TOP_DEEP, TOP_DEEP, inner, inner];
    const dyes: readonly Band['dye'][] = ['graphiteDeep', fill(TOP), fill(TOP), fill(TOP), [front, cap, null, null, cap, cap], ['graphite', cap, capSide, capSide, cap, cap], null];
    wrap(b, [{ row: on(hem + 6, 0.6), dye: 'graphiteDeep', group: pelvis }, ...coat.map((row, index) => ({ row, dye: dyes[index]!, group: joints[index]! }))], false);
    b.part(chest, () => {
      const low = torsoSeam(body, 'collar', [4.4, 6, 7, 7, 7, 7, 7]);
      const tall = [7, 10, 12, 13, 13, 13, 13].map((rise) => rise * (long ? 0.55 : 1));
      const stand = (grow: number, lift: number): Row => low.map(([x, y, z], column): Point => [x * grow, y + tall[column]! * lift, z * grow]);
      wrap(b, [{ row: moved(low, 0, -6, 0), dye: TOP, group: chest }, { row: stand(1.06, 0.7), dye: 'glow', group: chest }, { row: stand(1.08, 0.86), dye: TRIM, group: chest }, { row: stand(1.1, 1), dye: 'graphiteDeep', group: chest }, { row: low.map(([x, y, z]): Point => [x * 0.84, y, z * 0.84]), dye: null, group: chest }], false);
    });
    const { upperArm, forearm, hand } = limbOf(side);
    const cut = bare && side === -1;
    const sleeve: readonly Dye[] = [TOP, TOP_DEEP, TOP_DEEP, TOP_DEEP, TOP, TOP_LIGHT];
    const crown: readonly Dye[] = yoke ? ['main', 'deep', 'deep', 'deep', 'main', 'light'] : sleeve;
    const upper: Band[] = [
      { row: armRow(body, 160, 2.8), dye: sleeve, group: upperArm },
      { row: armRow(body, 168, 2.4), dye: crown, group: upperArm },
      { row: shoulderRing(body, 1.2), dye: crown, group: upperArm },
      { row: armholeSeam(body), dye: null, group: chest },
    ];
    if (cut) {
      wrap(b, [{ row: armRow(body, 160, 0), dye: 'graphiteDeep', group: upperArm }, ...upper], true);
      return;
    }
    wrap(
      b,
      [
        { row: wristSeam(body), dye: 'graphiteDeep', group: hand },
        { row: armRow(body, 131, 2.2), dye: yoke ? 'main' : 'graphite', group: forearm },
        { row: armRow(body, 135, 2.8), dye: sleeve, group: forearm },
        { row: armRow(body, 147, 2.4), dye: sleeve, group: forearm },
        { row: armRow(body, 153, 2.8), dye: side === 1 ? 'ink' : sleeve, group: upperArm },
        ...upper,
      ],
      true,
    );
  });
  b.part(chest, () => {
    const seam = (y: number, x: number, lift: number): Point => torsoFront(body, x, y, lift);
    const line = (x: number, wide: number, dye: Dye, lift: number): void => {
      const rows = [144, 158, 172].map((y): Row => [seam(y, x - wide / 2, lift), seam(y, x + wide / 2, lift)]);
      b.sheet({ rows, paint: { ...dyed(dye), flat: true, priority: 1 } });
      b.newSurface();
    };
    if (plain) return;
    line(-3, 2, 'glow', 5.4);
    const badge = mount(b, panelAt(seam(172, 9, 3.6), AHEAD), [0, 0], [9, 7], 1.4, 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    if (band === 'cross') cross(b, badge, 6, 'glow', 0.6);
    else patch(b, badge, [0, 0], [6, 2], gearPaint('hazard'), 0.6);
    const rear = panelAt([0, 170, torsoRow(body, 168, 4)[TORSO.spine]![2]], BEHIND);
    if (band === 'cross') cross(b, rear, 20, 'glow', 1.6);
    else patch(b, rear, [0, 0], [16, 3], gearPaint('ink'), 2.4);
  });
  b.part(JOINT.upperArmL, () => {
    const x = armRow(body, 163, 2.6)[ARM.outer]![0];
    const face = mount(b, panelAt([x - 4.4, 164, 0], OUTWARD), [0, 0], [band === 'cross' ? 12 : 9, 12], 5.4, 0, band === 'cross' ? { face: 'ink', top: 'ink', under: 'steel', side: 'steel' } : FRAME);
    if (band === 'cross') cross(b, face, 9, 'glow', 0.6);
    else patch(b, face, [0, 2], [6, 3], gearPaint('glow'), 0.6);
  });
};

function slingBag(b: ModelBuilder, body: Frame): void {
  const { chest } = JOINT;
  b.part(chest, () => {
    const profile = [[-17, 142], [13, 142], [16, 147], [14, 166], [9, 171], [-14, 171], [-18, 166]] as const;
    prism(b, drawn(profile, -15, -30, 2.4), toneBy({ face: 'graphite', top: 'graphiteLight', under: 'graphiteDeep', side: 'graphiteDeep' }), [null, 'graphite']);
    const rear = panelAt([-1, 156, -30], BEHIND);
    const flap = mount(b, rear, [0, 3], [25, 15], 2, 1, { face: 'main', top: 'light', under: 'deep', side: 'dark' });
    patch(b, flap, [0, -4], [21, 2], gearPaint('glow'), 0.6);
    patch(b, flap, [7, 3], [6, 4], gearPaint('graphiteDeep'), 0.6);
    patch(b, rear, [0, -10], [20, 2], gearPaint('hazard'), 0.6);
    barrel(b, [-15, 176, -22], [12, 176, -22], turned([[0, 5, 'cloth'], [0.2, 5, 'graphiteDeep'], [0.27, 5, 'clothLight'], [0.73, 5, 'graphiteDeep'], [0.8, 5, 'cloth'], [1, 5, 'cloth']]), { sides: 6, start: gearPaint('clothDeep'), end: gearPaint('clothDeep'), flat: true });
    const strap: readonly (readonly [number, number])[] = [[-19, 142], [-12, 151], [-2, 163], [8, 175], [14, 187]];
    const rows = strap.map(([x, y]): Row => [onFront(torsoRow(body, y, 5.6), x - 2.6, 0), onFront(torsoRow(body, y, 5.6), x + 2.6, 0)]);
    b.newSurface();
    b.sheet({ rows, paint: gearPaint('graphiteDeep', { flat: true, priority: 1 }) });
    b.newSurface();
    patch(b, mount(b, panelAt(onFront(torsoRow(body, 157, 5.6), -7, 0), AHEAD), [0, 0], [9, 7], 2, 0, METAL), [0, 0], [5, 3], gearPaint('hazard'), 0.6);
  });
}

function medPack(b: ModelBuilder, _body: Frame): void {
  b.part(JOINT.chest, () => {
    const profile = [[-13, 146], [13, 146], [15, 149], [15, 183], [11, 188], [-11, 188], [-15, 183], [-15, 149]] as const;
    prism(b, drawn(profile, -14, -30, 2.6), toneBy({ face: 'coat', top: 'coatLight', under: 'coatDeep', side: 'coatDeep' }), [null, 'coat']);
    const rear = panelAt([0, 169, -30], BEHIND);
    cross(b, rear, 19, 'glow', 0.8);
    patch(b, rear, [0, -17], [22, 3], gearPaint('graphite'), 0.6);
    b.mirror((side) => {
      block(b, [13, 150, -28], [19, 168, -17], 1.2, side === 1 ? PALE : FRAME);
      patch(b, panelAt([19, 160, -22.5], OUTWARD), [0, 0], [4, 10], gearPaint('glow'), 0.6);
    });
    hose(b, curve([[-10, 186, -24], [-17, 193, -20], [-16, 186, -8], [-13, 176, 4]], 2), 1.6, undefined, ['ink', 'graphite']);
    barrel(b, [9, 187, -23], [9, 205, -23], turned([[0, 3, 'graphiteLight'], [0.3, 3, 'graphiteDeep'], [0.34, 1, 'steel'], [0.8, 1, 'steel'], [0.82, 2, 'glow'], [1, 2, 'glow']]), { sides: 5, end: gearPaint('glow'), flat: true });
  });
}

function chromeArm(b: ModelBuilder, body: Frame): void {
  const elbow = armRow(body, 146);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  const ring = (y: number, radius: number, z = 0): Row => boxRing(centre, y, z, radius, radius, radius * 0.5);
  b.mirror((side) => {
    const { upperArm, forearm, hand } = limbOf(side);
    if (side === 1) {
      b.part(hand, () => fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('graphite'), fingers: { colour: SLOT.skin } }, 0.4));
      return;
    }
    b.part(upperArm, () => {
      casing(b, [ring(149, 3.4), ring(151, 5.2), ring(163, 6.4), ring(165, 6.4)], ['graphiteDeep', ['steelLight', 'steel', 'steel', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'steelLight', 'steelLight'], 'graphiteDeep']);
      patch(b, panelAt([centre + 6.2, 157, 0], OUTWARD), [0, 0], [2, 8], gearPaint('glow'), 1);
    });
    b.part(forearm, () => {
      barrel(b, [centre - 6.4, 146, 0], [centre + 6.4, 146, 0], turned([[0, 4.4, 'steelLight'], [0.2, 5.4, 'graphite'], [0.8, 5.4, 'steelLight'], [1, 4.4, 'steelLight']]), { sides: 6, start: gearPaint('glow'), end: gearPaint('glow'), flat: true });
      casing(b, [ring(125, 3.6), ring(127, 4.8), ring(139, 6.6), ring(143, 5)], ['graphiteDeep', ['steelLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'steel', 'steelLight'], 'steel']);
      patch(b, panelAt([centre + 5.8, 134, 0], OUTWARD), [0, 0], [3, 8], gearPaint('graphiteDeep'), 1);
      patch(b, panelAt([centre + 5.8, 134, 0], OUTWARD), [0, 0], [1.4, 6], gearPaint('glow'), 1.6);
    });
    b.part(hand, () => {
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      const knuckle = panelAt([x, y, z], OUTWARD);
      prism(b, [[[x - 3.6, y + 12, z - 4], [x + 4, y + 12, z - 4], [x + 4, y + 12, z + 3.4], [x - 3.6, y + 12, z + 3.4]], [[x + 1.4, y - 3, z - 5], [x + 5, y - 3, z - 5], [x + 5, y - 3, z + 5], [x + 1.4, y - 3, z + 5]]], toneBy(METAL), ['graphite', 'graphiteLight']);
      for (const along of [-3.6, 0, 3.6]) {
        const at = (across: number, drop: number): Point => spot(knuckle, -along, drop, across);
        plate(b, { outline: [at(1, -7.4), at(4.6, -4), at(4.6, -2), at(-3.4, -5)], lift: [0, 0, 2.6], bevel: 0 }, { face: gearPaint('steelLight'), side: gearPaint('steel') });
      }
    });
  });
}

function runners(b: ModelBuilder, body: Frame): void {
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    wrap(
      b,
      [
        { row: footRow(body, 0, 1), dye: 'ink', group: foot },
        { row: toe(3, 1.4), dye: 'glow', group: foot },
        { row: toe(5, 1.2), dye: 'ink', group: foot },
        { row: toe(7, 1), dye: [slot('shoesLight'), slot('shoes'), slot('shoesDeep'), slot('shoesLight'), slot('shoesDeep'), slot('shoes')], group: foot },
        { row: footRow(body, 2, 0.8, 1), dye: [slot('shoesLight'), slot('shoes'), slot('shoes'), slot('shoes'), slot('shoes'), slot('shoes')], group: foot },
        { row: shaftRow(body, 26, 2.8), dye: 'graphiteDeep', group: shin },
        { row: shaftRow(body, 31, 3), dye: slot('shoesLight'), group: shin },
        { row: shaftRow(body, 31, 0), dye: null, group: shin },
      ],
      true,
    );
    b.part(foot, () => b.polygon([...footRow(body, 0, 1)].reverse(), gearPaint('graphiteDeep')));
    b.newSurface();
  });
}

function cap(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const rows: readonly Row[] = [
        line([[0, 219, 18], [8, 219, 16], [14, 218, 8], [15.4, 216, -2], [12, 212, -14], [0, 210, -18]]),
        line([[0, 226, 17], [8, 226, 15], [14, 226, 7], [15, 225, -3], [11.6, 223, -14], [0, 222, -18]]),
        line([[0, 233, 9], [6, 233, 7], [10, 233, 2], [10, 232, -4], [7, 231, -10], [0, 231, -12]]),
        line([[0, 234, 0], [0, 234, 0], [0, 234, 0], [0, 234, 0], [0, 234, 0], [0, 234, 0]]),
      ];
      b.sheet({ rows, paint: (row, column) => ({ ...(row === 0 ? gearPaint('graphiteDeep') : dyed(column >= 3 ? TOP_DEEP : row === 1 ? TOP : TOP_LIGHT)), flat: true }) });
      b.newSurface();
      const brim = line([[0, 219, 18], [8, 219, 16], [13, 218, 9]]);
      const edge = line([[0, 216, 29], [8, 216, 26], [14, 216, 14]]);
      b.sheet({ rows: [edge, brim], paint: { ...gearPaint('graphite'), flat: true }, lining: { ...gearPaint('graphiteDeep'), flat: true } });
      b.newSurface();
    });
    patch(b, panelAt(line([[0, 223, 18]])[0]!, AHEAD), [0, 0], [10, 3], gearPaint('glow'), 1);
  });
}

function guardVest(b: ModelBuilder, body: Frame): void {
  const { chest } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const rows = [on(141, 3), on(141, 5.6), on(151, 6), on(157, 6), torsoSeam(body, 'chest', [5.4, 5.4, 2.4, 1.6, 2.4, 5.4, 5.4]), torsoSeam(body, 'yoke', [4, 4, 2, 1.4, 2, 4, 4]), torsoSeam(body, 'collar', 3.4)] as const;
  b.mirror(() => {
    const vest: Dye = 'main';
    const dyes: readonly Band['dye'][] = ['graphiteDeep', [vest, vest, 'dark', 'dark', vest, vest], 'ink', [vest, vest, 'dark', 'dark', vest, vest], ['light', 'light', null, null, 'light', 'light'], ['light', 'light', null, null, 'light', 'light'], null];
    wrap(b, rows.map((row, index) => ({ row, dye: dyes[index]!, group: chest })), false);
  });
  b.part(chest, () => {
    const at = (x: number, y: number, lift: number): Panel => panelAt(torsoFront(body, x, y, lift), AHEAD);
    const radio = mount(b, at(10, 170, 5.4), [0, 0], [8, 11], 4, 1, FRAME);
    patch(b, radio, [0, 2], [5, 4], gearPaint('glow'), 0.6);
    const plateFace = mount(b, at(-9, 171, 5.4), [0, 0], [11, 6], 1.4, 0, { face: 'ink', top: 'ink', under: 'steel', side: 'steel' });
    patch(b, plateFace, [0, 0], [8, 2], gearPaint('graphite'), 0.6);
    const rear = panelAt([0, 171, on(170, 5)[TORSO.spine]![2]], BEHIND);
    louvres(b, rear, [0, 0], [24, 8], 2, gearPaint('graphiteDeep'), 1.4);
  });
}

function apron(b: ModelBuilder, body: Frame): void {
  const { chest, pelvis } = JOINT;
  shellJacket({ plain: true })(b, body);
  const front = (x: number, y: number, lift: number): Point => torsoFront(body, x, y, lift);
  b.part(chest, () => {
    b.mirror(() => {
      const bib = [146, 158, 172].map((y, index): Row => [front(0, y, 6), front(index === 2 ? 8 : 10, y, 6), front(index === 2 ? 9 : 11.5, y, 4)]);
      b.newSurface();
      b.sheet({ rows: bib, paint: (_band, column) => ({ ...gearPaint(column === 1 ? 'deep' : 'main'), flat: true }) });
      b.newSurface();
      const strap = [front(7, 172, 5), front(9, 183, 5), [9, 192, 3], [8, 197, -7], [6, 186, -14]] as const;
      b.sheet({ rows: strap.map(([x, y, z]): Row => [[x - 2, y, z], [x + 2, y, z]]), paint: { ...gearPaint('graphite'), flat: true }, lining: gearPaint('graphiteDeep') });
      b.newSurface();
    });
    const pocket = mount(b, panelAt(front(-3, 163, 6), AHEAD), [0, 0], [9, 8], 1.4, 0.5, { face: 'deep', top: 'light', under: 'dark', side: 'dark' });
    for (const [x, tone] of [[-2.4, 'steelLight'], [0.6, 'hazard']] as const) patch(b, pocket, [x, 5], [1.6, 6], gearPaint(tone), 0.4);
    patch(b, panelAt(front(5.6, 167, 6), AHEAD), [0, 0], [4, 1.6], gearPaint('glow'), 0.8);
  });
  b.mirror((side) => {
    b.part(pelvis, () => {
      const belt = [128, 134].map((y): Row => torsoRow(body, y, 5.6).slice(0, TORSO.rear + 1));
      b.newSurface();
      b.sheet({ rows: belt, paint: { ...gearPaint('graphiteDeep'), flat: true } });
      b.newSurface();
      const pouch = mount(b, panelAt(front(side === 1 ? 11 : 9, 129, 5), AHEAD), [0, -2], [8, 11], 3.4, 1, side === 1 ? FRAME : PALE);
      patch(b, pouch, [0, 3], [6, 1.4], gearPaint(side === 1 ? 'glow' : 'steelLight'), 0.4);
    });
    b.part(limbOf(side).thigh, () => {
      const skirt = [86, 98, 110, 121].map((level): Row => {
        const row = legRow(body, level, level > 115 ? 3.4 : 3);
        return [[0.6, level, row[LEG.front]![2]], row[LEG.front]!, row[LEG.frontOuter]!, row[LEG.backOuter]!].map(([x, y, z]): Point => [x, y, z + 0.6]);
      });
      b.newSurface();
      b.sheet({ rows: skirt, paint: (band, column) => ({ ...gearPaint(band === 0 ? 'dark' : column === 2 ? 'deep' : 'main'), flat: true }), lining: gearPaint('dark') });
      b.newSurface();
    });
  });
}

function goggles(b: ModelBuilder, body: Frame): void {
  const at = headFit(body);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const [low, high] = [[[0, 221, 18], [8, 221, 16.4], [14.4, 220, 8], [15, 218, -2], [11.6, 215, -14], [0, 214, -18]], [[0, 226, 18.6], [8, 226, 16.8], [14.4, 225, 8], [15, 223, -2], [11.6, 220, -14], [0, 219, -18]]].map((row) => row.map(([x, y, z]) => at([x!, y!, z!])));
      b.newSurface();
      b.sheet({ rows: [low!, high!], paint: (_band, column) => ({ ...gearPaint(column >= 2 ? 'graphiteDeep' : 'graphite'), flat: true }) });
      b.newSurface();
      const [x, y, z] = at([5.6, 224, 15]);
      barrel(b, [x, y, z], [x + 0.6, y + 0.6, z + 4.6], turned([[0, 4.8, 'graphiteDeep'], [0.5, 4.8, 'steel'], [0.9, 4.4, 'steelLight'], [1, 3.4, 'graphiteDeep']]), { sides: 6, end: gearPaint('glow'), flat: true });
    });
  });
}

function helmet(b: ModelBuilder, body: Frame): void {
  const line = (row: Row): Row => headLine(body, row);
  b.part(JOINT.head, () => {
    b.mirror(() => {
      const rows: readonly Row[] = [
        line([[0, 216, 18], [8, 216, 16.4], [14, 212, 9], [15.4, 206, 0], [14, 202, -10], [9, 199, -17], [0, 199, -19]]),
        line([[0, 217, 20.4], [8, 217, 18.6], [15.4, 213, 10], [17.2, 206, 0], [15.6, 202, -11], [10, 199, -18.6], [0, 199, -20.6]]),
        line([[0, 227, 20], [8, 227, 18], [15.4, 225, 9], [17.2, 222, 0], [15.6, 220, -11], [10, 219, -18.6], [0, 219, -20.6]]),
        line([[0, 236, 12], [6, 236, 11], [11, 235, 6], [12.6, 234, 0], [11, 233, -7], [6, 233, -12], [0, 233, -14]]),
        line([[0, 239, -1], [0, 239, -1], [0, 239, -1], [0, 239, -1], [0, 239, -1], [0, 239, -1], [0, 239, -1]]),
      ];
      b.newSurface();
      b.sheet({ rows, paint: (row, column) => ({ ...gearPaint(row === 0 ? 'graphiteDeep' : row === 1 ? (column >= 4 ? 'deep' : 'main') : column === 0 ? 'edge' : 'light'), flat: true }) });
      b.newSurface();
      const ear = mount(b, panelAt(line([[17, 212, -2]])[0]!, OUTWARD), [0, 0], [13, 13], 2.4, 1, FRAME);
      patch(b, ear, [0, -2], [7, 3], gearPaint('steel'), 0.4);
      patch(b, ear, [0, 3], [7, 1.6], gearPaint('glow'), 0.6);
    });
    const brow = mount(b, panelAt(line([[0, 223, 20]])[0]!, AHEAD), [0, 0], [17, 6], 3, 1, FRAME);
    patch(b, brow, [0, 0], [12, 2], gearPaint('glow'), 0.6);
    pipe(b, line([[15, 205, 1], [11, 196, 6], [0, 192, 12], [-11, 196, 6], [-15, 205, 1]]), { radius: 1, sides: 4, paint: gearPaint('graphiteDeep') });
  });
}

function breacherHelmet(b: ModelBuilder, body: Frame): void {
  helmet(b, body);
  respirator(b, body);
}

export interface Garment {
  readonly key: string;
  readonly slot: GearDefinition['slot'];
  readonly hides: GearDefinition['hides'];
  readonly build: (b: ModelBuilder, body: Frame) => void;
}

export const GARMENTS = {
  visor: { key: 'visor', slot: 'head', hides: [], build: visor },
  cap: { key: 'peaked cap', slot: 'head', hides: [], build: cap },
  shell: { key: 'shell jacket', slot: 'torso', hides: ['torso', 'arms'], build: shellJacket({}) },
  medicCoat: { key: 'medic coat', slot: 'torso', hides: ['torso', 'arms'], build: shellJacket({ band: 'cross', long: true }) },
  cutJacket: { key: 'one-sleeve jacket', slot: 'torso', hides: ['torso', 'arms'], build: shellJacket({ bare: true }) },
  guardVest: { key: 'guard vest', slot: 'torso', hides: ['torso', 'arms'], build: (b, body) => { shellJacket({ plain: true })(b, body); guardVest(b, body); } },
  chromeArm: { key: 'chrome arm', slot: 'hands', hides: ['hands'], build: chromeArm },
  runners: { key: 'runners', slot: 'feet', hides: ['feet'], build: runners },
  slingBag: { key: 'sling bag', slot: 'back', hides: [], build: slingBag },
  medPack: { key: 'med pack', slot: 'back', hides: [], build: medPack },
  workJacket: { key: 'work jacket', slot: 'torso', hides: ['torso', 'arms'], build: shellJacket({ yoke: true }) },
  serviceCoat: { key: 'service coat', slot: 'torso', hides: ['torso', 'arms'], build: shellJacket({ yoke: true, long: true }) },
  apron: { key: 'work apron', slot: 'torso', hides: ['torso', 'arms'], build: apron },
  goggles: { key: 'work goggles', slot: 'head', hides: [], build: goggles },
  headset: { key: 'headset', slot: 'head', hides: [], build: earpiece },
  helmet: { key: 'hard hat', slot: 'head', hides: ['hair'], build: helmet },
  breacherHelmet: { key: 'breacher helmet', slot: 'head', hides: ['hair'], build: breacherHelmet },
} as const satisfies Readonly<Record<string, Garment>>;

export type GarmentName = keyof typeof GARMENTS;

const NAMES = Object.keys(GARMENTS) as GarmentName[];
const GARMENT_MODEL_BASE = 400;
const GARMENT_BASE = 200;

const garmentModel = (name: GarmentName, physique: Physique): number => GARMENT_MODEL_BASE + NAMES.indexOf(name) * 2 + (physique === 'female' ? 1 : 0);

export const GARMENT_MODELS: readonly { readonly id: number; readonly name: string; readonly build: () => ModelData }[] = NAMES.flatMap((name) =>
  (['male', 'female'] as const).map((physique) => ({ id: garmentModel(name, physique), name: `${GARMENTS[name].key} (${physique})`, build: () => sculpt((b) => GARMENTS[name].build(b, FRAMES[physique])) })),
);

interface Issue {
  readonly name: GarmentName;
  readonly glow: string;
  readonly main?: string;
}

const WARDROBE = {
  courier: [{ name: 'visor', glow: '#ffae2e' }, { name: 'shell', glow: '#ffae2e' }, { name: 'slingBag', glow: '#ffae2e', main: '#c0661c' }, { name: 'runners', glow: '#ffae2e' }],
  medic: [{ name: 'medicCoat', glow: '#ff288f' }, { name: 'medPack', glow: '#ff288f' }, { name: 'runners', glow: '#ff288f' }],
  fixer: [{ name: 'cutJacket', glow: '#c2f53a' }, { name: 'chromeArm', glow: '#c2f53a' }, { name: 'runners', glow: '#c2f53a' }],
  guard: [{ name: 'cap', glow: '#35d6ff' }, { name: 'guardVest', glow: '#35d6ff', main: '#c8a21c' }, { name: 'runners', glow: '#35d6ff' }],
} as const satisfies Readonly<Record<string, readonly Issue[]>>;

const issues = Object.values(WARDROBE).flat() as readonly Issue[];

export const GARMENT_DEFINITIONS: readonly GearDefinition[] = issues.map(({ name, glow, main }, index) => {
  const { key, slot: worn, hides } = GARMENTS[name];
  const recolour: ColourSwaps = [[GEAR_COLOUR.glow, colourOf(glow)], ...(main ? mainSwaps(main) : [])];
  return { id: GARMENT_BASE + index, name: key, slot: worn, model: garmentModel(name, 'male'), femaleModel: garmentModel(name, 'female'), hides, recolour };
});

export const garmentsOf = (role: keyof typeof WARDROBE): readonly number[] => (WARDROBE[role] as readonly Issue[]).map((issue) => GARMENT_BASE + issues.indexOf(issue));
