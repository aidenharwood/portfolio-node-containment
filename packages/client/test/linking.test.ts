import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WebGLRenderer } from 'three';
import { programsLinked } from '../src/render/linking.ts';

const rendererWith = (programs: readonly boolean[] | null): Pick<WebGLRenderer, 'info'> =>
  ({ info: { programs: programs?.map((ready) => ({ isReady: () => ready })) ?? null } }) as unknown as Pick<WebGLRenderer, 'info'>;

test('a renderer is ready to draw once every program it has asked for is linked', () => {
  assert.equal(programsLinked(rendererWith([true, false])), false);
  assert.equal(programsLinked(rendererWith([true, true])), true);
  assert.equal(programsLinked(rendererWith([])), true);
  assert.equal(programsLinked(rendererWith(null)), true);
});
