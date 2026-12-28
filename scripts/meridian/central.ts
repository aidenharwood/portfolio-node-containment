import { CENTRAL, CENTRAL_WIDTH, EXCHANGE_SQUARE, SQUARE_RECOVERY, TALLY_AT } from '../../packages/shared/src/content/meridian/places.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';
import { raise } from './building.ts';
import { CENTRAL_BLOCKS } from './centralBlocks.ts';
import { peopleCentral } from './centralCrowd.ts';
import { drawing, type Drawing, type Spot } from './drawing.ts';

const HEIGHT = 80;
const BRIDGES = [21, 43] as const;
const AXIS = 32;
const SQUARE = { x: 16, y: 40, width: 33, height: 20 } as const;

const mirrored = (offsets: readonly number[], y: number): readonly Spot[] => offsets.flatMap((offset): readonly Spot[] => [[AXIS - offset, y], [AXIS + offset, y]]);

function drawGround({ paint }: Drawing): void {
  paint(4, 20, 56, 44, ',');
  paint(19, 9, 26, 11, ',');
  paint(22, 16, 21, 5, 'P');
  paint(4, 24, 56, 2, 'P');
  paint(30, 24, 5, 19, 'P');
  paint(4, 40, 56, 3, 'P');
  paint(SQUARE.x, 46, SQUARE.width, 14, 'P');
  paint(4, 21, 56, 3, '^');
  paint(4, 43, 56, 3, '^');
  paint(16, 60, 33, 4, 'P');
  paint(12, 64, 41, 4, '=');
  paint(29, 68, 7, 4, '=');
}

function drawBridges({ paint, scatter }: Drawing): void {
  for (const y of BRIDGES) {
    for (const x of [0, 60]) paint(x, y, 4, 3, '=');
    for (const x of [4, 59]) scatter('fl-guide', [[x, y - 1], [x, y + 3]]);
  }
}

function drawStation({ paint, put, scatter }: Drawing): void {
  paint(0, 7, CENTRAL_WIDTH, 2, 'T');
  paint(22, 5, 20, 11, 'C');
  paint(23, 6, 18, 9, ';');
  paint(23, 6, 18, 1, 'C');
  paint(22, 7, 20, 2, 'T');
  paint(31, 15, 3, 1, 'D');
  for (const x of [22, 41]) paint(x, 11, 1, 2, 'D');
  scatter('w1-strip', [[25, 14], [38, 14]]);
  put('city-guide', 26, 20);
  scatter('street-bench', mirrored([6, 8], 16));
  scatter('fl-vend', mirrored([10], 16));
  scatter('litter-bin', mirrored([7], 16));
}

function drawNorthStreet({ scatter }: Drawing): void {
  scatter('street-lamp', mirrored([4, 12, 16, 26], 20));
  scatter('fl-guide', mirrored([8, 16, 24], 24));
  scatter('trash-bags', [[15, 27], [49, 27]]);
  scatter('utility-pole', [[14, 33], [50, 33]]);
}

function drawColonnade({ put, scatter, person }: Drawing): void {
  put('tally', TALLY_AT.x - 3, TALLY_AT.y, 'south');
  scatter('arcade-post', mirrored([7, 11, 15], 42));
  person('counter-fenn', 29, 41);
  person('warden-aster', 37, 41);
  for (const x of [13, 51]) put('street-lamp', x, 42);
}

function drawSquare({ paint, put, scatter, person, light }: Drawing): void {
  for (const x of [27, 34]) paint(x, 54, 4, 4, 'w');
  scatter('street-lamp', mirrored([8, 15], 46));
  put('city-guide', 26, 46);
  for (const y of [48, 53, 58]) scatter('square-tree', mirrored([9], y));
  for (const y of [50, 51, 55, 56]) {
    put('street-bench', AXIS - 9, y, 'east');
    put('street-bench', AXIS + 9, y, 'west');
  }
  scatter('litter-bin', mirrored([10], 53));
  scatter('square-tree', mirrored([13], 58));
  scatter('fl-guide', mirrored([6], 57));
  person('busker-lio', 32, 59);
  put('jo-post-pool', 39, 56);
  put('jo-post-gate', 34, 41);
  put('jo-post-door', 44, 40);
  for (const [x, y] of mirrored([5], 50)) light(x, y, '#ffd9a0', 0.55, 8);
}

function drawFoodLane({ put }: Drawing): void {
  for (const [stall, y] of [['street-stall', 48], ['food-stall', 51], ['street-stall', 54], ['food-stall', 57]] as const) put(stall, 16, y, 'east');
}

function drawTerrace({ put, scatter }: Drawing): void {
  for (const x of [44, 47]) for (const y of [48, 51, 55]) {
    put('cafe-table', x, y);
    put('chair', x - 1, y, 'east');
    put('chair', x + 1, y, 'west');
  }
  put('extra-place', 47, 53);
  put('chair', 46, 53, 'east');
  scatter('overgrown-planter', [[48, 46], [48, 59]]);
}

function drawGarden({ paint, put, scatter }: Drawing): void {
  paint(4, 47, 11, 13, '"');
  paint(9, 47, 1, 13, '*');
  paint(4, 53, 11, 1, '*');
  for (const y of [49, 51, 55, 57]) scatter('overgrown-planter', [[5, y], [7, y], [11, y], [13, y]].filter(([x]) => !((x === 7 && y === 51) || (x === 11 && y === 55) || (x === 7 && y === 55) || (x === 11 && y === 51))) as Spot[]);
  scatter('w1-culture', [[7, 51], [11, 51], [7, 55], [11, 55]]);
  put('street-bench', 4, 53, 'east');
  put('street-bench', 14, 53, 'west');
  scatter('path-light', [[8, 47], [10, 59]]);
}

function drawRiverside({ put, scatter }: Drawing): void {
  for (const [x, y] of mirrored([7, 12, 17], 64)) put('street-bench', x, y, 'south');
  scatter('street-lamp', mirrored([5, 14], 63));
  scatter('w1-strip', mirrored([10, 19], 67));
  scatter('mooring-post', mirrored([4, 20], 67));
  scatter('eel-trap', [[29, 71], [35, 71]]);
  put('ferry-central', 24, 68);
}

const AMBIENCE: DistrictLayout['ambience'] = { darkness: 0.66, tint: '#f0c79a', fog: '#241d35', sky: '#0f1430', weather: ['rain', 'mist'], haze: 0.8 };

export function centralStorey(index: number): DistrictLayout {
  const plan = drawing(`${CENTRAL}-${index + 1}`, CENTRAL_WIDTH, HEIGHT, { aloft: true });
  for (const building of CENTRAL_BLOCKS) if (building.floors[index]) raise(plan, building, index);
  return plan.finish({ name: 'Meridian Central', subtitle: `New Meridian · Level ${index + 1}`, anchors: {}, ambience: AMBIENCE, recovery: { districtId: CENTRAL, anchor: 'recovery' } });
}

export function central(): DistrictLayout {
  const plan = drawing(CENTRAL, CENTRAL_WIDTH, HEIGHT);
  for (const draw of [drawGround, drawBridges, drawStation, drawNorthStreet, drawColonnade, drawSquare, drawFoodLane, drawTerrace, drawGarden, drawRiverside]) draw(plan);
  for (const building of CENTRAL_BLOCKS) raise(plan, building, 0);
  peopleCentral(plan);

  plan.area('central', 'Meridian Central', { x: 0, y: 0, width: CENTRAL_WIDTH, height: HEIGHT });
  plan.area(EXCHANGE_SQUARE, 'Exchange Square', SQUARE);
  plan.area('terrace', 'The Long Table · Terrace', { x: 43, y: 47, width: 6, height: 9 }, { theme: 'canteen' });
  plan.area('ration-garden', 'Ration Garden', { x: 4, y: 47, width: 11, height: 13 });
  plan.area('riverside', 'Riverside', { x: 12, y: 60, width: 41, height: 12 });
  plan.area('tram-terminal', 'Central Station', { x: 23, y: 6, width: 18, height: 9 }, { sign: 'tram-central' });
  for (const offset of BRIDGES) for (const side of ['west', 'east'] as const) plan.footbridge('central', side, offset);

  return plan.finish({
    name: 'Meridian Central',
    subtitle: 'New Meridian · Sector 01',
    assemblies: [{ id: 'central-car', assembly: 'tram-car', at: { x: 29, y: 7 } }],
    anchors: { arrival: SQUARE_RECOVERY, recovery: SQUARE_RECOVERY, tramPlatform: { x: 32, y: 10 } },
    ambience: AMBIENCE,
    recovery: { districtId: CENTRAL, anchor: 'recovery' },
  });
}
