import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { PASS } from '../flags.ts';
import { THE_FOURTH_TOOTHBRUSH as id, THE_LATE_MR_HALDEN } from '../places.ts';
import { ask, beat, flag, give, handTo, note, paid, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const NAMED = 'the-fourth-toothbrush:named';

export const TOOTHBRUSH_QUEST: QuestDefinition = {
  id,
  name: 'The Fourth Toothbrush',
  category: 'main',
  tier: 'intermediate',
  recommendedLevel: 7,
  offeredBy: 'tenant-suri',
  offerRequires: [THE_LATE_MR_HALDEN],
  summary: 'Suri lives four to a room. She can name three of them. There are four toothbrushes in the mug, and one of them has been dry for months.',
  unlocks: ['MCorp Relay, Levels 2 to 4', 'The count room at the top of the Registry'],
  steps: [
    step('book', 'Ask Halden, downstairs, how many people live in Flat C.', [talkTo('tenant-halden', 'Ask Halden about Flat C')]),
    step('stamp', 'Ask Oda at the Registry about the tenants of Flat C.', [talkTo('registrar-oda', 'Ask Oda about Flat C')]),
    step('register', 'Read the big register in the count room, at the top of the Registry.', [use('registry-ledger', 'Read the entry for Flat C')], {
      onComplete: [note('Halden House, Flat C. Suri. Bea. Lin. Under them the paper has been scraped thin. Held up to the light, the scrape begins with the shape of a T.')],
    }),
    step('post', 'Ask Ivo whether anybody still writes to Flat C.', [talkTo('dispatch-ivo', 'Ask Ivo about Flat C’s post')]),
    step('locker', 'The letter was posted at the tram depot. Ask Rae who used to clean for her.', [talkTo('line-rae', 'Ask Rae about the empty shift')]),
    step('query', 'A rent that went down has to be written down somewhere. Ask Tove to let you into the Relay.', [talkTo('guard-tove', 'Talk your way past Tove')], {
      fieldNote: 'The MCorp Relay is the tall pale tower west of Block 12.',
    }),
    step('billing', 'Find Flat C in the rent ledger, on Level 2 of the Relay.', [
      beat('billing-turret', 3, 'Knock out the Final Reminders'),
      use('relay-ledger', 'Read the rent ledger'),
    ], {
      fieldNote: 'The desk turrets are level 7 and leave you alone until you start it. Melee beats ranged.',
      onComplete: [note('HALDEN HOUSE, FLAT C. ARREARS: 41 SCRIP. PAID IN FULL: ONE (1) T. ADAIR, REMEMBERED BY FOUR. BALANCE: NIL.')],
    }),
    step('name', 'Go back to Suri. Tell her what matters.', [handTo(NAMED, 'tenant-suri', 'Tell Suri')]),
  ],
  ...paid([scrip(60), questPay('fortitude', 7, 2)], [take('green-toothbrush'), take('washed-letter'), take('name-tag')]),
};

export const TOOTHBRUSH_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'tenant-suri',
    questId: id,
    offer: {
      requires: [THE_LATE_MR_HALDEN],
      text: 'There are four of us in here. Four to a room, two beds and one window. There’s me, there’s Bea and there’s Lin. Now look in the mug, and count the toothbrushes.',
      accept: 'Four.',
      gives: [give('green-toothbrush')],
      reply: 'Four. And I said four of us, didn’t I? I always say four. So who’s the other one? I asked Bea, and she started crying, and she doesn’t know why. Take the green one. It’s dry. It’s been dry for months.',
    },
    waiting: 'Me, Bea and Lin. Me, Bea and Lin. I keep stopping at the end, as if there’s more.',
    done: 'Teo. Teo Adair. I say it while I brush my teeth, and Bea’s written it on the wall. We’re not losing him twice.',
  }),
  tell('tenant-halden', id, 'book', [
    'Flat C? Four of them, and noisy with it. No. Three. Hold on, it’ll be in my book. I write down what everybody’s paying. It’s company.',
    'Here. Four, four, four, and then in March it’s three. Well, look at that. The rent’s gone down. Forty years I’ve been in this house. The rent doesn’t go down.',
  ]),
  tell('registrar-oda', id, 'stamp', [
    'Halden House, Flat C. Three tenants. There’s a line under them that somebody has scraped. That should have a stamp beside it, and… oh.',
    'It’s that one. The wet one, with the word filed off. I thought it was always wet because I never used it. I think it’s always wet because I do.',
    'Go up to the count room. You have a query now, and it’s a very specific one. The big register is on the desk beside Noll. Please don’t tell me what it says. I’d only stamp it.',
  ], { effects: [flag(PASS.countRoom)] }),
  tell('dispatch-ivo', id, 'post', [
    'Flat C? There’s one that keeps coming back. The ink’s run off the name, only it’s never been wet. “Dear T, the lamps are on early here. Do come home for the twelfth. Mum.”',
    'It’s been posted at the tram depot, look, by somebody who’d got his mum’s letters sent to work. Take it to Rae. I don’t like having it here. It makes me want to ring home, and I haven’t got anybody to ring.',
  ], { effects: [give('washed-letter')] }),
  tell('line-rae', id, 'locker', [
    'There’s a gap on my rota. Third cleaner, nights. Nobody’s filled it, nobody’s asked me to, and every morning the trams are clean.',
    'There’s a locker with no name on it as well. I walk past it every day. I’ve never once thought, whose is that? Isn’t that odd? I’m thinking it now, and it feels like lifting something.',
    'This was inside. He’s sewn it himself, look, it’s crooked. It says TEO.',
  ], { effects: [give('name-tag')] }),
  tell('guard-tove', id, 'query', [
    'Complaints go to six. It isn’t a complaint? A query, about a rent that went down. That’s a new one. I’ve been on this door nine years, and nobody’s ever queried it going down.',
    'Billing’s on two. The desks shoot, so mind the desks. You can have the next two floors as well, if you’re thorough. After that there’s a shutter, and the shutter isn’t up to me.',
  ], { effects: [flag(PASS.relayFloors)] }),
  ask('tenant-suri', id, 'name', ['You’ve found something. You’ve got the face for it. Is it bad? Tell me how bad it is.'], [
    { say: '“They took somebody for forty-one scrip.”', reply: 'Forty-one? Who did they take? You keep nearly saying it. Who?' },
    { say: '“It’s only a toothbrush.”', reply: 'Don’t. Don’t be kind. Who is it?' },
    { say: '“His name is Teo.”', signal: NAMED, reply: 'Teo. Teo. He sings in the shower. He can’t sing. He… oh. Oh, he used to give me the window on Fridays. How did I forget that? How could anybody forget that?' },
  ], 'Let me find the words.'),
];
