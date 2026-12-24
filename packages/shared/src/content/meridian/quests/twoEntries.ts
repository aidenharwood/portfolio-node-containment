import type { RecipeDefinition } from '../../../crafting/recipes.ts';
import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { active, say } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { gear } from '../../gearItem.ts';
import { ABOVE_THE_WELD, ARRIVED_KEPT, HOME_KEPT, TWO_ENTRIES as id } from '../places.ts';
import { choiceTalk, handTo, paid, scrip } from './questKit.ts';

const PARCEL_BROKEN = 'two-entries:parcel-broken';
const PARCEL_KEPT = 'two-entries:parcel-kept';
const VERDICT = 'two-entries:verdict';

export const SECOND_COAT = gear({
  id: 'second-coat', name: 'Second Coat', slot: 'torso', icon: 'coat', rarity: 'standard',
  examine: 'Perl cut it to the pattern of the one in the parcel, right down to the name tag. The name is yours.',
  visual: { primary: '#3f5d63', secondary: '#1b2a30', emissive: '#ff4f7a', motif: 'warden' },
  stats: { armor: 4, deflection: 4, cognitiveWard: 4, hazardShielding: 1 }, requires: {}, value: 40,
});

export const SECOND_COAT_RECIPE: RecipeDefinition = {
  id: `fabricator:${SECOND_COAT.id}`, station: 'fabricator', skill: 'engineering', level: 8,
  inputs: [{ itemId: 'rag-bundle', count: 6 }, { itemId: 'scrap-plating', count: 2 }, { itemId: 'trace-dust', count: 2 }],
  output: { itemId: SECOND_COAT.id, count: 1 }, ticks: 6, experience: 70,
};

export const ENTRIES_QUEST: QuestDefinition = {
  id,
  name: 'Two Entries',
  category: 'main',
  recommendedLevel: 10,
  offeredBy: 'archivist-noll',
  offerRequires: [ABOVE_THE_WELD],
  summary: 'The Registry allows one entry for each person. Unit 13 has two, both in your handwriting, and one of them has to go before the books close on Friday.',
  steps: [
    {
      id: 'register',
      journal: 'Read the register of persons in the Registry count room.',
      fieldNote: 'The register is the lit desk beside Noll, on the top floor of the MCorp Registry.',
      objectives: [{ type: 'interactWith', objectId: 'registry-ledger', label: 'Read both entries' }],
      onComplete: [{ type: 'notify', text: 'ARRIVED, the night you came ashore. HOME, a month before that. The desk prints you a slip. “DUPLICATE REPORTED. Thank you for reporting yourself.”' }],
    },
    {
      id: 'post',
      journal: 'Ask Ivo at Dispatch about the parcels addressed to you.',
      fieldNote: 'Dispatch is the brick house west of Uma, with the paper plane on it.',
      objectives: [{ type: 'talkTo', npcId: 'dispatch-ivo', label: 'Ask Ivo about your post' }],
    },
    {
      id: 'parcel',
      journal: 'Find the thirteenth parcel in the impound over Customs House. Contain it alive or break it open.',
      fieldNote: 'Customs House is on the east bank, just west of the W1 Headhouse. Undelivered Parcels are level 12 and leave you alone until you start. You hold fire once one is weak. Then contain it, or attack it again to break it open.',
      either: true,
      objectives: [
        { type: 'defeat', creatureId: 'parcel-wisp', count: 1, label: 'Break the parcel open' },
        { type: 'contain', creatureId: 'parcel-wisp', count: 1, label: 'Contain the parcel' },
      ],
      outcomes: [[{ type: 'setFlag', flag: PARCEL_BROKEN }], [{ type: 'setFlag', flag: PARCEL_KEPT }]],
      onComplete: [{ type: 'notify', text: 'Inside is a wet coat with your name tag in the collar, in Mina’s stitching, and a transit slip. “Deliver Unit 13 to W1. Do not let it see your face.”' }],
    },
    {
      id: 'witnesses',
      journal: 'Ask Vale at the W1 turnstiles who came up a month ago. Ask Jo in Exchange Square about your footprints.',
      fieldNote: 'See them in either order. Vale is inside the W1 Headhouse, next door to Customs. Jo sweeps between the square and the station.',
      objectives: [
        { type: 'talkTo', npcId: 'gate-vale', label: 'Ask Vale who came up' },
        { type: 'talkTo', npcId: 'sweeper-jo', label: 'Ask Jo about the footprints' },
      ],
    },
    {
      id: 'verdict',
      journal: 'Go back to Noll in the count room and tell him which entry to strike out.',
      objectives: [handTo(VERDICT, 'archivist-noll', 'Decide which entry goes')],
    },
  ],
  ...paid([{ ...scrip(77), line: '77 Scrip, less than it was after a fee for being two people' }, questPay('fortitude', 10, 2)], [], ['The Second Coat at Perl’s Outfitting']),
};

export const ENTRIES_DIALOGUES: readonly DialogueDefinition[] = [
  choiceTalk(
    {
      npc: 'archivist-noll',
      questId: id,
      offer: {
        requires: [ABOVE_THE_WELD],
        accept: 'I’ll find out which one is me.',
        text: 'There you are. And there you are, one line down. I’m allowed one entry per person. If I haven’t struck one out when the books close on Friday, the machine strikes out both.',
      },
      notes: [
        { stepId: 'register', text: 'It’s the desk right beside me. Read both lines. Don’t touch the second one, it’s still wet.' },
        { stepId: 'post', text: 'I need something with a date on it. Start with your post. Ivo at Dispatch has never thrown anything away.' },
      ],
      waiting: 'Post, turnstiles, footprints. Bring me anything that only one of you could have done.',
      done: 'One line for Unit 13. Let’s keep it that way.',
    },
    {
      stepId: 'verdict',
      signal: VERDICT,
      items: [],
      text: 'So one of you walked out of W1 a month ago and has kept the flat tidy ever since. The other came out of the river and has been asking questions. Same name, same hand, same boots. Which line goes?',
      choices: [
        {
          text: 'Strike out HOME. I came out of the river.',
          effects: [{ type: 'setFlag', flag: ARRIVED_KEPT }],
          reply: 'Struck. Whoever answers to HOME can’t buy a glass of water in this city now. That’s thirteen scrip, by the way. There’s a fee for having been two people.',
        },
        {
          text: 'Strike out ARRIVED. I was home all along.',
          effects: [{ type: 'setFlag', flag: HOME_KEPT }],
          reply: 'Struck. Nobody came ashore that night. You’ve lived in Unit 13 for a month, so try to remember some of it. That’s thirteen scrip, by the way. There’s a fee for having been two people.',
        },
      ],
    },
    [
      [ARRIVED_KEPT, 'HOME keeps growing back. Only the H, so far. I strike it out every morning before Oda gets in.'],
      [HOME_KEPT, 'Somebody came in this morning, dripping, to ask for their entry. I had to tell them they never arrived. They thanked me.'],
    ],
  ),
  {
    id: 'dispatch-ivo',
    entries: [
      { node: 'post', conditions: [active(id, 'post')] },
      { node: 'kept', conditions: [{ type: 'hasFlag', flag: PARCEL_KEPT }] },
      { node: 'broken', conditions: [{ type: 'hasFlag', flag: PARCEL_BROKEN }] },
    ],
    nodes: {
      post: say('Thirteen for Unit 13, one a night, all posted at two in the morning. You sent them to yourself. Twelve have an address on the outside and nothing on the inside.', 'thirteenth'),
      thirteenth: say('The last one weighed the same as a wet coat, and it wouldn’t stay on the shelf. Customs took it. It’s upstairs in their impound, loose, with everything else that nobody signed for.'),
      kept: say('Your thirteenth is back on the shelf, sealed. It hums when you walk past the window. I’ve marked it as collected.'),
      broken: say('One coat, delivered. I’ve closed the file. Nothing has come for you since, and I do check.'),
    },
  },
  {
    id: 'gate-vale',
    entries: [{ node: 'month', conditions: [active(id, 'witnesses')] }],
    nodes: {
      month: say('A month ago, two in the morning, nobody on the list. It came up in the lift by itself, soaked through, and said good evening in your voice. So I clicked it through.', 'signed'),
      signed: say('It asked me the way to Block 12, very politely. MCorp had me sign a paper the next day to say it didn’t.'),
    },
  },
  {
    id: 'sweeper-jo',
    entries: [{ node: 'boots', conditions: [active(id, 'witnesses')] }],
    nodes: {
      boots: say('Two sets, same boots. One comes over from the pier and stops to look at everything. That’s you.', 'other'),
      other: say('The other comes from Block 12 at two in the morning, goes once round the pools and walks home. They’ve never been on the square at the same time. I’d have noticed. So would you.'),
    },
  },
  {
    id: 'counter-fenn',
    entries: [
      { node: 'arrived', conditions: [{ type: 'hasFlag', flag: ARRIVED_KEPT }] },
      { node: 'home', conditions: [{ type: 'hasFlag', flag: HOME_KEPT }] },
    ],
    nodes: {
      arrived: say('Twelve, and it stays twelve. Somebody still stands under the board at two every morning. It doesn’t count them any more.'),
      home: say('Twelve. It was always twelve, they tell me, and you were always one of them. I keep my own notebook, and it says otherwise.'),
    },
  },
  {
    id: 'cook-ren',
    entries: [
      { node: 'arrived', conditions: [{ type: 'hasFlag', flag: ARRIVED_KEPT }] },
      { node: 'home', conditions: [{ type: 'hasFlag', flag: HOME_KEPT }] },
    ],
    nodes: {
      arrived: say('Still thirteen bowls. The last one comes back washed, dried and put away. There’s nobody on the list for it now, so I’ve stopped asking.'),
      home: say('Twelve bowls, first time in a month. I put a thirteenth out on the stairs anyway. It seemed only fair.'),
    },
  },
];
