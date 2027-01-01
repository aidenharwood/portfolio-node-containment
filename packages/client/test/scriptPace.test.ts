import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isInterpretedPace, timeSort, timeSteps } from '../src/state/scriptPace.ts';

const ticking = (readings: readonly number[]): (() => number) => {
  let at = 0;
  return () => readings[Math.min(at++, readings.length - 1)]!;
};

test('script that keeps up with a native sort is compiled, however slow the machine', () => {
  assert.equal(isInterpretedPace({ stepNs: 15, sortNs: () => 76 }), false);
  assert.equal(isInterpretedPace({ stepNs: 60, sortNs: () => 366 }), false);
});

test('script that lags behind a native sort is interpreted, however fast the machine', () => {
  assert.equal(isInterpretedPace({ stepNs: 200, sortNs: () => 76 }), true);
  assert.equal(isInterpretedPace({ stepNs: 100, sortNs: () => 105 }), true);
  assert.equal(isInterpretedPace({ stepNs: 900, sortNs: () => 400 }), true);
});

test('quick script never waits for the sort to be timed', () => {
  assert.equal(isInterpretedPace({ stepNs: 15, sortNs: () => assert.fail('sorted for nothing') }), false);
});

test('one hiccup does not slow the reading, because the quickest run counts', () => {
  assert.equal(timeSteps(ticking([0, 50, 50, 54, 54, 99])), 200);
});

test('a clock that stands still still ends the sort', () => {
  assert.equal(timeSort(() => 5), 0);
});
