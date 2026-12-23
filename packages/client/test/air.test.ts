import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color, ShaderLib } from 'three';
import { nightOf } from '../src/render/sceneLook.ts';
import { AIR_PARS, airDensityFor, airUniforms, focusPlaneOf, fogAt, GLOW_SHARE, MOOD_CAP, setAir, setAirFocus, WINDOW_EDGE, type AirAmbience } from '../src/render/sky/air.ts';
import { SURFACE_MATERIALS } from '../src/render/surface/materials.ts';

const MORNING: AirAmbience = { darkness: 0.18, daylight: 1, haze: 1 };
const STREET: AirAmbience = { darkness: 0.72, daylight: 1, haze: 0.98 };
const CLINIC: AirAmbience = { darkness: 0.78, daylight: 0, haze: 0.7 };
const densityOf = (ambience: AirAmbience): number => airDensityFor(ambience, nightOf(ambience.darkness));

test('the air is clear at the focus and thickens steadily with distance, its near haze capped', () => {
  for (const ambience of [MORNING, STREET, CLINIC]) {
    const density = densityOf(ambience);
    assert.equal(fogAt(0, density).total, 0);
    let last = 0;
    for (let past = 1; past <= 400; past += 3) {
      const { total, mood } = fogAt(past, density);
      assert.ok(total >= last);
      assert.ok(mood <= MOOD_CAP + 1e-9);
      last = total;
    }
  }
});

test('the edge of the streamed window is always lost in the haze', () => {
  for (const ambience of [MORNING, STREET, CLINIC]) assert.ok(fogAt(WINDOW_EDGE, densityOf(ambience)).total >= 0.97);
});

test('daylight keeps a thinner haze than night, and the near street stays readable in both', () => {
  const [day, night] = [densityOf(MORNING), densityOf(STREET)];
  assert.ok(day < night);
  for (const density of [day, night]) assert.ok(fogAt(12, density).total < 0.08);
  assert.ok(fogAt(30, night).total > fogAt(30, day).total);
});

test('the haze starts a little in front of whatever the camera follows', () => {
  assert.equal(focusPlaneOf(11), 7);
  assert.equal(focusPlaneOf(2), 0);
  setAirFocus(11);
  setAir(0.02, new Color(1, 0, 0), new Color(0, 0, 1), 0.5);
  assert.deepEqual(airUniforms.airNear.value.toArray(), [7, 0.02, 0.5]);
  assert.deepEqual([airUniforms.airHaze.value.getHex(), airUniforms.airHorizon.value.getHex()], [0xff0000, 0x0000ff]);
});

test('lit windows and signs take only a share of the haze, so they still read at a distance', () => {
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <fog_pars_fragment>\n#include <fog_fragment>' } as Parameters<typeof SURFACE_MATERIALS.emissive.onBeforeCompile>[0];
  SURFACE_MATERIALS.emissive.onBeforeCompile(shader, undefined as never);
  assert.ok(shader.fragmentShader.includes(AIR_PARS));
  assert.ok(shader.fragmentShader.includes(`airApply( gl_FragColor.rgb, vFogDepth, ${GLOW_SHARE.toFixed(3)} )`));
  assert.equal(shader.uniforms['airNear'], airUniforms.airNear);
});

test('every haze function the lit materials call is one they carry', () => {
  for (const material of [SURFACE_MATERIALS.solid, SURFACE_MATERIALS.emissive, SURFACE_MATERIALS.glass]) {
    const source = material.type === 'MeshLambertMaterial' ? ShaderLib.lambert : ShaderLib.basic;
    const shader = { uniforms: {}, vertexShader: source.vertexShader, fragmentShader: source.fragmentShader } as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader, undefined as never);
    const declared = new Set([...shader.fragmentShader.matchAll(/^(?:vec\d|float) (air\w+)\(/gm)].map((match) => match[1]));
    const called = [...shader.fragmentShader.matchAll(/\b(air[A-Z]\w*)\(/g)].map((match) => match[1]);
    assert.ok(called.length > 0, material.name);
    for (const name of called) assert.ok(declared.has(name), `${material.name || material.type} calls ${name}`);
  }
});
