import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { CHOSE, PASS } from '../flags.ts';
import { PEA_SEASON, RELAYS, SOMEBODY_ELSES_DREAM as id, WAKE_SIGNAL } from '../places.ts';
import { after, afterwards, ask, fighting, flag, give, handTo, hasFlag, note, paid, scrip, step, use } from './questKit.ts';

const DESCRIBED = 'dream:described';
const DECIDED = 'dream:decided';

export const WAKE_AERIAL = gear({
  id: 'wake-aerial', name: 'Wake Aerial', slot: 'primary', icon: 'antenna', rarity: 'restricted',
  examine: 'The aerial off the Sight relay. It still picks up a small house by the sea, and it wakes whatever you point it at.',
  visual: { primary: '#357776', secondary: '#153238', emissive: '#80ffbf' },
  stats: { focus: 17 }, requires: { psionics: 12 }, value: 260, unique: true,
  weapon: { kind: 'antenna', range: 7, speedTicks: 6, charge: { name: 'Wake-Up Call', force: 28, effect: null, takesCharges: true } },
});

export const DREAM_QUEST: QuestDefinition = {
  id,
  name: 'Somebody Else’s Dream',
  category: 'side',
  tier: 'intermediate',
  recommendedLevel: 12,
  offeredBy: 'dreamer-oriel',
  offerRequires: [PEA_SEASON],
  summary: 'Oriel sold the clinic one dream: a small house by the sea with a blue door. Somebody has been living in it every night, and Oriel can hear the furniture moving.',
  unlocks: ['C4 Sleep Clinic, underground', 'The linen lift between C4 and the Cut', 'Night stock at the dispensary in the Cut'],
  steps: [
    step('describe', 'Describe the missing dream to Mireille, at the C4 reception downstairs.', [handTo(DESCRIBED, 'clerk-mireille', 'Describe the dream')]),
    step('register', 'Take the ward lift down to C4 and read the register in Admissions.', [use('c4-register', 'See who hired the dream')], {
      fieldNote: 'The lift is at the back of the clinic lobby. The emergency lift in Admissions always brings you up again.',
      onComplete: [note('BED 08. ONE DREAM, COASTAL. HIRED BY MCP-001. STANDING ORDER, EVERY NIGHT, NO END DATE. Underneath, in pencil: “Always asks whether he can stay a little longer.”')],
    }),
    step('carry', 'Carry the dream through Pulse in the west, Voice in the north and Sight in the east.', [{ type: 'signal', signal: WAKE_SIGNAL, searchObjects: RELAYS.map((relay) => relay.id), inOrder: true, label: 'Carry the dream through all three wards' }], {
      fieldNote: 'You have 45 seconds to reach each relay before the dream goes out. If it does, start again at Pulse.',
    }),
    step('blink', 'Something keeps shutting the dream’s eyes. Contain a Borrowed Blink in the middle ward.', [{ type: 'contain', creatureId: 'c4-blink', count: 1, label: 'Contain a Borrowed Blink' }]),
    step('bed', 'Put the dream back at Bed 08.', [use('c4-bed', 'Return the dream')], {
      onComplete: [note('For a second you are standing in it. A blue door, the sea, and other people’s furniture stacked up to the ceiling. An old man sits on the stairs with his hat on his knees. “I did knock,” he says.')],
    }),
    step('landlady', 'Go up to Oriel, on the rental ward, and decide what to do about the visitor.', [handTo(DECIDED, 'dreamer-oriel', 'Decide about the visitor')]),
  ],
  ...paid([scrip(60), questPay('psionics', 12, 2)], [give(WAKE_AERIAL.id)], ['Wake Aerial, a long-range psionic weapon']),
};

export const DREAM_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'dreamer-oriel',
    questId: id,
    offer: {
      requires: [PEA_SEASON],
      conditions: [fighting(12)],
      notReady: 'Kez says you listen. I do need somebody who listens, but it’s dark down there and the orderlies are strict. Come back when you can look after yourself. Combat level 12, I should think.',
      text: 'Somebody else is using my dream again. It’s a small house by the sea with a blue door. It’s the only one I’ve got, and I only sold it the once. I can hear them moving the furniture.',
      accept: 'Who has it now?',
      reply: 'Mireille has it in a book. She won’t show you the book. But she has to let you down to the wards if you can describe what’s missing. That’s the policy.',
    },
    waiting: 'They’ve put a wardrobe in front of the window. I can’t see the sea.',
    done: 'I slept eight hours last night, and I got to keep them.',
  }),
  ask('clerk-mireille', id, 'describe', ['Good evening. If you are here about a missing dream, I shall need a description. People try to claim all sorts of things.'], [
    { say: 'A big red house on a hill.', reply: 'That one is very popular. It isn’t missing.' },
    { say: 'A long corridor, and I’m late for an exam.', reply: 'Everybody has that one. We stopped buying it.' },
    { say: 'A small house by the sea, with a blue door.', effects: [flag(PASS.clinic)], signal: DESCRIBED, reply: 'Oh. That one. Please take the lift. I’m not supposed to tell you this, but it’s booked every night, and always by the same gentleman. He says thank you. None of the others do.' },
  ]),
  ask('dreamer-oriel', id, 'landlady', ['I saw him too, just for a second. He isn’t a thief, is he? He’s only somebody with nowhere to dream. But it’s my house. It’s the only one I’ve got. What would you do?'], [
    { say: '“Leave a key under the mat.”', effects: [flag(CHOSE.dreamKey)], signal: DECIDED, reply: 'Thursdays. He can have Thursdays. I’ll put the big chair back by the window. He looked as if he liked it.' },
    { say: '“Change the lock.”', effects: [flag(CHOSE.dreamLocked)], signal: DECIDED, reply: 'You’re right. I know you’re right. I’m going to leave the porch light on, though. That isn’t the same as a key.' },
  ]),
  afterwards('dreamer-oriel', [
    { when: [hasFlag(CHOSE.dreamKey)], text: 'He came on Thursday. He’d brought the wardrobe back down by himself. When I got there the step was swept and there was one cup, washed, on the side.' },
    { when: [hasFlag(CHOSE.dreamLocked)], text: 'It’s quiet. I’ve got the whole house. Some nights there’s a hat on the gatepost, and I bring it in out of the rain.' },
  ]),
  after('clerk-mireille', id, 'The gentleman has sent us a card. It says “Thank you for having me.” I don’t have a procedure for that. I’ve put it on the desk, where I can see it.'),
];
