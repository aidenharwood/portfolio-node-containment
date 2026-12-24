import type { DialogueDefinition, DialogueOption } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { active, bye, completed, say } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { ABOVE_THE_WELD, GOING_DOWN as id, UNIT_THIRTEEN_ROOM } from '../places.ts';
import { paid, scrip } from './questKit.ts';

export const SHAFT_QUEST: QuestDefinition = {
  id,
  name: 'Going Down',
  category: 'main',
  recommendedLevel: 14,
  offeredBy: 'keeper-odile',
  offerRequires: [ABOVE_THE_WELD],
  summary: 'The old lift of Block 12 broke its weld and climbed out of its shaft to look for its thirteenth passenger. Odile wants it put back.',
  steps: [
    {
      id: 'ready',
      journal: 'Reach combat level 12 before you face the old lift.',
      fieldNote: 'The stray hounds in Bolt House are level 6 and attack on sight. The cable mites in the relay’s cable loft are level 10. Contracts pay for both.',
      objectives: [{ type: 'reach', measure: 'combat', level: 12, label: 'Reach combat level 12', toward: { creatures: ['stray-hound'] } }],
    },
    {
      id: 'knocker',
      journal: 'Defeat the Knocker on the roof of Block 12.',
      fieldNote: 'Step off marked floor before it strikes. At half strength it lets duct rats out of the car. Unit 13 is safe ground, but the lift mends itself completely while you hide.',
      objectives: [{ type: 'defeat', creatureId: 'lift-knocker', count: 1, label: 'Defeat the Knocker' }],
    },
    {
      id: 'shaft',
      journal: 'Listen at the welded lift in Unit 13.',
      objectives: [{ type: 'interactWith', objectId: 'b12-weld', label: 'Listen at the shaft' }],
      onComplete: [{ type: 'notify', text: 'The car drops past the lobby, past W1, and keeps going. Far below, somebody holds the doors for you.' }],
    },
    {
      id: 'home',
      journal: 'Tell Odile the lift is back in its shaft.',
      objectives: [{ type: 'talkTo', npcId: 'keeper-odile', label: 'Tell Odile' }],
    },
  ],
  ...paid([scrip(150), questPay('fortitude', 14, 2)], [], ['A bed in Unit 13 that restores your integrity', 'The old lift from Unit 13 to the lobby']),
};

const HOIST: DialogueOption = { text: 'Send me up to 13.', effects: [{ type: 'teleport', districtId: 'floodline-5', position: UNIT_THIRTEEN_ROOM }], next: null };

export const SHAFT_DIALOGUES: readonly DialogueDefinition[] = [
  {
    id: 'keeper-odile',
    entries: [
      { node: 'hook', conditions: [active(ABOVE_THE_WELD, 'hook')] },
      { node: 'home', conditions: [active(id, 'home')] },
      { node: 'offer', conditions: [completed(ABOVE_THE_WELD), { type: 'questNotStarted', questId: id }] },
      { node: 'too-soon', conditions: [active(id, 'ready')] },
      { node: 'waiting', conditions: [active(id)] },
      { node: 'done', conditions: [completed(id)] },
    ],
    nodes: {
      hook: say('Twelve keys, one empty hook. I did hand out thirteen. A tenant took the last one a month ago.', 'signed'),
      signed: say('You signed for it. Same coat, same hair, dripping all over my floor. You asked me not to mention it to you.', 'roof'),
      roof: say('Top of the stairs, first door. Walk quietly. The lift climbed up there after you, and it hasn’t forgiven anybody.'),
      offer: {
        speaker: 'npc',
        text: 'It came down for you last night. It knocked on every door on four and asked for thirteen. The old lift, dear. Somebody has to put it back in its shaft before it learns the stairs.',
        options: [{ text: 'I’ll put it back.', effects: [{ type: 'startQuest', questId: id }], next: 'accepted' }, HOIST, { text: 'Not now.', next: null }],
      },
      accepted: {
        speaker: 'npc',
        text: 'Thank you, dear. Don’t rush at it. It folds soft tenants like letters. The hoist runs whenever you want your room.',
        options: [HOIST, bye],
      },
      'too-soon': {
        speaker: 'npc',
        text: 'It knocked again last night, asking for thirteen. It would fold you like a letter, dear. Toughen up on the hounds in Bolt House first. It isn’t going anywhere.',
        options: [HOIST, bye],
      },
      waiting: { speaker: 'npc', text: 'Eat first. When the floor lights up, be somewhere else. The hoist will save you the stairs.', options: [HOIST, bye] },
      home: say('So that’s what quiet sounds like. The weld let go by itself, and the old car runs from your flat to my desk. Don’t ask me how it gets past the new one. I’ve put your name on the door. It was already there.'),
      done: { speaker: 'npc', text: 'Evening, thirteen. Your rent went out this morning. I didn’t see who posted it.', options: [HOIST, bye] },
    },
  },
];
