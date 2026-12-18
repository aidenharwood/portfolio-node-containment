import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clampBrightness,
  clampUiScale,
  DEFAULT_SETTINGS,
  edgeSmoothingFor,
  frameIntervalFor,
  normalizeSettings,
  pixelRatioFor,
  PRESET_SETTINGS,
  presetOf,
  samplesFor,
  SettingsStore,
  suggestPreset,
  shadowMapSizeFor,
  shadowReachFor,
  VIEW_DISTANCES,
  viewReachFor,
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
  assert.equal(pixelRatioFor('supersample', 1), 1.5);
  assert.equal(pixelRatioFor('supersample', 3), 3);
  assert.equal(shadowMapSizeFor('low'), 1024);
  assert.equal(shadowMapSizeFor('high'), 2048);
  assert.equal(shadowMapSizeFor('ultra'), 4096);
  assert.ok(shadowReachFor('ultra') > shadowReachFor('high'));
  assert.ok(shadowMapSizeFor('ultra') / shadowReachFor('ultra') > shadowMapSizeFor('high') / shadowReachFor('high'));
});

test('automatic anti-aliasing matches the pixel ratio and explicit modes are fixed', () => {
  assert.equal(samplesFor('auto', 0.75), 0);
  assert.equal(samplesFor('auto', 1), 4);
  assert.equal(samplesFor('auto', 1.75), 2);
  assert.equal(samplesFor('off', 1), 0);
  assert.equal(samplesFor('4x', 3), 4);
  assert.equal(samplesFor('fast', 1), 0);
});

test('fast anti-aliasing smooths edges in one pass, and automatic uses it only below full resolution', () => {
  assert.equal(edgeSmoothingFor('fast', 2), true);
  assert.equal(edgeSmoothingFor('auto', 0.75), true);
  assert.equal(edgeSmoothingFor('auto', 1), false);
  assert.equal(edgeSmoothingFor('4x', 1), false);
  assert.equal(edgeSmoothingFor('off', 0.75), false);
});

test('surface detail is kept when stored and falls back to the default otherwise', () => {
  assert.equal(normalizeSettings({ surfaces: 'low' }).surfaces, 'low');
  assert.equal(normalizeSettings({ surfaces: 'glossy' }).surfaces, DEFAULT_SETTINGS.surfaces);
});

test('presets are recognised until any graphics option departs from them', () => {
  assert.equal(presetOf(DEFAULT_SETTINGS), 'high');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, ...PRESET_SETTINGS.low }), 'low');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, grain: false }), 'custom');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, brightness: 1.2, fpsCounter: true }), 'high');
});

test('each preset reaches further, and older settings keep the reach their resolution gave them', () => {
  assert.deepEqual(
    (['low', 'medium', 'high', 'ultra'] as const).map((preset) => PRESET_SETTINGS[preset].viewDistance),
    VIEW_DISTANCES,
  );
  assert.deepEqual(VIEW_DISTANCES.map(viewReachFor), [600, 900, 1300, 1600]);
  assert.equal(DEFAULT_SETTINGS.viewDistance, 'vast');
  assert.equal(normalizeSettings({ viewDistance: 'extreme' }).viewDistance, 'extreme');
  assert.equal(normalizeSettings({ viewDistance: 'endless' }).viewDistance, 'vast');
  assert.equal(normalizeSettings({ renderScale: 'native' }).viewDistance, 'extreme');
  assert.equal(normalizeSettings({ renderScale: 'performance', viewDistance: 'vast' }).viewDistance, 'vast');
  assert.equal(presetOf({ ...DEFAULT_SETTINGS, viewDistance: 'near' }), 'custom');
});

test('frame caps turn into a minimum interval between frames', () => {
  assert.equal(frameIntervalFor('uncapped'), 0);
  assert.equal(frameIntervalFor('30'), 1000 / 30);
});

test('first launch suggests a preset from the graphics card, cores and memory', () => {
  const machine = (renderer: string, cores = 8, memory: number | null = 8) => suggestPreset({ renderer, cores, memory });
  assert.equal(machine('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'), 'low');
  assert.equal(machine('ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits))'), 'low');
  assert.equal(machine('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'low');
  assert.equal(machine('Mali-G57 MC2'), 'low');
  assert.equal(machine('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'medium');
  assert.equal(machine('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 4, 4), 'low');
  assert.equal(machine('ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'medium');
  assert.equal(machine('ANGLE (NVIDIA, NVIDIA GeForce RTX 2080 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'high');
  assert.equal(machine('ANGLE (NVIDIA, NVIDIA GeForce RTX 2080 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)', 2, null), 'medium');
  assert.equal(machine('Apple M2', 8, null), 'high');
  assert.equal(machine('ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'), 'high');
});

test('a suggested preset applies only until the player has chosen settings of their own', () => {
  const fresh = new SettingsStore();
  fresh.adoptSuggestedPreset('low');
  assert.equal(presetOf(fresh.current), 'low');
  fresh.adoptSuggestedPreset('ultra');
  assert.equal(presetOf(fresh.current), 'low');
  const tuned = new SettingsStore();
  tuned.update({ grain: false });
  tuned.adoptSuggestedPreset('low');
  assert.equal(tuned.current.renderScale, DEFAULT_SETTINGS.renderScale);
});
