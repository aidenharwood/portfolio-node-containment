import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPath, samePoint, walkableTilesNear, type TilePoint, countItem, createDefaultDraft, GAME_CONTENT as content, STUDY_INTERACTION, usedObjectsOf } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

test('The Thirteenth Stroke runs from an empty pack through W1 and unlocks the inspection line', () => {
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
  const use = (id: string) => {
    const here = content.levels.get(player.levelId)!;
    const object = here.objects.find(obj => obj.objectId === id)!;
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
  check('landing');
  use('well-line');
  assert.equal(player.levelId,'alderwick');
  assert.ok(player.record.location.position.y > 32,'shortcut is locked');
  use('well-bell');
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
  use('w1-locker');
  use('w1-orders');
  check('descend');
  use('pump-house');
  assert.equal(player.levelId,'stillwater',sink.last('notice')?.text);
  use('w1-seal');
  use('w1-west');
  assert.ok(!used('w1-seal') && !used('w1-west'), 'early attempts do not consume one-time actions');
  use('w1-exit');
  assert.equal(player.levelId,'alderwick');
  use('pump-house');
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
  use('well-bell');
  check('debrief');
  talk('dr-nia');
  assert.equal(quest().status,'completed');
  assert.equal(player.record.quests['commons-rounds']?.stepId,'central');
  use('well-line');
  assert.deepEqual(player.record.location.position,{x:71,y:21});
  use('return-line');
  assert.deepEqual(player.record.location.position,{x:26,y:44});
  use('ferry');
  assert.equal(player.record.quests['commons-rounds']?.stepId,'mess');
  assert.equal(player.levelId,'overworld');
  use('tug-radio');
  assert.equal(player.levelId,'alderwick');
});
