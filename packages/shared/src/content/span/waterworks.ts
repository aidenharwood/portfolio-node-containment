import { GREENWAY, WORKS, WELL, HEADHOUSE, INTAKE, STROKE } from './meridian.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import type { CreatureDefinition } from '../../combat/creatures.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { active, completed } from '../catalog/dialogueKit.ts';
import type { TilePoint } from '../../world/geometry.ts';

type Piece = [WorldObjectModel, string, string, string, number?, number?];
const pieces: Piece[] = [
  ['bellWell','well-bell','Alderwick well','A brass bell on the village water meter. Twelve names scratched into the rim. A fresh space for one more.',3,3],
  ['meridianHouse','croft','Orchard cottage','A paper eviction notice. The apple tree has signed for it.',5,4],
  ['meridianInn','inn','The Tin Trout','A free house. MCorp charges rent on the sign.',5,4],
  ['meridianForge','forge','Bo’s workshop','The chimney smokes in a different colour for each metal.',5,4],
  ['meridianMarket','awning','Uma’s kitchen','No credit. No substitutions. No questions about the eels.',3,2],
  ['meridianMill','mill','The barley mill','The village sells its electricity to MCorp and buys it back at twice the price.',5,5],
  ['meridianSign','waypost','Parish waypost','The arrow to the ferry has been replaced with a wooden spoon.'],
  ['meridianPier','ferry','Ferry to Bellwater Lock','A signal lamp for the Outer Reach ferry. Use the radio on Tug 41 for the return journey.',3,2],
  ['meridianWorks','pump-house','W1 · Stillwater Works','MCorp municipal pumping station. The foundations hum like a struck glass.',7,5],
  ['stillwaterVault','w1-seal','W1 pressure vessel','An empty glass tank. Every sound in the room arrives here a second early.',5,4],
  ['meridianValve','w1-west','West valve','Stamped with the crest of Alderwick. The wheel is slick with brine.'],
  ['meridianValve','w1-east','East valve','The wheel is stamped PROPERTY OF MCORP. Underneath, the crest of Alderwick.'],
  ['stillwaterLift','w1-exit','Surface lift','Emergency return to the headworks.',4,2],
  ['stillwaterPylon','w1-pylon','Pressure gauge','The needle twitches in time with the village bell.'],
  ['stillwaterRack','w1-rack','Meter bank','Twelve occupied houses and thirteen bills.'],
  ['broadleafTree','alder','River alder','There is a little brass meter halfway up the trunk. Even the trees pay for water here.'],
  ['windbentPine','fir','Salt pine','A line of salt on the bark. The sea must have been much higher once.'],
  ['orchardTree','salt-apple','Salt apple tree','Bright red fruit with a hint of the sea. Something rattles inside one of them.'],
  ['stillwaterCase','scald-sample','Abandoned sample case','MCorp Water. For disposal downstream of the parish boundary.'],
  ['stillwaterCase','w1-case','Water sample','The label says tap water. There is a tiny tide going in and out.'],
  ['stillwaterStrip','w1-strip','Path light','A strip of light on the lip of the reservoir.'],
];
const fittings: [WorldObjectModel, string, string, string, string][] = [
  ['stillwaterPress','press','Fabricator','A servo press extrudes field equipment from reclaimed plating.','ward-fabricator'],
  ['stillwaterFurnace','furnace','Refinery','An induction coil inside a ceramic blast shield.','ward-refinery'],
  ['stillwaterSynth','synth','Synthesiser','A sterile mixing chamber with a single-use hypodermic feed.','ward-synthesiser'],
  ['stillwaterOven','oven','Field cooker','A compact flash smoker in a shielded housing.','ward-cooker'],
  ['stillwaterLocker','locker','Storage locker','Your credentials work at every MCorp locker.','storage-locker'],
  ['stillwaterOrders','orders','Contract terminal','Incident reports and open bounties from the surface.','contract-board'],
  ['stillwaterCulture','culture','Hydroponic tray','A ration crop grown under ultraviolet lamps.','allotment-bed'],
  ['stillwaterResidue','residue','Trace leak','Dust curls up out of the breach in the floor.','faint-trace'],
  ['stillwaterDrone','drone','Wrecked drone','A maintenance unit crushed from the inside. Salvageable.','scrap-pile'],
];

export function meridianKit(kit: readonly WorldObjectDefinition[], port: TilePoint): WorldObjectDefinition[] {
  const extra = pieces.map(([model,id,name,examine,width=1,height=1]): WorldObjectDefinition => ({
    id, model, name, examine, blocksMovement:true, footprint:{width,height},
    interactions:[], furnishing:{ mount:'free', homes:['street'] },
  }));
  for (const [model,key,name,examine,source] of fittings) {
    const definition = kit.find(obj => obj.id === source);
    if (!definition) throw new Error('Unknown workstation ' + source);
    extra.push({id:'w1-'+key, model, name, examine, blocksMovement:true, interactions:definition.interactions, furnishing:{mount:'free',homes:['street']}});
  }
  for (const [id, destination, position] of [['well-line','W1',HEADHOUSE],['return-line','Alderwick',WELL]] as const) {
    extra.push({id,name:'Inspection line to '+destination, model:'meridianHatch',blocksMovement:true,
      furnishing:{mount:'free',homes:['street']}, examine:'A little pipe car for a single meter reader. The seat is still warm.',
      interactions:[{verb:'Ride to '+destination,conditions:[completed(STROKE)],failureText:'Locked until the village water supply has been cleared by Dr Nia.',
        effects:[{type:'teleport',districtId:GREENWAY,position}]}]});
  }
  return [...kit,...extra].map((obj): WorldObjectDefinition => {
    switch(obj.id) {
      case 'alder': case 'fir': return {...obj,modelScale:3};
      case 'salt-apple': return {...obj,modelScale:2.6,interactions:[{verb:'Shake',oncePerCharacter:true,
        effects:[{type:'giveItem',itemId:'meridian-scrip',count:1},{type:'notify',text:'A coin drops out of the apple. The old saying turns out to be wrong.'}],
        alreadyUsedText:'The remaining apples sound full of water.'}]};
      case 'scald-sample': return {...obj,interactions:[{verb:'Unseal',oncePerCharacter:true,
        effects:[{type:'giveItem',itemId:'smoked-eel'},{type:'notify',text:'A field lunch and a drowned invoice. “One residence, beneath the village. Occupant to be confirmed.”'}],
        alreadyUsedText:'Nothing left but a few damp crumbs.'}]};
      case 'well-bell': return {...obj,interactions:[{verb:'Ring',effects:[{type:'notify',text:'Twelve clear notes ring out across the green.'}]}]};
      case 'waypost': return {...obj,interactions:[{verb:'Read',effects:[{type:'notify',text:'Alderwick on the west bank. W1 on the northeast ridge. Ferry south of the well.'}]}]};
      case 'pump-house': return {...obj,light:{color:'#36ebef',radius:5,intensity:1},
        interactions:[{verb:'Descend into W1',effects:[{type:'teleport',districtId:WORKS,position:INTAKE}]}]};
      case 'w1-west':
      case 'w1-east': return {...obj,interactions:[{verb:'Isolate',oncePerCharacter:true,conditions:[active(STROKE,'isolate')],
        failureText:'First report to Sol in the intake and clear the two galleries.',
        alreadyUsedText:'The wheel is locked shut.',effects:[{type:'notify',text:obj.id==='w1-west'?'West feed shut. A voice asks you to leave the tap on.':'East feed shut. There is a knocking inside the pipe.'}]}]};
      case 'w1-seal': return {...obj,light:{color:'#ff174b',radius:6,intensity:1.5},
        interactions:[{verb:'Re-contain',oncePerCharacter:true,conditions:[active(STROKE,'seal')],
          failureText:'Isolate both feeds and recover a live Bell Echo before sealing W1.',
          alreadyUsedText:'W1 contained. A very small tide rolls up the inside of the glass.',
          effects:[{type:'notify',text:'W1 CONTAINED. The thirteenth meter stops. A brass nameplate falls out of the slot. It bears your name.'}]}]};
      case 'w1-pylon': return {...obj,light:{color:'#ff2459',radius:4,intensity:0.9,flicker:true}};
      case 'w1-strip': return {...obj,light:{color:'#33eaff',radius:3,intensity:0.62}};
      case 'w1-exit': return {...obj,interactions:[{verb:'Ascend to Alderwick',effects:[{type:'teleport',districtId:GREENWAY,position:HEADHOUSE}]}]};
      case 'ferry': return {...obj,interactions:[{verb:'Sail to Bellwater Lock',effects:[{type:'teleport',districtId:'site-kestrel',position:port}]}]};
      case 'tug-radio': return {...obj,name:'Alderwick ferry radio',examine:'Call the ferryman on channel thirteen.',
        interactions:[{verb:'Sail to Alderwick',effects:[{type:'teleport',districtId:GREENWAY,position:{x:25,y:69}}]}]};
      default:return obj;
    }
  });
}

// Stable creature IDs retain study records, drops and combat tuning.
export function breachLife(c: CreatureDefinition): CreatureDefinition {
  switch (c.id) {
    case 'training-drone': return { ...c, model: 'needleTurret', name: 'Needle Turret', examine: 'Autonomous perimeter gun. Its optics cannot track a target at arm’s length.' };
    case 'echo-decoy': return { ...c, model: 'staticVeil', name: 'Static Veil', examine: 'A face in the noise between two security feeds. A coil dart interrupts the signal.' };
    case 'plated-drone': return { ...c, model: 'riotFrame', name: 'Riot Frame', examine: 'A powered restraint suit with no operator. A psi focus can reach the nervous tissue inside.' };
    default: return c;
  }
}

export function wellEcho(wisp: CreatureDefinition): CreatureDefinition {
  return { ...wisp, id:'well-echo', model:'redaction', name:'Bell Echo', designation:'W1-013',
    examine:'An eye at the centre of a standing wave. Your reflection blinks when it does.',
    containment: { ...wisp.containment!, procedures:'Isolate both feeds. Weaken the echo, catch it alive and seal its resonance in the wet well.' } };
}

const siteIssue: Readonly<Record<string,string>> = {
  'scrap-shock-baton': 'An insulated stun rod with twin capacitor rails. MCorp issue.',
  'scrap-coil-pistol': 'Three induction rings accelerate a tungsten dart through the muzzle.',
  'scrap-psi-focus': 'A neural loop housing an isolated fragment of anomalous tissue.',
  'scrap-carapace': 'Segmented trauma plates with a live biometric display over the sternum.',
  'scrap-gauntlets': 'Shielded gloves with a hard disconnect for the neural bus.',
};

export function siteGear(item: ItemDefinition): ItemDefinition {
  const examine = siteIssue[item.id];
  if (!examine || !item.equipment) return item;
  const primary = '#394764', secondary = '#131c30';
  const visual = { ...item.equipment.visual, primary, secondary, emissive: '#46e7ff', siteIssue: true };
  return { ...item, examine, iconColors: [primary,secondary], equipment: { ...item.equipment, visual } };
}
