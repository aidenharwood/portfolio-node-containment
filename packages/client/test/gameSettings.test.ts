import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clampBrightness,
  clampUiScale,
  CONSTRAINED_DEFAULT_SETTINGS,
  DEFAULT_SETTINGS,
  defaultSettingsFor,
  frameIntervalFor,
  normalizeSettings,
  pixelRatioFor,
  PRESET_SETTINGS,
  presetOf,
  samplesFor,
  SettingsStore,
  shadowMapSizeFor,
} from '../src/state/gameSettings.ts';

test('stored settings fall back to defaults for anything missing or malformed', () => {
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings({ renderScale: 'ultra', shadows: 'low', bloom: 'yes', uiScale: 9, frameCap: '144', brightness: 'dim' }), {
    ...DEFAULT_SETTINGS,
    shadows: 'low',
    uiScale: 1.5,
  });
});

test('older boolean glow and weather settings carry over to their levels', () => {
  const migrated = normalizeSettings({ bloom: false, weather: false });
  assert.equal(migrated.glow, 'off');
  assert.equal(migrated.weather, 'off');
  assert.equal(normalizeSettings({ bloom: true, weather: true }).glow, 'full');
  assert.equal(normalizeSettings({ bloom: false, glow: 'subtle' }).glow, 'subtle');
  assert.equal(normalizeSettings({ bloom: false, glow: 'blinding' }).glow, 'off');
});

test('players who chose Performance before post-processing options existed keep it off', () => {
  const migrated = normalizeSettings({ renderScale: 'performance', shadows: 'off', bloom: false });
  assert.deepEqual([migrated.grading, migrated.vignette, migrated.grain, migrated.sharpen], [false, false, false, false]);
  assert.equal(normalizeSettings({ renderScale: 'performance', grading: true }).vignette, true);
});

test('the interface scale and brightness snap to their step and stay in range', () => {
  assert.equal(clampUiScale(1.12), 1.1);
  assert.equal(clampUiScale(0.2), 0.8);
  assert.equal(clampUiScale(Number.NaN), 1);
  assert.equal(clampBrightness(1.52), 1.3);
  assert.equal(clampBrightness(0.93), 0.95);
});

test('render scale picks a pixel ratio from the device and shadow quality picks a map size', () => {
  assert.equal(pixelRatioFor('performance', 3), 0.75);
  assert.equal(pixelRatioFor('balanced', 3), 1);
  assert.equal(pixelRatioFor('sharp', 3), 1.75);
  assert.equal(pixelRatioFor('sharp', 1), 1);
  assert.equal(pixelRatioFor('native', 3), 3);
  assert.equal(shadowMapSizeFor('low'), 1024);
  assert.equal(shadowMapSizeFor('high'), 2048);
  assert.equal(shadowMapSizeFor('ultra'), 4096);
});

test('automatic anti-aliasing matches the pixel ratio and explicit modes are fixed', () => {
  assert.equal(samplesFor('auto', 0.75), 0);
  assert.equal(samplesFor('auto', 1), 4);
  assert.equal(samplesFor('auto', 1.75), 2);
  assert.equal(samplesFor('auto', 1.75, true), 0, 'a phone has pixels small enough for edge smoothing alone');
  assert.equal(samplesFor('auto', 1, true), 4);
  assert.equal(samplesFor('2x', 1.75, true), 2);
  assert.equal(samplesFor('off', 1), 0);
  assert.equal(samplesFor('4x', 3), 4);
});

test('presets are recognised until any graphics option departs from them', () => {
  assert.equal(presetOf(DEFAULT_SETTINGS), 'high');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, ...PRESET_SETTINGS.low }), 'low');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, grain: false }), 'custom');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, brightness: 1.2, fpsCounter: true }), 'high');
});

test('HD mode comes with the Ultra preset and a stored choice survives a reload', () => {
  assert.deepEqual((['low', 'medium', 'high', 'ultra'] as const).map((preset) => PRESET_SETTINGS[preset].hd), [false, false, false, true]);
  assert.equal(DEFAULT_SETTINGS.hd, false);
  assert.equal(normalizeSettings({ hd: true }).hd, true);
  assert.equal(normalizeSettings({ hd: 'on' }).hd, false);
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, hd: true }), 'custom');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, ...PRESET_SETTINGS.ultra }), 'ultra');
});

test('a profile saved on Ultra before HD mode existed stays on Ultra, and any other keeps HD off', () => {
  const savedBeforeHd = (preset: 'high' | 'ultra') => Object.fromEntries(Object.entries(PRESET_SETTINGS[preset]).filter(([key]) => key !== 'hd'));
  assert.equal(normalizeSettings(savedBeforeHd('ultra')).hd, true);
  assert.equal(presetOf(normalizeSettings(savedBeforeHd('ultra'))), 'ultra');
  assert.equal(normalizeSettings({ ...savedBeforeHd('ultra'), hd: false }).hd, false);
  assert.equal(normalizeSettings({ ...savedBeforeHd('ultra'), shadows: 'high' }).hd, false);
  assert.equal(normalizeSettings(savedBeforeHd('high')).hd, false);
  assert.equal(normalizeSettings({}).hd, false);
});

test('neon moves unless somebody turns it off, whatever preset they pick', () => {
  assert.equal(DEFAULT_SETTINGS.neon, true);
  assert.equal(CONSTRAINED_DEFAULT_SETTINGS.neon, true);
  assert.equal(normalizeSettings({ renderScale: 'balanced' }).neon, true);
  assert.equal(normalizeSettings({ neon: false }).neon, false);
  assert.equal(normalizeSettings({ neon: 'off' }).neon, true);
  const store = new SettingsStore(DEFAULT_SETTINGS);
  store.update({ neon: false });
  store.applyPreset('ultra');
  assert.deepEqual([store.current.neon, presetOf(store.current)], [false, 'ultra']);
  store.reset();
  assert.equal(store.current.neon, true);
});

test('a device that asks for less motion starts with its neon held still', () => {
  assert.deepEqual(defaultSettingsFor(false, true), { ...DEFAULT_SETTINGS, neon: false });
  assert.equal(defaultSettingsFor(true, true).neon, false);
});

test('frame caps turn into a minimum interval between frames', () => {
  assert.equal(frameIntervalFor('uncapped'), 0);
  assert.equal(frameIntervalFor('30'), 1000 / 30);
});

test('constrained devices default to the Medium preset and fall back to it for anything missing', () => {
  assert.equal(defaultSettingsFor(false), DEFAULT_SETTINGS);
  assert.equal(defaultSettingsFor(true), CONSTRAINED_DEFAULT_SETTINGS);
  assert.equal(presetOf(CONSTRAINED_DEFAULT_SETTINGS), 'medium');
  assert.deepEqual(normalizeSettings(null, CONSTRAINED_DEFAULT_SETTINGS), CONSTRAINED_DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings({ shadows: 'high' }, CONSTRAINED_DEFAULT_SETTINGS), { ...CONSTRAINED_DEFAULT_SETTINGS, shadows: 'high' });
});

test('a setting the game no longer has is dropped from what was stored', () => {
  assert.equal('viewDistance' in normalizeSettings({ viewDistance: 'extreme' }), false);
});

test('a settings store resets to the defaults it was made with', () => {
  const store = new SettingsStore(CONSTRAINED_DEFAULT_SETTINGS);
  assert.deepEqual(store.current, CONSTRAINED_DEFAULT_SETTINGS);
  store.applyPreset('ultra');
  assert.equal(presetOf(store.current), 'ultra');
  store.reset();
  assert.deepEqual(store.current, CONSTRAINED_DEFAULT_SETTINGS);
});

test('hiding roofs is off until a player asks for it, is kept, and belongs to no preset', () => {
  assert.equal(DEFAULT_SETTINGS.hideRoofs, false);
  const hidden = normalizeSettings({ ...DEFAULT_SETTINGS, hideRoofs: true });
  assert.equal(hidden.hideRoofs, true);
  assert.equal(presetOf(hidden), presetOf(DEFAULT_SETTINGS));
  assert.equal(normalizeSettings({ hideRoofs: 'yes' }).hideRoofs, false);
});
