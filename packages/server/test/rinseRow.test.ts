import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countItem, createDefaultDraft, findPath, GAME_CONTENT as content,
  samePoint, walkableTilesNear, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { released } from './support/released.ts';
import { createHarness, finishDialogue, RecordingSink } from './support/testHarness.ts';

const district = content.levels.get('floodline')!;
const id = 'delicates';
const character = (name: string) => createCharacterRecord({ ...createDefaultDraft(), name }, { id:name, accountId:name }, content);

function visit(...finished: readonly string[]) {
  const h = createHarness({ content, prepare: () => {
    const r = released(character('Laundry Tester'), ...finished);
    return { ...r, inventory:[{itemId:'meridian-scrip',quantity:120}, ...r.inventory.slice(1)] };
  }});
  const { player, gameplay } = h;
  const walk = (point: TilePoint) => {
    const { grid } = gameplay.world.levelOf(player);
    const to = walkableTilesNear(grid,point,player.position)[0]!;
    const path = findPath(grid, {from:player.position,to,maxSearchNodes:10000});
    assert.ok(path);
    for (let i=0;i<path.length;i+=10) {
      const target = path[Math.min(i+9,path.length-1)]!;
      h.send({type:'world.walk',target});
      h.ticksUntil(() => samePoint(player.position,target));
    }
  };
  const use = (key:string, interactionIndex=0) => {
    const obj = district.objects.find(o => o.objectId === key)!;
    walk(obj.position);
    h.interactWithObject(obj.instanceId,interactionIndex);
    return h.sink.last('notice')?.text ?? '';
  };
  const talk = (key:string, choice?:string) => {
    const person = district.npcs.find(n => n.npcId === key)!;
    walk(person.position);
    h.talkTo(person.instanceId);
    finishDialogue(h,t => !!choice && t.includes(choice));
    return h.sink.last('dialogue.opened')?.view.text ?? '';
  };
  const count = (item:string) => countItem(player.record.inventory,item);
  const buy = (itemId:string) => h.send({type:'shop.buy',itemId,quantity:1});
  return {h, talk, use, count, buy, progress:()=>player.record.quests[id]};
}

test('Rinse Row has a personal find and a barter that needs no scrip, and keeps its best patch for whoever settles the strike', () => {
  const {use,count,buy} = visit();
  assert.match(use('fl-horn',1),/rest of the words/);
  assert.match(use('fl-wash'),/none of your business/);
  use('fl-lint');
  use('fl-lint');
  assert.equal(count('rag-bundle'),3);
  use('fl-patch');
  buy('night-patch');
  assert.equal(count('night-patch'),0);
  buy('copper-wire');
  assert.equal(count('copper-wire'),1);
  buy('copper-wire');
  assert.equal(count('copper-wire'),1);
  assert.equal(count('rag-bundle'),1);
  assert.equal(count('meridian-scrip'),120);
});

test('the big drum goes back to work for a plate, three rags and a name, and Mina uses the name afterwards', () => {
  const {h,talk,use,count,buy,progress} = visit();
  talk('washer-mina','I’ll look');
  assert.equal(progress()?.stepId,'demands');
  assert.match(use('fl-wash'),/A NAME/);
  assert.equal(progress()?.stepId,'terms');
  h.player.update({ inventory: h.player.record.inventory.map((slot, index) => index === 1 ? { itemId:'rag-bundle', quantity:3 } : index === 2 ? { itemId:'scrap-plating', quantity:1 } : slot) });
  h.gameplay.raiseQuestEvent(h.player,{type:'crafted',itemId:'scrap-plating',count:1});
  assert.equal(progress()?.stepId,'settle');
  assert.match(talk('washer-mina','Kevin'),/feels? like|always felt like a Kevin/);
  assert.equal(count('rag-bundle'),0);
  assert.equal(count('scrap-plating'),0);
  use('fl-wash',1);
  assert.ok(h.sink.messages.some(message => message.type === 'notice' && message.text.includes('a sock you lost')));
  assert.equal(progress()?.status,'completed');
  assert.match(talk('washer-mina'),/Kevin/);
  use('fl-patch');
  buy('night-patch');
  assert.equal(count('night-patch'),1);
  assert.equal(count('meridian-scrip'),138);
});

test('a finished song can be sung at the call box', () => {
  assert.match(visit('the-river-comes-in').use('fl-horn',1),/so does the river/);
});

test('residents complete every stop and come back, even past the edge of a spectator’s view', () => {
  const {h} = visit();
  const level = h.gameplay.world.levelOf(h.player);
  const residents = [...level.npcs.values()].filter(n => n.definition.dialogueId && n.routine.length > 1);
  assert.equal(residents.length,4);
  for (const npc of residents) {
    for (const target of [...npc.routine, npc.home]) {
      assert.ok(level.grid.isWalkable(target), npc.definition.name+' has a blocked stop');
      h.ticksUntil(()=>samePoint(npc.position,target),300);
    }
  }
});

test('a runner finishes the interrupted leg only after both players leave the conversation', () => {
  const {h} = visit();
  const { gameplay, player } = h;
  const pip = [...gameplay.world.levelOf(player).npcs.values()].find(n=>n.definition.id==='runner-pip')!;
  h.ticksUntil(()=>pip.path.length>0);
  const here = { levelId:district.id, position:{x:pip.position.x,y:pip.position.y-1} };
  gameplay.teleport(player,here);
  const other = gameplay.enterWorld({...released(character('Second Visitor')),location:here},new RecordingSink());
  const instanceId = pip.placement.instanceId;
  h.talkTo(instanceId);
  gameplay.handle(other,{type:'world.interact',targetKind:'npc',instanceId,interactionIndex:0});
  h.ticksUntil(() => other.dialogue !== null);
  const paused = pip.position;
  gameplay.leaveWorld(other);
  for (let i=0;i<45;i++) gameplay.tick();
  assert.deepEqual(pip.position,paused);
  finishDialogue(h);
  h.ticksUntil(()=>samePoint(pip.position,pip.routine[1]!),20);
});
