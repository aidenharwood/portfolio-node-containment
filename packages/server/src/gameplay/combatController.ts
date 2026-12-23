import {
  chebyshevDistance,
  chunkKeyOf,
  chunkOf,
  interestSet,
  type ChunkKey,
  combatExperience,
  fortitudeCarryAfter,
  combatLevel,
  awaitsContainment,
  REGENERATION_INTERVAL_TICKS,
  regenerationPerInterval,
  activeQuestWantsItem,
  countItem,
  type LootEntry,
  CONTAINMENT_CLASS_INFO,
  containmentExperience,
  containmentBlocker,
  containmentReadiness,
  isWeakenedFor,
  isWithinContainmentReach,
  ignoresOutclassedPlayer,
  defeatExperience,
  creatureDefence,
  defenceAgainst,
  studiedFlag,
  scaledRespawnTicks,
  boostStats,
  deriveCombatProfile,
  shieldedHazardDamage,
  hasLineOfSight,
  isBodyWithinAttackRange,
  bodyDistance,
  facingTiles,
  nearestFootprintTile,
  equippedStyle,
  playerAttackProfile,
  rollAttack,
  samePoint,
  type AttackOutcome,
  type AttackProfile,
  type CombatStyle,
  type GameContent,
  type InstanceId,
  type NoticeTone,
  type ProjectileKind,
  type QuestEvent,
  type TilePoint,
} from '@containment/shared';
import type { Creature } from '../world/creature.ts';
import type { Player } from '../world/player.ts';
import type { World } from '../world/world.ts';
import type { LevelInstance } from '../world/levelInstance.ts';
import type { EffectRunner } from './effectRunner.ts';
import { EncounterController, type EncounterHost } from './encounterController.ts';

export interface CombatHost {
  raiseQuestEvent(player: Player, event: QuestEvent): void;
  notify(player: Player, tone: NoticeTone, text: string): void;
  recoverIncapacitated(player: Player): void;
  onIncapacitated(player: Player): void;
  onAttacked(player: Player): void;
  onDamaged(player: Player): void;
  dropToGround(owner: Player, itemId: string, quantity: number, position: TilePoint): void;
  partyMatesOf(player: Player): readonly Player[];
}

const DEATH_ANIMATION_TICKS = 3;
export const PLAYER_RECOVERY_TICKS = 7;
const CHASE_REPATH_TICKS = 2;
const CREATURE_PATH_SEARCH_LIMIT = 400;
const OUT_OF_COMBAT_TICKS = 16;
const ENGAGEMENT_TICKS = 12;
const ENGAGED_CHASE_EXTRA_TILES = 10;

const sameEncounter = (one: Creature, other: Creature): boolean => (one.summoner ?? one.entityId) === (other.summoner ?? other.entityId);

export const SINGLE_WAY_TARGET_TAKEN = 'Someone else is already fighting that.';
export const SINGLE_WAY_UNDER_ATTACK = "You're already under attack.";

export class CombatController implements EncounterHost {
  private readonly content: GameContent;
  private readonly world: World;
  private readonly effects: EffectRunner;
  private readonly host: CombatHost;
  private readonly random: () => number;
  private readonly encounters: EncounterController;

  constructor(content: GameContent, world: World, effects: EffectRunner, host: CombatHost, random: () => number) {
    this.content = content;
    this.world = world;
    this.effects = effects;
    this.host = host;
    this.random = random;
    this.encounters = new EncounterController(content, this, random);
  }

  engage(player: Player, instanceId: InstanceId, tick: number): void {
    const level = this.world.levelOf(player);
    const creature = level.creatureByInstance(instanceId);
    if (!creature?.isAlive || !level.isInterestOf(player, creature.position)) return;
    const refusal = this.singleWayRefusal(player, creature, level, tick);
    if (refusal) {
      this.host.notify(player, 'warning', refusal);
      return;
    }
    const finishing = player.heldFireOn === creature.entityId && isWeakenedFor(creature.definition, creature.integrity, player.record.skills);
    player.pendingInteraction = null;
    player.combatTargetId = creature.entityId;
    player.containTargetId = null;
    player.heldFireOn = null;
    player.finishingTargetId = finishing ? creature.entityId : null;
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  contain(player: Player, instanceId: InstanceId, tick: number): void {
    const level = this.world.levelOf(player);
    const creature = level.creatureByInstance(instanceId);
    if (!creature?.isAlive || !level.isInterestOf(player, creature.position)) return;
    const blocker = containmentBlocker(creature.definition, creature.integrity, player.record.skills);
    if (blocker) {
      this.host.notify(player, 'warning', blocker);
      return;
    }
    const refusal = this.singleWayRefusal(player, creature, level, tick);
    if (refusal) {
      this.host.notify(player, 'warning', refusal);
      return;
    }
    player.pendingInteraction = null;
    player.combatTargetId = creature.entityId;
    player.containTargetId = creature.entityId;
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  disengage(player: Player): void {
    player.containTargetId = null;
    player.heldFireOn = null;
    player.finishingTargetId = null;
    if (player.combatTargetId === null) return;
    player.combatTargetId = null;
    player.lastChaseTarget = null;
    player.sendVitals();
  }

  dismiss(creature: Creature, level: LevelInstance): void {
    this.encounters.reset(creature, level);
    level.removeCreature(creature);
    for (const player of level.players.values()) {
      if (player.combatTargetId === creature.entityId) this.disengage(player);
    }
  }

  tick(tick: number): void {
    for (const level of this.world.instances()) {
      const watched = level.watchedChunks();
      for (const creature of level.creatures.values()) this.updateCreature(creature, level, tick, watched);
      for (const player of [...level.players.values()]) {
        if (level.players.has(player.entityId)) this.updatePlayer(player, level, tick);
      }
      if (tick % REGENERATION_INTERVAL_TICKS === 0) this.regenerate(level, tick);
    }
  }

  private updatePlayer(player: Player, level: LevelInstance, tick: number): void {
    if (player.incapacitatedAtTick !== null) {
      if (tick >= player.incapacitatedAtTick + PLAYER_RECOVERY_TICKS) this.recover(player);
      return;
    }
    if (player.combatTargetId === null) return;
    const creature = level.creatures.get(player.combatTargetId);
    if (!creature?.isAlive) {
      this.disengage(player);
      return;
    }

    const sightline = (from: TilePoint, to: TilePoint) => hasLineOfSight(level.layout, from, to);
    if (player.containTargetId === creature.entityId) {
      if (isWithinContainmentReach(player.position, { position: creature.position, size: creature.size }, sightline) && !level.isSafe(player.position)) {
        player.path = [];
        player.lastChaseTarget = null;
        this.containCreature(player, creature, level, tick);
      } else this.chase(player, creature);
      return;
    }

    const attack = playerAttackProfile(player.record.skills, player.record.equipment, this.content.items, boostStats(player.boosts));
    if (isBodyWithinAttackRange(attack, { position: player.position, size: 1 }, creature, sightline) && !level.isSafe(player.position)) {
      player.path = [];
      player.lastChaseTarget = null;
      if (tick < player.nextAttackTick) return;
      const refusal = this.singleWayRefusal(player, creature, level, tick);
      if (refusal) {
        this.host.notify(player, 'warning', refusal);
        this.disengage(player);
        return;
      }
      const restrained = this.pullsBlows(player, creature);
      if (restrained && isWeakenedFor(creature.definition, creature.integrity, player.record.skills)) {
        this.holdFire(player, creature);
        return;
      }
      this.engageBoth(player, creature, tick);
      this.world.faceBody(player, creature);
      player.nextAttackTick = tick + attack.speedTicks;
      player.lastCombatTick = tick;
      const studied = player.hasFlag(studiedFlag(creature.definition.id));
      const outcome = rollAttack(attack, creatureDefence(creature.fightingDefinition, attack.style, studied), this.random);
      const damage = restrained ? Math.min(outcome.damage, creature.integrity - 1) : outcome.damage;
      creature.integrity = Math.max(0, creature.integrity - damage);
      if (damage > 0) creature.contributors.add(player.entityId);
      level.broadcastNear(creature.position, {
        type: 'combat.hit',
        attackerId: player.entityId,
        targetId: creature.entityId,
        outcome: outcome.hit ? 'hit' : 'miss',
        damage,
        style: attack.style,
        ...(attack.weapon ? { weapon: attack.weapon } : {}),
        vitals: creature.vitals(),
      });
      for (const award of combatExperience(attack.style, damage, player.fortitudeCarry)) {
        this.effects.awardExperience(player, award.skill, award.amount, false);
      }
      player.fortitudeCarry = fortitudeCarryAfter(damage, player.fortitudeCarry);
      if (creature.targetId === null) {
        creature.targetId = player.entityId;
        creature.returningHome = false;
      }
      if (creature.integrity <= 0) this.defeatCreature(creature, level, player, tick);
      return;
    }

    this.chase(player, creature);
  }

  private chase(player: Player, creature: Creature): void {
    const chaseStale = !player.lastChaseTarget || !samePoint(player.lastChaseTarget, creature.position);
    if (player.path.length === 0 || chaseStale) {
      if (!this.world.approachBody(player, creature)) {
        this.host.notify(player, 'warning', "You can't reach that.");
        this.disengage(player);
        return;
      }
      player.lastChaseTarget = creature.position;
    }
  }

  private pullsBlows(player: Player, creature: Creature): boolean {
    if (!creature.definition.containment || player.finishingTargetId === creature.entityId) return false;
    if (this.questAwaitsContainment(player, creature)) return true;
    return containmentReadiness(creature.definition, player.record.skills) === null;
  }

  private holdFire(player: Player, creature: Creature): void {
    player.path = [];
    if (player.heldFireOn === creature.entityId) return;
    player.heldFireOn = creature.entityId;
    const name = creature.definition.name;
    const readiness = containmentReadiness(creature.definition, player.record.skills);
    if (readiness && this.questAwaitsContainment(player, creature)) {
      this.host.notify(player, 'warning', `${name} is weakened, and your orders are to contain it. ${readiness} Attack it again only if you mean to finish it.`);
      return;
    }
    this.host.notify(player, 'info', `${name} is weakened. Contain it now, or attack it again to finish it.`);
  }

  private questAwaitsContainment(player: Player, creature: Creature): boolean {
    return awaitsContainment(player.record.quests, this.content.quests, creature.definition.id);
  }

  private containCreature(player: Player, creature: Creature, level: LevelInstance, tick: number): void {
    player.containTargetId = null;
    const blocker = containmentBlocker(creature.definition, creature.integrity, player.record.skills);
    if (blocker) {
      this.host.notify(player, 'warning', blocker);
      this.disengage(player);
      return;
    }
    this.world.faceBody(player, creature);
    player.lastCombatTick = tick;
    this.defeatCreature(creature, level, player, tick, player);
  }

  private updateCreature(creature: Creature, level: LevelInstance, tick: number, watched: ReadonlySet<ChunkKey>): void {
    if (creature.state === 'dying' && tick >= creature.diedAtTick + DEATH_ANIMATION_TICKS) {
      creature.state = 'despawned';
      if (creature.transient) level.removeCreature(creature);
      else level.broadcastNear(creature.position, { type: 'world.entityDespawned', entityId: creature.entityId });
      return;
    }
    if (creature.state === 'despawned' && tick >= creature.diedAtTick + creature.respawnDelayTicks) {
      creature.respawn(level.freeAnchorNear(creature, creature.home));
      level.occupy(creature);
      level.broadcastNear(creature.position, { type: 'world.entitySpawned', entity: creature.snapshot() });
      return;
    }
    if (!creature.isAlive) return;

    const isWatched = watched.has(chunkKeyOf(creature.position));
    if (creature.targetId && this.targetAbandoned(creature, level)) {
      if (isWatched) this.sendHome(creature, level);
      else {
        this.resetHome(creature, level);
        level.broadcastNear(creature.position, { type: 'world.entitySpawned', entity: creature.snapshot() });
      }
    }
    if (!isWatched) {
      if (creature.encounter?.engaged) this.encounters.reset(creature, level);
      return;
    }

    const definition = creature.definition;
    if (!creature.returningHome && this.beyondLeash(creature, tick)) this.sendHome(creature, level);
    if (creature.returningHome) {
      if (samePoint(creature.position, creature.home) || creature.path.length === 0) creature.returningHome = false;
      return;
    }

    const rival = this.engagedRival(creature, level, tick);
    if (rival) creature.targetId = rival.entityId;
    let target = creature.targetId ? level.players.get(creature.targetId) : undefined;
    if (target && this.playerBusyElsewhere(target, creature, level, tick)) target = undefined;
    if (creature.targetId && (!target || target.isIncapacitated || target.isRidingTram)) {
      creature.targetId = null;
      target = undefined;
    }
    if (!target && definition.aggressive) {
      target = this.findAggroTarget(creature, level, tick);
      if (target) creature.targetId = target.entityId;
    }
    if (!target) {
      if (creature.encounter?.engaged) this.encounters.reset(creature, level);
      return;
    }
    if (level.isSafe(target.position)) {
      this.sendHome(creature, level);
      return;
    }

    this.encounters.update(creature, level, target, tick);
    if (!creature.isAlive || target.isIncapacitated) return;
    const attack = creature.attackProfile();
    const sightline = (from: TilePoint, to: TilePoint) => hasLineOfSight(level.layout, from, to);
    if (isBodyWithinAttackRange(attack, creature, { position: target.position, size: 1 }, sightline)) {
      creature.path = [];
      if (tick < creature.nextAttackTick) return;
      creature.nextAttackTick = tick + attack.speedTicks;
      this.world.faceNpc(creature, target.position, level, creature.size);
      this.resolveCreatureAttack(creature, target, attack, level, tick, true);
      return;
    }

    if (tick - creature.lastPathTick >= CHASE_REPATH_TICKS) {
      creature.lastPathTick = tick;
      creature.path = level.creaturePathBetween(creature, target.position, true, CREATURE_PATH_SEARCH_LIMIT, creature.blockedStep) ?? [];
      creature.blockedStep = false;
    }
  }

  strike(creature: Creature, player: Player, attack: AttackProfile, level: LevelInstance, tick: number): void {
    this.resolveCreatureAttack(creature, player, attack, level, tick, false);
  }

  scorch(creature: Creature, player: Player, damage: number, level: LevelInstance, tick: number): void {
    const resistance = deriveCombatProfile(player.record.skills, player.combatStats(this.content.items)).hazardResistance;
    this.landOnPlayer(creature, player, { hit: true, damage: shieldedHazardDamage(damage, resistance) }, creature.definition.attack.style, level, tick);
  }

  private resolveCreatureAttack(creature: Creature, player: Player, attack: AttackProfile, level: LevelInstance, tick: number, engage: boolean): void {
    const profile = deriveCombatProfile(player.record.skills, player.combatStats(this.content.items));
    const outcome = rollAttack(attack, defenceAgainst(profile, attack.style), this.random);
    if (engage) this.engageBoth(player, creature, tick);
    this.landOnPlayer(creature, player, outcome, attack.style, level, tick, attack.projectile);
  }

  private landOnPlayer(creature: Creature, player: Player, outcome: AttackOutcome, style: CombatStyle, level: LevelInstance, tick: number, projectile?: ProjectileKind): void {
    player.lastCombatTick = tick;
    player.setIntegrity(player.integrity - outcome.damage);
    this.host.onAttacked(player);
    if (outcome.damage > 0) this.host.onDamaged(player);
    level.broadcastNear(player.position, {
      type: 'combat.hit',
      attackerId: creature.entityId,
      targetId: player.entityId,
      outcome: outcome.hit ? 'hit' : 'miss',
      damage: outcome.damage,
      style,
      ...(projectile ? { projectile } : {}),
      vitals: player.vitals(),
    });

    if (player.isIncapacitated) {
      this.incapacitate(player, level, tick);
      return;
    }
    const idle = player.combatTargetId === null && player.path.length === 0 && !player.pendingInteraction && !player.dialogue;
    if (idle) {
      player.combatTargetId = creature.entityId;
      player.heldFireOn = null;
      player.finishingTargetId = null;
      player.sendVitals();
    }
  }

  private defeatCreature(creature: Creature, level: LevelInstance, killer: Player, tick: number, container: Player | null = null): void {
    this.encounters.reset(creature, level);
    level.vacate(creature);
    creature.state = 'dying';
    creature.diedAtTick = tick;
    creature.respawnDelayTicks = scaledRespawnTicks(creature.definition.respawnTicks, level.players.size);
    creature.targetId = null;
    creature.engagedWith = null;
    creature.path = [];
    level.broadcastNear(creature.position, {
      type: 'combat.death',
      entityId: creature.entityId,
      ...(container ? { containedBy: container.entityId } : {}),
    });

    for (const player of level.players.values()) {
      if (player.combatTargetId === creature.entityId) this.disengage(player);
    }
    this.forgetFinishing(creature, level);

    const credited = new Set([...creature.contributors, killer.entityId]);
    creature.contributors.clear();
    for (const entityId of credited) {
      const player = level.players.get(entityId);
      if (player) this.rewardDefeat(player, creature, nearestFootprintTile(creature.position, creature.size, player.position), container !== null);
    }
    this.creditPartyMates(credited, creature, level, container !== null);
    if (container) this.rewardContainment(container, creature, nearestFootprintTile(creature.position, creature.size, container.position));
  }

  private creditPartyMates(credited: ReadonlySet<string>, creature: Creature, level: LevelInstance, contained: boolean): void {
    const shared = new Set<string>();
    for (const entityId of credited) {
      const player = level.players.get(entityId);
      if (!player) continue;
      for (const mate of this.host.partyMatesOf(player)) {
        if (credited.has(mate.entityId) || shared.has(mate.entityId)) continue;
        if (level.players.get(mate.entityId) !== mate || !level.isInterestOf(mate, creature.position)) continue;
        shared.add(mate.entityId);
        this.host.raiseQuestEvent(mate, { type: 'defeated', creatureId: creature.definition.id, contained });
      }
    }
  }

  private rewardContainment(player: Player, creature: Creature, position: TilePoint): void {
    const profile = creature.definition.containment;
    if (!profile) return;
    const label = creature.definition.designation ? `${creature.definition.designation} (${creature.definition.name})` : creature.definition.name;
    this.host.notify(player, 'success', `${label} contained. Class: ${CONTAINMENT_CLASS_INFO[profile.containmentClass].name}.`);
    this.effects.awardExperience(player, 'containment', containmentExperience(creature.definition), true);
    const style = equippedStyle(player.record.equipment, this.content.items);
    for (const award of defeatExperience(style, creature.definition.experience)) {
      this.effects.awardExperience(player, award.skill, award.amount, false);
    }
    const loot = this.lootFor(player, profile.loot);
    if (loot.length > 0) {
      for (const entry of loot) this.host.dropToGround(player, entry.itemId, entry.count, position);
      const names = loot.map((entry) => `${entry.count > 1 ? `${entry.count} × ` : ''}${this.content.items.get(entry.itemId)?.name ?? entry.itemId}`);
      player.send({ type: 'chat.message', channel: 'system', text: `Containment bonus: ${names.join(', ')}` });
    }
    this.host.raiseQuestEvent(player, { type: 'contained', creatureId: creature.definition.id });
  }

  private lootFor(player: Player, entries: readonly LootEntry[]): LootEntry[] {
    return entries.filter((entry) => {
      if (this.content.items.get(entry.itemId)?.category !== 'quest') return this.random() < entry.chance;
      const held = countItem(player.record.inventory, entry.itemId);
      return activeQuestWantsItem(player.record.quests, this.content.quests, entry.itemId, held) && this.random() < entry.chance;
    });
  }

  private rewardDefeat(player: Player, creature: Creature, position: TilePoint, contained: boolean): void {
    const style = playerAttackProfile(player.record.skills, player.record.equipment, this.content.items).style;
    for (const award of defeatExperience(style, creature.definition.experience)) {
      this.effects.awardExperience(player, award.skill, award.amount, false);
    }
    const loot = creature.transient ? [] : this.lootFor(player, creature.definition.loot);
    if (loot.length > 0) {
      for (const entry of loot) this.host.dropToGround(player, entry.itemId, entry.count, position);
      const names = loot.map((entry) => `${entry.count > 1 ? `${entry.count} × ` : ''}${this.content.items.get(entry.itemId)?.name ?? entry.itemId}`);
      player.send({ type: 'chat.message', channel: 'system', text: `Loot dropped: ${names.join(', ')}` });
    }
    this.host.raiseQuestEvent(player, { type: 'defeated', creatureId: creature.definition.id, style, contained });
  }

  recover(player: Player): void {
    if (player.incapacitatedAtTick === null) return;
    player.incapacitatedAtTick = null;
    this.host.recoverIncapacitated(player);
  }

  private incapacitate(player: Player, level: LevelInstance, tick: number): void {
    level.broadcastNear(player.position, { type: 'combat.death', entityId: player.entityId });
    for (const creature of level.creatures.values()) {
      if (creature.targetId === player.entityId) this.sendHome(creature, level);
    }
    player.combatTargetId = null;
    player.containTargetId = null;
    player.heldFireOn = null;
    player.finishingTargetId = null;
    player.lastChaseTarget = null;
    player.path = [];
    player.pendingInteraction = null;
    player.incapacitatedAtTick = tick;
    this.host.onIncapacitated(player);
  }

  private targetAbandoned(creature: Creature, level: LevelInstance): boolean {
    const target = creature.targetId ? level.players.get(creature.targetId) : undefined;
    return !target || !interestSet(chunkOf(creature.position)).has(chunkKeyOf(target.position));
  }

  private beyondLeash(creature: Creature, tick: number): boolean {
    const distance = chebyshevDistance(creature.position, creature.home);
    const leash = creature.definition.leashRadius;
    if (distance <= leash) return false;
    const engaged = creature.targetId !== null && creature.engagedWith === creature.targetId && tick < creature.engagedUntilTick;
    return !engaged || distance > leash + ENGAGED_CHASE_EXTRA_TILES;
  }

  private resetHome(creature: Creature, level: LevelInstance): void {
    this.encounters.reset(creature, level);
    this.forgetFinishing(creature, level);
    creature.targetId = null;
    creature.engagedWith = null;
    creature.contributors.clear();
    creature.returningHome = false;
    creature.integrity = creature.definition.integrity;
    creature.path = [];
    level.vacate(creature);
    creature.position = level.freeAnchorNear(creature, creature.home);
    level.occupy(creature);
  }

  private forgetFinishing(creature: Creature, level: LevelInstance): void {
    for (const player of level.players.values()) {
      if (player.finishingTargetId === creature.entityId) player.finishingTargetId = null;
      if (player.heldFireOn === creature.entityId) player.heldFireOn = null;
    }
  }

  private sendHome(creature: Creature, level: LevelInstance): void {
    this.encounters.reset(creature, level);
    this.forgetFinishing(creature, level);
    creature.targetId = null;
    creature.engagedWith = null;
    creature.contributors.clear();
    creature.returningHome = true;
    creature.integrity = creature.definition.integrity;
    creature.path = level.creaturePathBetween(creature, creature.home, false, CREATURE_PATH_SEARCH_LIMIT) ?? [];
  }

  isMultiCombat(level: LevelInstance, point: TilePoint): boolean {
    return level.areasAt(point).some((area) => area.multiCombat === true);
  }

  private singleWayRefusal(player: Player, creature: Creature, level: LevelInstance, tick: number): string | null {
    if (this.isMultiCombat(level, creature.position)) return null;
    const rival = creature.engagedWith;
    if (rival && rival !== player.entityId && tick < creature.engagedUntilTick && level.players.get(rival)?.isIncapacitated === false) {
      return SINGLE_WAY_TARGET_TAKEN;
    }
    if (this.playerBusyElsewhere(player, creature, level, tick)) return SINGLE_WAY_UNDER_ATTACK;
    return null;
  }

  private playerBusyElsewhere(player: Player, creature: Creature, level: LevelInstance, tick: number): boolean {
    if (this.isMultiCombat(level, creature.position)) return false;
    const other = player.engagedWith;
    if (!other || other === creature.entityId || tick >= player.engagedUntilTick) return false;
    const rival = level.creatures.get(other);
    return rival?.isAlive === true && !sameEncounter(rival, creature);
  }

  private engagedRival(creature: Creature, level: LevelInstance, tick: number): Player | undefined {
    if (creature.engagedWith === null || creature.engagedWith === creature.targetId || tick >= creature.engagedUntilTick) return undefined;
    if (this.isMultiCombat(level, creature.position)) return undefined;
    const rival = level.players.get(creature.engagedWith);
    if (!rival || rival.isIncapacitated || rival.isRidingTram || level.isSafe(rival.position) || !level.isInterestOf(rival, creature.position)) return undefined;
    return this.playerBusyElsewhere(rival, creature, level, tick) ? undefined : rival;
  }

  private engageBoth(player: Player, creature: Creature, tick: number): void {
    player.engagedWith = creature.entityId;
    player.engagedUntilTick = tick + ENGAGEMENT_TICKS;
    creature.engagedWith = player.entityId;
    creature.engagedUntilTick = tick + ENGAGEMENT_TICKS;
  }

  private findAggroTarget(creature: Creature, level: LevelInstance, tick: number): Player | undefined {
    let closest: Player | undefined;
    let closestDistance = Infinity;
    const creatureBusy = creature.engagedWith !== null && tick < creature.engagedUntilTick && !this.isMultiCombat(level, creature.position);
    for (const player of level.players.values()) {
      if (player.isIncapacitated || player.isRidingTram || level.isSafe(player.position)) continue;
      if (!creature.definition.relentless && ignoresOutclassedPlayer(creature.definition.level, combatLevel(player.record.skills))) continue;
      if (creatureBusy && creature.engagedWith !== player.entityId) continue;
      if (this.playerBusyElsewhere(player, creature, level, tick)) continue;
      const body = { position: player.position, size: 1 };
      const distance = bodyDistance(creature, body);
      if (distance > creature.definition.aggroRadius || distance >= closestDistance) continue;
      const sight = facingTiles(creature, body);
      if (!hasLineOfSight(level.layout, sight.from, sight.to)) continue;
      closest = player;
      closestDistance = distance;
    }
    return closest;
  }

  private regenerate(level: LevelInstance, tick: number): void {
    for (const player of level.players.values()) {
      if (player.incapacitatedAtTick !== null || player.integrity >= player.maxIntegrity || tick - player.lastCombatTick < OUT_OF_COMBAT_TICKS) continue;
      player.setIntegrity(Math.min(player.maxIntegrity, player.integrity + regenerationPerInterval(player.maxIntegrity)));
    }
  }
}
