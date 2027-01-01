import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasLittleMemory, isConstrained, isConstrainedDevice, isInterpreted, restWhenInterpreted, workerCountFor, type DeviceTraits } from '../src/state/deviceBudget.ts';

const desktop: DeviceTraits = {
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  maxTouchPoints: 0,
  coarsePointer: false,
  finePointer: true,
  deviceMemory: 8,
  interpreted: false,
};

test('phones, tablets and low-memory machines are constrained, desktops are not', () => {
  assert.equal(isConstrainedDevice(desktop), false);
  assert.equal(isConstrainedDevice({ ...desktop, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1', deviceMemory: undefined }), true);
  assert.equal(isConstrainedDevice({ ...desktop, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15', maxTouchPoints: 5, deviceMemory: undefined }), true);
  assert.equal(isConstrainedDevice({ ...desktop, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15', deviceMemory: undefined }), false);
  assert.equal(isConstrainedDevice({ ...desktop, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' }), true);
  assert.equal(isConstrainedDevice({ ...desktop, deviceMemory: 4 }), true);
  assert.equal(isConstrainedDevice({ ...desktop, coarsePointer: true, finePointer: false }), true);
  assert.equal(isConstrainedDevice({ ...desktop, coarsePointer: true, finePointer: true, maxTouchPoints: 10 }), false);
});

test('a desktop whose browser interprets its script is constrained too', () => {
  assert.equal(isConstrainedDevice({ ...desktop, interpreted: true }), true);
  assert.equal(hasLittleMemory({ ...desktop, interpreted: true }), false);
});

test('constrained devices mesh in up to two workers, others in up to three, leaving a core free', () => {
  assert.equal(workerCountFor(8, false), 3);
  assert.equal(workerCountFor(3, false), 2);
  assert.equal(workerCountFor(1, false), 1);
  assert.equal(workerCountFor(0, false), 3);
  assert.equal(workerCountFor(8, true), 2);
  assert.equal(workerCountFor(2, true), 1);
});

test('only a reported small memory counts as little, since iPhones report none', () => {
  assert.equal(hasLittleMemory({ ...desktop, deviceMemory: 4 }), true);
  assert.equal(hasLittleMemory(desktop), false);
  assert.equal(hasLittleMemory({ ...desktop, deviceMemory: undefined }), false);
});

test('outside a browser nothing is constrained', () => {
  assert.equal(isConstrained(), false);
  assert.equal(isInterpreted(), false);
  assert.equal(restWhenInterpreted(100), 0);
});
