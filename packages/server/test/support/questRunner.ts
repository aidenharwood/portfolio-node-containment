import assert from 'node:assert/strict';
import {
  addItem,
  areConditionsMet,
  availableOptions,
  CARDINAL_OFFSETS,
  CONTAIN_INTERACTION,
  countItem,
  createDefaultDraft,
  doorKeyOf,
  experienceForLevel,
  GAME_CONTENT as content,
  innermostArea,
  isDoorOpenFor,
  isEquipped,
  itemSources,
  locate,
  objectiveGoal,
  objectFootprintTiles,
  placeLockAt,
  questOfferConditions,
  RECEPTION,
  samePoint,
  SKILL_IDS,
  type CharacterRecord,
  type Condition,
  type DialogueDefinition,
  type DialogueNodeId,
  type EquipmentState,
  type GameEffect,
  type QuestDefinition,
  type QuestObjective,
  type TilePoint,
  type WorldLocation,
} from '@containment/shared';
import { createCharacterRecord } from '../../src/characters/characterFactory.ts';
import { conditionContextFor, openDoorsOf } from '../../src/gameplay/playerContext.ts';
import { createHarness, type Harness } from './testHarness.ts';

type Choose = <T>(ways: readonly T[]) => T;

const VETERAN: EquipmentState = { primary: 'vault-glass-monoblade', head: 'vault-glass-helmet', torso: 'vault-glass-carapace', legs: 'vault-glass-legguards', hands: 'vault-glass-gauntlets', feet: 'vault-glass-mag-boots' };
const SOURCES = itemSources(content);

const dice = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};

const MOST_KILLS = 40;
const LONG_FIGHT = 1500;

export class QuestRunner {
  readonly h: Harness;
  readonly notices: string[] = [];
  private readonly choose: Choose;

  constructor(choose: Choose = (ways) => ways[0]!, prepare: (record: CharacterRecord) => CharacterRecord = (record) => record) {
    this.choose = choose;
    this.h = createHarness({ content, combatRandom: dice(7), prepare: () => prepare(createCharacterRecord({ ...createDefaultDraft(), name: 'Quest Runner' }, { id: 'runner', accountId: 'runner' }, content)) });
  }

  get player() {
    return this.h.player;
  }

  private get context() {
    return conditionContextFor(this.player, content);
  }

  progressOf(questId: string) {
    return this.player.record.quests[questId];
  }

  holds(conditions: readonly Condition[] | undefined): boolean {
    return areConditionsMet(conditions, this.context);
  }

  train(level: number): void {
    const experience = Object.fromEntries(SKILL_IDS.map((skill) => [skill, experienceForLevel(level)])) as CharacterRecord['skills'];
    this.player.update({ skills: experience, equipment: VETERAN, inventory: this.player.record.inventory.map((stack) => (stack && content.items.get(stack.itemId)?.equipment ? null : stack)) });
  }

  carry(itemId: string, count: number): void {
    const missing = count - countItem(this.player.record.inventory, itemId);
    if (missing <= 0) return;
    assert.ok((SOURCES.get(itemId)?.length ?? 0) > 0, `nobody can get hold of ${itemId}`);
    this.player.update({ inventory: addItem(this.player.record.inventory, content.items, itemId, missing).inventory });
    this.h.gameplay.raiseQuestEvent(this.player, { type: 'loadoutChanged' });
  }

  private goBeside(levelId: string, tiles: readonly TilePoint[], what: string): void {
    const level = content.levels.get(levelId);
    assert.ok(level, `${what}: there is no level ${levelId}`);
    const beside = (point: TilePoint): boolean => tiles.some((tile) => CARDINAL_OFFSETS.some(({ x, y }) => tile.x + x === point.x && tile.y + y === point.y));
    if (this.player.levelId === levelId && beside(this.player.position)) return;
    const lock = placeLockAt(content, { levelId, position: tiles[0]! });
    assert.ok(!lock || this.holds(lock.conditions), `${what} is behind the lock "${lock?.id}"`);
    if (levelId === RECEPTION && this.player.levelId === RECEPTION) return;
    const spot = tiles.flatMap((tile) => CARDINAL_OFFSETS.map(({ x, y }) => ({ x: tile.x + x, y: tile.y + y })));
    const layer = this.h.gameplay.world.layersOf(levelId)[0];
    assert.ok(layer, `${levelId} is not running`);
    const position = spot.find((point) => layer.grid.isWalkable(point));
    assert.ok(position, `${what} at ${tiles[0]!.x},${tiles[0]!.y} on ${levelId} has nowhere to stand`);
    if (this.player.relay && this.player.levelId === levelId) assert.ok(this.walkTo(position), `${what} is too far to walk to`);
    else this.h.gameplay.teleport(this.player, { levelId, position });
  }

  private interact(targetKind: 'npc' | 'object', instanceId: string, interactionIndex = 0): void {
    this.h.sink.messages.length = 0;
    this.h.send({ type: 'world.interact', targetKind, instanceId, interactionIndex });
    this.h.ticksUntil(() => this.player.pendingInteraction === null, 400);
    for (const message of this.h.sink.messages) if (message.type === 'notice') this.notices.push(message.text);
  }

  walkTo(point: TilePoint): boolean {
    this.h.send({ type: 'world.walk', target: point });
    for (let tick = 0; tick < 300 && this.player.path.length > 0; tick++) this.h.gameplay.tick();
    return samePoint(this.player.position, point);
  }

  open(npcId: string): DialogueDefinition {
    for (const level of content.levels.values()) {
      const placed = level.npcs.find((npc) => npc.npcId === npcId);
      if (!placed) continue;
      const live = this.h.gameplay.world.layersOf(level.id)[0]?.npcs.get(placed.instanceId);
      this.goBeside(level.id, [live?.position ?? placed.position], npcId);
      this.interact('npc', placed.instanceId);
      const { dialogue } = this.player;
      assert.ok(dialogue, `${npcId} says nothing`);
      return content.dialogues.get(dialogue.dialogueId)!;
    }
    throw new Error(`${npcId} stands nowhere`);
  }

  private routesTo(dialogue: DialogueDefinition, from: DialogueNodeId, wanted: (effect: GameEffect) => boolean): (number | 'next')[][] {
    const found: (number | 'next')[][] = [];
    const queue: { readonly node: DialogueNodeId; readonly path: (number | 'next')[] }[] = [{ node: from, path: [] }];
    const seen = new Set<DialogueNodeId>();
    for (let at = 0; at < queue.length; at++) {
      const { node: id, path } = queue[at]!;
      if (seen.has(id)) continue;
      seen.add(id);
      const node = dialogue.nodes[id]!;
      for (const { index, option } of availableOptions(node, this.context)) {
        if (option.effects?.some(wanted)) found.push([...path, index]);
        else if (option.next) queue.push({ node: option.next, path: [...path, index] });
      }
      if (!node.options?.length && node.next) queue.push({ node: node.next, path: [...path, 'next'] });
    }
    return found;
  }

  settle(npcId: string, what: string, wanted: (effect: GameEffect) => boolean): void {
    const dialogue = this.open(npcId);
    const routes = this.routesTo(dialogue, this.player.dialogue!.nodeId, wanted);
    assert.ok(routes.length > 0, `${what}: nothing ${npcId} says at "${this.player.dialogue!.nodeId}" leads to it`);
    for (const turn of this.choose(routes)) this.h.send(turn === 'next' ? { type: 'dialogue.continue' } : { type: 'dialogue.choose', optionIndex: turn });
    this.leave();
  }

  hear(npcId: string): string {
    this.open(npcId);
    const lines: string[] = [];
    for (let turn = 0; turn < 12 && this.player.dialogue; turn++) {
      const view = this.h.sink.last('dialogue.opened')!.view;
      lines.push(view.text);
      if (view.options) break;
      this.h.send({ type: 'dialogue.continue' });
    }
    this.leave();
    return lines.join(' ');
  }

  private leave(): void {
    this.h.send({ type: 'dialogue.close' });
  }

  use(objectId: string, wanted: (effect: GameEffect) => boolean = () => true): void {
    const tried: string[] = [];
    for (const level of content.levels.values()) {
      for (const placed of level.objects) {
        const definition = content.worldObjects.get(placed.objectId)!;
        if ((definition.countsAs ?? definition.id) !== objectId) continue;
        const index = definition.interactions.findIndex((interaction) => this.holds(interaction.conditions) && (interaction.effects.length === 0 || interaction.effects.some(wanted)));
        if (index < 0) {
          tried.push(definition.interactions[0]?.failureText ?? 'nothing to do');
          continue;
        }
        this.goBeside(level.id, objectFootprintTiles(definition, placed), objectId);
        this.interact('object', placed.instanceId, index);
        return;
      }
    }
    assert.fail(`${objectId} cannot be used: ${tried[0] ?? 'it stands nowhere'}`);
  }

  private gather(itemId: string, count: number, done: () => boolean): void {
    for (const level of content.levels.values()) {
      if (level.id !== RECEPTION && this.player.levelId === RECEPTION) continue;
      for (const placed of level.objects) {
        const definition = content.worldObjects.get(placed.objectId)!;
        const index = definition.interactions.findIndex(({ gather }) => gather?.itemId === itemId);
        const lock = placeLockAt(content, { levelId: level.id, position: placed.position });
        if (index < 0 || (lock && !this.holds(lock.conditions))) continue;
        this.goBeside(level.id, objectFootprintTiles(definition, placed), itemId);
        this.interact('object', placed.instanceId, index);
        for (let tick = 0; tick < 200 && !done() && this.player.activity; tick++) this.h.gameplay.tick();
        if (done()) return;
      }
    }
    assert.fail(`could not gather ${count} ${itemId}`);
  }

  private craft(itemId: string, count: number): void {
    const recipe = [...content.recipes.values()].find((each) => each.output.itemId === itemId)!;
    const inReception = this.player.levelId === RECEPTION;
    for (const input of recipe.inputs) {
      if (inReception) assert.ok(countItem(this.player.record.inventory, input.itemId) >= input.count, `Reception never gives out the ${input.itemId} for a ${itemId}`);
      else this.carry(input.itemId, input.count * count);
    }
    for (const level of inReception ? [content.levels.get(RECEPTION)!] : content.levels.values()) {
      const placed = level.objects.find(({ objectId, position }) => {
        const lock = placeLockAt(content, { levelId: level.id, position });
        return (!lock || this.holds(lock.conditions)) && content.worldObjects.get(objectId)?.interactions.some(({ effects }) => effects.some((effect) => effect.type === 'openCrafting' && effect.station === recipe.station));
      });
      if (!placed) continue;
      this.goBeside(level.id, objectFootprintTiles(content.worldObjects.get(placed.objectId), placed), recipe.station);
      this.interact('object', placed.instanceId);
      const before = countItem(this.player.record.inventory, itemId);
      this.h.send({ type: 'crafting.make', recipeId: recipe.id, quantity: count });
      this.h.ticksUntil(() => countItem(this.player.record.inventory, itemId) >= before + count || this.player.activity === null, 200);
      assert.ok(countItem(this.player.record.inventory, itemId) >= before + count, `could not make ${count} ${itemId}`);
      this.h.send({ type: 'crafting.close' });
      return;
    }
    assert.fail(`there is no ${recipe.station} to make ${itemId} at`);
  }

  private fight(creatureId: string, done: () => boolean, alive = false): void {
    for (const level of content.levels.values()) {
      if (this.player.levelId === RECEPTION && level.id !== RECEPTION) continue;
      const home = level.creatures.find((creature) => creature.creatureId === creatureId);
      const lock = home && placeLockAt(content, { levelId: level.id, position: home.position });
      if (!home || (lock && !this.holds(lock.conditions))) continue;
      this.goBeside(level.id, [home.position], creatureId);
      for (let kill = 0; kill < MOST_KILLS && !done(); kill++) {
        const instance = this.h.gameplay.world.levelOf(this.player);
        const target = () => [...instance.creatures.values()].find((creature) => creature.definition.id === creatureId && creature.isAlive);
        this.h.fightUntil(() => target() !== undefined, 400);
        const foe = target()!;
        const instanceId = foe.placement.instanceId;
        if (this.player.levelId !== RECEPTION) this.goBeside(level.id, [foe.position], creatureId);
        this.h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: 0 });
        const over = (): boolean => !foe.isAlive || done() || (alive && this.player.heldFireOn !== null);
        for (let tick = 0; tick < LONG_FIGHT && !over(); tick++) {
          if (this.player.combatTargetId === null) this.h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: 0 });
          this.player.setIntegrity(this.player.maxIntegrity);
          this.h.gameplay.tick();
        }
        assert.ok(over(), `${creatureId} is still standing with ${foe.integrity} integrity. Last heard: ${this.h.sink.last('notice')?.text}`);
        if (alive && foe.isAlive) {
          this.h.send({ type: 'world.interact', targetKind: 'creature', instanceId, interactionIndex: CONTAIN_INTERACTION });
          this.h.fightUntil(() => !foe.isAlive || done(), 200);
        }
        for (const item of [...instance.groundItems.values()]) {
          if (content.items.get(item.itemId)?.category !== 'quest') continue;
          this.walkTo(item.position);
          this.h.send({ type: 'world.pickup', groundItemId: item.id });
          this.h.ticksUntil(() => this.player.pendingInteraction === null, 60);
        }
      }
      this.h.send({ type: 'world.walk', target: this.player.position });
      if (done()) return;
    }
    assert.ok(done(), `could not finish with ${creatureId}`);
  }

  private meet(quest: QuestDefinition, objective: QuestObjective, index: number): void {
    const stepId = this.progressOf(quest.id)?.stepId;
    const goal = objectiveGoal(objective);
    const done = (): boolean => {
      const progress = this.progressOf(quest.id)!;
      return progress.status === 'completed' || progress.stepId !== stepId || (progress.objectiveProgress[index] ?? 0) >= goal;
    };
    if (done()) return;
    const what = `${quest.id}/${stepId}`;
    const signals = (signal: string) => (effect: GameEffect) => effect.type === 'emitSignal' && effect.signal === signal;
    switch (objective.type) {
      case 'talkTo':
        this.hear(objective.npcId);
        break;
      case 'signal':
        if (objective.npcId) this.settle(objective.npcId, what, signals(objective.signal));
        else if (objective.inOrder) for (const objectId of objective.searchObjects ?? []) this.use(objectId);
        else this.use(objective.searchObjects![0]!, signals(objective.signal));
        break;
      case 'interactWith':
        this.use(objective.objectId);
        break;
      case 'enterArea': {
        const level = content.levels.get(content.levelOfDistrict.get(objective.districtId)!)!;
        const area = level.areas.find((each) => each.districtId === objective.districtId && each.id === objective.areaId)!;
        const tiles: TilePoint[] = [];
        for (let y = area.rect.y; y < area.rect.y + area.rect.height; y++) for (let x = area.rect.x; x < area.rect.x + area.rect.width; x++) tiles.push({ x, y });
        const { grid } = this.h.gameplay.world.layersOf(level.id)[0]!;
        const position = tiles.find((tile) => grid.isWalkable(tile) && innermostArea(level.areas, tile)?.id === area.id)!;
        const lock = placeLockAt(content, { levelId: level.id, position });
        assert.ok(!lock || this.holds(lock.conditions), `${what} sends people through the lock "${lock?.id}"`);
        this.h.gameplay.teleport(this.player, { levelId: level.id, position });
        break;
      }
      case 'obtainItem':
        if (objective.from) this.fight(objective.from[0]!, done);
        else if (this.player.levelId === RECEPTION) this.buy(objective.itemId, objective.count);
        else this.carry(objective.itemId, objective.count);
        break;
      case 'equipItem':
        if (!isEquipped(this.player.record.equipment, objective.itemId)) this.h.equipItem(objective.itemId);
        break;
      case 'useItem':
        this.h.send({ type: 'inventory.use', slotIndex: this.player.record.inventory.findIndex((stack) => stack?.itemId === objective.itemId) });
        break;
      case 'gather':
        this.gather(objective.itemId, goal, done);
        break;
      case 'craft':
        this.craft(objective.itemId, objective.count);
        break;
      case 'defeat':
        this.fight(objective.creatureId, done);
        break;
      case 'contain':
        this.fight(objective.creatureId, done, true);
        break;
      case 'reach':
        break;
    }
    assert.ok(done(), `${what}: "${objective.label}" is still open. Last heard: ${this.notices.at(-1) ?? 'nothing'}`);
  }

  private buy(itemId: string, quantity: number): void {
    const seller = [...content.levels.get(this.player.levelId)!.npcs].find(({ npcId }) => {
      const shop = content.shops.get(content.npcs.get(npcId)?.shopId ?? '');
      return shop?.listings.some((listing) => listing.itemId === itemId);
    });
    assert.ok(seller, `nobody here sells ${itemId}`);
    this.interact('npc', seller.instanceId, 1);
    this.h.send({ type: 'shop.buy', itemId, quantity });
    this.h.send({ type: 'shop.close' });
  }

  canStart(quest: QuestDefinition): boolean {
    return quest.offeredBy !== undefined && !this.progressOf(quest.id) && this.holds(questOfferConditions(quest, content));
  }

  start(quest: QuestDefinition): void {
    this.settle(quest.offeredBy!, `${quest.id}/offer`, (effect) => effect.type === 'startQuest' && effect.questId === quest.id);
    assert.ok(this.progressOf(quest.id), `${quest.offeredBy} did not start ${quest.id}`);
  }

  playStep(quest: QuestDefinition): void {
    const { stepIndex, stepId } = this.progressOf(quest.id)!;
    const step = quest.steps[stepIndex]!;
    const onStep = (): boolean => this.progressOf(quest.id)!.status === 'active' && this.progressOf(quest.id)!.stepId === stepId;
    const order = step.objectives.map((objective, index) => ({ objective, index }));
    for (const { objective, index } of step.either ? [this.choose(order)] : order) if (onStep()) this.meet(quest, objective, index);
    assert.ok(!onStep(), `${quest.id} is stuck on ${step.id}`);
  }

  finish(quest: QuestDefinition): void {
    for (let step = 0; step < quest.steps.length && this.progressOf(quest.id)!.status === 'active'; step++) this.playStep(quest);
    assert.equal(this.progressOf(quest.id)!.status, 'completed', `${quest.id} never ends`);
  }

  doorsOpen(): string[] {
    return [...openDoorsOf(this.player, content)];
  }

  isDoorOpen(objectId: string): boolean {
    const definition = content.worldObjects.get(objectId)!;
    return isDoorOpenFor(doorKeyOf(definition), definition.door!, this.context);
  }

  at(districtId: string, position: TilePoint): WorldLocation {
    return locate(content, districtId, position)!;
  }
}
