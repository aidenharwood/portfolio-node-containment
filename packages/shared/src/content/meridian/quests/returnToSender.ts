import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { RETURN_TO_SENDER as id } from '../places.ts';
import { ask, give, handTo, paid, scrip, step, take, talkTo, tell } from './questKit.ts';

interface Parcel {
  readonly itemId: string;
  readonly npc: string;
  readonly address: string;
  readonly greeting: string;
  readonly opened: string;
}

const PARCELS: readonly Parcel[] = [
  { itemId: 'parcel-glove', npc: 'officer-pell', address: 'To the gentleman whose left glove is full', greeting: 'Anything to declare? Is that a parcel? I do like a parcel. I so rarely get to keep one.', opened: '“The gentleman whose left glove is full.” How discreet. Let me see. Ah. Another glove. That will be a relief to everybody concerned.' },
  { itemId: 'parcel-silence', npc: 'listener-wren', address: 'To whoever is listening to nothing, on purpose', greeting: 'Shh. No, go on. It wasn’t anything. That’s why I was listening.', opened: 'Headphones. Broken ones. Put them on. You see? They’re broken in exactly the right way.' },
  { itemId: 'parcel-berth', npc: 'warden-isk', address: 'To the officer who salutes an empty berth', greeting: 'If that’s for the boat that isn’t there, I can sign for it. I sign for everything else of theirs.', opened: 'A brass button off a harbour coat. It isn’t mine, I’ve got all of mine. I’ll keep it polished, in case somebody comes in and asks.' },
  { itemId: 'parcel-keys', npc: 'aunt-viv', address: 'To the lady with twenty keys and one number', greeting: 'Bunks are full, pet. Oh, it’s post. Is it rent? It doesn’t rattle like rent.', opened: 'A twenty-first key, and it’s got the same number on it as the others. Somebody is playing a very long joke on me, and I’m enjoying it.' },
];

const delivered = ({ itemId }: Parcel): string => `return-to-sender:${itemId}`;

export const SENDER_QUEST: QuestDefinition = {
  id,
  name: 'Return to Sender',
  category: 'side',
  tier: 'novice',
  offeredBy: 'dispatch-ivo',
  summary: 'Four parcels have come into Dispatch with no names on them, only descriptions. The sorting machine had a little cry and switched itself off.',
  unlocks: ['The inspection line between Block 12 and the W1 Headhouse'],
  steps: [
    step('deliver', 'Work out who each parcel is meant for, and deliver all four.', PARCELS.map((parcel) => handTo(delivered(parcel), parcel.npc, parcel.address)), {
      fieldNote: 'Right-click people and choose Examine to see what everybody else has noticed about them. Your map marks the four doors to try.',
    }),
    step('last', 'Go back to Ivo at Dispatch.', [talkTo('dispatch-ivo', 'Tell Ivo they are all delivered')]),
  ],
  ...paid([scrip(28), questPay('fortitude', 1, 2)]),
};

export const SENDER_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'dispatch-ivo',
    questId: id,
    offer: {
      text: 'Four parcels, no names. The machine reads addresses, and somebody’s gone and written descriptions. Do you know people? You look as if you might notice things about people.',
      accept: 'Hand them over.',
      gives: PARCELS.map(({ itemId }) => give(itemId)),
      reply: 'Read the label and think of a face. That’s all this job ever was, before the machine.',
    },
    waiting: 'A full glove, a bit of silence, an empty berth and twenty keys. I’d know them anywhere. I just don’t know where.',
    done: 'I took the day off. I walked my old round, for fun. Is that sad? It was lovely.',
  }),
  tell('dispatch-ivo', id, 'last', [
    'All four! There’s one more, mind. It’s been under the counter eleven years. It’s addressed to THE SENDER, and I never knew where to send it.',
    'Then I thought, well, who sends all of them? So I opened it. It says “Take a day off, Ivo.” It’s in my handwriting. I must have known I’d forget.',
    'You can have the pipe car while I’m out. It runs from the scanner at Block 12 to the W1 Headhouse. It’s meant for parcels, so keep your knees in.',
  ]),
  ...PARCELS.map((parcel) =>
    ask(parcel.npc, id, 'deliver', [parcel.greeting], [{ say: 'I think this one is yours.', effects: [take(parcel.itemId)], signal: delivered(parcel), reply: parcel.opened }], 'Never mind.'),
  ),
];
