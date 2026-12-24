import type { BuildingPlan, Lamp, RoomPlan } from './building.ts';

const WARM: Lamp = ['#ffc48a', 0.9, 4.5];
const COOL: Lamp = ['#9fdcff', 0.8, 4.5];
const ROSE: Lamp = ['#ff7ab0', 0.8, 4.5];
const GREEN: Lamp = ['#c8ff9a', 0.9, 4.5];
const CANDLES: Lamp = ['#ffb36a', 0.8, 4];
const FAILING: Lamp = ['#ff6a4a', 0.55, 4];

const flat = (unit: number, light: Lamp, also?: RoomPlan['also']): RoomPlan => ({ id: `unit-${unit}`, floor: 'boards', theme: 'home', light, ...(also ? { also } : {}) });

const landing = (level: number, hostile: boolean): RoomPlan => ({
  id: `level-${level}`,
  floor: hostile ? 'plating' : 'carpet',
  theme: 'home',
  also: ['civic'],
  name: `Block 12 · Level ${level}`,
  hostile,
  light: hostile ? ['#ff5a3a', 0.6, 5] : ['#bfe9ff', 0.8, 6],
});

const balcony = (level: number): RoomPlan => ({ id: `balcony-${level}`, floor: 'grate', theme: 'street', also: ['home'] });

export const BLOCK_TWELVE: BuildingPlan = {
  id: 'b12',
  at: [14, 25],
  walls: 'cladding',
  sign: 'doorbells',
  stairs: 'east',
  lift: 'west',
  floors: [
    {
      plan: [
        '##############',
        '#MMM..s#wwww.#',
        '#...2.s#..3..#',
        '#.t....#....z#',
        '#x.....#....p#',
        '#####D###D####',
        '#SSS...n...LL#',
        '#SSS.......LL#',
        '#q..........O#',
        '#y....1.....v#',
        '#y@k........p#',
        '#f.k........z#',
        '#...........z#',
        '##WWW#DD#WWW##',
      ],
      rooms: {
        1: { id: 'lobby', floor: 'terrazzo', theme: 'civic', also: ['post'], name: 'Block 12', light: ['#d8f0ff', 1, 8] },
        2: { id: 'meters', floor: 'plating', theme: 'works', light: ['#ffb45a', 0.8, 5] },
        3: { id: 'laundry', floor: 'terrazzo', theme: 'wet', also: ['home'], light: ['#9fdcff', 0.9, 5] },
      },
      extras: { '@': { person: 'keeper-odile' }, k: { object: 'counter', stance: 'free', facing: 'east' } },
    },
    {
      plan: [
        '##############',
        '#bss.#pn#.pgg#',
        '#p...#..#...p#',
        '#.2..D..D.@3.#',
        '#s...#..#.ctb#',
        '######..######',
        '#SSS...1...LL#',
        '#SSS.......LL#',
        '######..######',
        '#bj..#..#.ctc#',
        '#t.4.D..D.5.z#',
        '#....#..#....#',
        '#aa..#z.#.bbb#',
        '##############',
      ],
      rooms: { 1: landing(2, false), 2: flat(1, COOL), 3: flat(2, GREEN, ['garden']), 4: flat(3, ROSE, ['shop', 'camp']), 5: flat(4, WARM) },
      extras: { '@': { person: 'grower-tam' } },
    },
    {
      plan: [
        '##############',
        '#rrf.#zp#.sll#',
        '#....#..#....#',
        '#cd2.D..D.3..#',
        '#b...#..#..pb#',
        '######..######',
        '#SSS...1...LL#',
        '#SSS.......LL#',
        '######..######',
        '#cb..#..#...b#',
        '#t.4.D..D.5.z#',
        '#..@.#..#....#',
        '#eks.#..#.iii#',
        '######DD######',
        '   |......|   ',
        '   |..6...|   ',
        '   ||||||||   ',
      ],
      rooms: { 1: landing(3, false), 2: flat(5, COOL, ['office']), 3: flat(6, ['#a8ffe0', 0.8, 4.5], ['lab']), 4: flat(7, WARM), 5: flat(8, CANDLES), 6: balcony(3) },
      extras: { '@': { person: 'cook-ren' }, e: { object: 'w1-oven', stance: 'backed' } },
    },
    {
      plan: [
        '##############',
        '#Ax..#JJ#.n.b#',
        '#x...#..#.!..#',
        '#..2.D..D.3..#',
        '#b.J.#.!#....#',
        '######..######',
        '#SSS...1...LL#',
        '#SSS....!..LL#',
        '######..######',
        '#jx..#..#...s#',
        '#x.4.D..D.5hh#',
        '#j...#!.#..!.#',
        '#sss.#..#..bw#',
        '######DD######',
        '   |......|   ',
        '   |..6...|   ',
        '   ||||||||   ',
      ],
      rooms: { 1: landing(4, true), 2: flat(9, FAILING, ['office', 'camp']), 3: flat(10, FAILING), 4: flat(11, FAILING, ['office', 'camp']), 5: flat(12, FAILING), 6: balcony(4) },
      extras: { '!': { enemy: 'duct-rat' } },
    },
    {
      plan: [
        'BBBBBBB#######',
        'BggG.G.#.dc.*#',
        'Bp.....#.....#',
        'B..hhh.#..2.i#',
        'BP.....D....I#',
        'B......#.....#',
        'BSSS...#...%<#',
        'BSSS...#$..<<#',
        'B......#######',
        'B............B',
        'B........&<..B',
        'B.....u..<<..B',
        'B....1.!....PB',
        'BBBBBBBBBBBBBB',
      ],
      rooms: {
        1: { id: 'roof', floor: 'concrete', theme: 'garden', also: ['street', 'home'], name: 'Block 12 · Roof', hostile: true, arena: true },
        2: { id: 'unit-13', floor: 'boards', theme: 'home', also: ['office'], name: 'Unit 13', light: ['#ff4f7a', 0.9, 5] },
      },
      extras: { '!': { enemy: 'signal-jay' }, '&': { enemy: 'lift-knocker' }, '%': { object: 'b12-weld', stance: 'free', facing: 'west' }, $: 'b12-lease', '*': 'b12-bed' },
    },
  ],
};
