import type { DialogueDefinition } from '../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../quests/questDefinition.ts';
import type { NpcDefinition, WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { active, bye, questTalk, shop } from '../catalog/dialogueKit.ts';
import { questPay } from '../catalog/questPay.ts';
import { choiceTalk, handTo, paid, scrip } from './quests/questKit.ts';
import { TUTORIAL_QUEST_ID } from './quests/intake.ts';
import { NELL } from './lowRows.ts';
import { BELOW_START, WARDS, returnPoint } from './calder.ts';

const files: Record<string,[string,string]> = {
  '07':['Mercy Ward','The admissions printer lists thirty empty beds. Every patient signed out at 03:14. The conductor signed for them all.'],
  '16':['Escrow Vault','Thirty cash fares in a sealed drawer. Each coin is dated tomorrow. The buyer is the Calder Transit Authority.'],
  '42':['The Furnace','The furnace is cold. Someone cut thirty brass tickets from the inside of the boiler. The last is still warm.'],
};

function prop(key:string,name:string,model:WorldObjectModel,width:number,height:number,examine:string,
  interactions:WorldObjectDefinition['interactions']=[], colour?:string): WorldObjectDefinition {
  return { id:'calder-'+key,name,model,footprint:{width,height},examine,interactions,blocksMovement:true,
    furnishing:{mount:'free',homes:['street']},...(colour?{light:{color:colour,radius:5,intensity:1.1}}:{}) };
}
const blocks: [string,string,WorldObjectModel,string][] = [
  ['arcade','Civic arcade','calderArcade','#2dbdff'],['office','Escrow tower','calderOffice','#5bfad6'],
  ['stack','Canal tenement','calderStack','#ff4699'],['mill','Smelter','calderMill','#ff8b36'],
];

const crossTalk = 'calder-cross-talk';
const patched = 'calder:patched';
const isolated = 'calder:isolated';
const decision = 'calder:line-routed';
const calls = [
  ['09', 'Central · east bank road', 'A child whispers, “Lin, it’s Jo. The driver won’t open the doors.” A train bell rings twice.'],
  ['16', 'Glass Mile · south embankment', '“They put our voices in the wires. I can see the people in the street through the cameras.”'],
  ['42', 'Kiln Belt · west canal', '“When the siren goes, cover your ears. It learns how to sound like the last person you spoke to.”'],
  ['07', 'Low Rows · north quay', '“Tell my sister I still know our knock.” Two quick taps. A pause. Three more.'],
] as const;

export const CROSS_TALK: QuestDefinition = {
  id: crossTalk, name: 'Cross Talk', category: 'side', recommendedLevel: 2,
  offeredBy: 'calder-lin', offerRequires: [TUTORIAL_QUEST_ID],
  summary: 'Four disconnected phones are ringing at the canal bridges. One caller knows Lin by name.',
  steps: [
    {
      id: 'calls', journal: 'Answer all four red SOS phones at the bridges nearest the centre of the city.',
      fieldNote: 'Start southeast of Central. Follow the inner bridges around the canal junction in either direction. A phone stops flashing when you answer it.',
      objectives: calls.map(([site, label]) => ({ type: 'interactWith' as const, objectId: 'calder-sos-' + site, label })),
    },
    {
      id: 'switch', journal: 'Return to Lin outside Central Station. Decide who gets to hear the call.',
      objectives: [handTo(decision, 'calder-lin', 'Route the call with Lin')],
    },
  ],
  ...paid([scrip(80), questPay('engineering', 2, 2)]),
};

const operator = choiceTalk({
  npc: 'calder-lin', questId: crossTalk,
  offer: {
    requires: [TUTORIAL_QUEST_ID],
    text: 'I cut the cables myself. At 03:14 all four bridge phones started ringing. One of them asked for me. Will you pick up the calls? I need to stay at the switch.',
    accept: 'I’ll trace the calls.',
  },
  chat: 'I maintain the old canal lines. Get cleared by Dr Nia downstairs if you want to help.',
  waiting: 'Look for red SOS lights at the four inner bridges, where the canals meet. Pick up each phone once.',
  done: 'The line is quiet tonight.',
}, {
  stepId: 'switch', signal: decision, items: [],
  text: 'Two taps, then three. My sister Jo used to knock like that. She’s been missing for nine years. We can put her voice on the city speakers so someone might recognise her. Or we can keep it on my headset, in case it spreads.',
  choices: [
    { text: 'Broadcast the call across Calder.', effects: [{ type: 'setFlag', flag: patched }],
      reply: 'Every speaker in the city just knocked back. Two, then three. Look at the switchboard. Thirty lines are waiting.' },
    { text: 'Keep Jo on your private line.', effects: [{ type: 'setFlag', flag: isolated }],
      reply: 'She’s telling me about the room we shared. I can hear myself on the other bed. I’m asking her to turn the light out.' },
  ],
}, [
  [patched, 'People come here every night to knock on the switchboard. Yesterday someone knocked from the inside.'],
  [isolated, 'Jo calls me at the same time every night. She’s nine years older now. I think she’s catching up.'],
]);

export const CALDER_OBJECTS: WorldObjectDefinition[] = [
  ...calls.map(([site, label, text]) => prop('sos-' + site, 'SOS phone · ' + label, 'calderPhone', 2, 2,
    'The cable has been cut. Something inside the receiver is breathing.', [{
      verb: 'Answer', oncePerCharacter: true, conditions: [active(crossTalk, 'calls')],
      failureText: 'Switchboard locked. Talk to Lin outside Central Station.',
      alreadyUsedText: 'A faint dial tone. The red light is out.',
      effects: [{ type: 'notify', text }],
    }])),
  ...WARDS.map(w => prop('toward-' + w.site, 'Bridge to ' + w.name, ('calderWay' + w.site) as WorldObjectModel, 2, 1,
    'Cross here for ' + w.name + ' Station and Site ' + w.site + '.', [], w.colour)),
  ...blocks.map(([key,name,model,colour])=>({
    ...prop(key,name,model,7,6,'The windows go dark one floor ahead of the passing tram.',[],colour),modelScale:2,
  })),
  prop('clock','Civic clock','site09Clock',5,3,'All four faces show the same missing minute.',
    [{verb:'Check time', effects:[{type:'notify',text:'03:14. A departure chime sounds from under the plaza.'}]}],'#bb6bff'),
  prop('cache','Lost luggage','site09Cache',1,1,'A brass claim ticket is tied to the handle.',[
    {verb:'Open',oncePerCharacter:true,alreadyUsedText:'Nothing but a punched ticket.',
      effects:[{type:'giveItem',itemId:'meridian-scrip',count:30},{type:'notify',text:'Thirty scrip. The luggage tag has your address.'}]},
  ]),
  prop('kiosk','Transit directory','site09Sign',1,1,'A street plan under scratched glass.',[
    {verb:'Read map',effects:[{type:'notify',text:'Central and Glass Mile are north. Low Rows and Kiln Belt are south. Follow the lit poles to a tram. All four platforms accept your badge.'}]},
  ]),
  ...WARDS.flatMap(w=>{
    const model = ('calderGate'+w.site) as WorldObjectModel;
    const entrance = prop('gate-'+w.site,'Site '+w.site+' · '+(files[w.site]?.[0] ?? 'Identity Control'),model,5,3,
      'A municipal entrance. The camera above it has a pulse.',[{verb:'Enter Site '+w.site,effects:[
        {type:'teleport',districtId:w.floor,position:w.site==='09'?{x:10,y:23}:BELOW_START},
      ]}],w.colour);
    const sign = prop('stop-'+w.site,w.name+' Station',('calderStop'+w.site) as WorldObjectModel,3,1,
      'Calder Orbital. The departure board refreshes every minute.',[
        {verb:'Read timetable',effects:[{type:'notify',text:'Board the car inside the station to choose a stop. The Harbour Express runs from Central to Lantern Quay.'}]},
      ],w.colour);
    if (w.site==='09') return [entrance,sign];
    const [name,report]=files[w.site]!;
    return [entrance,sign,
      prop('up-'+w.site,'Street lift · '+w.name,'site09Lift',4,2,'Emergency exit to '+w.name+'.',
        [{verb:'Return to '+w.name,effects:[{type:'teleport',districtId:w.id,position:returnPoint(w)}]}],w.colour),
      prop('read-'+w.site,name+' manifest','site09Desk',2,1,'A passenger manifest with no destination.',
        [{verb:'Copy manifest',effects:[{type:'notify',text:report}]}],w.colour)];
  }),
];

const caseId='calder-last-service';
export const LAST_SERVICE:QuestDefinition = {
  id:caseId,name:'Last Service',category:'side',recommendedLevel:6,offeredBy:'calder-rae',offerRequires:[TUTORIAL_QUEST_ID],
  summary:'An empty tram reached Central thirty passengers heavier. Trace its three unscheduled stops.',
  steps:[
    {id:'board',journal:'Board the tram inside Central Station, north of Rae. Choose any city stop.',
      fieldNote:'Select the car to open Transit. The Orbital serves every district. A second line links Central and Low Rows. You can also cross the canal bridges on foot.',
      objectives:[{type:'interactWith',objectId:'tram-car-door',label:'Board a tram'}]},
    {id:'manifest',journal:'Copy the three manifests from the consoles at the north end of each vault. Visit in any order.',
      fieldNote:'Use the numbered street lifts by the stations. Bring food. The strongest guards are under Glass Mile.',
      objectives:['07','42','16'].map(site=>({type:'interactWith' as const,objectId:'calder-read-'+site,
        label:'Site '+site+' · '+WARDS.find(w=>w.site===site)!.name}))},
    {id:'report',journal:'Return to conductor Rae beside the Site 09 lift in Central.',
      objectives:[{type:'talkTo',npcId:'calder-rae',label:'Tell Rae about the tickets'}]},
  ],
  ...paid([scrip(165),questPay('research',6,2)]),
};

const cast: [string,string,string,NpcDefinition['appearance']['uniform'],string,string?][] = [
  ['rae','Rae','Night conductor','siteTactical','The last car is still running. I can hear it on the other side of the platform.'],
  ['min','Min','Arcade quartermaster','siteSupply','The market opens when the company clocks stop. Take the Harbour Express at Central for the exchange on Lantern Quay.','kestrel-stores'],
  ['jun','Jun','Escrow auditor','siteLead','Site 16 holds the things people sign away without reading the fine print. Go east of the station. Don’t give the teller your name.','kestrel-clinic'],
  ['nell','Nell','Mercy cook','clinic','The cook at the Bent Eel. She has a tea towel marked PROPERTY OF SITE 07.','kestrel-mess'],
  ['tor','Tor','Furnace foreman','siteEngineer','Site 42 used to cast tram wheels. Now it stamps tickets. They come out warm, like something’s had them in its mouth.','kestrel-parts'],
  ['lin','Lin','Signal maintainer','siteEngineer','The pink line runs straight to Low Rows. You can hear it under the canal if you put an ear to the rail.'],
];
const residents: typeof cast = [
  ['illo','Illo','Night grocer','siteSupply','Every morning I lay out thirty bowls by the south bridge. Haven’t found a single dirty spoon yet.'],
  ['kit','Kit','Cycle courier','siteTactical','East over any bridge for Glass Mile. The couriers by the water there? They’ll scan you twice and shoot on the third pass.'],
  ['rin','Rin','Fare inspector','siteTactical','Keep your badge on you. Central takes you to the harbour. The other platforms just loop back here.'],
  ['joss','Joss','Groundskeeper','siteEngineer','The gardeners stopped watering that tree when the lower branches started calling us by name.'],
  ['edy','Edy','Claims officer','siteLead','Somebody bought a whole carriage of life insurance before the last service left Central. All the policies paid out before the first stop.'],
  ['mei','Mei','Ward porter','clinic','See the giant eel over there? That’s Nell’s place. She feeds the whole ward. I’d go round for tea but she still wants me to admit a chair.'],
  ['os','Os','Canal weaver','siteSupply','I sell socks by the yard. Cut the filament here and it keeps growing after you weave it. Take the kitchen punt south if Nell’s given you the nod.'],
  ['bea','Bea','Sluice tender','siteEngineer','Keep south of the spillway. Eel traps are over the little iron bridge, by the Bent Eel. I check them every morning for fingers.'],
  ['raj','Raj','Axle fitter','siteEngineer','I know every wheel on the Orbital by ear. Last night a car rolled in making no sound at all.'],
  ['nellis','Nellis','Salvage buyer','siteSupply','Use a winch for iron, then take it south to Tor’s refinery. Stick to the roads around the slag pits.'],
  ['beauden','Beauden','Fire watch','siteTactical','There’s no ash on this side of the river after midnight. Look up. It’s all going back into the stacks.'],
];
export const CALDER_NPCS: NpcDefinition[] = [...cast,...residents].map(([key,name,title,uniform,examine,shopId],i)=>({
  id:'calder-'+key,dialogueId:'calder-'+key,name,title,examine,...(shopId?{shopId}:{}),gear:[],wanderRadius:i<cast.length?0:3,
  appearance:{physique:i%2?'male':'female',bodyType:'average',height:1,uniform,augment:'neuralPort',
    skinTone:['#935d46','#e1a37f','#c28464','#654137','#bc8061'][i%5]!,hairStyle:i%2?'crop':'undercut',
    hairColor:['#18e2ef','#302345','#e0eafa','#ff3377','#743a31'][i%5]!,eyeColor:'#453529',faceMark:'none'},
}));
export const CALDER_DIALOGUES: DialogueDefinition[] = [
  questTalk({npc:'calder-rae',questId:caseId,
    offer:{requires:[TUTORIAL_QUEST_ID],text:'Empty car. Locked doors. Thirty extra fares on the counter. My badge signed them in while I was here on the platform. Will you check the manifests under the other three stops?',accept:'I’ll take the night line.'},
    chat:'The Orbital runs to all four districts. Board the car just north of me. If your badge is new, finish Second Skin downstairs first.',
    waiting:'07 in Low Rows. 42 in Kiln Belt. 16 in Glass Mile. The desks face the lifts at the far end of each vault.',
    report:{stepId:'report',text:'Thirty tickets, thirty beds. They were moving patients off the books. Wait. That signature is mine. That’s how I wrote it when I was six.'},
    done:'The city sealed the car. This morning there was a small handprint on the inside of every window.'}),
  operator, NELL,
  ...CALDER_NPCS.filter(npc => npc.id !== 'calder-nell' && npc.id !== 'calder-lin' && npc.id !== 'calder-rae').map((npc):DialogueDefinition=>({
    id:npc.id, entries:[{node:'hello'}], nodes:{hello:{speaker:'npc',text:npc.examine,options:npc.shopId?[shop(npc.shopId),bye]:[bye]}},
  })),
];
