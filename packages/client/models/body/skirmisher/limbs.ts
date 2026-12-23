import type { GearForm } from '@containment/shared';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import { SLOT } from '../../../src/lowpoly/gearColours.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { panelAt, patch, plate, spot } from '../../kit/hardware.ts';
import { fist, footRow, shaftRow, trouserLegs } from '../body.ts';
import { block, BRIGHT, cladLook, CLOTH, FRAME, METAL, mount, OUTWARD, PALE, SHELL, type Cladding } from '../cladding.ts';
import { perForm, type Build, type Tiered } from '../forms.ts';
import { ARM, armRow, LEG, legRow, limbOf, moved, torsoRow, type Fit, type Frame, type Row } from '../frame.ts';
import { band, fin, GOLD, shard, signature, spike, STRAP } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, gripOf, loop, shell, type GearTone } from '../plating.ts';

interface Trim {
  readonly wrap: GearTone;
  readonly bright: GearTone;
  readonly plate: Cladding;
  readonly fitting: Cladding;
}

const TRIM: Tiered<Trim> = {
  scrap: { wrap: 'strap', bright: 'cloth', plate: SHELL, fitting: STRAP },
  ferro: { wrap: 'graphiteDeep', bright: 'ink', plate: SHELL, fitting: FRAME },
  plasteel: { wrap: 'graphiteDeep', bright: 'ink', plate: BRIGHT, fitting: METAL },
  duralloy: { wrap: 'graphite', bright: 'glow', plate: BRIGHT, fitting: PALE },
  sinter: { wrap: 'main', bright: 'glow', plate: SHELL, fitting: METAL },
  vaultGlass: { wrap: 'gold', bright: 'glow', plate: BRIGHT, fitting: GOLD },
};

const gloves = (form: GearForm): Build => (b, body) => {
  const { wrap, plate: cladding, fitting, bright } = TRIM[form];
  const fingers = form === 'scrap' || form === 'plasteel' ? SLOT.skin : gearPaint(form === 'ferro' ? 'main' : form === 'vaultGlass' ? 'light' : 'graphiteDeep').colour;
  const outer = armRow(body, 139, 3.4)[ARM.outer]![0];
  const arm = (level: number, pad: number): Row => armRow(body, level, pad);
  b.mirror((side) => {
    const { forearm, hand } = limbOf(side);
    b.part(hand, () => {
      fist(b, body, { palm: gearPaint('rubber'), back: gearPaint(form === 'scrap' ? 'strap' : 'graphite'), fingers: { colour: fingers } }, 0.6);
      const [x, y, z] = gripOf(body).map(Math.abs) as [number, number, number];
      const back = panelAt([x + 3.6, y + 3, z + 0.6], OUTWARD);
      const face = mount(b, back, [0, 0], form === 'plasteel' ? [10, 6] : [11, 9], 2.6, 1, cladding);
      if (form === 'sinter') for (const lane of [-4, 0, 4]) spike(b, spot(face, lane, -2, -1), spot(face, lane, -13, 3), 1.6, ['dark', 'edge']);
      if (form === 'duralloy' || form === 'vaultGlass') patch(b, face, [0, 0], [6, 2], gearPaint('glow'), 0.6);
    });
    b.part(forearm, () => {
      band(b, arm, 124.5, 131, 2.5, [wrap === 'strap' ? 'strap' : 'graphiteLight', 'graphiteDeep']);
      const face = panelAt([outer - 2, 139, 0], OUTWARD);
      if (form === 'scrap') for (const level of [133.5, 140]) band(b, arm, level, level + 3.4, 2, ['cloth', 'strap']);
      if (form === 'ferro') band(b, arm, 134, 144, 2.4, ['main', bright]);
      if (form === 'duralloy') {
        mount(b, face, [0, 0], [11, 18], 3, 1.2, cladding);
        fin(b, [spot(face, -4, 6, 2), spot(face, -4, -8, 2), spot(face, 8, 14, 9), spot(face, 2, 12, 5)], 1.8, METAL, 'glow');
      }
      if (form === 'sinter') {
        mount(b, face, [0, 0], [11, 18], 3, 1.2, FRAME);
        fin(b, [spot(face, 0, 9, 3), spot(face, 3, 7, 3), spot(face, 4, -14, 9), spot(face, 1, -24, 10), spot(face, -1, -10, 6)], 1.8, METAL, 'glow');
      }
      if (form === 'vaultGlass') {
        mount(b, face, [0, 0], [10, 16], 2.6, 1.2, fitting);
        for (const [lane, reach] of [[-4, 12], [0, 20], [4, 14]] as const) shard(b, spot(face, lane, 2, 1), spot(face, lane * 1.6 + 2, reach, 7), 2.6);
      }
    });
  });
  if (form !== 'plasteel' && form !== 'ferro') return;
  b.part(JOINT.forearmL, () => {
    const face = mount(b, panelAt([outer - 1.6, 140, 0.4], OUTWARD), [0, 0], [11, 13], 4, 1.2, FRAME);
    patch(b, face, [0, 1.6], [7, 6], gearPaint('glow'), 0.6);
    patch(b, face, [0, -3.6], [7, 1.6], gearPaint('steelLight'), 0.6);
  });
};

function sash(b: ModelBuilder, body: Frame, tone: GearTone, foot: number, x = -9, wide = 4): void {
  const front = torsoRow(body, 129, 3)[0]![2];
  const tail = [[x - wide / 2, 126, front], [x + wide / 2, 126, front], [x + wide / 2 - 1, foot, front + 7], [x - wide / 2 - 1, foot, front + 7]] as const satisfies Row;
  b.newSurface();
  b.facet(tail, AHEAD, gearPaint(tone, { flat: true }));
  b.facet(tail, BEHIND, gearPaint(tone, { flat: true }));
  b.newSurface();
}

const fatigues = (form: GearForm): Build => (b, body) => {
  const { wrap, bright, plate: cladding, fitting } = TRIM[form];
  const { pelvis } = JOINT;
  const on = (level: Fit, pad: Fit): Row => torsoRow(body, level, pad);
  const leg = (level: number, pad: number): Row => legRow(body, level, pad);
  trouserLegs(b, body, { main: gearPaint(form === 'scrap' ? 'strap' : 'cloth'), deep: gearPaint('clothDeep'), knee: gearPaint('clothLight') }, { tucked: 31 });
  b.mirror((side) => {
    const { thigh, shin } = limbOf(side);
    shell(b, [loop(on(126, 1), 'graphiteDeep', pelvis), loop(on(126, 3), form === 'scrap' ? 'strap' : 'graphite'), loop(on(133, 3), 'graphiteLight'), loop(on(134, 0.8))], { flat: true });
    b.part(shin, () => {
      if (form === 'plasteel') plate(b, { outline: [[5, 68, 6], [17, 68, 6], [18, 80, 6], [15, 85, 6], [7, 85, 6], [4, 80, 6]], lift: [0, 0, 7], bevel: 2 }, cladLook(side === 1 ? BRIGHT : FRAME));
      else if (form !== 'scrap' || side === 1) {
        mount(b, panelAt([11, 77, 4], AHEAD), [0, 0], [12, 14], 6, 1.6, FRAME);
        signature(b, form, panelAt([11, 77, 9.6], [0, 0.12, 1]), 13, 14, 0.7);
      }
      band(b, leg, 72, 76, 1.8, [wrap === 'gold' ? 'gold' : 'graphiteDeep', 'graphiteDeep']);
      band(b, leg, 43, 47, 1.4, [bright, bright]);
      if (form === 'scrap') for (const level of [36, 56]) band(b, leg, level, level + 4, 1.6, ['cloth', 'strap']);
      if (form === 'ferro') patch(b, panelAt([leg(58, 0)[LEG.frontOuter]![0], 58, 2], OUTWARD), [0, 0], [3, 22], gearPaint('ink'), 1);
      if (form === 'duralloy' || form === 'sinter' || form === 'vaultGlass') {
        plate(b, { outline: [[6, 40, 6], [16, 40, 6], [18, 62, 7], [11, 67, 8], [4, 62, 7]], lift: [0, 0, 3.4], bevel: 1.4 }, cladLook(cladding));
        patch(b, panelAt([11, 52, 9.8], AHEAD), [0, 0], [2, 16], gearPaint('glow'), 0.6);
      }
    });
    b.part(thigh, () => {
      const out = legRow(body, 96, 0.8)[LEG.frontOuter]!;
      if (side === 1) {
        const cargo = mount(b, panelAt([out[0] - 1.4, 93, -1], OUTWARD), [0, 0], [13, 15], 4.6, 1.2, form === 'scrap' ? { ...CLOTH, face: 'main' } : form === 'vaultGlass' || form === 'sinter' ? cladding : CLOTH);
        patch(b, cargo, [0, 4], [12, 2], gearPaint('graphiteDeep'), 0.6);
        if (form === 'sinter') for (const lane of [-4, 0, 4]) fin(b, [spot(cargo, lane - 1.4, 9, 1), spot(cargo, lane + 1.4, 9, 1), spot(cargo, lane + 1.4, -3, 1.6), spot(cargo, lane, -9, 1.6), spot(cargo, lane - 1.4, -3, 1.6)], 1.4, METAL, 'steelLight');
        return;
      }
      for (const level of [90, 103]) band(b, leg, level, level + 3, 1.8, [form === 'scrap' ? 'strap' : form === 'vaultGlass' ? 'gold' : 'graphiteDeep', 'graphiteDeep']);
      const holster = mount(b, panelAt([out[0] - 0.6, 95, 0], OUTWARD), [0, 0], [9, 22], 5, 1.4, form === 'scrap' ? STRAP : FRAME);
      patch(b, holster, [0, -7], [5, 2], gearPaint(form === 'plasteel' || form === 'ferro' ? 'hazard' : 'glow'), 0.6);
      mount(b, panelAt([out[0] + 1, 110, -1], OUTWARD), [0, 0], [6, 9], 3, 0.8, METAL);
    });
  });
  b.part(pelvis, () => {
    const waist = panelAt([0, 129.5, on(129, 3)[0]![2] - 1], AHEAD);
    const buckle = mount(b, waist, [0, 0], [9, 8], 3, 1, fitting);
    patch(b, buckle, [0, 0], [4, 2], gearPaint(form === 'scrap' ? 'steelLight' : 'glow'), 0.6);
    mount(b, waist, [12, -1], [9, 10], 3, 1, CLOTH);
    if (form === 'scrap') mount(b, waist, [-12, -2], [10, 12], 4, 1, { ...CLOTH, face: 'main' });
    if (form !== 'vaultGlass') sash(b, body, form === 'sinter' ? 'main' : 'graphiteDeep', form === 'sinter' ? 78 : 100);
    if (form === 'sinter') sash(b, body, 'main', 84, 9, 5);
    if (form === 'vaultGlass') b.mirror(() => {
      for (const [x, z, foot] of [[20, 9, 96], [23, 0, 90], [20, -10, 94]] as const) shard(b, [x, 126, z], [x * 1.24, foot, z * 1.3], 3.6);
    });
  });
};

const SOLES: Tiered<readonly [sole: GearTone, side: GearTone, flash: GearTone]> = {
  scrap: ['rubber', 'rubber', 'strap'],
  ferro: ['ink', 'ink', 'main'],
  plasteel: ['graphiteDeep', 'ink', 'glow'],
  duralloy: ['glow', 'graphiteLight', 'glow'],
  sinter: ['graphiteDeep', 'main', 'glow'],
  vaultGlass: ['glow', 'gold', 'glow'],
};

const treads = (form: GearForm): Build => (b, body) => {
  const [sole, wall, flash] = SOLES[form];
  const { wrap } = TRIM[form];
  const high = form === 'scrap' || form === 'plasteel' ? 0 : form === 'ferro' ? 4 : 10;
  b.mirror((side) => {
    const { shin, foot } = limbOf(side);
    const toe = (lift: number, pad: number): Row => moved(footRow(body, 1, pad), 0, lift - 5, 0);
    shell(b, [
      loop(footRow(body, 0, 1.2), sole, foot),
      loop(toe(2, 1.4), wall),
      loop(toe(5, 1.4), [wall, flash, flash, wall, wall, wall]),
      loop(toe(7, 1.2), 'graphiteDeep'),
      loop(toe(8, 0.8), form === 'scrap' ? ['strap', 'main', 'cloth', 'main', 'cloth', 'strap'] : ['main', 'main', 'cloth', 'main', 'cloth', 'cloth']),
      loop(footRow(body, 2, 0.8, 2), ['cloth', 'graphite', 'graphite', 'main', 'graphite', 'graphite']),
      loop(shaftRow(body, 24, 2.6), 'graphiteDeep', shin),
      loop(shaftRow(body, 29 + high * 0.6, 3.4), form === 'scrap' ? 'strap' : 'main', shin),
      loop(shaftRow(body, 35 + high, 4), wrap === 'gold' ? 'gold' : 'clothDeep', shin),
      loop(shaftRow(body, 35 + high, 0)),
    ], { closed: true, flat: true });
    b.part(foot, () => {
      b.polygon([...footRow(body, 0, 1.2)].reverse(), gearPaint('graphiteDeep'));
      b.newSurface();
      const flank = panelAt([18.4, 8, -4], OUTWARD);
      if (form === 'scrap') for (const z of [4, 11]) block(b, [4, 9, z], [18, 13.4, z + 3], 0, STRAP);
      if (form === 'ferro') patch(b, flank, [0, 1], [11, 3], gearPaint('glow'), 0.8);
      if (form === 'duralloy') fin(b, [[18, 18, -2], [18, 5, -7], [24, 22, -26], [21, 24, -14]], 2, METAL, 'glow');
      if (form === 'sinter') {
        plate(b, { outline: [[5, 9, 14], [17, 9, 14], [15, 5, 23], [7, 5, 23]], lift: [0, 2, 1], bevel: 0.8 }, cladLook(METAL));
        spike(b, [17, 16, -8], [22, 21, -22], 2.4, ['dark', 'edge']);
        spike(b, [11, 14, -11], [11, 18, -24], 2.4, ['dark', 'edge']);
      }
      if (form === 'vaultGlass') for (const [y, z, up] of [[16, -7, 32], [11, -9, 22]] as const) shard(b, [18, y, z], [27, up, z - 14], 2.8);
    });
  });
};

export const GLOVES = perForm(gloves);
export const FATIGUES = perForm(fatigues);
export const TREADS = perForm(treads);
