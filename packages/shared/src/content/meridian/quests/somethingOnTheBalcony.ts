import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { CHOSE, PASS } from '../flags.ts';
import { SOMETHING_ON_THE_BALCONY as id } from '../places.ts';
import { after, afterwards, atLeast, fetch, flag, give, handTo, hasFlag, note, paid, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const SUPPER: Goods = [['allotment-greens', 5], ['smoked-eel', 1]];
const FED = 'balcony:fed';

export const PLANTED = 'balcony:planted';
export const CARRIED_HOME = 'balcony:carried-home';

export const BALCONY_QUEST: QuestDefinition = {
  id,
  name: 'Something on the Balcony',
  category: 'side',
  tier: 'intermediate',
  recommendedLevel: 10,
  offeredBy: 'tenant-mae',
  summary: 'Mae grows tomatoes, beans and something that turned up by itself. Last night it knocked on the glass until she let it in.',
  needs: [...SUPPER.map(([itemId, count]) => ({ itemId, count })), { itemId: 'reed-bundle', count: 2 }, { itemId: 'culvert-trace', count: 1 }],
  unlocks: ['Quayside, Level 4 and the roof'],
  steps: [
    step('order', 'Find the plant some supper: five tray greens and a smoked eel.', [
      fetch('allotment-greens', 5, 'Bring tray greens'),
      fetch('smoked-eel', 1, 'Bring a smoked eel'),
    ]),
    step('feed', 'Take the plant’s supper to Mae, on Level 3 of Quayside.', [handTo(FED, 'tenant-mae', 'Give Mae 5 greens and a smoked eel')]),
    step('advice', 'Ask Tam about it. He gardens in Block 12, on Level 2.', [talkTo('grower-tam', 'Ask Tam')]),
    step('bud', 'Get the plant’s bud back from the signal jays.', [fetch('stolen-bud', 1, 'Recover the stolen bud', ['signal-jay'])], {
      fieldNote: 'Signal jays are level 8 and throw things. They nest near aerials, in the lofts of Narrow House over Dispatch and on the roof of the Long Cut in the Spill.',
    }),
    step('tonic', 'Mix a reed tonic at a synthesiser.', [{ type: 'craft', itemId: 'reed-tonic', count: 1, label: 'Synthesise a reed tonic' }], {
      fieldNote: 'It takes two reed bundles and a drain trace. Reeds grow along the canal walls and by Scrap Row.',
    }),
    step('graft', 'Give the plant its bud and the tonic, on the balcony in Mae’s flat.', [use('balcony-plant', 'Give the plant its bud')], {
      onComplete: [give('potted-something'), note('The bud takes. The plant shivers from root to tip, opens one blue flower and writes on the window with a wet leaf. “TIDE.” Then it climbs into its pot and waits by the door.')],
    }),
    step('tide', 'Carry the plant down to Outfall Quay and let it see the water.', [
      { type: 'signal', signal: PLANTED, label: 'Plant it on the quay', searchObjects: ['quay-planter'] },
      { type: 'signal', signal: CARRIED_HOME, label: 'Let it look, then take it home', searchObjects: ['quay-planter'] },
    ], {
      fieldNote: 'There is an empty planter on Outfall Quay, at the south end of the east bank.',
      either: true,
      outcomes: [
        [flag(CHOSE.plantQuay), note('It has put down roots before you can let go. All along the quay the outfall weed turns round to look.')],
        [flag(CHOSE.plantHome), note('It holds its flower up to the wind for a long time. Then it taps your wrist, twice, and climbs back into the pot.')],
      ],
    }),
    step('news', 'Tell Mae what it wanted.', [talkTo('tenant-mae', 'Tell Mae')]),
  ],
  ...paid([scrip(50), questPay('biochemistry', 12, 2)], [flag(PASS.quayside), take('potted-something')]),
};

export const BALCONY_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'tenant-mae',
    questId: id,
    offer: {
      conditions: [atLeast('biochemistry', 12)],
      notReady: 'I’ve got something on the balcony that needs a proper hand with plants. You’d want Biochemistry 12. I don’t say it to be rude. It might be, though.',
      text: 'It turned up by itself. I didn’t plant it and I didn’t pot it. Last night it knocked on the glass until I let it in, and this morning it had written MORE on the wall in leaf mould.',
      accept: 'More what?',
      reply: 'Five bunches of greens, I think, and something smoked. It keeps pointing at the eel shop. It’s very particular, for a weed.',
    },
    waiting: 'It’s tapping again. I’ve told it you’re coming.',
    hand: {
      stepId: 'feed',
      text: 'Is that for it? Put it down gently and mind your fingers. It doesn’t bite. It holds hands.',
      option: 'Five greens and a smoked eel.',
      goods: SUPPER,
      signal: FED,
      thanks: 'Listen to it. I’ve had lodgers with worse manners. But look, it’s drooped again already. It’s not food it wants, is it? Ask Tam in Block 12. He talks to them, and he says they answer.',
    },
    report: { stepId: 'news', text: 'The tide! All that knocking, and it was only homesick. It’s let go of the stair door, did you see? It had been holding that shut. There’s something up on four with a key to my flat, and it never said a word to me about it. It didn’t want me to worry.' },
    done: 'Tomatoes, beans and an empty pot. I water it anyway.',
  }),
  tell('grower-tam', id, 'advice', [
    'It knocked? Then it isn’t hungry, it’s lost. Has it got a bud? They can’t tell you where they’re from without the bud.',
    'It’ll be the jays. The signal ones, that nest by the aerials. They’ll take anything that blinks. Get it back, and mix a reed tonic to settle it in. The tonic’s for the plant. You can have the smell.',
  ]),
  afterwards('tenant-mae', [
    { when: [hasFlag(CHOSE.plantQuay)], text: 'I go down on Sundays and sit with it. It’s got friends now. They all lean the same way when I come round the corner.' },
    { when: [hasFlag(CHOSE.plantHome)], text: 'It’s got the good window. It’s written THANK YOU on the wall, and I haven’t the heart to paint over it.' },
  ]),
  after('grower-tam', id, 'I hear yours was a sea plant. I’ve been up and said sorry to my greens. They never told me they minded the stairs.'),
];
