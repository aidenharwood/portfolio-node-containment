import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import type { QuestlineDefinition } from '../../../quests/questline.ts';
import { ABOVE_THE_WELD, GOING_DOWN, LAST_PASSENGER, LONG_BLINK, LOST_IN_THE_WASH, TWO_ENTRIES, UNIT_THIRTEEN } from '../places.ts';
import { WELD_DIALOGUES, WELD_QUEST } from './aboveTheWeld.ts';
import { SHAFT_DIALOGUES, SHAFT_QUEST } from './goingDown.ts';
import { PASSENGER_DIALOGUES, PASSENGER_QUEST } from './lastPassenger.ts';
import { BLINK_DIALOGUES, BLINK_QUEST } from './longBlink.ts';
import { WASH_DIALOGUES, WASH_QUEST } from './rinseRow.ts';
import { ENTRIES_DIALOGUES, ENTRIES_QUEST } from './twoEntries.ts';
import { UNIT_THIRTEEN_DIALOGUES, UNIT_THIRTEEN_QUEST } from './unitThirteen.ts';

export const MERIDIAN_QUESTS: readonly QuestDefinition[] = [UNIT_THIRTEEN_QUEST, WELD_QUEST, ENTRIES_QUEST, SHAFT_QUEST, PASSENGER_QUEST, WASH_QUEST, BLINK_QUEST];

export const MERIDIAN_QUEST_DIALOGUES: readonly DialogueDefinition[] = [...PASSENGER_DIALOGUES, ...UNIT_THIRTEEN_DIALOGUES, ...WASH_DIALOGUES, ...BLINK_DIALOGUES, ...WELD_DIALOGUES, ...ENTRIES_DIALOGUES, ...SHAFT_DIALOGUES];

export const MERIDIAN_QUESTLINES: readonly QuestlineDefinition[] = [
  { id: 'block-12', name: 'Block 12', kind: 'main', summary: 'Trace the thirteenth tenant of Block 12 down the water main, up the stairs and through the city’s paperwork.', questIds: [UNIT_THIRTEEN, ABOVE_THE_WELD, TWO_ENTRIES, GOING_DOWN] },
  { id: 'floodline-cases', name: 'Floodline', kind: 'side', summary: 'Investigate reports that MCorp deleted from the public record.', questIds: [LAST_PASSENGER, LOST_IN_THE_WASH] },
  { id: 'spill-cases', name: 'The Spill', kind: 'side', summary: 'Follow the trade in rented sleep under the tram line.', questIds: [LONG_BLINK] },
];
