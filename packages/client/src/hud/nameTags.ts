import type { EntityId, PartyView } from '@containment/shared';
import type { GameRenderer } from '../render/gameRenderer.ts';
import type { ClientEntity, WorldState } from '../state/worldState.ts';
import { h } from '../ui/dom.ts';
import { onScreen } from './onScreen.ts';

export type NameTagTone = 'player' | 'party';

const TAG_LIFT = 0.18;
const NEARBY_OPACITY = 0.65;
const CLEAR_WITHIN_TILES = 24;
const GONE_BEYOND_TILES = 32;

export function nameTagTone(entity: Pick<ClientEntity, 'id' | 'kind' | 'dyingAt'>, selfEntityId: EntityId | null, party: PartyView | null): NameTagTone | null {
  if (entity.kind !== 'player' || entity.id === selfEntityId || entity.dyingAt !== null) return null;
  return party?.members.some(({ characterId }) => entity.id === `player:${characterId}`) ? 'party' : 'player';
}

export const nameTagOpacity = (tilesAway: number): number =>
  NEARBY_OPACITY * Math.max(0, Math.min(1, (GONE_BEYOND_TILES - tilesAway) / (GONE_BEYOND_TILES - CLEAR_WITHIN_TILES)));

export class NameTags {
  readonly element = h('div', { className: 'name-tags' });
  private readonly tags = new Map<EntityId, HTMLElement>();

  update(world: WorldState, renderer: GameRenderer, now: number, party: PartyView | null): void {
    const shown = new Set<EntityId>();
    const self = world.selfEntity;
    const from = self && world.renderPosition(self, now);
    for (const entity of world.entities.values()) {
      const tone = nameTagTone(entity, world.selfEntityId, party);
      if (!tone || !from) continue;
      const position = world.renderPosition(entity, now);
      const opacity = nameTagOpacity(Math.hypot(position.x - from.x, position.y - from.y));
      const anchor = opacity > 0 ? renderer.anchorFor(entity.id, now, TAG_LIFT) : null;
      if (!anchor || !onScreen(anchor)) continue;
      shown.add(entity.id);
      const tag = this.tags.get(entity.id) ?? this.createTag(entity);
      tag.dataset.tone = tone;
      tag.style.opacity = String(renderer.isBehindBuilding(entity.id, now) ? 0 : opacity);
      tag.style.transform = `translate(${Math.round(anchor.x)}px, ${Math.round(anchor.y)}px) translate(-50%, -100%)`;
    }
    for (const [entityId, tag] of this.tags) {
      if (shown.has(entityId)) continue;
      tag.remove();
      this.tags.delete(entityId);
    }
  }

  private createTag(entity: ClientEntity): HTMLElement {
    const tag = h('div', { className: 'name-tag' }, entity.name);
    this.element.append(tag);
    this.tags.set(entity.id, tag);
    return tag;
  }
}
