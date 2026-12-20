import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestStepDefinition } from '../../../quests/questDefinition.ts';
import { studiedFlag } from '../../../combat/study.ts';
import { active, say } from '../../catalog/dialogueKit.ts';
import { TUTORIAL_QUEST_ID, INTAKE_QUESTS, CRAFT_QUEST_ID, COMMONS_QUEST_ID } from './intake.ts';

const watch = (id: string) => [active(TUTORIAL_QUEST_ID, id)];
const notes = 's09:armour-notes';
export const SITE_DIALOGUES: readonly DialogueDefinition[] = [
  {
    id: 'dr-nia',
    entries: [
      { node:'scan', conditions: watch('landing') }, { node:'match', conditions: watch('vale') },
      { node:'lock', conditions: watch('whistle') }, { node:'last', conditions: watch('debrief') },
    ],
    nodes: {
      scan: say('Left hand on the scanner. If it prints two wristbands, leave the second one in the tray.'),
      match: say('I put you in Cell 09 at 03:14. You were still inside when you came through the airlock. Look at its left hand.', 'protocol'),
      protocol: { speaker:'npc', text:'It has your prints. It has your pulse. We have about a minute before it tries your clearance.', options:[
        { text:'What is it?', next:'subject' }, { text:'How do I lock it down?', next:'lock' },
      ] },
      subject: say('We call it the Witness. It copies people from security footage. Last night it learned how to step out of the frame.', 'lock'),
      lock: say('Seal Cell 09. Get a field kit from Bo in the east armoury. Sol needs a live specimen from Isolation. Take thirty scrip for supplies.'),
      last: say('The trace from that eye contains exactly one frame. Here, I’ll put it on the wall.', 'recording'),
      recording: { speaker:'npc', text:'It’s a view of this very room. I’m standing at the scanner. You’re watching me through the glass.', options:[
        { text:'Which side was the camera on?', next:'camera' }, { text:'Where was the recording stored?', next:'surface' },
      ] },
      camera: say('The cameras in Cell 09 were disconnected two years ago. That’s the last image on file.', 'surface'),
      surface: say('Take the west lift to Calder Central. Conductor Rae has a job covering three other sites. For the source of that recording, ride the Harbour Express to Tavi on Lantern Quay. Mara and Ivo are staying here.'),
    },
  },
  {
    id:'tech-bo',
    entries:[{ node:'tools', conditions: watch('kit') }],
    nodes:{ tools:say('I issued this same kit to you yesterday. Your signature is still on the pad. Same serials, too.', 'kit'),
      kit:say('Carapace on. Baton in hand. Cross the south gantry, then get inside a needle turret’s firing arc. Keep the pistol and psi focus in your pack.') },
  },
  {
    id:'agent-sol',
    entries:[{ node:'tactics', conditions: watch('brandt') }, { node:'notes', conditions: watch('study') }, { node:'catch', conditions: watch('wisp') }],
    nodes:{
      tactics:say('You closed on the turret. Good. The static veils in the blue bay attack your mind. Shoot one from range. Then study a riot frame and report back.'),
      notes:{ speaker:'npc', text:'Tell me what’s moving inside that armour.', options:[
        { text:'Here are my notes.', conditions:[{ type:'hasFlag', flag:studiedFlag('plated-drone') }], effects:[{ type:'emitSignal', signal:notes }], next:'read' },
        { text:'I need another look.', next:null },
      ] },
      read:say('Neural tissue. A focus can hit that through the plating. Then find a Redaction in the amber bay. I need the eye intact.'),
      catch:say('The eye opens when the shell weakens. Stop firing and contain it. Collect the trace dust before you leave.'),
    },
  },
];

function talk(id: string, npcId: string, label: string, journal: string, fieldNote: string): QuestStepDefinition {
  return { id, journal, fieldNote, objectives: [{ type: 'talkTo', npcId, label }] };
}

// Keep the save keys from the first prototype. New arrivals already know the
// workstations, so investigate the wreck instead of repeating the same recipes.
function quayVisit(quest: QuestDefinition): QuestDefinition {
  return { ...quest, stepsAddedBeforeStepIds: 1, steps: [
    talk('central','calder-rae','Speak to conductor Rae','Take the west lift to Calder Central. Find Rae by the cyan gate.',
      'The lift is west of Uma in Identity Control. Rae has a case involving three other sites. You can visit them by tram or walk across the canal bridges.'),
    ...quest.steps.map((step): QuestStepDefinition => {
      switch (step.id) {
        case 'mess': return { ...step,
          journal: 'Ride the Harbour Express from Central to Lantern Quay. Meet Tavi at the Eel House.',
          fieldNote: 'Board the tram north of the Site 09 entrance. Choose Lantern Quay from the list below the tram map. The lift on Central’s west waterfront also goes to Bellwater Lock.',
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
      talk('oduya','technician-oduya','Visit Oduya','Ask Oduya in the Net Loft about the date on the meal chit.', 'Talk to the technician. Her tools work just like the ones on Site 09.'),
      { id: 'gather', journal: 'Sample a faint trace on the shore of Kestrel Lake, east of the lock.',
        fieldNote: 'Take a fresh sample. The lake is east of the tug. Right-click an item and choose Sources for other locations.',
        objectives: [{ type: 'gather', itemId: 'trace-dust', count: 1, label: 'Sample a faint trace' }] },
      talk('refine','armourer-kade','Show Kade the sample','Take the sample to Armourer Kade at the Salvage Works.', 'Kade can replace basic kit. Keep spare tools in a locker so you can reach them at other outposts.'),
      talk('fabricate','range-master-brandt','Ask Brandt about the wreck','Find Range Master Brandt at the Dry Dock.', 'Walk south of the tug. The Dry Dock is a place to practise with each weapon style.'),
      { id: 'synthesise', journal: 'Sound one long blast on a red funnel aboard Tug 41.',
        fieldNote: 'Select either of the red funnels. The uplink beside them leads back to Site 09.',
        objectives: [{ type: 'interactWith', objectId: 'ship-funnel', label: 'Sound the tug whistle' }] },
      talk('cook','sergeant-vale','Confront Vale','Ask Vale in the Pilot House why he left thirty people in the water.', 'Click the pilot to approach. Your next stop is the Tide Archive.'),
    ],
  };
}

export function siteDialogue(d: DialogueDefinition): DialogueDefinition {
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
    'armourer-kade': ['refine','See the flecks? Same glass as the cell at Site 09. I fitted a piece to every life vest on Tug 41. Brandt issued them at the Dry Dock.'],
    'range-master-brandt': ['fabricate','Thirty-one vests. We saw thirty lights sink straight down. One man got out. Sound the whistle and see who answers.'],
    'sergeant-vale': ['cook','I went down with them. I woke up here a year later. Every week another light goes out and a crew member washes up. You were the last. Ask Lune for your file.'],
  };
  const account = accounts[d.id];
  if (!account) return d;
  return { ...d, entries: [{ node: 'account', conditions: [active(CRAFT_QUEST_ID,account[0])] }, ...d.entries],
    nodes: { ...d.nodes, account: say(account[1]) } };
}

// Stable step IDs let existing recruits resume with their kit and earned XP.
// Shared item recipes and combat events stay in sync with the mainland lessons.
export function secondSkin(quest: QuestDefinition): QuestDefinition {
  if (quest.id === COMMONS_QUEST_ID) return quayVisit(quest);
  if (quest.id === CRAFT_QUEST_ID) return inquiry(quest);
  if (quest.id !== TUTORIAL_QUEST_ID) return quest;
  const training = [...quest.steps, ...INTAKE_QUESTS.find(q => q.id === CRAFT_QUEST_ID)!.steps];
  const lesson = (id: string, journal?: string, fieldNote?: string): QuestStepDefinition => {
    const step = training.find(s => s.id === id)!;
    const labels: Record<string,string> = {
      drone: 'Defeat a needle turret in melee', pistol: 'Shoot a static veil', focus: 'Defeat a riot frame with the focus', wisp: 'Contain a Redaction',
    };
    return { ...step, journal: journal ?? step.journal, fieldNote: fieldNote ?? step.fieldNote,
      objectives: step.objectives.map(o => o.type === 'defeat' || o.type === 'contain' ? { ...o, label: labels[id] ?? o.label } : o) };
  };
  return {
    ...quest, name: 'Second Skin', stepsAddedBeforeStepIds: 2,
    summary: 'The scanner at Site 09 finds two live matches for your identity. Lock down the other one and recover the footage that put you here.',
    steps: [
      { id:'landing', journal:'An alarm is sounding in Identity Control. Check in at the cyan scanner beside you.',
        fieldNote:'Click to walk. Drag to turn. Right-click for options.',
        objectives:[{ type:'interactWith', objectId:'s09-reader', label:'Scan your hand' }] },
      { ...talk('vale','dr-nia','Speak to Dr Nia','Tell Dr Nia about the duplicate match.', 'Click Dr Nia by the cell. Pinch or scroll to zoom.'), onComplete: lesson('vale').onComplete },
      { id:'whistle', journal:'Engage the maglocks on the cell behind Dr Nia.',
        fieldNote:'Select the red containment chamber. Open Map beside the minimap to see the rest of the site.',
        objectives:[{ type:'interactWith', objectId:'s09-vault', label:'Seal Cell 09' }] },
      { ...talk('kit','tech-bo','Get your kit from Bo','Draw weapons and body armour at the east armoury.', 'Follow the minimap route. Leave four pack slots free. Bo buys salvage and sells replacement gear.'), onComplete: lesson('kit').onComplete },
      lesson('equip'),
      lesson('drone','Disable a needle turret in the northwest bay of Isolation.', 'Cross the south gantry. Click a turret in the orange bay to attack. Melee beats ranged. Walk away to stop. You recover at intake if you fall.'),
      talk('brandt','agent-sol','Report to Agent Sol','Meet Sol at the clean end of the gantry.', 'Each fight trains your weapon skill and Fortitude. Open Skills and select a skill to see its unlocks.'),
      lesson('pistol','Equip the coil pistol and shoot a static veil in the blue bay.'),
      { id:'study', journal:'Study a riot frame in the southwest bay. Bring your notes to Sol.',
        fieldNote:'Right-click a riot frame and choose Study. Check its weakness in the Bestiary. Show Sol your notes.',
        objectives:[{ type:'signal', signal:notes, npcId:'agent-sol', label:'Study a riot frame and show Sol' }] },
      lesson('focus','Wield the psi focus and disable a riot frame in the violet bay.'),
      lesson('wisp','Capture a Redaction in the amber bay and collect two trace dust.', 'Weaken the eye until Contain appears. Right-click and choose Contain before it dies. Click the dust it leaves.'),
      lesson('gather','Salvage a drone, harvest a hydroponic tray and sample a trace leak in Materials Recovery.', 'Go east past Bo. Work each resource to train Salvage, Biochemistry and Research. Empty nodes refill.'),
      lesson('refine','Refine two scrap metal into a plate at the refinery beside Bo.', 'Choose scrap plating and stay until the bar fills. Check an item’s Sources to find materials.'),
      lesson('fabricate','Make scrap gauntlets at the fabricator. Put them on before handling the sample.', 'Assemble one pair of scrap gauntlets. Equip them from Inventory. Engineering unlocks stronger gear.'),
      lesson('synthesise','Mix a greens poultice at the synthesiser.', 'Combine two greens and one trace dust. Keep the poultice for a quick heal during combat.'),
      { id:'provisions', journal:'The canteen is west of Identity Control. Buy a raw basin eel from Uma.',
        fieldNote:'Talk to Uma and open the shop. Buy one basin eel with scrip. Sell spare scrap to Bo if you need funds.',
        objectives:[{ type:'talkTo', npcId:'logistics-uma', label:'Speak to Uma' }, { type:'obtainItem', itemId:'basin-eel', count:1, label:'Buy a basin eel' }] },
      lesson('cook','Prepare a field ration at the cooker next to Uma.', 'Choose smoked eel at the cooker. Uma sells another raw eel if you need one.'),
      { id:'supper', journal:'Eat your ration before debriefing.', fieldNote:'Choose Eat on the smoked eel in Inventory. Food restores integrity. You also heal between fights.',
        objectives:[{ type:'useItem', itemId:'smoked-eel', label:'Eat the smoked eel' }] },
      { id:'watch', journal:'Check the contract terminal and storage locker on either side of Uma.',
        fieldNote:'Lockers share stored items. Contracts pay for daily and weekly jobs. Type /help for chat commands. Right-click another player to invite them to a party.',
        objectives:[{ type:'interactWith', objectId:'s09-locker', label:'Open the locker' }, { type:'interactWith', objectId:'s09-orders', label:'Read the contracts' }] },
      talk('debrief','dr-nia','Return to Dr Nia','Ask Dr Nia to reconstruct the last image from the Redaction.', 'Open Journal to track a quest and change your route. For local cases, see Mara by the armoury or Ivo in Cryonics. Take the west lift to Calder City.'),
    ],
  };
}
