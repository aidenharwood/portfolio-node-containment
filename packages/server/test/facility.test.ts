import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARDINAL_OFFSETS, createDefaultDraft, findPath, GAME_CONTENT as content, objectFootprintTiles, tileKey, type TilePoint } from '@containment/shared';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { createHarness, finishDialogue } from './support/testHarness.ts';

const site = content.levels.get('site-09')!;
function recruit() {
  const record = createCharacterRecord({ ...createDefaultDraft(), name:'Hal Nine' }, {id:'night',accountId:'test'}, content);
  const questId = content.newCharacter.startingQuestId!;
  return createHarness({ content, prepare: () => ({
    ...record, quests:{[questId]:{questId,status:'completed',stepIndex:20,objectiveProgress:[]}},
  }) });
}
const beside = ({x,y}: TilePoint) => CARDINAL_OFFSETS.map(d => ({x:x+d.x, y:y+d.y}));

test('every Site 09 interaction, NPC and creature can be reached from intake on foot', () => {
  const {gameplay,player}=recruit();
  const grid = gameplay.world.levelOf(player).grid;
  const queue=[site.spawn];
  const seen=new Set([tileKey(site.spawn)]);
  for(const point of queue) for(const next of beside(point)) {
    if(seen.has(tileKey(next)) || !grid.isWalkable(next)) continue;
    queue.push(next);
    seen.add(tileKey(next));
  }
  for(const placed of site.objects) {
    const definition=content.worldObjects.get(placed.objectId)!;
    if(!definition.interactions.length) continue;
    assert.ok(objectFootprintTiles(definition,placed).flatMap(beside).some(p => seen.has(tileKey(p))),placed.instanceId);
  }
  for(const actor of [...site.npcs,...site.creatures]) assert.ok(seen.has(tileKey(actor.position)),actor.instanceId);
});

test('Borrowed Time can be investigated in reverse order without leaving Site 09', () => {
  const h=recruit();
  // Use short walk commands as a real client does when following a route
  // across streaming chunks. Only ask for an interaction after arrival.
  function walk(to:TilePoint) {
    const grid=h.gameplay.world.levelOf(h.player).grid;
    const path=findPath(grid,{from:h.player.position,to,arriveAdjacent:true});
    assert.ok(path);
    for(let i=0;i<path.length;i+=10) {
      const target: TilePoint=path[Math.min(i+9,path.length-1)]!;
      h.send({type:'world.walk',target});
      h.ticksUntil(()=>h.player.path.length===0);
      assert.deepEqual(h.player.position,target);
    }
  }
  const quest=()=>h.player.record.quests['s09-borrowed-time'];
  const talk=(id:string)=>{
    const npc=site.npcs.find(n=>n.npcId===id)!;
    walk(npc.position);
    h.talkTo(npc.instanceId);
    finishDialogue(h,text=>text.includes('find the witnesses'));
  };
  function use(id:string){
    const object=site.objects.find(o=>o.objectId===id)!;
    walk(object.position);
    h.interactWithObject(object.instanceId);
  }
  talk('s09-mara');
  assert.equal(quest()?.stepId,'witnesses');
  talk('s09-ada');
  use('s09-tree');
  use('s09-tree');
  assert.deepEqual(quest()?.objectiveProgress,[0,1,1]);
  use('s09-film');
  assert.equal(quest()?.stepId,'clock');
  use('s09-clock');
  talk('s09-mara');
  assert.equal(quest()?.status,'completed');
  assert.equal(h.player.levelId,site.id);
});
