import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Material } from 'three';
import { ACTOR_MATERIALS, FLASH_MATERIALS } from '../src/render/actors/actorMaterials.ts';
import { SpriteBatch } from '../src/render/effects/spriteBatch.ts';
import { backendFor } from '../src/render/gpu/choice.ts';
import { specOf } from '../src/render/gpu/materialSpecs.ts';
import { SkyDome } from '../src/render/sky/skyDome.ts';
import { ACTOR_FILL, SURFACE_MATERIALS } from '../src/render/surface/materials.ts';
import { SCATTER_MATERIAL } from '../src/render/world/chunkView.ts';
import { ROCK_MATERIAL } from '../src/render/world/enclosingRock.ts';
import { SHORE_MATERIALS } from '../src/render/world/floodlineHarbour.ts';
import { COOLANT_PALETTE, liquidMaterial, liquidMirrorMaterial } from '../src/render/world/liquidSurface.ts';

test('WebGPU draws the world where the browser has it, and the address can ask for another renderer', () => {
  assert.equal(backendFor('', true), 'webgpu');
  assert.equal(backendFor('', false), 'webgl');
  assert.equal(backendFor('?renderer=webgl', true), 'webgl');
  assert.equal(backendFor('?renderer=webgpu', false), 'webgl');
  assert.equal(backendFor('?renderer=webgpu-gl2', false), 'webgpu-gl2');
  assert.equal(backendFor('?renderer=nonsense', true), 'webgpu');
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
});
