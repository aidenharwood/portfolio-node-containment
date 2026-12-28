import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { CENTRAL, THE_RIVER_COMES_IN as id } from '../places.ts';
import { handTo, note, paid, reach, scrip, step, talkTo, tell, trial, use } from './questKit.ts';

const LAMPS = '“Lamps on the water, all in a row.”';
const MIDNIGHT = '“Midnight’s a boat with nobody rowing.”';
const STAIRS = '“Eleven go up and twelve come down.”';
const SUNG = 'the-river-comes-in:order';

export const RIVER_QUEST: QuestDefinition = {
  id,
  name: 'The River Comes In',
  category: 'side',
  tier: 'novice',
  offeredBy: 'busker-lio',
  summary: 'Lio plays the same song on the square every night, and tonight there is a hole in the middle of it. Three people are humming a line each. None of them has noticed.',
  unlocks: ['The start of The Third Boat'],
  steps: [
    step('lines', 'Find the three missing lines. Tobi, Rae and the old call box each have one.', [
      talkTo('presser-tobi', 'Listen to Tobi, over Washers’ Row'),
      talkTo('line-rae', 'Listen to Rae, outside Floodline Station'),
      use('fl-horn', 'Play the call box on the Rinse Row pier'),
    ], { fieldNote: 'Take them in any order. Notice what time of day each line belongs to.' }),
    step('order', 'Help Lio put the three lines in the right order.', [handTo(SUNG, 'busker-lio', 'Put the song together')], {
      fieldNote: 'Rae sings hers when the lamps come on. The call box rang twelve bells. Tobi sings his on the way home, when the night is over.',
    }),
    step('steps', 'Stand at Riverside, on the south side of the square, while Lio plays.', [reach(CENTRAL, 'riverside', 'Listen from Riverside')], {
      fieldNote: 'If you are down there already, walk up to the square and back.',
      onComplete: [note('The music carries down from the square. On the chorus the river climbs three steps, very softly, touches your boots and goes home.')],
    }),
    step('encore', 'Tell Lio what the river did.', [talkTo('busker-lio', 'Tell Lio')]),
  ],
  ...paid([scrip(22), questPay('psionics', 1, 2)]),
};

export const RIVER_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'busker-lio',
    questId: id,
    offer: {
      text: 'I’ve lost the middle of my song. I had the start of it last night and I’ve still got the end, and in between there’s a hole the size of three lines. People are humming them. They don’t know they’re doing it.',
      accept: 'Who’s humming?',
      reply: 'Tobi, who presses shirts over Washers’ Row. Rae, up at Floodline Station. And there’s an old call box on the pier that sings to itself. Listen out for when they sing it, not just what.',
    },
    waiting: 'Tobi, Rae and the call box. I’d go, but if I stop playing the pigeons lose the thread.',
    notes: [{ stepId: 'steps', text: 'Down on the steps, by the water. It only works if somebody’s there for it to come in to.' }],
    report: { stepId: 'encore', text: 'It came up? It did, didn’t it. I’ve only ever felt it. Isk at the Harbour Watch says the whole harbour lifts when I play, and one boat too many lifts with it. Go and ask her about that. I daren’t.' },
    done: 'It’s been the same length two nights running. I’m not sure I like it.',
  }),
  tell('presser-tobi', id, 'lines', ['Humming? Was I? It goes with the stairs. “Eleven go up and twelve come down, and nobody counts the last.” I only sing it when the night’s over and I’m on my way home.']),
  tell('line-rae', id, 'lines', ['That isn’t a song, it’s the doors closing. “Lamps on the water, all in a row.” My mother sang it when they lit the lamps, so you’d know it was evening and come in.']),
  trial('busker-lio', id, 'order', [
    { text: 'Three lines, and only one way round. How does it open?', right: LAMPS, wrong: [[MIDNIGHT, 'Too soon. You’ve sunk us before the lamps are lit.'], [STAIRS, 'That’s somebody going home. They haven’t been out yet.']] },
    { text: 'Lamps. Oh, that’s it, that’s the way in. And then?', right: MIDNIGHT, wrong: [[STAIRS, 'We’ve only just got here! Give it until midnight at least.'], [LAMPS, 'Again? It’s a song, not a tram.']] },
    { text: 'Midnight. Yes. It always went cold there. And last of all?', right: STAIRS, wrong: [[LAMPS, 'That’s how you start the next night. This one isn’t over.'], [MIDNIGHT, 'Then we’d never get home, would we?']] },
  ], SUNG, '“…and nobody counts the last.” Listen to that! Go down and stand at Riverside while I play it through. It only works if somebody’s there.'),
];
