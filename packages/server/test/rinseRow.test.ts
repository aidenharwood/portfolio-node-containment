import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countItem, createDefaultDraft, findPath, GAME_CONTENT as content,
  samePoint, walkableTilesNear, type TilePoint,
} from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue, RecordingSink } from './support/testHarness.ts';

const district = content.levels.get('floodline')!;
const id = 'lost-in-the-wash';
const tutorial = content.newCharacter.startingQuestId!;
const character = (name: string) => createCharacterRecord({ ...createDefaultDraft(), name }, { id:name, accountId:name }, content);

function visit(cleared: boolean) {
  const h = createHarness({ content, prepare: () => {
    const r = character('Laundry Tester');
    return { ...r, inventory:[{itemId:'meridian-scrip',quantity:120}, ...r.inventory.slice(1)],
      quests: cleared ? {[tutorial]:{questId:tutorial, status:'completed',stepIndex:0,objectiveProgress:[]}} : r.quests };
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

test('Rinse Row is walkable during training, with a personal find and barter independent of scrip', () => {
  const {talk,use,count,buy,progress} = visit(false);
  talk('washer-mina','listen');
  assert.equal(progress(),undefined);
  assert.match(use('fl-horn',1),/lock at his throat/);
  assert.match(use('fl-rack'),/jetty/);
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

for (const first of ['fl-wash','fl-horn']) {
  test('Lost in the Wash starting at '+first+' allows a retry and unlocks a permanent trade', () => {
    const {talk,use,count,buy,progress} = visit(true);
    talk('washer-mina','listen');
    assert.equal(progress()?.stepId,'listen');
    use(first);
    use(first);
    talk('deckhand-dew','Two taps');
    assert.equal(progress()?.stepId,'listen');
    use(first==='fl-horn' ? 'fl-wash' : 'fl-horn');
    assert.equal(progress()?.stepId,'answer');
    assert.match(talk('deckhand-dew','One tap'),/buzzes/);
    assert.equal(progress()?.stepId,'answer');
    use('fl-horn');
    use('fl-wash');
    assert.match(talk('deckhand-dew','Two taps'),/Testing/);
    assert.equal(progress()?.stepId,'home');
    assert.match(talk('washer-mina'),/pockets/);
    assert.equal(progress()?.status,'completed');
    assert.match(talk('washer-mina'),/sings/);
    assert.match(talk('deckhand-dew'),/next verse/);
    assert.equal(count('rag-bundle'),4);
    assert.match(use('fl-horn',1),/swimming/);
    use('fl-patch');
    buy('night-patch');
    assert.equal(count('night-patch'),1);
    assert.equal(count('rag-bundle'),2);
    assert.equal(count('meridian-scrip'),138);
  });
}

test('residents complete every stop and come back, even past the edge of a spectator’s view', () => {
  const {h} = visit(false);
  const level = h.gameplay.world.levelOf(h.player);
  const residents = [...level.npcs.values()].filter(n => n.definition.route?.length);
  assert.equal(residents.length,4);
  for (const npc of residents) {
    for (const target of [...npc.definition.route!, npc.home]) {
      assert.ok(level.grid.isWalkable(target), npc.definition.name+' has a blocked stop');
      h.ticksUntil(()=>samePoint(npc.position,target),300);
    }
  }
});

test('a runner finishes the interrupted leg only after both players leave the conversation', () => {
  const {h} = visit(false);
  const { gameplay, player } = h;
  const pip = [...gameplay.world.levelOf(player).npcs.values()].find(n=>n.definition.id==='runner-pip')!;
  h.ticksUntil(()=>pip.path.length>0);
  const here = { levelId:district.id, position:{x:pip.position.x,y:pip.position.y-1} };
  gameplay.teleport(player,here);
  const other = gameplay.enterWorld({...character('Second Visitor'),location:here},new RecordingSink());
  const instanceId = pip.placement.instanceId;
  h.talkTo(instanceId);
  gameplay.handle(other,{type:'world.interact',targetKind:'npc',instanceId,interactionIndex:0});
  h.ticksUntil(() => other.dialogue !== null);
  const paused = pip.position;
  gameplay.leaveWorld(other);
  for (let i=0;i<45;i++) gameplay.tick();
  assert.deepEqual(pip.position,paused);
  finishDialogue(h);
  h.ticksUntil(()=>samePoint(pip.position,pip.definition.route![1]!),20);
});
