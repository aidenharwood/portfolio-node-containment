import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findStreetIssues } from '../src/content/streetIntegrity.ts';
import { GAME_CONTENT, type Facing, type GameContent } from '../src/index.ts';
import { CENTRAL, FLOODLINE } from '../src/content/meridian/places.ts';

const placing = (districtId: string, objectId: string, x: number, y: number, facing: Facing = 'south'): GameContent => {
  const district = GAME_CONTENT.districts.get(districtId)!;
  return { ...GAME_CONTENT, districts: new Map([...GAME_CONTENT.districts, [districtId, { ...district, objects: [...district.objects, { instanceId: 'stray', objectId, position: { x, y }, facing }] }]]) };
};

const complaint = (...at: Parameters<typeof placing>): string => findStreetIssues(placing(...at)).filter((issue) => issue.includes('"stray"')).join('\n');

test('every object in the streets has a reason to stand where it does', () => {
  assert.deepEqual(findStreetIssues(GAME_CONTENT), []);
});

test('nothing stands in a road unless it is there to close it', () => {
  assert.match(complaint(CENTRAL, 'city-guide', 30, 44), /stands in the road/);
  assert.match(complaint(FLOODLINE, 'fl-eel', 24, 50), /stands in the road/);
  assert.equal(complaint(FLOODLINE, 'fl-gate', 12, 58), '');
});

test('a lamp belongs at a kerb and a stall has its back to something', () => {
  assert.match(complaint(CENTRAL, 'fl-guide', 28, 51), /middle of open ground/);
  assert.equal(complaint(CENTRAL, 'fl-guide', 28, 46), '');
  assert.match(complaint(CENTRAL, 'food-stall', 30, 50), /back to open pavement/);
});

test('street doors and counters are kept clear', () => {
  assert.match(complaint(CENTRAL, 'litter-bin', 9, 40), /in front of a street door/);
  const stall = GAME_CONTENT.districts.get(FLOODLINE)!.objects.find(({ objectId }) => objectId === 'fl-bolt')!;
  assert.match(findStreetIssues(placing(FLOODLINE, 'litter-bin', stall.position.x + 1, stall.position.y + 2)).join('\n'), /"stray" standing in front of it/);
});
