import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT, type CreatureModel } from '@containment/shared';
import { Matrix4, Ray, Vector3 } from 'three';
import { BESTIARY } from '../src/lowpoly/bestiary/index.ts';
import { strikeAt, type CreatureDesign, type Moment } from '../src/lowpoly/bestiary/kit.ts';
import { FACE_GLOW, faceCountOf, OPAQUE, UNITS_PER_TILE, vertexCountOf, type ModelData } from '../src/lowpoly/model.ts';
import { jointMatrices, Pose } from '../src/lowpoly/pose.ts';
import { CreatureRig } from '../src/render/actors/creatureRig.ts';
import './support/cache.ts';

const STILL: Moment = { time: 0, travelled: 0, pace: 0, strike: 0, hurt: 0, dying: 0 };
const LOWEST = -0.06;

const names = Object.keys(BESTIARY) as CreatureModel[];
const models = new Map<CreatureModel, ModelData>(names.map((name) => [name, BESTIARY[name].model()]));

function posed(design: CreatureDesign, model: ModelData, moment: Partial<Moment>): Vector3[] {
  const pose = new Pose(design.skeleton.joints.length);
  design.pose(pose, { ...STILL, ...moment });
  const matrices = jointMatrices(design.skeleton, pose, [] as Matrix4[]);
  return Array.from({ length: vertexCountOf(model) }, (_, vertex) => new Vector3(model.x[vertex]!, model.y[vertex]!, model.z[vertex]!).divideScalar(UNITS_PER_TILE).applyMatrix4(matrices[model.group[vertex]!]!));
}

const lowestOf = (points: readonly Vector3[]): number => points.reduce((low, { y }) => Math.min(low, y), Infinity);
const furthest = (from: readonly Vector3[], to: readonly Vector3[]): number => from.reduce((far, point, index) => Math.max(far, point.distanceTo(to[index]!)), 0);

test('every creature in the content has a model of its own', () => {
  for (const { id, model } of GAME_CONTENT.creatures.values()) assert.ok(BESTIARY[model], `${id} has no model`);
  assert.equal(new Set(Object.values(BESTIARY)).size, names.length);
  const used = new Set([...GAME_CONTENT.creatures.values()].map(({ model }) => model));
  for (const name of names) assert.ok(used.has(name), `${name} is drawn by no creature`);
});

test('creature models stay within a low-poly budget and only follow joints they have', () => {
  for (const [name, model] of models) {
    const faces = faceCountOf(model);
    assert.ok(faces >= 300 && faces <= 2400, `${name} has ${faces} faces`);
    const joints = BESTIARY[name].skeleton.joints.length;
    for (const group of model.group) assert.ok(group < joints, `${name} has a vertex on joint ${group} of ${joints}`);
  }
});

test('grounded creatures stand on the ground and the others hover above it', () => {
  for (const [name, model] of models) {
    const design = BESTIARY[name];
    const lowest = lowestOf(posed(design, model, {}));
    if (design.airborne) assert.ok(lowest > 0, `${name} hovers at ${lowest.toFixed(3)}`);
    else assert.ok(Math.abs(lowest) <= 0.03, `${name} stands at ${lowest.toFixed(3)}`);
  }
});

test('each creature is as tall as it says', () => {
  for (const [name, model] of models) {
    const top = posed(BESTIARY[name], model, {}).reduce((high, { y }) => Math.max(high, y), 0);
    const { height } = BESTIARY[name];
    assert.ok(Math.abs(top - height) <= Math.max(0.12, height * 0.16), `${name} is ${top.toFixed(2)} tiles tall, not ${height}`);
  }
});

test('creatures stay above the floor while they strike, flinch and move', () => {
  for (const [name, model] of models) {
    const design = BESTIARY[name];
    for (let step = 0; step <= 20; step++) {
      const share = step / 20;
      const moments: Partial<Moment>[] = [{ strike: strikeAt(share) }, { hurt: share }, { pace: 1, travelled: share * 3, time: share }];
      for (const moment of moments) {
        const lowest = lowestOf(posed(design, model, moment));
        assert.ok(lowest >= LOWEST, `${name} sinks to ${lowest.toFixed(3)} at ${JSON.stringify(moment)}`);
      }
    }
  }
});

test('every creature moves its own limbs when it walks, strikes, flinches and dies', () => {
  for (const [name, model] of models) {
    const design = BESTIARY[name];
    const rest = posed(design, model, {});
    const size = design.height * 0.05;
    assert.ok(furthest(posed(design, model, { pace: 1, travelled: 0.13 }), posed(design, model, { pace: 1, travelled: 0.41, time: 0.09 })) > size * 0.4, `${name} glides stiffly`);
    for (const [label, moment] of [['strike', { strike: 1 }], ['wind up', { strike: strikeAt(0.35) }], ['flinch', { hurt: 1 }], ['fall', { dying: 1 }]] as const) {
      assert.ok(furthest(rest, posed(design, model, moment)) > size, `${name} does not ${label}`);
    }
  }
});

test('a strike lands on the shared contact time', () => {
  assert.equal(strikeAt(null), 0);
  assert.equal(strikeAt(0), 0);
  assert.equal(strikeAt(0.45), 1);
  assert.equal(strikeAt(1), 0);
  assert.ok(strikeAt(0.35) < 0);
});

test('a creature that names an accent shows its glow to the overhead camera', () => {
  const down = new Vector3(0, -0.74, -0.67).normalize();
  for (const [name, model] of models) {
    const design = BESTIARY[name];
    if (design.accent === null) continue;
    const points = posed(design, model, {});
    const corner = (face: number): readonly [Vector3, Vector3, Vector3] => [points[model.a[face]!]!, points[model.b[face]!]!, points[model.c[face]!]!];
    const faces = Array.from({ length: faceCountOf(model) }, (_, face) => face);
    const solid = faces.filter((face) => model.opacity[face] === OPAQUE);
    let seen = 0;
    for (const face of faces) {
      if (!(model.flags[face]! & FACE_GLOW)) continue;
      const [a, b, c] = corner(face);
      const across = b.clone().sub(a).cross(c.clone().sub(a));
      if (across.dot(down) >= 0) continue;
      const middle = a.clone().add(b).add(c).divideScalar(3);
      const ray = new Ray(middle.clone().addScaledVector(down, -0.012), down.clone().negate());
      if (solid.some((other) => other !== face && ray.intersectTriangle(...corner(other), false, new Vector3()))) continue;
      seen += Math.abs(across.dot(down)) / 2;
    }
    assert.ok(seen >= 0.0015, `${name} shows ${seen.toFixed(4)} square tiles of glow from above`);
  }
});

test('creature rigs share their meshes, aim from the muzzle and report a palette', () => {
  const [first, second] = [new CreatureRig('trainingDrone'), new CreatureRig('trainingDrone')];
  const meshes = (rig: CreatureRig): unknown[] => rig.root.children[0]!.children.map((mesh) => (mesh as unknown as { geometry: unknown }).geometry);
  assert.deepEqual(meshes(first), meshes(second));
  first.root.position.set(4, 0, 7);
  const from = new Vector3();
  assert.ok(first.muzzle(from));
  assert.ok(from.y > 0.3 && from.y < first.height && Math.hypot(from.x - 4, from.z - 7) < 1, `the drone fires from ${from.toArray().join(', ')}`);
  assert.equal(new CreatureRig('scrapCrawler').muzzle(from), false);
  for (const name of names) assert.ok(new CreatureRig(name).palette().length >= 3, `${name} has too few colours to shatter into`);
  first.dispose();
  second.dispose();
});
