import {
  chebyshevDistance,
  countItem,
  CREATURE_NOTICE_MARKS,
  GAME_CONTENT,
  ignoresForms,
  isCreatureNotice,
  isOverdue,
  levelForExperience,
  NOTICE_SKILL,
  STANDARD_TICK_MS,
  type CreatureNotice,
  type CreatureNoticeKind,
  type NoticeDefinition,
  type RepossessionNotice,
  type SelfState,
  type TilePoint,
} from '@containment/shared';
import { captureOf } from './capture.ts';
import type { ClientEntity } from './worldState.ts';

export type AimedNotice = CreatureNotice | RepossessionNotice;

const ALREADY_SERVED: Readonly<Record<CreatureNoticeKind, string>> = {
  stay: 'Already tied up',
  downgrade: 'Already downgraded',
  liability: 'Already named in a dispute',
  final: 'Has had its one and only',
};

export const isAimed = (notice: NoticeDefinition): notice is AimedNotice => isCreatureNotice(notice) || notice.kind === 'repossession';

export const psionicsLevel = (self: SelfState): number => levelForExperience(self.skills[NOTICE_SKILL]);

export const servingsLeft = (self: SelfState, notice: NoticeDefinition): number =>
  Math.min(...notice.cost.map(({ itemId, count }) => Math.floor(countItem(self.inventory, itemId) / count)));

export const canServe = (self: SelfState | null, notice: NoticeDefinition): boolean => self !== null && psionicsLevel(self) >= notice.level && servingsLeft(self, notice) > 0;

function lengthOf(ticks: number): string {
  const seconds = Math.round((ticks * STANDARD_TICK_MS) / 1000);
  return seconds >= 60 && seconds % 60 === 0 ? `${seconds / 60} min` : `${seconds}s`;
}

const percent = (share: number): string => `${Math.round(share * 100)}%`;

export function effectOf(notice: NoticeDefinition): string {
  switch (notice.kind) {
    case 'stay':
      return `The creature cannot move for ${lengthOf(notice.holdTicks)}.`;
    case 'downgrade':
      return `The creature loses ${percent(notice.defenceCut)} of its defence for ${lengthOf(notice.holdTicks)}.`;
    case 'liability':
      return `Up to ${notice.parties} creatures nearby take ${percent(notice.share)} of the damage as well, for ${lengthOf(notice.holdTicks)}.`;
    case 'final':
      return `Below ${percent(notice.threshold)} integrity only. Cannot miss, and hits for ${notice.hitScale}× a full psionic hit.`;
    case 'repossession':
      return `Brings an item to you from up to ${notice.range} tiles away.`;
    case 'address':
      return 'Takes you to an address you have registered.';
    case 'rush':
      return `Refines up to ${notice.batch} of one thing with no ${notice.station}.`;
    case 'unlisted':
      return `Creatures ignore you for ${lengthOf(notice.holdTicks)}, or until you attack.`;
    case 'amendment':
      return 'Adds a lasting power to an implant or a utility item.';
  }
}

const isEntity = (on: ClientEntity | TilePoint): on is ClientEntity => 'marks' in on;

function creatureRefusal(self: SelfState, notice: CreatureNotice, entity: ClientEntity): string | null {
  const creature = entity.creatureId ? GAME_CONTENT.creatures.get(entity.creatureId) : undefined;
  if (!creature) return null;
  if (entity.marks.has(CREATURE_NOTICE_MARKS[notice.kind])) return ALREADY_SERVED[notice.kind];
  if (notice.kind === 'stay' && ignoresForms(creature)) return 'Does not recognise the form';
  if (notice.kind !== 'final') return null;
  if (captureOf(self, entity) !== 'none') return 'Wanted alive';
  const { integrity, maxIntegrity } = entity.vitals ?? { integrity: creature.integrity, maxIntegrity: creature.integrity };
  return isOverdue(notice, integrity, maxIntegrity) ? null : `Only at ${Math.floor(maxIntegrity * notice.threshold)} integrity or less`;
}

export function refusalOf(self: SelfState | null, from: TilePoint | null, notice: AimedNotice, on: ClientEntity | TilePoint): string | null {
  if (!self || !canServe(self, notice)) return 'You cannot serve that yet';
  if (isEntity(on)) return notice.kind === 'repossession' ? null : creatureRefusal(self, notice, on);
  return notice.kind === 'repossession' && from && chebyshevDistance(from, on) > notice.range ? `Only within ${notice.range} tiles` : null;
}
