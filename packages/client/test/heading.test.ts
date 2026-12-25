import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { EntitySnapshot, ServerMessage, ServerMessageOf, ServerMessageType, TilePoint } from '@containment/shared';
import type { GameConnection } from '../src/net/gameConnection.ts';
import { WorldState } from '../src/state/worldState.ts';

const SELF = 'player:a';
const SUBJECT = 'creature:b';

function connected(): { readonly world: WorldState; readonly receive: (message: ServerMessage) => void } {
  const listeners = new Map<ServerMessageType, (message: never) => void>();
  const connection = {
    on: <T extends ServerMessageType>(type: T, listener: (message: ServerMessageOf<T>) => void) => {
      listeners.set(type, listener as (message: never) => void);
      return () => listeners.delete(type);
    },
  } as unknown as GameConnection;
  const world = new WorldState(connection);
  return { world, receive: (message) => listeners.get(message.type)?.(message as never) };
}

const entity = (id: string, kind: EntitySnapshot['kind'], position: TilePoint): EntitySnapshot => ({ id, kind, name: id, title: '', position, heading: { x: 0, y: 1 }, appearance: null, gear: [] });

function standing() {
  const stage = connected();
  stage.receive({ type: 'world.entitySpawned', entity: entity(SELF, 'player', { x: 5, y: 5 }) });
  stage.receive({ type: 'world.entitySpawned', entity: entity(SUBJECT, 'creature', { x: 8, y: 5 }) });
  const [self, subject] = [stage.world.entities.get(SELF), stage.world.entities.get(SUBJECT)];
  assert.ok(self && subject);
  const later = (): number => performance.now() + 5000;
  return { ...stage, self, subject, later };
}

const near = (heading: TilePoint, { x, y }: TilePoint): void => assert.ok(Math.abs(Math.atan2(heading.y, heading.x) - Math.atan2(y, x)) < 1e-6, `heading ${heading.x},${heading.y} is not ${x},${y}`);

test('an entity faces along its step while it moves and stays that way when it stops', () => {
  const { world, receive, self, later } = standing();
  receive({ type: 'world.tick', movements: [{ entityId: SELF, position: { x: 4, y: 4 }, heading: { x: -1, y: -1 } }] });
  const during = performance.now() + 60;
  assert.ok(world.isMoving(self, during));
  near(world.headingOf(self, during), { x: -1, y: -1 });
  assert.equal(world.isMoving(self, later()), false);
  near(world.headingOf(self, later()), { x: -1, y: -1 });
});

test('a focused entity follows its target, then keeps the heading it was left with', () => {
  const { world, receive, self, later } = standing();
  receive({ type: 'world.entityFocus', entityId: SELF, heading: { x: 3, y: 0 }, focus: { targetId: SUBJECT } });
  near(world.headingOf(self, later()), { x: 3, y: 0 });
  receive({ type: 'world.tick', movements: [{ entityId: SUBJECT, position: { x: 8, y: 6 }, heading: { x: 0, y: 1 } }] });
  const halfway = world.headingOf(self, performance.now() + 150);
  assert.ok(halfway.y > 0 && halfway.y < 1, `heading ${halfway.y} is not between the two tiles`);
  near(world.headingOf(self, later()), { x: 3, y: 1 });
  receive({ type: 'world.entityFocus', entityId: SELF, heading: { x: 3, y: 1 }, focus: null });
  near(world.headingOf(self, later()), { x: 3, y: 1 });
});

test('what somebody is doing lasts until they take a step', () => {
  const { receive, self } = standing();
  receive({ type: 'world.entityActivity', entityId: SELF, heading: { x: 1, y: 0 }, activity: 'sit' });
  assert.equal(self.activity, 'sit');
  assert.deepEqual(self.heading, { x: 1, y: 0 });
  receive({ type: 'world.tick', movements: [{ entityId: SELF, position: { x: 5, y: 5 }, heading: { x: 0, y: 1 } }] });
  assert.equal(self.activity, 'sit', 'turning on the spot is not a step');
  receive({ type: 'world.tick', movements: [{ entityId: SELF, position: { x: 5, y: 6 }, heading: { x: 0, y: 1 }, ticks: 2 }] });
  assert.equal(self.activity, null);
});
