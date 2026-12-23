import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { SpriteBatch, type Sprite } from '../src/render/effects/spriteBatch.ts';
import { StudyScanLayer, sweepAt, type StudyScan } from '../src/render/effects/studyScanLayer.ts';
import { ParticleLayer } from '../src/render/particleLayer.ts';

const SCAN: StudyScan = { probe: new Vector3(0, 1.2, 0), feet: new Vector3(3, 0.5, 0), height: 1.4, radius: 0.6, seconds: 1 };

function stage() {
  const sprites = new SpriteBatch();
  const particles = new ParticleLayer(sprites);
  const layer = new StudyScanLayer(sprites, particles);
  const drawn: Sprite[] = [];
  const add = sprites.add.bind(sprites);
  sprites.add = (sprite) => {
    drawn.push({ ...sprite, at: sprite.at.clone(), ...(sprite.axis ? { axis: sprite.axis.clone() } : {}) });
    add(sprite);
  };
  const frame = (scans: readonly StudyScan[], delta = 0): readonly Sprite[] => {
    drawn.length = 0;
    sprites.begin();
    layer.update(scans, delta);
    return drawn;
  };
  return { layer, particles, frame };
}

test('the scan rings climb and fall over the whole subject', () => {
  const { frame } = stage();
  const heights = Array.from({ length: 40 }, (_, step) => frame([{ ...SCAN, seconds: 1 + step * 0.05 }]).find(({ shape }) => shape === 'wave')!.at.y);
  const { feet, height } = SCAN;
  assert.ok(Math.min(...heights) >= feet.y && Math.min(...heights) < feet.y + height * 0.15);
  assert.ok(Math.max(...heights) <= feet.y + height && Math.max(...heights) > feet.y + height * 0.85);
  assert.equal(sweepAt(0), 0);
});

test('every beam starts at the probe and ends inside the ring', () => {
  const { frame } = stage();
  const beams = frame([SCAN]).filter(({ shape }) => shape === 'spark');
  assert.equal(beams.length, 3);
  for (const { at, axis } of beams) {
    assert.ok(axis);
    assert.ok(at.clone().addScaledVector(axis, -0.5).distanceTo(SCAN.probe) < 1e-6);
    const end = at.clone().addScaledVector(axis, 0.5);
    assert.ok(Math.hypot(end.x - SCAN.feet.x, end.z - SCAN.feet.z) <= SCAN.radius + 1e-6);
  }
});

test('a scan warms up from nothing and nothing is drawn without one', () => {
  const { frame } = stage();
  assert.ok(frame([{ ...SCAN, seconds: 0 }]).every(({ opacity }) => opacity === 0));
  assert.equal(frame([]).length, 0);
});

test('readings drift off the subject toward the operative, and a finished study gives a burst of them', () => {
  const { layer, particles, frame } = stage();
  for (let step = 0; step < 120; step++) frame([SCAN], 1 / 60);
  const steady = particles.liveSprites;
  assert.ok(steady > 0);
  layer.finish(SCAN);
  assert.ok(particles.liveSprites >= steady + 16);
  assert.equal(particles.lights.length, 1);
});
