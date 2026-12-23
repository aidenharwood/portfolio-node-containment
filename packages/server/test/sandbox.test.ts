import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';
import {
  chebyshevDistance,
  clientMessageSchema,
  countItem,
  createDefaultDraft,
  footprintTiles,
  levelForExperience,
  samePoint,
  SANDBOX_SPAWN_LIMIT,
  tileKey,
  type ClientMessage,
  type ServerMessage,
  type TilePoint,
} from '@containment/shared';
import { WebSocket } from 'ws';
import { AccountRepository } from '../src/auth/accountRepository.ts';
import { AuthService } from '../src/auth/authService.ts';
import { DeveloperAccess, listedUsernames } from '../src/auth/developerAccess.ts';
import { LoginThrottle } from '../src/auth/loginThrottle.ts';
import { SessionRepository } from '../src/auth/sessionRepository.ts';
import { CharacterRepository } from '../src/characters/characterRepository.ts';
import { CharacterService } from '../src/characters/characterService.ts';
import { Gameplay } from '../src/gameplay/gameplay.ts';
import { ClientSession } from '../src/net/clientSession.ts';
import { loadServerConfig } from '../src/config.ts';
import { MessageRouter } from '../src/net/messageRouter.ts';
import { openDatabase } from '../src/persistence/database.ts';
import { MarketRepository } from '../src/persistence/marketRepository.ts';
import { Sandbox } from '../src/sandbox/sandbox.ts';
import type { Player } from '../src/world/player.ts';
import { CONTENT } from './support/testHarness.ts';

const PASSWORD = 'correct horse battery';
const DEVELOPER = 'dev_one';
const FOLDER = mkdtempSync(join(tmpdir(), 'containment-developers-'));
after(() => rmSync(FOLDER, { recursive: true }));
let lists = 0;

const TIMING = { tickMs: 300, autosaveIntervalMs: 60_000, random: () => 0.99 };

class Client {
  readonly messages: ServerMessage[] = [];
  readonly session: ClientSession;
  private readonly router: MessageRouter;

  constructor(router: MessageRouter) {
    this.router = router;
    const socket = { readyState: WebSocket.OPEN, send: (data: string) => this.messages.push(JSON.parse(data) as ServerMessage), close: () => undefined };
    this.session = new ClientSession(socket as unknown as WebSocket, 'test');
  }

  get player(): Player {
    assert.ok(this.session.player, 'the client has an operative in a world');
    return this.session.player;
  }

  send(message: ClientMessage): Promise<void> {
    return this.router.dispatch(this.session, clientMessageSchema.parse(message));
  }

  close(): void {
    this.router.disconnect(this.session);
  }

  last<T extends ServerMessage['type']>(type: T): Extract<ServerMessage, { type: T }> | undefined {
    return this.messages.findLast((message): message is Extract<ServerMessage, { type: T }> => message.type === type);
  }

  get spawned() {
    return this.last('sandbox.state')?.spawns ?? [];
  }
}

async function createServer() {
  const developersPath = join(FOLDER, `developers-${lists++}.txt`);
  const list = (text: string) => writeFileSync(developersPath, text);
  list(DEVELOPER);
  const developers = new DeveloperAccess(developersPath);
  const database = openDatabase(':memory:');
  const accounts = new AccountRepository(database);
  const sessions = new SessionRepository(database, 60_000);
  const auth = new AuthService(accounts, sessions, new LoginThrottle());
  await auth.register(DEVELOPER, PASSWORD);
  const characters = new CharacterService(new CharacterRepository(database, CONTENT), CONTENT, 4);
  const gameplay = new Gameplay(CONTENT, characters, { ...TIMING, market: new MarketRepository(database) });
  const sandbox = new Sandbox(CONTENT, TIMING);
  const router = new MessageRouter(auth, characters, gameplay, sandbox, developers);
  const deploy = async (client: Client, name: string): Promise<Client> => {
    await client.send({ type: 'character.create', draft: { ...createDefaultDraft(), name } });
    assert.ok(client.session.player);
    return client;
  };
  const developer = async (): Promise<Client> => {
    const client = new Client(router);
    await client.send({ type: 'auth.login', username: 'DEV_One', password: PASSWORD });
    return deploy(client, 'Dev Operative');
  };
  const regular = async (): Promise<Client> => {
    const client = new Client(router);
    await client.send({ type: 'auth.register', username: 'regular_one', password: PASSWORD });
    return deploy(client, 'Real Operative');
  };
  const storedRecords = () => JSON.stringify(database.prepare('SELECT id, record FROM breakwater_characters ORDER BY id').all());
  const storedOrders = () => (database.prepare('SELECT COUNT(*) AS total FROM breakwater_orders').get() as { total: number }).total;
  return { auth, developers, list, characters, gameplay, sandbox, router, developer, regular, storedRecords, storedOrders };
}

function openTileNear(server: { sandbox: Sandbox }, player: Player): TilePoint {
  const level = server.sandbox.gameplay.world.levelOf(player);
  for (let radius = 1; radius < 24; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const point = { x: player.position.x + dx, y: player.position.y + dy };
        if (chebyshevDistance(point, player.position) !== radius || !level.isInterestOf(player, point) || !level.grid.isWalkable(point)) continue;
        if ([...level.npcs.values(), ...level.creatures.values()].some(({ position }) => samePoint(position, point))) continue;
        return point;
      }
    }
  }
  throw new Error('No open tile near the operative.');
}

describe('sandbox access', () => {
  test('only listed accounts are told they are developers, whatever case they sign in with', async () => {
    const server = await createServer();
    assert.equal((await server.developer()).last('auth.accepted')?.developer, true);
    assert.equal((await server.regular()).last('auth.accepted')?.developer, undefined);
  });

  test('anyone else is ignored, whichever sandbox message they send', async () => {
    const server = await createServer();
    const client = await server.regular();
    const before = JSON.stringify(client.player.record);
    const position = client.player.position;
    await client.send({ type: 'sandbox.enter' });
    await client.send({ type: 'sandbox.giveItem', itemId: 'scrap-alloy', quantity: 5 });
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 200 } });
    await client.send({ type: 'sandbox.spawn', kind: 'npc', definitionId: 'trader', position, facing: 'south' });
    assert.equal(client.session.inSandbox, false);
    assert.equal(client.last('sandbox.state'), undefined);
    assert.equal(JSON.stringify(client.player.record), before);
    assert.equal(server.sandbox.gameplay.onlineCount, 0);
  });

  test('a developer cannot spawn or edit anything while still in the live world', async () => {
    const server = await createServer();
    const client = await server.developer();
    const before = JSON.stringify(client.player.record);
    await client.send({ type: 'sandbox.giveItem', itemId: 'scrap-alloy', quantity: 5 });
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 200 } });
    await client.send({ type: 'sandbox.spawn', kind: 'object', definitionId: 'crate', position: client.player.position, facing: 'south' });
    assert.equal(JSON.stringify(client.player.record), before);
    assert.equal(client.last('sandbox.state'), undefined);
  });

  test('the list is read again each time, so a developer can be added while the server runs', async () => {
    const server = await createServer();
    const client = await server.regular();
    await client.send({ type: 'sandbox.enter' });
    assert.equal(client.session.inSandbox, false);
    server.list(`${DEVELOPER}\nregular_one\n`);
    const returning = new Client(server.router);
    await returning.send({ type: 'auth.login', username: 'regular_one', password: PASSWORD });
    assert.equal(returning.last('auth.accepted')?.developer, true);
    await client.send({ type: 'sandbox.enter' });
    assert.equal(client.session.inSandbox, true);
  });

  test('a developer taken off the list goes back to the live world on their next command, and can always leave', async () => {
    const server = await createServer();
    const client = await server.developer();
    for (const message of [{ type: 'sandbox.setSkills', levels: { fortitude: 200 } }, { type: 'sandbox.leave' }] as const) {
      server.list(DEVELOPER);
      await client.send({ type: 'sandbox.enter' });
      assert.equal(client.session.inSandbox, true);
      server.list('');
      await client.send(message);
      assert.equal(client.session.inSandbox, false);
      assert.equal(server.gameplay.isOnline(client.player.record.id), true);
      assert.equal(levelForExperience(client.player.record.skills.fortitude), 1);
    }
  });

  test('the file takes one username a line, or several, with notes', () => {
    assert.deepEqual([...listedUsernames('# who may use the tools\r\nDev_One\r\n\r\n  two , three # on trial\n#four\n')], ['dev_one', 'two', 'three']);
    assert.deepEqual([...listedUsernames('')], []);
  });

  test('nobody is a developer when the file is missing or cannot be read', (context) => {
    const warned = context.mock.method(console, 'warn', () => undefined);
    assert.equal(new DeveloperAccess(join(FOLDER, 'missing.txt')).allows(DEVELOPER), false);
    assert.equal(warned.mock.callCount(), 0);
    const unreadable = new DeveloperAccess(FOLDER);
    assert.deepEqual([unreadable.allows(DEVELOPER), unreadable.allows(DEVELOPER)], [false, false]);
    assert.equal(warned.mock.callCount(), 1);
  });

  test('the file sits beside the database', () => {
    assert.equal(loadServerConfig({ DATABASE_PATH: '/data/containment.sqlite' }).developersPath, '/data/developers.txt');
  });
});

describe('sandbox isolation', () => {
  test('entering leaves the live world, and other players see the operative go', async () => {
    const server = await createServer();
    const witness = await server.regular();
    const client = await server.developer();
    const { entityId, record } = client.player;
    await client.send({ type: 'sandbox.enter' });
    assert.equal(server.gameplay.isOnline(record.id), false);
    assert.equal(server.sandbox.gameplay.isOnline(record.id), true);
    assert.equal(witness.last('world.entityDespawned')?.entityId, entityId);
    const heard = witness.messages.length;
    await client.send({ type: 'chat.say', text: 'Can anyone hear me?', channel: 'site' });
    await client.send({ type: 'party.invite', name: 'Real Operative' });
    assert.equal(witness.messages.length, heard);
  });

  test('nothing done in the sandbox reaches the saved character or the live operative', async () => {
    const server = await createServer();
    const client = await server.developer();
    await client.send({ type: 'sandbox.enter' });
    const saved = server.storedRecords();
    await client.send({ type: 'sandbox.giveItem', itemId: 'scrap-alloy', quantity: 50 });
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 200, marksmanship: 120 } });
    await client.send({ type: 'contracts.claim', cadence: 'daily', contractId: 'none' });
    await client.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 5, quantity: 10 });
    for (let tick = 0; tick < 250; tick++) server.sandbox.tick();
    assert.equal(countItem(client.player.record.inventory, 'scrap-alloy'), 50);
    assert.equal(server.storedRecords(), saved, 'an autosave, a claim or a market action must not write the copy');

    await client.send({ type: 'sandbox.leave' });
    assert.equal(client.session.inSandbox, false);
    assert.equal(client.last('sandbox.state')?.active, false);
    assert.equal(server.gameplay.isOnline(client.player.record.id), true);
    assert.equal(countItem(client.player.record.inventory, 'scrap-alloy'), 0);
    assert.equal(levelForExperience(client.player.record.skills.fortitude), 1);
  });

  test('a dropped connection does not save the copy either', async () => {
    const server = await createServer();
    const client = await server.developer();
    await client.send({ type: 'sandbox.enter' });
    const saved = server.storedRecords();
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 200 } });
    client.close();
    assert.equal(server.storedRecords(), saved);
    assert.equal(server.sandbox.gameplay.onlineCount, 0);
  });

  test('market orders placed in the sandbox stay out of the live order book', async () => {
    const server = await createServer();
    const client = await server.developer();
    await client.send({ type: 'sandbox.enter' });
    await client.send({ type: 'sandbox.giveItem', itemId: 'scrap-alloy', quantity: 20 });
    server.sandbox.gameplay.openMarket(client.player);
    await client.send({ type: 'market.place', side: 'sell', itemId: 'scrap-alloy', price: 5, quantity: 10 });
    assert.equal(client.last('market.state')?.orders.length, 1);
    assert.equal(server.storedOrders(), 0);
  });

  test('taking the same operative live from a second tab uses the saved character, not the copy', async () => {
    const server = await createServer();
    const first = await server.developer();
    await first.send({ type: 'sandbox.enter' });
    await first.send({ type: 'sandbox.setSkills', levels: { fortitude: 200 } });
    const second = new Client(server.router);
    await second.send({ type: 'auth.login', username: DEVELOPER, password: PASSWORD });
    await second.send({ type: 'character.select', characterId: first.player.record.id });
    assert.equal(levelForExperience(second.player.record.skills.fortitude), 1);
    await first.send({ type: 'sandbox.leave' });
    assert.equal(levelForExperience(first.player.record.skills.fortitude), 1);
  });

  test('a sandbox that fails to tick does not take the server down', async (context) => {
    const server = await createServer();
    const logged = context.mock.method(console, 'error', () => undefined);
    context.mock.method(server.sandbox.gameplay, 'tick', () => {
      throw new Error('broken');
    });
    assert.doesNotThrow(() => server.sandbox.tick());
    assert.equal(logged.mock.callCount(), 1);
  });
});

describe('sandbox tools', () => {
  const enter = async () => {
    const server = await createServer();
    const client = await server.developer();
    await client.send({ type: 'sandbox.enter' });
    const level = server.sandbox.gameplay.world.levelOf(client.player);
    const liveLevel = server.gameplay.world.layersOf(level.id)[0]!;
    return { server, client, level, liveLevel };
  };

  test('items go to the pack, and what does not fit goes to the floor', async () => {
    const { server, client, level, liveLevel } = await enter();
    await client.send({ type: 'sandbox.giveItem', itemId: 'medgel', quantity: 40 });
    const carried = countItem(client.player.record.inventory, 'medgel');
    const dropped = [...level.groundItems.values()].reduce((total, item) => total + item.quantity, 0);
    assert.ok(dropped > 0);
    assert.equal(carried + dropped, 40);
    assert.equal(liveLevel.groundItems.size, 0);
    await client.send({ type: 'sandbox.giveItem', itemId: 'no-such-item', quantity: 1 });
    assert.equal(client.last('notice')?.text, 'There is no such item.');
    server.sandbox.tick();
    assert.ok(client.last('player.state'));
  });

  test('a person, a creature and an object can be placed and removed, only in the sandbox', async () => {
    const { server, client, level, liveLevel } = await enter();
    const live = [liveLevel.npcs.size, liveLevel.creatures.size, liveLevel.objects.size];
    const initial = [level.npcs.size, level.creatures.size, level.objects.size];
    const place = async (kind: 'npc' | 'creature' | 'object', definitionId: string) => {
      const position = openTileNear(server, client.player);
      await client.send({ type: 'sandbox.spawn', kind, definitionId, position, facing: 'west' });
      return position;
    };
    await place('npc', 'trader');
    assert.equal(client.last('world.entitySpawned')?.entity.npcId, 'trader');
    await place('creature', 'gloam-mite');
    assert.equal(client.last('world.entitySpawned')?.entity.creatureId, 'gloam-mite');
    const crate = await place('object', 'crate');
    assert.equal(level.grid.isWalkable(crate), false, 'a placed crate blocks its tile');
    assert.deepEqual(client.spawned.map(({ kind }) => kind), ['npc', 'creature', 'object']);
    assert.deepEqual([level.npcs.size, level.creatures.size, level.objects.size], initial.map((count) => count + 1));
    assert.deepEqual([liveLevel.npcs.size, liveLevel.creatures.size, liveLevel.objects.size], live);
    assert.equal(liveLevel.grid.isWalkable(crate), true);

    await client.send({ type: 'sandbox.remove', instanceId: client.spawned[2]!.instanceId });
    assert.equal(level.grid.isWalkable(crate), true);
    await client.send({ type: 'sandbox.clear' });
    assert.deepEqual(client.spawned, []);
    assert.deepEqual([level.npcs.size, level.creatures.size, level.objects.size], initial);
  });

  test('creatures can be placed and fight where the live world is safe', async () => {
    const { server, client, level, liveLevel } = await enter();
    const position = openTileNear(server, client.player);
    assert.ok(liveLevel.isSafe(client.player.position) && liveLevel.isSafe(position), 'operatives arrive in a safe area');
    assert.equal(level.isSafe(position), false);
    await client.send({ type: 'sandbox.spawn', kind: 'creature', definitionId: 'lint-mite', position, facing: 'south' });
    const attacked = () => client.messages.some((message) => message.type === 'combat.hit' && message.targetId === client.player.entityId);
    for (let tick = 0; tick < 100 && !attacked(); tick++) server.sandbox.tick();
    assert.ok(attacked());
  });

  test('a creature that does not fit where it was put moves to the nearest place it does', async () => {
    const { server, client, level } = await enter();
    const position = openTileNear(server, client.player);
    for (let count = 0; count < 3; count++) await client.send({ type: 'sandbox.spawn', kind: 'creature', definitionId: 'hollow-warden', position, facing: 'south' });
    assert.equal(client.spawned.length, 3);
    const covered = client.spawned.flatMap((spawn) => {
      const creature = level.creatureByInstance(spawn.instanceId)!;
      assert.deepEqual(creature.position, spawn.position);
      return footprintTiles(creature.position, creature.size);
    });
    assert.equal(new Set(covered.map(tileKey)).size, covered.length, 'no two creatures share a tile');
    assert.ok(covered.every((tile) => level.grid.isWalkable(tile)));
  });

  test('placed people talk and placed objects work, and removing a person ends the conversation', async () => {
    const { server, client } = await enter();
    const settle = (done: () => boolean) => {
      for (let tick = 0; tick < 100 && !done(); tick++) server.sandbox.tick();
      assert.ok(done());
    };
    await client.send({ type: 'sandbox.spawn', kind: 'object', definitionId: 'storage-locker', position: openTileNear(server, client.player), facing: 'south' });
    await client.send({ type: 'world.interact', targetKind: 'object', instanceId: client.spawned[0]!.instanceId, interactionIndex: 0 });
    settle(() => client.player.storageOpen);
    await client.send({ type: 'sandbox.spawn', kind: 'npc', definitionId: 'handler', position: openTileNear(server, client.player), facing: 'south' });
    const handler = client.spawned[1]!.instanceId;
    await client.send({ type: 'world.interact', targetKind: 'npc', instanceId: handler, interactionIndex: 0 });
    settle(() => client.player.dialogue !== null);
    await client.send({ type: 'sandbox.remove', instanceId: handler });
    assert.equal(client.player.dialogue, null);
    assert.ok(client.last('dialogue.closed'));
  });

  test('refuses unknown things, blocked tiles, tiles out of view and more than the limit', async () => {
    const { server, client, level } = await enter();
    const open = openTileNear(server, client.player);
    const attempt = async (definitionId: string, position: TilePoint) => {
      await client.send({ type: 'sandbox.spawn', kind: 'object', definitionId, position, facing: 'south' });
      return client.last('notice')?.text;
    };
    assert.match((await attempt('no-such-object', open))!, /nothing by that name/);
    assert.match((await attempt('crate', client.player.position))!, /no room/);
    assert.match((await attempt('crate', { x: 60_000, y: 60_000 }))!, /too far/);
    assert.equal(client.spawned.length, 0);
    for (let count = 0; count <= SANDBOX_SPAWN_LIMIT; count++) await attempt('sign', open);
    assert.equal(client.spawned.length, SANDBOX_SPAWN_LIMIT);
    assert.match(client.last('notice')!.text, /at most/);
    assert.ok(level.objects.size >= SANDBOX_SPAWN_LIMIT);
  });

  test('skills set to a level read back as that level, and integrity follows', async () => {
    const { server, client } = await enter();
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 50, psionics: 7 } });
    const { skills } = client.player.record;
    assert.deepEqual([levelForExperience(skills.fortitude), levelForExperience(skills.psionics), levelForExperience(skills.salvage)], [50, 7, 1]);
    assert.equal(client.player.maxIntegrity, 220);
    await client.send({ type: 'sandbox.setIntegrity', integrity: 150 });
    server.sandbox.tick();
    assert.equal(client.last('player.state')?.self.vitals.integrity, 150);
    await client.send({ type: 'sandbox.setIntegrity', integrity: 9999 });
    assert.equal(client.player.integrity, 220);
  });

  test('the copy and everything placed outlast a visit, and a restart wipes both', async () => {
    const { server, client } = await enter();
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 50 } });
    await client.send({ type: 'sandbox.spawn', kind: 'object', definitionId: 'crate', position: openTileNear(server, client.player), facing: 'south' });
    await client.send({ type: 'sandbox.leave' });
    for (let tick = 0; tick < 400; tick++) server.sandbox.tick();
    await client.send({ type: 'sandbox.enter' });
    assert.equal(levelForExperience(client.player.record.skills.fortitude), 50);
    assert.equal(client.spawned.length, 1);
    await client.send({ type: 'sandbox.leave' });

    const restarted = new Sandbox(CONTENT, TIMING);
    const router = new MessageRouter(server.auth, server.characters, server.gameplay, restarted, server.developers);
    const returning = new Client(router);
    await returning.send({ type: 'auth.login', username: DEVELOPER, password: PASSWORD });
    await returning.send({ type: 'character.select', characterId: client.player.record.id });
    await returning.send({ type: 'sandbox.enter' });
    assert.equal(levelForExperience(returning.player.record.skills.fortitude), 1);
    assert.deepEqual(returning.spawned, []);
  });

  test('resetting restores the live character where the operative stands and keeps what was placed', async () => {
    const { server, client } = await enter();
    await client.send({ type: 'sandbox.setSkills', levels: { fortitude: 50 } });
    const position = openTileNear(server, client.player);
    await client.send({ type: 'sandbox.spawn', kind: 'object', definitionId: 'sign', position, facing: 'south' });
    await client.send({ type: 'world.walk', target: position });
    for (let tick = 0; tick < 20; tick++) server.sandbox.tick();
    assert.deepEqual(client.player.position, position);
    await client.send({ type: 'sandbox.resetCharacter' });
    assert.equal(client.session.inSandbox, true);
    assert.equal(levelForExperience(client.player.record.skills.fortitude), 1);
    assert.deepEqual(client.player.position, position);
    assert.equal(client.spawned.length, 1);
  });
});
