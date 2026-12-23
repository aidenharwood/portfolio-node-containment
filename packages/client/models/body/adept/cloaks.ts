import type { Point } from '../../../src/lowpoly/model.ts';
import { JOINT } from '../../../src/lowpoly/joints.ts';
import type { ModelBuilder } from '../../kit/builder.ts';
import { barrel, disc, hoop, louvres, panelAt, patch, pipe, plate, spot, symbol, type Panel } from '../../kit/hardware.ts';
import { block, BRIGHT, cladLook, FRAME, PALE, prism, SHELL, toneBy, turned } from '../cladding.ts';
import type { Build, Tiered } from '../forms.ts';
import type { Frame, Row } from '../frame.ts';
import { CRYSTAL, GOLD, shard, SOLID_CRYSTAL, spike } from '../ornament.ts';
import { AHEAD, BEHIND, gearPaint, type GearTone } from '../plating.ts';

const slimOf = (body: Frame): number => (body.physique === 'female' ? 0.9 : 1);

interface Hang {
  readonly hem: readonly number[];
  readonly spread: number;
  readonly tones: readonly GearTone[];
  readonly border: GearTone;
  readonly lining: GearTone;
}

const DROP = [192, 178, 154, 122] as const;

function hanging(b: ModelBuilder, body: Frame, { hem, spread, tones, border, lining }: Hang): void {
  const slim = slimOf(body);
  const columns = hem.length;
  const at = (column: number, level: number): Point => {
    const across = 1 - (column / (columns - 1)) * 2;
    const fall = 192 - level;
    return [across * (20 + fall * 0.08 * spread) * slim, level, -19 - Math.min(6, fall * 0.4) - fall * 0.05 + 6 * across * across - (column % 2) * 2.2];
  };
  b.part(JOINT.drape, () => {
    const rows = [hem.map((foot, column) => at(column, foot)), hem.map((foot, column) => at(column, foot + 5)), ...[...DROP].reverse().map((level) => hem.map((_, column) => at(column, level)))];
    b.newSurface();
    b.sheet({ rows, paint: (band, column) => ({ ...gearPaint(band === 0 ? border : tones[(column + band * 3) % tones.length]!), flat: true }), lining: gearPaint(lining) });
    b.newSurface();
  });
}

const tarpaulin: Build = (b, body) => {
  hanging(b, body, { hem: [104, 90, 100, 82, 94, 78, 98, 88], spread: 1, tones: ['main', 'strap', 'main', 'cloth', 'deep'], border: 'strap', lining: 'clothDeep' });
  b.part(JOINT.chest, () => {
    pipe(b, [[-20, 193, -13], [-10, 197, -18], [0, 197, -20], [10, 197, -18], [20, 193, -13]], { radius: 3, sides: 5, paint: (segment) => gearPaint(segment % 2 ? 'strap' : 'clothLight', { flat: true }) });
    b.mirror(() => pipe(b, [[20, 193, -13], [19, 193, 4], [9, 187, 14], [0, 184, 17]], { radius: 1.6, sides: 4, paint: gearPaint('strap') }));
    barrel(b, [0, 184, 16], [0, 184, 20], turned([[0, 4, 'copper'], [1, 3.4, 'copper']]), { sides: 7, end: gearPaint('glow'), flat: true });
  });
  b.part(JOINT.drape, () => {
    const rear = panelAt([0, 150, -30.6], BEHIND);
    patch(b, rear, [9, 8], [13, 16], gearPaint('steelLight', { priority: 2 }), 0.8);
    patch(b, rear, [-8, -10], [15, 11], gearPaint('cloth', { priority: 2 }), 0.8);
    for (const [x, y] of [[4, 14], [14, 2]] as const) patch(b, rear, [x, y], [3, 3], gearPaint('strap', { priority: 3 }), 1.4);
  });
};

const baffles: Build = (b, body) => {
  const slim = slimOf(body);
  b.part(JOINT.chest, () => {
    block(b, [-10, 160, -28], [10, 194, -13], 2.4, { face: 'coat', top: 'coatLight', under: 'coatDeep', side: 'coatDeep' });
    const rear = panelAt([0, 180, -28], BEHIND);
    disc(b, rear, 6, 10, gearPaint('graphiteDeep'), 0.6);
    disc(b, rear, 4, 8, gearPaint('glow'), 1);
  });
  for (const [index, foot] of [150, 126, 102, 80].entries()) {
    const [wide, back, tall] = [(20 + index * 3) * slim, 29 + index * 2.4, 25];
    b.part(JOINT.drape, () => {
      plate(b, { outline: [[-wide, foot, -back - 1.4], [wide, foot, -back - 1.4], [wide - 2, foot + tall, -back + 1], [-wide + 2, foot + tall, -back + 1]], lift: [0, 0, -4], bevel: 2 }, cladLook(index % 2 ? { face: 'ink', top: 'ink', under: 'steel', side: 'steel' } : SHELL));
      patch(b, panelAt([0, foot + 4, -back - 5], BEHIND), [0, 0], [wide * 1.6, 2], gearPaint('glow'), 1);
    });
  }
};

const SLAT = { face: 'graphiteLight', top: 'steel', under: 'graphiteDeep', side: 'graphite' } as const;
const SLATS: readonly (readonly [x: number, wide: number, foot: number, lean: number])[] = [[-25, 11, 104, -3], [-12.5, 11, 88, -1.5], [0, 11, 80, 0], [12.5, 11, 88, 1.5], [25, 11, 104, 3]];

const slats: Build = (b, body) => {
  const slim = slimOf(body);
  b.part(JOINT.chest, () => {
    block(b, [-9, 156, -30], [9, 192, -13], 2.4, FRAME);
    const rear = panelAt([0, 174, -30], BEHIND);
    symbol(b, rear, 'eye', { cell: 2, y: 8, lift: 0.8 }, gearPaint('glow'));
    louvres(b, rear, [0, -9], [11, 8], 3, gearPaint('graphiteLight'), 0.6);
    b.mirror(() => prism(b, [[[8, 184, -19], [8, 190, -19], [8, 190, -26], [8, 184, -26]], [[34 * slim, 182, -14], [34 * slim, 188, -14], [34 * slim, 188, -20], [34 * slim, 182, -20]]], toneBy(PALE), [null, 'steel']));
  });
  for (const [x, wide, foot, lean] of SLATS) {
    const back = -32 + Math.abs(x) * 0.3;
    const at = (y: number, drift: number, push: number, depth: number): Row => {
      const [left, right, z] = [(x - wide / 2) * slim + drift, (x + wide / 2) * slim + drift, back - push];
      return [[left, y, z], [right, y, z], [right, y, z - depth], [left, y, z - depth]];
    };
    const middle = (184 + foot) / 2 - 4;
    b.part(JOINT.drape, () => {
      prism(b, [at(middle + 4, lean * 0.5, 3, 3), at(184, 0, 0, 3)], toneBy(SLAT), ['graphiteDeep', 'graphiteLight']);
      prism(b, [at(foot, lean, 7, 3), at(middle, lean * 0.5, 3.4, 3)], toneBy(SLAT), ['graphiteDeep', 'graphiteLight']);
      const face = (y: number, push: number, drift: number): Panel => panelAt([x * slim + drift, y, back - push - 3], BEHIND);
      louvres(b, face((middle + 184) / 2 + 2, 1.6, lean * 0.25), [0, 0], [wide * slim - 4, 16], 3, gearPaint('graphiteDeep'), 1.2);
      patch(b, face(foot + 7, 6.6, lean * 0.9), [0, 0], [wide * slim - 4, 3], gearPaint('glow'), 1.4);
    });
  }
};

const manta: Build = (b, body) => {
  const slim = slimOf(body);
  b.part(JOINT.chest, () => {
    const spine = [[-6, 150], [6, 150], [9, 172], [5, 196], [-5, 196], [-9, 172]] as const;
    prism(b, [[-18, 0], [-27, 0], [-31, 3]].map(([z, cut]) => spine.map(([x, y]): Point => [x * (1 - cut! / 10), y, z!])), toneBy(BRIGHT), ['graphiteDeep', 'light']);
    for (const y of [160, 170, 180]) patch(b, panelAt([0, y, -31], BEHIND), [0, 0], [6, 3], gearPaint('glow'), 0.8);
  });
  b.part(JOINT.drape, () => {
    b.mirror(() => {
      const ribs: readonly (readonly [Point, Point])[] = [[[5, 194, -25], [47, 206, -40]], [[7, 184, -27], [63, 168, -50]], [[8, 172, -28], [58, 130, -52]], [[7, 160, -28], [40, 98, -48]], [[4, 150, -27], [15, 76, -44]]];
      const edge = ([root, tip]: readonly [Point, Point]): Row => [root, [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2 + 2, (root[2] + tip[2]) / 2 - 3], tip].map(([x, y, z]): Point => [x * slim, y, z]);
      b.newSurface();
      b.sheet({ rows: ribs.map(edge).reverse(), paint: (band, column) => ({ ...gearPaint((band + column) % 2 ? 'main' : 'deep'), flat: true }), lining: gearPaint('clothDeep') });
      b.newSurface();
      for (const rib of ribs) pipe(b, edge(rib), { radius: [2, 1.4, 0.6], sides: 3, paint: (segment) => gearPaint(segment ? 'glow' : 'glowDeep') });
    });
    pipe(b, [[0, 150, -29], [0, 112, -40], [0, 78, -46], [0, 56, -58]], { radius: [3.4, 2.4, 1.6, 0.5], sides: 5, paint: (segment) => gearPaint(segment === 2 ? 'glow' : 'light', { flat: true }) });
  });
};

const tattered: Build = (b, body) => {
  hanging(b, body, { hem: [84, 54, 78, 46, 70, 40, 72, 48, 80, 56, 86], spread: 1.7, tones: ['graphite', 'main', 'graphiteDeep', 'graphite', 'deep'], border: 'glow', lining: 'main' });
  b.part(JOINT.chest, () => {
    const wheel = panelAt([0, 180, -36], BEHIND);
    hoop(b, wheel, [17, 21], 3, 12, { face: gearPaint('gold'), back: gearPaint('gold'), outer: gearPaint('goldLight'), inner: gearPaint('gold') });
    barrel(b, [0, 180, -36], [0, 180, -39], turned([[0, 13, 'graphiteDeep'], [1, 13, 'graphiteDeep']]), { sides: 10, start: gearPaint('graphiteDeep'), end: gearPaint('graphiteDeep') });
    symbol(b, wheel, 'eye', { cell: 2.6, lift: 3.6 }, gearPaint('glow'));
    symbol(b, panelAt([0, 180, -36], AHEAD), 'eye', { cell: 2.6, lift: 0.6 }, gearPaint('glow'));
    for (let step = 0; step < 9; step++) {
      const turn = (step / 9) * Math.PI * 2 + Math.PI / 2;
      const [x, y] = [Math.cos(turn), Math.sin(turn)];
      spike(b, spot(wheel, x * 20, y * 20, 1.5), spot(wheel, x * 36, y * 36, 3), 2.8, step % 2 ? ['gold', 'edge'] : ['gold', 'glow']);
    }
    b.mirror(() => {
      pipe(b, [[8, 186, -20], [12, 184, -30], [15, 182, -35]], { radius: 2, sides: 4, paint: gearPaint('gold') });
      spike(b, [18, 192, -12], [31, 210, -20], 4, ['dark', 'edge'], 5);
    });
  });
};

const monoliths: Build = (b, body) => {
  hanging(b, body, { hem: [62, 52, 58, 48, 58, 52, 62], spread: 1.2, tones: ['edge', 'light'], border: 'gold', lining: 'glass' });
  b.part(JOINT.chest, () => {
    const centre: Point = [0, 176, -40];
    const heart = panelAt([0, 184, -30], BEHIND);
    plate(b, { outline: [[-8, 0], [0, -12], [8, 0], [0, 12]].map(([x, y]) => spot(heart, x!, y!)), lift: [0, 0, -5], bevel: 1.6 }, cladLook(GOLD));
    disc(b, heart, 3.4, 8, gearPaint('glowLight'), 5.8);
    for (const lean of [0, 0.44, -0.44, 0.88, -0.88, 1.32, -1.32]) {
      const [out, up] = [Math.sin(lean), Math.cos(lean)];
      const place = (across: number, along: number, back = 0): Point => [centre[0] + out * along + up * across, centre[1] + up * along - out * across, centre[2] - Math.abs(lean) * 3 - back];
      const [near, far, wide] = [26, 72 + Math.min(1, Math.abs(lean)) * 12, 6.4];
      const tones = Math.abs(lean) === 0.44 || Math.abs(lean) === 1.32 ? BRIGHT : GOLD;
      plate(b, { outline: [place(0, near), place(wide, near + 14), place(wide * 0.8, far - 12), place(0, far), place(-wide * 0.8, far - 12), place(-wide, near + 14)], lift: [0, 0, -3.4], bevel: 1.2 }, cladLook(tones));
      const eye = panelAt(place(0, (near + far) / 2 + 4, 3.4), BEHIND, [out, up, 0]);
      plate(b, { outline: [[-3, 0], [0, -8], [3, 0], [0, 8]].map(([x, y]) => spot(eye, x!, y!)), lift: [0, 0, -1.4] }, { face: gearPaint('glow'), side: gearPaint('glow') });
      patch(b, panelAt(place(0, (near + far) / 2 + 4, 0), AHEAD, [out, up, 0]), [0, 0], [4, 12], gearPaint('glow'), 0.8);
    }
    b.mirror(() => {
      shard(b, [13, 190, -20], [26, 206, -28], 3.6, CRYSTAL);
      shard(b, [17, 184, -18], [34, 190, -28], 3.4, SOLID_CRYSTAL);
    });
  });
};

export const CLOAKS: Tiered = { scrap: tarpaulin, ferro: baffles, plasteel: slats, duralloy: manta, sinter: tattered, vaultGlass: monoliths };
