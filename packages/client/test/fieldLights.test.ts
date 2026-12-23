import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color, MeshLambertMaterial, MeshStandardMaterial, ShaderLib, Vector3, type Material } from 'three';
import { buildFieldLightGrid, FIELD_LIGHTS_PER_CELL, fieldLightsAt, receiveFieldLights, type FieldLight } from '../src/render/surface/fieldLights.ts';
import { HOLD_LEVELS, LIQUID_HOLD } from '../src/render/surface/puddles.ts';

const random = (() => {
  let state = 7;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
})();

const reaches = (light: FieldLight, point: Vector3): boolean => {
  return light.position.distanceTo(point) < light.reach;
};

test('the light grid lists every field light that can reach a point', () => {
  const centre = new Vector3(200, 0, 140);
  const lights: FieldLight[] = Array.from({ length: 96 }, () => ({
    position: new Vector3(centre.x + (random() - 0.5) * 80, 1 + random() * 3, centre.z + (random() - 0.5) * 80),
    color: new Color(1, 1, 1),
    reach: 6 + random() * 6,
  }));
  buildFieldLightGrid(lights, centre);
  let checked = 0;
  for (let sample = 0; sample < 20000; sample++) {
    const point = new Vector3(centre.x + (random() - 0.5) * 100, random() * 2.5, centre.z + (random() - 0.5) * 100);
    const listed = fieldLightsAt(point.x, point.z);
    if (listed.length === FIELD_LIGHTS_PER_CELL) continue;
    lights.forEach((light, index) => {
      if (!reaches(light, point)) return;
      checked++;
      assert.ok(listed.includes(index), `light ${index} reaches ${point.toArray()} but is missing from its cell`);
    });
  }
  assert.ok(checked > 1000);
});

test('a cell lists only lights whose reach touches it', () => {
  const centre = new Vector3(0, 0, 0);
  const light: FieldLight = { position: new Vector3(10, 1.5, 10), color: new Color(1, 1, 1), reach: 6 };
  buildFieldLightGrid([light], centre);
  assert.deepEqual(fieldLightsAt(10, 10), [0]);
  assert.deepEqual(fieldLightsAt(20, 10), []);
  assert.deepEqual(fieldLightsAt(-20, -20), []);
});

const patched = (material: Material, base: 'lambert' | 'standard') => {
  const shader = { uniforms: { ...ShaderLib[base].uniforms }, vertexShader: ShaderLib[base].vertexShader, fragmentShader: ShaderLib[base].fragmentShader } as Parameters<Material['onBeforeCompile']>[0];
  material.onBeforeCompile(shader, undefined as never);
  return shader;
};

test('water drawn as plain ground in the distance is soaked but never puddled, and wetness fades out where the sky mask ends', () => {
  const { fragmentShader } = patched(receiveFieldLights(new MeshLambertMaterial()), 'lambert');
  const share = Number(/float holds = ground\.b > ([\d.]+) \? - 1\.0/.exec(fragmentShader)?.[1]);
  assert.ok(share > HOLD_LEVELS / 255 && share < LIQUID_HOLD / 255);
  assert.ok(fragmentShader.includes('if ( ground.x <= 0.0 ) return vec2( - 1.0, step( ground.x, - 0.5 ) );'));
  assert.match(fragmentShader, /ground\.r \* smoothstep\( 0\.0, [\d.]+, rim \)/);
});

test('HD detail is patched into ground materials, without grain on actors and not at all on liquid surfaces', () => {
  const ground = patched(receiveFieldLights(new MeshLambertMaterial()), 'lambert');
  for (const piece of ['RE_Direct_FieldLambert', 'fieldFinish( diffuseColor.rgb )', 'fieldGrain( fieldGrainAt', 'fieldReflectivity = min(', 'gl_FragColor.a = 1.0 - fieldReflectivity']) {
    assert.ok(ground.fragmentShader.includes(piece), piece);
  }
  assert.ok(ground.fragmentShader.indexOf('gl_FragColor.a = 1.0 - fieldReflectivity') > ground.fragmentShader.indexOf('airApply( gl_FragColor.rgb'));
  assert.ok(ground.vertexShader.includes('vFieldLocal = transformed;'));
  const actor = patched(receiveFieldLights(new MeshLambertMaterial(), 0.3), 'lambert');
  assert.ok(actor.fragmentShader.includes('fieldFinish( diffuseColor.rgb )'));
  assert.ok(!actor.fragmentShader.includes('fieldGrain( fieldGrainAt'));
  const liquid = patched(receiveFieldLights(new MeshStandardMaterial(), 0, 'mirror'), 'standard');
  assert.ok(ground.fragmentShader.includes('fieldPool( vFieldWorld.xz') && !liquid.fragmentShader.includes('fieldPool( vFieldWorld.xz'), 'puddles lie on the ground, not on open water');
  assert.ok(!liquid.fragmentShader.includes('fieldFinish( diffuseColor.rgb )') && !liquid.vertexShader.includes('vFieldLocal'));
});
