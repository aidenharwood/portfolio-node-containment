import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldUniforms } from '../src/render/surface/fieldLights.ts';
import { NOISE_CELLS, noiseVolume } from '../src/render/surface/noiseVolume.ts';

const cells = noiseVolume.image.data as Uint8Array;

test('the fog noise fills its volume evenly, so the fog is as thick as the noise it replaces', () => {
  assert.equal(cells.length, NOISE_CELLS ** 3);
  const mean = cells.reduce((sum, value) => sum + value, 0) / cells.length / 255;
  assert.ok(Math.abs(mean - 0.5) < 0.02, String(mean));
  const quarters = [0, 0, 0, 0];
  for (const value of cells) quarters[value >> 6]!++;
  for (const count of quarters) assert.ok(Math.abs(count / cells.length - 0.25) < 0.02, String(quarters));
});

test('every lit surface is given the fog noise', () => {
  assert.equal(fieldUniforms.fieldNoiseVolume.value, noiseVolume);
});
