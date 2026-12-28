import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { levelStepAt, questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { PASS } from '../flags.ts';
import { BLOCK_SEVEN, COMPLAINTS_GO_TO_SIX as id, ONE_PLACE_EXTRA, SOMEBODY_ELSES_DREAM, THIRTEEN_LEFT_SHOES } from '../places.ts';
import { after, ask, beat, fetch, fighting, flag, give, handTo, note, paid, points, scrip, step, take, talkTo, tell, use } from './questKit.ts';

const SIGNED = { tenant: 'complaints:tenant', witness: 'complaints:witness', nobody: 'complaints:nobody' } as const;
const PRACTICE = levelStepAt(36) * 2;
const BEFORE = [BLOCK_SEVEN, SOMEBODY_ELSES_DREAM, ONE_PLACE_EXTRA, THIRTEEN_LEFT_SHOES];

export const VISITORS_BADGE = gear({
  id: 'visitors-badge', name: 'Visitor 42', slot: 'utility', icon: 'badge', rarity: 'classified',
  examine: 'A visitor’s badge from the MCorp Relay. The space for the name has been filled in, in biro, on both sides.',
  visual: { primary: '#d8f0ff', secondary: '#33323f', emissive: '#ffb84a' },
  stats: { cognitiveWard: 7, armor: 3, deflection: 3 }, requires: { fortitude: 35 }, value: 1400, unique: true,
});

export const COMPLAINTS_QUEST: QuestDefinition = {
  id,
  name: 'Complaints Go to Six',
  category: 'main',
  tier: 'master',
  recommendedLevel: 40,
  offeredBy: 'guard-tove',
  offerRequires: BEFORE,
  summary: 'Tove has sent forty-one people up to the sixth floor of the Relay to complain. All forty-one badges came back. She cannot remember a single face.',
  unlocks: ['MCorp Relay, Records and Transmitter', 'Slip House, Evictions and roof'],
  steps: [
    step('sign', 'Get the complaint form signed by a tenant, a witness and somebody with no interest in the matter whatsoever.', [
      handTo(SIGNED.tenant, 'tenant-suri', 'Have Suri sign as the tenant'),
      handTo(SIGNED.witness, 'counter-fenn', 'Have Fenn sign as the witness'),
      handTo(SIGNED.nobody, 'collector-hale', 'Have Hale sign without any interest'),
    ], { fieldNote: 'Hale takes tolls at the Toll House in the Spill, by the south bridge.' }),
    step('key', 'The bailiffs in Slip House hold the leases. Ask Roan how to get up there.', [talkTo('tenant-roan', 'Ask Roan about the bailiffs')]),
    step('lease', 'Take the lease of Block 7 back from the bailiffs, on Level 4 of Slip House.', [fetch('block-seven-lease', 1, 'Recover the lease of Block 7', ['bailiff'])], {
      fieldNote: 'Bailiffs are level 35, wear plate and attack on sight. A psi focus goes straight through.',
      onComplete: [note('BLOCK 7, ALL FLOORS. GUARANTOR: G. MARSH. Every page is signed in the same hand, and on every page the hand is worse.')],
    }),
    step('lodge', 'Show Tove the finished form.', [talkTo('guard-tove', 'Show Tove the form')]),
    step('tray', 'Put the form in the complaints tray, on the Records floor of the Relay.', [
      beat('redacted-clerk', 3, 'Get past the Redacted Clerks'),
      use('complaints-tray', 'Lodge the complaint'),
    ], {
      fieldNote: 'Redacted Clerks are level 38 and fight with their heads, so shoot them. Bring food.',
      onComplete: [note('COMPLAINT RECEIVED. The form slides back out, stamped and still wet. COMPLAINANT: and then a long scrape, down to the wood.')],
    }),
    step('stranger', 'Something has changed. Speak to Tove in the lobby, then scan in at Block 12.', [
      talkTo('guard-tove', 'Speak to Tove'),
      use('ration-terminal', 'Scan in at the red eye'),
    ]),
    step('places', 'Nobody knows your name. Find the three people who have kept a place for you anyway.', [
      talkTo('cook-baptiste', 'Go where a place is laid for nobody'),
      talkTo('sweeper-jo', 'Go to somebody who never looks at faces'),
      talkTo('purser-otti', 'Go where there is one strap too many'),
    ], {
      onComplete: [note('That is what they were for. The place, the strap, the toothbrush. The city has been keeping room for everybody it was made to forget.')],
    }),
    step('phone', 'The disconnected phone in Floodline is ringing. Answer it.', [use('dead-phone', 'Answer the phone')], {
      fieldNote: 'It stands on the west side of the scanner square, just north of Max.',
      onComplete: [note('“Hello? Sorry. I don’t know who I’m ringing. I only know the number. I think I used to sing.” Behind him hundreds of voices are reading out names, very fast, so as not to lose them.')],
    }),
    step('feed', 'Shut off the name feed, on the Transmitter floor of the Relay.', [
      beat('carrier-wave', 3, 'Quiet the Carrier Waves'),
      use('name-feed', 'Shut off the name feed'),
    ], {
      fieldNote: 'Carrier Waves are level 46 and reach five tiles. Fight them one at a time, from range.',
      onComplete: [note('The needle drops. For the first time in eighty years nobody in New Meridian is being forgotten. In the quiet your own name comes back to you, all at once, like a coat round your shoulders.')],
    }),
    step('down', 'Come back down and speak to Tove.', [talkTo('guard-tove', 'Be somebody who came back down')]),
  ],
  ...paid([scrip(500), questPay('fortitude', 36, 2)], [{ type: 'grantStyleExperience', amount: PRACTICE }, give(VISITORS_BADGE.id), take('complaint-form'), take('block-seven-lease')], [`${PRACTICE} XP in the style you fight with`, 'Visitor 42, a badge']),
};

export const COMPLAINTS_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'guard-tove',
    questId: id,
    offer: {
      requires: BEFORE,
      conditions: [fighting(35), points(16)],
      notReady: 'I want to ask you something, and I want you to be able to say no and mean it. Come back at combat 35, with sixteen quest points. I’ll need somebody who’s known.',
      text: 'I’ve sent forty-one people up to six, each with a badge and a form. I’ve got all forty-one badges back. What I haven’t got is a single face. I can’t remember one of them. Would you go up, and complain, and come back down? I’d like to see somebody do it.',
      accept: 'Give me the form.',
      gives: [give('complaint-form')],
      reply: 'It wants three signatures. A tenant, a witness, and somebody with no interest in the matter whatsoever. And it wants the lease you’re complaining about. The bailiffs keep those.',
    },
    waiting: 'Forty-one badges. I’ve started talking to them. It’s only manners.',
    report: { stepId: 'down', text: '{name}. You’re {name}! You went up to six and you came back down. Stand still, I’m writing it on my arm. I’ve got forty-one badges to give back, and I’m starting to know whose they are.' },
    done: 'Good morning, {name}. That’s all. I just like saying it.',
  }),
  ask('tenant-suri', id, 'sign', ['Is that for Teo? Is it about what they did?'], [{ say: 'Sign here, as the tenant.', signal: SIGNED.tenant, reply: 'Give me the pen. Give me two pens. I’m doing it once for me and once for him.' }], 'Not yet.'),
  ask('counter-fenn', id, 'sign', ['You’ve got a form. I like a form. What does it want me to have seen?'], [{ say: 'Everything. Sign here, as the witness.', signal: SIGNED.witness, reply: '“I, the undersigned, have counted.” There. My hand’s shaking. It never shakes.' }], 'Not yet.'),
  ask('collector-hale', id, 'sign', ['No interest in the matter whatsoever? What matter?'], [{ say: 'Exactly. Sign here.', signal: SIGNED.nobody, reply: 'I couldn’t care less, and that’s my professional opinion. Do I get a receipt?' }], 'Never mind.'),
  tell('tenant-roan', id, 'key', [
    'The bailiffs? They’re right over my head. They’ve been reading out the same notice for a month. To the furniture, mostly.',
    'I’ve still got Mrs Kettle’s key. I used to water her plants, before they… I can’t remember what they did. I’ve got her key. Take it. If the plants are alive, tell them I’m sorry.',
  ], { effects: [flag(PASS.evictions)] }),
  tell('guard-tove', id, 'lodge', [
    'Three signatures and a lease. That’s the first one I’ve ever seen filled in. I’ll raise the shutter for you.',
    '{name}, isn’t it? I’ll remember that. I’m going to stand here and say it until you come down.',
  ], { effects: [flag(PASS.complaints)] }),
  tell('guard-tove', id, 'stranger', ['Billing’s on two, complaints go to six. Be polite, and take a weapon. Sorry, have you been here before? No. I’d remember.']),
  tell('cook-baptiste', id, 'places', [
    'Evening. I don’t know you. I’m sorry, and I’m usually good with faces. But that’s your place there, on the end. I laid it an hour ago and I couldn’t have told you who for.',
    'Sit down. It’s your supper. I don’t know your name, but I know you like the good fork.',
  ]),
  tell('sweeper-jo', id, 'places', ['Don’t know the face. I know the boots. You come down harder on the left. You found my machine for me. I couldn’t tell you your name, but I could pick you out of eleven thousand.']),
  tell('purser-otti', id, 'places', ['One strap too many again. I went to take it down this morning, and my hand wouldn’t do it. It’s yours, isn’t it? Hold on to that. It’s what it’s there for.']),
  after('sweeper-jo', id, 'I’ve started writing the names down beside the footprints. Yours is on the first page. You did ask.'),
  after('purser-otti', id, 'We’ve had to put up more straps. People keep getting on who’ve been getting on for years.'),
];
