import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countItem, createDefaultDraft, findPath, GAME_CONTENT as content,
  samePoint, walkableTilesNear, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { restoreLocation, storeLocation } from '../src/characters/storedLocation.ts';
import { returnUnfinishedTrainee } from '../src/characters/traineePlacement.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const city = content.levels.get('floodline')!;
const tutorial = content.newCharacter.startingQuestId!;

function visit(cleared = false) {
  const h = createHarness({ content, prepare: () => {
    const r = createCharacterRecord({ ...createDefaultDraft(), name:'Light Sleeper' }, {id:'night',accountId:'night'}, content);
    return { ...r, inventory:[{itemId:'meridian-scrip',quantity:120}, ...r.inventory.slice(1)],
      quests:cleared ? {[tutorial]:{questId:tutorial,status:'completed',stepIndex:0,objectiveProgress:[]}} : r.quests };
  }});
  const { player, gameplay } = h;
  const level = () => content.levels.get(player.levelId)!;
  const walk = (point: TilePoint, exact=false) => {
    const {grid} = gameplay.world.levelOf(player);
    const to = exact ? point : walkableTilesNear(grid,point,player.position)[0]!;
    const path = findPath(grid,{from:player.position,to,maxSearchNodes:20000});
    assert.ok(path,JSON.stringify(to));
    for(let i=0;i<path.length;i+=10) {
      const target = path[Math.min(i+9,path.length-1)]!;
      h.send({type:'world.walk',target});
      h.ticksUntil(()=>samePoint(player.position,target));
    }
  };
  const use = (key:string) => {
    const obj = level().objects.find(o => o.objectId===key)!;
    walk(obj.position);
    h.interactWithObject(obj.instanceId);
    return h.sink.last('notice')?.text ?? '';
  };
  const talk = (key:string, choice?:string) => {
    const person = level().npcs.find(n => n.npcId===key)!;
    walk(person.position);
    h.talkTo(person.instanceId);
    finishDialogue(h,t => !!choice && t.includes(choice));
    return h.sink.last('dialogue.opened')?.view.text ?? '';
  };
  const count = (item:string) => countItem(player.record.inventory,item);
  const buy = (itemId:string) => h.send({type:'shop.buy',itemId,quantity:1});
  return {h,player,gameplay,talk,walk,use,count,buy};
}

test('pre-expansion saves stay on their Floodline tiles and trainees can log out in the Spill', () => {
  const old = {districtId:'floodline',position:{x:26,y:44}};
  assert.deepEqual(restoreLocation(old,content),content.newCharacter.startingLocation);
  assert.deepEqual(storeLocation(content.newCharacter.startingLocation,content),old);
  const location = {levelId:city.id,position:{x:45,y:44}};
  assert.deepEqual(restoreLocation(storeLocation(location,content),content),location);
  const {player} = visit();
  assert.deepEqual(returnUnfinishedTrainee({...player.record,location},content).location,location);
});

test('both bridges are continuous on foot and the Night Express returns to the discovered platform', () => {
  const {h,walk,player,gameplay} = visit();
  const {grid} = gameplay.world.levelOf(player);
  for(const y of [44,22]) {
    for(let x=53;x<=69;x++) assert.ok(grid.isWalkable({x,y}),x+','+y);
    for(const x of [69,53,69,53]) walk({x,y},true);
  }
  const west = content.tram.stations.get('spill-station')!;
  const east = content.tram.stations.get('floodline-station')!;
  walk(west.platformPoint,true);
  const car = city.objects.find(o=>o.instanceId.includes('spill-car/2,0'))!;
  h.interactWithObject(car.instanceId);
  assert.equal(h.sink.last('tram.mapOpened')?.stationId,west.id);
  for(const stop of [east,west]) {
    h.send({type:'tram.board',destinationStationId:stop.id});
    h.ticksUntil(()=>h.sink.last('tram.arrived')?.stationId===stop.id,40);
    assert.deepEqual(player.position,stop.platformPoint);
  }
});

test('both illicit implants are for sale at the counter and from the resident, with distinct stock', () => {
  const {player,talk,use,count,buy} = visit();
  for(const [stall,trader,item,other] of [
    ['sp-pin','pin-ro','steady-pin','quiet-loop'],
    ['sp-loop','loop-jax','quiet-loop','steady-pin'],
  ] as const) {
    use(stall);
    const shopId = player.shopSession?.shopId;
    assert.equal(shopId,content.npcs.get(trader)?.shopId);
    const before=count(other);
    buy(other);
    assert.equal(count(other),before);
    buy(item);
    assert.equal(count(item),1);
    assert.equal(content.items.get(item)?.equipment?.slot,'implant');
    talk(trader,'Show me');
    assert.equal(player.shopSession?.shopId,shopId);
  }
  assert.equal(count('meridian-scrip'),56);
});
