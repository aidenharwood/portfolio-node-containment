import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countItem, createDefaultDraft, createObjectWalkabilityGrid, findPath, GAME_CONTENT as content,
  isSafeIn, objectIdsForObjective, objectFootprintTiles, tileKey, tramStops, usedObjectsOf, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const city = content.levels.get('calder')!;
const stops = [...content.tram.stations.values()].filter(stop => stop.levelId === city.id);

test('Calder has four connected districts with public platforms reachable on foot and by tram', () => {
  const grid = createObjectWalkabilityGrid(city.layout, city.objects, id=>content.worldObjects.get(id));
  assert.equal(stops.length, 4);
  assert.equal(new Set(stops.map(stop=>stop.districtId)).size, 4);
  for (const stop of stops) {
    assert.ok(stop.alwaysKnown);
    assert.ok(findPath(grid,{from:city.spawn, to:stop.platformPoint, maxSearchNodes:30000}),stop.id);
    for (const other of stops) assert.notEqual(tramStops(content.tram,stop.id,other.id),null);
  }
  for (const levelId of ['calder','ward-07','vault-16','kiln-42']) {
    const level=content.levels.get(levelId)!;
    const occupied=new Map<string,string>();
    for(const placed of level.objects) {
      for (const tile of objectFootprintTiles(content.worldObjects.get(placed.objectId),placed)) {
        const key=tileKey(tile);
        assert.ok(!occupied.has(key),placed.instanceId+' overlaps '+occupied.get(key));
        occupied.set(key,placed.instanceId);
      }
    }
    for(const actor of [...level.npcs,...level.creatures]) assert.ok(!occupied.has(tileKey(actor.position)),actor.instanceId);
  }
});

function visitor(safeStreets = false) {
  const record = createCharacterRecord({...createDefaultDraft(), name:'Sam West'}, {id:'city',accountId:'visitor'},content);
  const questId = content.newCharacter.startingQuestId!;
  const h=createHarness({content,prepare:()=>({
    ...record,quests:{[questId]:{questId,status:'completed',stepIndex:20,objectiveProgress:[]}},
  })});
  const {player}=h;
  function walk(to:TilePoint, arriveAdjacent=false) {
    const grid = h.gameplay.world.levelOf(player).grid;
    const path = findPath(safeStreets && player.levelId === city.id
      ? { isWalkable: p => isSafeIn(city.areas, p) && grid.isWalkable(p) }
      : grid, {from:player.position,to,arriveAdjacent,maxSearchNodes:30000});
    assert.ok(path,JSON.stringify(to));
    for(let i=0;i<path.length;i+=9) {
      const target:TilePoint=path[Math.min(i+8,path.length-1)]!;
      h.send({type:'world.walk',target});
      h.ticksUntil(()=>player.path.length===0);
      assert.deepEqual(player.position,target);
    }
  }
  function use(id:string, district?:string) {
    const level = content.levels.get(player.levelId)!;
    const obj=level.objects.find(p=>p.objectId===id && (!district || level.layout.districtAt(p.position)===district))!;
    walk(obj.position,true);
    h.interactWithObject(obj.instanceId);
  }
  function ride(from:string,to:string) {
    const station=content.tram.stations.get(from+'-station')!;
    walk(station.platformPoint);
    const car=content.levels.get(player.levelId)!.objects.find(obj=>obj.objectId==='tram-car-door' &&
      Math.abs(obj.position.x-station.platformPoint.x)<5 && Math.abs(obj.position.y-station.platformPoint.y)<5)!;
    h.interactWithObject(car.instanceId);
    assert.equal(h.sink.last('tram.mapOpened')?.stationId,station.id);
    const dest=content.tram.stations.get(to+'-station')!;
    h.send({type:'tram.board',destinationStationId:dest.id});
    h.ticksUntil(()=>player.activity===null,30);
    assert.equal(h.sink.last('tram.arrived')?.stationId,dest.id);
    assert.equal(player.levelId,dest.levelId);
    assert.deepEqual(player.position,dest.platformPoint);
  }
  return { h, player, walk, use, ride };
}

test('Last Service visits the three sites, returns to Central and connects to the old harbour line', () => {
  const {h, player, walk, use, ride} = visitor();
  const rae=city.npcs.find(n=>n.npcId==='calder-rae')!;
  function talk() {
    walk(rae.position,true);
    h.talkTo(rae.instanceId);
    finishDialogue(h,text=>text.includes('take the night line'));
  }
  const quest=()=>player.record.quests['calder-last-service'];
  use('s09-lift');
  assert.equal(player.levelId,city.id);
  talk();
  assert.equal(quest()?.stepId,'board');
  let origin='calder-central';
  for (const [district,number,basement] of [
    ['low-rows','07','ward-07'], ['kiln-belt','42','kiln-42'], ['glass-mile','16','vault-16'],
  ] as const) {
    ride(origin,district);
    assert.equal(quest()?.stepId,'manifest');
    use('calder-gate-'+number);
    assert.equal(player.levelId,basement);
    use('calder-read-'+number);
    use('calder-up-'+number);
    assert.equal(player.levelId,city.id);
    origin=district;
  }
  ride(origin,'calder-central');
  assert.equal(quest()?.stepId,'report');
  talk();
  assert.equal(quest()?.status,'completed');
  ride('calder-central','kestrel-commons');
  ride('kestrel-commons','calder-central');
  use('calder-gate-09');
  assert.equal(player.levelId,'site-09');
});


test('Cross Talk can be walked both ways, with separate phones and endings per character', () => {
  for (const broadcast of [true, false]) {
    const { h, player, walk, use } = visitor(true);
    use('s09-lift');
    const operator = city.npcs.find(npc => npc.npcId === 'calder-lin')!;
    const call = (site: string) => 'calder-sos-' + site;
    const quest = () => player.record.quests['calder-cross-talk'];
    const answered = () => city.objects.filter(obj => obj.objectId.startsWith('calder-sos-') &&
      usedObjectsOf(player.record.flags).includes(obj.instanceId)).length;
    function talk(option: string) {
      walk(operator.position, true);
      h.talkTo(operator.instanceId);
      finishDialogue(h, text => text.includes(option));
    }
    talk('trace the calls');
    assert.equal(quest()?.stepId, 'calls');
    assert.equal(answered(), 0);
    const order = ['09','16','42','07'];
    if (!broadcast) order.reverse();
    for (const [index, site] of order.entries()) {
      use(call(site));
      use(call(site));
      assert.equal(answered(), index + 1);
      assert.equal(quest()?.stepId, index === 3 ? 'switch' : 'calls');
    }
    talk(broadcast ? 'Broadcast' : 'private line');
    assert.equal(quest()?.status, 'completed');
    assert.equal(player.hasFlag('calder:patched'), broadcast);
    assert.equal(player.hasFlag('calder:isolated'), !broadcast);
  }
});

test('Table Zero can be solved with local supplies and unlocks the punt and kitchen trade', () => {
  const { h, player, walk, use, ride } = visitor(true);
  const quest = () => player.record.quests['low-rows-table-zero'];
  const count = (item: string) => countItem(player.record.inventory, item);
  const nell = city.npcs.find(n => n.npcId === 'calder-nell')!;
  function talk(option: string) {
    walk(nell.position, true);
    h.talkTo(nell.instanceId);
    finishDialogue(h, text => text.includes(option));
  }
  use('s09-lift');
  ride('calder-central', 'low-rows');
  use('rows-punt-south');
  assert.ok(player.position.y > 125, 'a visitor cannot use the crew boat');
  talk('get a signature');
  assert.equal(quest()?.stepId, 'bill');
  use('rows-meter');
  assert.equal(quest()?.stepId, 'supper');
  const clue = content.quests.get('low-rows-table-zero')!.steps[1]!.objectives[0]!;
  assert.deepEqual([...objectIdsForObjective(clue,content.worldObjects,content.recipes)].sort(),
    ['rows-line','rows-quay','rows-steps'], 'directions show all candidates');
  use('rows-quay');
  assert.equal(quest()?.stepId, 'supper', 'the table needs an eel');
  use('eel-trap');
  h.ticksUntil(() => count('basin-eel') >= 2);
  use('rows-eel');
  h.send({type:'crafting.make',recipeId:'cooker:smoked-eel',quantity:2});
  h.ticksUntil(() => player.activity === null);
  assert.equal(count('smoked-eel'), 2);
  use('rows-steps');
  use('rows-line');
  assert.equal(quest()?.stepId, 'supper');
  assert.equal(count('smoked-eel'), 2);
  use('rows-quay');
  use('rows-quay');
  assert.equal(count('smoked-eel'), 1);
  assert.equal(quest()?.stepId, 'receipt');
  talk('Goodbye');
  assert.equal(quest()?.status,'completed');
  assert.equal(count('bent-eel-hotpot'),1);
  use('s09-culture','low-rows');
  h.ticksUntil(() => count('allotment-greens') > 0);
  talk('Swap a smoked eel');
  assert.equal(count('smoked-eel'),0);
  assert.equal(count('bent-eel-hotpot'),2);
  use('rows-punt-south');
  assert.deepEqual(player.position, {x:34,y:104});
  use('rows-punt-north');
  assert.deepEqual(player.position, {x:40,y:135});
});
