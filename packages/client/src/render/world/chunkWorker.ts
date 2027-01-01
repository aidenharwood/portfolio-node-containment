import { GAME_CONTENT } from '@containment/shared';
import { openCache } from '../../cache/library.ts';
import { decalsForLevel } from './floorDecals.ts';
import { ownedLayoutOf, packStructure, planChunkStructure } from './chunkStructure.ts';
import { buildChunkObjects, MeshShelf, packObjects } from './chunkObjects.ts';
import type { StructureReply, WorkerRequest } from './chunkMesher.ts';

const scope = self as unknown as { onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null; postMessage(message: StructureReply, transfer: Transferable[]): void };

const SHELVED_MODELS = 160;
const shelf = new MeshShelf(SHELVED_MODELS);

scope.onmessage = (event) => {
  const request = event.data;
  if ('cache' in request) {
    openCache(request.cache);
    return;
  }
  const { id, levelId } = request;
  try {
    const level = GAME_CONTENT.levels.get(levelId);
    if (!level) throw new Error(`There is no level "${levelId}".`);
    if ('held' in request) {
      const objects = buildChunkObjects({ level, content: GAME_CONTENT, region: request.region, decals: decalsForLevel(level), held: request.held, mergeBases: request.mergeBases }, shelf);
      const { packed, transfer } = packObjects(objects);
      scope.postMessage({ id, objects: packed }, transfer);
      return;
    }
    const plan = planChunkStructure(ownedLayoutOf(level, level.layout), decalsForLevel(level), request.region);
    for (const step of plan.steps) step();
    const { packed, transfer } = packStructure(plan.result());
    scope.postMessage({ id, structure: packed }, transfer);
  } catch (error) {
    scope.postMessage({ id, error: error instanceof Error ? error.message : String(error) }, []);
  }
};

scope.postMessage({ ready: true }, []);
