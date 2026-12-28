import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, shop, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { ONE_PLACE_EXTRA as id } from '../places.ts';
import { fetch, handTo, note, paid, scrip, step, talkTo, use } from './questKit.ts';

const ORDER: Goods = [['smoked-eel', 1], ['allotment-greens', 2], ['day-old-loaf', 1]];
const SERVED = 'one-place-extra:order';

export const PLACE_QUEST: QuestDefinition = {
  id,
  name: 'One Place Extra',
  category: 'side',
  tier: 'novice',
  offeredBy: 'cook-baptiste',
  summary: 'The Long Table seats sixty and lays sixty-one places. Tonight the guest who never comes has sent a menu.',
  needs: ORDER.map(([itemId, count]) => ({ itemId, count })),
  unlocks: ['Glowpot and eel pie at every Night Cup'],
  steps: [
    step('menu', 'Get what the guest ordered: a smoked eel, two tray greens and a loaf from yesterday.', [
      fetch('smoked-eel', 1, 'Bring a smoked eel'),
      fetch('allotment-greens', 2, 'Bring tray greens'),
      fetch('day-old-loaf', 1, 'Bring a day-old loaf'),
    ], { fieldNote: 'Greens grow in the Ration Garden, west of the square. There are eel traps at Riverside and cookers inside the Long Table. The street stalls on the square sell loaves.' }),
    step('order', 'Take the order to Baptiste.', [handTo(SERVED, 'cook-baptiste', 'Give Baptiste an eel, 2 greens and a loaf')]),
    step('serve', 'Carry supper out to the extra place on the terrace, beside the Long Table.', [use('extra-place', 'Lay the extra place')], {
      onComplete: [note('You look round for a fork. When you look back the plate is clean. There is a tip under it, and a note. “Lovely. See you last week.”')],
    }),
    step('tip', 'Tell Baptiste what the guest said.', [talkTo('cook-baptiste', 'Show Baptiste the note')]),
  ],
  ...paid([scrip(24), questPay('biochemistry', 1, 2)]),
};

export const PLACE_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'cook-baptiste',
    questId: id,
    chatOptions: [shop('night-cup')],
    offer: {
      text: 'Sixty seats, and every night I lay sixty-one. It’s the rule of the house, and nobody knows whose rule. Tonight number sixty-one sent me a menu.',
      accept: 'What does it want?',
      reply: 'One smoked eel, two greens and bread from yesterday. It’s very firm about yesterday. I’d go myself, but if I leave the pot it sulks.',
    },
    waiting: 'Eel, greens, yesterday’s bread. I’ll say this for the guest. Never once been late.',
    hand: {
      stepId: 'order',
      text: 'Let me smell. Yes. That’s the order, down to the crumbs.',
      option: 'Here’s the order.',
      goods: ORDER,
      signal: SERVED,
      thanks: 'Now you carry it out. The end of the terrace, by itself. I’ve laid that place for thirty years and I’ve never had the nerve to stay and watch.',
    },
    notes: [{ stepId: 'serve', text: 'Out on the terrace, the place with the good fork. Put it down and don’t stare.' }],
    report: { stepId: 'tip', text: '“See you last week.” And a tip! Thirty years, and the first word I get is a compliment. I’m putting pie on the menu. It feels like a day for pie.' },
    done: 'Sixty-one covers tonight. I gave the last one a napkin.',
  }),
];
