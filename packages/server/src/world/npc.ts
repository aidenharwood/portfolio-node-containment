import { FACING_STEP, type EntityId, type EntitySnapshot, type Heading, type NpcDefinition, type NpcPlacement, type TilePoint } from '@containment/shared';

export class Npc {
  readonly entityId: EntityId;
  readonly placement: NpcPlacement;
  readonly definition: NpcDefinition;
  position: TilePoint;
  heading: Heading = FACING_STEP.south;
  path: TilePoint[] = [];
  readonly listeners = new Set<EntityId>();
  nextStop = 0;
  pauseTicks = 0;

  constructor(placement: NpcPlacement, definition: NpcDefinition) {
    this.entityId = `npc:${placement.instanceId}`;
    this.placement = placement;
    this.definition = definition;
    this.position = placement.position;
  }

  get home(): TilePoint {
    return this.placement.position;
  }

  snapshot(): EntitySnapshot {
    return {
      id: this.entityId,
      kind: 'npc',
      name: this.definition.name,
      title: this.definition.title,
      position: this.position,
      heading: this.heading,
      appearance: this.definition.appearance,
      gear: this.definition.gear,
      npcId: this.definition.id,
    };
  }
}
