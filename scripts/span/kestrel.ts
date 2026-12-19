import type { TileKindId } from '../../packages/shared/src/world/tiles.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';

type Mark = DistrictLayout['decals'][number];
const amber = '#ffb338';
const chalk = '#bce9df';
const mark = (room: string, dx: number, dy: number, tint: string, width = 1, height = 1, pattern: Mark['pattern'] = 'compass'): Mark =>
  ({ kind: 'stencil', pattern, tint, at: { room, dx, dy }, width, height });

// The amber salvage stamp follows the crew from landing to processing.
export function kestrelMarks(id: string): Mark[] {
  const marks: Mark[] = [];
  if (id === 'site-kestrel') {
    marks.push(mark('ground', 30, 27, amber));
    for (const [x, y, tint] of [[5, 4, '#ff976e'], [17, 4, '#81ddff'], [5, 8, '#ce9cff']] as const) {
      marks.push(mark('training-yard', x - 2, y - 1, tint, 11, 3, 'border'));
      for (const offset of [0, 6]) marks.push(mark('training-yard', x + offset, y, tint));
    }
    marks.push(mark('training-yard', 16, 7, amber, 3, 3));
  }
  if (id === 'kestrel-commons') {
    for (const room of ['the-mess', 'commons-stores', 'fabrication-shed', 'commons-clinic', 'barracks-41']) {
      marks.push(mark(room, 5, 6, amber, 2, 2));
    }
    for (const x of [1, 4, 7]) marks.push(mark('fabrication-shed', x, 3, chalk, 2, 1, 'stripe'));
    marks.push(mark('the-mess', 1, 1, chalk, 2, 1, 'stripe'));
  }
  if (id === 'kestrel-intake') {
    for (const x of [4, 8, 12, 18, 22]) marks.push(mark('processing', x, 3, chalk));
    marks.push(mark('processing', 15, 3, amber), mark('lab-a', 4, 1, amber));
  }
  return marks;
}

// Paint water first. The walkable layers above it are connected piers and
// causeways. The outer ring connects to the mainland road and rail network.
export function waterfront(id: string): DistrictLayout['steps'] {
  const steps: DistrictLayout['steps'] = [];
  const paint = (tile: TileKindId, ...rects: [number, number, number, number][]) => {
    for (const [x, y, width, height] of rects) steps.push({ kind: 'patch', rect: { x, y, width, height }, tile });
  };
  if (id === 'site-kestrel') {
    // A salvage hulk run aground between the western prison quay and
    // the eastern breakers. Narrow gangways across the cut meet on deck.
    paint('water', [6, 6, 52, 52]);
    paint('rust', [6, 9, 15, 44], [21, 38, 37, 20], [41, 15, 17, 13], [44, 27, 10, 12]);
    paint('concrete', [6, 22, 11, 3], [6, 36, 14, 4], [12, 51, 4, 7], [47, 7, 4, 10]);
    paint('rust', [24, 9, 12, 24], [22, 11, 16, 20], [26, 7, 8, 3], [28, 6, 4, 2]);
    paint('boards', [24, 10, 12, 20], [27, 29, 6, 6], [28, 6, 4, 5], [15, 21, 12, 3], [32, 26, 19, 3]);
    paint('grate', [27, 34, 24, 4], [37, 32, 4, 7], [15, 36, 15, 3], [28, 19, 4, 6]);
    paint('plating', [24, 24, 12, 6], [37, 34, 5, 4], [44, 29, 9, 7]);
    paint('hazard', [24, 24, 1, 6], [35, 24, 1, 2], [35, 29, 1, 1]);
  }
  if (id === 'kestrel-commons') {
    paint('water', [7, 7, 50, 39]);
    paint('boards', [8, 9, 18, 15], [27, 7, 16, 14], [41, 18, 16, 15], [8, 29, 16, 15], [27, 31, 16, 14],
      [6, 24, 52, 3], [24, 6, 4, 42], [13, 22, 5, 8], [33, 17, 4, 16], [37, 29, 14, 3], [13, 42, 24, 6], [48, 31, 4, 16]);
    paint('terrazzo', [28, 22, 10, 7], [30, 42, 4, 6]);
    paint('grate', [43, 33, 11, 3], [46, 38, 8, 2]);
  }
  if (id === 'recruit-lines') {
    paint('grass', [6, 6, 52, 52]);
    paint('water', [7, 10, 14, 8], [12, 18, 8, 3], [20, 15, 4, 23], [20, 33, 21, 5], [39, 26, 4, 12], [42, 26, 14, 4], [45, 43, 10, 11]);
    paint('soil', [9, 34, 9, 4], [27, 25, 7, 6], [47, 8, 7, 4], [27, 44, 4, 9]);
    paint('gravel', [6, 30, 29, 3], [30, 20, 4, 37], [32, 23, 25, 3], [44, 24, 4, 18], [14, 50, 29, 3], [17, 32, 3, 7]);
    paint('boards', [19, 29, 6, 5], [29, 32, 6, 7], [43, 25, 6, 6]);
  }
  return steps;
}

// The upper galleries of a flooded customs house. The two north bridges
// put the infirmary and the file room on a loop, clear of the southern pit.
export const undertow: DistrictLayout['steps'] = [
  { kind: 'patch', rect: { x: 14, y: 14, width: 36, height: 3 }, tile: 'water' },
  { kind: 'room', id: 'lift-lobby', rect: { x: 2, y: 20, width: 10, height: 7 }, floor: 'rust', shape: 'rect' },
  { kind: 'room', id: 'processing', rect: { x: 18, y: 18, width: 28, height: 12 }, floor: 'boards', shape: 'rect' },
  { kind: 'room', id: 'ward', rect: { x: 17, y: 3, width: 12, height: 10 }, floor: 'ceramic', shape: 'rect' },
  { kind: 'room', id: 'lab-a', rect: { x: 35, y: 3, width: 12, height: 10 }, floor: 'terrazzo', shape: 'rect' },
  { kind: 'room', id: 'amber-cells', rect: { x: 7, y: 34, width: 40, height: 12 }, floor: 'rust', shape: 'rect' },
  { kind: 'room', id: 'lower-lift', rect: { x: 52, y: 35, width: 9, height: 7 }, floor: 'plating', shape: 'rect' },
  { kind: 'link', from: 'lift-lobby', to: 'processing', width: 3, floor: 'grate' },
  { kind: 'link', from: 'processing', to: 'lab-a', width: 3, floor: 'boards' },
  { kind: 'link', from: 'processing', to: 'ward', width: 2, floor: 'grate' },
  { kind: 'link', from: 'ward', to: 'lab-a', width: 2, floor: 'grate' },
  { kind: 'link', from: 'processing', to: 'amber-cells', width: 3, floor: 'hazard' },
  { kind: 'link', from: 'amber-cells', to: 'lower-lift', width: 2, floor: 'grate' },
];
