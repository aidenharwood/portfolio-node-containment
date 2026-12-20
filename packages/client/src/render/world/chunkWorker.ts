import { GAME_CONTENT } from '@containment/shared';
import { farBuildTransfer, farLevelOf, planFarBuild } from '../far/farBuild.ts';
import { planLandmarks } from '../far/farLandmarks.ts';
import { rasterizeScene, rasterTransfer, runPlan } from '../far/sceneRaster.ts';
import { decalsForLevel } from './floorDecals.ts';
import { ownedLayoutOf, packStructure, planChunkStructure } from './chunkStructure.ts';
import { buildChunkObjects, MeshShelf, packObjects } from './chunkObjects.ts';
import type { StructureReply, StyledRequest } from './chunkMesher.ts';
import { setRenderStyle } from '../voxel/meshStyle.ts';

const scope = self as unknown as { onmessage: ((event: MessageEvent<StyledRequest>) => void) | null; postMessage(message: StructureReply, transfer: Transferable[]): void };

const SHELVED_MODELS = 160;
const shelf = new MeshShelf(SHELVED_MODELS);

scope.onmessage = (event) => {
  const request = event.data;
  const { id, levelId } = request;
  setRenderStyle(request.style);
  try {
    const level = GAME_CONTENT.levels.get(levelId);
    if (!level) throw new Error(`There is no level "${levelId}".`);
    if ('kind' in request) {
      if (request.kind === 'objects') {
        const objects = buildChunkObjects({ level, content: GAME_CONTENT, region: request.region, decals: decalsForLevel(level), held: request.held }, shelf);
        const { packed, transfer } = packObjects(objects);
        scope.postMessage({ id, objects: packed }, transfer);
      } else if (request.kind === 'raster') {
        const raster = rasterizeScene(level.scene);
        scope.postMessage({ id, raster }, rasterTransfer(raster));
      } else if (request.kind === 'far') {
        const far = runPlan(planFarBuild(farLevelOf(level), rasterizeScene(level.scene), request.cell));
        scope.postMessage({ id, far }, farBuildTransfer(far));
      } else {
        scope.postMessage({ id, landmarks: runPlan(planLandmarks(level, GAME_CONTENT, level.scene)) }, []);
      }
      return;
    }
    const plan = planChunkStructure(ownedLayoutOf(level, level.scene), decalsForLevel(level), request.region);
    for (const step of plan.steps) step();
    const { packed, transfer } = packStructure(plan.result());
    scope.postMessage({ id, structure: packed }, transfer);
  } catch (error) {
    scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) }, []);
  }
};

scope.postMessage({ ready: true }, []);
