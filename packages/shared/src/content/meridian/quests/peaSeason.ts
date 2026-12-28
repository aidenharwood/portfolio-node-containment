import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { PEA_SEASON as id } from '../places.ts';
import { ask, give, handTo, paid, scrip, step, take, talkTo } from './questKit.ts';

const FINCH = 'pea-season:finch';
const AMBROSE = 'pea-season:ambrose';
const CASS = 'pea-season:cass';

export const PEA_QUEST: QuestDefinition = {
  id,
  name: 'Pea Season',
  category: 'side',
  tier: 'novice',
  offeredBy: 'alarm-kez',
  summary: 'Kez wakes people for the early tram by throwing peas at their windows. Kez has hurt that arm, there are three sleepers on the list, and none of them is an ordinary sleeper.',
  unlocks: ['The start of Somebody Else’s Dream'],
  steps: [
    step('wake', 'Wake Finch, Ambrose and Cass in time for the early tram. Listen to each of them first.', [
      handTo(FINCH, 'dozer-finch', 'Wake Finch, over the bar in Market House'),
      handTo(AMBROSE, 'sleeper-ambrose', 'Wake Ambrose, on Level 2 of Pillow House'),
      handTo(CASS, 'tenant-cass', 'Wake Cass, on Level 3 of Court 36'),
    ], { fieldNote: 'Take them in any order. Finch sleeps in Floodline, by the canal. The other two are in the Spill, near Kez.' }),
    step('back', 'Tell Kez the list is done.', [talkTo('alarm-kez', 'Tell Kez')]),
  ],
  ...paid([scrip(26), questPay('marksmanship', 1, 2)], [take('bag-of-peas')]),
};

export const PEA_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'alarm-kez',
    questId: id,
    offer: {
      text: 'Don’t make me laugh, it’s my throwing arm. I’ve got three sleepers booked for the early tram and one good elbow. You’ve got two. I’ll lend you the bag.',
      accept: 'How hard can it be?',
      gives: [give('bag-of-peas')],
      reply: 'Finch thinks he’s already up. Ambrose talks in his sleep. Cass has dreamt her way through two fires. A pea won’t do it for any of them. Listen first, then decide.',
    },
    waiting: 'Finch over the bar, Ambrose in Pillow House, Cass in Court 36. It isn’t about the pea. It never was.',
    report: { stepId: 'back', text: 'All three on the platform, and Ambrose early! Nineteen years I’ve been at this, and I never thought of answering them. You’ve got the ear for it. Oriel at the clinic could do with somebody like you. Upstairs, bed two. He’s lost something in his sleep.' },
    done: 'Arm’s better, thanks. I still talk to them first now. You’ve ruined me for peas.',
  }),
  ask('dozer-finch', id, 'wake', ['His eyes are open. “I’m up,” says Finch. “I’ve been up for hours. I’m on the tram already. Look at that view.” He is lying down.'], [
    { say: 'Throw a pea.', reply: 'It bounces off his forehead. “Hail,” says Finch, delighted.' },
    { say: '“Tickets, please.”', signal: FINCH, reply: 'He sits bolt upright, patting his pockets. “I had it a minute ago. I had it… oh. Oh, I’m in bed.” He has gone before you can say good morning.' },
    { say: '“Wake up, you’re dreaming.”', reply: '“That’s what the last conductor said,” says Finch, and turns over.' },
  ]),
  ask('sleeper-ambrose', id, 'wake', ['“I’m first shift,” says Ambrose, with his eyes shut. “I get up when second shift comes in. That’s the rule. You haven’t seen them, have you?”'], [
    { say: '“The tram’s here.”', reply: '“Not my tram,” says Ambrose. “Mine’s the one after second shift.”' },
    { say: 'Throw two peas.', reply: 'He catches both of them, fast asleep, and eats them.' },
    { say: '“Second shift, reporting in.”', signal: AMBROSE, reply: '“About time,” says Ambrose. He opens his eyes, shakes your hand and walks out with his boots already on. He has been ready for eleven hours.' },
  ]),
  ask('tenant-cass', id, 'wake', ['Cass is asleep standing up, one hand through a strap that isn’t there. “Wake me at my stop,” she mumbles. You get the feeling it has been the next stop for some time.'], [
    { say: '“Court 36. All change, please.”', signal: CASS, reply: 'Her eyes open on the word change. “That’s me.” She steps off the bed as if it were still moving, and thanks the driver.' },
    { say: 'Shake the capsule.', reply: 'She sways with it, like somebody who knows the line.' },
    { say: 'Throw the whole bag.', reply: 'It takes you four minutes to pick them all up. She smiles in her sleep.' },
  ]),
];
