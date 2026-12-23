import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GAME_CONTENT } from '@containment/shared';
import { BoxGeometry, BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { UNITS_PER_TILE } from '../src/lowpoly/model.ts';
import { meshModel } from '../src/lowpoly/meshing.ts';
import { LIP_DEPTH, lineOpenEdges, openEdgesOf } from '../src/lowpoly/seams.ts';
import { attireFor } from '../src/lowpoly/wardrobe.ts';
import './support/cache.ts';

const unit = 1 / UNITS_PER_TILE;

function panel(joint = 3): BufferGeometry {
  const geometry = new BufferGeometry();
  const corners = [[0, 0], [16, 0], [16, 16], [0, 0], [16, 16], [0, 16]];
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(corners.flatMap(([x, y]) => [x! * unit, y! * unit, 0])), 3));
  geometry.setAttribute('normal', new BufferAttribute(Float32Array.from(corners.flatMap(() => [0, 0, 1])), 3));
  geometry.setAttribute('color', new BufferAttribute(Float32Array.from(corners.flatMap(() => [0.2, 0.4, 0.6])), 3));
  geometry.setAttribute('skinIndex', new BufferAttribute(Uint8Array.from(corners.flatMap(() => [joint, 0, 0, 0])), 4));
  return geometry;
}

test('a closed shell has no open edges and is left alone', () => {
  const box = new BoxGeometry(16 * unit, 16 * unit, 16 * unit).toNonIndexed();
  assert.deepEqual(openEdgesOf(box), []);
  assert.equal(lineOpenEdges(box), box);
});

test('a panel gets a lip inward along each outer edge, in its own colour and on its own joint', () => {
  const before = panel();
  const surface = [...before.getAttribute('position').array];
  assert.equal(openEdgesOf(before).length, 4);
  const lined = lineOpenEdges(before);
  const position = lined.getAttribute('position');
  assert.equal(position.count, 6 + 4 * 6);
  assert.deepEqual([...position.array].slice(0, surface.length), surface, 'the surface itself never moves');
  const centre = new Vector3(8 * unit, 8 * unit, 0);
  const corner = (index: number): Vector3 => new Vector3().fromBufferAttribute(position as BufferAttribute, index);
  for (let first = 6; first < position.count; first += 3) {
    const [a, b, c] = [corner(first), corner(first + 1), corner(first + 2)];
    for (const { z } of [a, b, c]) assert.ok(z === 0 || Math.abs(z + LIP_DEPTH) < 1e-6);
    const facing = b.clone().sub(a).cross(c.clone().sub(a));
    assert.ok(facing.dot(a.clone().sub(centre).setZ(0)) > 0, 'a lip faces the panel next to it');
  }
  const [colour, joint] = [lined.getAttribute('color'), lined.getAttribute('skinIndex')];
  for (let index = 6; index < position.count; index++) {
    assert.ok(Math.abs(colour.getY(index) - 0.4) < 1e-6);
    assert.equal(joint.getX(index), 3);
  }
});

test('panels on different joints are lined even where they touch, because they come apart as the body moves', () => {
  const [left, right] = [panel(1), panel(2)];
  const joined = new BufferGeometry();
  for (const name of ['position', 'normal', 'color', 'skinIndex']) {
    const [from, to] = [left.getAttribute(name), right.getAttribute(name)];
    const values = new (from.array.constructor as new (length: number) => typeof from.array)(from.array.length * 2);
    values.set(from.array);
    values.set(to.array, from.array.length);
    joined.setAttribute(name, new BufferAttribute(values, from.itemSize));
  }
  assert.equal(openEdgesOf(joined).length, 8);
});

test('lining a dressed character stays within half as many triangles again', () => {
  for (const npc of [...GAME_CONTENT.npcs.values()].slice(0, 6)) {
    const { solid } = meshModel(attireFor(npc.appearance, npc.gear ?? []).body, false);
    const before = solid!.geometry.getAttribute('position').count;
    assert.ok(lineOpenEdges(solid!.geometry).getAttribute('position').count <= before * 1.5, npc.id);
  }
});
