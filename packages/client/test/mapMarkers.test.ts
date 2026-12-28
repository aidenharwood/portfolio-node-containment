import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, innermostArea, pointsOfInterest, type PointOfInterestKind } from '@containment/shared';
import { mapLabels } from '../src/hud/mapLabels.ts';
import { isShown, mapMarkers, namedAtAGlance } from '../src/hud/mapMarkers.ts';
import { mappedFrom } from '../src/hud/worldMap.ts';

const level = (id: string) => GAME_CONTENT.levels.get(id)!;
const street = level('floodline');
const points = pointsOfInterest(street, GAME_CONTENT);
const none = new Map<PointOfInterestKind, boolean>();
const kindsIn = (list: readonly { readonly kind: PointOfInterestKind }[]) => new Set(list.map(({ kind }) => kind));

test('the street opens on stations, services and shops, without stairs, gathering or machines', () => {
  const first = mapMarkers(points, street, none, false);
  for (const kind of ['tram', 'market', 'storage', 'crafting', 'shop'] as const) assert.ok(kindsIn(first).has(kind), kind);
  for (const kind of ['passage', 'gathering', 'vending'] as const) assert.ok(!kindsIn(first).has(kind), kind);
  assert.ok(first.length <= 40, `${first.length} markers of ${points.length}`);
});

test('a switch brings back what the map leaves out, and takes away what it shows', () => {
  const gathering = mapMarkers(points, street, new Map([['gathering', true]]), true).filter(({ kind }) => kind === 'gathering');
  assert.equal(gathering.length, points.filter(({ kind }) => kind === 'gathering').length);
  assert.ok(!kindsIn(mapMarkers(points, street, new Map([['shop', false]]), true)).has('shop'));
});

test('the way out always shows upstairs and underground, where it is the only one', () => {
  assert.equal(isShown('passage', street, none), false);
  for (const id of ['floodline-2', 'stillwater', 'c4-sleep']) assert.equal(isShown('passage', level(id), none), true, id);
});

test('nearby markers of one kind are drawn once until the map is close up', () => {
  const near = mapMarkers(points, street, none, false);
  const close = mapMarkers(points, street, none, true);
  assert.ok(near.length < close.length);
  for (const point of close) assert.ok(near.some((other) => other.kind === point.kind && Math.max(Math.abs(other.position.x - point.position.x), Math.abs(other.position.y - point.position.y)) <= 10), point.name);
});

test('the street names its stations, open ground, services and the way to the objective, and leaves the rest for a closer look', () => {
  const frame = { offsetX: 0, offsetY: 0, scale: 1200 / street.layout.width };
  const names = (goals: readonly { readonly x: number; readonly y: number }[]) => mapLabels(street, frame, (text) => text.length * 6.4, namedAtAGlance(street, points, goals)).map(({ lines }) => lines.join(' '));
  const glance = names([]);
  const everything = mapLabels(street, frame, (text) => text.length * 6.4);
  assert.ok(glance.length <= everything.length * 0.6, `${glance.length} of ${everything.length}`);
  for (const name of ['CENTRAL STATION', 'EXCHANGE SQUARE', 'THE EXCHANGE', 'DEPOSIT HOUSE', 'THE COMMONS', 'SCRAP ROW']) assert.ok(glance.includes(name), name);
  assert.ok(!glance.includes('COLD STORE'));
  const store = street.areas.find(({ name }) => name === 'Cold Store')!;
  const inside = { x: store.rect.x + 1, y: store.rect.y + 1 };
  assert.equal(innermostArea(street.areas, inside), store);
  assert.ok(names([inside]).includes('COLD STORE'));
});

test('the map of the city leaves out Reception, and the map in Reception is of nothing else', () => {
  assert.deepEqual(mappedFrom('reception').map(({ id }) => id), ['reception']);
  for (const here of ['floodline', 'c4-sleep', undefined]) assert.deepEqual(mappedFrom(here).map(({ id }) => id), ['floodline', 'c4-sleep', 'stillwater']);
});
