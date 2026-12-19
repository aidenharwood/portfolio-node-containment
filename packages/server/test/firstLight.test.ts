import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countItem, createDefaultDraft, GAME_CONTENT as content, STUDY_INTERACTION } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

test('First Light can be played from an empty pack to the skiff and back with live server actions', () => {
  const h = createHarness({
    content,
    prepare: () => createCharacterRecord({ ...createDefaultDraft(), name: 'Dawn Watch' }, { id: 'watch', accountId: 'keeper' }, content),
  });
  const { player, gameplay, sink } = h;
  const level = content.levels.get('ember-shoal')!;
  const quest = () => player.record.quests[content.newCharacter.startingQuestId!]!;
  const check = (id: string) => assert.equal(quest().stepId,id,sink.last('notice')?.text);
  const use = (id: string) => {
    const here = content.levels.get(player.levelId)!;
    h.interactWithObject(here.objects.find(obj => obj.objectId === id)!.instanceId);
  };
  const talk = (id: string, option?: string) => {
    h.talkTo(level.npcs.find(npc => npc.npcId === id)!.instanceId);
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

  check('landing');
  use('shoal-lens');
  check('vale');
  talk('keeper-nia');
  check('whistle');
  use('shoal-beacon');
  check('kit');
  talk('rigger-bo');
  check('equip');
  h.equipItem('scrap-shock-baton');
  h.equipItem('scrap-carapace');
  check('drone');
  fight('training-drone');
  check('brandt');
  talk('diver-sol');
  check('pistol');
  h.equipItem('scrap-coil-pistol');
  fight('echo-decoy');
  check('study');
  fight('plated-drone',STUDY_INTERACTION);
  talk('diver-sol','Here are my notes');
  check('focus');
  h.equipItem('scrap-psi-focus');
  fight('plated-drone');
  check('wisp');
  fight('sim-wisp');
  const drop = sink.last('world.groundItemAdded')!.item;
  h.send({type:'world.pickup',groundItemId:drop.id});
  h.ticksUntil(() => quest().stepId === 'gather');
  gather('shoal-wreck','scrap-metal',2);
  gather('shoal-flower','allotment-greens',2);
  gather('shoal-spring','trace-dust',1);
  check('refine');
  craft('shoal-kiln','refinery:scrap-plating');
  check('fabricate');
  craft('shoal-press','fabricator:scrap-gauntlets');
  h.equipItem('scrap-gauntlets');
  check('synthesise');
  craft('shoal-still','synthesiser:greens-poultice');
  check('provisions');
  talk('netter-uma','Show me');
  h.send({type:'shop.buy',itemId:'basin-eel',quantity:1});
  check('cook');
  craft('shoal-kettle','cooker:smoked-eel');
  check('supper');
  h.send({type:'inventory.use',slotIndex:player.record.inventory.findIndex(i=>i?.itemId==='smoked-eel')});
  check('watch');
  use('shoal-chest');
  use('shoal-orders');
  check('debrief');
  talk('keeper-nia');
  assert.equal(quest().status,'completed');
  assert.equal(player.record.quests['commons-rounds']?.stepId,'mess');
  use('shoal-skiff');
  assert.equal(player.levelId,'overworld');
  use('tug-radio');
  assert.equal(player.levelId,'ember-shoal');
});
