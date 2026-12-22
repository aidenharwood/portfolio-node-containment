import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, STOREY_STEPS, type ResolvedLevel } from '@containment/shared';
import { storeyContent } from '@containment/shared/fixtures/storeys';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { SKY_MASK_SIZE, SkyMask } from '../src/render/world/skyMask.ts';
import { STEP_HEIGHT } from '../src/render/world/worldScale.ts';

const overworld = GAME_CONTENT.levels.get('overworld') as ResolvedLevel;

test('the sky mask opens streets with their height and keeps building rooms and doorways covered', () => {
  const mask = new SkyMask();
  assert.ok(mask.follow(overworld, 350, 153));
  const height = (x: number, y: number): number | undefined => mask.data[((y - mask.originZ) * SKY_MASK_SIZE + x - mask.originX) * 2 + 1];
  assert.ok(mask.isOpen(350, 153));
  assert.equal(height(350, 153), overworld.scene.heightAt({ x: 350, y: 153 }));
  assert.ok(overworld.scene.heightAt({ x: 350, y: 153 }) > 0);
  assert.equal(mask.isOpen(330, 140), false);
  assert.equal(mask.isOpen(334, 146), false);
  assert.equal(mask.isOpen(328, 140), false);
  assert.equal(mask.follow(overworld, 352, 155), false);
});

test('open concrete outside any building counts as open ground', () => {
  const mask = new SkyMask();
  mask.follow(overworld, 560, 370);
  assert.equal(overworld.scene.tileAt({ x: 560, y: 370 }), 'concrete');
  assert.ok(mask.isOpen(560, 370));
});

test('rain falls past the edge of a storey to whatever really lies below, and stays off everything a storey covers', () => {
  const content = storeyContent();
  const planes = ['tower', 'tower-2', 'tower-3'].map((id) => content.levels.get(id) as ResolvedLevel);
  for (const plane of planes) ownedLayoutOf(plane, plane.scene, content);
  const [street, , roof] = planes as [ResolvedLevel, ResolvedLevel, ResolvedLevel];
  const storey = STOREY_STEPS * STEP_HEIGHT;
  const at = (x: number, y: number): [number, number] => [4 + x, 3 + y];
  const masks = [street, roof].map((level) => {
    const mask = new SkyMask();
    mask.follow(level, ...at(3, 3));
    return mask;
  }) as [SkyMask, SkyMask];
  for (const [index, mask] of masks.entries()) assert.ok(mask.isOpen(...at(0, 7)) && mask.surfaceAt(...at(0, 7)) === 0, `the open street, seen from ${index === 0 ? 'the street' : 'the roof'}`);
  assert.equal(masks[0].isOpen(...at(10, 3)), false, 'the balcony keeps the pavement below it dry');
  assert.ok(masks[1].isOpen(...at(10, 3)) && masks[1].surfaceAt(...at(10, 3)) === storey, 'the balcony itself gets wet');
  assert.ok(masks[1].isOpen(...at(3, 3)) && masks[1].surfaceAt(...at(3, 3)) === storey * 2, 'so does the roof');
});
