import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { completed, questTalk, shop, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { CHOSE, PASS } from '../flags.ts';
import { GOOD_DOG as id } from '../places.ts';
import { afterwards, ask, atLeast, fetch, flag, give, handTo, hasFlag, paid, scrip, step, take, talkTo, tell } from './questKit.ts';

const PLATES: Goods = [['ferro-plating', 2]];
const MENDED = 'good-dog:mended';
const HOME = 'good-dog:home';

export const DOG_QUEST: QuestDefinition = {
  id,
  name: 'Good Dog',
  category: 'side',
  tier: 'intermediate',
  recommendedLevel: 8,
  offeredBy: 'scaler-hask',
  summary: 'A guard hound comes into Bolt House every night, stands on the scale, waits to be told a number and leaves. Its contract ran out nine years ago and nobody has told it.',
  needs: [{ itemId: 'silt-iron', count: 4 }],
  unlocks: ['Customs House, Holding', 'Ferro weapons at Bo’s Rig Lab'],
  steps: [
    step('tag', 'Get the hound’s contract tag back from the pack upstairs in Bolt House.', [fetch('contract-tag', 1, 'Recover the contract tag', ['stray-hound'])], {
      fieldNote: 'Stray hounds are level 6 and attack on sight. They have the two floors over Hask’s scales. Several of them may have had the tag to play with.',
    }),
    step('contract', 'Have Pell read the tag, at Customs House on the east bank.', [talkTo('officer-pell', 'Show Pell the tag')]),
    step('small-one', 'Find the small one, in Flat B of Slip House in the Spill.', [talkTo('tenant-roan', 'Ask Roan about the hound')], { fieldNote: 'Roan lives on Level 3.' }),
    step('plates', 'Refine two ferro plates to mend the hound with.', [{ type: 'craft', itemId: 'ferro-plating', count: 2, label: 'Refine ferro plating' }], {
      fieldNote: 'Each plate takes two silt iron at any refinery. The dredge winches bring it up at Salvage 10, hounds sometimes carry it and the Exchange trades in it.',
    }),
    step('catch', 'Bring the hound in alive. He is the one in Bolt House who sits down when he sees the ball.', [{ type: 'contain', creatureId: 'stray-hound', count: 1, label: 'Contain the hound' }], {
      fieldNote: 'Wear him down until you hold fire, then click him again.',
    }),
    step('mend', 'Give Hask the plates.', [handTo(MENDED, 'scaler-hask', 'Give Hask 2 ferro plates')]),
    step('home', 'Take the hound home to Roan, and tell him what he is waiting to hear.', [handTo(HOME, 'tenant-roan', 'Take him home')]),
    step('weight', 'Tell Hask how it went.', [talkTo('scaler-hask', 'Tell Hask')]),
  ],
  ...paid([scrip(60), questPay('refining', 10, 2), questPay('fortitude', 8, 1)], [flag(PASS.holding), take('contract-tag'), take('rubber-ball')]),
};

export const DOG_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'scaler-hask',
    questId: id,
    chatOptions: [shop('bolt-exchange')],
    offer: {
      conditions: [atLeast('refining', 10)],
      notReady: 'There’s a hound comes in at night that wants mending. It’d take ferro plate to do it. Come back when you can refine some. That’s Refining 10.',
      text: 'He’s a guard unit. Comes in at two every morning, gets on the scale, looks at me until I say the number, and goes. Thirty-one kilos. Same every night. I think it’s the only thing anybody ever says to him.',
      accept: 'Whose is he?',
      reply: 'It’d be on his tag, but he’s lost it. The pack upstairs have it. They think it’s a toy. Mind yourself, they’re not all like him.',
    },
    waiting: 'He was in again last night. I told him thirty-two, as a treat.',
    hand: {
      stepId: 'mend',
      text: 'He walked in by himself, next to you! Look at the state of that shoulder. Have you got the plate?',
      option: 'Two ferro plates.',
      goods: PLATES,
      signal: MENDED,
      thanks: 'Hold his head. There. There’s a lad. He never made a sound. Right, off you go, the pair of you. He knows the way.',
    },
    report: { stepId: 'weight', text: 'He never got on the scale tonight. He put one paw on it, for old times’ sake, and went. Pell sent word, by the way. If you can bring that one home, you can go up to Holding. Nobody else will feed them.' },
    done: 'He looks in on Thursdays. I tell him the number. He’s put on two kilos and he’s very proud of it.',
  }),
  tell('officer-pell', id, 'contract', [
    'An MCorp guard contract. Let me see. “Slip House, Flat B. GUARD THE SMALL ONE. UNTIL RELIEVED.” Dated nine years ago, for one year.',
    'It expired, you see, but nobody relieved him. So he’ll still be guarding. He’ll have got very worried, not knowing where to stand.',
  ]),
  tell('tenant-roan', id, 'small-one', [
    'Flat B, that’s me. What small one? I’m on nights, I haven’t got any… Biscuit? They told me he’d been scrapped. I was eight. He used to walk me to the tram and wait for the doors.',
    'Take this. He won’t come to his name, he never did. He’ll come to the ball.',
  ], { effects: [give('rubber-ball')] }),
  ask('tenant-roan', id, 'home', ['He’s sitting on my feet. He’s looking at the door and he’s looking at you. It’s the contract, isn’t it? He’s waiting to be told. You tell him. He came in with you.'], [
    { say: '“You’re relieved, Biscuit. Good dog.”', effects: [flag(CHOSE.dogRelieved)], signal: HOME, reply: 'He’s looked at you. He’s looked at me. And down he goes, all at once, like a dropped coat. Nine years. He’s snoring.' },
    { say: '“Stay, Biscuit. Good dog.”', effects: [flag(CHOSE.dogStays)], signal: HOME, reply: 'Straight back up, ears and everything, and off to stand by the door. Well. I always did sleep better when he did that.' },
  ], 'In a minute.'),
  afterwards('tenant-roan', [
    { when: [hasFlag(CHOSE.dogRelieved)], text: 'He sleeps on the good chair. If the ceiling creaks he opens one eye, and then he remembers, and shuts it.' },
    { when: [hasFlag(CHOSE.dogStays)], text: 'Nobody’s got past that door in weeks, including the rent man. I bring him his ball at the end of the shift.' },
  ]),
  afterwards('officer-pell', [{ when: [completed(id)], text: 'Holding is up the stairs. They bark, they bite, and the paperwork says they were all somebody’s. Do be polite to them.' }]),
];
