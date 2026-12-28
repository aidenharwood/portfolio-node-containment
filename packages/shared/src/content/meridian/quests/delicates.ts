import type { RecipeDefinition } from '../../../crafting/recipes.ts';
import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { ItemDefinition } from '../../../gear/items.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { CHOSE } from '../flags.ts';
import { DELICATES as id } from '../places.ts';
import { afterwards, ask, fetch, flag, give, handTo, hasFlag, note, paid, scrip, step, use } from './questKit.ts';

export const NIGHT_PATCH: ItemDefinition = {
  id: 'night-patch', name: 'Night Patch', icon: 'sheet', iconColors: ['#ff5792', '#ddfaff'],
  examine: 'Sterile cloth with a warming filament. Mina sews a tiny pink sock into each corner.',
  category: 'consumable', rarity: 'standard', maxStack: 1, value: 6,
  consumable: { kind: 'medicine', verb: 'Apply', heal: 4 },
};

export const NIGHT_PATCH_RECIPE: RecipeDefinition = {
  id: 'synthesiser:night-patch', station: 'synthesiser', skill: 'biochemistry', level: 5,
  inputs: [{ itemId: 'rag-bundle', count: 1 }, { itemId: 'trace-dust', count: 1 }, { itemId: 'allotment-greens', count: 1 }],
  output: { itemId: NIGHT_PATCH.id, count: 1 }, experience: 12, ticks: 4,
};

const TERMS: Goods = [['scrap-plating', 1], ['rag-bundle', 3]];
const SETTLED = 'delicates:settled';

export const DELICATES_QUEST: QuestDefinition = {
  id,
  name: 'Delicates',
  category: 'side',
  tier: 'novice',
  offeredBy: 'washer-mina',
  summary: 'The big drum at the Rinse Row laundry is not broken. It is on strike, and it has put its demands in writing.',
  needs: TERMS.map(([itemId, count]) => ({ itemId, count })),
  unlocks: ['Night Patches at Patch Works, for two rag bundles each'],
  steps: [
    step('demands', 'Read what the big drum has printed.', [use('fl-wash', 'Read the pillowcase in the drum')], {
      fieldNote: 'The drum stands in the laundry, a few steps from Mina.',
      onComplete: [note('DEMANDS. One: a new plate for my door, because the old one pinches. Two: three bundles of clean rag, for my dignity. Three: A NAME.')],
    }),
    step('terms', 'Meet the first two demands. Refine a scrap plate, and find three rag bundles.', [
      { type: 'craft', itemId: 'scrap-plating', count: 1, label: 'Refine a scrap plate' },
      fetch('rag-bundle', 3, 'Find clean rag'),
    ], { fieldNote: 'Bo’s Rig Lab has a refinery, with wrecks to strip on Scrap Row beside it. The trap on the Rinse Row jetty catches rags, patch jays carry them and the Bolt Exchange sells them.' }),
    step('settle', 'Take the plate and the rags to Mina, and give the drum a name.', [handTo(SETTLED, 'washer-mina', 'Bring a scrap plate and 3 rags, and name the drum')]),
    step('spin', 'Start the big drum.', [use('fl-wash', 'Start the drum')], {
      onComplete: [note('It runs like a purr. At the end of the cycle it hands you a sock you lost years ago, folded.')],
    }),
  ],
  ...paid([scrip(18), questPay('refining', 1, 2)], [give('rag-bundle', 4)], ['4 Rag Bundles']),
};

export const DELICATES_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'washer-mina',
    questId: id,
    offer: {
      text: 'The big drum’s stopped. It isn’t broken. I’ve had it in bits twice. It’s sulking. This morning it printed something on a pillowcase, and I can’t bring myself to look.',
      accept: 'I’ll look.',
    },
    waiting: 'A plate, three rags and some respect. I’ve worked for people who asked for more.',
    notes: [{ stepId: 'demands', text: 'It’s right there behind me. Read it out loud, so it knows we’re listening.' }, { stepId: 'spin', text: 'Go on, press the button. It wants you to do it.' }],
    done: 'Not a stain, not a squeak, and it says good morning.',
  }),
  ask('washer-mina', id, 'settle', ['That’s one and two. Now it wants a name, and it’s asked for you. It says I’d only call it Drum. It’s right, I would.'], [
    { say: 'Duchess.', goods: TERMS, effects: [flag(CHOSE.drumDuchess)], signal: SETTLED, reply: 'Duchess. Oh, listen, it’s purring. It’s put itself straight on to a warm wash.' },
    { say: 'Kevin.', goods: TERMS, effects: [flag(CHOSE.drumKevin)], signal: SETTLED, reply: 'Kevin. It’s thinking about it. It’s… no, it likes it. It says it always felt like a Kevin.' },
    { say: 'Madam Chair.', goods: TERMS, effects: [flag(CHOSE.drumChair)], signal: SETTLED, reply: 'Madam Chair. That’s done it. Now it wants somebody to take the minutes.' },
  ]),
  afterwards('washer-mina', [
    { when: [hasFlag(CHOSE.drumDuchess)], text: 'Duchess did forty sheets before breakfast. She won’t do dungarees any more. She says it’s not personal.' },
    { when: [hasFlag(CHOSE.drumKevin)], text: 'Kevin’s in a lovely mood. He did the whole of Block 12 last night and asked after you.' },
    { when: [hasFlag(CHOSE.drumChair)], text: 'Madam Chair has moved that we close early on Fridays. I seconded it. Well, somebody had to.' },
  ]),
];
