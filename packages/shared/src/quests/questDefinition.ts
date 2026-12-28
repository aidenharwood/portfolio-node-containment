import type { AreaId, ItemId, NpcId, QuestId, WorldObjectId, DistrictId } from '../ids.ts';
import type { CreatureId } from '../combat/creatures.ts';
import type { CombatStyle } from '../combat/weapons.ts';
import type { GameEffect } from '../rules/effects.ts';
import type { SkillId } from '../character/skills.ts';

export type QuestMeasure = SkillId | 'combat' | 'questPoints';

export interface ReachHint {
  readonly objects?: readonly WorldObjectId[];
  readonly creatures?: readonly CreatureId[];
}

export type QuestObjective =
  | { readonly type: 'talkTo'; readonly npcId: NpcId; readonly label: string }
  | { readonly type: 'enterArea'; readonly districtId: DistrictId; readonly areaId: AreaId; readonly label: string }
  | { readonly type: 'obtainItem'; readonly itemId: ItemId; readonly count: number; readonly label: string; readonly from?: readonly CreatureId[]; readonly carriedBy?: readonly CreatureId[] }
  | { readonly type: 'equipItem'; readonly itemId: ItemId; readonly label: string }
  | { readonly type: 'interactWith'; readonly objectId: WorldObjectId; readonly count?: number; readonly label: string }
  | { readonly type: 'signal'; readonly signal: string; readonly label: string; readonly npcId?: NpcId; readonly searchObjects?: readonly WorldObjectId[]; readonly inOrder?: boolean }
  | { readonly type: 'defeat'; readonly creatureId: CreatureId; readonly count: number; readonly label: string; readonly style?: CombatStyle }
  | { readonly type: 'contain'; readonly creatureId: CreatureId; readonly count: number; readonly label: string }
  | { readonly type: 'useItem'; readonly itemId: ItemId; readonly label: string }
  | { readonly type: 'gather'; readonly itemId: ItemId; readonly count: number; readonly label: string }
  | { readonly type: 'craft'; readonly itemId: ItemId; readonly count: number; readonly label: string }
  | { readonly type: 'reach'; readonly measure: QuestMeasure; readonly level: number; readonly label: string; readonly toward?: ReachHint };

export interface QuestStepDefinition {
  readonly id: string;
  readonly journal: string;
  readonly fieldNote?: string;
  readonly objectives: readonly QuestObjective[];
  readonly onComplete?: readonly GameEffect[];
  readonly either?: boolean;
  readonly outcomes?: readonly (readonly GameEffect[])[];
}

export type QuestCategory = 'tutorial' | 'main' | 'side';

export const QUEST_TIERS = ['novice', 'intermediate', 'experienced', 'master', 'grandmaster'] as const;

export type QuestTier = (typeof QUEST_TIERS)[number];

export const QUEST_TIER_INFO: Readonly<Record<QuestTier, { readonly name: string; readonly questPoints: number }>> = {
  novice: { name: 'Novice', questPoints: 1 },
  intermediate: { name: 'Intermediate', questPoints: 2 },
  experienced: { name: 'Experienced', questPoints: 3 },
  master: { name: 'Master', questPoints: 4 },
  grandmaster: { name: 'Grandmaster', questPoints: 5 },
};

export interface QuestSupply {
  readonly itemId: ItemId;
  readonly count: number;
}

export interface QuestDefinition {
  readonly id: QuestId;
  readonly name: string;
  readonly category: QuestCategory;
  readonly summary: string;
  readonly steps: readonly QuestStepDefinition[];
  readonly rewards: readonly GameEffect[];
  readonly rewardSummary: readonly string[];
  readonly followUpQuestId?: QuestId;
  readonly stepsAddedBeforeStepIds?: number;
  readonly retiredSteps?: Readonly<Record<string, string>>;
  readonly offeredBy?: NpcId;
  readonly offerRequires?: readonly QuestId[];
  readonly recommendedLevel?: number;
  readonly tier?: QuestTier;
  readonly needs?: readonly QuestSupply[];
  readonly unlocks?: readonly string[];
  readonly questPoints?: number;
}

export const objectiveGoal = (objective: QuestObjective): number => {
  switch (objective.type) {
    case 'obtainItem':
      return objective.count;
    case 'interactWith':
      return objective.count ?? 1;
    case 'defeat':
    case 'contain':
    case 'gather':
    case 'craft':
      return objective.count;
    case 'reach':
      return objective.level;
    default:
      return 1;
  }
};
