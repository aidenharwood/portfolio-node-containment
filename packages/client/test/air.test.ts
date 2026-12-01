import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color } from 'three';
import { createChunkMask, createFarUniforms, farTerrainMaterial } from '../src/render/far/farMaterial.ts';
import { nightOf } from '../src/render/sceneLook.ts';
import { AIR_PARS, airShapeFor, airUniforms, focusPlaneOf, fogAt, GLOW_SHARE, glowAirAt, MOOD_CAP, setAir, WINDOW_EDGE, type AirAmbience, type AirShape } from '../src/render/sky/air.ts';
import { VOXEL_MATERIALS } from '../src/render/voxel/voxelMaterials.ts';

const KESTREL: AirAmbience = { darkness: 0.18, daylight: 1, haze: 1 };
const HALCYON: AirAmbience = { darkness: 0.5, daylight: 1, haze: 1.2 };
const UNDERCROFT: AirAmbience = { darkness: 0.78, daylight: 0, haze: 1.1 };
const LAST_POST: AirAmbience = { darkness: 0.45, daylight: 1, haze: 1.25 };
const RUSTWATER: AirAmbience = { darkness: 0.32, daylight: 1, haze: 1.25 };
const REACHES = [600, 900, 1300, 1600] as const;
const shape = (ambience: AirAmbience, reach: number | null) => airShapeFor(ambience, nightOf(ambience.darkness), reach);

test('the air is clear at the focus and thickens steadily with distance, its near haze capped', () => {
  for (const ambience of [KESTREL, HALCYON, UNDERCROFT]) {
    for (const reach of [...REACHES, null]) {
      const air = shape(ambience, reach);
      assert.equal(fogAt(0, air).total, 0);
      let last = 0;
      for (let past = 1; past <= 1600; past += 7) {
        const { total, mood } = fogAt(past, air);
        assert.ok(total >= last);
        assert.ok(mood <= MOOD_CAP + 1e-9);
        last = total;
      }
    }
  }
});

test('the far plane and the edge of the streamed window are always lost in the haze', () => {
  for (const ambience of [KESTREL, HALCYON]) {
    for (const reach of REACHES) assert.ok(fogAt(reach - focusPlaneOf(30), shape(ambience, reach)).aerial >= 0.97, `reach ${reach}`);
  }
  for (const ambience of [KESTREL, UNDERCROFT]) assert.ok(fogAt(WINDOW_EDGE, shape(ambience, null)).total >= 0.97);
});

test('daylight keeps a thin haze that still gives depth, and dark districts a thicker one', () => {
  const day = shape(KESTREL, 1300);
  const night = shape(HALCYON, 1300);
  assert.ok(fogAt(40, day).total < 0.12);
  assert.ok(fogAt(120, day).total > 0.2);
  assert.ok(fogAt(40, night).total > fogAt(40, day).total + 0.1);
});

test('a longer view distance keeps the middle distance clearer', () => {
  assert.ok(fogAt(300, shape(KESTREL, 1600)).aerial < fogAt(300, shape(KESTREL, 600)).aerial);
  assert.equal(focusPlaneOf(11), 7);
  assert.equal(focusPlaneOf(2), 0);
});

test('lit windows dim steadily with distance until they take the whole of the air their tower takes', () => {
  for (const ambience of [KESTREL, RUSTWATER, LAST_POST, HALCYON]) {
    for (const reach of REACHES) {
      const air = shape(ambience, reach);
      assert.equal(glowAirAt(0, air).kept, 1);
      let last = 1;
      for (let past = 1; past <= reach; past += 3) {
        const { kept, share } = glowAirAt(past, air);
        assert.ok(kept <= last + 1e-9, `${past} of ${reach}`);
        assert.ok(share >= GLOW_SHARE && share <= 1);
        last = kept;
      }
      const edge = glowAirAt(reach - focusPlaneOf(30), air);
      assert.equal(edge.share, 1);
      assert.ok(edge.kept <= 1 - fogAt(reach - focusPlaneOf(30), air).total + 1e-9);
      assert.ok(edge.kept < 0.03);
    }
  }
});

test('a night city keeps its lit skyline, a dusk viewer sees it dimmed and daylight subdues it', () => {
  for (const reach of REACHES) {
    const [day, rust, dusk, night] = [KESTREL, RUSTWATER, LAST_POST, HALCYON].map((ambience) => shape(ambience, reach)) as [AirShape, AirShape, AirShape, AirShape];
    for (let past = 0; past <= 300; past += 10) {
      const { share, gain } = glowAirAt(past, night);
      assert.deepEqual({ share, gain }, { share: GLOW_SHARE, gain: 1 });
    }
    for (const past of [0, 20, 48]) assert.equal(glowAirAt(past, day).share, GLOW_SHARE);
    assert.ok(glowAirAt(260, dusk).kept < glowAirAt(260, night).kept * 0.6);
    assert.ok(glowAirAt(100, dusk).kept > 0.5);
    for (const past of [200, 260]) assert.ok(glowAirAt(past, dusk).kept <= 1 - fogAt(past, dusk).total);
    for (const air of [day, rust]) {
      assert.equal(glowAirAt(220, air).share, 1);
      assert.ok(glowAirAt(220, air).gain <= 0.51);
    }
    assert.ok(glowAirAt(160, rust).kept < 0.35);
  }
  assert.equal(glowAirAt(WINDOW_EDGE * 2, shape(UNDERCROFT, null)).share, GLOW_SHARE);
});

test('near, placeholder and far windows take the same glow air, so none pops where one takes over', () => {
  const near = { uniforms: {}, fragmentShader: '#include <fog_pars_fragment>\n#include <fog_fragment>' } as Parameters<typeof VOXEL_MATERIALS.emissive.onBeforeCompile>[0];
  VOXEL_MATERIALS.emissive.onBeforeCompile(near, undefined as never);
  assert.ok(near.fragmentShader.includes(AIR_PARS) && near.fragmentShader.includes('airGlow( gl_FragColor.rgb, vFogDepth )'));
  assert.equal(near.uniforms['airGlowFade'], airUniforms.airGlowFade);
  const far = farTerrainMaterial().fragmentShader;
  assert.ok(far.includes(AIR_PARS) && far.includes('airGlow( farEmissive( look.glow ), vFarDepth )'));
  assert.equal(createFarUniforms(createChunkMask(0, 0, 1, 1)).airGlowFade, airUniforms.airGlowFade);
  setAir(shape(RUSTWATER, 600), new Color(), new Color(), 1);
  const { glowFrom, glowTo, glowGain } = shape(RUSTWATER, 600);
  assert.deepEqual(airUniforms.airGlowFade.value.toArray(), [glowFrom, glowTo, glowGain]);
});
