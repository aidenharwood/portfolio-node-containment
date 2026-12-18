import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createObjectWalkabilityGrid, GAME_CONTENT, type Uniform } from '@containment/shared';
import { wornModelsFor } from '../src/render/models/characterModel.ts';
import { LETTERS } from '../src/render/models/glyphs.ts';
import { VOXEL_EMISSIVE } from '../src/render/voxel/voxelKinds.ts';
import { rooftopSign, wayfindingFor } from '../src/render/world/wayfinding.ts';
import { TILE_RESOLUTION } from '../src/render/world/worldScale.ts';
import { ROOF_HEADROOM } from '../src/render/world/roofs.ts';

test('the landing jetty leads north to the signed Pilot House door', () => {
  const span = [...GAME_CONTENT.levels.values()].find((level) => level.definition.land);
  assert.ok(span);
  const signs = wayfindingFor(span);
  const { x, y } = span.spawn;
  const intake = [...signs.values()].find(({ sign }) => sign.text === 'PILOT');
  assert.ok(intake);
  assert.equal(intake.sign.icon, 'anchor');
  assert.equal(span.scene.tileAt({ x, y: intake.door }), 'door');
  assert.ok(intake.door < y);
  const path = createObjectWalkabilityGrid(span.layout, span.objects, (id) => GAME_CONTENT.worldObjects.get(id));
  for (let row = y; row > intake.door; row--) assert.ok(path.isWalkable({ x, y: row }));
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

test('every NPC has a uniform and each profession has a distinct jacket on the same body', () => {
  const roles = new Set<Uniform>(['recruit']);
  for (const npc of GAME_CONTENT.npcs.values()) {
    assert.ok(npc.appearance.uniform, npc.name);
    roles.add(npc.appearance.uniform);
  }
  const base = GAME_CONTENT.npcs.get('sergeant-vale')!.appearance;
  const jackets = new Set<string>();
  for (const uniform of roles) {
    const cells = wornModelsFor({ ...base, uniform }, []).parts.torso.cells();
    const palette = [...new Set(cells.map((cell) => cell.color))].sort().join(',');
    assert.ok(!jackets.has(palette), uniform);
    jackets.add(palette);
  }
});

test('equipping a sealed carapace replaces the uniform on the torso', () => {
  const medic = GAME_CONTENT.npcs.get('medic-sauer')!.appearance;
  const gear = ['plasteel-carapace'];
  const plain = wornModelsFor(medic, []).parts.torso.cells();
  const armoured = wornModelsFor(medic, gear).parts.torso.cells();
  assert.notDeepEqual(armoured, plain);
  assert.deepEqual(armoured, wornModelsFor({ ...medic, uniform: 'recruit' }, gear).parts.torso.cells());
});
