import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import type { QuestlineDefinition } from '../../../quests/questline.ts';
import { SEVEN_DIALOGUES, SEVEN_QUEST } from './blockSeven.ts';
import { BOWL_DIALOGUES, BOWL_QUEST } from './bringBackTheBowl.ts';
import { CLOCK_DIALOGUES, CLOCK_QUEST } from './clockingOff.ts';
import { COMPLAINTS_DIALOGUES, COMPLAINTS_QUEST } from './complaintsGoToSix.ts';
import { DELICATES_DIALOGUES, DELICATES_QUEST } from './delicates.ts';
import { DOG_DIALOGUES, DOG_QUEST } from './goodDog.ts';
import { GO_DIALOGUES, GO_QUEST } from './oneMoreGo.ts';
import { PLACE_DIALOGUES, PLACE_QUEST } from './onePlaceExtra.ts';
import { PEA_DIALOGUES, PEA_QUEST } from './peaSeason.ts';
import { PROOF_DIALOGUES, PROOF_QUEST } from './proofOfExistence.ts';
import { SENDER_DIALOGUES, SENDER_QUEST } from './returnToSender.ts';
import { DREAM_DIALOGUES, DREAM_QUEST } from './somebodyElsesDream.ts';
import { BALCONY_DIALOGUES, BALCONY_QUEST } from './somethingOnTheBalcony.ts';
import { TOOTHBRUSH_DIALOGUES, TOOTHBRUSH_QUEST } from './theFourthToothbrush.ts';
import { HALDEN_DIALOGUES, HALDEN_QUEST } from './theLateMrHalden.ts';
import { RIVER_DIALOGUES, RIVER_QUEST } from './theRiverComesIn.ts';
import { BOAT_DIALOGUES, BOAT_QUEST } from './theThirdBoat.ts';
import { SHOES_DIALOGUES, SHOES_QUEST } from './thirteenLeftShoes.ts';
import { VACANT_DIALOGUES, VACANT_QUEST } from './vacantPossession.ts';

const RECEPTION_QUESTS = [PROOF_QUEST];
const ODD_JOBS = [PLACE_QUEST, SHOES_QUEST, DELICATES_QUEST, PEA_QUEST, SENDER_QUEST, BOWL_QUEST, RIVER_QUEST, HALDEN_QUEST];
const CITY_WORKS = [DOG_QUEST, BALCONY_QUEST, BOAT_QUEST, DREAM_QUEST, GO_QUEST, CLOCK_QUEST];
const LANDLORD = [TOOTHBRUSH_QUEST, SEVEN_QUEST, COMPLAINTS_QUEST, VACANT_QUEST];

const idsOf = (quests: readonly QuestDefinition[]): string[] => quests.map(({ id }) => id);

export const MERIDIAN_QUESTS: readonly QuestDefinition[] = [...RECEPTION_QUESTS, ...LANDLORD, ...ODD_JOBS, ...CITY_WORKS];

export const MERIDIAN_QUEST_DIALOGUES: readonly DialogueDefinition[] = [
  ...PROOF_DIALOGUES,
  ...PLACE_DIALOGUES,
  ...SHOES_DIALOGUES,
  ...DELICATES_DIALOGUES,
  ...PEA_DIALOGUES,
  ...SENDER_DIALOGUES,
  ...BOWL_DIALOGUES,
  ...RIVER_DIALOGUES,
  ...HALDEN_DIALOGUES,
  ...DOG_DIALOGUES,
  ...BALCONY_DIALOGUES,
  ...BOAT_DIALOGUES,
  ...DREAM_DIALOGUES,
  ...GO_DIALOGUES,
  ...CLOCK_DIALOGUES,
  ...TOOTHBRUSH_DIALOGUES,
  ...SEVEN_DIALOGUES,
  ...COMPLAINTS_DIALOGUES,
  ...VACANT_DIALOGUES,
];

export const MERIDIAN_QUESTLINES: readonly QuestlineDefinition[] = [
  { id: 'reception', name: 'Reception', kind: 'main', summary: 'Seven stamps, and you exist.', questIds: idsOf(RECEPTION_QUESTS) },
  { id: 'the-landlord', name: 'The Landlord', kind: 'main', summary: 'In New Meridian the rent can be paid in money or in being remembered. Find out who has been collecting.', questIds: idsOf(LANDLORD) },
  { id: 'odd-jobs', name: 'Odd Jobs', kind: 'side', summary: 'Favours for people with peculiar problems. Take them in any order.', questIds: idsOf(ODD_JOBS) },
  { id: 'city-works', name: 'City Works', kind: 'side', summary: 'Longer jobs that want a trained hand, and open parts of the city that are shut.', questIds: idsOf(CITY_WORKS) },
];
