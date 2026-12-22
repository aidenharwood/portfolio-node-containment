import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, parseTileLayout, TILE_KINDS, tileKey, type TileLayout, type TilePoint } from '../src/index.ts';

const SAFETY_MARGIN = 2;
const LEVEL_TOLERANCE = 5;

function stepsBetween(layout: TileLayout, from: TilePoint, to: TilePoint, most: number): number {
  const seen = new Map([[tileKey(from), 0]]);
  const queue = [from];
  for (const here of queue) {
    const steps = seen.get(tileKey(here))!;
    if (Math.max(Math.abs(here.x - to.x), Math.abs(here.y - to.y)) <= 1) return steps + 1;
    if (steps >= most) continue;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const next = { x: here.x + dx, y: here.y + dy };
        if (seen.has(tileKey(next)) || !TILE_KINDS[layout.tileAt(next)].walkable) continue;
        seen.set(tileKey(next), steps + 1);
        queue.push(next);
      }
    }
  }
  return Infinity;
}

test('no gather node sits within reach of an aggressive creature far above its level', () => {
  const violations: string[] = [];
  for (const district of GAME_CONTENT.districts.values()) {
    const layout = parseTileLayout(district.map);
    const creatures = (district.creatures ?? []).flatMap((placement) => {
      const definition = GAME_CONTENT.creatures.get(placement.creatureId);
      return definition?.aggressive ? [{ placement, definition }] : [];
    });
    for (const object of district.objects) {
      const nodeLevel = Math.max(
        -1,
        ...(GAME_CONTENT.worldObjects.get(object.objectId)?.interactions.flatMap((interaction) => (interaction.gather ? [interaction.gather.level] : [])) ?? []),
      );
      if (nodeLevel < 0) continue;
      for (const { placement, definition } of creatures) {
        if (definition.level <= nodeLevel + LEVEL_TOLERANCE) continue;
        const reach = definition.aggroRadius + definition.attack.range + definition.wanderRadius + SAFETY_MARGIN;
        const distance = stepsBetween(layout, placement.position, object.position, reach);
        if (distance <= reach) violations.push(`${district.id}: ${object.instanceId} (level ${nodeLevel}) is ${distance} tiles from ${placement.instanceId} (level ${definition.level}, reach ${reach})`);
      }
    }
  }
  assert.deepEqual(violations, []);
});
