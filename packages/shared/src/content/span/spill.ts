import { boostTicksForMinutes } from '../../character/boosts.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import { active, completed } from '../catalog/dialogueKit.ts';
import { beast } from '../catalog/creatureKit.ts';
import { CLINIC, CLINIC_DOOR, ADMISSIONS, RELAYS, LONG_BLINK, SPILL, UNIT_THIRTEEN, WAKE_SIGNAL } from './meridian.ts';
import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { gear } from '../gearItem.ts';

export const PIN = gear({
  id:'steady-pin', name:'Steady Pin', slot:'implant', icon:'implant', rarity:'standard',
  examine:'A repurposed tremor monitor. Ro shaved off the MCorp patient number.',
  visual:{primary:'#773467', secondary:'#412539', emissive:'#ff6ba3'},
  stats:{accuracy:2}, requires:{}, value:12,
});
export const LOOP = gear({
  id:'quiet-loop', name:'Quiet Loop', slot:'implant', icon:'implant', rarity:'standard',
  examine:'A copper coil behind the ear. When the voices start, it puts them on hold.',
  visual:{primary:'#357776', secondary:'#153238', emissive:'#80ffbf'},
  stats:{cognitiveWard:2}, requires:{}, value:12,
});

export const IMPLANT_RECIPES: RecipeDefinition[] = [PIN, LOOP].map(item => ({
  id:'fabricator:'+item.id, station:'fabricator', skill:'engineering', level:4,
  inputs:[{itemId:'scrap-plating',count:1}, {itemId:'copper-wire',count:2}, {itemId:'trace-dust',count:1}],
  output:{itemId:item.id,count:1}, ticks:5, experience:0.9,
}));

type Actions = WorldObjectDefinition['interactions'];
const read = (text:string):Actions => [{verb:'Read',effects:[{type:'notify',text}]}];
const trade = (shopId:string):Actions => [{verb:'Trade',effects:[{type:'openShop',shopId}]}];

function fixture(id:string, model:WorldObjectModel, name:string, examine:string,
  width:number, height:number, color:string, interactions:Actions=[]): WorldObjectDefinition {
  return {id, model, name, examine, footprint:{width,height}, blocksMovement:true, interactions,
    furnishing:{mount:'free',homes:['street']}, light:{color,radius:width>3 ? 5 : 3,intensity:0.75}};
}

export const SPILL_OBJECTS: WorldObjectDefinition[] = [
  fixture('sp-bunks','hotBunks','Hot bunks','Three shifts share each bed. There are four sets of boots outside.',6,4,'#e87031'),
  fixture('sp-cages','podCourt','Capsule court','An old tram carriage subdivided into thirty-six legal addresses.',5,3,'#bd47ff'),
  fixture('sp-marker','spillLight','Night light','Residents keep the light on for the walk home.',1,1,'#51ffac'),
  fixture('sp-routes','spillSign','Spill directory','An MCorp map corrected in permanent marker.',1,1,'#ab72ff',
    read('THE SPILL · North bridge to C4. South bridge to the Cut for implants. Trams north of Pillow Court. Both bridges run east to Floodline.')),
  fixture('sp-meter','rentClock','Rent clock','A little thermal printer bills the bunks by the minute.',1,1,'#ff8737',
    read('Bed 08 · 06:00–14:00. Bed 08 · 14:00–22:00. Bed 08 · 22:00–06:00. Bed 08 · 06:00–06:00. Occupant still inside.')),
  fixture('sp-pin','pinBooth','PIN · Ro’s optics','A surgical arm pinches a tiny pink stabiliser. The registration sticker is a bus ticket.',3,2,'#ff2b78',trade('pin-optics')),
  fixture('sp-loop','loopBooth','LOOP · Jax’s implants','The return tray is full of hearing aids and one very small ear.',3,2,'#54ffae',trade('loop-audio')),
  fixture('sp-night','nightBooth','Night dispensary','A bank of chilled drawers on the clinic supply circuit.',3,2,'#be5fff',trade('night-doses')),
  fixture('c4-clinic','sleepClinic','C4 · Sleep Clinic','MCorp Somatics buys sleep in eight-hour lots. The sign outside never blinks.',8,5,'#c873ff',[
    {verb:'Descend into C4',conditions:[completed(UNIT_THIRTEEN)],failureText:'MCorp requires W1 clearance. Finish Unit Thirteen, then talk to Nell outside.',
      effects:[{type:'teleport',districtId:CLINIC,position:ADMISSIONS}]}]),
  fixture('c4-exit','clinicLift','Emergency lift','The circuit is independent of ward power.',4,2,'#63ffd1',[
    {verb:'Return to the Spill',effects:[{type:'teleport',districtId:SPILL,position:CLINIC_DOOR}]}]),
  fixture('c4-register','wardRegister','Admissions register','A receipt for eight hours of sleep. Interest accrues by the second.',2,1,'#63ffd1',
    read('Bed 08 · MON 05:59:59. Pea strikes glass. MON 05:59:59. Pea strikes glass. Carry the last second through Pulse, Voice and Sight. Start at 1 in the west.')),
  fixture('c4-pod','wardPod','Rental pod','The mattress rises and falls under an empty sheet.',2,2,'#705ce3',
    read('MCorp Somatics · By lying down you agree that any dreams, memories or dependants found in your sleep become company property.')),
  ...RELAYS.map(({id,model,name,color,text},index)=>fixture(id,model,name,
    'A ward battery. Each carries one second of a stranger’s life.',2,2,color,[
      {verb:'Relay memory',conditions:[active(LONG_BLINK,'circuit')],failureText:'Read Nell’s file in Admissions to start the relay.',
        effects:[{type:'relaySignal',signal:WAKE_SIGNAL,stages:RELAYS.map(r=>r.name),index,seconds:45,text}]}])),
  fixture('c4-bed','loopBed','Bed 08','There is a tiny green dent in the glass.',4,3,'#ff287c',[
    {verb:'Re-contain',conditions:[active(LONG_BLINK,'seal')],oncePerCharacter:true,
      failureText:'Finish the relay and capture a live Borrowed Blink for Nell.',
      alreadyUsedText:'C4 contained. MON 06:00:01. A pea rolls under the bed.',
      effects:[{type:'notify',text:'C4 CONTAINED · 06:00:00. The pea bounces off the window. Tuesday begins.'}]}]),
  ...([['c4-down','the Cut',{x:42,y:40}],['c4-up','C4',{x:44,y:21}]] as const).map(([id,name,position])=>
    fixture(id,'clinicHatch','Maintenance lift to '+name,'A one-person lift inside a pneumatic bed-linen duct.',1,1,'#ffb62c',[
      {verb:'Ride to '+name,conditions:[completed(LONG_BLINK)],failureText:'Nell can release the lift after The Long Blink.',
        effects:[{type:'teleport',districtId:SPILL,position}]}])),
];

export const CLINIC_CREATURES = [
  beast({id:'c4-orderly',name:'Night Orderly',model:'monitor',level:3,style:'psionic',range:3,wander:2,
    examine:'An automatic nurse that diagnoses wakefulness as a fault. Its screen shows your last dream.',
    loot:[{itemId:'copper-wire',count:1,chance:0.45},{itemId:'trace-dust',count:1,chance:0.3}]}),
  beast({id:'c4-blink',name:'Borrowed Blink',model:'staticVeil',designation:'C4-008',level:3,style:'psionic',range:2,wander:2,
    examine:'A second of lost time, caught between two eyelids. You can still hear someone knocking.',
    loot:[{itemId:'trace-dust',count:1,chance:0.5}],
    containment:{containmentClass:'safe',requiredLevel:1,procedures:'Interrupt its loop. Weaken a Blink, contain it alive and seal the borrowed second at Bed 08.',
      loot:[{itemId:'trace-dust',count:2,chance:1}]}}),
];

export const WAKE_STRIP: ItemDefinition = {
  id:'wake-strip',name:'Wake Strip',icon:'sheet',iconColors:['#85fcd2','#9d60ff'],rarity:'standard',
  category:'consumable',maxStack:1,value:14,examine:'A little dissolving film. The label guarantees one Tuesday per week.',
  consumable:{kind:'medicine',verb:'Apply',heal:4,boost:{stats:{cognitiveWard:3},durationTicks:boostTicksForMinutes(3)}},
};
export const WAKE_RECIPE: RecipeDefinition = {
  id:'synthesiser:wake-strip',station:'synthesiser',skill:'biochemistry',level:6,
  inputs:[{itemId:'rag-bundle',count:1},{itemId:'hand-leaf-cutting',count:1},{itemId:'trace-dust',count:2}],
  output:{itemId:WAKE_STRIP.id,count:1},ticks:5,experience:1.2,
};
