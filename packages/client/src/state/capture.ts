import { awaitsContainment, GAME_CONTENT, isWeakened, type SelfState } from '@containment/shared';
import type { ClientEntity } from './worldState.ts';

export type Capture = 'none' | 'wanted' | 'ready';

export function captureOf(self: SelfState | null, entity: ClientEntity): Capture {
  if (!self || !entity.creatureId || !entity.vitals || !awaitsContainment(self.quests, GAME_CONTENT.quests, entity.creatureId)) return 'none';
  return isWeakened(entity.vitals.integrity, entity.vitals.maxIntegrity) ? 'ready' : 'wanted';
}
