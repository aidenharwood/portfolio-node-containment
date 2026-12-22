import type { ObjectInteraction, WorldObjectDefinition } from '../../world/entities.ts';
import { DRESSING_THEMES } from '../prefabs/types.ts';

export const LOCKER_SERVICE: readonly ObjectInteraction[] = [{ verb: 'Open', effects: [{ type: 'openStorage' }] }];

export const CONTRACT_SERVICE: readonly ObjectInteraction[] = [
  { verb: 'Read', effects: [{ type: 'openContracts' }] },
  { verb: 'Spend commendations', effects: [{ type: 'openShop', shopId: 'contracts-office' }] },
  { verb: 'Claim mastery', effects: [{ type: 'grantMasteryMantles' }] },
];

export const EXCHANGE_SERVICE: readonly ObjectInteraction[] = [
  { verb: 'Trade', effects: [{ type: 'openMarket', access: 'trade' }] },
  { verb: 'Collect', effects: [{ type: 'openMarket', access: 'collect' }] },
];

export const STORAGE_LOCKER: WorldObjectDefinition = {
  id: 'storage-locker',
  name: 'Storage Locker',
  examine: 'A battered steel locker. Every locker in the city opens onto the same shelves.',
  model: 'storageLocker',
  blocksMovement: true,
  furnishing: { mount: 'wall', homes: DRESSING_THEMES },
  interactions: LOCKER_SERVICE,
};
