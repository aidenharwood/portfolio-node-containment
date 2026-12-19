import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestStepDefinition } from '../../../quests/questDefinition.ts';
import { studiedFlag } from '../../../combat/study.ts';
import { active, say } from '../../catalog/dialogueKit.ts';
import { TUTORIAL_QUEST_ID, INTAKE_QUESTS, CRAFT_QUEST_ID } from './intake.ts';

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

// Stable step IDs let existing recruits resume with their kit and earned XP.
// Shared item recipes and combat events stay in sync with the mainland lessons.
export function firstLight(quest: QuestDefinition): QuestDefinition {
  if (quest.id !== TUTORIAL_QUEST_ID) return quest;
  const training = [...quest.steps, ...INTAKE_QUESTS.find(q => q.id === CRAFT_QUEST_ID)!.steps];
  const lesson = (id: string, journal?: string, fieldNote?: string): QuestStepDefinition => {
    const step = training.find(s => s.id === id)!;
    return { ...step, journal: journal ?? step.journal, fieldNote: fieldNote ?? step.fieldNote };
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
      lesson('drone','Cross the south bridge. Break a training drone on the orange mosaic with your baton.', 'Select a drone to attack automatically. Melee beats ranged. Walk away to stop fighting. You recover at the tower if you fall.'),
      talk('brandt','diver-sol','Speak to Sol','Meet the diver at the north end of the bridge.', 'Each fight trains your weapon skill and Fortitude. Open Skills and select a skill to see its unlocks.'),
      lesson('pistol','Equip the coil pistol and shoot a blue echo decoy on the east side of the reef.'),
      { id: 'study', journal: 'Study a plated drone on the purple mosaic in the southwest. Bring your notes to Sol.',
        fieldNote: 'Hold or right-click a plated drone and choose Study. Check its weakness in the Bestiary. Show Sol your notes.',
        objectives: [{ type: 'signal', signal: notes, npcId: 'diver-sol', label: 'Study a plated drone and show Sol' }] },
      lesson('focus'),
      lesson('wisp','Catch a sim-wisp on the gold mosaic in the southeast and collect two trace dust.', 'Weaken a lantern jelly until Contain appears. Hold or right-click it and choose Contain before it dies. Tap the dust it leaves.'),
      lesson('gather','Cross the short bridge east of Bo. Work the broken capstans, salt greens and tide glass.', 'Select a node to gather. Empty nodes refill. Salvage supplies metal, Biochemistry supplies plants and Research supplies trace dust.'),
      lesson('refine','Melt two scrap metal into a plate at the shell kiln beside Bo.', 'Choose scrap plating at the kiln. Stay until the bar fills. Check an item’s Sources to find materials.'),
      lesson('fabricate','Use the rigger’s press beside Bo to make scrap gauntlets. Put them on.', 'Choose scrap gauntlets and assemble one pair. Equip them from Inventory. Engineering unlocks stronger gear.'),
      lesson('synthesise','Distil a greens poultice in the glass still east of the kiln.', 'Select greens poultice. Two greens and one trace dust make a quick heal for combat.'),
      { id: 'provisions', journal: 'Buy a raw basin eel from Uma under the striped awning west of the tower.', fieldNote: 'Talk to Uma and open the shop. Scrip pays for supplies. Select one basin eel and buy it.',
        objectives: [{ type: 'obtainItem', itemId: 'basin-eel', count: 1, label: 'Buy a basin eel' }] },
      lesson('cook','Smoke the eel in the pot next to Uma.', 'Select smoked eel at the smoke pot. Buy another raw eel from Uma if you need one.'),
      { id: 'supper', journal: 'Eat your catch before the crossing.', fieldNote: 'Choose Eat on the smoked eel in Inventory. Food restores integrity. You also heal between fights.',
        objectives: [{ type: 'useItem', itemId: 'smoked-eel', label: 'Eat the smoked eel' }] },
      { id: 'watch', journal: 'Check the watch orders and sea chest on either side of Uma.', fieldNote: 'Lockers share stored items. Contracts pay for daily and weekly jobs. Type /help for chat commands. Hold or right-click another player to invite them to a party.',
        objectives: [{ type: 'interactWith', objectId: 'shoal-chest', label: 'Open the sea chest' }, { type: 'interactWith', objectId: 'shoal-orders', label: 'Read the watch orders' }] },
      talk('debrief','keeper-nia','Return to Nia','Bring the living light to Nia at the foot of the lighthouse.', 'Track a quest in Journal to change your route. The skiff on the west pier goes to the mainland. Use the tug’s radio to return.'),
    ],
  };
}
