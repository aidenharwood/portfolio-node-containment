import type { RecipeDefinition } from '../../../crafting/recipes.ts';
import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { ItemDefinition } from '../../../gear/items.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { active, completed, questTalk, say } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { LOST_IN_THE_WASH as id, UNIT_THIRTEEN } from '../meridian.ts';
import { handTo, paid, scrip } from './questKit.ts';

export const NIGHT_PATCH: ItemDefinition = {
  id: 'night-patch', name: 'Night Patch', icon: 'sheet', iconColors: ['#ff5792', '#ddfaff'],
  examine: 'Sterile cloth with a warming filament. Mina sews a tiny pink sock into each corner.',
  category: 'consumable', rarity: 'standard', maxStack: 1, value: 6,
  consumable: { kind: 'medicine', verb: 'Apply', heal: 4 },
};

export const NIGHT_PATCH_RECIPE: RecipeDefinition = {
  id: 'synthesiser:night-patch', station: 'synthesiser', skill: 'biochemistry', level: 5,
  inputs: [{itemId:'rag-bundle',count:1}, {itemId:'trace-dust',count:1}, {itemId:'allotment-greens',count:1}],
  output: {itemId:NIGHT_PATCH.id,count:1}, experience:1.1, ticks:4,
};

const reply = 'rinse-row:shift-call';

export const WASH_QUEST: QuestDefinition = {
  id, name: 'Lost in the Wash', category: 'side', recommendedLevel: 1,
  offeredBy: 'washer-mina', offerRequires: [UNIT_THIRTEEN],
  summary: 'MCorp put a voice lock on a deckhand. His sister hears his old shift call every time she washes his coat.',
  steps: [
    {
      id: 'listen', journal: 'Listen to WASH on Rinse Row and the yellow call box beside the riverbus.',
      fieldNote: 'Mina needs both halves of the old shift call. You can listen again in either order.',
      objectives: [
        {type:'interactWith', objectId:'fl-wash', label:'Listen to the drum'},
        {type:'interactWith', objectId:'fl-horn', label:'Replay the shift recording'},
      ],
    },
    {
      id: 'answer', journal: 'Find Dew at the riverbus. Repeat the shift call to his voice lock.',
      fieldNote: 'Start with the taps from WASH. Finish with the sound from the yellow call box. Both recordings will play again.',
      objectives: [handTo(reply, 'deckhand-dew', 'Answer Dew’s voice lock')],
    },
    {
      id: 'home', journal: 'Take Dew’s message back to Mina at WASH, west of the riverbus.',
      objectives: [{type:'talkTo', npcId:'washer-mina', label:'Tell Mina what Dew said'}],
    },
  ],
  ...paid([scrip(18), questPay('engineering', 1, 2)], [{type:'giveItem',itemId:'rag-bundle',count:4}],
    ['4 Rag Bundles', 'Night Patches at PATCH on Rinse Row']),
};

export const WASH_DIALOGUES: DialogueDefinition[] = [
  questTalk({
    npc:'washer-mina', questId:id,
    offer:{
      requires:[UNIT_THIRTEEN], accept:'I’ll listen for him.',
      text:'My brother Dew tried to warn passengers about W1. MCorp locked his voice. When I washed his coat, the drum started tapping out the shift call. Find the other half at the pier?',
    },
    chat:'The company pays me to wash memories out of workwear. My brother’s coat still whistles. Come back when you’ve cleared W1.',
    waiting:'His throat mic opens to the old shift call. Try it on Dew, beside the riverbus.',
    notes:[{stepId:'listen', text:'Listen here at WASH. Then find the yellow call box on the pier, just east of the boat.'}],
    report:{stepId:'home', text:'“Check the pockets.” That idiot. He’s been leaving his pay in that lining since Dad died. Take some cloth. I’ve set PATCH to stitch you a heated dressing for two bundles.'},
    done:'Dew sings all the way through the spin cycle now. You couldn’t have left the volume lock on?',
  }),
  {
    id:'deckhand-dew',
    entries:[
      {node:'call',conditions:[active(id,'answer')]},
      {node:'voice',conditions:[active(id,'home')]},
      {node:'sing',conditions:[completed(id)]},
    ],
    nodes:{
      call:{speaker:'npc',text:'Dew holds out the mic at his throat. A little amber screen asks for the old shift call. The drum starts it. The pier answers.', options:[
        {text:'One tap, then two short whistles.',next:'miss'},
        {text:'Two taps, then one long whistle.',effects:[{type:'emitSignal',signal:reply}],next:'voice'},
        {text:'One long whistle, then two taps.',next:'miss'},
        {text:'Let me listen again.',next:null},
      ]},
      miss:say('The mic buzzes. Dew points to the laundry, then the call box. He gives you an encouraging thumbs-up.'),
      voice:say('“Testing. Testing. Oh, that’s me!” Dew starts laughing. “Tell my sister to check the pockets before she puts my coat back in.”'),
      sing:say('“Oh the tide came in and the boss fell out…” He stops to wave. The call box sings the next verse.'),
    },
  },
  // The delivery runner passes Block 12, giving the side street a lead
  // outside the quest journal without displacing the tutorial.
  {
    id:'runner-pip',
    entries:[{node:'aprons',conditions:[completed(id)]}],
    nodes:{aprons:say('Dew sang my entire round over the PA this morning. I had to change my route. He made “laundry” rhyme with “foundry”.')},
  },
];
