import type { DialogueDefinition, DialogueOption } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, type Goods } from '../../catalog/dialogueKit.ts';
import { levelStepAt } from '../../catalog/questPay.ts';
import { CHOSE } from '../flags.ts';
import { BRING_BACK_THE_BOWL as id } from '../places.ts';
import { afterwards, ask, fetch, flag, handTo, hasFlag, note, paid, scrip, step, use } from './questKit.ts';

const BOWLS: Goods = [['soup-bowl', 5]];
const RETURNED = 'bring-back-the-bowl:returned';
const PRACTICE = levelStepAt(1) * 2;

const SOUP: DialogueOption = { text: 'I’d love some soup.', effects: [{ type: 'restoreIntegrity' }, note('It is hot, it is mostly barley, and it goes all the way down to your boots. You hand back the bowl.')], next: null };

export const BOWL_QUEST: QuestDefinition = {
  id,
  name: 'Bring Back the Bowl',
  category: 'side',
  tier: 'novice',
  recommendedLevel: 2,
  offeredBy: 'cook-oh',
  summary: 'The soup at Canal Court is free. The bowls are not, thirty-one of them are missing, and the trail leads to Scrap Row.',
  unlocks: ['Free soup at Canal Court that heals you completely'],
  steps: [
    step('bowls', 'Get five soup bowls back from the wire crawlers and patch jays on Scrap Row.', [fetch('soup-bowl', 5, 'Recover soup bowls', ['wire-crawler', 'patch-jay'])], {
      fieldNote: 'Scrap Row runs down the east side of the west bank. Nothing there attacks you first. Bring food, and pick up what they drop.',
    }),
    step('dish', 'Something on Scrap Row is made out of the rest of the bowls. Take a look.', [use('bowl-dish', 'Look at the thing made of bowls')], {
      onComplete: [note('Seven bowls, welded into a dish and pointed at the sky. A very small crawler sits underneath. The dish clicks, slowly, and the little one clicks back. It is ringing its mother.')],
    }),
    step('return', 'Take the bowls back to Mother Oh in Canal Court.', [handTo(RETURNED, 'cook-oh', 'Give Mother Oh 5 soup bowls')]),
  ],
  ...paid([scrip(20)], [{ type: 'grantStyleExperience', amount: PRACTICE }], [`${PRACTICE} XP in the style you fight with`]),
};

export const BOWL_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'cook-oh',
    questId: id,
    offer: {
      text: 'The soup is free. The bowl isn’t. I started the week with forty and I’m down to nine, and there’s a trail of barley all the way to Scrap Row. Something out there has my crockery.',
      accept: 'I’ll get them back.',
      reply: 'Take a weapon and something to eat. It’ll be crawlers and jays, the little sort. If one of them’s wearing a bowl as a hat, that still counts.',
    },
    waiting: 'Five would do me. Five bowls is five people.',
    done: 'Bring it back and we’ll call it even.',
    chatOptions: [SOUP],
  }),
  ask('cook-oh', id, 'return', ['Five! That’s five more suppers. And the rest? You’ve got the face of somebody who found the rest.'], [
    { say: '“One of them is ringing its mother on them.”', goods: BOWLS, effects: [flag(CHOSE.bowlSent)], signal: RETURNED, reply: 'Is it? Then it’ll want one with a lid as well, to keep the soup hot. What? You can’t ring your mother on an empty stomach.' },
    { say: '“No sign of them.”', goods: BOWLS, effects: [flag(CHOSE.bowlQuiet)], signal: RETURNED, reply: 'Hm. You’re a terrible liar, and a kind one. Sit down. There’s plenty.' },
  ], 'I’ll come back with them.'),
  afterwards('cook-oh', [
    { when: [hasFlag(CHOSE.bowlSent)], text: 'The lid came back this morning, licked clean, with a bolt in it. I think that’s a tip.', options: [SOUP] },
    { when: [hasFlag(CHOSE.bowlQuiet)], text: 'Thirty-three bowls. I’ve decided I can’t count, and I’m happier for it. Soup?', options: [SOUP] },
  ]),
];
