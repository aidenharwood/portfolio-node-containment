import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createObjectWalkabilityGrid, GAME_CONTENT, innermostArea, pointsOfInterest, type QuestLog } from '@containment/shared';
import { facilityPoints } from '../src/hud/facilityMap.ts';
import { FacilityRoute } from '../src/state/facilityRoute.ts';

const definition = GAME_CONTENT.levels.get('site-09')!;
const grid = createObjectWalkabilityGrid(definition.layout, definition.objects, id => GAME_CONTENT.worldObjects.get(id));
const zone = { definition, grid };
const start = definition.spawn;

test('each sector centre on the Site 09 map leads to walkable floor in that sector', () => {
  for (const { id, rect } of definition.areas) {
    const route = new FacilityRoute();
    route.pin(zone, start, { x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2) });
    const path = route.current(zone, start);
    assert.ok(path, id);
    assert.deepEqual(path[0], start);
    assert.equal(innermostArea(definition.areas, path.at(-1)!)?.id, id);
    assert.ok(path.every(p => grid.isWalkable(p)), id);
  }
});

test('a Reactor pin follows progress, replans after a detour and yields to quest arrows at arrival', () => {
  const route = new FacilityRoute();
  route.pin(zone, start, { x: 30, y: 74 });
  const original = route.current(zone, start)!;
  assert.equal(route.current(zone, start), original);
  assert.deepEqual(route.current(zone, original[3]), original.slice(3));
  const detour = definition.npcs.find(n => n.npcId === 's09-ada')!.position;
  const replanned = route.current(zone, detour)!;
  assert.deepEqual(replanned[0], detour);
  assert.deepEqual(replanned.at(-1), original.at(-1));
  assert.equal(route.current(zone, replanned.at(-1)), null);
  assert.equal(route.current(zone, start), null);
});

test('map margins do not move a pin and a pin cannot survive a floor change or Clear', () => {
  const route = new FacilityRoute();
  route.pin(zone, start, { x: 30, y: 74 });
  const path = route.current(zone, start);
  assert.ok(path);
  route.pin(zone, start, { x: -1, y: 20 });
  assert.equal(route.current(zone, start), path);
  assert.equal(route.current(null, start), null);
  assert.equal(route.current(zone, start), null);
  route.pin(zone, start, { x: 30, y: 74 });
  route.clear();
  assert.equal(route.current(zone, start), null);
});

test('Mara and Ivo only show new cases once Second Skin is complete, including at the parts shop', () => {
  const points = pointsOfInterest(definition, GAME_CONTENT);
  const offers = (log: QuestLog) => facilityPoints(definition, log, points).filter(p => p.kind === 'quest').map(p => p.name);
  assert.deepEqual(offers({}), []);
  const questId = GAME_CONTENT.newCharacter.startingQuestId!;
  const log: QuestLog = { [questId]: { questId, status: 'completed', stepIndex: 20, objectiveProgress: [] } };
  assert.deepEqual(offers(log).sort(), ['Inspector Mara', 'Ivo']);
});

test('city map labels point to all four walkable lift entrances and clear on descent', () => {
  const city = GAME_CONTENT.levels.get('calder')!;
  const streets = createObjectWalkabilityGrid(city.layout, city.objects, id => GAME_CONTENT.worldObjects.get(id));
  const surface = { definition: city, grid: streets };
  const gates = city.objects.filter(obj => obj.objectId.startsWith('calder-gate-'));
  assert.equal(gates.length, 4);
  const route = new FacilityRoute();
  for (const gate of gates) {
    const entrance = { x: gate.position.x + 2, y: gate.position.y + 3 };
    route.pin(surface, city.spawn, entrance);
    const path = route.current(surface, city.spawn);
    assert.ok(path, gate.objectId);
    assert.deepEqual(path.at(-1), entrance);
    assert.ok(path.every(p => streets.isWalkable(p)));
    assert.ok(path.every(p => innermostArea(city.areas, p)?.safe), gate.objectId);
    assert.equal(route.current(zone, start), null);
    assert.equal(route.current(surface, city.spawn), null);
  }
});

test('a player can deliberately pin a quarantine and get directions back out', () => {
  const city = GAME_CONTENT.levels.get('calder')!;
  const streets = createObjectWalkabilityGrid(city.layout, city.objects, id => GAME_CONTENT.worldObjects.get(id));
  const surface = { definition: city, grid: streets };
  const route = new FacilityRoute();
  for (const area of city.areas.filter(a => a.safe === false)) {
    const { x, y, width, height } = area.rect;
    route.pin(surface, city.spawn, { x: x + Math.floor(width/2), y: y + Math.floor(height/2) });
    const arrival = route.current(surface, city.spawn)!.at(-1)!;
    assert.equal(innermostArea(city.areas, arrival), area);
    route.pin(surface, arrival, city.spawn);
    assert.deepEqual(route.current(surface, arrival)!.at(-1), city.spawn);
  }
});
