import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, shop } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { THIRTEEN_LEFT_SHOES as id } from '../places.ts';
import { after, give, note, paid, scrip, step, take, talkTo, tell, use } from './questKit.ts';

export const ODD_BOOT = gear({
  id: 'odd-boot', name: 'Odd Boots', slot: 'feet', icon: 'boots', rarity: 'standard',
  examine: 'Two left boots. You walk in very slight circles, and nothing ever quite hits you.',
  visual: { primary: '#6b4a34', secondary: '#241a1f', emissive: '#ffb84a' },
  stats: { deflection: 2, armor: 1 }, requires: {}, value: 10, unique: true,
});

export const SHOES_QUEST: QuestDefinition = {
  id,
  name: 'Thirteen Left Shoes',
  category: 'side',
  tier: 'novice',
  offeredBy: 'sweeper-jo',
  summary: 'Thirteen left feet crossed Exchange Square last night, in step, and not one right foot with them. Jo sweeps the square and would like to know who to talk to about it.',
  unlocks: ['Greens poultices in vending machines and at food stalls'],
  steps: [
    step('trail', 'Read the three marker posts Jo has stood beside the footprints.', [
      use('jo-post-pool', 'Read the post by the pool'),
      use('jo-post-gate', 'Read the post by the Tally'),
      use('jo-post-door', 'Read the post outside the Exchange'),
    ], { fieldNote: 'All three stand on or beside Exchange Square.' }),
    step('receipt', 'The prints went into the Exchange. Ask Ilya, who calls the prices there, who bought the shoes.', [talkTo('caller-ilya', 'Ask Ilya about the shoes')]),
    step('machine', 'Find V. Machine in the workroom over Perl’s Outfitting.', [use('restless-machine', 'Listen to the machine')], {
      fieldNote: 'Perl’s is the shop with the needle still in the coat, east of the Exchange. The stairs are inside.',
      onComplete: [note('“I HAVE SOLD FORTY THOUSAND DRINKS,” says the little screen, “AND NOBODY HAS STAYED FOR ONE.” It has thirteen feet. Whenever it stops walking, it falls over.')],
    }),
    step('spare', 'Find a fourteenth left shoe. Dew, on the Rinse Row pier, hooks lost things out of the river.', [talkTo('deckhand-dew', 'Ask Dew for a left shoe')]),
    step('fit', 'Take the boot back to the machine over Perl’s.', [use('restless-machine', 'Fit the fourteenth shoe')], {
      onComplete: [take('left-boot'), note('The machine stands up straight. It walks to the stairs, thinks about them, and goes down sideways, saying sorry to every step.')],
    }),
    step('news', 'Tell Jo who has been walking on the square.', [talkTo('sweeper-jo', 'Tell Jo')]),
  ],
  ...paid([scrip(20), questPay('engineering', 1, 2)], [give(ODD_BOOT.id)], ['A pair of Odd Boots']),
};

export const SHOES_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'sweeper-jo',
    questId: id,
    offer: {
      text: 'Look at that. Left foot, left foot, left foot. Thirteen of them, all different sizes, all walking in step. I’ve swept this square for twenty years and I know a crowd when I see one. That’s not a crowd. That’s one of something.',
      accept: 'I’ll follow them.',
      reply: 'I’ve stood a post by the three best prints. Read the lot before you tell me I’m imagining things.',
    },
    waiting: 'Thirteen left feet. I’ve checked my own, before you ask.',
    report: { stepId: 'news', text: 'It went past me ten minutes ago, humming. It stopped by the river and had a good long look, and it left a drink on my barrow. No charge. Twenty years, and nobody’s ever bought me a drink.' },
    done: 'Fourteen feet, and in step. It comes out most nights to look at the water. I sweep round it.',
  }),
  tell('caller-ilya', id, 'receipt', [
    'Thirteen left shoes? I remember it because I laughed. Paid in small change, every coin of it warm.',
    'The buyer signed as V. Machine. Deliver to the workroom over Perl’s. I thought it was a surname.',
  ]),
  tell('deckhand-dew', id, 'spare', [
    'You explain about the machine. Dew listens to all of it with great respect. Then he goes to a barrel, digs down to the elbow and comes up with a boot.',
    'He writes on his palm and holds it up. “LEFT. THEY’RE ALWAYS LEFT. I DID WONDER WHO THEY WERE FOR.”',
  ], { effects: [give('left-boot')] }),
  after('outfitter-perl', id, 'My machine goes out at night now. It’s back by closing time and it wipes its feet, all fourteen of them. I’ve had worse lodgers.', [
    shop('square-outfitters'),
    { text: 'I’ve mastered a skill. Do you have my mantle?', effects: [{ type: 'grantMasteryMantles' }], next: null },
  ]),
];
