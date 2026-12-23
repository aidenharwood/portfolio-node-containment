import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, isOutdoorFloor } from '@containment/shared';
import { createBlendedAmbience, easeAmbience, sampleAmbience, wetnessOf } from '../src/render/world/ambienceBlend.ts';

const city = GAME_CONTENT.levels.get('floodline')!;
const clinic = GAME_CONTENT.levels.get('c4-sleep')!;
const street = city.layout.toLevelPoint('floodline', { x: 26, y: 44 });

test('it rains in the streets and stays dry down in the clinic', () => {
  const above = sampleAmbience(city, street);
  assert.equal(above.weather.rain, 1);
  assert.ok(above.exposure > 0.5);
  assert.equal(above.daylight, 1);
  const below = sampleAmbience(clinic, clinic.spawn);
  assert.equal(below.weather.rain, 0);
  assert.equal(below.daylight, 0);
  assert.equal(below.exposure, 0);
});

test('drizzle wets the ground less than rain, and dry weather not at all', () => {
  const { weather } = createBlendedAmbience();
  const wetness = (falling: Partial<typeof weather>): number => wetnessOf({ weather: { ...weather, ...falling } });
  assert.equal(wetness({}), 0);
  assert.equal(wetness({ mist: 1 }), 0);
  assert.equal(wetness({ rain: 1 }), 1);
  assert.ok(wetness({ drizzle: 1 }) > 0 && wetness({ drizzle: 1 }) < 1);
});

test('weather eases in rather than snapping', () => {
  const current = createBlendedAmbience();
  easeAmbience(current, sampleAmbience(city, street), 0.25);
  assert.equal(current.weather.rain, 0.25);
});

test('ambience shades from one district into the next instead of flipping at the border', () => {
  const border = city.districts.find((placed) => placed.districtId === 'floodline')!.rect.x;
  const open = (x: number, y: number): boolean => isOutdoorFloor(city.layout.tileAt({ x, y }));
  const row = Array.from({ length: city.layout.height }, (_, y) => y).find((y) => Array.from({ length: 24 }, (_, step) => border - 12 + step).every((x) => open(x, y)));
  assert.ok(row !== undefined, 'no street crosses the border');
  const at = (x: number) => sampleAmbience(city, { x, y: row });
  const [west, east] = [at(border - 10), at(border + 10)];
  const whole = Math.abs(east.tint.r - west.tint.r);
  assert.ok(whole > 0.05);
  let last = west.tint.r;
  for (let x = border - 9; x <= border + 10; x++) {
    const red = at(x).tint.r;
    assert.ok(Math.abs(red - last) < whole / 4, `the tint jumps at ${x}`);
    last = red;
  }
});
