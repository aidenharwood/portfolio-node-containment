import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countItem, createDefaultDraft, GAME_CONTENT as content, STUDY_INTERACTION, usedObjectsOf } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

test('Second Skin can be played from an empty pack to the surface lift and back with live server actions', () => {
  const h = createHarness({
    content,
    prepare: () => createCharacterRecord({ ...createDefaultDraft(), name: 'Dawn Watch' }, { id: 'watch', accountId: 'keeper' }, content),
  });
  const { player, gameplay, sink } = h;
  const level = content.levels.get('site-09')!;
  const quest = () => player.record.quests[content.newCharacter.startingQuestId!]!;
  const check = (id: string) => assert.equal(quest().stepId,id,sink.last('notice')?.text);
  const use = (id: string) => {
    const here = content.levels.get(player.levelId)!;
    h.interactWithObject(here.objects.find(obj => obj.objectId === id)!.instanceId);
  };
  const talk = (id: string, option?: string) => {
    h.talkTo(content.levels.get(player.levelId)!.npcs.find(npc => npc.npcId === id)!.instanceId);
    finishDialogue(h, text => option !== undefined && text.includes(option));
  };
  const fight = (id: string, interactionIndex = 0) => {
    const instanceId = level.creatures.find(c => c.creatureId === id)!.instanceId;
    const c = gameplay.world.levelOf(player).creatureByInstance(instanceId)!;
    const act = (index: number) => h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: index });
    act(interactionIndex);
    if (interactionIndex === STUDY_INTERACTION) {
      h.ticksUntil(() => player.pendingInteraction === null && player.activity === null);
      return;
    }
    if (id === 'sim-wisp') {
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
  use('s09-vault');
  assert.equal(used('s09-vault'), false, 'An early attempt must not consume the lockdown');
  check('landing');
  use('s09-reader');
  assert.ok(used('s09-reader'));
  check('vale');
  talk('dr-nia');
  check('whistle');
  use('s09-vault');
  assert.ok(used('s09-vault'));
  check('kit');
  talk('tech-bo');
  check('equip');
  h.equipItem('scrap-shock-baton');
  h.equipItem('scrap-carapace');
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
  check('wisp');
  fight('sim-wisp');
  const drop = sink.last('world.groundItemAdded')!.item;
  h.send({type:'world.pickup',groundItemId:drop.id});
  h.ticksUntil(() => quest().stepId === 'gather');
  gather('s09-drone','scrap-metal',2);
  gather('s09-culture','allotment-greens',2);
  gather('s09-residue','trace-dust',1);
  check('refine');
  craft('s09-furnace','refinery:scrap-plating');
  check('fabricate');
  craft('s09-press','fabricator:scrap-gauntlets');
  h.equipItem('scrap-gauntlets');
  check('synthesise');
  craft('s09-synth','synthesiser:greens-poultice');
  check('provisions');
  talk('logistics-uma','Show me');
  h.send({type:'shop.buy',itemId:'basin-eel',quantity:1});
  check('cook');
  craft('s09-oven','cooker:smoked-eel');
  check('supper');
  h.send({type:'inventory.use',slotIndex:player.record.inventory.findIndex(i=>i?.itemId==='smoked-eel')});
  check('watch');
  use('s09-locker');
  use('s09-orders');
  check('debrief');
  talk('dr-nia');
  assert.equal(quest().status,'completed');
  assert.equal(player.record.quests['commons-rounds']?.stepId,'central');
  use('s09-lift');
  assert.equal(player.levelId,'calder');
  talk('calder-rae');
  assert.equal(player.record.quests['commons-rounds']?.stepId,'mess');
  use('calder-harbour');
  assert.equal(player.levelId,'overworld');
  use('tug-radio');
  assert.equal(player.levelId,'site-09');
});
