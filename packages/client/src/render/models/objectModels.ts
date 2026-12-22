import type { WorldObjectModel } from '@containment/shared';
import type { Object3D } from 'three';
import type { DesignedModel } from '../../lowpoly/props/index.ts';
import { jitter, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { CITY_BUILDERS } from './cityModels.ts';
import { CONTAINMENT_BUILDERS } from './containmentModels.ts';
import { MEGA_BUILDERS } from './megaModels.ts';
import { NATURE_BUILDERS } from './natureModels.ts';
import { QUEST_PROP_BUILDERS } from './questPropModels.ts';
import { STREET_BUILDERS } from './streetModels.ts';
import { TRANSIT_BUILDERS } from './transitModels.ts';

export interface AnimatedPart {
  readonly model: VoxelModel;
  animate(part: Object3D, time: number, seed: number, used?: boolean): void;
}

export interface ObjectModelParts {
  readonly base: VoxelModel;
  readonly animated: readonly AnimatedPart[];
  readonly heightVoxels: number;
}

type ObjectBuilder = (seed: number) => ObjectModelParts;

const PLACEHOLDER_BODY = 0x8a8f94;
const PLACEHOLDER_MARK = 0xff4fa8;
const PLACEHOLDER_HEIGHT = 16;

const placeholder: ObjectBuilder = () => {
  const model = new VoxelModel().fill(-6, 0, -6, 5, PLACEHOLDER_HEIGHT - 1, 5, (x, y, z) => jitter(PLACEHOLDER_BODY, 0.04, noise3(x, y, z, 3)));
  model.fill(-6, PLACEHOLDER_HEIGHT, -6, 5, PLACEHOLDER_HEIGHT, 5, PLACEHOLDER_MARK, VOXEL_EMISSIVE);
  return { base: model, animated: [], heightVoxels: PLACEHOLDER_HEIGHT + 1 };
};

type VoxelObjectModel = Exclude<WorldObjectModel, DesignedModel>;

const BUILDERS: Readonly<Record<VoxelObjectModel, ObjectBuilder>> = { placeholder, ...CITY_BUILDERS, ...TRANSIT_BUILDERS, ...MEGA_BUILDERS, ...NATURE_BUILDERS, ...STREET_BUILDERS, ...CONTAINMENT_BUILDERS, ...QUEST_PROP_BUILDERS };

export const buildObjectModel = (model: WorldObjectModel, seed: number): ObjectModelParts => BUILDERS[model as VoxelObjectModel](seed);
