import type { DialogueDefinition, DialogueNode } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { TUTORIAL_QUEST_ID } from './intake.ts';

// The two crews join the same training course once Vale has issued their kit.
// Stable step IDs also keep recruits who have already met Vale on their lesson.
export function tugOpening(quest: QuestDefinition): QuestDefinition {
  if (quest.id !== TUTORIAL_QUEST_ID) return quest;
  return {
    ...quest,
    name: 'The Last Tow',
    summary: 'The tug has been aground for thirty years. Someone is still calling for a tow on its emergency channel.',
    stepsAddedBeforeStepIds: 2,
    steps: [
      {
        id: 'landing',
        journal: 'A radio crackles beside you on the deck of Tug 41. Answer the distress call.',
        fieldNote: 'Click the radio to answer. Drag to rotate. Right-click for options.',
        objectives: [{ type: 'interactWith', objectId: 'tug-radio', label: 'Answer the deck radio' }],
      },
      {
        id: 'whistle',
        journal: 'A voice asks for one long blast. Sound the steam whistle on either red funnel.',
        fieldNote: 'Click a red funnel to walk over and sound the whistle. Use the route on the minimap.',
        objectives: [{ type: 'interactWith', objectId: 'ship-funnel', label: 'Sound the tug whistle' }],
      },
      ...quest.steps.filter(step => step.id !== 'landing').map(step => step.id === 'vale'
        ? { ...step, journal: 'Walk north between the funnels to Sergeant Vale in the Pilot House. Ask who answered the whistle.' }
        : step),
    ],
  };
}

export function pilotDialogue(dialogue: DialogueDefinition): DialogueDefinition {
  if (dialogue.id !== 'sergeant-vale' || !dialogue.nodes['welcome-2']) return dialogue;
  const say = (text: string, next: string | null = null): DialogueNode => ({ speaker: 'npc', text, next });
  return {
    ...dialogue,
    entries: [
      { node: 'whistle', conditions: [{ type: 'questActive', questId: TUTORIAL_QUEST_ID, stepId: 'whistle' }] },
      ...dialogue.entries,
    ],
    nodes: {
      ...dialogue.nodes,
      bell: say('That emergency channel has been silent since the wreck. Answer the radio on deck.'),
      whistle: say('Pull the whistle on either red funnel. If something answers, come straight back.'),
      welcome: say('That was my voice on the radio. I sent that call from the bottom of the lock two years ago. Now it’s your turn to come ashore. Take this for a meal.', 'welcome-2'),
      'reissued-2': say('The whistle answered from the bottom because the first crew is still there. The pumps keep us from hearing them. Follow the line to Harrowgate, across the Seam. Find out what Tallow did to us.'),
      chat: { speaker: 'npc', text: 'If you ever hear your own voice on the emergency channel, leave the receiver on the hook.', options: [{ text: 'Goodbye.', next: null }] },
    },
  };
}
