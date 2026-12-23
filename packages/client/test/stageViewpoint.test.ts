import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { GAME_CONTENT, type TilePoint } from '@containment/shared';
import { openToCamera, viewpointFor, VIEW_DISTANCE, type Viewpoint } from '../src/render/stage/viewpoint.ts';
import { zoneOfLevel } from '../src/state/levelZone.ts';
import type { ActiveZone } from '../src/state/worldState.ts';
import { openField } from './support/fields.ts';

const STEP = 0.25;

function clearToCamera(zone: ActiveZone, { tile, yaw, distance }: Viewpoint): boolean {
  for (let along = 0; along <= distance; along += STEP) {
    if (!openToCamera(zone, { x: Math.round(tile.x + Math.sin(yaw) * along), y: Math.round(tile.y + Math.cos(yaw) * along) })) return false;
  }
  return true;
}

describe('where the stage camera stands', () => {
  test('an operative in the open keeps their own tile and the full distance', () => {
    const { content, zone } = openField(40, 40);
    const view = viewpointFor(zone, content, { x: 20, y: 20 });
    assert.deepEqual(view.tile, { x: 20, y: 20 });
    assert.ok(Math.abs(view.distance - VIEW_DISTANCE.best) < 1e-9);
  });

  test('the camera never stands past the edge of the level', () => {
    const { content, zone } = openField(40, 40);
    for (const at of [{ x: 0, y: 0 }, { x: 39, y: 39 }, { x: 0, y: 39 }]) assert.ok(clearToCamera(zone, viewpointFor(zone, content, at)));
  });

  test('the camera may hang over a railing on a storey, never over the edge of the street', () => {
    const [street, roof] = ['floodline', 'floodline-5'].map((id) => zoneOfLevel(GAME_CONTENT, GAME_CONTENT.levels.get(id)!)) as [ActiveZone, ActiveZone];
    const [parapet, wall] = [{ x: 14, y: 28 }, { x: 21, y: 27 }].map((point) => street.layout.toLevelPoint('floodline', point)) as [TilePoint, TilePoint];
    assert.equal(roof.layout.tileAt(parapet), 'barrier');
    assert.ok(openToCamera(roof, parapet));
    assert.ok(!openToCamera(roof, wall));
    assert.ok(!openToCamera(street, parapet));
  });

  test('a recruit is seen on the pier they arrive at, from clear ground', () => {
    const { levelId, position } = GAME_CONTENT.newCharacter.startingLocation;
    const zone = zoneOfLevel(GAME_CONTENT, GAME_CONTENT.levels.get(levelId)!);
    const view = viewpointFor(zone, GAME_CONTENT, position);
    assert.ok(clearToCamera(zone, view));
    assert.ok(Math.hypot(view.tile.x - position.x, view.tile.y - position.y) <= 2);
  });

  test('every named place in the game has a clear view of whoever was left there', () => {
    for (const level of GAME_CONTENT.levels.values()) {
      const zone = zoneOfLevel(GAME_CONTENT, level);
      for (const { name, rect } of level.areas) {
        const middle = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        let at: TilePoint | null = null;
        for (let y = rect.y; y < rect.y + rect.height; y++) {
          for (let x = rect.x; x < rect.x + rect.width; x++) {
            if (!zone.grid.isWalkable({ x, y })) continue;
            if (!at || Math.hypot(x - middle.x, y - middle.y) < Math.hypot(at.x - middle.x, at.y - middle.y)) at = { x, y };
          }
        }
        if (!at) continue;
        const view = viewpointFor(zone, GAME_CONTENT, at);
        assert.ok(zone.grid.isWalkable(view.tile), `${level.id} ${name}`);
        assert.ok(clearToCamera(zone, view), `${level.id} ${name}`);
      }
    }
  });
});
