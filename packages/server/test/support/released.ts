import { FLOODLINE, GAME_CONTENT as content, locate, type CharacterRecord, type QuestLog } from '@containment/shared';

export const completedLog = (...questIds: readonly string[]): QuestLog =>
  Object.fromEntries(questIds.map((questId) => [questId, { questId, status: 'completed' as const, stepIndex: content.quests.get(questId)?.steps.length ?? 0, objectiveProgress: [] }]));

export const RINSE_ROW_PIER = locate(content, FLOODLINE, content.districts.get(FLOODLINE)!.anchors!.start!)!;

export const released = (record: CharacterRecord, ...finished: readonly string[]): CharacterRecord => ({
  ...record,
  location: RINSE_ROW_PIER,
  quests: completedLog(content.newCharacter.startingQuestId!, ...finished),
});
