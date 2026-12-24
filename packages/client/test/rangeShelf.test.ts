import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RangeShelf } from '../src/render/world/rangeShelf.ts';

test('ranges are laid end to end and a freed one is used again', () => {
  const shelf = new RangeShelf();
  assert.deepEqual([shelf.take(10), shelf.take(5), shelf.take(7)], [0, 10, 15]);
  shelf.give(10, 5);
  assert.equal(shelf.take(3), 10);
  assert.equal(shelf.take(2), 13);
  assert.equal(shelf.end, 22);
});

test('neighbouring gaps join, and a gap at the end is handed back', () => {
  const shelf = new RangeShelf();
  const [first, second, third, last] = [shelf.take(4), shelf.take(4), shelf.take(4), shelf.take(4)];
  shelf.give(first, 4);
  shelf.give(third, 4);
  shelf.give(second, 4);
  assert.equal(shelf.take(12), 0);
  shelf.give(0, 12);
  shelf.give(last, 4);
  assert.equal(shelf.end, 0);
});

test('ranges in use never overlap', () => {
  const shelf = new RangeShelf();
  const held = new Map<number, number>();
  let roll = 7;
  const next = (below: number): number => (roll = (roll * 48271) % 2147483647) % below;
  for (let turn = 0; turn < 3000; turn++) {
    if (held.size > 0 && next(3) === 0) {
      const [at, size] = [...held][next(held.size)]!;
      shelf.give(at, size);
      held.delete(at);
    } else {
      const size = 1 + next(40);
      held.set(shelf.take(size), size);
    }
    let reached = 0;
    for (const [at, size] of [...held].sort(([one], [other]) => one - other)) {
      assert.ok(at >= reached);
      reached = at + size;
    }
    assert.ok(reached <= shelf.end);
  }
});
