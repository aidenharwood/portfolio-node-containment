import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Color, InstancedMesh, Matrix4, Vector3 } from 'three';
import { FLASH_LIGHT_LIMIT } from '../src/render/effects/flashLights.ts';
import { SPRITE_CAPACITY, SpriteBatch } from '../src/render/effects/spriteBatch.ts';
import { brightenForGlow, CHUNK_CAPACITY, fadeAt, MIN_GLOW_LUMINANCE, PARTICLE_CAPACITY, PARTICLE_PRESETS, ParticleLayer, type ParticlePreset } from '../src/render/particleLayer.ts';

const PRESETS = Object.keys(PARTICLE_PRESETS) as ParticlePreset[];

function stage(): { readonly layer: ParticleLayer; readonly sprites: SpriteBatch; readonly step: (seconds: number) => void } {
  const sprites = new SpriteBatch();
  const layer = new ParticleLayer(sprites);
  const step = (seconds: number): void => {
    sprites.begin();
    layer.update(seconds);
    sprites.commit();
  };
  return { layer, sprites, step };
}

const chunksOf = (layer: ParticleLayer): Vector3[] => {
  const mesh = layer.root.children.find((child) => child instanceof InstancedMesh) as InstancedMesh;
  const matrix = new Matrix4();
  return Array.from({ length: mesh.count }, (_, index) => {
    mesh.getMatrixAt(index, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  });
};

test('every particle expires after its preset life', () => {
  const { layer, sprites, step } = stage();
  for (const preset of PRESETS) assert.ok(layer.emit(preset, new Vector3(0, 1, 0)) > 0, preset);
  const longest = Math.max(...PRESETS.flatMap((preset) => PARTICLE_PRESETS[preset].parts.map((part) => part.life[1])));
  for (let time = 0; time <= longest + 0.1; time += 0.05) step(0.05);
  assert.equal(layer.liveChunks + layer.liveSprites, 0);
  assert.equal(sprites.mesh.visible, false);
  assert.deepEqual(layer.lights, []);
});

test('overflow recycles the oldest particles instead of growing', () => {
  const { layer, sprites, step } = stage();
  for (let burst = 0; burst < 300; burst++) layer.emit('debris', new Vector3(0, 1, 0));
  step(0.01);
  assert.ok(layer.liveChunks <= CHUNK_CAPACITY && layer.liveSprites <= PARTICLE_CAPACITY);
  assert.ok(chunksOf(layer).length <= CHUNK_CAPACITY && sprites.count <= SPRITE_CAPACITY);
});

test('particles far from the camera focus are skipped', () => {
  const { layer } = stage();
  assert.equal(layer.emit('sparks', new Vector3(40, 0, 0)), 0);
  assert.ok(layer.emit('sparks', new Vector3(1, 0, 0)) > 0);
});

test('debris lands on the ground it was thrown over, however high that stands', () => {
  for (const ground of [0, 3, 7.5]) {
    const { layer, step } = stage();
    layer.setFocus(new Vector3(0, ground, 0));
    layer.groundAt = () => ground;
    layer.emit('debris', new Vector3(0, ground + 0.4, 0));
    for (let frame = 0; frame < 12; frame++) {
      step(0.05);
      for (const { y } of chunksOf(layer)) assert.ok(y >= ground - 1e-4, `${y} fell through ground at ${ground}`);
    }
  }
});

test('a hit lights its surroundings for a moment, and never with more lamps than the field can spare', () => {
  const { layer, step } = stage();
  for (let hit = 0; hit < 30; hit++) layer.emit('slash', new Vector3(hit * 0.1, 0, 0), { color: 0x52f5ff });
  assert.equal(layer.lights.length, FLASH_LIGHT_LIMIT);
  assert.ok(layer.lights.every(({ intensity, position }) => intensity > 0 && position.y > 0.5));
  step(1);
  assert.deepEqual(layer.lights, []);
});

test('a lower particle setting thins a burst without losing it', () => {
  const { layer } = stage();
  const full = layer.emit('debris', new Vector3());
  layer.density = 0.35;
  const thin = layer.emit('debris', new Vector3());
  assert.ok(thin > 0 && thin < full / 2, `${thin} of ${full}`);
});

test('every fade starts and ends dark or lets go smoothly', () => {
  for (const fade of ['out', 'bell', 'twinkle'] as const) assert.ok(fadeAt(fade, 1, 0) < 1e-6, fade);
  for (const fade of ['bell', 'twinkle'] as const) assert.equal(fadeAt(fade, 0, 0), 0, fade);
});

test('glow particles lift dark colours so additive blending still shows them', () => {
  for (const dark of [0x1f2a30, 0x000000, 0x1a1a22]) {
    const shade = new Color(brightenForGlow(dark));
    assert.ok(0.2126 * shade.r + 0.7152 * shade.g + 0.0722 * shade.b >= MIN_GLOW_LUMINANCE, `0x${dark.toString(16)} is lifted`);
  }
  assert.equal(brightenForGlow(0xffd23f), 0xffd23f);
});
