import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { questTalk } from '../../catalog/dialogueKit.ts';
import { questPay } from '../../catalog/questPay.ts';
import { ABOVE_THE_WELD as id, UNIT_THIRTEEN } from '../places.ts';
import { paid, scrip } from './questKit.ts';

export const WELD_QUEST: QuestDefinition = {
  id,
  name: 'Above the Weld',
  category: 'main',
  recommendedLevel: 4,
  offeredBy: 'dr-nia',
  offerRequires: [UNIT_THIRTEEN],
  summary: 'Block 12 has twelve flats, a lift shaft welded shut above four, and a thirteenth lease with your name on it. Somebody up there is still drawing water.',
  steps: [
    {
      id: 'climb',
      journal: 'Go up to Level 4 of Block 12, where the lift stops.',
      fieldNote: 'The lobby is behind the red scanner, with the stairs on your left and the lift on your right. The duct rats up there are level 4. Bring food and wear your plates.',
      objectives: [{ type: 'enterArea', districtId: 'floodline-4', areaId: 'b12-level-4', label: 'Reach Level 4' }],
    },
    {
      id: 'ducts',
      journal: 'Clear four duct rats off Level 4. They have chewed through the light over the stairs.',
      fieldNote: 'They only bite back. Walk away and rest between fights if you need to.',
      objectives: [{ type: 'defeat', creatureId: 'duct-rat', count: 4, label: 'Clear duct rats' }],
      onComplete: [{ type: 'notify', text: 'The stair light flickers back on. Somebody above you says thank you, in your voice.' }],
    },
    {
      id: 'hook',
      journal: 'Ask Odile in the lobby about the thirteenth key.',
      fieldNote: 'Odile keeps the desk by the front doors. The lift is quicker than the stairs.',
      objectives: [{ type: 'talkTo', npcId: 'keeper-odile', label: 'Ask about the empty hook' }],
    },
    {
      id: 'lease',
      journal: 'Climb to the roof and read the lease in Unit 13.',
      fieldNote: 'Only the stairs go that far. Keep to the north side of the roof and walk straight to the door. The thing by the south wall is level 18, and Unit 13 is safe ground.',
      objectives: [{ type: 'interactWith', objectId: 'b12-lease', label: 'Read the lease in Unit 13' }],
      onComplete: [{ type: 'notify', text: 'Tenant: you. Guarantor: the Landlord. Rent payable monthly, in person, at the MCorp Relay.' }],
    },
    {
      id: 'ledger',
      journal: 'Find the rent ledger on the billing floor of the MCorp Relay.',
      fieldNote: 'The relay is the tall pale tower west of Block 12. Billing is on Level 2. Its desk turrets are level 7, and leave you alone unless you start it.',
      objectives: [{ type: 'interactWith', objectId: 'relay-ledger', label: 'Read the rent ledger' }],
      onComplete: [{ type: 'notify', text: 'UNIT 13  //  Twelve payments, each signed by you. Every signature is still wet.' }],
    },
    {
      id: 'report',
      journal: 'Tell Dr Nia who has been paying the rent.',
      objectives: [{ type: 'talkTo', npcId: 'dr-nia', label: 'Tell Dr Nia' }],
    },
  ],
  ...paid([scrip(60), questPay('fortitude', 5, 2)], [], ['Odile’s service hoist to the roof of Block 12']),
};

export const WELD_DIALOGUES: readonly DialogueDefinition[] = [
  questTalk({
    npc: 'dr-nia',
    questId: id,
    offer: {
      accept: 'I’ll go up.',
      requires: [UNIT_THIRTEEN],
      text: 'The meter for Unit 13 is still running. Every night at two, somebody up there washes their hands. Go up the stairs in Block 12, past the weld, and see who it is.',
    },
    waiting: 'If it answers the door as you, don’t correct it. Just count the keys.',
    notes: [{ stepId: 'climb', text: 'Behind the scanner, stairs on the left. The lift will take you to four. After that it’s your own legs.' }],
    report: {
      stepId: 'report',
      text: 'So the thirteenth tenant is a signature. Yours, on a lease somebody else keeps renewing. The other name on it is the Landlord, and he has the top of the relay. People go up there to complain. I’ve yet to hear how it went. Try the Registry first. Noll has two of you on file.',
    },
    done: 'Your light was on at two this morning. I’m choosing to believe that was you.',
  }),
];
