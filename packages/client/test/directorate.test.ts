import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT } from '@containment/shared';
import { LETTERS } from '../src/render/models/glyphs.ts';
import { VOXEL_EMISSIVE } from '../src/render/voxel/voxelKinds.ts';
import { rooftopSign, wayfindingFor } from '../src/render/world/wayfinding.ts';
import { TILE_RESOLUTION } from '../src/render/world/worldScale.ts';
import { ROOF_HEADROOM } from '../src/render/world/roofs.ts';

test('the Intake apron and roof point to the same entrance from the recruit spawn', () => {
  const span = [...GAME_CONTENT.levels.values()].find((level) => level.definition.land);
  assert.ok(span);
  const signs = wayfindingFor(span);
  const { x, y } = span.spawn;
  const intake = signs.get(y * span.scene.width + x);
  assert.ok(intake);
  assert.equal(intake.sign.text, 'INTAKE');
  assert.equal(intake.sign.number, '02');
  assert.equal(signs.get(intake.door * span.scene.width + intake.center), intake);
});

test('each street sign fits the roof over its door and has a legible illuminated face', () => {
  const span = [...GAME_CONTENT.levels.values()].find((level) => level.definition.land);
  assert.ok(span);
  const signs = new Set(wayfindingFor(span).values());
  assert.ok([...signs].some(({ sign }) => sign.text === 'BLOOM'));
  for (const frontage of signs) {
    const { center, door, sign } = frontage;
    for (const letter of sign.text) assert.ok(LETTERS[letter], letter);
    const area = span.areas.find(({ rect }) => rect.x + Math.floor(rect.width / 2) === center && rect.y + rect.height === door);
    assert.ok(area, sign.text);
    const left = (area.rect.x - 1) * TILE_RESOLUTION;
    const width = (area.rect.width + 2) * TILE_RESOLUTION;
    let lit = 0;
    rooftopSign((x, y, z, _color, kind) => {
      assert.ok(Number.isInteger(x) && x >= left && x < left + width, sign.text);
      assert.ok(y >= 0 && y < ROOF_HEADROOM, sign.text);
      assert.equal(Math.floor(z / TILE_RESOLUTION), door, sign.text);
      if (kind === VOXEL_EMISSIVE) lit++;
    }, frontage, 1, width);
    assert.ok(lit > sign.text.length * 12, sign.text);
  }
});
