import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestStepDefinition } from '../../../quests/questDefinition.ts';
import { studiedFlag } from '../../../combat/study.ts';
import { active, say } from '../../catalog/dialogueKit.ts';
import { TUTORIAL_QUEST_ID, INTAKE_QUESTS, CRAFT_QUEST_ID, COMMONS_QUEST_ID } from './intake.ts';

const watch = (id: string) => [active(TUTORIAL_QUEST_ID, id)];
const notes = 'shoal:mirror-shell';
export const WATCH_DIALOGUES: readonly DialogueDefinition[] = [
  {
    id: 'keeper-nia',
    entries: [
      { node: 'glass', conditions: watch('landing') }, { node: 'first', conditions: watch('vale') },
      { node: 'signal', conditions: watch('whistle') }, { node: 'last', conditions: watch('debrief') },
    ],
    nodes: {
      glass: say('Put your hand on that little brass wheel. Tell me if you see two lights.'),
      first: say('One tower above water. One below. I saw you in the other gallery this morning, waving to me. Then you washed up here.', 'first-2'),
      'first-2': say('Signal the skiff at the big tower. We need to catch one of those little lights from the reef before dusk. Bo has your tools. Take thirty scrip for provisions.'),
      signal: say('Pull the shutter chain at the foot of the Daystar. Three flashes for a boat.'),
      last: say('Hold the wisp up to the lens. See those little black shapes? A boat, a rope and thirty people still holding on.', 'last-2'),
      'last-2': say('I know that hull. Tug 41. The skiff at the west pier will take you there. Find Vale and ask why the tug is still listed as lost.'),
    },
  },
  {
    id: 'rigger-bo',
    entries: [{ node: 'tools', conditions: watch('kit') }],
    nodes: { tools: say('Look at the initials on this baton. Yours. I pulled it out of the mirror tide yesterday.', 'kit'),
      kit: say('Take the whole set. Wear the carapace and start with the baton. The reef is full of little brass sentries. Get in close and crack one open.') },
  },
  {
    id: 'diver-sol',
    entries: [{ node: 'tactics', conditions: watch('brandt') }, { node: 'notes', conditions: watch('study') }, { node: 'catch', conditions: watch('wisp') }],
    nodes: {
      tactics: say('The shell with the barrel shoots, so close in. The blue ray sings into your skull, so shoot it from a distance. The purple crab wears plate, so use your mind.', 'ray'),
      ray: say('Fit the coil pistol and cross to the blue pool. Then study a plated crab and bring me your notes.'),
      notes: { speaker: 'npc', text: 'Did you get close enough to see under the shell?', options: [
        { text: 'Here are my notes.', conditions: [{ type: 'hasFlag', flag: studiedFlag('plated-drone') }], effects: [{ type: 'emitSignal', signal: notes }], next: 'read' },
        { text: 'I’ll go back.', next: null },
      ] },
      read: say('Solid metal to the last joint. Use the psi focus. A thought slips straight through that shell.'),
      catch: say('A lantern jelly can hold a whole morning in its bell. Weaken one, then contain it while it still shines.'),
    },
  },
];

function talk(id: string, npcId: string, label: string, journal: string, fieldNote: string): QuestStepDefinition {
  return { id, journal, fieldNote, objectives: [{ type: 'talkTo', npcId, label }] };
}

// Keep the save keys from the first prototype. New arrivals already know the
// workstations, so investigate the wreck instead of repeating the same recipes.
function quayVisit(quest: QuestDefinition): QuestDefinition {
  return { ...quest, steps: quest.steps.map(step => {
    switch (step.id) {
      case 'mess': return { ...step,
        journal: 'Sail from the west pier to Bellwater Lock. Walk south to Tavi at the Eel House on Lantern Quay.',
        fieldNote: 'Take the striped skiff west of Uma. Follow the route south from the tug to Tavi. The ferry radio on deck brings you back to the island.',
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
  }) };
}

function inquiry(quest: QuestDefinition): QuestDefinition {
  return { ...quest, name: 'The Missing Watch',
    summary: 'A meal paid for two winters ago. A crew still signalling from the seabed. Find out who walked off Tug 41.',
    steps: [
      talk('oduya','technician-oduya','Visit Oduya','Ask Oduya in the Net Loft about the date on the meal chit.', 'Talk to the technician. Her tools work just like the ones on Ember Shoal.'),
      { id: 'gather', journal: 'Sample a faint trace on the shore of Kestrel Lake, east of the lock.',
        fieldNote: 'Take a fresh sample. The lake is east of the tug. Right-click or hold an item and choose Sources for other locations.',
        objectives: [{ type: 'gather', itemId: 'trace-dust', count: 1, label: 'Sample a faint trace' }] },
      talk('refine','armourer-kade','Show Kade the sample','Take the sample to Armourer Kade at the Salvage Works.', 'Kade can replace basic kit. Keep spare tools in a locker so you can reach them at other outposts.'),
      talk('fabricate','range-master-brandt','Ask Brandt about the wreck','Find Range Master Brandt at the Dry Dock.', 'Walk south of the tug. The Dry Dock is a place to practise with each weapon style.'),
      { id: 'synthesise', journal: 'Sound one long blast on a red funnel aboard Tug 41.',
        fieldNote: 'Select either of the red funnels. The radio beside them calls the skiff back to Ember Shoal.',
        objectives: [{ type: 'interactWith', objectId: 'ship-funnel', label: 'Sound the tug whistle' }] },
      talk('cook','sergeant-vale','Confront Vale','Ask Vale in the Pilot House why he left thirty people in the water.', 'Click the pilot to approach. Your next stop is the Tide Archive.'),
    ],
  };
}

export function watchDialogue(d: DialogueDefinition): DialogueDefinition {
  if (d.id === 'cook-tavi' && d.nodes.bowl) return { ...d, nodes: { ...d.nodes,
    eel: say('Vale signed for all those suppers the day Tug 41 went down. Look at the date. You were on his crew list. Take that to Oduya in the Net Loft.'),
  } };
  if (d.id === 'quartermaster-okonkwo' && d.nodes.rounds) return { ...d, nodes: { ...d.nodes,
    'rounds-2': say('The tram is south of the market. Board to check the line. See Sauer at the Clinic, then have Tavi show you the meal chit. It has your name on it.'),
    'rounds-waiting': say('Exchange, tram, Sauer. Then ask Tavi for that chit.'),
  } };
  if (d.id === 'technician-oduya' && d.nodes.gather) return { ...d, nodes: { ...d.nodes,
    start: say('The day on your chit is the day the lake started glowing. The salt crust is full of little slivers of light. Take a sample to Kade. He was there.'),
    gather: say('The lake lies east of the works. Find a faint trace on the shore, then show Kade.'),
    early: say('First get the meal chit from Tavi. I want to see that date for myself.'),
  } };
  const accounts: Record<string, [string, string]> = {
    'armourer-kade': ['refine','See the flecks? Same glass as the Daystar. I fitted a piece to every life vest on Tug 41. Brandt issued them at the Dry Dock.'],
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
export function firstLight(quest: QuestDefinition): QuestDefinition {
  if (quest.id === COMMONS_QUEST_ID) return quayVisit(quest);
  if (quest.id === CRAFT_QUEST_ID) return inquiry(quest);
  if (quest.id !== TUTORIAL_QUEST_ID) return quest;
  const training = [...quest.steps, ...INTAKE_QUESTS.find(q => q.id === CRAFT_QUEST_ID)!.steps];
  const lesson = (id: string, journal?: string, fieldNote?: string): QuestStepDefinition => {
    const step = training.find(s => s.id === id)!;
    const labels: Record<string,string> = {
      drone: 'Defeat a brass snail in melee', pistol: 'Shoot a choir ray', focus: 'Defeat a mirror crab with the focus', wisp: 'Contain a lantern jelly',
    };
    return { ...step, journal: journal ?? step.journal, fieldNote: fieldNote ?? step.fieldNote,
      objectives: step.objectives.map(o => o.type === 'defeat' || o.type === 'contain' ? { ...o, label: labels[id] ?? o.label } : o) };
  };
  return {
    ...quest, name: 'First Light', stepsAddedBeforeStepIds: 2,
    summary: 'Beneath the Daystar, a drowned lighthouse is flashing a distress call. Bring one of its living lights back to the keeper.',
    steps: [
      { id: 'landing', journal: 'Two shadows lie across the sundial. Turn the brass sun lens beside you.',
        fieldNote: 'Tap or click the lens to walk over and align it. Drag to turn the camera. Hold or right-click for more actions.',
        objectives: [{ type: 'interactWith', objectId: 'shoal-lens', label: 'Align the sun lens' }] },
      { ...talk('vale','keeper-nia','Speak to Nia','Ask Nia at the lighthouse about the second light.','Click the keeper to approach. Follow the route on your minimap. Pinch or scroll to zoom.'), onComplete: lesson('vale').onComplete },
      { id: 'whistle', journal: 'Call the skiff by opening the shutters at the foot of the tower.',
        fieldNote: 'Select the tall lighthouse to signal. Open Map beside the minimap to see both islands.',
        objectives: [{ type: 'interactWith', objectId: 'shoal-beacon', label: 'Signal from the Daystar' }] },
      { ...talk('kit','rigger-bo','Draw kit from Bo','Walk east to Bo at the Rigging Loft.','Leave four spaces in Inventory. Bo sells replacements if you lose your kit.'), onComplete: lesson('kit').onComplete },
      lesson('equip'),
      lesson('drone','Cross the south bridge. Break a brass snail on the orange mosaic with your baton.', 'Select a drone to attack automatically. Melee beats ranged. Walk away to stop fighting. You recover at the tower if you fall.'),
      talk('brandt','diver-sol','Speak to Sol','Meet the diver at the north end of the bridge.', 'Each fight trains your weapon skill and Fortitude. Open Skills and select a skill to see its unlocks.'),
      lesson('pistol','Equip the coil pistol and shoot a blue choir ray on the east side of the reef.'),
      { id: 'study', journal: 'Study a mirror crab on the purple mosaic in the southwest. Bring your notes to Sol.',
        fieldNote: 'Hold or right-click a mirror crab and choose Study. Check its weakness in the Bestiary. Show Sol your notes.',
        objectives: [{ type: 'signal', signal: notes, npcId: 'diver-sol', label: 'Study a mirror crab and show Sol' }] },
      lesson('focus','Wield the psi focus and defeat a mirror crab on the purple mosaic.'),
      lesson('wisp','Catch a lantern jelly on the gold mosaic in the southeast and collect two trace dust.', 'Weaken a lantern jelly until Contain appears. Hold or right-click it and choose Contain before it dies. Tap the dust it leaves.'),
      lesson('gather','Cross the short bridge east of Bo. Work the broken capstans, salt greens and tide glass.', 'Select a node to gather. Empty nodes refill. Salvage supplies metal, Biochemistry supplies plants and Research supplies trace dust.'),
      lesson('refine','Melt two scrap metal into a plate at the shell kiln beside Bo.', 'Choose scrap plating at the kiln. Stay until the bar fills. Check an item’s Sources to find materials.'),
      lesson('fabricate','Use the rigger’s press beside Bo to make scrap gauntlets. Put them on.', 'Choose scrap gauntlets and assemble one pair. Equip them from Inventory. Engineering unlocks stronger gear.'),
      lesson('synthesise','Distil a greens poultice in the glass still east of the kiln.', 'Select greens poultice. Two greens and one trace dust make a quick heal for combat.'),
      { id: 'provisions', journal: 'Buy a raw basin eel from Uma under the striped awning west of the tower.', fieldNote: 'Talk to Uma and open the shop. Scrip pays for supplies. Select one basin eel and buy it.',
        objectives: [{ type: 'talkTo', npcId: 'netter-uma', label: 'Speak to Uma' }, { type: 'obtainItem', itemId: 'basin-eel', count: 1, label: 'Buy a basin eel' }] },
      lesson('cook','Smoke the eel in the pot next to Uma.', 'Select smoked eel at the smoke pot. Buy another raw eel from Uma if you need one.'),
      { id: 'supper', journal: 'Eat your catch before the crossing.', fieldNote: 'Choose Eat on the smoked eel in Inventory. Food restores integrity. You also heal between fights.',
        objectives: [{ type: 'useItem', itemId: 'smoked-eel', label: 'Eat the smoked eel' }] },
      { id: 'watch', journal: 'Check the watch orders and sea chest on either side of Uma.', fieldNote: 'Lockers share stored items. Contracts pay for daily and weekly jobs. Type /help for chat commands. Hold or right-click another player to invite them to a party.',
        objectives: [{ type: 'interactWith', objectId: 'shoal-chest', label: 'Open the sea chest' }, { type: 'interactWith', objectId: 'shoal-orders', label: 'Read the watch orders' }] },
      talk('debrief','keeper-nia','Return to Nia','Bring the living light to Nia at the foot of the lighthouse.', 'Track a quest in Journal to change your route. The skiff on the west pier goes to the mainland. Use the tug’s radio to return.'),
    ],
  };
}
