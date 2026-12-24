import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { completed, questTalk, say } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { LONG_BLINK as id, UNIT_THIRTEEN, RELAYS, WAKE_SIGNAL } from '../places.ts';
import { paid, scrip } from './questKit.ts';

export const BLINK_QUEST: QuestDefinition = {
  id, name:'The Long Blink', category:'side', recommendedLevel:3,
  offeredBy:'sleeper-nell', offerRequires:[UNIT_THIRTEEN],
  summary:'MCorp buys eight hours of sleep for a week’s rent. Nell sold hers on Monday. It’s been Monday ever since.',
  steps:[
    {id:'check-in',journal:'Go into the C4 Sleep Clinic, take the lift down and read the register in Admissions.',
      fieldNote:'The clinic is in the Spill, west of Exchange Square. Cross the north footbridge and look for the watching eye on the roof. The emergency lift stays open.',
      objectives:[{type:'interactWith',objectId:'c4-register',label:'Find Nell’s last waking memory'}]},
    {id:'circuit',journal:'Carry Nell’s memory through Pulse (west), Voice (north), then Sight (east).',
      fieldNote:'Each blackout follows you after 45 seconds. Touch the next numbered relay before then. Leaving or losing the signal means starting at Pulse again.',
      objectives:[{type:'signal',signal:WAKE_SIGNAL,searchObjects:RELAYS.map(r=>r.id),inOrder:true,label:'Keep the memory awake through all three wards'}]},
    {id:'blink',journal:'Weaken a Borrowed Blink in the middle ward. Choose Contain while it is alive.',
      fieldNote:'The Blink folds the same second over and over. Catch one and Bed 08 can play the rest of Monday.',
      objectives:[{type:'contain',creatureId:'c4-blink',count:1,label:'Contain a Borrowed Blink'}]},
    {id:'seal',journal:'Seal the loop at Bed 08 in the middle ward.',
      objectives:[{type:'interactWith',objectId:'c4-bed',label:'Re-contain C4'}]},
    {id:'home',journal:'Take the lift south of Bed 08 and tell Nell what happened next.',
      objectives:[{type:'talkTo',npcId:'sleeper-nell',label:'Wake Nell outside C4'}]},
  ],
  ...paid([scrip(36),questPay('containment',3,2)],[],['Night supply at the dispensary in the Cut','Maintenance lift between C4 and the Cut']),
};

export const BLINK_DIALOGUES: DialogueDefinition[] = [
  questTalk({
    npc:'sleeper-nell', questId:id,
    offer:{requires:[UNIT_THIRTEEN],accept:'I’ll take the night shift.',
      text:'I sold Monday night to pay the rent. Now every time I blink, a pea hits my window. Same pea, same Monday. Could you check my file in Admissions? Bed eight.'},
    chat:'You’re on water duty? Clear W1 first. I’ll be here on Monday. I’m always here on Monday.',
    notes:[{stepId:'check-in',text:'Through the front doors, lift at the back, then the Admissions register on your left. Please tell me what happens after the pea.'}],
    waiting:'Kez has raised his arm. I could tell you exactly where that pea will hit.',
    report:{stepId:'home', text:'“It bounced.” That’s all? Oh, thank goodness. It’s Tuesday. I’ll open the maintenance lift for you. The dispensary’s got the night supply back too.'},
    done:'I woke up before Kez this morning. You should have seen his face when the pea hit his window.',
  }),
  {id:'alarm-kez', entries:[{node:'tuesday',conditions:[completed(id)]}],
    nodes:{tuesday:say('Someone woke me up with a pea. Lovely bit of work. Third storey, through a moving fan. I’d hire them.')}},
];
