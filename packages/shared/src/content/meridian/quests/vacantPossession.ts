import type { DialogueDefinition, DialogueOption } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { completed, questTalk, shop, type Goods } from '../../catalog/dialogueKit.ts';
import { levelStepAt, questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { CHOSE, PASS } from '../flags.ts';
import { CLOCKING_OFF, COMPLAINTS_GO_TO_SIX, UNIT_THIRTEEN_ROOM, VACANT_POSSESSION as id } from '../places.ts';
import { after, afterwards, ask, atLeast, beat, fetch, fighting, flag, give, handTo, hasFlag, note, paid, points, reach, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const METAL: Goods = [['duralloy-plating', 3], ['gyro-stabiliser', 1]];
const CUT = 'vacant-possession:key';
const PRACTICE = levelStepAt(50) * 3;
const BEFORE = [COMPLAINTS_GO_TO_SIX, CLOCKING_OFF];

export const NAMED = 'vacant-possession:named';
export const STRUCK = 'vacant-possession:struck';

export const FRONT_DOOR_KEY = gear({
  id: 'front-door-key', name: 'Your Front Door Key', slot: 'utility', icon: 'key', rarity: 'anomalous',
  examine: 'UNIT 13, on a new brass tag. It opens one door in New Meridian, and nobody else has a copy.',
  visual: { primary: '#c79a45', secondary: '#33505c', emissive: '#ffd08a' },
  stats: { armor: 7, deflection: 7, cognitiveWard: 7 }, requires: { fortitude: 45 }, value: 3000, unique: true,
});

const HOIST: DialogueOption = { text: 'Send me up to 13.', effects: [{ type: 'teleport', districtId: 'floodline-5', position: UNIT_THIRTEEN_ROOM }], next: null };

export const VACANT_QUEST: QuestDefinition = {
  id,
  name: 'Vacant Possession',
  category: 'main',
  tier: 'grandmaster',
  recommendedLevel: 50,
  offeredBy: 'counter-fenn',
  offerRequires: BEFORE,
  summary: 'The Landlord has called in every lease in the city at once, payable on Friday, in full. He is not asking for money.',
  needs: METAL.map(([itemId, count]) => ({ itemId, count })),
  unlocks: ['MCorp Relay, roof', 'Unit 13, a home of your own, with a bed that heals you and a way up from the lobby'],
  steps: [
    step('notice', 'Read the notice on the Tally.', [use('tally', 'Read the notice to quit')], {
      onComplete: [note('NOTICE TO QUIT. TO: EVERYBODY. The signature is one long wet line. Whoever signed it has forgotten how.')],
    }),
    step('law', 'Ask Noll how you end a lease that everybody is on.', [talkTo('archivist-noll', 'Ask Noll about the first lease')]),
    step('first-lease', 'Take Lease 1 out of the pressure vessel, in the Wet Well of W1.', [use('w1-seal', 'Take Lease 1')], {
      onComplete: [give('first-lease'), note('LEASE 1. BLOCK 7, CARETAKER’S ROOM. “I, Gideon Marsh, will stand good for all of them until the water goes down.” It does not say which water.')],
    }),
    step('marsh', 'Find out who Gideon Marsh was. Ask Odile, Halden and Nook.', [
      talkTo('keeper-odile', 'Ask Odile, who held the tin'),
      talkTo('tenant-halden', 'Ask Halden, who keeps the books'),
      talkTo('broker-nook', 'Ask Nook, who keeps everything else'),
    ], { fieldNote: 'Nook has the pawnshop on the ground floor of Slip House, in the Spill.', onComplete: [give('caretakers-key')] }),
    step('metal', 'Bring three duralloy plates and a gyro stabiliser to cut a key from.', [
      fetch('duralloy-plating', 3, 'Bring duralloy plating'),
      fetch('gyro-stabiliser', 1, 'Bring a gyro stabiliser'),
    ], { fieldNote: 'Refine them at Refining 30 and 35, from hull plate and bearing steel. The Outfall has the plate and Scrap Row has the bearings. The Exchange may have both.' }),
    step('key', 'Have Juno cut the key, at Fixers’ Yard in the Spill.', [handTo(CUT, 'fixer-juno', 'Give Juno 3 duralloy plates and a gyro stabiliser')], { onComplete: [flag(PASS.roof)] }),
    step('roof', 'Go up to the roof of the MCorp Relay.', [reach('floodline-7', 'relay-71', 'Reach the roof')], { fieldNote: 'The lift stops at Level 6. The last flight is stairs. Bring the best food and medicine you can carry.' }),
    step('landlord', 'Face the Landlord.', [beat('the-landlord', 1, 'Defeat the Landlord')], {
      fieldNote: 'He is level 50. Keep off marked floor. A bailiff climbs the stairs at two thirds of his strength, and at one third he puts the lights out and comes for you by hand.',
    }),
    step('ledger', 'The first ledger is open on the roof, with a pen beside it. Finish it.', [
      { type: 'signal', signal: NAMED, label: 'Write Gideon Marsh back in', searchObjects: ['first-ledger'] },
      { type: 'signal', signal: STRUCK, label: 'Strike the Landlord out', searchObjects: ['first-ledger'] },
    ], {
      either: true,
      outcomes: [
        [flag(CHOSE.landlordNamed), note('GIDEON MARSH. The ink stays. An old man sits down on the wet roof and looks at his hands. “Are they back on their feet?” he says. You tell him yes. He asks again, to hear it.')],
        [flag(CHOSE.landlordStruck), note('You draw the line. There is a coat on the roof, and nobody in it. Already you are not sure who you came to see. Somebody was tired. You remember that somebody was very tired.')],
      ],
      onComplete: [take('first-lease'), take('caretakers-key'), note('Below you every light in the city goes out, and every one of them comes back on. The leases are only paper.')],
    }),
    step('count', 'Go down and see what the Tally says.', [talkTo('counter-fenn', 'Look at the board with Fenn')]),
    step('home', 'Suri has something to show you, and Odile has something to give you.', [
      talkTo('tenant-suri', 'Go and see Suri'),
      talkTo('keeper-odile', 'Go and see Odile'),
    ]),
  ],
  ...paid([scrip(1000), questPay('fortitude', 50, 2)], [{ type: 'grantStyleExperience', amount: PRACTICE }, give(FRONT_DOOR_KEY.id)], [`${PRACTICE} XP in the style you fight with`, 'Your Front Door Key']),
};

export const VACANT_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'counter-fenn',
    questId: id,
    offer: {
      requires: BEFORE,
      conditions: [fighting(45), atLeast('refining', 35), points(24)],
      notReady: 'The board’s started to tremble. I think something’s coming, and I think it’ll be you that has to go. Not yet. Combat 45, Refining 35 and twenty-four quest points. Take all the help you can get.',
      text: 'Look up. No, at the board. It’s going down. It isn’t the feed, you shut the feed. He’s calling them all in at once. Every lease in the city, payable Friday, in full. He isn’t asking for money.',
      accept: 'Then somebody has to go up there.',
      reply: 'Read the notice first. It’s up on the gate. You should know what you’re answering.',
    },
    waiting: 'Four hundred thousand and falling. I’m saying them out loud. It’s all I know how to do.',
    report: { stepId: 'count', text: 'It’s going up! Look at it go! I can’t count that fast. Nobody can. They’re coming up the steps at Riverside asking what day it is, and people are running. Suri was looking for you. So was Odile. She says there’s an empty hook.' },
    done: 'I don’t know what the number is today. I lost count at breakfast, and I went and had another breakfast.',
  }),
  tell('archivist-noll', id, 'law', [
    'You can’t evict a landlord. All you can do is end the lease that he holds under. That’s the first one. Lease 1. Everything else in the city hangs off it, like coats.',
    'It isn’t here. Somebody put it in the pressure vessel at W1, the week they sealed the place. I used to think that was a mistake. I think now it was the only drawer in the city he couldn’t open.',
  ]),
  tell('keeper-odile', id, 'marsh', [
    'Gideon. Gideon Marsh. He did the brass on Sundays. When the water came he went up and down those stairs all night with other people’s children under each arm. He had a whistle on a string, so we’d know which way was up.',
    'He wasn’t a hard man, dear. Whatever he is now, he got there by carrying things.',
  ]),
  tell('tenant-halden', id, 'marsh', [
    'Marsh? He signed for my father. He signed for everybody’s father. Four thousand people with nowhere to go, and MCorp said, who’ll stand guarantor for all this? And he said, well, I will, until they’re back on their feet.',
    'He thought it’d be a month. Nobody wrote down when it stopped. He’ll have paid with money first, and then with whatever they’d take.',
  ]),
  tell('broker-nook', id, 'marsh', [
    'One caretaker’s key, Block 7. Pledged the night of the flood, against forty blankets. Never redeemed. That’s eighty years of interest.',
    'Do you know, I don’t want it. I’ve never said that before. Take it. It won’t fit anything now, but it’ll want to. Give it to Juno. She understands that sort of thing.',
  ]),
  ask('fixer-juno', id, 'key', ['A key for a door that hasn’t got a handle. The old one’s the pattern and the new metal’s the meat. Have you brought me the meat?'], [
    { say: 'Three duralloy plates and a gyro stabiliser.', goods: METAL, signal: CUT, reply: 'Hold the lamp. There. It’ll turn by itself when it’s close. Don’t let it choose the door. And listen. He’s not going to know that he’s the bad one. They never do.' },
  ], 'Not yet.'),
  tell('tenant-suri', id, 'home', [
    'Shh. Listen. Can you hear that? He’s in the shower. He’s been in there an hour. He’s singing.',
    'It’s dreadful. It’s so bad. I’m not going to say a word. I’m just going to sit here on the floor and listen to it.',
  ]),
  tell('keeper-odile', id, 'home', [
    'Twelve keys and an empty hook. I’ve polished that hook for forty years and I never knew why. It’s yours, dear. Unit 13, at the top of the stairs. It’s never had a tenant. I think it was waiting for one.',
    'There’s no rent. There’s nobody to pay it to. I’ll run you up in the hoist whenever you like, and the old lift will bring you down.',
  ]),
  afterwards('cook-baptiste', [
    { when: [hasFlag(CHOSE.landlordNamed)], text: 'There’s an old gentleman in the extra place now. He salts his own soup, and he asks after everybody by name. He’s learning them again, one table at a time.', options: [shop('night-cup')] },
    { when: [hasFlag(CHOSE.landlordStruck)], text: 'I laid the extra place tonight, out of habit. Then I sat down at it myself for a while. I couldn’t tell you why. It only seemed polite.', options: [shop('night-cup')] },
  ]),
  afterwards('dreamer-oriel', [
    { when: [completed(id), hasFlag(CHOSE.landlordNamed), hasFlag(CHOSE.dreamKey)], text: 'He doesn’t come on Thursdays any more. He sent the key back, in an envelope. “I have somewhere now, thank you.” I’ve put the big chair where he had it.' },
    { when: [completed(id), hasFlag(CHOSE.landlordStruck)], text: 'There used to be somebody. In the house, on Thursdays, or at the gate. I’ve kept a hat, and I don’t know whose it is.' },
  ]),
  after('tenant-suri', id, 'Four of us, two beds, one window. He’s given me Fridays again. He never even asked. He just got up and moved.'),
  after('tenant-halden', id, 'No rent book! I’ve started writing down the weather instead. It’s been terrible. I’m having a marvellous time.'),
  after('guard-tove', id, 'Nobody comes to complain now, {name}. I’ve asked to stay on. Somebody ought to be here to say good morning.'),
  after('keeper-odile', id, 'Evening, thirteen. I’ve done the brass on your door. I had the tin out anyway.', [HOIST]),
];
