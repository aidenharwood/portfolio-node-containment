import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PHYSIQUES, type WorldObjectModel } from '@containment/shared';
import { Vector3 } from 'three';
import { Archive, ArchiveWriter } from '../src/cache/archive.ts';
import { builtPiece, HUMAN_CLIPS, PIECES } from '../models/people.ts';
import { PIECES as PIECES_OF_THE_CITY } from '../models/pieces.ts';
import { library } from '../src/cache/library.ts';
import { decode, encode, flag, kinds, list, maybe, oneOf, real, record, row, signed, text, whole } from '../src/cache/schema.ts';
import { BESTIARY } from '../src/lowpoly/bestiary/index.ts';
import { strikeAt, type Moment } from '../src/lowpoly/bestiary/kit.ts';
import { HUMANOID } from '../src/lowpoly/figure.ts';
import { UNITS_PER_TILE } from '../src/lowpoly/model.ts';
import { clipOf, jointMatrices, layPose, Pose, sampleClip, type Clip } from '../src/lowpoly/pose.ts';
import { PROPS } from '../src/lowpoly/props/index.ts';
import { propGlow, propHeight } from '../src/lowpoly/props/outline.ts';
import { SURFACES } from '../src/lowpoly/surfaces.ts';
import { TEXTURE } from '../src/lowpoly/textureIds.ts';
import { paintSprite } from '../src/lowpoly/textures.ts';
import { ALONE, STREET_MATERIALS, WINDOW_RUNS } from '../src/lowpoly/wallSet.ts';
import { corporateFace, facilityFace, roomFace, streetFace, worksFace } from '../src/render/world/wallChoice.ts';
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

test('every texture is stored as it was painted, under the number the ground and the models use for it', () => {
  assert.equal(library().textures.length, SURFACES.length);
  for (const recipe of SURFACES) {
    const [painted, stored] = [paintSprite(recipe), library().textures[recipe.id]!];
    assert.equal(TEXTURE[library().archive.groups('textures')[recipe.id]!.name as keyof typeof TEXTURE] ?? recipe.id, recipe.id);
    assert.deepEqual([stored.ramp, stored.levels, stored.heights], [painted.ramp, painted.levels, painted.heights], recipe.name);
    assert.equal(stored.tilesPerRepeat, recipe.tilesPerRepeat);
  }
});

test('the cache dresses people in the pieces that were built for them, and moves them with the same clips', () => {
  for (const piece of PIECES) for (const physique of PHYSIQUES) assert.deepEqual(library().model(library().wearable(piece.key).models[physique]), builtPiece(piece, physique), piece.key);
  const plain = ({ length, loop, durations, poses }: Clip) => ({ length, loop, durations, poses: poses.map(({ turns, shifts }) => [...turns, ...shifts].map((value) => value + 0)) });
  for (const [name, build] of Object.entries(HUMAN_CLIPS)) assert.deepEqual(plain(library().clip('humanoid', name)), plain(clipOf(build(), HUMANOID)), name);
});

test('every piece a wall, a roof, a fence or the harbour asks for is in the cache as it was built', () => {
  for (const [name, build] of PIECES_OF_THE_CITY) assert.deepEqual(library().piece(name), build(), name);
  const shares = [0, 0.05, 0.2, 0.35, 0.5, 0.58, 0.61, 0.7, 0.78, 0.83, 0.88, 0.92, 0.96, 0.999];
  const faces = shares.flatMap((pick) => shares.flatMap((detail) => {
    const street = [null, 0xffffff].flatMap((glow) => [true, false].map((hollow) => ({ pick, detail, hollow, glow, neon: glow })));
    return [
      ...street.flatMap((spot) => [...STREET_MATERIALS.flatMap((material) => [null, ALONE].flatMap((window) => streetFace(material, { ...spot, window }))), ...[null, ...WINDOW_RUNS].flatMap((window) => corporateFace({ ...spot, window }))]),
      ...[null, ...WINDOW_RUNS].flatMap((window) => [
        ...shares.flatMap((run) => facilityFace({ pick, detail, window, run, code: run })),
        ...(['flood', 'clinic'] as const).flatMap((style) => [0, 1].flatMap((along) => worksFace(style, { along, pick, detail, accent: 0xffffff, window }))),
      ]),
      ...(['home', 'shop'] as const).flatMap((style) => ([null, 'shop', 'hab'] as const).flatMap((opening) => roomFace(style, { pick, detail, opening }))),
    ];
  }));
  const asked = new Set(faces.map(({ piece }) => piece));
  for (const piece of asked) assert.ok(PIECES_OF_THE_CITY.has(piece), piece);
  assert.ok(asked.size > 110, `${asked.size} pieces of wall`);
});

const JITTERY: ReadonlySet<string> = new Set(['staticVeil']);

test('creatures move from their clips as they were designed to, on every joint', () => {
  const still: Moment = { time: 0, travelled: 0, pace: 0, strike: 0, hurt: 0, dying: 0 };
  for (const [name, design] of Object.entries(BESTIARY)) {
    const [creature, skeleton] = [library().creature(name), library().skeleton(name)];
    assert.deepEqual(library().model(creature.model), design.model(), name);
    assert.deepEqual(skeleton, design.skeleton, name);
    const joints = skeleton.joints.length;
    const slack = JITTERY.has(name) ? 0.12 : 0.05;
    const check = (moment: Partial<Moment>, clip: string | null, share: number): void => {
      const [wanted, shown] = [new Pose(joints), new Pose(joints)];
      design.pose(wanted, { ...still, ...moment });
      sampleClip(library().clip(name, 'idle'), moment.time! * 1000, shown);
      if (clip) layPose(shown, sampleClip(library().clip(name, clip), share * library().clip(name, clip).length, new Pose(joints)));
      const [expected, drawn] = [jointMatrices(skeleton, wanted, []), jointMatrices(skeleton, shown, [])];
      skeleton.joints.forEach(({ pivot }, joint) => {
        const at = new Vector3(...pivot).divideScalar(UNITS_PER_TILE);
        const off = at.clone().applyMatrix4(expected[joint]!).distanceTo(at.clone().applyMatrix4(drawn[joint]!));
        assert.ok(off <= slack, `${name} joint ${joint} is ${off.toFixed(3)} tiles off at ${share} of its ${clip ?? 'idle'}`);
      });
    };
    for (let step = 0; step < 24; step++) {
      const share = step / 24;
      const travelled = share * design.stride;
      check({ time: share * 10 }, null, share);
      check({ time: travelled * design.tempo, travelled, pace: 1 }, 'walk', share);
      check({ time: share * 0.9, strike: strikeAt(share) }, 'strike', share);
      check({ time: share * 0.35, hurt: Math.sin(share * Math.PI) }, 'hurt', share);
      check({ time: share * 0.9, dying: share }, 'death', share);
    }
  }
});
