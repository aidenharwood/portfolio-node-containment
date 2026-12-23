import {
  addItem,
  withSkillLevels,
  type CharacterId,
  type CharacterRecord,
  type ClientMessageOf,
  type GameContent,
  type ItemId,
  LIVE_WORLD,
} from '@containment/shared';
import { Gameplay, type GameplayMessage } from '../gameplay/gameplay.ts';
import type { MessageSink, Player } from '../world/player.ts';
import { Spawner } from './spawner.ts';

export type SandboxCommand = ClientMessageOf<
  'sandbox.giveItem' | 'sandbox.spawn' | 'sandbox.remove' | 'sandbox.clear' | 'sandbox.setSkills' | 'sandbox.setIntegrity'
>;

export interface SandboxOptions {
  readonly tickMs: number;
  readonly autosaveIntervalMs: number;
  readonly random?: () => number;
}

export class Sandbox {
  readonly gameplay: Gameplay;
  private readonly content: GameContent;
  private readonly spawner: Spawner;
  private readonly copies = new Map<CharacterId, CharacterRecord>();

  constructor(content: GameContent, options: SandboxOptions) {
    this.content = content;
    this.gameplay = new Gameplay(
      content,
      {
        save: (record) => this.copies.set(record.id, record),
        findByName: (name) => {
          const found = [...this.copies.values()].find((record) => record.name.toLowerCase() === name.toLowerCase());
          return found ? { characterId: found.id, name: found.name } : null;
        },
      },
      { ...options, levelCapacity: Infinity, safeAreas: false },
    );
    this.spawner = new Spawner(content, this.gameplay);
  }

  enter(liveRecord: CharacterRecord, sink: MessageSink): Player {
    sink.send({ type: 'sandbox.state', active: true, spawns: this.spawner.spawns });
    return this.gameplay.enterWorld(this.copies.get(liveRecord.id) ?? liveRecord, sink);
  }

  leave(player: Player): void {
    this.gameplay.leaveWorld(player);
    player.send({ type: 'sandbox.state', ...LIVE_WORLD });
  }

  resetCharacter(player: Player, liveRecord: CharacterRecord): Player {
    this.gameplay.leaveWorld(player);
    this.copies.delete(liveRecord.id);
    return this.enter({ ...liveRecord, location: player.persistableRecord().location }, player.sink);
  }

  forgetCharacter(characterId: CharacterId): void {
    this.copies.delete(characterId);
    this.gameplay.forgetCharacter(characterId);
  }

  handle(player: Player, message: GameplayMessage): void {
    this.gameplay.handle(player, message);
  }

  command(player: Player, message: SandboxCommand): void {
    switch (message.type) {
      case 'sandbox.giveItem':
        return this.giveItem(player, message.itemId, message.quantity);
      case 'sandbox.spawn': {
        const { type: _type, ...request } = message;
        const refusal = this.spawner.spawn(player, request);
        if (refusal) return this.gameplay.notify(player, 'warning', refusal);
        return this.announceSpawns();
      }
      case 'sandbox.remove':
        this.spawner.remove(message.instanceId);
        return this.announceSpawns();
      case 'sandbox.clear':
        this.spawner.clear();
        return this.announceSpawns();
      case 'sandbox.setSkills':
        player.update({ skills: withSkillLevels(player.record.skills, message.levels) });
        player.sendVitals();
        return this.gameplay.raiseQuestEvent(player, { type: 'standingChanged' });
      case 'sandbox.setIntegrity':
        if (player.incapacitatedAtTick !== null) return;
        player.setIntegrity(message.integrity);
        return player.markStateDirty();
    }
  }

  tick(): void {
    try {
      this.gameplay.tick();
    } catch (error) {
      console.error('The sandbox failed to tick. The live world is unaffected.', error);
    }
  }

  private giveItem(player: Player, itemId: ItemId, quantity: number): void {
    if (!this.content.items.has(itemId)) return this.gameplay.notify(player, 'warning', 'There is no such item.');
    const outcome = addItem(player.record.inventory, this.content.items, itemId, quantity);
    player.update({ inventory: outcome.inventory });
    if (outcome.overflow > 0) {
      this.gameplay.dropToGround(player, itemId, outcome.overflow, player.position);
      this.gameplay.notify(player, 'info', 'Your inventory is full. The rest is on the floor.');
    }
    this.gameplay.raiseQuestEvent(player, { type: 'loadoutChanged' });
  }

  private announceSpawns(): void {
    const { spawns } = this.spawner;
    for (const player of this.gameplay.onlinePlayers()) player.send({ type: 'sandbox.state', active: true, spawns });
  }
}
