import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDING_SIGNS, GAME_CONTENT, type ResolvedLevel } from '@containment/shared';
import { BufferAttribute, ShaderLib } from 'three';
import './support/cache.ts';
import { library } from '../src/cache/library.ts';
import { BEAT, BEAT_LIMIT, BEAT_SHIFT, chase, fill, frameOf, NEON_LEVEL_GLSL, neonLevel, neonMoves, pose, seedAt, setNeonMoves, swap, turn, UNLIT } from '../src/lowpoly/neonBeat.ts';
import { SIGN_FACTS } from '../src/lowpoly/signSet.ts';
import { PIECE } from '../src/lowpoly/wallSet.ts';
import { SURFACE_MATERIALS } from '../src/render/surface/materials.ts';
import { mergeGeometries } from '../src/render/surface/mergeGeometry.ts';
import { NEON_ATTRIBUTE } from '../src/render/surface/neon.ts';
import { BatchSheet } from '../src/render/world/batchSheet.ts';
import { ownedLayoutOf } from '../src/render/world/chunkStructure.ts';
import { lampsOf, layHung, signsOver } from '../src/render/world/signs.ts';
import { rooflineBeat } from '../src/render/world/wallFaces.ts';

const CODES = [...Object.values(BEAT), swap(0), swap(1), turn(0), turn(1), turn(2), pose(0), pose(1), ...Array.from({ length: 8 }, (_, place) => [chase(place), fill(place)]).flat()];
const SEEDS = [0.02, 0.31, 0.58, 0.96] as const;
const MINUTE = Array.from({ length: 60 * 60 }, (_, frame) => frame / 60);

const street = (() => {
  const city = GAME_CONTENT.levels.get('floodline') as ResolvedLevel;
  return ownedLayoutOf(city, city.layout);
})();

function shaderLevel(): (beat: number, time: number, moves: number) => number {
  const body = NEON_LEVEL_GLSL.replace(/^float neonLevel\([^)]*\) \{/, '').replace(/\}$/, '').replace(/\b(?:float|bool) (\w+) =/g, 'const $1 =');
  const maths = { sin: Math.sin, floor: Math.floor, max: Math.max, fract: (value: number) => value - Math.floor(value), mod: (value: number, by: number) => value - by * Math.floor(value / by) };
  return new Function(...Object.keys(maths), `return (beat, time, moves) => {${body}};`)(...Object.values(maths));
}

test('a tube is worked out the same way for the glass and for the light it throws', () => {
  const drawn = shaderLevel();
  for (const code of CODES) for (const seed of SEEDS) for (let time = 0; time < 40; time += 0.37) for (const moves of [0, 1]) {
    assert.ok(Math.abs(drawn(code + seed, time, moves) - neonLevel(code + seed, time, moves > 0)) < 1e-9, `beat ${code} at ${time}`);
  }
});

test('nothing on a sign flashes more than three times in a second', () => {
  for (const code of CODES) for (const seed of SEEDS) {
    const lit = MINUTE.map((time) => neonLevel(code + seed, time, true) > 0.5);
    const flashes = lit.flatMap((on, frame) => (on && frame > 0 && !lit[frame - 1] ? [frame / 60] : []));
    assert.ok(flashes.every((at, index) => flashes[index + 3] === undefined || flashes[index + 3]! - at > 1), `beat ${code} from seed ${seed}`);
  }
});

test('held still, a sign shows its first picture and every other tube is lit', () => {
  for (const code of CODES) assert.equal(neonLevel(code + 0.4, 12.3, false), frameOf(code) > 0 ? UNLIT : 1, `beat ${code}`);
  assert.deepEqual([swap(1), turn(2), pose(1), chase(5), fill(5)].map(frameOf), [1, 2, 1, 0, 0]);
});

test('one picture of a changing sign is lit at a time', () => {
  for (const frames of [[swap(0), swap(1)], [turn(0), turn(1), turn(2)], [pose(0), pose(1)]]) {
    for (const time of MINUTE) assert.equal(frames.filter((code) => neonLevel(code + 0.31, time, true) === 1).length, 1);
  }
});

test('every sign moves, and all its tubes and lamps keep the same time', () => {
  const beats = (sign: (typeof BUILDING_SIGNS)[number]): Set<number> => new Set(SIGN_FACTS[sign].storeys.flatMap((storey) => [...library().piece(PIECE.sign(sign, storey)).flags].map((flags) => flags >> BEAT_SHIFT)));
  for (const sign of BUILDING_SIGNS) assert.ok([...beats(sign)].some((beat) => beat > BEAT.hum && beat < BEAT_LIMIT), `${sign} never changes`);
  for (const hung of signsOver(street)) {
    const seed = seedAt(hung.door.x, hung.door.y);
    for (const storey of SIGN_FACTS[hung.sign].storeys) {
      const sheet = new BatchSheet();
      layHung(sheet, hung, storey);
      sheet.close();
      const lit = sheet.parts().layers.emissive!.geometry.getAttribute(NEON_ATTRIBUTE) as BufferAttribute;
      for (let vertex = 0; vertex < lit.count; vertex++) {
        const beat = lit.getX(vertex);
        if (beat > 0) assert.ok(Math.abs(beat - Math.floor(beat) - seed) < 1e-4, hung.sign);
      }
    }
    for (const { neon } of lampsOf(hung)) assert.ok(Math.abs(neon - Math.floor(neon) - seed) < 1e-9, hung.sign);
  }
});

test('the glow material reads the beat, and glowing things without one are left alone', () => {
  const shader = { uniforms: {}, vertexShader: ShaderLib.basic.vertexShader, fragmentShader: ShaderLib.basic.fragmentShader } as Parameters<typeof SURFACE_MATERIALS.emissive.onBeforeCompile>[0];
  SURFACE_MATERIALS.emissive.onBeforeCompile(shader, undefined as never);
  assert.ok(shader.vertexShader.includes(NEON_LEVEL_GLSL) && shader.vertexShader.includes('vNeonLevel = neonLevel('));
  assert.ok(shader.fragmentShader.includes('outgoingLight *= vNeonLevel;'));
  assert.equal(neonLevel(0, 9, true), 1);
  setNeonMoves(false);
  assert.deepEqual([neonMoves(), shader.uniforms['neonMoves']!.value], [false, 0]);
  setNeonMoves(true);
});

test('a batch keeps the beat of the pieces that have one', () => {
  const [plain, neon] = [new BatchSheet(), new BatchSheet()].map((sheet, index) => {
    const hung = signsOver(street)[0]!;
    layHung(sheet, hung, SIGN_FACTS[hung.sign].storeys[0]!);
    sheet.close();
    const { geometry } = sheet.parts().layers.emissive!;
    if (index === 0) geometry.deleteAttribute(NEON_ATTRIBUTE);
    return geometry;
  }) as [ReturnType<typeof mergeGeometries>, ReturnType<typeof mergeGeometries>];
  const merged = mergeGeometries([{ geometry: plain }, { geometry: neon }]).getAttribute(NEON_ATTRIBUTE);
  const count = plain.getAttribute('position').count;
  assert.equal(merged.getX(0), 0);
  assert.deepEqual([...(merged.array as Float32Array).subarray(count)], [...(neon.getAttribute(NEON_ATTRIBUTE).array as Float32Array)]);
});

test('a few roofline tubes are failing, and a whole run fails together', () => {
  const codes = Array.from({ length: 600 }, (_, tile) => Math.floor(rooflineBeat((tile % 60) * 6, Math.floor(tile / 60) * 6, 'south')));
  const share = codes.filter((code) => code !== BEAT.hum).length / codes.length;
  assert.ok(share > 0.05 && share < 0.4, `${share}`);
  assert.equal(new Set(Array.from({ length: 6 }, (_, step) => rooflineBeat(12 + step, 30, 'south'))).size, 1);
});
