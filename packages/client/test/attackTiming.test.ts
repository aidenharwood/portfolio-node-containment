import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AttackMotion } from '@containment/shared';
import { ATTACK_CONTACT, ATTACK_DURATION_MS } from '../src/state/attackTiming.ts';
import { ATTACK_KEYS } from '../src/lowpoly/motions.ts';

const MAX_CONTACT_DELAY_MS = 320;

test('every attack motion lands its contact on a keyframe, soon enough to feel responsive', () => {
  for (const motion of Object.keys(ATTACK_CONTACT) as AttackMotion[]) {
    assert.ok(ATTACK_KEYS[motion].some(([time]) => time === ATTACK_CONTACT[motion]), `${motion} has a key at its contact ${ATTACK_CONTACT[motion]}`);
    assert.ok(ATTACK_CONTACT[motion] * ATTACK_DURATION_MS[motion] <= MAX_CONTACT_DELAY_MS, `${motion} contact comes within ${MAX_CONTACT_DELAY_MS} ms`);
  }
});
