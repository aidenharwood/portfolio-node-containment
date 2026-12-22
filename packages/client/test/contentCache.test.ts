import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WorldObjectModel } from '@containment/shared';
import { Archive, ArchiveWriter } from '../src/cache/archive.ts';
import { library } from '../src/cache/library.ts';
import { decode, encode, flag, kinds, list, maybe, oneOf, real, record, row, signed, text, whole } from '../src/cache/schema.ts';
import { PROPS } from '../src/lowpoly/props/index.ts';
import { propGlow, propHeight } from '../src/lowpoly/props/outline.ts';
import './support/cache.ts';

test('a record comes back exactly as it was written', () => {
  const shape = record({
    name: text,
    size: whole,
    drop: signed,
    share: real,
    open: flag,
    side: oneOf(['left', 'right']),
    at: row(real, whole),
    mark: maybe(text),
    moves: list(kinds({ spin: { rate: real }, hold: {} })),
  });
  const value = { name: 'Straße 12', size: 90000, drop: -300, share: 0.375, open: true, side: 'right', at: [1.5, 7], mark: null, moves: [{ kind: 'spin', rate: -2 }, { kind: 'hold' }] } as const;
  assert.deepEqual(decode(shape, encode(shape, value)), value);
  assert.throws(() => decode(shape, encode(shape, value).subarray(0, 12)), RangeError);
  assert.throws(() => decode(whole, new Uint8Array([1, 2])), /1 unread bytes/);
});

test('an archive finds its groups by name and by number, and notices damage', () => {
  const writer = new ArchiveWriter();
  assert.equal(writer.add('models', 'crate', new Uint8Array([1, 2, 3])), 0);
  assert.equal(writer.add('models', 'lamp', new Uint8Array([4])), 1);
  assert.equal(writer.add('config', 'crate', new Uint8Array([9])), 0);
  assert.throws(() => writer.add('models', 'crate', new Uint8Array()), /already holds "crate"/);
  const bytes = writer.finish();
  const archive = new Archive(bytes);
  assert.deepEqual(archive.groups('models').map(({ name, size }) => [name, size]), [['crate', 3], ['lamp', 1]]);
  assert.equal(archive.find('models', 'lamp')?.id, 1);
  assert.equal(archive.find('textures', 'lamp'), undefined);
  assert.deepEqual([...archive.read('models', 0)], [1, 2, 3]);
  assert.deepEqual([...archive.read('config', 0)], [9]);
  assert.throws(() => archive.read('models', 2), /no group 2/);
  const damaged = bytes.slice();
  damaged[damaged.length - 1]! ^= 1;
  assert.throws(() => new Archive(damaged).read('config', 0), /damaged/);
  assert.throws(() => new Archive(bytes.subarray(0, bytes.length - 1)), /its tables name/);
  assert.throws(() => new Archive(new Uint8Array([1, 2, 3, 4, 5])), /not a content cache/);
});

test('the cache holds every object of the world as it was designed, in all of its variants', () => {
  for (const [name, design] of Object.entries(PROPS)) {
    for (let variant = 0; variant < 8; variant++) {
      const [built, look] = [design(variant), library().prop(name as WorldObjectModel, variant)];
      assert.deepEqual(library().model(look.base), built.base, `${name} ${variant}`);
      assert.deepEqual(look.parts.map(({ model }) => library().model(model)), built.parts.map(({ model }) => model), `${name} ${variant}`);
      assert.deepEqual(look.parts.map(({ motion }) => motion.moves.map(({ kind }) => kind)), built.parts.map(({ motion }) => motion.moves.map(({ kind }) => kind)));
      assert.ok(Math.abs(look.height - propHeight(built)) < 1e-4);
      assert.equal(look.glow?.color, propGlow(built)?.color);
    }
  }
});
