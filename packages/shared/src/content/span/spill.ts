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
  fixture('c4-clinic','sleepClinic','C4 · Sleep Clinic','MCorp Somatics buys sleep in eight-hour lots. The sign outside never blinks.',8,5,'#c873ff',
    read('C4 · Admissions suspended. Nell is waiting outside for the night shift.')),
];
