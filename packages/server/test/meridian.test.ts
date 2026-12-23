import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPath, innermostArea, samePoint, walkableTilesNear, type TilePoint, countItem, createDefaultDraft, GAME_CONTENT as content, STUDY_INTERACTION, tramStationFlag, usedObjectsOf } from '@containment/shared';
import { BLOCK_TWELVE_GATE, CENTRAL, EXCHANGE_SQUARE, OUTFALL_LANDING } from '../../shared/src/content/meridian/places.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

test('Unit Thirteen runs from the Rinse Row pier through Exchange Square and W1, and unlocks the inspection line', () => {
  const h = createHarness({
    content,
    prepare: () => createCharacterRecord({ ...createDefaultDraft(), name: 'Dawn Watch' }, { id: 'watch', accountId: 'keeper' }, content),
  });
  const { player, gameplay, sink } = h;
  const level = content.levels.get('stillwater')!;
  const quest = () => player.record.quests[content.newCharacter.startingQuestId!]!;
  const check = (id: string) => assert.equal(quest().stepId,id,sink.last('notice')?.text);
  const walkTo = (point: TilePoint) => {
    const {grid} = gameplay.world.levelOf(player);
    const to = walkableTilesNear(grid,point,player.position)[0]!;
    const path = findPath(grid,{from:player.position,to,maxSearchNodes:12000});
    assert.ok(path);
    for(let i=0;i<path.length;i+=10) {
      const target = path[Math.min(i+9,path.length-1)]!;
      h.send({type:'world.walk',target});
      h.ticksUntil(()=>samePoint(player.position,target));
    }
  };
  const use = (id: string, districtId?: string) => {
    const here = content.levels.get(player.levelId)!;
    const object = here.objects.find(obj => obj.objectId === id && (districtId === undefined || here.layout.districtAt(obj.position) === districtId))!;
    walkTo(object.position);
    h.interactWithObject(object.instanceId);
  };
  const talk = (id: string, option?: string) => {
    const npc=content.levels.get(player.levelId)!.npcs.find(npc => npc.npcId === id)!;
    walkTo(npc.position);
    h.talkTo(npc.instanceId);
    finishDialogue(h, text => option !== undefined && text.includes(option));
  };
  const fight = (id: string, interactionIndex = 0) => {
    const instanceId = level.creatures.find(c => c.creatureId === id)!.instanceId;
    const c = gameplay.world.levelOf(player).creatureByInstance(instanceId)!;
    const act = (index: number) => h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: index });
    walkTo(c.position);
    act(interactionIndex);
    if (interactionIndex === STUDY_INTERACTION) {
      h.ticksUntil(() => player.pendingInteraction === null && player.activity === null);
      return;
    }
    if (id === 'well-echo') {
      h.ticksUntil(() => player.heldFireOn === c.entityId);
      act(1);
    }
    h.ticksUntil(() => !c.isAlive, 500);
    // Allow the single-combat lock from this fight to clear before the next target.
    for (let t=0;t<20;t++) gameplay.tick();
  };
  const gather = (id: string, item: string, n: number) => {
    const goal = countItem(player.record.inventory, item)+n;
    use(id);
    h.ticksUntil(() => countItem(player.record.inventory,item)>=goal);
  };
  const craft = (id: string, recipeId: string) => {
    use(id);
    assert.ok(player.craftingStation, id);
    h.send({type:'crafting.make',recipeId,quantity:1});
    h.ticksUntil(() => player.activity === null);
  };

  const used = (id: string) => usedObjectsOf(player.record.flags).includes(level.objects.find(obj => obj.objectId === id)!.instanceId);
  const city = content.levels.get('floodline')!;
  const areaAt = () => innermostArea(city.areas,player.position)?.id;
  check('wake');
  assert.equal(areaAt(),'pier');
  use('ration-terminal');
  check('wake');
  talk('deckhand-dew');
  check('coat');
  talk('washer-mina','What did I say');
  check('square');
  assert.equal(countItem(player.record.inventory,'day-old-loaf'),1);
  walkTo(city.layout.toLevelPoint(CENTRAL,{x:20,y:44}));
  check('count');
  assert.equal(areaAt(),EXCHANGE_SQUARE);
  talk('counter-fenn','Which number is right');
  check('bearings');
  use('exchange-desk',CENTRAL);
  assert.ok(sink.last('market.opened'));
  use('w1-locker',CENTRAL);
  check('landing');
  use('tally');
  assert.match(sink.last('notice')?.text ?? '',/412,013/);
  talk('courier-max','take the call');
  assert.ok(!player.record.quests['the-last-passenger']);
  use('dead-phone');
  use('service-line');
  assert.equal(player.levelId,'floodline');
  assert.ok(player.record.location.position.y > 32,'shortcut is locked');
  use('ration-terminal');
  check('vale');
  talk('dr-nia');
  check('kit');
  talk('tech-bo');
  check('equip');
  h.equipItem('scrap-shock-baton');
  h.equipItem('scrap-carapace');
  gather('w1-drone','scrap-metal',2);
  gather('w1-culture','allotment-greens',2);
  gather('w1-residue','trace-dust',1);
  check('refine');
  craft('w1-furnace','refinery:scrap-plating');
  check('fabricate');
  craft('w1-press','fabricator:scrap-gauntlets');
  h.equipItem('scrap-gauntlets');
  check('synthesise');
  craft('w1-synth','synthesiser:greens-poultice');
  check('provisions');
  talk('logistics-uma','Show me');
  h.send({type:'shop.buy',itemId:'basin-eel',quantity:1});
  check('cook');
  craft('w1-oven','cooker:smoked-eel');
  check('supper');
  h.send({type:'inventory.use',slotIndex:player.record.inventory.findIndex(i=>i?.itemId==='smoked-eel')});
  check('watch');
  use('w1-orders');
  check('descend');
  use('w1-airlock');
  assert.equal(player.levelId,'stillwater',sink.last('notice')?.text);
  use('w1-seal');
  use('w1-west');
  assert.ok(!used('w1-seal') && !used('w1-west'), 'early attempts do not consume one-time actions');
  use('w1-exit');
  assert.equal(player.levelId,'floodline');
  use('w1-airlock');
  check('drone');
  fight('training-drone');
  check('brandt');
  talk('agent-sol');
  check('pistol');
  h.equipItem('scrap-coil-pistol');
  fight('echo-decoy');
  check('study');
  fight('plated-drone',STUDY_INTERACTION);
  talk('agent-sol','Here are my notes');
  check('focus');
  h.equipItem('scrap-psi-focus');
  fight('plated-drone');
  check('isolate');
  use('w1-east');
  use('w1-east');
  check('isolate');
  use('w1-west');
  assert.ok(used('w1-west') && used('w1-east'));
  use('w1-seal');
  assert.ok(!used('w1-seal'));
  check('wisp');
  fight('well-echo');
  const drop = sink.last('world.groundItemAdded')!.item;
  h.send({type:'world.pickup',groundItemId:drop.id});
  h.ticksUntil(() => quest().stepId === 'seal');
  use('w1-seal');
  assert.ok(used('w1-seal'));
  check('return');
  use('w1-exit');
  use('ration-terminal');
  check('debrief');
  talk('dr-nia');
  assert.equal(quest().status,'completed');
  assert.deepEqual(Object.values(player.record.quests).filter(({ status }) => status === 'active'),[]);
  use('service-line');
  assert.deepEqual(player.record.location.position,content.levels.get('floodline')!.layout.toLevelPoint('floodline',{x:71,y:21}));
  use('return-line');
  assert.deepEqual(player.record.location.position,city.layout.toLevelPoint('floodline',BLOCK_TWELVE_GATE));
  talk('courier-max','take the call');
  const passenger = () => player.record.quests['the-last-passenger'];
  assert.equal(passenger()?.stepId,'call');
  use('dead-phone');
  assert.equal(passenger()?.stepId,'station');
  const buySpecial = () => {
    use('fl-cup');
    assert.equal(player.shopSession?.shopId,'night-cup');
    h.send({type:'shop.buy',itemId:'bent-eel-hotpot',quantity:1});
  };
  const bowls = () => countItem(player.record.inventory,'bent-eel-hotpot');
  buySpecial();
  assert.equal(bowls(),0);
  talk('line-rae');
  assert.equal(passenger()?.stepId,'tape');
  talk('watch-jin');
  assert.equal(passenger()?.stepId,'verdict');
  talk('courier-max','Seal the tape');
  assert.equal(passenger()?.status,'completed');
  assert.ok(player.record.flags.includes('last-passenger:sealed'));
  assert.ok(!player.record.flags.includes('last-passenger:broadcast'));
  buySpecial();
  assert.equal(bowls(),1);
  talk('logistics-uma','Show me');
  assert.equal(player.shopSession?.shopId,'eel-express');
  use('ferry');
  assert.equal(player.levelId,'floodline');
  assert.deepEqual(player.position,content.levels.get('floodline')!.layout.toLevelPoint('floodline',OUTFALL_LANDING));
});

test('the Night Express takes a new recruit to the Spill and back once they have found its platform', () => {
  const home=content.tram.stations.get('floodline-station')!;
  const spill=content.tram.stations.get('spill-station')!;
  const h=createHarness({content,prepare:()=>({
    ...createCharacterRecord({...createDefaultDraft(),name:'Night Shift'},{id:'ride',accountId:'rider'},content),
    location:{levelId:home.levelId,position:home.platformPoint},
  })});
  const car=content.levels.get(home.levelId)!.objects.find(o=>o.instanceId.includes('floodline-car/2,0'))!;
  h.interactWithObject(car.instanceId);
  assert.equal(h.sink.last('tram.mapOpened')?.stationId,home.id);
  h.send({type:'tram.board',destinationStationId:spill.id});
  const undiscovered=h.player.activity;
  assert.equal(undiscovered,null);
  h.player.update({flags:[...h.player.record.flags,tramStationFlag(spill.id)]});
  for(const stop of [spill,home]) {
    h.send({type:'tram.board',destinationStationId:stop.id});
    assert.equal(h.player.activity?.kind,'tram');
    h.ticksUntil(()=>h.sink.last('tram.arrived')?.stationId===stop.id,40);
    assert.equal(h.player.levelId,stop.levelId);
    assert.deepEqual(h.player.position,stop.platformPoint);
  }
});
