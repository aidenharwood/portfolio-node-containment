import type { GearForm } from '@containment/shared';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import { barrel, panelAt, patch, pipe, plate, spot } from '../../kit/hardware.ts';
import { fist, footRow, shaftRow, trouserLegs } from '../body.ts';
import { boxRing, casing, cladLook, FRAME, METAL, mount, OUTWARD, PALE, SHELL, turned, type Cladding } from '../cladding.ts';
import { perForm, type Build, type Tiered } from '../forms.ts';
import { ARM, armRow, legRow, limbOf, moved, type Row } from '../frame.ts';
import { band, fin, GOLD, shard, signature, spike, STRAP } from '../ornament.ts';
import { AHEAD, gearPaint, gripOf, loop, shell, type GearTone, type Shade } from '../plating.ts';

interface Thread {
  readonly glove: GearTone;
  readonly ring: GearTone;
  readonly ringLight: GearTone;
  readonly gap: GearTone;
  readonly guard: Cladding;
}

const THREAD: Tiered<Thread> = {
  scrap: { glove: 'strap', ring: 'copper', ringLight: 'copper', gap: 'rubber', guard: STRAP },
  ferro: { glove: 'ink', ring: 'coatDeep', ringLight: 'coatLight', gap: 'main', guard: { face: 'ink', top: 'ink', under: 'steel', side: 'steel' } },
  plasteel: { glove: 'hazard', ring: 'steel', ringLight: 'steelLight', gap: 'glow', guard: FRAME },
  duralloy: { glove: 'graphiteDeep', ring: 'main', ringLight: 'light', gap: 'glow', guard: PALE },
  sinter: { glove: 'main', ring: 'gold', ringLight: 'goldLight', gap: 'graphiteDeep', guard: SHELL },
  vaultGlass: { glove: 'glass', ring: 'gold', ringLight: 'goldLight', gap: 'glow', guard: GOLD },
};

const conduits = (form: GearForm): Build => (b, body) => {
  const { glove, ring: tone, ringLight, gap, guard } = THREAD[form];
  const elbow = armRow(body, 134);
  const centre = (elbow[ARM.outer]![0] + elbow[ARM.inner]![0]) / 2;
  const grow = form === 'duralloy' || form === 'sinter' || form === 'vaultGlass' ? 1.12 : 1;
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint(glove), fingers: gearPaint(form === 'ferro' ? 'main' : form === 'vaultGlass' ? 'sheen' : glove) }, 0.8);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      const back = panelAt([x + 4, y + 2, z + 0.6], OUTWARD);
      const face = mount(b, back, [0, 0], [9, 9], 2.4, 1, guard);
      patch(b, face, [0, 0], [4, 4], gearPaint('glow'), 0.6);
      if (form === 'sinter') for (const lane of [-3.4, 0.4, 4.2]) spike(b, spot(face, lane, -3, -1), spot(face, lane, -17, 1), 1.6, ['gold', 'glow']);
      if (form === 'vaultGlass') for (const lane of [-3, 3]) shard(b, spot(face, lane, -2, 0), spot(face, lane * 1.6, -16, 4), 2.2);
      if (form === 'duralloy') fin(b, [spot(face, 0, -5), spot(face, 0, 5), spot(face, 0, 11, 8)], 1.6, METAL, 'glow');
    });
    b.part(forearm, () => {
      const ring = (y: number, radius: number): Row => boxRing(centre, y, 0.4, radius * grow, radius * grow, radius * grow * 0.58);
      casing(b, [ring(124, 5), ring(125, 7), ring(128.4, 7), ring(129, 5.6), ring(132, 5.6), ring(133, 7.6), ring(137, 7)], [ringLight, tone, tone, gap, ringLight, tone]);
      const face = panelAt([centre + 7 * grow, 138, 0], OUTWARD);
      if (form === 'scrap') for (const y of [139, 143]) barrel(b, [centre, y, 0.4], [centre, y + 2.4, 0.4], turned([[0, 8, 'copper'], [1, 8, 'copper']]), { sides: 8, start: gearPaint('copper'), end: gearPaint('copper') });
      if (form === 'ferro') patch(b, mount(b, face, [0, 4], [11, 11], 3, 1.4, guard), [0, 0], [6, 6], gearPaint('glow'), 0.6);
      if (form === 'duralloy') for (const [y, reach] of [[-6, 9], [1, 13], [8, 16]] as const) fin(b, [spot(face, -3, y, -1), spot(face, 3, y, -1), spot(face, 6, y + 9, reach), spot(face, 2, y + 8, reach - 2)], 1.6, PALE, 'glow');
      if (form === 'sinter') {
        signature(b, form, { ...face, centre: spot(face, 0, 5, -1) }, 11, 15, 0.8);
        band(b, (level, pad) => armRow(body, level, pad), 139, 142, 5, ['gold', 'goldLight']);
      }
      if (form === 'vaultGlass') for (let step = 0; step < 4; step++) {
        const turn = (step / 4) * Math.PI * 2 + 0.4;
        const [x, z] = [Math.cos(turn), Math.sin(turn)];
        shard(b, [centre + x * 9, 139, z * 9], [centre + x * 14, 158, z * 14], 2.4);
      }
    });
  });
};

const leggings = (form: GearForm): Build => (b, body) => {
  const { ring: tone, ringLight, guard } = THREAD[form];
  const main = form === 'scrap' ? 'strap' : form === 'ferro' ? 'coatDeep' : form === 'vaultGlass' ? 'graphiteDeep' : 'cloth';
  const leg = (level: number, pad: number): Row => legRow(body, level, pad);
  trouserLegs(b, body, { main: gearPaint(main), deep: gearPaint(form === 'ferro' ? 'steel' : 'clothDeep'), knee: gearPaint(form === 'ferro' ? 'coat' : 'clothLight') }, { tucked: 36 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    b.part(shin, () => {
      if (form === 'plasteel' || form === 'scrap') plate(b, { outline: [[6, 68, 7], [16, 68, 7], [16, 82, 7], [14, 85, 7], [8, 85, 7], [6, 82, 7]], lift: [0, 0, 4], bevel: 1.4 }, cladLook(form === 'scrap' ? STRAP : FRAME));
      else {
        mount(b, panelAt([11, 77, 5], AHEAD), [0, 0], [11, 14], 4.4, 1.4, FRAME);
        if (form === 'ferro') patch(b, mount(b, panelAt([11, 77, 9], AHEAD), [0, 0], [9, 12], 2.4, 1.4, guard), [0, 0], [5, 2], gearPaint('glow'), 0.6);
        else signature(b, form, panelAt([11, 77, 9], [0, 0.12, 1]), 11, 13, 0.6);
      }
      shell(b, [loop(leg(50, 1.2), form === 'plasteel' ? 'graphiteDeep' : tone), loop(leg(54, 1.2))], { closed: true });
      if (form === 'scrap') for (const level of [41, 60]) band(b, leg, level, level + 4, 1.6, ['cloth', 'strap']);
      if (form === 'duralloy' || form === 'sinter' || form === 'vaultGlass') {
        band(b, leg, 60, 64, 2, [ringLight, tone]);
        patch(b, panelAt([11, 52, legRow(body, 52, 1.2)[0]![2]], AHEAD), [0, 0], [2, 18], gearPaint('glow'), 1);
      }
    });
    b.part(thigh, () => {
      if (form === 'ferro') for (const level of [88, 95, 102]) band(b, leg, level, level + 5, 2, ['main', 'light']);
      if (form === 'sinter') for (const level of [90, 100]) band(b, leg, level, level + 3, 2, ['gold', 'goldLight']);
      if (form === 'duralloy') fin(b, [[20, 106, 5], [19, 92, 3], [28, 100, -20], [26, 110, -14]], 2, PALE, 'glow');
      if (form === 'vaultGlass') for (const [z, foot] of [[7, 88], [-3, 82], [-12, 88]] as const) shard(b, [21, 110, z], [26, foot, z * 1.3], 3);
    });
    pipe(b, [[21, 112, 2], [21.4, 96, 2], [19.4, 77, 3], [21, 58, 0], [19, 38, 0]], { radius: 1.4, sides: 3, paint: (segment) => (form === 'plasteel' || form === 'scrap' ? gearPaint(segment % 2 === 0 ? 'steelLight' : 'hazard') : gearPaint(segment % 2 === 0 ? 'glow' : 'glowDeep')), groups: [JOINT.pelvis, thigh, shin, shin, shin] });
  });
};

const boots = (form: GearForm): Build => (b, body) => {
  const { ring: tone, ringLight } = THREAD[form];
  const upper: Shade = form === 'scrap' ? 'strap' : form === 'ferro' ? 'ink' : 'main';
  const cuff: GearTone = form === 'plasteel' ? 'graphiteDeep' : tone;
  const high = { scrap: -6, ferro: 0, plasteel: 0, duralloy: 6, sinter: 9, vaultGlass: 12 }[form];
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(b, [
      loop(footRow(body, 0, 0.9), form === 'scrap' ? 'strap' : 'rubber', foot),
      loop(toe(4, 1), form === 'scrap' ? 'rubber' : 'glow'),
      loop(toe(5.4, 0.8), [upper, upper, 'graphiteDeep', 'graphite', 'graphiteDeep', upper]),
      loop(footRow(body, 2, 0.6, 1), [form === 'scrap' ? 'cloth' : ringLight, 'graphite', 'graphite', 'graphite', 'graphite', 'graphite']),
      loop(shaftRow(body, 24, 2.8), ['graphiteLight', 'graphite', 'graphiteDeep', 'graphiteDeep', 'graphiteDeep', 'graphite'], shin),
      loop(shaftRow(body, 38 + high, 4.6), upper, shin),
      loop(shaftRow(body, 40 + high, 4.6), cuff, shin),
      loop(shaftRow(body, 38 + high, 0.4)),
    ], { closed: true, flat: true });
    b.part(foot, () => {
      b.polygon([...footRow(body, 0, 0.9)].reverse(), gearPaint('rubber'));
      b.newSurface();
      const flank = panelAt([18.4, 9, -4], OUTWARD);
      if (form === 'ferro') patch(b, mount(b, flank, [0, 0], [10, 8], 2, 1, THREAD.ferro.guard), [0, 0], [5, 2], gearPaint('glow'), 0.6);
      if (form === 'duralloy') fin(b, [[18, 17, -1], [18, 6, -7], [27, 18, -24], [24, 26, -16]], 1.8, PALE, 'glow');
      if (form === 'sinter') spike(b, [11, 9, 17], [11, 21, 29], 3.4, ['gold', 'goldLight']);
      if (form === 'vaultGlass') {
        shard(b, [11, 9, 16], [11, 19, 30], 3, ['goldLight', 'gold', 'gold']);
        shard(b, [18, 16, -6], [27, 34, -16], 2.8);
      }
    });
    if (form === 'sinter') b.part(shin, () => { for (const y of [32, 41]) spike(b, [20, y, -4], [29, y + 7, -9], 2.4, ['dark', 'edge']); });
  });
};

export const CONDUITS = perForm(conduits);
export const LEGGINGS = perForm(leggings);
export const BOOTS = perForm(boots);
