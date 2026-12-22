import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createObjectWalkabilityGrid, GAME_CONTENT } from '@containment/shared';
import { LETTERS } from '../src/lowpoly/glyphs.ts';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { layRoof } from '../src/render/world/roofMesh.ts';
import { roofPlanOf } from '../src/render/world/roofs.ts';
import { wayfindingFor } from '../src/render/world/wayfinding.ts';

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

test('each street sign stands lit over its own door, inside the width of its building', () => {
  const span = [...GAME_CONTENT.levels.values()].find((level) => level.definition.land);
  assert.ok(span);
  const signs = new Set(wayfindingFor(span).values());
  assert.ok([...signs].some(({ sign }) => sign.text === 'BLOOM'));
  const layout = ownedLayoutOf(span, span.scene);
  const { wayfinding: _, ...unsigned } = layout;
  for (const { center, door, sign } of signs) {
    for (const letter of sign.text) assert.ok(LETTERS[letter], letter);
    const building = roofPlanOf(layout).buildingAt({ x: center, y: door });
    assert.ok(building, sign.text);
    const region = { x: building.bounds.x, y: door, width: building.bounds.width, height: 1 };
    const glowOf = (plan: typeof layout): Float32Array => {
      const sheet = new BatchSheet();
      layRoof(sheet, plan, building, { region });
      sheet.close();
      return (sheet.parts().layers.emissive?.geometry.getAttribute('position').array ?? new Float32Array()) as Float32Array;
    };
    const lit = glowOf(layout);
    assert.ok(lit.length / 3 > glowOf(unsigned).length / 3 + sign.text.length * 8, sign.text);
    let over = 0;
    for (let at = 0; at < lit.length; at += 3) {
      assert.ok(lit[at]! > building.bounds.x - 1 && lit[at]! < building.bounds.x + building.bounds.width, sign.text);
      if (lit[at + 1]! > building.eaves + 0.05 && Math.abs(lit[at]! - center) < 1.2 && lit[at + 2]! > door) over++;
    }
    assert.ok(over > 8, sign.text);
  }
});

test('every NPC has a uniform', () => {
  for (const npc of GAME_CONTENT.npcs.values()) assert.ok(npc.appearance.uniform, npc.name);
});
