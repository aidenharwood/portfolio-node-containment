import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CENTRAL_X, countItem, createDefaultDraft, experienceForLevel, FLOODLINE_X, findPath, GAME_CONTENT as content,
  samePoint, walkableTilesNear, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { restoreLocation, storeLocation } from '../src/characters/storedLocation.ts';
import { released } from './support/released.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const city = content.levels.get('floodline')!;

function visit(...finished: readonly string[]) {
  const h = createHarness({ content, prepare: () => {
    const r = released(createCharacterRecord({ ...createDefaultDraft(), name:'Light Sleeper' }, {id:'night',accountId:'night'}, content), ...finished);
    const trained = experienceForLevel(20);
    return { ...r, inventory:[{itemId:'meridian-scrip',quantity:120}, ...r.inventory.slice(1)],
      skills:{ ...r.skills, closeQuarters:trained, marksmanship:trained, psionics:trained, fortitude:trained } };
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
    h.send({type:'world.interact',targetKind:'object',instanceId:obj.instanceId,interactionIndex:0});
    h.ticksUntil(()=>!player.pendingInteraction);
    return h.sink.last('notice')?.text ?? '';
  };
  const talk = (key:string, choice?:string) => {
    const person = level().npcs.find(n => n.npcId===key)!;
    walk(person.position);
    h.send({type:'world.interact',targetKind:'npc',instanceId:person.instanceId,interactionIndex:0});
    h.ticksUntil(()=>!player.pendingInteraction);
    finishDialogue(h,t => !!choice && t.includes(choice));
    return h.sink.last('dialogue.opened')?.view.text ?? '';
  };
  const count = (item:string) => countItem(player.record.inventory,item);
  const buy = (itemId:string) => h.send({type:'shop.buy',itemId,quantity:1});
  return {h,player,gameplay,talk,walk,use,count,buy};
}

test('pre-expansion saves stay on their Floodline tiles and an operative can log out in the Spill', () => {
  const old = {districtId:'floodline',position:{x:26,y:44}};
  const restored = restoreLocation(old,content);
  assert.deepEqual(restored,{levelId:city.id,position:{x:FLOODLINE_X+26,y:44}});
  assert.deepEqual(storeLocation(restored,content),old);
  const location = {levelId:city.id,position:{x:45,y:44}};
  assert.deepEqual(restoreLocation(storeLocation(location,content),content),location);
});

test('both bridges run from the Spill through Central to Floodline on foot, and the Night Express returns to the discovered platform', () => {
  const {h,walk,player,gameplay} = visit();
  const {grid} = gameplay.world.levelOf(player);
  for(const y of [44,22]) {
    for(const bank of [CENTRAL_X,FLOODLINE_X]) for(let x=bank-10;x<=bank+5;x++) assert.ok(grid.isWalkable({x,y}),x+','+y);
    for(const x of [FLOODLINE_X+5,CENTRAL_X-11]) walk({x,y},true);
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

const dream='somebody-elses-dream';

function dreamer() {
  const v=visit('pea-season');
  const climb=(objectId:string,verb:string,levelId:string)=>{
    const here=content.levels.get(v.player.levelId)!;
    const placed=here.objects.find(o=>o.objectId===objectId && Math.abs(o.position.x-47)<8 && Math.abs(o.position.y-14)<8)!;
    v.walk(placed.position);
    v.h.interactWithObject(placed.instanceId,content.worldObjects.get(objectId)!.interactions.findIndex(i=>i.verb===verb));
    assert.equal(v.player.levelId,levelId);
  };
  const step=()=>v.player.record.quests[dream]?.stepId;
  const begin=()=>{
    v.walk({x:47,y:16});
    climb('stairs-up','Climb up','floodline-2');
    v.talk('dreamer-oriel','Who has it now');
    climb('stairs','Climb down',city.id);
    assert.equal(step(),'describe');
    assert.match(v.talk('clerk-mireille','blue door'),/same gentleman/);
    v.use('c4-clinic');
    assert.equal(v.player.levelId,'c4-sleep');
    assert.match(v.use('c4-register'),/MCP-001/);
    assert.equal(step(),'carry');
  };
  return {...v,climb,step,begin};
}

test('C4 stays shut to people with no dream to describe, and its linen lift to people who have not brought one back', () => {
  const {player,use}=visit();
  assert.match(use('c4-clinic'),/describe a stolen dream/);
  assert.equal(player.levelId,city.id);
  assert.match(use('c4-down'),/BED 08 OCCUPIED/);
  assert.equal(player.levelId,city.id);
});

test('wrong, repeated, expired and abandoned transfers cannot finish the circuit', () => {
  const {player,gameplay,use,h,begin,step}=dreamer();
  begin();
  assert.match(use('c4-sight'),/Pulse west/);
  use('c4-pulse');
  const state=()=>player.relay;
  assert.equal(state()?.next,1);
  const expires=state()?.expires;
  assert.match(use('c4-pulse'),/Voice north/);
  assert.equal(state()?.expires,expires);
  assert.match(use('c4-sight'),/Voice north/);
  h.ticksUntil(()=>!state(),155);
  assert.match(h.sink.last('notice')?.text??'',/Blackout/);
  assert.match(use('c4-voice'),/Pulse west/);
  use('c4-pulse');
  use('c4-exit');
  assert.equal(state(),null);
  use('c4-clinic');
  assert.match(use('c4-sight'),/Pulse west/);
  use('c4-pulse');
  assert.equal(state()?.next,1);
  const fresh=gameplay.enterWorld(player.persistableRecord(),h.sink);
  assert.equal(fresh.relay,null);
  assert.equal(step(),'carry');
});

test('the dream goes home on foot, through a live containment, and opens the linen lift and the night stock', () => {
  const {player,gameplay,h,walk,use,talk,count,buy,begin,step,climb}=dreamer();
  use('sp-night');
  buy('wake-strip');
  assert.equal(count('wake-strip'),0);
  begin();
  use('c4-pulse');
  use('c4-voice');
  assert.equal(player.relay?.next,2);
  use('c4-sight');
  assert.equal(step(),'blink');
  assert.match(use('c4-bed'),/very politely/);
  const floor=content.levels.get('c4-sleep')!;
  const instanceId=floor.creatures.find(c=>c.creatureId==='c4-blink')!.instanceId;
  const target=gameplay.world.levelOf(player).creatureByInstance(instanceId)!;
  walk(target.position);
  const act=(interactionIndex:number)=>h.send({type:'world.interact',targetKind:'creature',instanceId,interactionIndex});
  act(0);
  h.ticksUntil(()=>player.heldFireOn===target.entityId,400);
  act(1);
  h.ticksUntil(()=>!target.isAlive);
  assert.equal(step(),'bed');
  assert.match(use('c4-bed'),/I did knock/);
  use('c4-exit');
  walk({x:47,y:16});
  climb('stairs-up','Climb up','floodline-2');
  assert.match(talk('dreamer-oriel','key under the mat'),/Thursdays/);
  assert.equal(player.record.quests[dream]?.status,'completed');
  assert.equal(count('meridian-scrip'),180);
  climb('stairs','Climb down',city.id);
  use('c4-down');
  assert.deepEqual(player.position,{x:44,y:37});
  use('sp-night');
  buy('wake-strip');
  assert.equal(count('wake-strip'),1);
  use('c4-up');
  assert.deepEqual(player.position,{x:44,y:21});
});
