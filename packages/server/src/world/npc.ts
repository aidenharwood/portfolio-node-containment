import {
  FACING_STEP,
  isSeated,
  samePoint,
  type EntityId,
  type EntitySnapshot,
  type Facing,
  type Heading,
  type NpcActivity,
  type NpcDefinition,
  type NpcPlacement,
  type NpcStop,
  type Routine,
  type TilePoint,
} from '@containment/shared';

const ENTITY_PREFIX = 'npc:';

export const instanceIdOf = (entityId: EntityId): string => (entityId.startsWith(ENTITY_PREFIX) ? entityId.slice(ENTITY_PREFIX.length) : '');

export class Npc {
  readonly entityId: EntityId;
  readonly placement: NpcPlacement;
  readonly definition: NpcDefinition;
  readonly routine: Routine;
  position: TilePoint;
  heading: Heading = FACING_STEP.south;
  path: TilePoint[] = [];
  activity: NpcActivity | null = null;
  resting: NpcStop | null = null;
  readonly listeners = new Set<EntityId>();
  nextStop = 0;
  pauseTicks = 0;
  strideTicks = 0;
  retryTicks = 0;
  heedTicks = 0;
  patience = 0;
  greetingsGiven = 0;

  constructor(placement: NpcPlacement, definition: NpcDefinition, seatFacing: (seat: TilePoint) => Facing = () => 'south') {
    this.entityId = `${ENTITY_PREFIX}${placement.instanceId}`;
    this.placement = placement;
    this.definition = definition;
    this.position = placement.position;
    this.routine = (placement.routine ?? []).map((stop) => (isSeated(stop.doing) && !stop.facing ? { ...stop, facing: seatFacing(stop) } : stop));
    const first = this.routine[0];
    if (!first || !samePoint(first, this.position)) return;
    this.rest(first);
    this.activity = first.doing ?? null;
    if (first.facing) this.heading = FACING_STEP[first.facing];
  }

  get seat(): NpcStop | undefined {
    return this.routine.find((stop) => isSeated(stop.doing) && samePoint(stop, this.position));
  }

  get home(): TilePoint {
    return this.placement.position;
  }

  rest(stop: NpcStop): void {
    this.resting = stop;
    this.pauseTicks = stop.waitTicks;
    this.nextStop = (this.nextStop + 1) % this.routine.length;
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
      ...(this.activity ? { activity: this.activity } : {}),
    };
  }
}
