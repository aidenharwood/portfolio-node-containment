import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fly, lessons, newFlier, perches, type FlightAction } from '@containment/shared';
import { Kitefall } from '../src/kitefall.ts';
import { openDatabase } from '../src/persistence/database.ts';

test('Kitefall saves one independent traveller per account without a Span character', () => {
  const db = openDatabase(':memory:');
  try {
    db.exec("INSERT INTO accounts VALUES ('a','one','x',0),('b','two','x',0)");
    const world = new Kitefall(db);
    world.handle('a', { type: 'kite.open', name: 'Ivy' });
    world.handle('a', { type: 'kite.act', action: 'sora' });
    const saved = new Kitefall(db).handle('a', { type: 'kite.open', name: 'Fern' });
    assert.equal(saved?.name, 'Ivy');
    assert.equal(saved?.step, 1);
    assert.equal(world.handle('b', { type: 'kite.open' }), null);
    assert.equal(db.prepare('SELECT * FROM characters').get(), undefined);
  } finally {
    db.close();
  }
});

test('the entire tutorial is playable, including a failed fight and retreat', () => {
  const p = newFlier('Ivy', 1);
  function act(...actions: FlightAction[]) {
    for (const a of actions) fly(p, a);
  }
  act('horn', 'loom', 'moth', 'winch');
  assert.equal(p.step, 0);
  assert.equal(p.wing, 0);
  act('sora', 'flax', 'flax', 'ore', 'loom', 'wear', 'moth', 'moth', 'moth', 'winch', 'market', 'eat');
  assert.equal(p.step, 9);
  act('guardian', 'guardian', 'guardian');
  assert.equal(p.x, perches.inn[0]);
  assert.equal(p.wing, 2);
  act('guardian', 'guard', 'inn', 'guardian', 'guard', 'guardian', 'guard', 'guardian', 'horn');
  assert.equal(p.step, lessons.length);
  assert.equal(p.shells, 12);
});
