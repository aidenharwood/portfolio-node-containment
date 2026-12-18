import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color, MeshLambertMaterial, Vector3 } from 'three';
import { buildFieldLightGrid, FIELD_DETAIL, FIELD_LIGHTS_PER_CELL, fieldLightsAt, receiveFieldLights, setFieldDetail, type FieldLight } from '../src/render/voxel/fieldLights.ts';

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

test('changing surface detail recompiles every field-lit material under a new program', () => {
  const material = receiveFieldLights(new MeshLambertMaterial());
  const highKey = material.customProgramCacheKey();
  const version = material.version;
  setFieldDetail('low');
  try {
    assert.ok(material.version > version);
    assert.notEqual(material.customProgramCacheKey(), highKey);
  } finally {
    setFieldDetail('high');
  }
  assert.equal(material.customProgramCacheKey(), highKey);
});

test('lower surface detail reads fewer lights per cell, so a cell lists its nearest lights first', () => {
  assert.ok(FIELD_DETAIL.low.cellTexels < FIELD_DETAIL.high.cellTexels);
  const centre = new Vector3(0, 0, 0);
  const lights: FieldLight[] = Array.from({ length: 12 }, (_, index) => ({ position: new Vector3(31 - index, 1, 0), color: new Color(1, 1, 1), reach: 30 }));
  setFieldDetail('low');
  try {
    buildFieldLightGrid(lights, centre);
    assert.deepEqual(fieldLightsAt(10.9, 0).slice(0, 3), [11, 10, 9]);
  } finally {
    setFieldDetail('high');
  }
});

test('every surface detail walks the light grid at its full stride and reads only its own share of each cell', () => {
  const compiled = (detail: 'low' | 'high'): string => {
    setFieldDetail(detail);
    const material = receiveFieldLights(new MeshLambertMaterial());
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <lights_pars_begin>\n#include <lights_fragment_begin>\n#include <lights_fragment_end>\n#include <fog_fragment>',
    };
    material.onBeforeCompile(shader as never, undefined as never);
    return shader.fragmentShader;
  };
  try {
    const low = compiled('low');
    const high = compiled('high');
    for (const fragment of [low, high]) {
      assert.match(fragment, new RegExp(`#define FIELD_CELL_STRIDE ${FIELD_LIGHTS_PER_CELL / 4}\\b`));
      assert.match(fragment, /fieldCell\.x \* FIELD_CELL_STRIDE \+ fieldTexel/);
    }
    assert.match(low, new RegExp(`#define FIELD_CELL_TEXELS ${FIELD_DETAIL.low.cellTexels}\\b`));
    assert.match(high, new RegExp(`#define FIELD_CELL_TEXELS ${FIELD_DETAIL.high.cellTexels}\\b`));
  } finally {
    setFieldDetail('high');
  }
});
