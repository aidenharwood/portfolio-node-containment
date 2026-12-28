import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, type Goods } from '../../catalog/dialogueKit.ts';
import { levelStepAt, questPay } from '../../catalog/questPay.ts';
import { CHOSE, PASS } from '../flags.ts';
import { BLOCK_SEVEN as id, THE_FOURTH_TOOTHBRUSH } from '../places.ts';
import { after, afterwards, ask, beat, fetch, fighting, flag, give, handTo, hasFlag, note, paid, points, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const TRACE: Goods = [['amber-trace', 2]];
const WOKEN = 'block-seven:pages';
const PLACED = 'block-seven:placed';
const PRACTICE = levelStepAt(24) * 2;

export const SEVEN_QUEST: QuestDefinition = {
  id,
  name: 'Block Seven',
  category: 'main',
  tier: 'experienced',
  recommendedLevel: 29,
  offeredBy: 'counter-fenn',
  offerRequires: [THE_FOURTH_TOOTHBRUSH],
  summary: 'The city goes from Block 6 to Block 8. Fenn asked a stranger what comes after six, and the stranger said eight, and Fenn said thank you.',
  needs: TRACE.map(([itemId, count]) => ({ itemId, count })),
  unlocks: ['Cold Store, Bunk loft'],
  steps: [
    step('box', 'Look for box seven among the unclaimed things over Deposit House.', [use('box-seven', 'Find box seven')], {
      onComplete: [give('minute-book'), note('Six. Seven. You nearly walked past it. Inside is a minute book, BLOCK 7 TENANTS’ COMMITTEE. Every page of it is blank, and every page is damp.')],
    }),
    step('tally', 'The damp smells of cold. Ask Ruun at the Cold Store who left the book.', [talkTo('clerk-ruun', 'Ask Ruun about the book')], { fieldNote: 'The Cold Store stands on the east bank, near the south bridge.' }),
    step('quorum', 'Go up to the bunk loft and collect the committee’s three badges.', [fetch('committee-badge', 3, 'Collect the committee’s badges', ['rebar-brute'])], {
      fieldNote: 'Rebar brutes are level 29, hit very hard and attack on sight. Their colour says they are open to a psi focus.',
    }),
    step('trace', 'Find two amber traces. They remember being somebody.', [{ type: 'obtainItem', itemId: 'amber-trace', count: 2, label: 'Find amber trace', carriedBy: ['sim-ghost'] }], {
      fieldNote: 'The Idle Players over Screen Works carry it. It also lies on the floors of the C4 wards at Salvage 20, if Oriel has had you let down there.',
    }),
    step('pages', 'Have Tamsin wake the pages, at Screen Works in the Spill.', [handTo(WOKEN, 'glazier-tamsin', 'Give Tamsin two amber traces')]),
    step('second', 'The last motion was never seconded. Ask Odile, in the lobby of Block 12.', [talkTo('keeper-odile', 'Read the motion to Odile')]),
    step('chair', 'The Chair does not recognise strangers. Go to the bunk loft and be recognised.', [beat('committee-chair', 1, 'Be recognised by the Chair')], {
      fieldNote: 'The Chair is level 30 and waits for you to begin. The rest of the committee does not. Leave the marked floor before the gavel lands.',
    }),
    step('motion', 'Put the motion to the meeting, at the committee table.', [use('committee-table', 'Read out the motion')], {
      onComplete: [take('minute-book'), take('committee-badge', 3), note('“That the tenants of Block 7 decline to be forgotten.” Four hands go up, and dust comes off them. “Carried,” says the Chair, very quietly. “Any other business?” There isn’t any. There are only four empty chairs.')],
    }),
    step('board', 'Go and look at the Tally with Fenn.', [handTo(PLACED, 'counter-fenn', 'Decide who should know')]),
  ],
  ...paid([scrip(200), questPay('fortitude', 24, 2)], [{ type: 'grantStyleExperience', amount: PRACTICE }], [`${PRACTICE} XP in the style you fight with`]),
};

export const SEVEN_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'counter-fenn',
    questId: id,
    offer: {
      requires: [THE_FOURTH_TOOTHBRUSH],
      conditions: [fighting(22), points(8)],
      notReady: 'You found Suri’s lad. I heard the board tick. I’ve got a bigger question than that, but it goes somewhere rough. Come back at combat 22, with eight quest points behind you.',
      text: 'It was a slow night, so I counted buildings. Block 5, Block 6, Block 8. I went round again. Block 6, Block 8. So I asked a man what comes after six, and he said eight. And I heard myself say thank you.',
      accept: 'Where is Block 7?',
      reply: 'That’s what I’d like to know, while I still know to ask it. Deposit House keeps what nobody claims, up the stairs. All the boxes are numbered. Go and see whether they go from six to eight.',
    },
    waiting: 'Six, seven, eight. Six, seven, eight. I’ve got it written on my cuff. It keeps trying to come off.',
    done: 'Six, seven, eight. I say it to people in the street. They say it back, and then they stop walking.',
  }),
  tell('clerk-ruun', id, 'tally', [
    'That book? That’s the four upstairs. They walked in the night their building came down. They were covered in dust, and they asked if they could finish their meeting. I said they could have the loft until morning.',
    'That was… I’ve frost on me that’s younger than that. The count’s still four. I’ve never been able to put them down as goods and I’ve never been able to put them down as guests.',
    'Go up if you must. They don’t like being interrupted, and they’re more building than men these days. Knock first.',
  ], { effects: [flag(PASS.bunkLoft)] }),
  ask('glazier-tamsin', id, 'pages', ['It isn’t blank. It’s asleep. A page is only a very slow screen, and I wake screens. I’ll need something that remembers being somebody. Have you got any amber?'], [
    { say: 'Two amber traces.', goods: TRACE, signal: WOKEN, reply: 'Here it comes. “Present, four. Apologies from G. Marsh, caretaker, who has gone up to the Relay to sort it all out.” Then there’s a motion. It’s been proposed, and nobody has seconded it. They can’t close the meeting. That’s the rule. Who else lived there? Try somebody old who keeps a lot of keys.' },
  ], 'Not yet.'),
  tell('keeper-odile', id, 'second', [
    'Seconded by whom, dear? It’d have to be somebody who lived there. I’m sure I don’t know anybody who… Floor polish. Why can I smell floor polish?',
    'There was a man who did the brass on Sundays. He let me hold the tin. I was six. I was six years old, and I lived on the second floor of, of…',
    'Block Seven. Give me that book. Give me a pen. “Seconded. Odile, second floor back.” There! Eighty years I’ve been late for that meeting. You go and tell them.',
  ]),
  ask('counter-fenn', id, 'board', ['Did you hear it? Ninety-six, all at once, the whole board clattering like rain! And there’s a gap in the skyline by the canal that I’ve been walking round all my life. I don’t want to lose it again. Who do we tell?'], [
    { say: '“Let Lio sing it.”', effects: [flag(CHOSE.sevenSung)], signal: PLACED, reply: 'A song. Yes. You can scrape a page. I’d like to see him scrape a tune.' },
    { say: '“Put it in the register.”', effects: [flag(CHOSE.sevenFiled)], signal: PLACED, reply: 'In ink, with Noll’s stamp on it. Let him try and lift that. I’ll stand over it myself.' },
  ]),
  afterwards('busker-lio', [{ when: [hasFlag(CHOSE.sevenSung)], text: 'I’ve got a new one. It’s called “Any Other Business”. Ninety-six names, and it rhymes twice. People have started leaving a gap for the ones they knew.' }]),
  afterwards('archivist-noll', [{ when: [hasFlag(CHOSE.sevenFiled)], text: 'Block 7, ninety-six persons, in ink. Something tried to scrape it on Wednesday. It broke its nail.' }]),
  after('keeper-odile', id, 'Second floor back. I’d a rug with a boat on it. I remembered that this morning, doing the stairs, and I had to sit down on them. It was a very good rug.'),
  after('clerk-ruun', id, 'I’ve put them down as guests. Four, checked out. I don’t mind telling you that I’ve left the beds made up.'),
];
