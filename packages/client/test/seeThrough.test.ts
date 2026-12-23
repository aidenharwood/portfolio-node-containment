import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDING_SIGNS, GAME_CONTENT, GEAR_FORMS, type BuildingSign, type CharacterAppearance, type GearForm, type ItemId, type Uniform, type WorldObjectModel } from '@containment/shared';
import { Matrix4 } from 'three';
import { BESTIARY } from '../models/bestiary/index.ts';
import { ModelBuilder } from '../models/kit/builder.ts';
import { PROPS } from '../models/props/index.ts';
import type { Prop, PropDesign } from '../models/props/kit.ts';
import { library } from '../src/cache/library.ts';
import { itemModel } from '../src/lowpoly/items.ts';
import { SIGN_FACTS } from '../src/lowpoly/signSet.ts';
import { PIECE } from '../src/lowpoly/wallSet.ts';
import type { ModelData } from '../src/lowpoly/model.ts';
import { jointMatrices, Pose, sampleClip } from '../src/lowpoly/pose.ts';
import { attireFor } from '../src/lowpoly/wardrobe.ts';
import { aboveGround, surfaceOf, VIEWS, VIEWS_FROM_BELOW, widestGap, type Surface, type View } from './support/seeThrough.ts';
import './support/cache.ts';

const LOOKS = 4;
const TALL = 2;
const WIDEST = { prop: 0.06, sign: 0.06, item: 0.06, creature: 0.05, person: 0.02 } as const;
const HOLOGRAMS: ReadonlySet<WorldObjectModel> = new Set(['holoBillboard']);
const TRAM_CAR = 'tram-car';

function sealed(name: string, surface: Surface, limit: number, views: readonly View[] = VIEWS): void {
  const { share, view } = widestGap(surface, views);
  assert.ok(share <= limit, `${(share * 100).toFixed(1)}% of ${name} is seen through from yaw ${view.yaw}, pitch ${view.pitch}`);
}

const propSurface = ({ base, parts }: Prop, stand = new Matrix4()): Surface =>
  [surfaceOf(base, () => stand), ...parts.map(({ model, at }) => surfaceOf(model, () => stand.clone().multiply(new Matrix4().makeTranslation(...at))))].map(aboveGround);

const heightOf = (surface: Surface): number => surface.reduce((top, points) => points.reduce((high, value, lane) => (lane % 3 === 1 ? Math.max(high, value) : high), top), 0);
const viewsOf = (surface: Surface): readonly View[] => (heightOf(surface) > TALL ? [...VIEWS, ...VIEWS_FROM_BELOW] : VIEWS);
const markOf = (surface: Surface): string => surface.map((points) => `${points.length}:${points.reduce((sum, value, lane) => (sum * 31 + value * (lane + 1)) % 1e9, 7)}`).join();

function carPieces(): ReadonlySet<WorldObjectModel> {
  return new Set([...GAME_CONTENT.worldObjects.values()].filter(({ id }) => id.startsWith(TRAM_CAR)).map(({ model }) => model));
}

test('a missing side is caught, and a lining closes it', () => {
  const [paint, open] = [{ colour: 1 }, { north: null, south: { colour: 1 }, east: { colour: 1 }, west: { colour: 1 }, top: { colour: 1 } }];
  const box = (sides: Parameters<ModelBuilder['box']>[2]) => (b: ModelBuilder): void => void b.box([-0.5, 0, -0.5], [0.5, 1, 0.5], sides);
  const gapOf = (build: (b: ModelBuilder) => void): number => {
    const b = new ModelBuilder();
    build(b);
    return widestGap([surfaceOf(b.build())]).share;
  };
  assert.equal(gapOf(box(paint)), 0);
  assert.ok(gapOf(box(open)) > 0.4);
  assert.equal(gapOf((b) => b.lined({ colour: 2 }, () => box(open)(b))), 0);
});

test('no object in the world can be seen through from any side', () => {
  const pieces = carPieces();
  for (const [model, design] of Object.entries(PROPS) as [WorldObjectModel, PropDesign][]) {
    if (pieces.has(model) || HOLOGRAMS.has(model)) continue;
    const seen = new Set<string>();
    for (let variant = 0; variant < LOOKS; variant++) {
      const surface = propSurface(design(variant));
      const mark = markOf(surface);
      if (seen.has(mark)) continue;
      seen.add(mark);
      sealed(`${model} variant ${variant}`, surface, WIDEST.prop, viewsOf(surface));
    }
  }
});

test('a tram car is closed once its pieces are joined', () => {
  const { layout, pieces } = GAME_CONTENT.assemblies.get(TRAM_CAR)!;
  const surface = layout.flatMap((row, z) => [...row].flatMap((letter, x) => {
    const { objectId, turns = 0 } = pieces[letter]!;
    const stand = new Matrix4().makeRotationY((turns * Math.PI) / 2).setPosition(x, 0, z);
    return propSurface(PROPS[GAME_CONTENT.worldObjects.get(objectId)!.model](0), stand);
  }));
  sealed('the tram car', surface, WIDEST.prop, viewsOf(surface));
});

const FREE_STANDING: ReadonlySet<BuildingSign> = new Set(['tram-west', 'tram-central', 'tram-east', 'light-bulb', 'steel-hand', 'stitched-coat', 'tool-row', 'market-line', 'padlock', 'spanner', 'cat', 'toll-coin', 'test-card', 'ice-block', 'field-glasses', 'wash-drum']);
const FROM_THE_STREET = VIEWS.filter(({ yaw }) => yaw < 80 || yaw > 280);

test('no sign over a street shows an open back, and one that stands on a roof shows none from behind either', () => {
  for (const sign of BUILDING_SIGNS) {
    for (const storey of SIGN_FACTS[sign].storeys) {
      sealed(`${sign} on storey ${storey}`, [surfaceOf(library().piece(PIECE.sign(sign, storey)), () => new Matrix4())], WIDEST.sign, FREE_STANDING.has(sign) ? VIEWS : FROM_THE_STREET);
    }
  }
});

test('no creature can be seen through as it stands', () => {
  for (const [name, design] of Object.entries(BESTIARY)) {
    const joints = jointMatrices(design.skeleton, sampleClip(library().clip(name, 'idle'), 0, new Pose(design.skeleton.joints.length)), []);
    sealed(name, [surfaceOf(design.model(), (group) => joints[group]!)], WIDEST.creature);
  }
});

test('an item lying on its own shows its inside and not the floor behind it', () => {
  const seen = new Set<string>();
  for (const item of GAME_CONTENT.items.values()) {
    const built = itemModel(item);
    if (!built) continue;
    const surface = [surfaceOf(built.model)];
    const mark = markOf(surface);
    if (seen.has(mark)) continue;
    seen.add(mark);
    sealed(item.id, surface, WIDEST.item);
  }
});

const APPEARANCE = { physique: 'male', bodyType: 'average', height: 1, skinTone: '#c48a62', hairStyle: 'crop', hairColor: '#3b2618', eyeColor: '#3d6e9c', faceMark: 'none', augment: 'none' } as CharacterAppearance;
const POSES = [['idle none', 0], ['run none', 0.1], ['run none', 0.6]] as const;

const standing = (body: ModelData, [name, share]: (typeof POSES)[number]): Surface => {
  const bones = library().skeleton('humanoid');
  const clip = library().clip('humanoid', name);
  const joints = jointMatrices(bones, sampleClip(clip, share * clip.length, new Pose(bones.joints.length)), []);
  return [surfaceOf(body, (group) => joints[group]!)];
};

const ladder = (form: GearForm, motif: string, ...slots: readonly string[]): ItemId[] =>
  [...GAME_CONTENT.items.values()].flatMap(({ id, equipment }) => (equipment?.visual?.form === form && equipment.visual.motif === motif && slots.includes(equipment.slot) ? [id] : []));

test('neither armour nor uniforms can be seen through, at the neck, the back or a seam, standing or running', () => {
  const outfits = new Map<string, readonly [CharacterAppearance, readonly ItemId[]]>();
  for (const uniform of new Set<Uniform>([...GAME_CONTENT.npcs.values()].map(({ appearance }) => appearance.uniform!))) outfits.set(`the ${uniform} uniform`, [{ ...APPEARANCE, uniform }, []]);
  const lines = ['bulwark', 'skirmisher', 'warden'] as const;
  for (const form of GEAR_FORMS) for (const [index, line] of lines.entries()) {
    const other = lines[(index + 1) % lines.length]!;
    const [upper, lower] = [ladder(form, line, 'torso', 'hands', 'back'), ladder(form, other, 'legs', 'feet')];
    assert.equal(upper.length + lower.length, 5, `${form} ${line} over ${other}`);
    for (const physique of ['male', 'female'] as const) {
      outfits.set(`${form} ${line} on the ${physique} body`, [{ ...APPEARANCE, physique }, ladder(form, line, 'head', 'shoulders', 'torso', 'hands', 'legs', 'feet', 'back')]);
      outfits.set(`${form} ${line} over ${other}, bareheaded, on the ${physique} body`, [{ ...APPEARANCE, physique }, [...upper, ...lower]]);
    }
  }
  for (const [name, [appearance, gear]] of outfits) {
    const { body } = attireFor(appearance, gear);
    for (const pose of POSES) sealed(`${name} in "${pose[0]}"`, standing(body, pose), WIDEST.person);
  }
});
