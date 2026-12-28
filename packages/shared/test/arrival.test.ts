import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findArrivalIssues, MIN_CENTRE_LOCKERS } from '../src/content/arrivalIntegrity.ts';
import { GAME_CONTENT, type GameContent, type LevelId, type TilePoint } from '../src/index.ts';
import { CENTRAL, EXCHANGE_SQUARE, FLOODLINE } from '../src/content/meridian/places.ts';

const startingAt = (districtId: string, position: TilePoint): GameContent => {
  const levelId = GAME_CONTENT.levelOfDistrict.get(districtId) as LevelId;
  return { ...GAME_CONTENT, newCharacter: { ...GAME_CONTENT.newCharacter, startingLocation: { levelId, position: GAME_CONTENT.levels.get(levelId)!.layout.toLevelPoint(districtId, position) } } };
};

const withCentral = (change: (objectIds: string) => boolean): GameContent => {
  const district = GAME_CONTENT.districts.get(CENTRAL)!;
  return { ...GAME_CONTENT, districts: new Map([...GAME_CONTENT.districts, [CENTRAL, { ...district, objects: district.objects.filter(({ objectId }) => change(objectId)) }]]) };
};

test('new characters start somewhere quiet and the centre has everything', () => {
  assert.deepEqual(GAME_CONTENT.centre, { districtId: CENTRAL, areaId: EXCHANGE_SQUARE });
  assert.deepEqual(findArrivalIssues(GAME_CONTENT), []);
});

test('a start in the centre, beside a service or on hostile ground is refused', () => {
  const centre = findArrivalIssues(startingAt(CENTRAL, { x: 42, y: 34 }));
  assert.ok(centre.some((issue) => issue.includes('start in the centre')) && centre.some((issue) => issue.includes('exchange terminal')), centre.join('\n'));
  assert.ok(findArrivalIssues(startingAt(FLOODLINE, { x: 6, y: 56 })).some((issue) => issue.includes('offers a storage locker')));
  assert.ok(findArrivalIssues(startingAt(FLOODLINE, { x: 76, y: 56 })).some((issue) => issue.includes('hostile ground')));
});

test('the crowd stays away from where new characters come ashore', () => {
  const ashore = startingAt(FLOODLINE, { x: 28, y: 74 });
  const district = GAME_CONTENT.districts.get(FLOODLINE)!;
  const loiterer = { instanceId: 'loiterer', npcId: 'commuter-1', position: { x: 24, y: 55 }, routine: [{ x: 24, y: 55, waitTicks: 5 }, { x: 25, y: 70, waitTicks: 5 }] };
  assert.deepEqual(findArrivalIssues(ashore), []);
  const crowded = { ...ashore, districts: new Map([...GAME_CONTENT.districts, [FLOODLINE, { ...district, npcs: [...district.npcs, loiterer] }]]) };
  assert.deepEqual(findArrivalIssues(crowded), ['district floodline: "loiterer" comes within 10 tiles of where new characters start; keep the crowd away from it']);
});

test('a locker, a trading desk or a contract terminal out in the street is refused', () => {
  const district = GAME_CONTENT.districts.get(CENTRAL)!;
  const outside = { ...GAME_CONTENT, districts: new Map([...GAME_CONTENT.districts, [CENTRAL, { ...district, objects: [...district.objects, { instanceId: 'kerb-locker', objectId: 'w1-locker', position: { x: 25, y: 50 } }] }]]) };
  assert.deepEqual(findArrivalIssues(outside), ['district meridian-central: "kerb-locker" offers a storage locker out in the street; put it in the building people would go to for it']);
});

test('a centre short of lockers, desks or benches is refused, and so is an exchange anywhere else', () => {
  const short = findArrivalIssues(withCentral((objectId) => !['w1-locker', 'exchange-desk', 'exchange-post', 'w1-furnace'].includes(objectId)));
  assert.ok(short.some((issue) => issue.includes(`it needs ${MIN_CENTRE_LOCKERS}`)));
  assert.ok(short.some((issue) => issue.includes('0 object(s) that offer an exchange terminal')));
  assert.ok(short.some((issue) => issue.includes('no refinery')));
  const spill = GAME_CONTENT.districts.get('the-spill')!;
  const strayed = { ...GAME_CONTENT, districts: new Map([...GAME_CONTENT.districts, [spill.id, { ...spill, objects: [...spill.objects, { instanceId: 'stray-post', objectId: 'exchange-post', position: { x: 30, y: 45 } }] }]]) };
  assert.ok(findArrivalIssues(strayed).some((issue) => issue.includes('"stray-post" trades on the exchange from the-spill')));
});
