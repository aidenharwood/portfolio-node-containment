import type { GearForm } from '@containment/shared';
import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, louvres, panelAt, panelOf, patch, plate, spot } from '../../kit/hardware.ts';
import { fist, footRow, shaftRow, trouserLegs } from '../body.ts';
import { boxRing, BRIGHT, casing, cladLook, flushLook, FRAME, mount, OUTWARD, PALE, SHELL, turned, type Cladding } from '../cladding.ts';
import { perForm, type Build, type Tiered } from '../forms.ts';
import { ARM, armRow, legRow, limbOf, moved, torsoRow, type Frame, type Row } from '../frame.ts';
import { band, fin, GOLD, rivets, RUBBER, shard, signature, spike } from '../ornament.ts';
import { AHEAD, gearPaint, gripOf, loop, shell, type GearTone } from '../plating.ts';

interface Bulk {
  readonly arm: number;
  readonly shin: number;
  readonly shell: Cladding;
  readonly frame: Cladding;
  readonly under: GearTone;
}

const BULK: Tiered<Bulk> = {
  scrap: { arm: 0.86, shin: 0.86, shell: SHELL, frame: RUBBER, under: 'strap' },
  ferro: { arm: 1.04, shin: 1.04, shell: SHELL, frame: FRAME, under: 'graphite' },
  plasteel: { arm: 1, shin: 1, shell: SHELL, frame: FRAME, under: 'graphite' },
  duralloy: { arm: 0.94, shin: 0.94, shell: BRIGHT, frame: PALE, under: 'graphiteDeep' },
  sinter: { arm: 1.04, shin: 1.04, shell: SHELL, frame: { face: 'cloth', top: 'clothLight', under: 'clothDeep', side: 'clothDeep' }, under: 'clothDeep' },
  vaultGlass: { arm: 1, shin: 1, shell: BRIGHT, frame: GOLD, under: 'graphiteDeep' },
};

const gauntlets = (form: GearForm): Build => (b, body) => {
  const { arm, shell: cladding, frame, under } = BULK[form];
  const elbow = armRow(body, 144);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  const k = (body.physique === 'male' ? 1 : 0.88) * arm;
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint('graphite'), fingers: gearPaint(form === 'sinter' ? 'cloth' : form === 'scrap' ? 'strap' : 'graphiteLight') }, 1.2);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      const back = panelAt([x + 4 * k, y + 1, z + 0.6], OUTWARD);
      const face = mount(b, back, [0, 0], [13, 13], 4.6 * k, 1.6, cladding);
      if (form === 'scrap') rivets(b, face, [[-3, 3], [3, -3]], 2);
      if (form === 'duralloy') for (const lane of [-4, 0, 4]) fin(b, [spot(face, lane, -4), spot(face, lane, 4), spot(face, lane, -7, 5)], 1.6, PALE, 'edge');
      if (form === 'sinter') for (const lane of [-4, 1, 6]) spike(b, spot(face, lane, -3, -1), spot(face, lane, -7, 6), 2, ['dark', 'edge']);
      if (form === 'vaultGlass') shard(b, spot(face, 0, 2, -1), spot(face, 0, -9, 6), 3);
    });
    b.part(forearm, () => {
      const tones: readonly GearTone[] = [cladding.face, under, under, 'graphiteDeep', under, under, cladding.face, cladding.top];
      const cuffs: readonly GearTone[] = [cladding.top, 'graphiteLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'graphiteLight', 'light', cladding.top];
      casing(b, [boxRing(centre, 125, 0, 5 * k, 5, 2), boxRing(centre, 126, 0, 7.6 * k, 7.6 * arm, 2.6), boxRing(centre, 146, -0.5, 10 * k, 9.6 * arm, 3), boxRing(centre, 149, -0.5, 7 * k, 7, 2)], ['graphiteDeep', tones, cuffs]);
      const [low, high] = [boxRing(centre, 129, 0, 8 * k, 8, 2.6), boxRing(centre, 144, -0.4, 9.8 * k, 9.4, 3)];
      if (form !== 'plasteel') return signature(b, form, panelOf([low[0]!, low[1]!, high[1]!, high[0]!]), 13, 17, form === 'duralloy' ? 1.5 : 1.1);
      const face = panelOf(plate(b, { outline: [low[0]!, low[1]!, high[1]!, high[0]!], lift: [2, 0, 0], bevel: 0.9 }, flushLook(side === 1 ? frame : BRIGHT)));
      if (side === 1) for (const [x, y, wide] of [[0, 2.6, 7], [-1.4, -1, 4]] as const) patch(b, face, [x, y], [wide, 2], gearPaint('glow'), 0.6);
      else louvres(b, face, [0, 0], [7, 8], 3, gearPaint('graphiteDeep'), 0.6);
    });
  });
};

function belt(b: ModelBuilder, body: Frame, form: GearForm): void {
  const { shell: cladding, frame } = BULK[form];
  b.part(JOINT.pelvis, () => {
    const front = torsoRow(body, 128, 4.4)[0]![2];
    const waist = panelAt([0, 128, front - 1], AHEAD);
    const buckle = mount(b, waist, [0, 0], [12, 14], 4.4, 1.6, form === 'sinter' || form === 'vaultGlass' ? GOLD : cladding);
    patch(b, buckle, [0, 0], form === 'vaultGlass' ? [5, 8] : [6, 2], gearPaint(form === 'scrap' ? 'graphiteDeep' : 'glow'), 0.6);
    for (const x of [-12, 12]) mount(b, waist, [x, -1], [8, 13], 3.4, 1, frame);
    if (form === 'plasteel' || form === 'ferro') barrel(b, [-25, 118, 5], [-25, 138, 5], turned([[0, 4, 'steelLight'], [0.2, 3.4, 'glow'], [0.8, 4, 'steelLight'], [1, 4, 'steel']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steelLight'), flat: true });
    if (form === 'scrap') barrel(b, [-24, 117, 4], [-24, 136, 4], turned([[0, 3.4, 'rust'], [0.8, 3.4, 'steel'], [1, 2, 'steel']]), { sides: 6, start: gearPaint('steel'), end: gearPaint('steel'), flat: true });
  });
}

function tassets(b: ModelBuilder, body: Frame, form: GearForm): void {
  if (form !== 'sinter' && form !== 'vaultGlass' && form !== 'duralloy') return;
  const k = body.physique === 'male' ? 1 : 0.97;
  b.mirror((side) => b.part(limbOf(side).thigh, () => {
    if (form === 'duralloy') return fin(b, [[21 * k, 122, 8], [22 * k, 122, -10], [30 * k, 96, -22], [25 * k, 104, 2]], 2.2, SHELL, 'glow');
    if (form === 'vaultGlass') {
      for (const [x, z, foot] of [[13, 17, 94], [24, 9, 90], [27, -7, 92], [20, -19, 96]] as const) shard(b, [x * k, 121, z * 0.86], [x * 1.12 * k, foot, z * 1.1], 4.4);
      return;
    }
    for (const [row, level] of [0, 1, 2].map((index) => [index, 121 - index * 8] as const)) {
      const grow = row * 1.6;
      plate(b, { outline: [[3, level, 15 + grow], [17 * k, level, 13 + grow], [18 * k, level - 10, 14.6 + grow], [2.4, level - 10, 16.6 + grow]], lift: [0, 0.4, 2.4] }, cladLook(row % 2 ? BRIGHT : SHELL));
      plate(b, { outline: [[(21 + grow) * k, level, 9], [(21 + grow) * k, level, -11], [(22.6 + grow) * k, level - 10, -12], [(22.6 + grow) * k, level - 10, 10]], lift: [2.4, 0.4, 0] }, cladLook(row % 2 ? SHELL : BRIGHT));
    }
  }));
}

const legguards = (form: GearForm): Build => (b, body) => {
  const { shin: grow, shell: cladding, frame, under } = BULK[form];
  const k = (body.physique === 'male' ? 1 : 0.95) * Math.min(1, grow + 0.04);
  trouserLegs(b, body, { main: gearPaint('cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('rubber') }, { cut: 60 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(torsoRow(body, 123, 1), 'graphiteDeep', JOINT.pelvis), loop(torsoRow(body, 123, 4.4), under), loop(torsoRow(body, 133, 4.4), form === 'sinter' ? 'cloth' : 'graphiteLight'), loop(torsoRow(body, 134, 1))], { flat: true });
    b.part(thigh, () => {
      if (form === 'scrap' && side === -1) for (const level of [90, 101]) band(b, (at, pad) => legRow(body, at, pad), level, level + 5, 2, ['strap', 'rubber']);
      else {
        const guard = panelOf(plate(b, { outline: ([[4, 107, 13], [15, 109, 11], [17, 87, 10], [5, 85, 13]] as const).map(([x, y, z]): Point => [x * k, y, z]), lift: [0.6, 0, 3], bevel: 1.2 }, cladLook(cladding)));
        if (form === 'scrap' || form === 'ferro') rivets(b, guard, [[-4, 8], [4, 8], [-4, -8], [4, -8]], 2);
        if (form === 'sinter' || form === 'vaultGlass') patch(b, guard, [0, 0], [2, 14], gearPaint('glow'), 0.6);
      }
      barrel(b, [18, 109, -1], [24, 109, -1], turned([[0, 6, 'graphiteLight'], [1, 4.6, 'graphiteLight']]), { sides: 6, end: gearPaint('steel'), flat: true });
      if (form !== 'scrap') mount(b, panelAt([18, 94, -1], OUTWARD), [0, 0], [7, 24], 4.4, 1, frame);
    });
    b.part(shin, () => {
      const ring = (y: number, halfX: number, halfZ: number, cut: number, z: number): Row => boxRing(11, y, z, halfX * k, halfZ * grow, cut);
      casing(b, [ring(25, 6, 7, 2, -3), ring(26, 8, 9, 3, -3), ring(62, 10.6, 11.4, 3.6, -2.4), ring(66, 8.4, 9, 3, -2.4)], ['graphiteDeep', ['graphiteLight', under, under, under, under, under, under, 'graphiteLight'], 'graphiteLight']);
      const lean = (row: Row): Row => row.map(([x, y, z]): Point => [11 + (x - 11) * k, y, z * grow]);
      const guard = panelOf(plate(b, { outline: lean([[5, 30, 6], [17, 30, 6], [20, 58, 8.6], [15, 63, 8.8], [7, 63, 8.8], [2.4, 58, 8.6]]), lift: [0, 0, 3.4], bevel: 1.4 }, cladLook(cladding)));
      if (form === 'plasteel') louvres(b, guard, [0, 7], [7, 5], 2, gearPaint('graphiteDeep'), 0.6);
      if (form === 'scrap') {
        rivets(b, guard, [[-4, 12], [4, 12], [-3, -12], [3, -12]], 2.2);
        patch(b, guard, [0, -2], [15, 3], gearPaint('strap'), 0.7);
      }
      if (form === 'ferro') {
        for (const y of [10, -2]) mount(b, guard, [0, y], [12, 9], 2.6, 1, frame);
        rivets(b, guard, [[-6, -12], [6, -12]], 2);
      }
      if (form === 'duralloy') {
        patch(b, guard, [0, -1], [2, 22], gearPaint('glow'), 0.6);
        fin(b, [[19, 60, -4], [18, 36, -8], [26, 66, -26]], 2, PALE, 'glow');
      }
      if (form === 'sinter') for (const y of [10, 1, -8]) plate(b, { outline: [[-8, -4], [8, -4], [7, 4], [-7, 4]].map(([x, up]) => spot(guard, x!, y + up!)), lift: [0, 0.8, 2.6] }, cladLook(BRIGHT));
      if (form === 'vaultGlass') {
        mount(b, guard, [0, -2], [5, 26], 2.4, 1.2, GOLD);
        shard(b, spot(guard, 5, 6, -2), spot(guard, 11, 24, 3), 3);
        shard(b, spot(guard, -5, 2, -2), spot(guard, -9, 18, 4), 2.6);
      }
      const knee = panelAt([11, 77, 13], [0, 0.12, 1]);
      if (form === 'plasteel') plate(b, { outline: [[5, 69, 5], [17, 69, 5], [18.4, 76, 5], [16, 85, 5], [6, 85, 5], [3.6, 76, 5]], lift: [0, 0, 11], bevel: 2.6 }, flushLook(BRIGHT));
      else {
        mount(b, panelAt([11, 77, 5], AHEAD), [0, 0], [12, 14], 8.4, 1.6, FRAME);
        signature(b, form, knee, 14, 15, form === 'vaultGlass' ? 0.8 : 1);
      }
      barrel(b, [17, 77, 0], [23.4, 77, 0], turned([[0, 5.6, 'graphiteLight'], [1, 4.2, 'graphiteLight']]), { sides: 6, end: gearPaint(form === 'vaultGlass' || form === 'duralloy' ? 'glow' : 'steel'), flat: true });
      if (form === 'plasteel' || form === 'ferro') mount(b, panelAt([20 * k, 50, -2.4], OUTWARD), [0, 0], [7, 34], 3.4, 1, PALE);
    });
  });
  belt(b, body, form);
  tassets(b, body, form);
};

const magBoots = (form: GearForm): Build => (b, body) => {
  const { shell: cladding, frame, under } = BULK[form];
  b.mirror((side) => {
    b.part(limbOf(side).foot, () => {
      const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
      const ankle = footRow(body, 2, 1.4).map(([x, , z], column): Point => [x, column < 2 ? 15 : 17, z]);
      const sole = form === 'vaultGlass' || form === 'duralloy' ? 'glow' : form === 'sinter' ? 'cloth' : 'rubber';
      shell(b, [
        loop(footRow(body, 0, 1.6), sole),
        loop(toe(5, 1.6), 'graphiteLight'),
        loop(toe(6, 1), [cladding.face, cladding.face, under, under, under, cladding.face]),
        loop(toe(11, 0.8), [cladding.top, under, under, under, under, under]),
        loop(ankle, under),
        loop(shaftRow(body, 28, 2.6), 'graphiteDeep'),
        loop(shaftRow(body, 29, 0.6)),
      ], { closed: true, flat: true });
      b.polygon([...footRow(body, 0, 1.6)].reverse(), gearPaint('rubber'));
      b.newSurface();
      const flank = panelAt([18, 7, -2], OUTWARD);
      const clamp = mount(b, flank, [0, 0], [12, 10], 4.4, 1.4, frame);
      if (form !== 'scrap') patch(b, clamp, [0, 0], [6, 2.4], gearPaint('glow'), 0.6);
      const cap = panelAt([11, 10, 17], [0, 0.62, 0.8]);
      if (form === 'scrap') rivets(b, clamp, [[-3, 2], [3, -2]], 2);
      if (form === 'ferro') rivets(b, mount(b, cap, [0, 0], [14, 9], 3, 1, SHELL), [[-5, 0], [0, 0], [5, 0]], 2);
      if (form === 'duralloy') fin(b, [[17, 24, -6], [17, 8, -9], [22, 27, -24]], 2, PALE, 'glow');
      if (form === 'sinter') for (const x of [6, 11, 16]) spike(b, [x, 6, 18], [x + (x - 11) * 0.3, 7, 28 - Math.abs(x - 11) * 0.4], 2.6, ['dark', 'edge']);
      if (form === 'vaultGlass') {
        mount(b, cap, [0, 0], [10, 8], 2.6, 1, GOLD);
        shard(b, [18, 18, -6], [25, 36, -15], 3);
        shard(b, [11, 17, -11], [12, 34, -23], 3);
      }
    });
  });
};

export const GAUNTLETS = perForm(gauntlets);
export const LEGGUARDS = perForm(legguards);
export const MAG_BOOTS = perForm(magBoots);
