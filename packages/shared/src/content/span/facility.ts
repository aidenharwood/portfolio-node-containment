import { beast } from '../catalog/creatureKit.ts';
import type { DialogueDefinition } from '../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../quests/questDefinition.ts';
import type { NpcDefinition, WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { active, bye, questTalk, shop } from '../catalog/dialogueKit.ts';
import { questPay } from '../catalog/questPay.ts';
import { endOrContain, fateOf, paid, scrip } from './quests/questKit.ts';
import { TUTORIAL_QUEST_ID } from './quests/intake.ts';

const deadAir = 's09-dead-air';
const monitor = fateOf('s09:monitor', deadAir, 's09-monitor');
const servicePass = 's09:rode-freight';

type Fixture = Pick<WorldObjectDefinition, 'interactions' | 'light'>;
const inspect = (verb:string, text:string): Fixture => ({
  interactions: [{ verb, effects:[{ type:'notify', text }] }],
});
function fixture(key:string, model:WorldObjectModel, name:string, examine:string, width:number, height:number,
  action:Fixture, color?:string): WorldObjectDefinition {
  return {
    id:'s09-'+key, model, name, examine, blocksMovement:true, footprint:{width,height},
    furnishing:{mount:'free',homes:['street']}, ...action,
    ...(color ? { light:{ color, radius:width+2, intensity:1.1 } } : {}),
  };
}
export const FACILITY_OBJECTS: WorldObjectDefinition[] = [
  fixture('film','site09Film','Negative archive','A vault of analogue film. Entire careers fit on one spool.',5,2,
    inspect('Develop','FRAME 03:14. A woman in a yellow coat leads twelve children out of Cryonics. Each child is wearing your wristband.'),'#ff477b'),
  fixture('index','site09Desk','Records index','An optical catalogue with a permanent thumbprint on the lens.',2,1,
    inspect('Search','The children have one file between them. Under date of birth, someone has put “pending”.')),
  fixture('desk','site09Desk','Shift console','There is coffee in the cup. The screen has been idle for two years.',2,1,
    inspect('Read log','Night order 12. If you hear the school bell, count the people in the room. Count again with your eyes closed.')),
  fixture('tape','site09Tape','Splice table','Needles lift thin threads of memory off a reel.',1,1,
    inspect('Play','An adult whispers “one more time”. Twelve voices count backwards from ten. The tape stops at two.')),
  fixture('cache','site09Cache','Dead drop','Someone has filed off the serial number. A payment is still inside.',1,1,
    {interactions:[{verb:'Collect', oncePerCharacter:true, alreadyUsedText:'The compartment is empty.',
      effects:[{type:'giveItem',itemId:'meridian-scrip',count:25},{type:'notify',text:'You pocket 25 scrip. A child has drawn a clock inside the lid.'}]}]}),
  fixture('beacon','site09Sign','Site directory','A glowing floor plan of the Human Continuity Division.',1,1,
    inspect('Directions','Records lies north of intake. Follow the violet lights east for the Concourse and green for Botany. Cryonics links Isolation to the Pumps. The Reactor and Broadcast are on the south loop.')),
  fixture('clock','site09Clock','Shift clock','The hand moves. The time on the display never changes.',5,3,
    inspect('Synchronise','03:14. Twelve time cards slide out. Every one has your signature in a different hand.'),'#b657ff'),
  fixture('market','site09Market','Staff commissary','Buy and sell supplies on the night shift.',3,2,
    {interactions:[{verb:'Trade',effects:[{type:'openShop',shopId:'kestrel-stores'}]}]},'#ff45ae'),
  fixture('pickup','site09Pickup','Dispensary','Emergency medical supplies delivered by pneumatic tube.',1,1,
    {interactions:[{verb:'Buy medicine',effects:[{type:'openShop',shopId:'kestrel-clinic'}]}]}),
  fixture('tree','site09Tree','Specimen 09-B','A branching lattice of living nerve tissue in a bath of synthetic lymph.',5,5,
    inspect('Listen','The branches tap a rhythm on the glass. Twelve taps, then the exact pattern of your heartbeat.'),'#27ffc2'),
  fixture('bud','site09Bud','Satellite growth','The tips turn towards you when you stop breathing.',1,1,{interactions:[]}),
  fixture('cradle','site09Cradle','Resuscitation cradle','Clean needles. A warm blanket. No mirrors.',4,3,
    {interactions:[{verb:'Recover',effects:[{type:'restoreIntegrity'},{type:'notify',text:'Integrity restored. The cradle recognises you as a returning patient.'}]}]},'#34e5ff'),
  fixture('pod','site09Pod','Stasis cabinet','A row of tiny handprints on the inside of the lid.',2,2,
    inspect('Check vitals','An empty bed. An active pulse. Someone has drawn a schoolhouse on the readout.')),
  fixture('fan','site09Fan','Pressure regulator','A ten-blade impeller and a guard with teeth marks.',3,2,
    inspect('Check pressure','The gauge rises and falls like a lung. Every seven seconds, something downstream exhales.')),
  fixture('core','site09Core','Reactor 03','The site draws its power from the same second over and over.',5,5,
    inspect('Read output','The counter rolls from 03:14:59 to 03:14:00. This minute has powered the site for two years.'),'#ff731c'),
  fixture('array','site09Array','Emergency transmitter','A wall of eyes. All tuned to the same classroom.',7,3,
    {interactions:[{
      verb:'Cut transmission', conditions:[active(deadAir,'cut')], oncePerCharacter:true,
      failureText:'Twelve children turn to face you. The cutoff needs an override from Ivo in Cryonics.',
      alreadyUsedText:'Only static. The bell has stopped ringing.',
      effects:[{type:'notify',text:'The children walk out of the picture. The clock in the empty room turns to 03:15.'}],
    }]},'#ff2445'),
  fixture('north-car','site09Southbound','Freight shuttle to Broadcast','A service car tethered to the signal conduit.',4,2,
    {interactions:[{verb:'Ride to Broadcast',conditions:[{type:'hasFlag',flag:servicePass}],
      failureText:'Unregistered badge. Ride back from the south end of Broadcast to unlock this line.',
      effects:[{type:'teleport',districtId:'site-09',position:{x:74,y:84}}]}]},'#9972ff'),
  fixture('south-car','site09Northbound','Freight shuttle to Concourse','Press your badge against the gate to register it for return trips.',4,2,
    {interactions:[{verb:'Ride to Concourse',effects:[{type:'setFlag',flag:servicePass},
      {type:'teleport',districtId:'site-09',position:{x:79,y:24}},
      {type:'notify',text:'Badge accepted. You can now travel both ways on the freight line.'}]}]},'#9972ff'),
];

function staff(key:string,name:string,title:string,uniform:NpcDefinition['appearance']['uniform'],skinTone:string,hairColor:string,
  hairStyle:NpcDefinition['appearance']['hairStyle'],physique:'male'|'female',examine:string,shopId?:string): NpcDefinition {
  const id='s09-'+key;
  return { id,name,title,examine,dialogueId:id,gear:[],wanderRadius:0,...(shopId ? {shopId}:{}),
    appearance:{physique,bodyType:'average',height:1,skinTone,hairStyle,hairColor,eyeColor:'#453529',faceMark:'none',augment:'neuralPort',uniform} };
}

export const FACILITY_STAFF = [
  staff('mara','Inspector Mara','Internal affairs','siteTactical','#be7651','#fb595e','undercut','female','Her watch has twelve second hands.'),
  staff('ori','Ori','Film conservator','records','#6c3823','#faf2ed','bun','male','His gloves are thin enough to feel a splice.'),
  staff('lev','Lev','Night dispatcher','siteSupply','#e7b18a','#ab70ff','crop','male','Keeps a spare chair at the time clock.'),
  staff('fern','Dr Sen','Neural horticulture','siteLead','#774332','#1ad3a6','braids','female','The root samples on her belt reach towards each other.'),
  staff('ada','Nurse Ada','Recovery team','clinic','#dfa886','#2d496f','long','female','Her yellow coat hangs behind the empty beds.','kestrel-clinic'),
  staff('ivo','Ivo','Reactor services','siteEngineer','#a46d4f','#ffc656','buzz','male','A smear of graphite hides the ID on his collar.','kestrel-parts'),
];

const shift = 's09-borrowed-time';
const requires = [TUTORIAL_QUEST_ID];
export const FACILITY_QUESTS: QuestDefinition[] = [{
  id:shift, name:'Borrowed Time', category:'side', offeredBy:'s09-mara', offerRequires:requires, recommendedLevel:2,
  summary:'Twelve children clocked in under your name at 03:14. Follow the paper trail through Site 09.',
  steps:[
    { id:'witnesses', journal:'Find three independent records of the missing minute. Any order will do.',
      fieldNote:'Head north to Records, east through the Concourse to Botany, or east from Isolation to Cryonics.',
      objectives:[
        { type:'interactWith', objectId:'s09-film', label:'Develop the film in Records' },
        { type:'interactWith', objectId:'s09-tree', label:'Listen to Specimen 09-B in Botany' },
        { type:'talkTo', npcId:'s09-ada', label:'Question Ada in Cryonics' },
      ] },
    { id:'clock', journal:'Synchronise your wristband with the shift clock in the Concourse.',
      objectives:[{ type:'interactWith',objectId:'s09-clock',label:'Synchronise the shift clock' }] },
    { id:'report', journal:'Tell Mara at the east end of intake who took the children.',
      objectives:[{ type:'talkTo',npcId:'s09-mara',label:'Report to Mara by the armoury' }] },
  ],
  ...paid([scrip(45),questPay('research',2,2)]),
},{
  id:deadAir, name:'Dead Air', category:'side', offeredBy:'s09-ivo', offerRequires:requires, recommendedLevel:6,
  summary:'A school bell rings in the sealed wards every sixty seconds. Ivo needs the transmitter taken off the air.',
  steps:[
    {id:'power', journal:'Break the feedback loop. Clear a Strainer at the Pumps, disperse a Cinder and check Reactor 03.',
      fieldNote:'Take the east bridge from Cryonics for the Pumps. The Reactor is south of Isolation. Bring food and a coil pistol.',
      objectives:[
        {type:'defeat',creatureId:'s09-strainer',count:1,label:'Disable a Strainer'},
        {type:'defeat',creatureId:'s09-cinder',count:1,label:'Disperse a Cinder'},
        {type:'interactWith',objectId:'s09-core',label:'Read Reactor 03'},
      ]},
    {id:'hall',journal:'Go to Broadcast and silence a Hall Monitor. Capture it at Containment 7, or destroy it.',
      fieldNote:'The monitors are weak to ranged attacks. If you want a live capture, stop firing when the screen flickers.',
      ...endOrContain(monitor,'Destroy a Hall Monitor','Contain a Hall Monitor')},
    {id:'cut',journal:'Cut the feed on the wall of eyes at the north end of Broadcast.',
      objectives:[{type:'interactWith',objectId:'s09-array',label:'Cut the transmission'}]},
    {id:'report',journal:'Report to Ivo in southern Cryonics.',
      fieldNote:'Ride the shuttle at the south end of Broadcast to register your badge for future trips. Then go south from the Concourse.',
      objectives:[{type:'talkTo',npcId:'s09-ivo',label:'Return to Ivo'}]},
  ],
  ...paid([scrip(85),questPay('engineering',6,2)], [{type:'giveItem',itemId:'scrap-pulse-carbine'}], ['Scrap Pulse Carbine']),
}];

function talk(id:string,text:string,store?:string): DialogueDefinition {
  return { id:'s09-'+id, entries:[{node:'start'}], nodes:{
    start:{speaker:'npc',text,options:store ? [shop(store),bye] : [bye]},
  }};
}

export const FACILITY_DIALOGUES: DialogueDefinition[] = [
  questTalk({ npc:'s09-mara', questId:shift,
    offer:{ requires, text:'Twelve kids walked out of a locked ward at 03:14. The clock says they were you. Check the film in Records, the tree in Botany and Ada in Cryonics. I need three witnesses.', accept:'I’ll find the witnesses.' },
    waiting:'The camera in Records uses film. The tree remembers heartbeats. Ada remembers everything else.',
    report:{stepId:'report',text:'Ada was getting them out before the minute repeated. Your wristband was their way through the doors. We’ve been looking for a duplicate. There are at least twelve.'},
    done:'I signed twelve release forms. To keep them free I had to put my name on the next shift.',
    chat:'Finish Second Skin with Nia, then come see me. In the meantime, both north stairs lead to Records. There’s a clinic east of Isolation.',
  }),
  talk('ori','I trust silver and paper. Digital records here change when the subjects do. Use the big reel in the middle aisle to see for yourself.'),
  talk('lev','Commissary and dispensary on the west side. Clinic down the south ramp. I used to send a runner until he met himself coming back.'),
  talk('fern','We grew the tree from tissue recovered from a single fingerprint. It remembers everyone who ever used that hand.'),
  talk('ada','I took them out in my coat, one at a time. When I came back each bed was full again. Try the cradle if you’re hurt. It only restores the body.', 'kestrel-clinic'),
  questTalk({
      npc:'s09-ivo',questId:deadAir, chatOptions:[shop('kestrel-parts')],
      offer:{requires,text:'Hear that bell? Every time it rings, a patient vanishes. Shut down the feed. I need readings from a Strainer, a Cinder and the core. I’ll patch your badge into the transmitter.',accept:'Give me the override.'},
      waiting:'The plant is south of Isolation. Try a baton on the Cinders and a focus on the Strainers. You can cut across to Broadcast on either bridge.',
      done:'The clock moved a minute. It wasn’t much, but it gave them time to get out.',
      chat:'The core reads 03:14 even with the power off. Finish your training with Dr Nia. I need a second pair of hands.',
  }),
  {
    id:'s09-ivo',
    entries:[
      {node:'saved',conditions:[active(deadAir,'report'),{type:'hasFlag',flag:monitor.contained}]},
      {node:'broken',conditions:[active(deadAir,'report'),{type:'hasFlag',flag:monitor.ended}]},
    ],
    nodes:{
      saved:{speaker:'npc' as const,text:'The Monitor you saved just printed the class register. Your name is at the top. You were their teacher. Take this carbine.',next:null},
      broken:{speaker:'npc' as const,text:'The last thing to come through was a child asking if school was over. I told him yes. Keep the carbine. We might need it again.',next:null},
    },
  },
];

export const FACILITY_CREATURES = [
  beast({ id:'s09-strainer', name:'Strainer', model:'strainer', level:3, guard:'bulwark', wander:2,
    examine:'A maintenance crawler full of human teeth. The ceramic armour is vulnerable to a psi focus.',
    loot:[{itemId:'scrap-metal',count:2,chance:0.8},{itemId:'copper-wire',count:1,chance:0.35}] }),
  beast({ id:'s09-cinder', name:'Cinder', model:'cinder', designation:'S09-303', level:5, style:'ranged', range:3, guard:'skirmisher',
    examine:'An afterimage of a reactor worker. Hot filings spray from its open sleeves.',
    loot:[{itemId:'copper-wire',count:2,chance:0.65}],
    containment:{containmentClass:'safe',procedures:'Approach with an insulated baton. Seal the remaining heat in a cold vessel.',
      loot:[{itemId:'copper-wire',count:2,chance:1},{itemId:'trace-dust',count:1,chance:1}]} }),
  beast({ id:'s09-monitor', name:'Hall Monitor', model:'monitor', designation:'S09-014', level:7, style:'psionic', range:3, guard:'warden',
    examine:'A hovering school television. It reads out the names of absent pupils in your mother’s voice.',
    loot:[{itemId:'trace-dust',count:2,chance:0.8}],
    containment:{containmentClass:'euclid',procedures:'Break the signal with a coil pistol. Keep the screen covered until the voices stop.',
      loot:[{itemId:'trace-dust',count:2,chance:1},{itemId:'culvert-trace',count:1,chance:0.4}]} }),
];
