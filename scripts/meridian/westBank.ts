import type { BuildingPlan, Extra, Lamp, RoomPlan } from './building.ts';

const WARM: Lamp = ['#ffc48a', 0.9, 5];
const COOL: Lamp = ['#9fdcff', 0.85, 5];
const COLD: Lamp = ['#d8f0ff', 1, 7];
const ROSE: Lamp = ['#ff7ab0', 0.85, 5];
const AMBER: Lamp = ['#ffb45a', 0.9, 5.5];
const FAILING: Lamp = ['#ff6a4a', 0.55, 4.5];
const ALARM: Lamp = ['#ff3d5a', 0.7, 6];
const VIOLET: Lamp = ['#b48aff', 0.8, 5.5];

const TANK: Extra = { object: 'water-tank', stance: 'free' };
const LOFT: Extra = { object: 'pigeon-loft', stance: 'free' };
const CAPSULE: Extra = { object: 'capsule-bunk', stance: 'backed' };

const home = (id: string, light: Lamp, also?: RoomPlan['also']): RoomPlan => ({ id, floor: 'boards', theme: 'home', light, ...(also ? { also } : {}) });
const hall = (name: string, light: Lamp): RoomPlan => ({ floor: 'carpet', theme: 'home', also: ['civic'], name, light, whole: true });
const roof = (name: string, hostile = true): RoomPlan => ({ floor: 'concrete', theme: 'garden', also: ['street', 'home', 'works'], name, hostile });

const RELAY: BuildingPlan = {
  id: 'relay',
  at: [3, 25],
  walls: 'wall',
  stairs: 'east',
  lift: 'west',
  floors: [
    {
      plan: [
        '########',
        '#x.xx.y#',
        '#..2..y#',
        '#x....y#',
        '###D####',
        '#......#',
        '#SSS..q#',
        '#SSS...#',
        '#....LL#',
        '#.1..LL#',
        '#......#',
        '#%%%%..#',
        '#@k...v#',
        '#.....p#',
        '###DD###',
      ],
      rooms: {
        1: { id: 'lobby', floor: 'terrazzo', theme: 'civic', also: ['office'], name: 'MCorp Relay', light: COLD },
        2: { id: 'loading', floor: 'plating', theme: 'freight', also: ['office'], light: AMBER },
      },
      extras: { '@': { person: 'guard-tove' }, '%': 'turnstile', k: { object: 'counter', stance: 'free', facing: 'east' } },
    },
    {
      plan: [
        '########',
        '#dc.fff#',
        '#...!..#',
        '#dc..cd#',
        '#......#',
        '#dc..1.#',
        '#SSS...#',
        '#SSS..p#',
        '#....LL#',
        '#....LL#',
        '#dc.!..#',
        '#...cdv#',
        '#dc....#',
        '#...cd.#',
        '########',
      ],
      rooms: { 1: { floor: 'carpet', theme: 'office', name: 'MCorp Relay · Billing', hostile: true, light: COLD } },
      extras: { '!': { enemy: 'training-drone' } },
    },
    {
      plan: [
        '########',
        '#TTT.TT#',
        '#..!...#',
        '#TTT.TT#',
        '#......#',
        '#...1..#',
        '#SSS..T#',
        '#SSS..T#',
        '#....LL#',
        '#....LL#',
        '#TTT...#',
        '#....!.#',
        '#TTT.TT#',
        '#.....m#',
        '########',
      ],
      rooms: { 1: { floor: 'plating', theme: 'works', also: ['lab', 'office'], name: 'MCorp Relay · Switch room', hostile: true, light: ['#3fe0ff', 0.9, 7] } },
      extras: { '!': { enemy: 'training-drone' } },
    },
    {
      plan: [
        '########',
        '#X.xx.X#',
        '#......#',
        '#x..J..#',
        '#....x.#',
        '#...1..#',
        '#SSS...#',
        '#SSS..x#',
        '#....LL#',
        '#....LL#',
        '#X.!J..#',
        '#....x.#',
        '#x.....#',
        '#x.X..X#',
        '########',
      ],
      rooms: { 1: { floor: 'grate', theme: 'works', also: ['freight'], name: 'MCorp Relay · Cable loft', hostile: true, light: FAILING } },
      extras: { '!': { enemy: 'wire-crawler' } },
    },
    {
      plan: [
        '########',
        '#ffffff#',
        '#......#',
        '#.ssss.#',
        '#.ssss.#',
        '#...1..#',
        '#SSS..f#',
        '#SSS..f#',
        '#....LL#',
        '#....LL#',
        '#..!...#',
        '#s.ss..#',
        '#s.ss..#',
        '#s...cd#',
        '########',
      ],
      rooms: { 1: { floor: 'carpet', theme: 'office', name: 'MCorp Relay · Records', hostile: true, light: AMBER } },
      extras: { '!': { enemy: 'wire-crawler' } },
    },
    {
      plan: [
        '########',
        '#rr..rr#',
        '#......#',
        '#.T..T.#',
        '#......#',
        '#.1..T.#',
        '#SSS...#',
        '#SSS...#',
        '#....LL#',
        '#....LL#',
        '#.T.!..#',
        '#....T.#',
        '#.mm...#',
        '#......#',
        '########',
      ],
      rooms: { 1: { floor: 'plating', theme: 'office', also: ['works', 'lab'], name: 'MCorp Relay · Transmitter', hostile: true, light: ALARM } },
      extras: { '!': { enemy: 'drill-sentry' } },
    },
    {
      plan: [
        'BBBBBBBB',
        'B......B',
        'B..%<..B',
        'B..<<..B',
        'B......B',
        'B......B',
        'BSSS...B',
        'BSSS...B',
        'B...!..B',
        'B.&<...B',
        'B.<<...B',
        'B....1.B',
        'B.P..u.B',
        'B......B',
        'BBBBBBBB',
      ],
      rooms: { 1: roof('MCorp Relay · Roof') },
      extras: { '!': { enemy: 'patch-jay' }, '%': 'roof-mast', '&': TANK },
    },
  ],
};

const HALDEN: BuildingPlan = {
  id: 'halden',
  at: [3, 9],
  walls: 'blockwork',
  stairs: 'east',
  floors: [
    {
      plan: [
        '#########',
        '#SSS..n.#',
        '#SSS.2..D',
        '#.......#',
        '#####D###',
        '#ll....b#',
        '#.@.1..b#',
        '#.%<....#',
        '#s......#',
        '###DD####',
      ],
      rooms: {
        1: { id: 'trauma', floor: 'ceramic', theme: 'medical', name: 'Trauma clinic', light: ['#a8ffe0', 1, 6] },
        2: { id: 'stairwell', floor: 'terrazzo', theme: 'civic', also: ['home'], light: COOL },
      },
      extras: { '@': { person: 'medic-sab' }, '%': { object: 'fl-clinic', stance: 'free', facing: 'south' } },
    },
    {
      plan: [
        '#########',
        '#SSS..zz#',
        '#SSS.1..#',
        '#.......#',
        '##D###D##',
        '#...#...#',
        '#p2s#a.3#',
        '#..s#a..#',
        '#bct#z@b#',
        '#########',
      ],
      rooms: { 1: hall('Halden House · Level 2', COOL), 2: home('flat-a', WARM), 3: home('flat-b', ROSE, ['shop']) },
      extras: { '@': { person: 'tenant-halden' } },
    },
    {
      plan: [
        '#########',
        '#SSS..p.#',
        '#SSS.1..#',
        '#.......#',
        '####D####',
        '#bb...ks#',
        '#...2..e#',
        '#..@...p#',
        '#zz.ct..#',
        '#########',
      ],
      rooms: { 1: hall('Halden House · Level 3', WARM), 2: home('flat-c', WARM) },
      extras: { '@': { person: 'tenant-suri' } },
    },
    {
      plan: [
        'BBBBBBBBB',
        'BSSS....B',
        'BSSS.1..B',
        'B.......B',
        'B.&<....B',
        'B.<<..%<B',
        'B....!..B',
        'B.hhh.%<B',
        'B.......B',
        'BBBBBBBBB',
      ],
      rooms: { 1: roof('Halden House · Roof') },
      extras: { '!': { enemy: 'patch-jay' }, '&': TANK, '%': LOFT },
    },
  ],
};

const BOLT_HOUSE: BuildingPlan = {
  id: 'bolt',
  at: [38, 9],
  walls: 'cladding',
  stairs: 'east',
  floors: [
    {
      plan: [
        '########',
        '#SSS..x#',
        '#SSS...#',
        '#..1..s#',
        '#x....s#',
        '#@k...s#',
        '#.k...s#',
        '#......#',
        '#......#',
        '##WDDW##',
      ],
      rooms: { 1: { id: 'hall', floor: 'concrete', theme: 'shop', also: ['freight'], name: 'Bolt House', light: AMBER } },
      extras: { '@': { person: 'scaler-hask' }, k: { object: 'counter', stance: 'free', facing: 'east' } },
    },
    {
      plan: [
        '########',
        '#SSS..X#',
        '#SSS...#',
        '#...1..#',
        '#x.xx..#',
        '#x.xx..#',
        '#...!..#',
        '#X...JJ#',
        '#x.....#',
        '########',
      ],
      rooms: { 1: { floor: 'plating', theme: 'freight', also: ['works'], name: 'Bolt House · Sorting loft', hostile: true, light: FAILING } },
      extras: { '!': { enemy: 'wire-crawler' } },
    },
    {
      plan: [
        '########',
        '#SSS...#',
        '#SSS.i.#',
        '#...1..#',
        '#b....b#',
        '#b.u..b#',
        '#...!..#',
        '#jj..ct#',
        '#x....x#',
        '########',
      ],
      rooms: { 1: { floor: 'boards', theme: 'camp', also: ['home', 'works'], name: 'Bolt House · Squat', hostile: true, light: ['#ff9a4a', 0.8, 5] } },
      extras: { '!': { enemy: 'wire-crawler' } },
    },
  ],
};

const RIG_LAB: BuildingPlan = {
  id: 'rig',
  at: [30, 31],
  walls: 'cladding',
  floors: [
    {
      plan: [
        '#######',
        '#H%&~.#',
        '#.....#',
        '#.@1.A#',
        '#.$<.A#',
        '#.....#',
        '#.....#',
        '##WDDW#',
      ],
      rooms: { 1: { id: 'workshop', floor: 'plating', theme: 'works', also: ['shop'], name: 'Bo’s Rig Lab', light: ['#ffb070', 1.1, 7] } },
      extras: { '@': { person: 'tech-bo' }, '%': 'w1-furnace', '&': 'w1-press', '~': 'w1-synth', $: { object: 'rig-shop', stance: 'free', facing: 'south' } },
    },
    {
      plan: [
        '#######',
        '#H.bs.#',
        '#.....#',
        '#..1.p#',
        '#ct...#',
        '#....z#',
        '#A..nz#',
        '#######',
      ],
      rooms: { 1: { ...home('loft', WARM, ['office']), name: 'Bo’s Rig Lab · Loft' } },
    },
  ],
};

const MARKET_HOUSE: BuildingPlan = {
  id: 'market',
  at: [13, 49],
  walls: 'cladding',
  stairs: 'east',
  floors: [
    {
      plan: [
        '##WWDDWW##',
        '#a.....NN#',
        '#a.....@.#',
        '#a..1.kkk#',
        '#SSS..ooo#',
        '#SSS.....#',
        '######DD##',
      ],
      rooms: { 1: { id: 'bar', floor: 'terrazzo', theme: 'shop', also: ['canteen'], name: 'Market House', light: ROSE } },
      extras: { '@': { person: 'barkeep-lune' } },
    },
    {
      plan: [
        '##########',
        '#%<%<%<..#',
        '#.......p#',
        '#....1...#',
        '#SSS...@.#',
        '#SSS.%<.z#',
        '##########',
      ],
      rooms: { 1: { id: 'capsules', floor: 'carpet', theme: 'home', name: 'Market House · Capsules', light: VIOLET } },
      extras: { '@': { person: 'dozer-finch' }, '%': CAPSULE },
    },
    {
      plan: [
        'BBBBBBBBBB',
        'Bg..ct..gB',
        'B........B',
        'B...1..tcB',
        'BSSS.....B',
        'BSSS..u.pB',
        'BBBBBBBBBB',
      ],
      rooms: { 1: { ...roof('Market House · Roof bar', false), light: WARM } },
    },
  ],
};

const NARROW_HOUSE: BuildingPlan = {
  id: 'narrow',
  at: [3, 47],
  walls: 'brick',
  stairs: 'south',
  floors: [
    {
      plan: [
        '#######',
        '#SS.yy#',
        '#SS..@#',
        '#SS.kk#',
        '#..1..#',
        '#Y<...#',
        '#.....#',
        '###D###',
      ],
      rooms: { 1: { id: 'dispatch', floor: 'concrete', theme: 'post', also: ['office', 'home'], name: 'Dispatch', light: COOL } },
      extras: { '@': { person: 'dispatch-ivo' } },
    },
    {
      plan: [
        '#######',
        '#SS.bb#',
        '#SS...#',
        '#SS.1.#',
        '#....e#',
        '#t...k#',
        '#c.zzp#',
        '#######',
      ],
      rooms: { 1: { ...home('studio-2', WARM), name: 'Narrow House · Level 2' } },
    },
    {
      plan: [
        '#######',
        '#SS.ra#',
        '#SS...#',
        '#SS.1.#',
        '#..@.b#',
        '#d...b#',
        '#c.sss#',
        '#######',
      ],
      rooms: { 1: { ...home('studio-3', COOL, ['office', 'shop']), name: 'Narrow House · Level 3' } },
      extras: { '@': { person: 'listener-wren' } },
    },
    {
      plan: [
        'BBBBBBB',
        'BSS...B',
        'BSS.%<B',
        'BSS...B',
        'B...%<B',
        'B.1!..B',
        'Bg....B',
        'BBBBBBB',
      ],
      rooms: { 1: roof('Narrow House · Lofts') },
      extras: { '!': { enemy: 'patch-jay' }, '%': LOFT },
    },
  ],
};

const CANAL_COURT: BuildingPlan = {
  id: 'canal',
  at: [35, 47],
  walls: 'blockwork',
  stairs: 'east',
  floors: [
    {
      plan: [
        '###########',
        '#EF.SSS..p#',
        '#@..SSS...#',
        '#kk.....tc#',
        '#oo..1....#',
        '#.......tc#',
        '#t........#',
        '#c.......Z#',
        '##WWDDDWW##',
      ],
      rooms: { 1: { id: 'canteen', floor: 'terrazzo', theme: 'canteen', also: ['civic'], name: 'Canal Court', light: WARM } },
      extras: { '@': { person: 'cook-oh' } },
    },
    {
      plan: [
        '###########',
        '#p..SSS.n.#',
        '#...SSS...#',
        '#....1....#',
        '##D#####D##',
        '#...s#a...#',
        '#.2.s#z.3.#',
        '#bbct#p@bb#',
        '###########',
      ],
      rooms: { 1: hall('Canal Court · Level 2', COOL), 2: home('flat-a', WARM), 3: home('flat-b', ROSE, ['shop']) },
      extras: { '@': { person: 'tenant-bram' } },
    },
    {
      plan: [
        '###########',
        '#z..SSS..z#',
        '#...SSS...#',
        '#....1....#',
        '##D#####D##',
        '#...b#b...#',
        '#.2.b#e.3.#',
        '#...i#k...#',
        '##D#####D##',
        '|...| |...|',
        '|.4.| |.5.|',
        '||||| |||||',
      ],
      rooms: {
        1: hall('Canal Court · Level 3', WARM),
        2: home('flat-c', ['#ffb36a', 0.8, 4.5]),
        3: home('flat-d', WARM),
        4: { id: 'balcony-c', floor: 'grate', theme: 'street', also: ['home'] },
        5: { id: 'balcony-d', floor: 'grate', theme: 'street', also: ['home'] },
      },
    },
    {
      plan: [
        '###########',
        '#J..SSS..x#',
        '#...SSS...#',
        '#..!.1....#',
        '##D#####D##',
        '#...J#x...#',
        '#.2.x#j.3.#',
        '#jj.b#x.bb#',
        '###########',
      ],
      rooms: {
        1: { floor: 'plating', theme: 'home', also: ['camp'], name: 'Canal Court · Level 4', hostile: true, light: FAILING, whole: true },
        2: { ...home('flat-e', FAILING, ['camp']) },
        3: { ...home('flat-f', FAILING, ['camp']) },
      },
      extras: { '!': { enemy: 'wire-crawler' } },
    },
    {
      plan: [
        'BBBBBBBBBBB',
        'Bg..SSS...B',
        'B...SSS.P.B',
        'B.........B',
        'B.G.G..%<.B',
        'B......<<.B',
        'B.G.G.....B',
        'Bg...!...1B',
        'BBBBBBBBBBB',
      ],
      rooms: { 1: roof('Canal Court · Roof') },
      extras: { '!': { enemy: 'patch-jay' }, '%': TANK },
    },
  ],
};

const LAUNDRY: BuildingPlan = {
  id: 'wash',
  at: [2, 58],
  walls: 'cladding',
  floors: [
    {
      plan: [
        '#########',
        '#wwww%<H#',
        '#....<<.#',
        '#k@.1...#',
        '#k......#',
        '##WDDDW##',
      ],
      rooms: { 1: { id: 'laundry', floor: 'terrazzo', theme: 'wet', name: 'Rinse Row laundry', light: ['#ff9ac8', 1, 6] } },
      extras: { '@': { person: 'washer-mina' }, '%': { object: 'fl-wash', stance: 'free', facing: 'south' }, k: { object: 'counter', stance: 'free', facing: 'east' } },
    },
    {
      plan: [
        '#########',
        '#bb.s..H#',
        '#.......#',
        '#..1hhh.#',
        '#tc.hhh.#',
        '#########',
      ],
      rooms: { 1: { ...home('loft', WARM), name: 'Rinse Row laundry · Loft' } },
    },
  ],
};

const WASHERS_ROW: BuildingPlan = {
  id: 'row',
  at: [13, 60],
  walls: 'brick',
  stairs: 'east',
  floors: [
    {
      plan: [
        '########',
        '#SSS..s#',
        '#SSS..s#',
        '#..1..z#',
        '#.....p#',
        '##DD####',
      ],
      rooms: { 1: { id: 'hall', floor: 'terrazzo', theme: 'home', also: ['civic'], name: 'Washers’ Row', light: COOL } },
    },
    {
      plan: [
        '########',
        '#SSS.bb#',
        '#SSS...#',
        '#..1.@.#',
        '#tc.zzp#',
        '########',
      ],
      rooms: { 1: { ...home('studio', WARM), name: 'Washers’ Row · Level 2' } },
      extras: { '@': { person: 'presser-tobi' } },
    },
    {
      plan: [
        'BBBBBBBB',
        'BSSS..gB',
        'BSSS...B',
        'B..hhh.B',
        'Bg.1...B',
        'BBBBBBBB',
      ],
      rooms: { 1: roof('Washers’ Row · Roof', false) },
    },
  ],
};

const FERRY_HOUSE: BuildingPlan = {
  id: 'ferry',
  at: [31, 60],
  walls: 'cladding',
  stairs: 'east',
  floors: [
    {
      plan: [
        '#########',
        '#SSS.vff#',
        '#SSS..k@#',
        '#..1..k.#',
        '#Z......#',
        '##WDDDW##',
      ],
      rooms: { 1: { id: 'waiting', floor: 'terrazzo', theme: 'transit', also: ['office', 'civic'], name: 'Ferry House', light: COOL } },
      extras: { '@': { person: 'purser-otti' }, k: { object: 'counter', stance: 'free', facing: 'west' } },
    },
    {
      plan: [
        '#########',
        '#SSS.%<p#',
        '#SSS....#',
        '#...1...#',
        '#tc.%<I.#',
        '#########',
      ],
      rooms: { 1: { ...home('bunks', WARM), name: 'Ferry House · Crew bunks' } },
      extras: { '%': CAPSULE },
    },
  ],
};

export const WEST_BANK: readonly BuildingPlan[] = [RELAY, HALDEN, BOLT_HOUSE, RIG_LAB, MARKET_HOUSE, NARROW_HOUSE, CANAL_COURT, LAUNDRY, WASHERS_ROW, FERRY_HOUSE];
