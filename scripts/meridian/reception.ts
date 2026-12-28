import { RECEPTION, RECEPTION_START } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { raise, type BuildingPlan } from './building.ts';
import { drawing } from './drawing.ts';
import { ALARM, AMBER, COLD, COOL, counterFacing, GREEN, WARM } from './rooms.ts';

const HALLS: BuildingPlan = {
  id: 'reception',
  at: [1, 1],
  walls: 'wall',
  floors: [
    {
      plan: [
        '##########################################',
        '#www..n...pO#GGG.G..:..n..G#.%..^..x..n..#',
        '#...........#..............#.............#',
        '#....@......#......&.......#...$.........#',
        '#...........#.2............#.3...........#',
        '#..1........D..............#.............#',
        '#...........#..............D.............#',
        '#Z...ctc....#....*....ctc..#.+..+....+...#',
        '#p..........#....*......p..#x..........xx#',
        '##################################D#######',
        '#...n....#fffs..s.#I.I..v.n#G.G.?.....b.b#',
        '#........#........#.....,..#.............#',
        '#..=<<...#..;.....#....kkk.#.._..........#',
        '#..<<<...D..d.....D........#.4...........#',
        '#.....8..#..c.....#..6.....#.....>.......#',
        '#........#....7...#........#..........>..#',
        '#...p..Z.#p...ff..#p.....Z.#l.l.........p#',
        '######################D#############D#####',
        '#................................W......n#',
        '#.[<.........................]<..W......A#',
        '#.<<...............!.........<<..W......A#',
        '#................................W.......#',
        '#................................D.5....A#',
        '#...{............................W.......#',
        '#.......~..........."............W.../...#',
        '#................................W.......#',
        '#...{.....................!......W.......#',
        '#..........~.....................D.......#',
        '#.....................9..........W.......#',
        '#..............".................W.......#',
        '#................................W.......#',
        '#...{....................\\.......W.......#',
        '#................................W.......#',
        '#.[<................\\........]<..W......x#',
        '#.<<.........................<<..W......x#',
        '#................................Wx.....x#',
        '##########################################',
      ],
      rooms: {
        1: { id: 'drying-room', floor: 'terrazzo', theme: 'wet', also: ['civic'], name: 'Drying Room', light: WARM },
        2: { id: 'winter-garden', floor: 'concrete', theme: 'garden', also: ['canteen', 'civic'], name: 'Winter Garden', light: ['#ffe0a8', 1, 8] },
        3: { id: 'workshop', floor: 'plating', theme: 'works', also: ['shop'], name: 'Workshop', light: ['#ffb070', 1, 8] },
        4: { id: 'infirmary', floor: 'ceramic', theme: 'medical', also: ['works'], name: 'Infirmary', light: GREEN },
        5: { id: 'firing-line', floor: 'plating', theme: 'camp', also: ['office'], name: 'Firing Line', light: AMBER },
        6: { id: 'cash-office', floor: 'terrazzo', theme: 'civic', also: ['shop'], name: 'Cash Office', light: COLD },
        7: { id: 'records', floor: 'carpet', theme: 'archive', also: ['office'], name: 'Records', light: AMBER },
        8: { id: 'boathouse', floor: 'grate', theme: 'transit', also: ['wet'], name: 'Boathouse', light: COOL },
        9: { id: 'range', floor: 'concrete', theme: 'containment', name: 'Range', hostile: true, light: ALARM },
      },
      extras: {
        '@': { person: 'reception-pym' },
        '&': { person: 'reception-tull' },
        $: { person: 'reception-bex' },
        _: { person: 'reception-osei' },
        '/': { person: 'reception-kade' },
        ',': { person: 'reception-merrin' },
        ';': { person: 'reception-quince' },
        ':': { object: 'w1-oven', stance: 'free', facing: 'south' },
        '*': 'eel-trap',
        '%': { object: 'w1-furnace', stance: 'free', facing: 'south' },
        '^': { object: 'w1-press', stance: 'free', facing: 'south' },
        '?': { object: 'w1-synth', stance: 'free', facing: 'south' },
        '+': 'w1-drone',
        '>': 'w1-residue',
        '=': { object: 'reception-boat', stance: 'free', facing: 'west' },
        k: counterFacing('south'),
        '[': 'containment-cell',
        ']': 'secure-cell',
        '{': 'cordon-post',
        '!': { enemy: 'training-drone' },
        '"': { enemy: 'echo-decoy' },
        '\\': { enemy: 'plated-drone' },
        '~': { enemy: 'well-echo' },
      },
    },
  ],
};

const DOORS = [
  ['yard', 13, 6, 'east'],
  ['workshop', 28, 7, 'east'],
  ['infirmary', 35, 10, 'south'],
  ['range', 37, 18, 'south'],
  ['cashier', 23, 18, 'south'],
  ['records', 19, 14, 'east'],
  ['boat', 10, 14, 'east'],
] as const;

export function reception(): DistrictLayout {
  const plan = drawing(RECEPTION, 44, 39, { aloft: true });
  raise(plan, HALLS, 0);
  plan.paint(14, 8, 4, 2, 'w');
  plan.paint(2, 11, 2, 7, 'w');
  for (const [door, x, y, facing] of DOORS) plan.put(`reception-door-${door}`, x, y, facing);
  return plan.finish({
    name: 'MCorp Reception',
    subtitle: 'Processing centre for new persons',
    anchors: { start: RECEPTION_START, recovery: RECEPTION_START },
    recovery: { districtId: RECEPTION, anchor: 'recovery' },
    ambience: { darkness: 0.5, tint: '#ffd9a8', fog: '#1a1c30', weather: [], haze: 0.35 },
  });
}
