import type { WorldObjectModel } from '@containment/shared';
import { darken, lighten } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { blink, CITY, grain, parts } from './cityModels.ts';
import type { ObjectModelParts } from './objectModels.ts';

export type QuestPropModel = Extract<WorldObjectModel, 'poleCamera' | 'tripodCamera' | 'watchLog' | 'chalkBoard' | 'rangeTarget' | 'hullNameplate' | 'shiftRecorder' | 'deadBillboard'>;

type Builder = (seed: number) => ObjectModelParts;

const BRASS = 0xb08a3a;

const poleCamera: Builder = () => {
  const model = new VoxelModel().fill(-3, 0, -3, 2, 1, 2, grain(CITY.concrete)).fill(-1, 2, -1, 0, 33, 0, grain(CITY.darkSteel, 0.02));
  model.fill(-1, 20, -1, 0, 21, 0, CITY.amber).fill(-1, 32, 0, 0, 33, 1, CITY.iron);
  model.fill(-2, 30, 1, 1, 33, 6, grain(CITY.panel, 0.02)).fill(-2, 34, 1, 1, 34, 7, CITY.panelJoint).fill(-1, 31, 7, 0, 32, 7, CITY.ink);
  const led = new VoxelModel().set(1, 32, 7, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 35, [{ model: led, animate: blink(2.4) }]);
};

const tripodCamera: Builder = () => {
  const model = new VoxelModel();
  for (let y = 0; y <= 14; y++) {
    const spread = Math.round(((14 - y) / 14) * 5);
    const below = Math.round(((15 - y) / 14) * 5);
    model.fill(-1 - below, y, 2, -1 - spread, y, 2, CITY.iron).fill(spread, y, 2, Math.min(5, below), y, 2, CITY.iron).fill(0, y, -Math.min(6, below + 1), 0, y, -spread - 1, CITY.iron);
  }
  model.fill(-2, 14, -2, 1, 15, 2, CITY.steel);
  model.fill(-2, 16, -5, 1, 21, 3, grain(CITY.darkSteel, 0.02)).fill(-1, 17, 4, 0, 19, 6, CITY.ink).fill(-2, 16, 7, 1, 20, 7, CITY.iron);
  model.fill(-1, 22, -6, 0, 26, -2, CITY.graphite).fill(-1, 22, 0, 0, 26, 3, CITY.graphite).fill(-1, 24, -4, 0, 24, -4, CITY.steel).fill(-1, 24, 1, 0, 24, 1, CITY.steel);
  model.fill(2, 8, 1, 2, 13, 1, CITY.amber).fill(-4, 2, 3, -3, 4, 4, CITY.amber);
  return parts(model, 27);
};

const watchLog: Builder = () => {
  const model = new VoxelModel().fill(-3, 0, -3, 2, 0, 2, CITY.iron).fill(-1, 1, -1, 0, 15, 0, grain(CITY.steel, 0.03));
  for (let z = -4; z <= 3; z++) {
    const y = 18 - Math.floor((z + 4) / 3);
    model.fill(-6, y - 1, z, 5, y - 1, z, CITY.darkSteel).fill(-5, y, z, -1, y, z, CITY.paper).fill(0, y, z, 4, y, z, darken(CITY.paper, 0.06));
  }
  for (const z of [-2, 0, 2]) model.fill(-4, 18 - Math.floor((z + 4) / 3), z, -2, 18 - Math.floor((z + 4) / 3), z, CITY.ink);
  for (let y = 6; y <= 15; y += 2) model.set(2, y, 0, CITY.amber);
  return parts(model, 19);
};

const chalkBoard: Builder = () => {
  const model = new VoxelModel();
  for (const x of [-8, 7]) model.fill(x, 0, -1, x, 26, 0, CITY.steel).fill(x, 0, -4, x, 0, 3, CITY.iron);
  model.fill(-7, 9, -1, 6, 26, 0, CITY.ink);
  for (let row = 0; row < 8; row++) model.fill(-6, 24 - row * 2, 1, row % 3 === 1 ? 3 : 5, 24 - row * 2, 1, row === 4 ? CITY.amber : CITY.paper);
  model.fill(-7, 8, 0, 6, 8, 1, CITY.steel);
  return parts(model, 27);
};

const rangeTarget: Builder = () => {
  const model = new VoxelModel().fill(-1, 0, -1, 0, 8, 0, 0x6a4a2a);
  model.fill(-6, 8, 0, 5, 28, 0, grain(CITY.paper, 0.02)).fill(-5, 9, 1, 4, 18, 1, CITY.ink).fill(-2, 19, 1, 1, 25, 1, CITY.ink).fill(-3, 20, 1, 2, 24, 1, CITY.ink);
  model.fill(-3, 11, 1, 2, 16, 1, CITY.band).fill(-2, 12, 1, 1, 15, 1, CITY.ink).fill(-1, 13, 1, 0, 14, 1, CITY.band);
  for (const [x, y] of [[-3, 14], [1, 17], [2, 12], [-1, 22]] as const) model.remove(x, y, 1);
  return parts(model, 29);
};

const hullNameplate: Builder = () => {
  const model = new VoxelModel();
  model.fill(-8, 0, -3, 7, 24, -1, grain(0x5a3a2a, 0.06)).fill(-8, 0, -6, -6, 10, -4, CITY.iron).fill(5, 0, -6, 7, 10, -4, CITY.iron);
  model.fill(-7, 8, 0, 6, 22, 0, grain(BRASS, 0.03));
  for (const [x, y] of [[-7, 8], [6, 8], [-7, 22], [6, 22]] as const) model.set(x, y, 0, CITY.iron);
  model.fill(-5, 16, 1, 4, 19, 1, darken(BRASS, 0.5)).fill(-4, 12, 1, 3, 12, 1, darken(BRASS, 0.4)).fill(-3, 10, 1, 2, 10, 1, darken(BRASS, 0.4));
  return parts(model, 25);
};

const shiftRecorder: Builder = () => {
  const model = new VoxelModel().fill(-6, 0, -4, 5, 3, 4, grain(CITY.graphite, 0.02)).fill(-6, 4, -4, 5, 4, 4, CITY.darkSteel);
  for (const x of [-3, 2]) model.fill(x - 2, 5, -3, x + 1, 5, 0, lighten(CITY.steel, 0.1)).fill(x - 1, 5, -2, x, 5, -1, CITY.ink);
  model.fill(-5, 5, 2, -1, 5, 3, CITY.paper).fill(1, 5, 3, 4, 5, 3, CITY.band);
  const led = new VoxelModel().set(4, 5, 2, CITY.red, VOXEL_EMISSIVE);
  return parts(model, 6, [{ model: led, animate: blink(1.6) }]);
};

const deadBillboard: Builder = () => {
  const model = new VoxelModel().fill(-3, 0, -3, 2, 2, 2, grain(CITY.concrete)).fill(-1, 3, -1, 0, 25, 0, grain(CITY.darkSteel, 0.02)).fill(-1, 12, -1, 0, 13, 0, CITY.band);
  model.fill(-9, 24, -1, 8, 25, 0, CITY.iron).fill(-9, 41, -1, 8, 42, 0, CITY.iron).fill(-9, 26, -1, -9, 40, 0, CITY.iron).fill(8, 26, -1, 8, 40, 0, CITY.iron);
  model.fill(-8, 26, -1, 7, 40, -1, grain(0x181c22, 0.04)).fill(2, 26, 0, 5, 30, 0, CITY.ink).fill(-1, 22, 0, 0, 23, 1, CITY.amber);
  return parts(model, 43);
};

export const QUEST_PROP_BUILDERS: Readonly<Record<QuestPropModel, Builder>> = {
  poleCamera,
  tripodCamera,
  watchLog,
  chalkBoard,
  rangeTarget,
  hullNameplate,
  shiftRecorder,
  deadBillboard,
};
