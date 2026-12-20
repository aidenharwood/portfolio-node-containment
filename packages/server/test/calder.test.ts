import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createDefaultDraft, createObjectWalkabilityGrid, findPath, GAME_CONTENT as content,
  objectFootprintTiles, tileKey, tramStops, type TilePoint,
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

test('Last Service visits the three sites, returns to Central and connects to the old harbour line', () => {
  const record = createCharacterRecord({...createDefaultDraft(), name:'Sam West'}, {id:'city',accountId:'visitor'},content);
  const questId = content.newCharacter.startingQuestId!;
  const h=createHarness({content,prepare:()=>({
    ...record,quests:{[questId]:{questId,status:'completed',stepIndex:20,objectiveProgress:[]}},
  })});
  const {player}=h;
  function walk(to:TilePoint, arriveAdjacent=false) {
    const path=findPath(h.gameplay.world.levelOf(player).grid,{from:player.position,to,arriveAdjacent,maxSearchNodes:30000});
    assert.ok(path,JSON.stringify(to));
    for(let i=0;i<path.length;i+=9) {
      const target:TilePoint=path[Math.min(i+8,path.length-1)]!;
      h.send({type:'world.walk',target});
      h.ticksUntil(()=>player.path.length===0);
      assert.deepEqual(player.position,target);
    }
  }
  function use(id:string) {
    const obj=content.levels.get(player.levelId)!.objects.find(p=>p.objectId===id)!;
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
