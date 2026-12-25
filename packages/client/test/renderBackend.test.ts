import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Material } from 'three';
import { buildTextureLibrary, createLowpolyMaterials } from '../src/lowpoly/materials.ts';
import { ACTOR_MATERIALS, FLASH_MATERIALS } from '../src/render/actors/actorMaterials.ts';
import { SpriteBatch } from '../src/render/effects/spriteBatch.ts';
import { addressWith, askedBackend, backendFor, POOL_FEATURE } from '../src/render/gpu/choice.ts';
import { specOf } from '../src/render/gpu/materialSpecs.ts';
import { SkyDome } from '../src/render/sky/skyDome.ts';
import { ACTOR_FILL, SURFACE_MATERIALS } from '../src/render/surface/materials.ts';
import { SCATTER_MATERIAL } from '../src/render/world/chunkView.ts';
import { ROCK_MATERIAL } from '../src/render/world/enclosingRock.ts';
import { SHORE_MATERIALS } from '../src/render/world/floodlineHarbour.ts';
import { COOLANT_PALETTE, liquidMaterial, liquidMirrorMaterial } from '../src/render/world/liquidSurface.ts';

const capable = { features: new Set([POOL_FEATURE]) };
const plain = { features: new Set<string>() };

test('WebGPU draws the world where it outruns WebGL', () => {
  assert.equal(backendFor(null, capable, false), 'webgpu');
  assert.equal(backendFor(null, null, false), 'webgl', 'the browser has no WebGPU');
  assert.equal(backendFor(null, plain, false), 'webgl', 'the prop pool cannot run');
  assert.equal(backendFor(null, { ...capable, info: { isFallbackAdapter: true } }, false), 'webgl', 'WebGPU runs in software');
  assert.equal(backendFor(null, capable, true), 'webgl', 'the device has little memory');
});

test('the address can ask for a renderer', () => {
  assert.equal(askedBackend(''), null);
  assert.equal(askedBackend('?renderer=nonsense'), null);
  assert.equal(askedBackend('?renderer=webgpu'), 'webgpu');
  assert.equal(backendFor('webgl', capable, false), 'webgl');
  assert.equal(backendFor('webgpu', plain, true), 'webgpu');
  assert.equal(backendFor('webgpu', null, false), 'webgl');
  assert.equal(backendFor('webgpu-gl2', null, false), 'webgpu-gl2');
});

test('after WebGPU is lost, the page reopens at the same place with WebGL', () => {
  assert.equal(addressWith('webgl', 'http://game.test/editor.html?level=pier#here'), 'http://game.test/editor.html?level=pier&renderer=webgl#here');
  assert.equal(askedBackend(new URL(addressWith('webgl', 'http://game.test/?renderer=webgpu')).search), 'webgl');
});

test('every material that patches or writes GLSL says what it does, so WebGPU can draw it too', () => {
  const patched: Readonly<Record<string, Material>> = {
    ...SURFACE_MATERIALS, ...ACTOR_MATERIALS, flashSolid: FLASH_MATERIALS.solid, flashGlass: FLASH_MATERIALS.glass, flashGlow: FLASH_MATERIALS.glow, scatter: SCATTER_MATERIAL, rock: ROCK_MATERIAL, shore: SHORE_MATERIALS.solid, liquid: liquidMaterial(), mark: liquidMirrorMaterial(),
    sky: new SkyDome().mesh.material as Material, sprites: new SpriteBatch().mesh.material,
  };
  for (const [name, material] of Object.entries(patched)) assert.ok(specOf(material), name);
});

test('a spec carries what its GLSL twin was built with', () => {
  const actor = specOf(SURFACE_MATERIALS.actor);
  assert.ok(actor?.kind === 'field' && actor.actorFill === ACTOR_FILL && actor.surface === 'ground');
  const scatter = specOf(SCATTER_MATERIAL);
  assert.ok(scatter?.kind === 'field' && scatter.scatterFade && scatter.scatterFade.to > scatter.scatterFade.from);
  assert.ok(!('scatterFade' in specOf(SURFACE_MATERIALS.solid)!), 'one material does not change another');
  const rock = specOf(ROCK_MATERIAL);
  assert.ok(rock?.kind === 'field' && rock.cut);
  const water = specOf(liquidMaterial());
  assert.ok(water?.kind === 'liquid' && water.palette === COOLANT_PALETTE);
  const library = buildTextureLibrary([]);
  const { glass, fadedGlass } = createLowpolyMaterials(library);
  const [pane, faded] = [specOf(glass), specOf(fadedGlass)];
  assert.ok(pane?.kind === 'field' && pane.pane === true && pane.library === library);
  assert.ok(faded?.kind === 'field' && !faded.pane, 'faded glass stays quiet');
});
