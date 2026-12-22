import type { ModelBuilder, Point } from '../builder.ts';
import { barrel, decal, panelAt, patch, plate, stencil, symbol, type Outline } from '../hardware.ts';
import { card, clear, creature, crisp, cube, each, ease, FULL, gem, knock, limb, loft, shine, spike, strideAt, tint, wave, type Act } from './kit.ts';

const RAT = {
  back: tint('#5c4c41'),
  coat: tint('#786657'),
  flank: tint('#8f7c6b'),
  belly: tint('#ab9883'),
  skin: tint('#c98a86'),
  skinDeep: tint('#9c5f60'),
  nose: tint('#3a2524'),
  tag: tint('#e6b422'),
  ink: tint('#231c14'),
  tooth: tint('#e8dcbc'),
  eye: shine('#ff5a4e'),
};

const RAT_LEGS = ['frontL', 'frontR', 'backL', 'backR'] as const;
const ratHip = (name: (typeof RAT_LEGS)[number]): Point => {
  const side = name.endsWith('L') ? 1 : -1;
  return name.startsWith('front') ? [side * 7, 14, 15] : [side * 9, 15, -20];
};

export const canalRat = creature({
  height: 0.34,
  reach: 0.7,
  bones: {
    body: [null, [0, 16, 2]],
    rump: ['body', [0, 18, -10]],
    head: ['body', [0, 20, 20]],
    jaw: ['head', [0, 16, 27]],
    tail: ['rump', [0, 14, -34]],
    tailMid: ['tail', [0, 9, -52]],
    tailTip: ['tailMid', [0, 6, -68]],
    ...each(RAT_LEGS, (name) => [name.startsWith('front') ? 'body' : 'rump', ratHip(name)] as const),
  },
  build: (b, on, joint) => {
    const coat = (_: number, sector: number) => [RAT.back, RAT.coat, RAT.flank, RAT.belly][sector]!;
    loft(b, [
      { at: [0, 15, -36], wide: 3, up: 4, joint: joint('rump') },
      { at: [0, 17, -29], wide: 11, up: 11, down: 10, joint: joint('rump') },
      { at: [0, 19, -16], wide: 14, up: 15, down: 13, joint: joint('rump') },
      { at: [0, 18, 1], wide: 11, up: 12, down: 11, joint: joint('body') },
      { at: [0, 18, 14], wide: 9, up: 10, down: 9, joint: joint('body') },
      { at: [0, 20, 23], wide: 7, up: 7, down: 6, joint: joint('head') },
    ], { paint: coat });
    on('head', () => {
      loft(b, [
        { at: [0, 21, 18], wide: 8, up: 7, down: 6 },
        { at: [0, 21, 28], wide: 9, up: 7, down: 5 },
        { at: [0, 19, 37], wide: 5, up: 5, down: 3 },
        { at: [0, 17, 46], wide: 2.4, up: 2.6, down: 1.6 },
      ], { paint: coat, start: RAT.back, end: RAT.nose });
      b.mirror((side) => {
        card(b, [[5, 25, 23], [11, 27, 20], [14, 34, 18], [10, 38, 18], [5, 34, 20]], [0.2, 0.2, 1], RAT.skin, RAT.skinDeep);
        gem(b, [6.4, 23.5, 32], [1.7, 1.9, 1.9], RAT.eye, 5);
        if (side === 1) decal(b, panelAt([11, 31, 19.4], [0.2, 0.2, 1]), [[-2, -4], [3, -4], [3, 2], [-2, 2]], RAT.tag, 0.5);
        for (const lean of [-1, 0, 1]) limb(b, [[2.5, 17, 43], [12, 17 + lean * 4, 41]], [0.3, 0.1], RAT.nose, { sides: 3 });
      });
    });
    on('jaw', () => {
      loft(b, [{ at: [0, 15, 27], wide: 5, up: 1.5, down: 2 }, { at: [0, 14, 38], wide: 2, up: 1, down: 1 }], { paint: RAT.skinDeep, sides: 6, end: RAT.skinDeep });
      cube(b, [0, 16, 41], [2.4, 4, 1], 0, RAT.tooth);
    });
    limb(b, [[0, 15, -33], [0, 11, -44], [0, 9, -52], [0, 7, -61], [0, 6, -68], [0, 6, -84]], [3.2, 2.6, 2.2, 1.8, 1.4, 0.4], (segment) => (segment % 2 ? RAT.skinDeep : RAT.skin), { sides: 5, groups: [joint('rump'), joint('tail'), joint('tailMid'), joint('tailMid'), joint('tailTip'), joint('tailTip')] });
    for (const name of RAT_LEGS) on(name, () => {
      const [x, y, z] = ratHip(name);
      const front = name.startsWith('front');
      limb(b, [[x, y + 2, z], [x * 1.25, 6, z + (front ? 1 : 5)], [x * 1.3, 2, z + 1]], front ? [4, 2.4, 1.8] : [6.5, 3, 1.8], (segment) => (segment ? RAT.skinDeep : RAT.coat), { sides: 5 });
      cube(b, [x * 1.3, 1.2, z + 4], [4.6, 2.4, 9], 0, crisp(RAT.skin));
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 0.42;
    knock(act, 'body', { lunge: 26, rise: 6, recoil: 9, sink: 5, roll: 1.35, tilt: 0.6 });
    act.shift('body', 0, pace * 1.6 * Math.abs(wave(run)), 0);
    act.turn('body', pace * 0.1 * wave(run) - 0.25 * strike, 0, 0);
    act.turn('rump', -pace * 0.2 * wave(run), pace * 0.1 * wave(run / 2));
    const sniff = (1 - pace) * Math.sin(time * 1.3);
    act.turn('head', -0.18 * Math.max(0, sniff) + pace * 0.1 * wave(run + 0.3) + 0.3 * strike, (1 - pace) * 0.35 * Math.sin(time * 0.7));
    act.turn('jaw', 0.1 + 0.5 * Math.max(0, strike) + (1 - pace) * 0.05 * Math.sin(time * 14));
    RAT_LEGS.forEach((name, index) => {
      const lead = name.startsWith('front') ? 0 : 0.5;
      act.turn(name, pace * 0.95 * wave(run + lead + (index % 2) * 0.12) - dying * 0.9);
    });
    (['tail', 'tailMid', 'tailTip'] as const).forEach((name, index) => act.turn(name, 0.05 + pace * 0.12, (0.16 + pace * 0.2) * Math.sin(time * 2.1 + pace * run * FULL * 0.5 - index * 0.9)));
  },
});

const MITE = {
  shell: tint('#5f7048'),
  shellLight: tint('#8a9d63'),
  shellDeep: tint('#3c4a30'),
  under: tint('#252c20'),
  leg: tint('#4b5a39'),
  legLight: tint('#6f8052'),
  jaw: tint('#15180f'),
  glow: shine('#9dff36'),
  sac: clear('#b8ff62', 0.7),
};

const CRAWL_LEGS = ['l1', 'l2', 'l3', 'r1', 'r2', 'r3'] as const;
type CrawlLeg = (typeof CRAWL_LEGS)[number];
type CrawlShin = `${CrawlLeg}Shin`;
const CRAWL_SHINS = CRAWL_LEGS.map((name) => `${name}Shin` as const);
const sideOf = (name: string): 1 | -1 => (name.startsWith('l') ? 1 : -1);
const rankOf = (name: string): number => Number(name[1]) - 1;

interface CrawlLimb {
  readonly hip: readonly [number, number, readonly [number, number, number]];
  readonly knee: readonly [number, number, readonly [number, number, number]];
  readonly foot: readonly [number, readonly [number, number, number]];
}

const crawlPoints = ({ hip, knee, foot }: CrawlLimb, name: string): readonly [Point, Point, Point] => {
  const [side, rank] = [sideOf(name), rankOf(name)];
  return [[side * hip[0], hip[1], hip[2][rank]!], [side * knee[0], knee[1], knee[2][rank]!], [side * foot[0], 0, foot[1][rank]!]];
};

const crawlBones = (limbs: CrawlLimb): Record<CrawlLeg, readonly ['body', Point]> & Record<CrawlShin, readonly [CrawlLeg, Point]> => ({
  ...each(CRAWL_LEGS, (name) => ['body', crawlPoints(limbs, name)[0]] as const),
  ...each(CRAWL_SHINS, (name) => [name.slice(0, 2) as CrawlLeg, crawlPoints(limbs, name)[1]] as const),
});

function crawl<K extends string>(act: Act<K | CrawlLeg | CrawlShin>, cycle: number, sweep: number, lift: number): void {
  for (const name of CRAWL_LEGS) {
    const [side, rank] = [sideOf(name), rankOf(name)];
    const phase = cycle + (((rank + (side === 1 ? 0 : 1)) % 2) * 0.5 + rank * 0.06);
    const step = strideAt(phase, 0.55, 1, 1);
    const [fold, twitch] = [ease(act.dying), (1 - act.pace) * 0.4 * Math.max(0, Math.sin(act.time * 1.3 + rank * 2.1 + side) - 0.8)];
    act.turn(name, 0, -side * act.pace * sweep * step.forward, side * (act.pace * lift * step.lift + twitch + fold * 0.7));
    act.turn(`${name}Shin`, 0, 0, -side * (act.pace * lift * 0.5 * step.lift + fold * 1.5));
  }
}

const MITE_LIMBS: CrawlLimb = { hip: [14, 16, [11, 0, -11]], knee: [27, 27, [17, 1, -17]], foot: [37, [24, 2, -26]] };

export const gutterMite = creature({
  height: 0.32,
  reach: 0.5,
  bones: { body: [null, [0, 14, 0]], head: ['body', [0, 15, 17]], fangL: ['head', [5, 11, 24]], fangR: ['head', [-5, 11, 24]], ...crawlBones(MITE_LIMBS) },
  build: (b, on) => {
    on('body', () => {
      loft(b, [
        { at: [0, 14, -27], wide: 6, up: 7, down: 4 },
        { at: [0, 14, -19], wide: 17, up: 16, down: 7 },
        { at: [0, 14, -8], wide: 21, up: 22, down: 8 },
        { at: [0, 14, 5], wide: 20, up: 21, down: 8 },
        { at: [0, 14, 15], wide: 13, up: 14, down: 6 },
        { at: [0, 14, 20], wide: 8, up: 8, down: 4 },
      ], { sides: 10, start: MITE.shellDeep, end: MITE.under, paint: (band, sector) => crisp(sector === 4 ? MITE.under : sector === 3 ? MITE.shellDeep : (band + sector) % 2 ? MITE.shell : MITE.shellLight) });
      b.mirror(() => {
        gem(b, [8.5, 33, -10], [4.4, 4.4, 5], MITE.glow);
        gem(b, [12, 28, 4], [3.2, 3.2, 3.6], MITE.glow);
        gem(b, [13, 24, -20], [2.6, 2.8, 2.6], MITE.glow, 5);
      });
      spike(b, [0, 34, -2], [0, 41, -9], 3, MITE.shellDeep);
      spike(b, [0, 33, -12], [0, 38, -20], 2.6, MITE.shellDeep);
    });
    on('head', () => {
      loft(b, [{ at: [0, 15, 15], wide: 10, up: 8, down: 6 }, { at: [0, 14, 24], wide: 9, up: 7, down: 5 }, { at: [0, 12, 29], wide: 5, up: 3, down: 3 }], { sides: 8, end: MITE.jaw, paint: (_, sector) => crisp(sector > 2 ? MITE.under : MITE.shell) });
      b.mirror(() => {
        gem(b, [6, 18, 25], [3, 3, 2.6], MITE.glow);
        gem(b, [2.2, 16, 28.5], [1.2, 1.2, 1], MITE.glow, 5);
      });
    });
    b.mirror((side) => {
      on(side === 1 ? 'fangL' : 'fangR', () => {
        spike(b, [5, 12, 26], [2, 6, 36], 2.4, MITE.jaw);
      });
      CRAWL_LEGS.slice(0, 3).forEach((left, rank) => {
        const name = CRAWL_LEGS[rank + (side === 1 ? 0 : 3)]!;
        const [hip, knee, foot] = crawlPoints(MITE_LIMBS, left);
        on(name, () => limb(b, [hip, knee], [3.4, 2.2], crisp(MITE.leg), { sides: 4 }));
        on(`${name}Shin`, () => {
          gem(b, knee, [2.8, 2.8, 2.8], crisp(MITE.legLight), 5);
          limb(b, [knee, foot], [2.4, 0.5], crisp(MITE.legLight), { sides: 4 });
        });
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike } = act;
    const run = travelled / 0.5;
    knock(act, 'body', { lunge: 20, rise: 7, recoil: 8, sink: 8, roll: 0.35, tilt: 0.4 });
    act.shift('body', 0, pace * 1.5 * Math.abs(wave(run)) + (1 - pace) * 0.8 * Math.sin(time * 2.4), 0);
    act.turn('body', -0.3 * strike, pace * 0.06 * wave(run), pace * 0.05 * wave(run));
    act.turn('head', 0.15 * strike, (1 - pace) * 0.2 * Math.sin(time * 0.9));
    const gnash = 0.12 * Math.sin(time * 5) + 0.5 * Math.max(0, strike);
    act.turn('fangL', 0, gnash).turn('fangR', 0, -gnash);
    crawl(act, run, 0.95, 0.5);
  },
});

const EEL = {
  back: tint('#2a5553'),
  side: tint('#3d736c'),
  low: tint('#5f9483'),
  belly: tint('#a5b99c'),
  fin: tint('#3f8278'),
  finDeep: tint('#275250'),
  mouth: tint('#a03a44'),
  tooth: tint('#dfe6cc'),
  eye: shine('#ffd02e'),
  spot: shine('#58e0b4'),
};

const EEL_TAIL = ['t1', 't2', 't3', 't4'] as const;

export const siltEel = creature({
  height: 0.24,
  reach: 0.8,
  bones: {
    body: [null, [0, 9, 12]],
    neck: ['body', [0, 9, 30]],
    head: ['neck', [0, 10, 46]],
    jaw: ['head', [0, 7, 50]],
    t1: ['body', [0, 9, -6]],
    t2: ['t1', [0, 9, -24]],
    t3: ['t2', [0, 8, -42]],
    t4: ['t3', [0, 7, -58]],
  },
  build: (b, on, joint) => {
    const hide = (_: number, sector: number) => [EEL.back, EEL.side, EEL.low, EEL.belly][sector]!;
    loft(b, [
      { at: [0, 7, -80], wide: 0.5, up: 1.5, joint: joint('t4') },
      { at: [0, 7, -66], wide: 2.4, up: 5, down: 4, joint: joint('t4') },
      { at: [0, 8, -50], wide: 5, up: 7, down: 6, joint: joint('t3') },
      { at: [0, 9, -33], wide: 7, up: 8, down: 8, joint: joint('t2') },
      { at: [0, 9, -15], wide: 8.5, up: 9, down: 9, joint: joint('t1') },
      { at: [0, 9, 4], wide: 9.5, up: 9.5, down: 9, joint: joint('body') },
      { at: [0, 9, 22], wide: 9.5, up: 9, down: 9, joint: joint('body') },
      { at: [0, 9, 38], wide: 8.5, up: 8, down: 8, joint: joint('neck') },
      { at: [0, 11, 48], wide: 8.5, up: 8, down: 5, joint: joint('head') },
    ], { paint: hide });
    on('head', () => {
      loft(b, [{ at: [0, 11, 46], wide: 9, up: 8, down: 3 }, { at: [0, 11, 57], wide: 12, up: 8, down: 2.5 }, { at: [0, 10, 68], wide: 10, up: 5, down: 2 }, { at: [0, 9, 76], wide: 5, up: 2.5, down: 1.4 }], { paint: (_, sector) => [EEL.back, EEL.side, EEL.side, EEL.mouth][sector]!, end: EEL.side });
      b.mirror(() => {
        gem(b, [8.6, 16, 60], [2.2, 2, 2.6], EEL.eye);
        for (const at of [66, 71]) spike(b, [at === 66 ? 8.4 : 5.6, 9, at], [at === 66 ? 8 : 5.2, 4.5, at + 1.5], 1, EEL.tooth, 3);
      });
    });
    on('jaw', () => {
      loft(b, [{ at: [0, 6, 48], wide: 9, up: 1, down: 4 }, { at: [0, 5.4, 60], wide: 10.5, up: 1, down: 3.6 }, { at: [0, 5.4, 72], wide: 6, up: 1, down: 2 }], { paint: (_, sector) => (sector === 0 ? EEL.mouth : sector < 2 ? EEL.low : EEL.belly), end: EEL.low });
      b.mirror(() => spike(b, [5.5, 6, 69], [5, 10.5, 70], 1.1, EEL.tooth, 3));
    });
    b.mirror(() => {
      on('neck', () => card(b, [[7.5, 8, 36], [23, 6, 24], [26, 5, 14], [8, 7, 24]], [0.1, 1, 0], EEL.fin, EEL.finDeep));
      for (const [name, x, y, z] of [['body', 9.3, 11, 14], ['body', 9.4, 11, 0], ['t1', 8.2, 11, -15], ['t2', 6.8, 11, -32], ['t3', 4.8, 10, -48]] as const) on(name, () => gem(b, [x, y, z], [0.9, 1.1, 1.8], EEL.spot, 5));
    });
    const crest: readonly (readonly ['neck' | 'body' | 't1' | 't2' | 't3', number, number, number])[] = [['neck', 40, 26, 7], ['body', 26, 10, 9], ['body', 9, -7, 10], ['t1', -8, -23, 9], ['t2', -25, -40, 8], ['t3', -42, -58, 7]];
    for (const [name, from, to, tall] of crest) on(name, () => card(b, [[0, 16, from], [0, 16 + tall, to - 5], [0, 12, to]], [1, 0, 0], EEL.fin, EEL.fin));
    on('t4', () => card(b, [[0, 12, -62], [0, 15, -84], [0, 7, -92], [0, 1, -82], [0, 4, -62]], [1, 0, 0], EEL.fin, EEL.fin));
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    knock(act, 'body', { lunge: 26, rise: 9, recoil: 9, roll: 2.6, tilt: 0.1 });
    const swim = travelled * 1.15 * FULL + time * (1.4 - pace);
    const [bend, live] = [0.16 + 0.24 * pace, 1 - dying * 0.8];
    act.shift('body', (4 + pace * 5) * Math.sin(swim) * live, 0, 0);
    act.turn('body', 0, bend * Math.cos(swim) * live);
    act.turn('neck', -0.2 * Math.max(0, -strike * 4) + 0.12 * strike, bend * Math.cos(swim + 0.9) * live * (1 - Math.max(0, strike)));
    act.turn('head', 0, -bend * 1.6 * Math.cos(swim + 0.5) * live);
    act.turn('jaw', 0.06 + 0.05 * Math.sin(time * 2) + 0.75 * Math.max(0, strike > 0.98 ? 0.2 : strike));
    EEL_TAIL.forEach((name, index) => act.turn(name, 0, (0.22 + 0.26 * pace) * Math.cos(swim - 0.9 - index * 0.85) * live));
  },
});

const SCRAP = {
  door: tint('#8c3f31'),
  doorLight: tint('#b25a44'),
  doorDeep: tint('#5a2620'),
  primer: tint('#8d8f8b'),
  glass: tint('#1d3345'),
  sheen: tint('#4f7894'),
  frame: tint('#2a2f35'),
  frameLight: tint('#454d55'),
  frameDeep: tint('#15181c'),
  steel: tint('#6f7880'),
  steelLight: tint('#9aa4ab'),
  amber: tint('#c9772c'),
  chrome: tint('#c4ccd2'),
  lamp: shine('#ffe27a'),
  brake: shine('#ff3b30'),
  copper: tint('#b0683a'),
};

const SCRAP_LIMBS: CrawlLimb = { hip: [22, 34, [25, 0, -25]], knee: [42, 50, [34, 0, -34]], foot: [55, [44, 1, -46]] };

export const scrapCrawler = creature({
  height: 0.62,
  reach: 0.85,
  bones: { body: [null, [0, 36, 0]], pincerL: ['body', [15, 28, 40]], pincerR: ['body', [-15, 28, 40]], aerial: ['body', [-22, 54, -34]], ...crawlBones(SCRAP_LIMBS) },
  build: (b, on) => {
    on('body', () => {
      cube(b, [0, 33, 0], [40, 14, 70], 4, { front: SCRAP.frame, back: SCRAP.frame, side: SCRAP.frame, top: SCRAP.frameLight, bottom: SCRAP.frameDeep, edge: SCRAP.frameDeep });
      const tilt = (x: number, z: number): Point => [x, 43 - z * 0.09, z];
      plate(b, { outline: [tilt(-31, 42), tilt(31, 42), tilt(37, 14), tilt(34, -44), tilt(-34, -44), tilt(-37, 14)], lift: [0, 11, 0], bevel: 4 }, { face: SCRAP.door, side: SCRAP.doorDeep, bevel: (facing: Point) => (facing[2] > 0.3 ? SCRAP.doorLight : SCRAP.doorDeep) });
      const roof = panelAt([0, 54, 0], [0, 1, 0.09], [0, 0, 1]);
      const pane: Outline = [[-24, 6], [24, 6], [20, 32], [-20, 32]];
      decal(b, roof, [[-28, 2], [28, 2], [23, 35], [-23, 35]], SCRAP.doorDeep, 0.5);
      decal(b, roof, pane, SCRAP.glass, 1);
      decal(b, roof, [[-14, 7], [-6, 7], [4, 31], [-4, 31]], SCRAP.sheen, 1.4);
      decal(b, roof, [[6, -34], [27, -30], [24, -10], [10, -14]], SCRAP.primer, 0.6);
      patch(b, roof, [-16, -6], [16, 4], SCRAP.chrome, 0.8);
      stencil(b, roof, 'C-14', { x: -14, y: -24, cell: 2, lift: 0.7 }, SCRAP.primer);
      b.mirror(() => {
        barrel(b, [13, 38, 36], [15, 38, 49], [[0, 6, SCRAP.frame], [0.7, 7.5, SCRAP.steel], [1, 6.5, SCRAP.steel]], { sides: 8, end: SCRAP.lamp, flat: true });
        barrel(b, [17, 40, -34], [22, 45, -52], [[0, 4, SCRAP.steel], [1, 5, SCRAP.steelLight]], { sides: 6, end: SCRAP.frameDeep, flat: true });
        cube(b, [27, 47, -44], [12, 5, 4], 1, SCRAP.brake);
      });
      limb(b, [[-20, 30, 30], [-30, 22, 14], [-24, 24, -10], [-31, 30, -30]], [1.8, 1.8], SCRAP.copper, { sides: 4 });
      cube(b, [0, 34, 38], [15, 8, 6], 1.5, { front: SCRAP.frameDeep, side: SCRAP.steel, top: SCRAP.steelLight, bottom: SCRAP.frameDeep, edge: SCRAP.steel });
    });
    on('aerial', () => {
      limb(b, [[-22, 53, -34], [-23, 78, -42]], [0.9, 0.5], SCRAP.frameDeep, { sides: 3 });
      gem(b, [-23, 79, -42.4], [1.8, 1.8, 1.8], SCRAP.brake, 5);
    });
    b.mirror((side) => {
      on(side === 1 ? 'pincerL' : 'pincerR', () => {
        limb(b, [[15, 28, 38], [24, 24, 52]], [4, 3.4], crisp(SCRAP.steel), { sides: 5 });
        plate(b, { outline: [[20, 22, 48], [28, 22, 50], [24, 22, 66], [12, 22, 74], [17, 22, 60]], lift: [0, 6, 0], bevel: 1.5 }, { face: SCRAP.amber, side: SCRAP.frameDeep, bevel: SCRAP.copper });
      });
      CRAWL_LEGS.slice(0, 3).forEach((left, rank) => {
        const name = CRAWL_LEGS[rank + (side === 1 ? 0 : 3)]!;
        const [hip, knee, foot] = crawlPoints(SCRAP_LIMBS, left);
        on(name, () => {
          gem(b, hip, [5, 5, 5], crisp(SCRAP.frame));
          limb(b, [hip, knee], [3.8, 3.2], crisp(SCRAP.steel), { sides: 4, turn: Math.PI / 4 });
          limb(b, [[hip[0] + 3, hip[1] - 4, hip[2]], [knee[0] - 5, knee[1] - 7, knee[2]]], [1.4, 1.4], crisp(SCRAP.chrome), { sides: 4 });
        });
        on(`${name}Shin`, () => {
          gem(b, knee, [4.6, 4.6, 4.6], crisp(SCRAP.frameLight));
          const ankle: Point = [foot[0] - 1.5, 9, foot[2] * 0.97];
          limb(b, [knee, ankle], [4, 2.8], crisp(SCRAP.steelLight), { sides: 4, turn: Math.PI / 4 });
          spike(b, ankle, foot, 3.4, SCRAP.frameDeep);
        });
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 0.8;
    knock(act, 'body', { lunge: 24, rise: 9, recoil: 10, sink: 24, roll: 0.3, tilt: 0.3 });
    act.shift('body', 0, pace * 2 * Math.abs(wave(run)) + (1 - pace) * Math.sin(time * 1.9), 0);
    act.turn('body', -0.28 * strike, pace * 0.04 * wave(run), pace * 0.05 * wave(run));
    const snap = 0.1 * Math.sin(time * 2.3) - 0.45 * Math.max(0, -strike * 4) + 0.35 * Math.max(0, strike);
    act.turn('pincerL', 0, -snap).turn('pincerR', 0, snap);
    act.turn('aerial', 0.25 * pace * wave(run) - 0.3 * strike - act.hurt * 0.5, 0, 0.08 * Math.sin(time * 6) * (1 - dying));
    crawl(act, run, 0.9, 0.42);
  },
});

const CRAB = {
  hull: tint('#46606e'),
  hullLight: tint('#6d8a97'),
  hullDeep: tint('#2b3d49'),
  rust: tint('#8a5238'),
  rustLight: tint('#b1714b'),
  under: tint('#1c262d'),
  leg: tint('#33474f'),
  legLight: tint('#55707c'),
  claw: tint('#d6cbb0'),
  clawLight: tint('#efe7d2'),
  clawDeep: tint('#a09273'),
  tip: tint('#3a3530'),
  barnacle: tint('#b9bfae'),
  seam: tint('#1a242b'),
  ink: tint('#d7dfe2'),
  eye: shine('#ff8df6'),
  hazard: tint('#d8902a'),
};

const CRAB_LIMBS: CrawlLimb = { hip: [66, 62, [10, -20, -48]], knee: [116, 102, [18, -30, -72]], foot: [154, [30, -36, -98]] };

function pincer(b: ModelBuilder, scale: number, on: { readonly palm: (build: () => void) => void; readonly thumb: (build: () => void) => void }): void {
  const at = ([x, y, z]: Point): Point => [118 + (x - 118) * scale, 66 + (y - 66) * scale, 84 + (z - 84) * scale];
  const shaded = (_: number, sector: number) => crisp([CRAB.clawLight, CRAB.claw, CRAB.claw, CRAB.clawDeep][sector]!);
  on.palm(() => {
    loft(b, [
      { at: at([116, 66, 78]), wide: 9 * scale, up: 12 * scale },
      { at: at([120, 66, 92]), wide: 14 * scale, up: 23 * scale, down: 20 * scale },
      { at: at([118, 66, 112]), wide: 13 * scale, up: 24 * scale, down: 19 * scale },
      { at: at([112, 72, 126]), wide: 9 * scale, up: 17 * scale, down: 11 * scale },
      { at: at([104, 78, 146]), wide: 5 * scale, up: 8 * scale },
    ], { paint: shaded, start: CRAB.clawDeep });
    loft(b, [{ at: at([104, 78, 146]), wide: 5 * scale, up: 8 * scale }, { at: at([94, 72, 162]), wide: 1 * scale, up: 1.5 * scale }], { paint: crisp(CRAB.tip) });
  });
  on.thumb(() => {
    loft(b, [
      { at: at([114, 52, 114]), wide: 9 * scale, up: 8 * scale, down: 7 * scale },
      { at: at([108, 50, 130]), wide: 7 * scale, up: 8 * scale, down: 7 * scale },
      { at: at([100, 56, 146]), wide: 4 * scale, up: 5 * scale },
    ], { paint: shaded });
    loft(b, [{ at: at([100, 56, 146]), wide: 4 * scale, up: 5 * scale }, { at: at([93, 63, 158]), wide: 1 * scale, up: 1.2 * scale }], { paint: crisp(CRAB.tip) });
  });
}

export const hullKnocker = creature({
  height: 1.35,
  reach: 2.2,
  bones: {
    body: [null, [0, 70, 0]],
    stalkL: ['body', [20, 100, 50]],
    stalkR: ['body', [-20, 100, 50]],
    armL: ['body', [72, 70, 44]],
    armR: ['body', [-72, 70, 44]],
    clawL: ['armL', [118, 66, 82]],
    clawR: ['armR', [-118, 66, 82]],
    thumbL: ['clawL', [116, 54, 112]],
    thumbR: ['clawR', [-116, 54, 112]],
    ...crawlBones(CRAB_LIMBS),
  },
  build: (b, on) => {
    on('body', () => {
      const ring = (y: number, wide: number, front: number, back: number) => ({ at: [0, y, 0] as Point, wide, up: front, down: back });
      loft(b, [ring(46, 44, 34, 40), ring(58, 84, 58, 62), ring(72, 98, 68, 72), ring(80, 98, 68, 72), ring(100, 78, 52, 58), ring(116, 44, 28, 36), ring(121, 24, 14, 20)], {
        sides: 12, upward: [0, 0, 1], square: 0.85, start: CRAB.under, end: CRAB.hullLight,
        paint: (band, sector, side) => crisp(band < 1 ? CRAB.under : band === 1 ? CRAB.hullDeep : band === 2 ? CRAB.rust : band === 3 ? ((side * 7) % 5 === 0 ? CRAB.rust : sector % 2 ? CRAB.hull : CRAB.hullDeep) : band === 4 ? ((side * 5) % 7 === 1 ? CRAB.rustLight : CRAB.hull) : CRAB.hullLight),
      });
      const slope = panelAt([0, 107, 33], [0, 0.82, 0.57]);
      stencil(b, slope, 'HK-9', { cell: 2.6, lift: 3 }, CRAB.ink);
      for (const [x, y, z, size] of [[52, 100, -30, 9], [62, 94, -20, 6], [-34, 112, -24, 7], [-66, 90, 14, 8], [-56, 96, 24, 5], [26, 116, -14, 5]] as const) barrel(b, [x, y - 4, z], [x * 1.06, y + size, z * 1.06], [[0, size, CRAB.barnacle], [1, size * 0.45, CRAB.barnacle]], { sides: 6, end: CRAB.under, flat: true });
      b.mirror(() => {
        for (const [x, y, z] of [[30, 118, 4], [16, 118, 22], [52, 108, 8], [66, 98, 26]] as const) gem(b, [x, y, z], [2.2, 2.2, 2.2], crisp(CRAB.hullLight), 5);
        limb(b, [[24, 60, 60], [20, 52, 72], [10, 50, 74]], [4, 3.5, 2], crisp(CRAB.legLight), { sides: 4 });
      });
      cube(b, [0, 62, 64], [34, 13, 10], 3, { front: CRAB.under, side: CRAB.hullDeep, top: CRAB.hull, bottom: CRAB.under, edge: CRAB.hullDeep });
      const plank = panelAt([0, 122, -2], [0, 1, 0], [0, 0, -1]);
      decal(b, plank, [[-17, -12], [17, -12], [13, 14], [-13, 14]], CRAB.seam, 0.4);
      decal(b, plank, [[-15, -10], [15, -10], [11.5, 12], [-11.5, 12]], CRAB.rustLight, 0.8);
      symbol(b, plank, 'trefoil', { cell: 1.7, lift: 1.2 }, CRAB.seam);
    });
    b.mirror((side) => {
      on(side === 1 ? 'stalkL' : 'stalkR', () => {
        limb(b, [[20, 98, 50], [22, 122, 62], [22, 134, 66]], [4.5, 3.6, 4.2], crisp(CRAB.legLight), { sides: 5 });
        gem(b, [22, 142, 68], [9, 9, 9], CRAB.eye, 7);
        barrel(b, [22, 138, 62], [22, 138, 70], [[0, 7.5, CRAB.hullDeep], [1, 9, CRAB.hullDeep]], { sides: 6, flat: true });
      });
      on(side === 1 ? 'armL' : 'armR', () => {
        limb(b, [[70, 70, 42], [98, 80, 58], [118, 68, 80]], [13, 12, 9], (segment) => crisp(segment ? CRAB.hull : CRAB.legLight), { sides: 6 });
        gem(b, [98, 81, 58], [14, 14, 14], crisp(CRAB.hullDeep));
      });
      pincer(b, side === 1 ? 1.28 : 0.98, { palm: (build) => on(side === 1 ? 'clawL' : 'clawR', build), thumb: (build) => on(side === 1 ? 'thumbL' : 'thumbR', build) });
      CRAWL_LEGS.slice(0, 3).forEach((left, rank) => {
        const name = CRAWL_LEGS[rank + (side === 1 ? 0 : 3)]!;
        const [hip, knee, foot] = crawlPoints(CRAB_LIMBS, left);
        on(name, () => limb(b, [hip, knee], [11, 7.5], crisp(CRAB.leg), { sides: 5 }));
        on(`${name}Shin`, () => {
          gem(b, knee, [9, 9, 9], crisp(CRAB.legLight));
          const ankle: Point = [foot[0] * 0.96, 26, foot[2] * 0.94];
          limb(b, [knee, ankle], [7.5, 5], crisp(CRAB.hull), { sides: 5 });
          spike(b, ankle, foot, 5.5, CRAB.tip, 5);
        });
      });
    });
  },
  act: (act) => {
    const { pace, time, travelled, strike, dying } = act;
    const run = travelled / 1.5;
    knock(act, 'body', { lunge: 20, rise: 6, recoil: 9, sink: 40, roll: 0.2, tilt: 0.12 });
    act.shift('body', 0, pace * 4 * Math.abs(wave(run)) + (1 - pace) * 1.6 * Math.sin(time * 1.3), 0);
    act.turn('body', -0.1 * strike, pace * 0.05 * wave(run), pace * 0.05 * wave(run));
    (['L', 'R'] as const).forEach((hand, index) => {
      const side = index ? -1 : 1;
      const idle = Math.sin(time * 1.1 + index * 2);
      act.turn(`stalk${hand}`, -0.1 + 0.12 * Math.sin(time * 1.7 + index * 1.3) + act.hurt * 0.6 + dying * 0.9, 0, -side * 0.08);
      act.turn(`arm${hand}`, -0.1 * idle - 0.55 * Math.max(0, -strike * 4) + 0.25 * Math.max(0, strike) + dying * 0.5, -side * (0.05 * idle + 0.35 * Math.max(0, strike)), 0);
      act.turn(`claw${hand}`, 0.08 * idle + 0.3 * Math.max(0, strike), 0, 0);
      act.turn(`thumb${hand}`, 0.12 + 0.1 * idle + 0.4 * Math.max(0, -strike * 4) - 0.32 * Math.max(0, strike));
    });
    crawl(act, run, 0.75, 0.34);
  },
});

