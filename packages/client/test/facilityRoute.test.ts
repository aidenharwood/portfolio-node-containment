import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createObjectWalkabilityGrid, objectFootprintTiles, frontTileOf, GAME_CONTENT, innermostArea, SOMEBODY_ELSES_DREAM, CLINIC, objectiveObjectIds, rectContains, samePoint, storeyFrom, storeyIndexOf, storeyName, type QuestLog } from '@containment/shared';
import { FacilityRoute } from '../src/state/facilityRoute.ts';
import { guidanceGoals } from '../src/state/guidanceGoals.ts';

const definition = GAME_CONTENT.levels.get('floodline')!;
const grid = createObjectWalkabilityGrid(definition.layout, definition.objects, id => GAME_CONTENT.worldObjects.get(id));
const zone = { definition, grid };
const start = definition.spawn;
const airlock = definition.layout.toLevelPoint('floodline', { x: 71, y: 21 });
const HOME_LANDING = definition.layout.toLevelPoint('floodline', { x: 21, y: 32 });

test('each sector centre on the Floodline map leads to walkable floor in that sector', () => {
  for (const { id, rect } of definition.areas) {
    if (id === 'district') continue;
    const route = new FacilityRoute();
    route.pin(zone, start, { x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2) });
    const path = route.current(zone, start);
    assert.ok(path, id);
    assert.deepEqual(path[0], start);
    assert.ok(rectContains(rect, path.at(-1)!), id);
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

test('a walk planned from Level 3 of Block 12 to another building goes down the stairs, along the street and up again', () => {
  const floorOf = (levelId: string) => {
    const level = GAME_CONTENT.levels.get(levelId)!;
    return { definition: level, grid: createObjectWalkabilityGrid(level.layout, level.objects, (id) => GAME_CONTENT.worldObjects.get(id)) };
  };
  const roofBar = GAME_CONTENT.levels.get('floodline-3')!.areas.find(({ name }) => name === 'Market House · Roof bar')!.rect;
  const route = new FacilityRoute();
  let floor = floorOf('floodline-3');
  let from = HOME_LANDING;
  route.pin(floor, from, { x: roofBar.x + Math.floor(roofBar.width / 2), y: roofBar.y + Math.floor(roofBar.height / 2) });
  const floors: string[] = [];
  for (let leg = 0; leg < 8 && route.current(floor, from); leg++) {
    const path = route.current(floor, from)!;
    floors.push(floor.definition.id);
    assert.ok(path.every((point) => floor.grid.isWalkable(point)), floor.definition.id);
    from = path.at(-1)!;
    if (route.via === null) break;
    const way = floor.definition.objects.flatMap((placed) => {
      const definition = GAME_CONTENT.worldObjects.get(placed.objectId);
      return (definition?.interactions ?? []).flatMap(({ verb, effects }) => effects.flatMap((effect) =>
        effect.type === 'climb' && samePoint(frontTileOf(definition, placed), from) && (route.via === `${verb} the ${definition!.name.toLowerCase()}` || route.via === `Take the lift to ${storeyName(storeyIndexOf(floor.definition) + effect.storeys)}`) ? [storeyFrom(GAME_CONTENT.levels, floor.definition, effect.storeys)!.id] : []));
    })[0];
    assert.ok(way, `${route.via} is not at ${from.x},${from.y} on ${floor.definition.id}`);
    floor = floorOf(way);
  }
  assert.equal(floors[0], 'floodline-3', floors.join(' > '));
  assert.ok(floors.includes('floodline'));
  assert.equal(floors.at(-1), 'floodline-3');
  assert.ok(rectContains(roofBar, from));
  assert.equal(route.current(floor, from), null);
});

test('a tap on the dimmed street around an upper floor plans the walk down to it', () => {
  const level = GAME_CONTENT.levels.get('floodline-3')!;
  const floor = { definition: level, grid: createObjectWalkabilityGrid(level.layout, level.objects, (id) => GAME_CONTENT.worldObjects.get(id)) };
  const route = new FacilityRoute();
  route.pin(floor, HOME_LANDING, airlock);
  assert.equal(route.destination?.levelId, 'floodline');
  assert.ok(route.via);
  assert.ok(route.current(zone, start)!.length > 1);
  assert.equal(route.via, null);
});

test('C4 pins, walking arrows and objective rings follow the current relay and reset on blackout', () => {
  const level = GAME_CONTENT.levels.get(CLINIC)!;
  const grid = createObjectWalkabilityGrid(level.layout,level.objects,id=>GAME_CONTENT.worldObjects.get(id));
  const log:QuestLog = {[SOMEBODY_ELSES_DREAM]:{questId:SOMEBODY_ELSES_DREAM,status:'active',stepId:'carry',stepIndex:2,objectiveProgress:[0]}};
  const target = { kind:'quest',questId:SOMEBODY_ELSES_DREAM } as const;
  let from = level.spawn;
  for(const [next,id] of [[0,'c4-pulse'],[1,'c4-voice'],[2,'c4-sight'],[0,'c4-pulse']] as const) {
    const point = level.objects.find(o=>o.objectId===id)!.position;
    const relay = {signal:'c4:awake',next};
    const scene = {level,npcPositions:new Map(),creatures:[],depletedInstances:new Set<string>(),...(next?{relay}:{})};
    const sides = objectFootprintTiles(GAME_CONTENT.worldObjects.get(id),level.objects.find(o=>o.objectId===id)!);
    assert.deepEqual(guidanceGoals(target,log,scene).goals,sides.map(side=>({point:side,arriveAdjacent:true})));
    assert.deepEqual([...objectiveObjectIds(log,GAME_CONTENT.quests,SOMEBODY_ELSES_DREAM,GAME_CONTENT.worldObjects,GAME_CONTENT.recipes,scene.relay)],[id]);
    const map = new FacilityRoute();
    const floor = {definition:level,grid};
    map.pin(floor,from,point);
    const path = map.current(floor,from);
    assert.ok(path?.length && path.every(p=>grid.isWalkable(p)));
    from = path.at(-1)!;
  }
});
