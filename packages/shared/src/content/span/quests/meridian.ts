import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestStepDefinition } from '../../../quests/questDefinition.ts';
import { studiedFlag } from '../../../combat/study.ts';
import { active, say } from '../../catalog/dialogueKit.ts';
import { TUTORIAL_QUEST_ID, INTAKE_QUESTS, CRAFT_QUEST_ID, COMMONS_QUEST_ID } from './intake.ts';
import { choiceTalk, handTo, paid, scrip } from './questKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { UNIT_THIRTEEN } from '../meridian.ts';

const watch = (id: string) => [active(UNIT_THIRTEEN, id)];
const notes = 'w1:armour-notes';
const passenger = 'the-last-passenger';
const broadcast = 'last-passenger:broadcast';
const buried = 'last-passenger:sealed';
const decision = 'last-passenger:decision';

export const LAST_PASSENGER: QuestDefinition = {
  id: passenger, name: 'The Last Passenger', category: 'side', recommendedLevel: 2,
  offeredBy: 'courier-max', offerRequires: [UNIT_THIRTEEN],
  summary: 'Max has a delivery for a passenger on tomorrow’s Night Express. The order came from a phone with no cable.',
  steps: [
    { id: 'call', journal: 'Answer the emergency phone just north of Max on the west side of Block 12.',
      objectives: [{ type:'interactWith', objectId:'dead-phone', label:'Answer the hotline' }],
      onComplete: [{ type:'notify', text:'Through a mouthful of water, a child reads out a ticket number. “Car zero. Seat thirteen. Tell Rae I’m still here.”' }] },
    talk('station','line-rae','Find Rae','Ask Rae about car zero at Floodline Station.',
      'Follow the main road north. Rae is outside the south doors, just east of the entrance.'),
    talk('tape','watch-jin','Get the recording','Ask Jin for the platform recording at the W1 checkpoint.',
      'Cross the north bridge and look for the guard east of the airlock. You can stay outside.'),
    { id:'verdict', journal:'Return to Max and decide who gets to hear the recording.',
      objectives:[handTo(decision,'courier-max','Decide what to do with the tape')] },
  ],
  ...paid([scrip(30), questPay('research',2,2)], [], ['Glowpot at Night Cup']),
};

const umaCounter = (text: string) => ({
  speaker: 'npc', text, options: [
    { text:'Show me what you have.', effects:[{ type:'openShop', shopId:'eel-express' }], next:null },
    { text:'Goodbye.', next:null },
  ],
} as const);

export const FLOODLINE_DIALOGUES: readonly DialogueDefinition[] = [
  choiceTalk({
    npc:'courier-max', questId:passenger,
    offer:{ text:'A kid keeps ordering a glass of water for tomorrow’s Night Express. I cut the phone line. Now it rings in my helmet. Will you pick up?', accept:'I’ll take the call.', requires:[UNIT_THIRTEEN] },
    chat:'Someone keeps ordering a single cup of water from a dead phone. Try picking it up, just up the street.',
    waiting:'The phone’s north of my bike. If she mentions a ticket, try Rae at the station.',
    done:'I still carry a spare glass. Just in case.',
  }, {
    stepId:'verdict', signal:decision, items:[],
    text:'That’s her. If we play the tape over the station speakers, her mum might recognise her. What if the whole platform starts hearing her too?',
    choices:[
      { text:'Play it. Give her a chance.', effects:[{ type:'setFlag', flag:broadcast }],
        reply:'Rae’s patched us in. Wait. Half the platform just stood up and called her by the same name.' },
      { text:'Seal the tape with Jin.', effects:[{ type:'setFlag', flag:buried }],
        reply:'Jin’s got it in a soundproof box. I’ll leave the water by the tracks.' },
    ],
  }, [
    [broadcast,'We get a queue of parents every night now. Every one of them has the same photograph.'],
    [buried,'The glass is empty every morning. Nobody’s been on the platform.'],
  ]),
  {
    id:'logistics-uma',
    entries:[
      { node:'queue', conditions:[{ type:'hasFlag', flag:broadcast }] },
      { node:'empty', conditions:[{ type:'hasFlag', flag:buried }] },
    ],
    nodes:{
      queue:umaCounter('I put Glowpot on at Night Cup for the parents. Twelve orders so far. All on the same family card.'),
      empty:umaCounter('I sent my Glowpot recipe to Night Cup. Every morning I get a clean bowl back with a little thank-you in the steam.'),
    },
  },
  { id:'line-rae', entries:[{ node:'ticket', conditions:[active(passenger,'station')] }],
    nodes:{ ticket:say('Car zero was a recording booth. Kids used to do the station announcements. MCorp sank it under W1 with a girl still inside. Jin kept the last tape.') } },
  { id:'watch-jin', entries:[{ node:'evidence', conditions:[active(passenger,'tape')] }],
    nodes:{ evidence:say('Here. Listen to the end. That little voice says “Mind the gap” three times. On the fourth, the whole train answers. Take it to Max. Keep the volume down.') } },
  {
    id:'dr-nia',
    entries:[{node:'ring',conditions:watch('landing')},{node:'bill',conditions:watch('vale')},{node:'last',conditions:watch('debrief')}],
    nodes:{
      ring:say('Scan in at the red eye. If it asks for your flat number, step away.'),
      bill:say('Thirteen? They welded the lift shut above twelve. Somebody’s still drawing water up there.', 'count'),
      count:{speaker:'npc',text:'We drained the pipe yesterday. It asked us to put the water back. In your voice.',options:[
        {text:'Who else heard it?',next:'payer'}, {text:'How do we stop it?',next:'plan'},
      ]},
      payer:say('Six people. MCorp sent five memory wipes. I told them I’d take mine after lunch.','plan'),
      plan:say('It lives in the grid under W1. I need a live sample before MCorp purges the block. Draw kit from Bo at RIG, make gloves and pack a meal. Thirty scrip should cover it.'),
      last:say('That’s your retina on the ID. Look at the issue date. You signed this lease a year before you woke up.', 'chit'),
      chit:say('That was the night Tug 41 sank. Try Tavi at Lantern Quay. He still serves breakfast to the crew.', 'key'),
      key:say('I’ve unlocked the inspection line beside the scanner. It runs straight to W1. For the coast, take the riverbus south of here.'),
    },
  },
  {
    id:'tech-bo',entries:[{node:'loan',conditions:watch('kit')}],
    nodes:{loan:say('The baton’s a loan. The pistol’s a loan. If that little glass thing starts talking to you, it’s yours.','gear'),
      gear:say('Wear the plates and hold the baton. You’ll need gloves for the valves. My press takes one plate. Try the wrecks in Scrap Row.')},
  },
  {
    id:'agent-sol',
    entries:[{ node:'tactics', conditions: watch('brandt') }, { node:'notes', conditions: watch('study') }, { node:'catch', conditions: watch('wisp') }],
    nodes:{
      tactics:say('You closed on the turret. Good. The static veils in the east gallery attack your mind. Shoot one from range. Then study a riot frame and report back.'),
      notes:{ speaker:'npc', text:'Tell me what’s moving inside that armour.', options:[
        { text:'Here are my notes.', conditions:[{ type:'hasFlag', flag:studiedFlag('plated-drone') }], effects:[{ type:'emitSignal', signal:notes }], next:'read' },
        { text:'I need another look.', next:null },
      ] },
      read:say('Neural tissue. A focus can hit that through the plating. Then isolate the two feeds. I need the mimic alive.'),
      catch:say('The eye opens when the shell weakens. Stop firing and contain it. Collect the trace dust before you leave.'),
    },
  },
];

function talk(id: string, npcId: string, label: string, journal: string, fieldNote: string): QuestStepDefinition {
  return { id, journal, fieldNote, objectives: [{ type: 'talkTo', npcId, label }] };
}

// Retain the transfer step key for saved journeys.
function quayVisit(quest: QuestDefinition): QuestDefinition {
  return { ...quest, stepsAddedBeforeStepIds: 1, steps: [
    {id:'central', journal:'Take the riverbus from south Floodline to Bellwater Lock.',
      fieldNote:'Use the radio aboard Tug 41 for a return trip. The market is south of the lock.',
      objectives:[{type:'interactWith',objectId:'ferry',label:'Ride to Bellwater Lock'}]},
    ...quest.steps.map((step): QuestStepDefinition => {
      switch (step.id) {
        case 'mess': return { ...step,
          journal: 'Walk south from the lock to Lantern Quay. Meet Tavi at the Eel House.',
          fieldNote: 'Follow the map south to the market. Look for the Eel House.',
        };
        case 'rounds': return { ...step,
          journal: 'Meet Medic Sauer, visit the exchange and board the tram on Lantern Quay.',
          fieldNote: 'Place orders at the exchange and collect at mailboxes. Visit stations on foot to unlock return trips. Boarding opens the map. You can close it without travelling.',
          objectives: step.objectives.slice(2),
        };
        case 'eel': return talk('eel','cook-tavi','Check the meal chit','Ask Tavi who paid for your meal.',
          'A diamond marks your current objective. If you lose the route, open Journal and track this quest again.');
        default: return step;
      }
    }),
  ] };
}

function inquiry(quest: QuestDefinition): QuestDefinition {
  return { ...quest, name: 'Incident 41',
    summary: 'A meal paid for two winters ago. A crew still signalling from the seabed. Find out who walked off Tug 41.',
    steps: [
      talk('oduya','technician-oduya','Visit Oduya','Ask Oduya in the Net Loft about the date on the meal chit.', 'Talk to the technician. Her tools work just like the ones in Floodline.'),
      { id: 'gather', journal: 'Sample a faint trace on the shore of Kestrel Lake, east of the lock.',
        fieldNote: 'Take a fresh sample. The lake is east of the tug. Right-click an item and choose Sources for other locations.',
        objectives: [{ type: 'gather', itemId: 'trace-dust', count: 1, label: 'Sample a faint trace' }] },
      talk('refine','armourer-kade','Show Kade the sample','Take the sample to Armourer Kade at the Salvage Works.', 'Kade can replace basic kit. Keep spare tools in a locker so you can reach them at other outposts.'),
      talk('fabricate','range-master-brandt','Ask Brandt about the wreck','Find Range Master Brandt at the Dry Dock.', 'Walk south of the tug. The Dry Dock is a place to practise with each weapon style.'),
      { id: 'synthesise', journal: 'Sound one long blast on a red funnel aboard Tug 41.',
        fieldNote: 'Select either of the red funnels. The uplink beside them leads back to Floodline.',
        objectives: [{ type: 'interactWith', objectId: 'ship-funnel', label: 'Sound the tug whistle' }] },
      talk('cook','sergeant-vale','Confront Vale','Ask Vale in the Pilot House why he left thirty people in the water.', 'Click the pilot to approach. Your next stop is the Tide Archive.'),
    ],
  };
}

export function coastDialogue(d: DialogueDefinition): DialogueDefinition {
  if (d.id === 'cook-tavi' && d.nodes.bowl) return { ...d, nodes: { ...d.nodes,
    eel: say('Vale signed for all those suppers the day Tug 41 went down. Look at the date. You were on his crew list. Take that to Oduya in the Net Loft.'),
  } };
  if (d.id === 'quartermaster-okonkwo' && d.nodes.rounds) return { ...d, nodes: { ...d.nodes,
    'rounds-2': say('The tram is south of the market. Board to check the line. See Sauer at the Clinic, then have Tavi show you the meal chit. It has your name on it.'),
    'rounds-waiting': say('Exchange, tram, Sauer. Then ask Tavi for that chit.'),
  } };
  if (d.id === 'technician-oduya' && d.nodes.gather) return { ...d, nodes: { ...d.nodes,
    start: say('The day on your chit is the day the relay went offline. We found traces of containment glass at the lake. Take a sample to Kade. He was there.'),
    gather: say('The lake lies east of the works. Find a faint trace on the shore, then show Kade.'),
    early: say('First get the meal chit from Tavi. I want to see that date for myself.'),
  } };
  const accounts: Record<string, [string, string]> = {
    'armourer-kade': ['refine','See the flecks? Same glass as the vessel at W1. I fitted a piece to every life vest on Tug 41. Brandt issued them at the Dry Dock.'],
    'range-master-brandt': ['fabricate','Thirty-one vests. We saw thirty lights sink straight down. One man got out. Sound the whistle and see who answers.'],
    'sergeant-vale': ['cook','I went down with them. I woke up here a year later. Every week another light goes out and a crew member washes up. You were the last. Ask Lune for your file.'],
  };
  const account = accounts[d.id];
  if (!account) return d;
  return { ...d, entries: [{ node: 'account', conditions: [active(CRAFT_QUEST_ID,account[0])] }, ...d.entries],
    nodes: { ...d.nodes, account: say(account[1]) } };
}

// Share the item and weapon requirements with the existing training recipes.
export function meridianQuest(quest: QuestDefinition): QuestDefinition {
  if (quest.id === COMMONS_QUEST_ID) return quayVisit(quest);
  if (quest.id === CRAFT_QUEST_ID) return inquiry(quest);
  if (quest.id !== TUTORIAL_QUEST_ID) return quest;
  const training = [...quest.steps, ...INTAKE_QUESTS.find(q => q.id === CRAFT_QUEST_ID)!.steps];
  const lesson = (id: string, journal?: string, fieldNote?: string): QuestStepDefinition => {
    const step = training.find(s => s.id === id)!;
    const labels: Record<string,string> = {
      drone: 'Defeat a needle turret in melee', pistol: 'Shoot a static veil', focus: 'Defeat a riot frame with the focus',
    };
    return { ...step, journal: journal ?? step.journal, fieldNote: fieldNote ?? step.fieldNote,
      objectives: step.objectives.map(o => o.type === 'defeat' || o.type === 'contain' ? { ...o, label: labels[id] ?? o.label } : o) };
  };
  return {
    ...quest, id:UNIT_THIRTEEN, name:'Unit Thirteen', stepsAddedBeforeStepIds:0,
    summary:'An extra tenant in Block 12 is using your identity. Follow the water main to MCorp’s underground containment site.',
    rewardSummary:[...quest.rewardSummary, 'W1 inspection line', 'Smoked eel at EEL and grip tincture at dose dispensers'],
    steps:[
      { id:'landing', journal:'Scan your ID at the red eye in Block 12.',
        fieldNote:'Click the red eye to walk over and scan. Drag to turn. Right-click for options.',
        objectives:[{type:'interactWith', objectId:'ration-terminal', label:'Scan your ID'}],
        onComplete:[{type:'notify',text:'12 UNITS  //  13 TENANTS. Welcome home, Unit 13. You hear your own voice answer from a storm drain.'}] },
      {...talk('vale','dr-nia','Tell Dr Nia','Tell Dr Nia about Unit 13.', 'She stands just west of the scanner. Open Map beside the minimap to plan a route.'),onComplete:lesson('vale').onComplete},
      {...talk('kit','tech-bo','Draw kit from Bo','Meet Bo at the RIG sign east of the scanner.', 'Follow the route. Keep four pack slots free. Bo buys scrap and sells replacements.'),onComplete:lesson('kit').onComplete},
      lesson('equip'),
      lesson('gather','Work a wreck and a trace east of Bo. Pick greens from the hydroponic trays north of RIG.', 'Gather twice for metal and greens. Salvage, Research and Biochemistry improve as you work. Depleted resources refill.'),
      lesson('refine','Refine two scrap metal into a plate at the refinery beside Bo.', 'Choose scrap plating. Stay until the bar fills. Check an item’s Sources to find materials.'),
      lesson('fabricate','Make scrap gauntlets at Bo’s fabricator. Put them on.', 'Assemble one pair of scrap gauntlets. Equip them from Inventory. Engineering unlocks stronger gear.'),
      lesson('synthesise','Mix a greens poultice at the synthesiser.', 'Combine two greens and one trace dust. Keep the poultice for a quick heal during combat.'),
      { id:'provisions', journal:'Speak to Uma southwest of the scanner and buy a raw basin eel at Eel Express.',
        fieldNote:'Speak to Uma. Buy a raw eel for six scrip from her or the EEL counter. Bo and BOLT buy scrap.',
        objectives:[{ type:'talkTo', npcId:'logistics-uma', label:'Speak to Uma' }, { type:'obtainItem', itemId:'basin-eel', count:1, label:'Buy a basin eel' }] },
      lesson('cook','Prepare a field ration at the cooker next to Uma.', 'Choose smoked eel at the cooker. Uma sells another raw eel if you need one.'),
      { id:'supper', journal:'Eat your smoked eel before the trip to W1.', fieldNote:'Choose Eat on the smoked eel in Inventory. Food restores integrity. You also heal between fights.',
        objectives:[{ type:'useItem', itemId:'smoked-eel', label:'Eat the smoked eel' }] },
      { id:'watch', journal:'Check the contract terminal and storage locker east of Uma.',
        fieldNote:'Lockers share stored items. Contracts pay for daily and weekly jobs. Type /help for chat commands. Right-click another player to invite them to a party.',
        objectives:[{ type:'interactWith', objectId:'w1-locker', label:'Open the locker' }, { type:'interactWith', objectId:'w1-orders', label:'Read the contracts' }] },
      {id:'descend',journal:'Cross the canal. Follow the east bank north to the MCorp airlock and descend into W1.',
        fieldNote:'Both bridges lead to W1. The lift in the intake always takes you back outside.',
        objectives:[{type:'interactWith',objectId:'w1-airlock',label:'Descend into Stillwater Works'}]},
      lesson('drone','Take the west walkway. Disable a needle turret with the baton.', 'Click to attack. Melee beats ranged. Walk away to stop. You recover at Block 12 if you fall.'),
      talk('brandt','agent-sol','Report to Agent Sol','Report to Sol beside the intake lift.', 'Fights train your weapon skill and Fortitude. Open Skills and select a skill to see its unlocks.'),
      lesson('pistol','Wield the coil pistol and shoot a static veil in the east gallery.','Ranged beats psionics. Keep the target in sight.'),
      {id:'study',journal:'Study a riot frame on the north walkway. Bring your notes to Sol.',
        fieldNote:'Right-click a riot frame and choose Study. Check its weakness in the Bestiary.',
        objectives:[{type:'signal',signal:notes,npcId:'agent-sol',label:'Study a riot frame and show Sol'}]},
      lesson('focus','Wield the psi focus and disable a riot frame in the north.'),
      {id:'isolate',journal:'Shut the valves in the west and east galleries in either order.',
        fieldNote:'Look for the red handwheels. The centre walkway goes straight to the wet well.',
        objectives:[{type:'interactWith',objectId:'w1-west',label:'Isolate the west feed'},{type:'interactWith',objectId:'w1-east',label:'Isolate the east feed'}]},
      {...lesson('wisp'),journal:'Contain a living Pipe Mimic in the north wet well. Pick up two trace dust.',
        fieldNote:'Weaken the eye, then choose Contain before it dies. Take the dust it leaves. If it dies, wait for another mimic.',
        objectives:[{type:'contain',creatureId:'well-echo',count:1,label:'Contain a Pipe Mimic'},
          {type:'obtainItem',itemId:'trace-dust',count:2,from:['well-echo'],label:'Collect trace dust from the mimic'}]},
      {id:'seal',journal:'Re-contain W1 at the red vessel behind the mimics.',
        fieldNote:'Each operative must seal the vessel themselves. Other players can still catch a mimic.',
        objectives:[{type:'interactWith',objectId:'w1-seal',label:'Seal the pressure vessel'}]},
      {id:'return',journal:'Ride the south lift up and scan in at Block 12 again.',
        fieldNote:'The intake lift is south across the central walkway. Cross either bridge back to Floodline.',
        objectives:[{type:'interactWith',objectId:'ration-terminal',label:'Rescan your ID'}],
        onComplete:[{type:'notify',text:'12 UNITS  //  12 TENANTS. The drain is silent. Your reflection in the screen mouths “thank you”.'}]},
      talk('debrief','dr-nia','Show Nia the ID','Show Dr Nia the tenant ID you found in W1.', 'Open Journal to switch tracked quests. Nia can unlock the inspection line between Block 12 and W1.'),
    ],
  };
}
