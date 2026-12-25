import { FACING_STEP, isSeated, tileKey, type CharacterAppearance, type CreatureModel, type GameContent, type Heading, type ItemId, type NpcActivity, type ResolvedLevel, type TilePoint } from '@containment/shared';

export type ActorSpec =
  | { readonly kind: 'npc'; readonly id: string; readonly appearance: CharacterAppearance; readonly gear: readonly ItemId[]; readonly position: TilePoint; readonly activity?: NpcActivity; readonly heading?: Heading }
  | { readonly kind: 'creature'; readonly id: string; readonly model: CreatureModel; readonly position: TilePoint };

export function actorsOf(content: GameContent, level: ResolvedLevel): ActorSpec[] {
  const actors: ActorSpec[] = [];
  const seats = new Map(level.objects.map(({ position, facing }) => [tileKey(position), facing]));
  for (const placement of level.npcs) {
    const npc = content.npcs.get(placement.npcId);
    const first = placement.routine?.[0];
    const facing = first?.facing ?? (first && isSeated(first.doing) ? seats.get(tileKey(first)) : undefined);
    if (npc) actors.push({ kind: 'npc', id: placement.instanceId, appearance: npc.appearance, gear: npc.gear, position: placement.position, ...(first?.doing ? { activity: first.doing } : {}), ...(facing ? { heading: FACING_STEP[facing] } : {}) });
  }
  for (const placement of level.creatures) {
    const creature = content.creatures.get(placement.creatureId);
    if (creature) actors.push({ kind: 'creature', id: placement.instanceId, model: creature.model, position: placement.position });
  }
  return actors;
}
