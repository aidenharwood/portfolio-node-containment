import type { Point } from '../../src/lowpoly/model.ts';
import { barrel, decal, panelAt, patch, plate, stencil, type Outline } from '../kit/hardware.ts';
import { creature, crisp, cube, each, ease, gem, knock, limb, shine, spike, strideAt, tint, wave, type Act } from './kit.ts';

export const CRAWL_LEGS = ['l1', 'l2', 'l3', 'r1', 'r2', 'r3'] as const;
type CrawlLeg = (typeof CRAWL_LEGS)[number];
type CrawlShin = `${CrawlLeg}Shin`;
const CRAWL_SHINS = CRAWL_LEGS.map((name) => `${name}Shin` as const);
const sideOf = (name: string): 1 | -1 => (name.startsWith('l') ? 1 : -1);
const rankOf = (name: string): number => Number(name[1]) - 1;

export interface CrawlLimb {
  readonly hip: readonly [number, number, readonly [number, number, number]];
  readonly knee: readonly [number, number, readonly [number, number, number]];
  readonly foot: readonly [number, readonly [number, number, number]];
}

export const crawlPoints = ({ hip, knee, foot }: CrawlLimb, name: string): readonly [Point, Point, Point] => {
  const [side, rank] = [sideOf(name), rankOf(name)];
  return [[side * hip[0], hip[1], hip[2][rank]!], [side * knee[0], knee[1], knee[2][rank]!], [side * foot[0], 0, foot[1][rank]!]];
};

export const crawlBones = (limbs: CrawlLimb): Record<CrawlLeg, readonly ['body', Point]> & Record<CrawlShin, readonly [CrawlLeg, Point]> => ({
  ...each(CRAWL_LEGS, (name) => ['body', crawlPoints(limbs, name)[0]] as const),
  ...each(CRAWL_SHINS, (name) => [name.slice(0, 2) as CrawlLeg, crawlPoints(limbs, name)[1]] as const),
});

export function crawl<K extends string>(act: Act<K | CrawlLeg | CrawlShin>, cycle: number, sweep: number, lift: number): void {
  for (const name of CRAWL_LEGS) {
    const [side, rank] = [sideOf(name), rankOf(name)];
    const phase = cycle + (((rank + (side === 1 ? 0 : 1)) % 2) * 0.5 + rank * 0.06);
    const step = strideAt(phase, 0.55, 1, 1);
    const [fold, twitch] = [ease(act.dying), (1 - act.pace) * 0.4 * Math.max(0, Math.sin(act.time * 1.3 + rank * 2.1 + side) - 0.8)];
    act.turn(name, 0, -side * act.pace * sweep * step.forward, side * (act.pace * lift * step.lift + twitch + fold * 0.7));
    act.turn(`${name}Shin`, 0, 0, -side * (act.pace * lift * 0.5 * step.lift + fold * 1.5));
  }
}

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
  stride: 0.8,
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

