import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { THE_LATE_MR_HALDEN as id } from '../places.ts';
import { ask, give, handTo, paid, scrip, step, take, talkTo, tell } from './questKit.ts';

const STAMPED = 'the-late-mr-halden:stamped';

export const HALDEN_QUEST: QuestDefinition = {
  id,
  name: 'The Late Mr Halden',
  category: 'side',
  tier: 'novice',
  offeredBy: 'tenant-halden',
  summary: 'Old Halden has had a letter to say that he died on Tuesday and that there is a fee. He was in on Tuesday. He would have noticed.',
  unlocks: ['The start of The Fourth Toothbrush, and with it the long story', 'The Second Coat at Perl’s Outfitting'],
  steps: [
    step('registry', 'Take Halden’s letter to Oda at the MCorp Registry.', [talkTo('registrar-oda', 'Show Oda the letter')], {
      fieldNote: 'The Registry stands on the north side of Meridian Central, west of the station. Oda has the front desk.',
    }),
    step('proof', 'Get proof that Halden is alive: a pulse from Sab and a witness in Suri.', [
      talkTo('medic-sab', 'Ask Sab for a pulse'),
      talkTo('tenant-suri', 'Ask Suri to be a witness'),
    ], { fieldNote: 'Both are in Halden House. Sab has the clinic on the ground floor, and Suri lives on Level 3.' }),
    step('stamp', 'Go back to Oda and choose a stamp.', [handTo(STAMPED, 'registrar-oda', 'Choose the right stamp')]),
    step('news', 'Tell Halden the good news, on Level 2 of Halden House.', [talkTo('tenant-halden', 'Tell Halden he is alive')]),
  ],
  ...paid([{ ...scrip(30), line: '30 Scrip, being the fee, refunded' }, questPay('fortitude', 1, 2)], [take('halden-letter')]),
};

export const HALDEN_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'tenant-halden',
    questId: id,
    offer: {
      text: 'I’ve had a letter. It says I died on Tuesday and there’s a fee. I was in on Tuesday! I’d have noticed somebody dying.',
      accept: 'That can’t be right.',
      gives: [give('halden-letter')],
      reply: 'Take it to the Registry for me, would you? I’d go myself, but they’ve cancelled my tram pass.',
    },
    waiting: 'Still alive, before you ask. I checked at ten and I’ll check again at eleven.',
    report: { stepId: 'news', text: 'Born on Tuesday? Then I’m nought! Do you know the rent on somebody who’s nought? Nothing! They’ll have to wait until I’m eighteen! Go up and tell Suri. She could do with a laugh. She’s been counting things, that girl, and it won’t come out.' },
    done: 'Three weeks old and already a nuisance to the authorities. Have you been up to see Suri?',
  }),
  tell('registrar-oda', id, 'registry', [
    'Halden, Halden. Here we are. Deceased on Tuesday, by clerical error. It doesn’t say whose.',
    'I can’t simply un-decease the man. I need a pulse, certified by a medic, and a neighbour to swear that it’s his.',
  ]),
  tell('medic-sab', id, 'proof', ['Old Halden? I took his pulse this morning. It was complaining. I can certify one heartbeat, at that address, in a bad mood.']),
  tell('tenant-suri', id, 'proof', ['Dead? He bangs on his ceiling with a broom every night at ten. We’re the ceiling. Give it here, I’ll sign. Dead people don’t have that kind of rhythm.']),
  ask('registrar-oda', id, 'stamp', ['A heartbeat and a broom. That’s very thorough. Now, I’ve three stamps. BORN, MOVED, and this one, which I never use and which is always wet. Which would you like?'], [
    { say: 'MOVED.', reply: 'Moved where? If I put “downstairs”, his post goes there for ever.' },
    { say: 'The wet one.', reply: 'No. I don’t know why I offered. Please choose another.' },
    { say: 'BORN.', signal: STAMPED, reply: 'Born, Tuesday. It’s the only way back in that I’ve got. Congratulations, it’s a boy. He weighs eleven stone.' },
  ]),
];
