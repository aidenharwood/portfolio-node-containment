import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';

type Mark = DistrictLayout['decals'][number];
const amber = '#ffb338';
const chalk = '#bce9df';
const mark = (room: string, dx: number, dy: number, tint: string, width = 1, height = 1, pattern: Mark['pattern'] = 'compass'): Mark =>
  ({ kind: 'stencil', pattern, tint, at: { room, dx, dy }, width, height });

// The amber roll-call stamp follows the recruit from parade to processing.
export function kestrelMarks(id: string): Mark[] {
  const marks: Mark[] = [];
  if (id === 'site-kestrel') {
    for (let row = 0; row < 3; row++) {
      for (let file = 0; file < 10; file++) {
        marks.push(mark('ground', 21 + file * 2 + (file >= 5 ? 2 : 0), 24 + row * 2, chalk));
      }
    }
    marks.push(mark('ground', 31, 23, amber));
    // Pairs of targets share a bay. The containment ring stands apart.
    for (const [index, tint] of ['#ff976e', '#81ddff', '#ce9cff'].entries()) {
      const x = 3 + index * 12;
      marks.push(mark('training-yard', x, 2, tint, 11, 5, 'border'));
      for (const offset of [2, 8]) marks.push(mark('training-yard', x + offset, 4, tint));
    }
    marks.push(mark('training-yard', 4, 7, amber, 3, 3));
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
