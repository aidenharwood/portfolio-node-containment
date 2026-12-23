import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GUTTER_SIDES, holdsWater, puddleLevelAt, puddleMap, type GroundWater } from '../src/render/surface/puddles.ts';

const ROAD: GroundWater = { holds: 1, gutters: 0 };
const SPAN = 60;
const PER_TILE = 8;
const SIZE = SPAN * PER_TILE;

const wetAt = (ground: GroundWater, wetness: number): boolean[] =>
  Array.from({ length: SIZE * SIZE }, (_, index) => puddleLevelAt((index % SIZE) / PER_TILE, Math.floor(index / SIZE) / PER_TILE, ground, wetness) > 0);

const shareOf = (wet: readonly boolean[]): number => wet.filter(Boolean).length / wet.length;

function puddleSizes(wet: readonly boolean[]): number[] {
  const seen = new Uint8Array(wet.length);
  const sizes: number[] = [];
  for (let start = 0; start < wet.length; start++) {
    if (!wet[start] || seen[start]) continue;
    const open = [start];
    seen[start] = 1;
    let size = 0;
    while (open.length > 0) {
      const at = open.pop()!;
      size++;
      const x = at % SIZE;
      for (const next of [x > 0 ? at - 1 : -1, x < SIZE - 1 ? at + 1 : -1, at - SIZE, at + SIZE]) {
        if (next < 0 || next >= wet.length || !wet[next] || seen[next]) continue;
        seen[next] = 1;
        open.push(next);
      }
    }
    sizes.push(size / PER_TILE ** 2);
  }
  return sizes.sort((a, b) => a - b);
}

const downpour = wetAt(ROAD, 1);

test('puddles come in every size, from a splash to a pool across several tiles', () => {
  const sizes = puddleSizes(downpour);
  assert.ok(sizes.length > 80, `${sizes.length} puddles`);
  assert.ok(sizes.filter((size) => size < 0.25).length > 20, 'small ones');
  assert.ok(sizes.filter((size) => size >= 0.25 && size < 2).length > 20, 'middling ones');
  assert.ok(sizes.filter((size) => size >= 4).length > 5, 'large ones');
});

test('most of the ground stays free of puddles, and some stretches have none at all', () => {
  const share = shareOf(downpour);
  assert.ok(share > 0.08 && share < 0.3, `${share}`);
  const stretch = 6 * PER_TILE;
  const shares = Array.from({ length: 100 }, (_, index) => {
    const [left, top] = [(index % 10) * stretch, Math.floor(index / 10) * stretch];
    let wet = 0;
    for (let y = top; y < top + stretch; y++) for (let x = left; x < left + stretch; x++) if (downpour[y * SIZE + x]) wet++;
    return wet / stretch ** 2;
  });
  assert.ok(shares.filter((wet) => wet < 0.05).length >= 10, 'nearly dry stretches');
  assert.ok(shares.some((wet) => wet > 0.4), 'a flooded one');
});

test('puddles shrink in light rain, and on ground that drains', () => {
  assert.ok(shareOf(wetAt(ROAD, 0.6)) < shareOf(downpour) * 0.8);
  assert.ok(shareOf(wetAt({ holds: holdsWater('paving'), gutters: 0 }, 1)) < shareOf(downpour));
  assert.equal(shareOf(wetAt({ holds: holdsWater('grate'), gutters: 0 }, 1)), 0);
  assert.equal(shareOf(wetAt(ROAD, 0)), 0);
});

test('water gathers along a kerb, on the side the kerb is on', () => {
  GUTTER_SIDES.forEach(([ox, oz], side) => {
    const share = (towards: number): number => {
      const along = Array.from({ length: 600 }, (_, index) => index * 0.37);
      const tile = (at: number): number => Math.round(at);
      return along.filter((at) => puddleLevelAt(ox === 0 ? at : tile(at) + ox * towards, oz === 0 ? at : tile(at) + oz * towards, { holds: 1, gutters: 1 << side }, 1) > 0).length / along.length;
    };
    assert.ok(share(0.45) > share(-0.45) + 0.2, `side ${side}`);
  });
});

test('the puddle map is drawn once and tiles without a seam', () => {
  const map = puddleMap();
  assert.equal(puddleMap(), map);
  const jump = (x: number): number => Math.max(...Array.from({ length: 200 }, (_, row) => Math.abs(puddleLevelAt(x - 0.02, row * 0.2, ROAD, 1) - puddleLevelAt(x + 0.02, row * 0.2, ROAD, 1))));
  assert.ok(jump(40) < 0.2 && jump(80) < 0.2);
});
