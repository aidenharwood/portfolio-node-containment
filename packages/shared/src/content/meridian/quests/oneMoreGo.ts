import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk, shop, type Goods } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { PASS } from '../flags.ts';
import { ONE_MORE_GO as id } from '../places.ts';
import { ask, atLeast, beat, fetch, fighting, flag, give, handTo, note, paid, scrip, step, take, talkTo, trial, use } from './questKit.ts';

const COIL: Goods = [['induction-coil', 1]];
const FITTED = 'one-more-go:fitted';
const SAVED = 'one-more-go:saved';

export const HIGH_SCORE = gear({
  id: 'high-score', name: 'High Score', slot: 'eyes', icon: 'visor', rarity: 'restricted',
  examine: 'Jory’s old headset, cut down to a visor. The top left corner still says 1UP.',
  visual: { primary: '#5a2f8a', secondary: '#1b1430', emissive: '#53edb2' },
  stats: { accuracy: 4, cognitiveWard: 2 }, requires: { marksmanship: 20 }, value: 500, unique: true,
});

export const GO_QUEST: QuestDefinition = {
  id,
  name: 'One More Go',
  category: 'side',
  tier: 'experienced',
  recommendedLevel: 20,
  offeredBy: 'dealer-quill',
  summary: 'Jory has not lost a game in eleven weeks. He has not stood up in eleven weeks either. Quill waters him and turns him towards the window.',
  needs: [{ itemId: 'copper-wire', count: 3 }],
  unlocks: ['The Bright Room, Sim den and roof'],
  steps: [
    step('tokens', 'Get three of the old arcade tokens from the Idle Players over Screen Works.', [fetch('arcade-token', 3, 'Recover arcade tokens', ['sim-ghost'])], {
      fieldNote: 'Screen Works stands in the south-west of the Spill. The burn-in room is upstairs. Idle Players are level 20, attack on sight and fight with their heads, so shoot them.',
    }),
    step('coil', 'Wind an induction coil at a refinery.', [{ type: 'craft', itemId: 'induction-coil', count: 1, label: 'Refine an induction coil' }]),
    step('lead', 'Take the coil to Ilse, in the implant parlour over the Bright Room.', [handTo(FITTED, 'surgeon-ilse', 'Give Ilse an induction coil')]),
    step('play', 'Play Jory’s game. Quill will read you the screen.', [handTo(SAVED, 'dealer-quill', 'Reach Jory')], {
      fieldNote: 'It is an old kind of game. Be helpful, be nosy, and leave the cow alone.',
      onComplete: [flag(PASS.simDen), take('arcade-token', 3)],
    }),
    step('den', 'Go up to the Sim den and clear a way to the end machine.', [beat('sim-ghost', 4, 'Clear the Idle Players')], { fieldNote: 'The den is on Level 3 of the Bright Room, up the stairs past the parlour.' }),
    step('unplug', 'Take the headset off machine nine, gently.', [use('machine-nine', 'Unplug machine nine')], {
      onComplete: [note('PROGRESS SAVED, says the screen. Two floors down, somebody who has not moved for eleven weeks says, “Is there any toast?”')],
    }),
    step('toast', 'Go down and see Quill.', [talkTo('dealer-quill', 'See how Jory is')]),
  ],
  ...paid([scrip(110), questPay('refining', 15, 2), questPay('fortitude', 20, 2)], [give(HIGH_SCORE.id)], ['High Score, a visor']),
};

export const GO_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'dealer-quill',
    questId: id,
    chatOptions: [shop('night-cup')],
    offer: {
      conditions: [fighting(20), atLeast('refining', 15)],
      notReady: 'There’s a lad in my back room I’m worried about. I need somebody who can hold their own in the dark and wind a coil. Combat 20, Refining 15. I know how that sounds. It’s a very old-fashioned sort of problem.',
      text: 'There’s a lad called Jory asleep in my back room. He hasn’t lost a game in eleven weeks. I carried him down from the den, and I water him, and I turn him towards the window. That’s his body, and it’s fine. The rest of him’s still up there in machine nine, and it won’t come out.',
      accept: 'How do we get in?',
      reply: 'Three of the old tokens. It won’t take the new ones. You’ll find them on the idle lot, upstairs at Screen Works. People who said one more go, and meant it.',
    },
    waiting: 'He’s smiling. I don’t like it. Nobody smiles for eleven weeks.',
    notes: [{ stepId: 'lead', text: 'Take that coil up to Ilse. You want to hear what the machine’s thinking without sitting in the chair.' }, { stepId: 'den', text: 'Den’s open. The rest of them up there had one more go as well. They won’t thank you for interrupting.' }],
    report: { stepId: 'toast', text: 'He’s gone home. He walked! He had four slices of toast and asked me what month it was. Then he asked me again, just to hear it. He’s left you his high score. He says you have it, he can always get another.' },
    done: 'Jory comes in on Saturdays. He has one go. Then he looks at the clock, and he looks at me, and he goes and stands outside for a bit.',
  }),
  ask('surgeon-ilse', id, 'lead', ['You want to listen to a machine without going in. That’s sensible. The last person who went in is still warming the seat. Have you brought me a coil?'], [
    { say: 'One induction coil.', goods: COIL, signal: FITTED, reply: 'Behind the ear. Hold still. It’ll tickle, and for a day or two you may hear prices. There. Go and talk to the boy.' },
  ], 'Not yet.'),
  trial('dealer-quill', id, 'play', [
    { text: '“YOU ARE IN A FIELD. THERE IS A COW. A MAN WITH A GOLD MARK OVER HIS HEAD IS LOOKING AT YOU.” Well? What do we do?', right: 'Talk to the man.', wrong: [['Hit the cow.', '“THE COW HAS 8 HIT POINTS. YOU FEEL BAD ABOUT IT.” Everybody does that once. Again.'], ['Examine the cow.', '“IT IS A COW.” I don’t know what you were expecting.']] },
    { text: '“THE MAN NEEDS AN EGG, A POT OF FLOUR AND A BUCKET OF MILK. HE DOES NOT SAY WHY HE CANNOT FETCH THEM HIMSELF.” There’s a castle to the east.', right: 'Fetch him his egg.', wrong: [['Go to the castle.', '“THE CASTLE WILL NOT LET YOU IN. YOU HAVE NOT HELPED ENOUGH PEOPLE.” It’s a very moral sort of game.'], ['Ask him why.', '“HE LOOKS AT YOU AS IF NOBODY EVER HAS.” And now he’s back to the egg.']] },
    { text: '“THE MAN IS HAPPY. YOU MAY ENTER THE CASTLE. THERE IS A BOY ON THE THRONE. HE IS LEVEL ONE HUNDRED IN EVERYTHING.” That’s him. That’s Jory. What do we say?', right: '“What are you saving up for?”', wrong: [['“Your supper’s going cold.”', '“HE SAYS HE HAS FOOD.” He does. He’s got nine hundred eels.'], ['“You have to stop now.”', '“HE SAYS: ONE MORE GO.” We walked straight into that.']] },
    { text: '“HE SAYS HE CANNOT REMEMBER. HE SAYS THAT IF HE STOPS, IT MIGHT NOT BE HERE WHEN HE COMES BACK.” Oh, lad. What do we tell him?', right: '“It saves.”', wrong: [['“It’s only a game.”', '“HE HAS HEARD THAT ONE.” So have I. It’s never helped anybody.'], ['“You’ve already won.”', '“HE SAYS THERE IS ALWAYS ANOTHER LEVEL.” He isn’t wrong.']] },
  ], SAVED, '“IT SAVES,” he says. He’s saying it over and over. “IT SAVES.” I’ve unlocked the den. His headset’s on the end machine. Take it off gently, and mind the others.'),
];
