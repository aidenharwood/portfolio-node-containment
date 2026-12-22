import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { active, bye, say, shop } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { LAST_PASSENGER, UNIT_THIRTEEN } from '../places.ts';
import { choiceTalk, handTo, paid, scrip } from './questKit.ts';

const BROADCAST = 'last-passenger:broadcast';
const BURIED = 'last-passenger:sealed';
const DECISION = 'last-passenger:decision';

export const PASSENGER_QUEST: QuestDefinition = {
  id: LAST_PASSENGER,
  name: 'The Last Passenger',
  category: 'side',
  recommendedLevel: 2,
  offeredBy: 'courier-max',
  offerRequires: [UNIT_THIRTEEN],
  summary: 'Max has a delivery for a passenger on tomorrow’s Night Express. The order came from a phone with no cable.',
  steps: [
    {
      id: 'call',
      journal: 'Answer the emergency phone just north of Max on the west side of Block 12.',
      objectives: [{ type: 'interactWith', objectId: 'dead-phone', label: 'Answer the hotline' }],
      onComplete: [{ type: 'notify', text: 'Through a mouthful of water, a child reads out a ticket number. “Car zero. Seat thirteen. Tell Rae I’m still here.”' }],
    },
    {
      id: 'station',
      journal: 'Ask Rae about car zero at Floodline Station.',
      fieldNote: 'Follow the main road north. Rae is outside the south doors, just east of the entrance.',
      objectives: [{ type: 'talkTo', npcId: 'line-rae', label: 'Find Rae' }],
    },
    {
      id: 'tape',
      journal: 'Ask Jin for the platform recording at the W1 checkpoint.',
      fieldNote: 'Cross the north bridge and look for the guard outside the W1 Headhouse. You can stay outside too.',
      objectives: [{ type: 'talkTo', npcId: 'watch-jin', label: 'Get the recording' }],
    },
    {
      id: 'verdict',
      journal: 'Return to Max and decide who gets to hear the recording.',
      objectives: [handTo(DECISION, 'courier-max', 'Decide what to do with the tape')],
    },
  ],
  ...paid([scrip(30), questPay('research', 2, 2)], [], ['Glowpot at Night Cup']),
};

export const PASSENGER_DIALOGUES: readonly DialogueDefinition[] = [
  choiceTalk(
    {
      npc: 'courier-max',
      questId: LAST_PASSENGER,
      offer: {
        text: 'A kid keeps ordering a glass of water for tomorrow’s Night Express. I cut the phone line. Now it rings in my helmet. Will you pick up?',
        accept: 'I’ll take the call.',
        requires: [UNIT_THIRTEEN],
      },
      chat: 'Someone keeps ordering a single cup of water from a dead phone. Try picking it up, just up the street.',
      waiting: 'The phone’s north of my bike. If she mentions a ticket, try Rae at the station.',
      done: 'I still carry a spare glass. Just in case.',
    },
    {
      stepId: 'verdict',
      signal: DECISION,
      items: [],
      text: 'That’s her. If we play the tape over the station speakers, her mum might recognise her. What if the whole platform starts hearing her too?',
      choices: [
        { text: 'Play it. Give her a chance.', effects: [{ type: 'setFlag', flag: BROADCAST }], reply: 'Rae’s patched us in. Wait. Half the platform just stood up and called her by the same name.' },
        { text: 'Seal the tape with Jin.', effects: [{ type: 'setFlag', flag: BURIED }], reply: 'Jin’s got it in a soundproof box. I’ll leave the water by the tracks.' },
      ],
    },
    [
      [BROADCAST, 'We get a queue of parents every night now. Every one of them has the same photograph.'],
      [BURIED, 'The glass is empty every morning. Nobody’s been on the platform.'],
    ],
  ),
  {
    id: 'logistics-uma',
    entries: [
      { node: 'queue', conditions: [{ type: 'hasFlag', flag: BROADCAST }] },
      { node: 'empty', conditions: [{ type: 'hasFlag', flag: BURIED }] },
    ],
    nodes: {
      queue: { speaker: 'npc', text: 'I put Glowpot on at Night Cup for the parents. Twelve orders so far. All on the same family card.', options: [shop('eel-express'), bye] },
      empty: { speaker: 'npc', text: 'I sent my Glowpot recipe to Night Cup. Every morning I get a clean bowl back with a little thank-you in the steam.', options: [shop('eel-express'), bye] },
    },
  },
  {
    id: 'line-rae',
    entries: [{ node: 'ticket', conditions: [active(LAST_PASSENGER, 'station')] }],
    nodes: { ticket: say('Car zero was a recording booth. Kids used to do the station announcements. MCorp sank it under W1 with a girl still inside. Jin kept the last tape.') },
  },
  {
    id: 'watch-jin',
    entries: [{ node: 'evidence', conditions: [active(LAST_PASSENGER, 'tape')] }],
    nodes: { evidence: say('Here. Listen to the end. That little voice says “Mind the gap” three times. On the fourth, the whole train answers. Take it to Max. Keep the volume down.') },
  },
];
