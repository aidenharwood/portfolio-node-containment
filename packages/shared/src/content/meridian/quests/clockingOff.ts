import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { PASS } from '../flags.ts';
import { CLOCKING_OFF as id } from '../places.ts';
import { after, atLeast, beat, fetch, fighting, flag, give, handTo, note, paid, points, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const PLATE: Goods = [['plasteel-plating', 1]];
const MENDED = 'clocking-off:whistle';

export const NIGHT_SHIFT_LAMP = gear({
  id: 'night-shift-lamp', name: 'Night Shift Lamp', slot: 'utility', icon: 'lantern', rarity: 'restricted',
  examine: 'A boiler hand’s lamp with eleven names scratched into the base. It does not need lighting.',
  visual: { primary: '#c8743a', secondary: '#33505c', emissive: '#ffd08a' },
  stats: { armor: 3, cognitiveWard: 3 }, requires: { fortitude: 25 }, value: 600, unique: true,
});

export const CLOCK_QUEST: QuestDefinition = {
  id,
  name: 'Clocking Off',
  category: 'side',
  tier: 'experienced',
  recommendedLevel: 27,
  offeredBy: 'stoker-emme',
  summary: 'The voices in the Pump Tower’s pipes are the night crew that shut W1 from the inside when the flood came. They saved the east bank, and nobody ever told them the shift was over.',
  needs: [{ itemId: 'ferro-plating', count: 1 }, { itemId: 'heavy-scrap', count: 2 }],
  unlocks: ['W1 Stillwater Works', 'Pump Tower from Level 3 to the header tanks'],
  steps: [
    step('book', 'See Dace, the duty controller, in the control room over the W1 Headhouse.', [talkTo('controller-dace', 'Ask Dace about the night crew')]),
    step('cards', 'Collect four time cards from the night crew.', [fetch('time-card', 4, 'Recover time cards', ['night-hand', 'steam-wraith'])], {
      fieldNote: 'The night hands work the two galleries of W1. They are level 26, fight with their heads and leave you alone until you start it. The ones in the steam loft of the Pump Tower have lost their patience.',
    }),
    step('valves', 'Open the two valves the crew closed, in the west and east galleries of W1.', [
      use('w1-west', 'Open the west valve'),
      use('w1-east', 'Open the east valve'),
    ], { fieldNote: 'The inspection lift goes down from the W1 Headhouse. The centre walkway joins the galleries.' }),
    step('plate', 'Refine a plasteel plate to mend the shift whistle.', [{ type: 'craft', itemId: 'plasteel-plating', count: 1, label: 'Refine plasteel plating' }]),
    step('whistle', 'Take the plate to Emme.', [handTo(MENDED, 'stoker-emme', 'Give Emme a plasteel plate')], { onComplete: [give('shift-whistle')] }),
    step('foreman', 'The Night Foreman will not let anybody go. Relieve him, in the Wet Well.', [beat('night-foreman', 1, 'Relieve the Night Foreman')], {
      fieldNote: 'He is level 28 and waits for you to begin. Step off the marked floor when he vents, and expect help from his crew at half strength.',
    }),
    step('sound', 'Sound the whistle at the pressure vessel.', [use('w1-seal', 'Sound the end of the shift')], {
      onComplete: [take('shift-whistle'), take('time-card', 4), note('One long note. All through the works the steam stops. Somebody says, “Is that it, then?” Eleven pairs of boots go past you to the lift, and there is nobody in any of them.')],
    }),
    step('count', 'Ask Vale how many came up, at the W1 turnstiles.', [talkTo('gate-vale', 'Check the count with Vale')]),
    step('quiet', 'Tell Emme to listen to the pipes.', [talkTo('stoker-emme', 'Tell Emme')]),
  ],
  ...paid([scrip(180), questPay('fortitude', 25, 2), questPay('refining', 20, 1)], [give(NIGHT_SHIFT_LAMP.id)], ['Night Shift Lamp']),
};

export const CLOCK_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'stoker-emme',
    questId: id,
    offer: {
      conditions: [fighting(25), atLeast('refining', 20), points(5)],
      notReady: 'The pipes are talking, and I think I know who it is. I can’t send just anybody. Combat 25, Refining 20, and five quest points’ worth of people who’d vouch for you.',
      text: 'The pipes have agreed on something. That’s never good. I put my ear to them last night and it’s voices. It’s the night crew. They want to know what time it is.',
      accept: 'Which night crew?',
      reply: 'The one that was on when the flood came. They shut every valve in W1 from the inside, and they saved this bank by doing it. Dace has the book, up in the Headhouse. Ask her when they finished.',
    },
    waiting: 'They keep asking the time. I told them it was late. They said they knew that, thank you.',
    notes: [{ stepId: 'plate', text: 'The shift whistle’s cracked. It can’t sound the end of anything. Bring me one good plasteel plate and I’ll patch it.' }],
    hand: {
      stepId: 'whistle',
      text: 'This is the shift whistle. It cracked the night they went in, so nobody ever blew it. Have you got the plate?',
      option: 'One plasteel plate.',
      goods: PLATE,
      signal: MENDED,
      thanks: 'There. Don’t blow it in here. Their foreman’s down in the Wet Well, and he won’t let one of them go until he’s relieved. He was always like that. My gran was married to him.',
    },
    report: { stepId: 'quiet', text: 'Nothing. It’s just water. I’d forgotten what pipes sound like when they’re only pipes. Dace has worked it out, you know. Eighty years, time and a half. She’s sent the Landlord the bill.' },
    done: 'I leave a mug out at two in the morning. It’s never touched, and I’ve never felt so well looked after.',
  }),
  tell('controller-dace', id, 'book', [
    'Eleven on the night crew. All signed in, none signed out. On paper they’ve been on overtime for eighty years. MCorp stopped counting when they saw what it would cost.',
    'You know the sixth gauge? The one that says TODAY? It’s theirs. As far as they’re concerned it’s still the same night.',
    'I’ll open the works to you, and the upper floors of Emme’s tower. Bring back their cards. If we’re going to send them home, we’ll do it properly.',
  ], { effects: [flag(PASS.works)] }),
  tell('gate-vale', id, 'count', ['Eleven out. Look at that. Eleven clicks, and I never touched it. That’s the first time this counter’s been right since they gave it to me. I think one of them patted me on the shoulder.']),
  after('controller-dace', id, 'Six valves, six readings. The sixth one says TOMORROW now. I’ve got rather fond of it.'),
  after('gate-vale', id, 'In and out, it balances. I’d been frightened of that number for years. The lift’s behind me. Go on down.'),
];
