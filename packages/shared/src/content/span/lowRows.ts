import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import type { QuestDefinition } from '../../quests/questDefinition.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { active, bye, completed, questTalk, shop } from '../catalog/dialogueKit.ts';
import { questPay } from '../catalog/questPay.ts';
import { paid, scrip } from './quests/questKit.ts';
import { TUTORIAL_QUEST_ID } from './quests/intake.ts';

const tenancy = 'low-rows-table-zero';
const served = 'low-rows:served-zero';
const special = 'bent-eel-hotpot';
const meter = 'rows-meter';

export const HOTPOT: ItemDefinition = {
  id: special, name: 'Glowpot', icon: 'bowl', iconColors: ['#ff598d', '#98ffe2'],
  examine: 'Nell’s smoked eel and greens. The broth casts a little circle of light on the roof of your mouth.',
  category: 'consumable', rarity: 'standard', maxStack: 1, value: 10,
  consumable: { kind: 'food', verb: 'Eat', heal: 12 },
};

// Regulars get the kitchen trade before they can make this on their own.
export const HOTPOT_RECIPE: RecipeDefinition = {
  id: 'cooker:' + special, station: 'cooker', skill: 'biochemistry', level: 9,
  inputs: [{ itemId: 'smoked-eel', count: 1 }, { itemId: 'allotment-greens', count: 1 }],
  output: { itemId: special, count: 1 }, experience: 1.3, ticks: 4,
};

const tables = [
  { id: 'rows-steps', name: 'Steps table', model: 'rowsTwin',
    clue: 'Both lanterns are lit. A little notice says the second one is for insurance purposes.',
    reply: 'A bricklayer leans out of the window. “I paid for both lights. I can see you nicking my seat.” You keep the eel.' },
  { id: 'rows-line', name: 'Laundry table', model: 'rowsDark',
    clue: 'Neither lantern is lit. Someone has hung a wet sock over each one.',
    reply: 'You find a pair of socks in the dark. One of them squirms. You put the eel back in your pack.' },
  { id: 'rows-quay', name: 'Quayside table', model: 'rowsSingle',
    clue: 'Only the left lantern is lit. A dry circle on the wet bench is just big enough for one person.' },
] as const;

export const TABLE_ZERO: QuestDefinition = {
  id: tenancy, name: 'Table Zero', category: 'side', recommendedLevel: 1,
  offeredBy: 'calder-nell', offerRequires: [TUTORIAL_QUEST_ID],
  summary: 'Nell’s landlord has started charging rent for an empty seat at the Bent Eel.',
  steps: [
    { id: 'bill', journal: 'Read the rent meter beside the giant eel sign in Low Rows.',
      fieldNote: 'The Bent Eel is just east of the pink Site 07 gate, north of Low Rows Station.',
      objectives: [{ type: 'interactWith', objectId: meter, label: 'Check the new tenancy' }] },
    { id: 'supper', journal: 'Take a smoked eel to the three tables north of the diner. Work out where the extra tenant sits.',
      fieldNote: 'The meter charges by the burning lamp. The new tenant pays for one. Examine the tables for clues. Check the traps just east of the diner. Cook a basin eel under the giant sign.',
      objectives: [{ type: 'signal', signal: served, label: 'Serve the right table', searchObjects: tables.map(table => table.id) }] },
    { id: 'receipt', journal: 'Take the signed receipt back to Nell at the Bent Eel.',
      objectives: [{ type: 'talkTo', npcId: 'calder-nell', label: 'Tell Nell who signed' }] },
  ],
  ...paid([scrip(40), questPay('biochemistry', 1, 2)], [{ type: 'giveItem', itemId: special }],
    ['Glowpot', 'Kitchen trade at the Bent Eel', 'Free canal punt between the diner and rag market']),
};

const nell = questTalk({
  npc: 'calder-nell', questId: tenancy,
  offer: {
    requires: [TUTORIAL_QUEST_ID],
    text: 'The landlord reckons I’ve taken in a lodger. “Table Zero.” I’ve only got three tables and I counted all the bottoms myself. Read that rent meter, would you? If somebody’s living here they can sign for supper.',
    accept: 'I’ll get a signature.',
  },
  waiting: 'The meter charges for each lamp you use. Have a look at the three tables north of here. Bring a smoked eel. Nobody ever signed for a salad.',
  report: { stepId: 'receipt', text: 'It signed “The Bent Eel”? Oh, lovely. The building’s renting itself. That makes me a guest. Here, have a glowpot. You can use the punt now. Bring a smoked eel and a bunch of greens and I’ll make another.' },
  done: 'The building paid its rent this morning. In bricks. I’ll swap a smoked eel and some allotment greens for a glowpot. The punt by the traps goes to the rag market.',
  chat: 'The pink gate leads to Mercy Ward. They’ve got a machine that can mend a broken leg. I asked if it did chairs. They’ve stopped answering my calls.',
  chatOptions: [
    { text: 'Swap a smoked eel and greens for a glowpot.',
      conditions: [completed(tenancy), { type: 'hasItem', itemId: 'smoked-eel' }, { type: 'hasItem', itemId: 'allotment-greens' }],
      effects: [{ type: 'takeItem', itemId: 'smoked-eel' }, { type: 'takeItem', itemId: 'allotment-greens' },
        { type: 'giveItem', itemId: special }, { type: 'notify', text: 'Nell slides you a hot glowpot. “Mind the ears.”' }], next: null },
    shop('kestrel-mess'),
  ],
});

// Let players shop while following the case, including when they need an eel.
export const NELL = {
  ...nell,
  nodes: {
    ...nell.nodes,
    offer: { ...nell.nodes.offer!, options: [nell.nodes.offer!.options![0]!, shop('kestrel-mess'), bye] },
    waiting: { ...nell.nodes.waiting!, options: [shop('kestrel-mess'), bye] },
  },
};

function fixture(id: string, name: string, model: WorldObjectModel, width: number, height: number, examine: string,
  interactions: WorldObjectDefinition['interactions'], color?: string): WorldObjectDefinition {
  return { id, name, model, footprint: { width, height }, examine, interactions, blocksMovement: true,
    furnishing: { mount: 'free', homes: ['street'] }, ...(color ? { light: { color, radius: 5, intensity: 1 } } : {}) };
}

function punt(id: string, to: string, x: number, y: number): WorldObjectDefinition {
  return fixture(id, 'Canal punt · ' + to, 'rowsPunt', 4, 2, 'A soup ladle has been riveted to the end of the oar.', [
    { verb: 'Sail to ' + to, conditions: [completed(tenancy)], failureText: 'Kitchen crew only. Ask Nell at the Bent Eel about Table Zero.',
      effects: [{ type: 'teleport', districtId: 'low-rows', position: { x, y } }] },
  ], '#4fffc7');
}

export const ROWS_OBJECTS: WorldObjectDefinition[] = [
  fixture('rows-eel', 'The Bent Eel', 'rowsEel', 6, 3, 'A hand-painted eel with a glass eye. The cook swears it follows you home.', [
    { verb: 'Cook', effects: [{ type: 'openCrafting', station: 'cooker' }] },
  ], '#ff598d'),
  fixture(meter, 'Rent meter', 'rowsMeter', 1, 1, 'A coin slot wide enough to take a finger.', [
    { verb: 'Read bill', effects: [{ type: 'notify', text: 'SITE 07 • TENANCY 000. One burning lamp billed. One smoked eel due. Leave the meal at the matching table. Do not watch the tenant eat.' }] },
  ], '#ff9932'),
  ...tables.map(table => fixture(table.id, table.name, table.model, 3, 2, table.clue, [{
    verb: 'Serve eel', conditions: [active(tenancy, 'supper'), { type: 'hasItem', itemId: 'smoked-eel' }],
    failureText: 'Ask Nell about Table Zero first. To serve supper you need a smoked eel.',
    ...('reply' in table ? { effects: [{ type: 'notify' as const, text: table.reply }] } : {
      oncePerCharacter: true, alreadyUsedText: 'Two clean fish bones and a very small tip. The tip is bolted down.',
      effects: [{ type: 'takeItem' as const, itemId: 'smoked-eel' },
        { type: 'notify' as const, text: 'You look away. A spoon scrapes. The receipt comes back signed in wet cement. “The Bent Eel.”' },
        { type: 'emitSignal' as const, signal: served }],
    }),
  }])),
  fixture('rows-laundry', 'Community washing line', 'rowsLaundry', 4, 1, 'Nell’s apron, a pair of overalls and something that keeps looking down at you.', []),
  punt('rows-punt-north', 'the Bent Eel', 40, 55),
  punt('rows-punt-south', 'Rag Market', 34, 24),
];
