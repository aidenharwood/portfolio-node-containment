import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { completed, questTalk, say, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { CHOSE } from '../flags.ts';
import { THE_RIVER_COMES_IN, THE_THIRD_BOAT as id } from '../places.ts';
import { after, afterwards, ask, atLeast, flag, give, handTo, hasFlag, note, paid, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const BRASS: Goods = [['brass-fittings', 4]];
const CAST = 'third-boat:cast';
const ANSWERED = 'third-boat:answered';

export const BOAT_QUEST: QuestDefinition = {
  id,
  name: 'The Third Boat',
  category: 'side',
  tier: 'intermediate',
  recommendedLevel: 10,
  offeredBy: 'warden-isk',
  offerRequires: [THE_RIVER_COMES_IN],
  summary: 'The Harbour Watch has three boats on its radar and two in the river. The third one keeps a timetable.',
  unlocks: ['The Constance, a night ferry between Riverside, Rinse Row and Outfall Quay'],
  steps: [
    step('radar', 'Watch the radar in the room over Isk’s desk.', [use('watch-scope', 'Watch the radar')], {
      onComplete: [note('22:00, off the lock gates. 22:20, Riverside. 23:00, the Outfall. The third boat is on time. It was on time last night, and every night as far as the paper goes back.')],
    }),
    step('list', 'Ask Otti at the Ferry House what sails at ten at night.', [talkTo('purser-otti', 'Ask Otti about the 22:00')], { fieldNote: 'The Ferry House stands on the west bank, beside the Rinse Row pier.' }),
    step('gates', 'Ask Lida about the lock gates. Her family kept them.', [talkTo('tenant-lida', 'Ask Lida about the gates')], { fieldNote: 'Lida lives on Level 2 of Sluice House, on the east bank.' }),
    step('brass', 'Salvage four brass fittings from the old sluice gear at the Outfall.', [{ type: 'gather', itemId: 'brass-fittings', count: 4, label: 'Salvage brass fittings' }], {
      fieldNote: 'The gear lies in the Outfall, among stray sentries. They are level 3 and leave you alone.',
    }),
    step('cast', 'Ask Emme to cast the brass into a bell, in the boiler room of the Pump Tower.', [handTo(CAST, 'stoker-emme', 'Give Emme 4 brass fittings')]),
    step('ring', 'Hang the bell on the roof of Sluice House and ring it.', [use('sluice-bell', 'Ring the bell')], {
      onComplete: [take('harbour-bell'), note('The bell says one word, twice. Down on the water the fog folds back like a sheet, and a ferry comes through the welded gates with every window lit.')],
    }),
    step('answer', 'The Constance is waiting to be told. Go down to Lida.', [handTo(ANSWERED, 'tenant-lida', 'Answer the Constance')]),
    step('count', 'Tell Isk to count again.', [talkTo('warden-isk', 'Tell Isk')]),
  ],
  ...paid([scrip(70), questPay('salvage', 15, 2), questPay('psionics', 8, 1)], [take('passenger-list')]),
};

export const BOAT_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'warden-isk',
    questId: id,
    offer: {
      requires: [THE_RIVER_COMES_IN],
      conditions: [atLeast('salvage', 15)],
      notReady: 'Lio sent you? Good. I’ve a question about a boat, but the answer’s going to need somebody who can strip old sluice gear. Come back at Salvage 15.',
      text: 'Three on the radar and two in the river. I’ve sworn at it, I’ve hit it and I’ve had it cleaned. Go up and look at the scope for me. Then come down and tell me I’m tired.',
      accept: 'I’ll take a look.',
    },
    waiting: 'Still three. Still two. I salute the empty berth now, in case it’s rude not to.',
    report: { stepId: 'count', text: 'Three on the radar. Three in the river. I counted them twice, and then I had to sit down. You’re on her list, you know. She’ll stop for you at any pier she ever called at.' },
    done: 'Three and three. I still salute. It turns out somebody was saluting back.',
  }),
  tell('purser-otti', id, 'list', [
    'The twenty-two hundred? There hasn’t been a twenty-two hundred since the flood. That was the Constance. She went out for the last sixty-one, off the low roofs, and when she came back the lock was shut.',
    'Here’s her list. Sixty-one names. We’ve always hung a strap for them. Nobody ever told us to. Ask Lida, in Sluice House. It was her people who had the gates.',
  ], { effects: [give('passenger-list')] }),
  tell('tenant-lida', id, 'gates', [
    'My great-grandmother shut them. The water was coming, and there were four thousand people on this side. She knew the boat was out. She rang the bell, so they’d know it was on purpose. Then the bell went into the river, and so did everything else.',
    'They open every night at ten. They’re welded, and they open, and I lie there and listen. But she never comes in. A boat can’t enter a lock until somebody rings. That’s the rule, and there isn’t a bell.',
    'The old gear is still lying at the Outfall. That was good brass. Emme could make it sing.',
  ]),
  {
    id: 'stoker-emme',
    entries: [
      { node: 'brass', conditions: [{ type: 'questActive', questId: id, stepId: 'cast' }] },
      { node: 'rang', conditions: [completed(id)] },
    ],
    nodes: {
      brass: {
        speaker: 'npc',
        text: 'That’s sluice brass. That’s off the old lock. What do you want it to be?',
        options: [
          { text: 'A bell.', conditions: BRASS.map(([itemId, count]) => ({ type: 'hasItem' as const, itemId, count })), effects: [...BRASS.map(([itemId, count]) => ({ type: 'takeItem' as const, itemId, count })), give('harbour-bell'), { type: 'emitSignal', signal: CAST }], next: 'cast' },
          { text: 'I’m four fittings short.', next: null },
        ],
      },
      cast: say('I’ve never cast a bell. Stand back. No, further. There. Oh, she’s got a voice on her. Take her up on the roof before I get fond.'),
      rang: say('I heard her, right through the wall. The pipes went quiet to listen. They never do that for me.'),
    },
  },
  ask('tenant-lida', id, 'answer', [
    'I can see her. She’s holding, just off the steps. They’re all at the windows, all sixty-one. They’re waiting to be told whether they can come in.',
    'I can’t do it. It was us who shut them out. You say it. Say it out of the window. They’ll hear.',
  ], [
    { say: '“Come in. You’re home.”', effects: [flag(CHOSE.boatDocked)], signal: ANSWERED, reply: 'They’re coming ashore. They’re so quiet. They’re wiping their feet! There’s an old woman on the steps holding the rope for them, and I’ve got a photograph of her upstairs.' },
    { say: '“Sail on. The gates will be open.”', effects: [flag(CHOSE.boatSails)], signal: ANSWERED, reply: 'She’s sounding her horn. They’re waving, every one of them. They’re not lost. They’re just on the twenty-two hundred. They’ll be back tomorrow, and I’ll be up there to ring.' },
  ], 'Give me a moment.'),
  afterwards('tenant-lida', [
    { when: [hasFlag(CHOSE.boatDocked)], text: 'I sleep right through ten o’clock now. There’s a wet footprint on the stairs sometimes. Going up. They never come down again, and I think that’s nice.' },
    { when: [hasFlag(CHOSE.boatSails)], text: 'I ring at ten. She answers. We’ve got quite good at it. My great-grandmother would have cried, and then she’d have corrected my timing.' },
  ]),
  after('purser-otti', id, 'The Constance is on the board again. We’ve kept the extra strap. You never know, do you? Somebody might still be on their way.'),
];
