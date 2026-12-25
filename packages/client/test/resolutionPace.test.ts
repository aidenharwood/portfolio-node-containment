import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ResolutionPace } from '../src/render/resolutionPace.ts';

const TARGET = 1000 / 60;
const LEAST = 1 / 1.75;

function play(pace: ResolutionPace, seconds: number, gapAt: (share: number) => number): number {
  let changes = 0;
  for (let spent = 0; spent < seconds * 1000; ) {
    const gap = Math.max(TARGET, gapAt(pace.share));
    spent += gap;
    if (pace.sample(gap, TARGET, LEAST)) changes++;
  }
  return changes;
}

test('a phone held back by its pixels draws fewer of them until it keeps up', () => {
  const pace = new ResolutionPace();
  const gapAt = (share: number): number => 6 + 22 * share ** 2;
  play(pace, 8, gapAt);
  assert.ok(pace.share < 1 && pace.share >= LEAST);
  assert.ok(gapAt(pace.share) <= TARGET * 1.2, String(gapAt(pace.share)));
});

test('the resolution never falls below its floor', () => {
  const pace = new ResolutionPace();
  play(pace, 30, (share) => 80 * share ** 2);
  assert.equal(pace.share, LEAST);
});

test('a phone held back by anything else keeps its full resolution', () => {
  const pace = new ResolutionPace();
  let full = 0;
  for (let second = 0; second < 60; second++) {
    play(pace, 1, () => 30);
    if (pace.share === 1) full++;
  }
  assert.ok(full > 50, String(full));
});

test('the resolution comes back once the scene is light again', () => {
  const pace = new ResolutionPace();
  play(pace, 8, (share) => 30 * share ** 2);
  assert.ok(pace.share < 1);
  play(pace, 90, () => 8);
  assert.equal(pace.share, 1);
});

test('a phone at its limit settles instead of hunting up and down', () => {
  const pace = new ResolutionPace();
  const gapAt = (share: number): number => 4 + 20 * share ** 2;
  play(pace, 60, gapAt);
  assert.ok(play(pace, 300, gapAt) <= 12);
});

test('walking into a heavier place partway through a second does not hide that a cut helped', () => {
  for (const onset of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const pace = new ResolutionPace();
    play(pace, 3 + onset, () => TARGET);
    play(pace, 12, (share) => 5 + 25 * share ** 2);
    assert.ok(pace.share < 0.8, `${onset}: ${pace.share}`);
  }
});

test('a hitch while streaming is not taken for a slow phone', () => {
  const pace = new ResolutionPace();
  for (let frame = 0; frame < 600; frame++) pace.sample(frame % 60 === 0 ? 150 : TARGET, TARGET, LEAST);
  assert.equal(pace.share, 1);
});
