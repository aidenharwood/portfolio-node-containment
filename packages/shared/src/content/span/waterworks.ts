import { SPILL_OBJECTS } from './spill.ts';
import { FLOODLINE, WORKS, ARRIVAL, HEADHOUSE, INTAKE, LOST_IN_THE_WASH, UNIT_THIRTEEN } from './meridian.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import type { CreatureDefinition } from '../../combat/creatures.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { beast } from '../catalog/creatureKit.ts';
import { active, completed } from '../catalog/dialogueKit.ts';
import type { TilePoint } from '../../world/geometry.ts';

type Piece = [WorldObjectModel, string, string, string, number?, number?];
const pieces: Piece[] = [
  ['rationScanner','ration-terminal','Block 12 · Ration scanner','MCorp Water. Look directly into the lens. The camera follows you even with the power cut.',3,3],
  ['tenement','fl-stack','Modular housing','Twelve sleep pods share a single shower. A thirteenth drain has appeared in the lift.',7,6],
  ['uplinkTower','fl-spire','MCorp relay','Public warning system. Alert history for the past six hours has been redacted.',5,5],
  ['medBay','fl-clinic','Trauma kiosk','MCorp will replace your organs on credit. The small print includes a repossession clause.',6,4],
  ['rigShop','rig-shop','Bo’s Rig Lab','An independent garage licensed for military prosthetics. Someone has painted over the MCorp logo.',6,4],
  ['eelBar','fl-eel','Eel Express','Uma’s self-service counter. The franchise number doubles as a biohazard permit.',3,2],
  ['cupBar','fl-cup','Night Cup','An automatic noodle bar. The ticket printer keeps feeding a receipt for car zero back into the slot.',3,2],
  ['boltBar','fl-bolt','Bolt Exchange','A magnetic hopper sorts scrap by weight. It has a separate price for anything that moves.',3,2],
  ['coinWash','fl-wash','Rinse Row laundry','WASH · MCorp industrial delousing. A wet coat hangs in mid-air behind the glass.',5,3],
  ['patchBooth','fl-patch','Patch Works','An automatic unpicker. The green slot takes rag bundles instead of money.',3,2],
  ['dryingRack','fl-rack','Apron rail','Each apron has a tag with a name and a decontamination date.',4,1],
  ['callBox','fl-horn','Riverbus call box','A four-track recording of the last shift before the voice locks went on.'],
  ['lintTrap','fl-lint','Overflow trap','Every lost pocket on the west bank drains here.'],
  ['magBike','fl-bike','Courier bike','A stripped induction bike. The ignition still wants a thumbprint.',2,1],
  ['signalLamp','fl-guide','Streetlight','The municipal colour code for potable water.'],
  ['doseVend','fl-vend','Dose dispenser','A sealed dose drops into the tray with a small, very human sigh.'],
  ['hotline','dead-phone','Disconnected hotline','Someone is breathing on the other end of a severed cable.'],
  ['effluent','fl-waste','Biohazard drums','MCorp Water. Keep at least five metres away from drinking water.'],
  ['isolationGate','fl-gate','Quarantine barrier','Two red bars mean a breach is in progress.',3,1],
  ['meridianSign','waypost','Transit directory','The airlock is blinking red.'],
  ['meridianPier','ferry','Riverbus to Bellwater Lock','Outer Reach service. Use the radio on Tug 41 for the return journey.',3,2],
  ['filterTower','fl-filter','Membrane filter','There is a wet handprint on the inside of the service window. The window is solid steel.',5,5],
  ['meridianWorks','w1-airlock','W1 · Stillwater Works','MCorp Water. An armed lift descends into a containment site the city map omits.',7,5],
  ['stillwaterVault','w1-seal','W1 pressure vessel','An empty glass tank. Every sound in the room arrives here a second early.',5,4],
  ['meridianValve','w1-west','West valve','Biometric lock disabled. The wheel is slick with brine.'],
  ['meridianValve','w1-east','East valve','The wheel is stamped PROPERTY OF MCORP. Fingerprints in the metal.'],
  ['stillwaterLift','w1-exit','Surface lift','Emergency return to the W1 airlock.',4,2],
  ['stillwaterPylon','w1-pylon','Pressure gauge','The needle twitches in time with your pulse.'],
  ['stillwaterRack','w1-rack','Meter bank','Twelve occupied units and thirteen active leases.'],
  ['stillwaterCase','scald-sample','Abandoned sample case','MCorp Water. For disposal downstream of Block 12.'],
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

const trade = (shopId: string): WorldObjectDefinition['interactions'][number] =>
  ({verb:'Trade', effects:[{type:'openShop',shopId}]});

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
  for (const [id, destination, position] of [['service-line','W1',HEADHOUSE],['return-line','Floodline',ARRIVAL]] as const) {
    extra.push({id,name:'Inspection line to '+destination, model:'meridianHatch',blocksMovement:true,
      furnishing:{mount:'free',homes:['street']}, examine:'A little pipe car for a single meter reader. The seat is still warm.',
      interactions:[{verb:'Ride to '+destination,conditions:[completed(UNIT_THIRTEEN)],failureText:'Locked until the Block 12 water supply has been cleared by Dr Nia.',
        effects:[{type:'teleport',districtId:FLOODLINE,position}]}]});
  }
  return [...kit,...extra,...SPILL_OBJECTS].map((obj): WorldObjectDefinition => {
    switch(obj.id) {
      case 'fl-stack': case 'fl-spire': case 'rig-shop': case 'fl-clinic': {
        const color = obj.id === 'fl-stack' ? '#ff318a' : obj.id === 'rig-shop' ? '#ff7526' : '#18faff';
        const shop = obj.id === 'rig-shop' ? 'rig-lab' : obj.id === 'fl-clinic' ? 'med-kiosk' : null;
        return {...obj,modelScale:2,light:{color,radius:7,intensity:1.2},
          interactions:[...(shop ? [trade(shop)] : []), {verb:'Read display',effects:[{type:'notify',text:obj.examine}]}]};
      }
      case 'fl-filter': return {...obj,modelScale:2,interactions:[{verb:'Check pressure',effects:[{type:'notify',text:'The gauge reads zero. Something knocks on the inside.'}]}]};
      case 'fl-guide': return {...obj,light:{color:'#24eaff',radius:4,intensity:0.85}};
      case 'fl-vend': return {...obj,interactions:[trade('dose-bank')],light:{color:'#ff2caa',radius:4,intensity:1}};
      case 'fl-eel': return {...obj,interactions:[trade('eel-express')],light:{color:'#ff4835',radius:5,intensity:1.15}};
      case 'fl-cup': return {...obj,interactions:[trade('night-cup')],light:{color:'#ff9045',radius:5,intensity:1.1}};
      case 'fl-bolt': return {...obj,interactions:[trade('bolt-exchange')],light:{color:'#26edff',radius:5,intensity:1.1}};
      case 'fl-wash': return {...obj,light:{color:'#ff438d',radius:6,intensity:1.15},
        interactions:[{verb:'Listen',effects:[{type:'notify',text:'TAP. TAP. Two sharp knocks against the glass. The coat holds its breath, waiting for an answer from the pier.'}]}]};
      case 'fl-patch': return {...obj,interactions:[trade('patch-counter')],light:{color:'#55fcb6',radius:4,intensity:1}};
      case 'fl-rack': return {...obj,interactions:[{verb:'Check tags',effects:[{type:'notify',
        text:'A note pinned to the last apron reads “Check the overflow trap at the end of the little jetty southwest of WASH. Finders keepers. — Pip”'}]}]};
      case 'fl-horn': return {...obj,light:{color:'#ffaf2a',radius:3,intensity:1.15},
        interactions:[
          {verb:'Replay',effects:[{type:'notify',text:'A deckhand answers the laundry with one long whistle. Then a click. “Voice access revoked by MCorp Water.”'}]},
          {verb:'Join in',conditions:[completed(LOST_IN_THE_WASH)],failureText:'Dew touches the lock at his throat. His sister works at WASH, west of the pier.',
            effects:[{type:'notify',text:'“Oh the tide came in and the boss fell out…” The loudspeaker answers in perfect harmony. “And we clocked him off for swimming!”'}]},
        ]};
      case 'fl-lint': return {...obj,interactions:[{verb:'Fish out',oncePerCharacter:true,
        effects:[{type:'giveItem',itemId:'rag-bundle',count:3},
          {type:'notify',text:'Three bundles of clean cloth and a tiny sock still kicking. You put the sock back. PATCH trades for rag bundles.'}],
        alreadyUsedText:'A very small foot kicks the underside of the grate.'}]};
      case 'street-stall':
      case 'market-stall': return {...obj,interactions:[trade('street-supplies')]};
      case 'food-stall':
      case 'vending-machine': return {...obj,interactions:[trade('quick-rations')]};
      case 'dead-phone': return {...obj,light:{color:'#ffc03a',radius:3,intensity:1,flicker:true},
        interactions:[{verb:'Answer',effects:[{type:'notify',text:'“Your emergency call was received tomorrow. Please remain submerged.”'}]}]};
      case 'scald-sample': return {...obj,interactions:[{verb:'Unseal',oncePerCharacter:true,
        effects:[{type:'giveItem',itemId:'smoked-eel'},{type:'notify',text:'A field ration and a transit slip. “Deliver Unit 13 to W1. Do not let it see your face.”'}],
        alreadyUsedText:'The packaging is wet on the inside.'}]};
      case 'ration-terminal': return {...obj,light:{color:'#ff1949',radius:5,intensity:1.35,flicker:true},
        interactions:[{verb:'Scan ID',effects:[{type:'notify',text:'MCORP WATER  //  BLOCK 12  //  Retinal scan accepted.'}]}]};
      case 'waypost': return {...obj,interactions:[{verb:'Read',effects:[{type:'notify',text:'West to the Spill. Block 12 · tram north, riverbus south. East bank · W1 north, outfall south.'}]}]};
      case 'w1-airlock': return {...obj,modelScale:2,light:{color:'#ff2848',radius:8,intensity:1.4},
        interactions:[{verb:'Descend into W1',effects:[{type:'teleport',districtId:WORKS,position:INTAKE}]}]};
      case 'w1-west':
      case 'w1-east': return {...obj,interactions:[{verb:'Isolate',oncePerCharacter:true,conditions:[active(UNIT_THIRTEEN,'isolate')],
        failureText:'First report to Sol in the intake and clear the two galleries.',
        alreadyUsedText:'The wheel is locked shut.',effects:[{type:'notify',text:obj.id==='w1-west'?'West feed shut. A voice asks you to leave the tap on.':'East feed shut. There is a knocking inside the pipe.'}]}]};
      case 'w1-seal': return {...obj,light:{color:'#ff174b',radius:6,intensity:1.5},
        interactions:[{verb:'Re-contain',oncePerCharacter:true,conditions:[active(UNIT_THIRTEEN,'seal')],
          failureText:'Isolate both feeds and recover a live Pipe Mimic before sealing W1.',
          alreadyUsedText:'W1 contained. A very small tide rolls up the inside of the glass.',
          effects:[{type:'notify',text:'W1 CONTAINED. Lease 13 suspended. A tenant ID slides out of the console. It has your face.'}]}]};
      case 'w1-pylon': return {...obj,light:{color:'#ff2459',radius:4,intensity:0.9,flicker:true}};
      case 'w1-strip': return {...obj,light:{color:'#33eaff',radius:3,intensity:0.62}};
      case 'w1-exit': return {...obj,interactions:[{verb:'Ascend to Floodline',effects:[{type:'teleport',districtId:FLOODLINE,position:HEADHOUSE}]}]};
      case 'ferry': return {...obj,interactions:[{verb:'Ride to Bellwater Lock',effects:[{type:'teleport',districtId:'site-kestrel',position:port}]}]};
      case 'tug-radio': return {...obj,name:'Floodline ferry radio',examine:'Call the riverbus on channel thirteen.',
        interactions:[{verb:'Ride to Floodline',effects:[{type:'teleport',districtId:FLOODLINE,position:{x:25,y:69}}]}]};
      default:return obj;
    }
  });
}

export const FLOODLINE_CREATURES = [
  beast({ id:'wire-crawler', name:'Wire Crawler', model:'scrapCrawler', level:2, wander:2,
    examine:'An autonomous recycler with a taste for live cables. The tracking label is under its tongue.',
    loot:[{itemId:'scrap-metal',count:1,chance:0.5},{itemId:'copper-wire',count:1,chance:0.2}] }),
  beast({ id:'patch-jay', name:'Patch Jay', model:'scrapMagpie', level:1, wander:2,
    examine:'A surveillance bird stitched together from courier drones. It recites addresses in its sleep.',
    loot:[{itemId:'rag-bundle',count:1,chance:0.35},{itemId:'scrap-metal',count:1,chance:0.25}] }),
];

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
  return { ...wisp, id:'well-echo', model:'redaction', name:'Pipe Mimic', designation:'W1-013',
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
