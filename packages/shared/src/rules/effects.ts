import type { SkillId } from '../character/skills.ts';
import type { CraftingStation } from '../crafting/recipes.ts';
import type { MarketAccess } from '../economy/market.ts';
import type { ItemId, QuestId, DistrictId, TramStationId } from '../ids.ts';
import type { TilePoint } from '../world/geometry.ts';

export type GameEffect =
  | { readonly type: 'giveItem'; readonly itemId: ItemId; readonly count?: number }
  | { readonly type: 'takeItem'; readonly itemId: ItemId; readonly count?: number }
  | { readonly type: 'grantExperience'; readonly skill: SkillId; readonly amount: number }
  | { readonly type: 'grantStyleExperience'; readonly amount: number }
  | { readonly type: 'startQuest'; readonly questId: QuestId }
  | { readonly type: 'relaySignal'; readonly signal: string; readonly index: number;
      readonly stages: readonly string[]; readonly seconds: number; readonly text: string }
  | { readonly type: 'emitSignal'; readonly signal: string }
  | { readonly type: 'setFlag'; readonly flag: string }
  | { readonly type: 'notify'; readonly text: string }
  | { readonly type: 'teleport'; readonly districtId: DistrictId; readonly position: TilePoint }
  | { readonly type: 'climb'; readonly storeys: number }
  | { readonly type: 'openShop'; readonly shopId: string }
  | { readonly type: 'openCrafting'; readonly station: CraftingStation }
  | { readonly type: 'openStorage' }
  | { readonly type: 'openMarket'; readonly access?: MarketAccess }
  | { readonly type: 'openContracts' }
  | { readonly type: 'restoreIntegrity' }
  | { readonly type: 'grantMasteryMantles' }
  | { readonly type: 'openTramMap' }
  | { readonly type: 'discoverStation'; readonly stationId: TramStationId };

export const givenItems = (effects: readonly GameEffect[] | undefined): { readonly itemId: ItemId; readonly count: number }[] =>
  (effects ?? []).flatMap((effect) => (effect.type === 'giveItem' ? [{ itemId: effect.itemId, count: effect.count ?? 1 }] : []));
