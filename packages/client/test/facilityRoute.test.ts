import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createObjectWalkabilityGrid, GAME_CONTENT, innermostArea } from '@containment/shared';
import { FacilityRoute } from '../src/state/facilityRoute.ts';

const definition = GAME_CONTENT.levels.get('floodline')!;
const grid = createObjectWalkabilityGrid(definition.layout, definition.objects, id => GAME_CONTENT.worldObjects.get(id));
const zone = { definition, grid };
const start = definition.spawn;
const airlock = definition.layout.toLevelPoint('floodline', { x: 71, y: 21 });

test('each sector centre on the Floodline map leads to walkable floor in that sector', () => {
  for (const { id, rect } of definition.areas) {
    if (id === 'district') continue;
    const route = new FacilityRoute();
    route.pin(zone, start, { x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2) });
    const path = route.current(zone, start);
    assert.ok(path, id);
    assert.deepEqual(path[0], start);
    assert.equal(innermostArea(definition.areas, path.at(-1)!)?.id, id);
    assert.ok(path.every(p => grid.isWalkable(p)), id);
  }
});

test('a W1 airlock pin follows progress, replans after a detour and yields to quest arrows at arrival', () => {
  const route = new FacilityRoute();
  route.pin(zone, start, airlock);
  const original = route.current(zone, start)!;
  assert.equal(route.current(zone, start), original);
  assert.deepEqual(route.current(zone, original[3]), original.slice(3));
  const detour = definition.npcs.find(n => n.npcId === 'tech-bo')!.position;
  const replanned = route.current(zone, detour)!;
  assert.deepEqual(replanned[0], detour);
  assert.deepEqual(replanned.at(-1), original.at(-1));
  assert.equal(route.current(zone, replanned.at(-1)), null);
  assert.equal(route.current(zone, start), null);
});

test('map margins do not move a pin and a pin cannot survive a floor change or Clear', () => {
  const route = new FacilityRoute();
  route.pin(zone, start, airlock);
  const path = route.current(zone, start);
  assert.ok(path);
  route.pin(zone, start, { x: -1, y: 20 });
  assert.equal(route.current(zone, start), path);
  assert.equal(route.current(null, start), null);
  assert.equal(route.current(zone, start), null);
  route.pin(zone, start, airlock);
  route.clear();
  assert.equal(route.current(zone, start), null);
});

test('a crossing leads to the W1 airlock and a pin clears on descent', () => {
  const route = new FacilityRoute();
  route.pin(zone,start,airlock);
  const path = route.current(zone,start)!;
  assert.ok(path.some(p=>definition.layout.tileAt(p)==='grate'));
  assert.ok(path.every(p=>innermostArea(definition.areas,p)?.safe !== false));
  const works = GAME_CONTENT.levels.get('stillwater')!;
  assert.equal(route.current({definition:works,grid},works.spawn),null);
});
