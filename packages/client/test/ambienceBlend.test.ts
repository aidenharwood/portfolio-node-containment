import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT } from '@containment/shared';
import { createBlendedAmbience, easeAmbience, sampleAmbience } from '../src/render/world/ambienceBlend.ts';

const overworld = GAME_CONTENT.levels.get('overworld')!;
const vault = GAME_CONTENT.levels.get('vesper-b1')!;
const fringeYard = overworld.layout.toLevelPoint('arcade-mile', { x: 20, y: 20 });

test('Halcyon rains on open ground and Vesper Deep grows spores under cover', () => {
  const fringe = sampleAmbience(overworld, fringeYard);
  assert.equal(fringe.weather.rain, 1);
  assert.ok(fringe.exposure > 0.5);
  assert.ok(fringe.haze > 1);
  const deep = sampleAmbience(vault, { x: 37, y: 29 });
  assert.equal(deep.weather.spores, 1);
  assert.equal(deep.weather.rain, 0);
  assert.equal(deep.daylight, 0);
});

test('weather eases in rather than snapping', () => {
  const current = createBlendedAmbience();
  easeAmbience(current, sampleAmbience(overworld, fringeYard), 0.25);
  assert.equal(current.weather.rain, 0.25);
});

test('ambience shades from one region into the next instead of flipping at the border', () => {
  const harrow = overworld.layout.toLevelPoint('wheat-steps', { x: 32, y: 40 });
  const halcyon = overworld.layout.toLevelPoint('low-arcology', { x: 32, y: 24 });
  const near = sampleAmbience(overworld, harrow);
  const far = sampleAmbience(overworld, halcyon);
  assert.ok(Math.abs(near.darkness - overworld.ambienceAt(harrow).darkness) < 1e-9);
  assert.ok(Math.abs(far.darkness - overworld.ambienceAt(halcyon).darkness) < 1e-9);
  assert.notEqual(overworld.ambienceAt(harrow).darkness, overworld.ambienceAt(halcyon).darkness);
  let last = near.darkness;
  let biggest = 0;
  for (let y = harrow.y; y >= halcyon.y; y--) {
    const darkness = sampleAmbience(overworld, { x: harrow.x, y }).darkness;
    biggest = Math.max(biggest, Math.abs(darkness - last));
    last = darkness;
  }
  assert.ok(biggest < 0.02, 'darkness changed by ' + biggest + ' in one step');
});
