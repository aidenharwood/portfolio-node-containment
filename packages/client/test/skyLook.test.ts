import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color } from 'three';
import { nightOf } from '../src/render/sceneLook.ts';
import { displayLuma, skyLookFor } from '../src/render/sky/skyLook.ts';
import { displayColorOf, sceneColorOf } from '../src/render/sky/toneCurve.ts';
import { createBlendedAmbience, type BlendedAmbience } from '../src/render/world/ambienceBlend.ts';

const EXPOSURE = 1.4;

const district = (darkness: number, tint: string, fog: string, sky: string | null, haze = 1): BlendedAmbience => {
  const ambience = createBlendedAmbience();
  ambience.darkness = darkness;
  ambience.tint.set(tint);
  ambience.fog.set(fog);
  ambience.daylight = sky ? 1 : 0;
  ambience.haze = haze;
  if (sky) ambience.sky.set(sky);
  return ambience;
};

const MORNING = district(0.18, '#dfe8f0', '#b8c6d4', '#9ab8d4');
const NEON_NIGHT = district(0.5, '#4a3a6e', '#3a2c5c', '#4a2e66', 1.2);
const DUST = district(0.32, '#8a7058', '#7a6450', '#a08466', 1.25);
const CELLAR = district(0.78, '#2a1838', '#140a1c', null, 1.1);
const lookOf = (ambience: BlendedAmbience) => skyLookFor(ambience, nightOf(ambience.darkness));

test('sky colours come out of the tone curve as they were authored', () => {
  for (const [r, g, b] of [
    [0.77, 0.82, 0.86],
    [0.35, 0.23, 0.45],
    [0.05, 0.04, 0.12],
    [0.85, 0.8, 0.7],
    [0.5, 0.5, 0.5],
  ] as const) {
    const shown = displayColorOf(sceneColorOf(new Color(r, g, b), EXPOSURE), EXPOSURE);
    assert.ok(Math.abs(shown.r - r) < 1 / 255 && Math.abs(shown.g - g) < 1 / 255 && Math.abs(shown.b - b) < 1 / 255, `${r} ${g} ${b} came out as ${shown.r} ${shown.g} ${shown.b}`);
  }
  const horizon = lookOf(MORNING).horizon;
  assert.ok(displayLuma(horizon) < 0.86);
  assert.ok(displayLuma(displayColorOf(sceneColorOf(horizon, EXPOSURE), EXPOSURE)) < 0.86);
});

test('a daylight sky deepens from a pale horizon to a bluer zenith', () => {
  for (const ambience of [MORNING, DUST]) {
    const look = lookOf(ambience);
    assert.ok(displayLuma(look.horizon) > displayLuma(look.zenith));
    assert.ok(look.sun.r > 0.2 && look.clouds > 0);
  }
  const clear = lookOf(MORNING);
  assert.ok(clear.zenith.b > clear.zenith.r && clear.horizon.b > clear.horizon.r);
});

test('a dark district glows at the horizon above its ground and fades to a near-black zenith', () => {
  const look = lookOf(NEON_NIGHT);
  const horizon = displayLuma(look.horizon) * 255;
  assert.ok(horizon >= 50 && horizon <= 70, `horizon luma ${horizon}`);
  assert.ok(displayLuma(look.zenith) * 255 < 20);
  assert.ok(look.spread < lookOf(MORNING).spread);
  assert.ok(look.horizon.b > look.horizon.g);
});

test('an enclosed level has no sun and no clouds', () => {
  const look = lookOf(CELLAR);
  assert.equal(look.open, 0);
  assert.deepEqual([look.sun.r, look.sun.g, look.sun.b, look.clouds], [0, 0, 0, 0]);
  assert.ok(displayLuma(look.zenith) <= displayLuma(look.horizon));
});
