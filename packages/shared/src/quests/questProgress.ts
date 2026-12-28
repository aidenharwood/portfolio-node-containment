import type { CreatureId } from '../combat/creatures.ts';
import type { CombatStyle } from '../combat/weapons.ts';
import type { AreaId, ItemId, NpcId, QuestId, WorldObjectId, DistrictId } from '../ids.ts';
import type { QuestStanding } from '../rules/conditions.ts';
import { givenItems } from '../rules/effects.ts';
import { objectiveGoal, QUEST_TIER_INFO, type QuestDefinition, type QuestMeasure, type QuestObjective, type QuestStepDefinition } from './questDefinition.ts';

export interface QuestProgress {
  readonly questId: QuestId;
  readonly status: 'active' | 'completed';
  readonly stepIndex: number;
  readonly stepId?: string;
  readonly objectiveProgress: readonly number[];
}

export type QuestLog = Readonly<Record<QuestId, QuestProgress>>;

export type QuestEvent =
  | { readonly type: 'talkedTo'; readonly npcId: NpcId; readonly about?: QuestId }
  | { readonly type: 'enteredArea'; readonly districtId: DistrictId; readonly areaId: AreaId }
  | { readonly type: 'interactedWith'; readonly objectId: WorldObjectId }
  | { readonly type: 'signal'; readonly signal: string }
  | { readonly type: 'loadoutChanged' }
  | { readonly type: 'standingChanged' }
  | { readonly type: 'defeated'; readonly creatureId: CreatureId; readonly style?: CombatStyle; readonly contained?: boolean }
  | { readonly type: 'contained'; readonly creatureId: CreatureId }
  | { readonly type: 'usedItem'; readonly itemId: ItemId }
  | { readonly type: 'gathered'; readonly itemId: ItemId; readonly count: number }
  | { readonly type: 'crafted'; readonly itemId: ItemId; readonly count: number };

export interface QuestStateProbe {
  countItem(itemId: ItemId): number;
  isEquipped(itemId: ItemId): boolean;
  levelOf(measure: QuestMeasure): number;
}

export interface QuestAdvance {
  readonly progress: QuestProgress;
  readonly completedSteps: readonly QuestStepDefinition[];
  readonly questCompleted: boolean;
}

function progressFromEvent(objective: QuestObjective, current: number, event: QuestEvent): number {
  switch (objective.type) {
    case 'talkTo':
      return event.type === 'talkedTo' && event.npcId === objective.npcId ? current + 1 : current;
    case 'enterArea':
      return event.type === 'enteredArea' && event.districtId === objective.districtId && event.areaId === objective.areaId
        ? current + 1
        : current;
    case 'interactWith':
      return event.type === 'interactedWith' && event.objectId === objective.objectId ? current + 1 : current;
    case 'signal':
      return event.type === 'signal' && event.signal === objective.signal ? current + 1 : current;
    case 'defeat':
      return event.type === 'defeated' && event.creatureId === objective.creatureId && (objective.style === undefined || event.style === objective.style) ? current + 1 : current;
    case 'contain':
      return event.type === 'contained' && event.creatureId === objective.creatureId ? current + 1 : current;
    case 'useItem':
      return event.type === 'usedItem' && event.itemId === objective.itemId ? current + 1 : current;
    case 'gather':
      return event.type === 'gathered' && event.itemId === objective.itemId ? current + event.count : current;
    case 'craft':
      return event.type === 'crafted' && event.itemId === objective.itemId ? current + event.count : current;
    case 'obtainItem':
    case 'equipItem':
    case 'reach':
      return current;
  }
}

function progressFromState(objective: QuestObjective, current: number, probe: QuestStateProbe): number {
  switch (objective.type) {
    case 'obtainItem':
      return probe.countItem(objective.itemId);
    case 'equipItem':
      return probe.isEquipped(objective.itemId) ? 1 : 0;
    case 'reach':
      return probe.levelOf(objective.measure);
    default:
      return current;
  }
}

const eventFor = (step: QuestStepDefinition, event: QuestEvent): QuestEvent =>
  step.either && event.type === 'defeated' && event.contained && step.objectives.some((objective) => objective.type === 'contain' && objective.creatureId === event.creatureId)
    ? { type: 'contained', creatureId: event.creatureId }
    : event;

export const stepMet = (step: QuestStepDefinition, counts: readonly number[]): boolean => {
  const met = (objective: QuestObjective, index: number): boolean => (counts[index] ?? 0) >= objectiveGoal(objective);
  return step.either ? step.objectives.some(met) : step.objectives.every(met);
};

const completedStep = (step: QuestStepDefinition, counts: readonly number[]): QuestStepDefinition => {
  const chosen = step.objectives.findIndex((objective, index) => (counts[index] ?? 0) >= objectiveGoal(objective));
  const outcome = step.either ? step.outcomes?.[chosen] : undefined;
  return outcome ? { ...step, onComplete: [...(step.onComplete ?? []), ...outcome] } : step;
};

const freshCounts = (step: QuestStepDefinition | undefined): number[] => step?.objectives.map(() => 0) ?? [];

export function startQuest(definition: QuestDefinition, probe: QuestStateProbe): QuestAdvance {
  const progress: QuestProgress = {
    questId: definition.id,
    status: 'active',
    stepIndex: 0,
    stepId: definition.steps[0]?.id,
    objectiveProgress: freshCounts(definition.steps[0]),
  };
  return advanceQuest(definition, progress, null, probe);
}

export function awaitsContainment(log: QuestLog, quests: ReadonlyMap<QuestId, QuestDefinition>, creatureId: CreatureId): boolean {
  return Object.values(log).some((progress) => {
    if (progress.status !== 'active') return false;
    const step = quests.get(progress.questId)?.steps[progress.stepIndex];
    return (
      step?.objectives.some(
        (objective, index) => objective.type === 'contain' && objective.creatureId === creatureId && (progress.objectiveProgress[index] ?? 0) < objective.count,
      ) ?? false
    );
  });
}

export function advanceQuest(
  definition: QuestDefinition,
  progress: QuestProgress,
  event: QuestEvent | null,
  probe: QuestStateProbe,
): QuestAdvance {
  if (progress.status === 'completed') return { progress, completedSteps: [], questCompleted: false };
  if (event?.type === 'talkedTo' && event.about !== undefined && event.about !== definition.id) return { progress, completedSteps: [], questCompleted: false };

  const completedSteps: QuestStepDefinition[] = [];
  let stepIndex = progress.stepIndex;
  let counts: number[] = [...progress.objectiveProgress];
  let pendingEvent = event;

  for (let step = definition.steps[stepIndex]; step; step = definition.steps[stepIndex]) {
    const eventForStep = pendingEvent;
    counts = step.objectives.map((objective, index) => {
      const current = counts[index] ?? 0;
      const afterEvent = eventForStep ? progressFromEvent(objective, current, eventFor(step, eventForStep)) : current;
      return Math.min(objectiveGoal(objective), progressFromState(objective, afterEvent, probe));
    });
    pendingEvent = null;

    if (!stepMet(step, counts)) break;

    completedSteps.push(completedStep(step, counts));
    stepIndex++;
    counts = freshCounts(definition.steps[stepIndex]);
  }

  const questCompleted = stepIndex >= definition.steps.length;
  return {
    progress: {
      questId: definition.id,
      status: questCompleted ? 'completed' : 'active',
      stepIndex: Math.min(stepIndex, definition.steps.length - 1),
      stepId: definition.steps[Math.min(stepIndex, definition.steps.length - 1)]?.id,
      objectiveProgress: questCompleted ? [] : counts,
    },
    completedSteps,
    questCompleted,
  };
}

export const questPointsOf = (quest: QuestDefinition): number => quest.questPoints ?? (quest.category === 'tutorial' ? 0 : QUEST_TIER_INFO[quest.tier ?? 'novice'].questPoints);

export const questPointsAvailable = (quests: Iterable<QuestDefinition>): number => [...quests].reduce((total, quest) => total + questPointsOf(quest), 0);

export function questPointsEarned(log: QuestLog, quests: ReadonlyMap<QuestId, QuestDefinition>): number {
  let total = 0;
  for (const [questId, progress] of Object.entries(log)) {
    const quest = quests.get(questId);
    if (quest && progress.status === 'completed') total += questPointsOf(quest);
  }
  return total;
}

export function questStanding(log: QuestLog, definition: QuestDefinition | undefined, questId: QuestId): QuestStanding {
  const progress = log[questId];
  if (!progress) return { status: 'notStarted' };
  if (progress.status === 'completed') return { status: 'completed' };
  return { status: 'active', stepId: definition?.steps[progress.stepIndex]?.id ?? '' };
}

export function activeQuestWantsItem(log: QuestLog, quests: ReadonlyMap<QuestId, QuestDefinition>, itemId: ItemId, held: number): boolean {
  return Object.values(log).some((progress) => {
    if (progress.status !== 'active') return false;
    const steps = quests.get(progress.questId)?.steps ?? [];
    return steps.some((step) => step.objectives.some((objective) => objective.type === 'obtainItem' && objective.itemId === itemId && held < objective.count));
  });
}

export const itemsHandledBy = (quest: QuestDefinition): ItemId[] => [
  ...new Set(quest.steps.flatMap((step) => [...step.objectives.flatMap((objective) => (objective.type === 'obtainItem' ? [objective.itemId] : [])), ...givenItems(step.onComplete).map(({ itemId }) => itemId)])),
];

export function realignedProgress(definition: QuestDefinition, progress: QuestProgress): QuestProgress {
  if (progress.status === 'active' && progress.stepId === undefined && definition.stepsAddedBeforeStepIds) {
    const stepIndex = Math.min(progress.stepIndex + definition.stepsAddedBeforeStepIds, definition.steps.length - 1);
    return { ...progress, stepIndex, stepId: definition.steps[stepIndex]?.id, objectiveProgress: freshCounts(definition.steps[stepIndex]) };
  }
  if (progress.status !== 'active' || progress.stepId === undefined || definition.steps[progress.stepIndex]?.id === progress.stepId) return progress;
  const successor = definition.retiredSteps?.[progress.stepId];
  const stepIndex = definition.steps.findIndex((step) => step.id === (successor ?? progress.stepId));
  if (stepIndex < 0) return progress;
  if (successor) return { ...progress, stepIndex, stepId: successor, objectiveProgress: freshCounts(definition.steps[stepIndex]) };
  return { ...progress, stepIndex, objectiveProgress: freshCounts(definition.steps[stepIndex]).map((zero, index) => progress.objectiveProgress[index] ?? zero) };
}
