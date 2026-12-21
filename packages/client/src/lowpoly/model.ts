export const UNITS_PER_TILE = 128;
export const FACE_FLAT = 1;
export const FACE_GLOW = 2;
export const NO_TEXTURE = -1;
export const OWN_MAPPING = -1;
export const OPAQUE = 255;
export const PRIORITY_LEVELS = 16;

export interface ModelData {
  readonly x: Int16Array;
  readonly y: Int16Array;
  readonly z: Int16Array;
  readonly group: Uint8Array;
  readonly a: Uint16Array;
  readonly b: Uint16Array;
  readonly c: Uint16Array;
  readonly colour: Uint16Array;
  readonly flags: Uint8Array;
  readonly priority: Uint8Array;
  readonly opacity: Uint8Array;
  readonly texture: Int16Array;
  readonly mapping: Int16Array;
  readonly mapP: Uint16Array;
  readonly mapM: Uint16Array;
  readonly mapN: Uint16Array;
}

export const vertexCountOf = (model: ModelData): number => model.x.length;
export const faceCountOf = (model: ModelData): number => model.a.length;

export function recolour(model: ModelData, swaps: ReadonlyMap<number, number>): ModelData {
  if (swaps.size === 0) return model;
  return { ...model, colour: model.colour.map((value) => swaps.get(value) ?? value) };
}

export function retexture(model: ModelData, swaps: ReadonlyMap<number, number>): ModelData {
  if (swaps.size === 0) return model;
  return { ...model, texture: model.texture.map((value) => swaps.get(value) ?? value) };
}

export function coloursOf(model: ModelData): readonly number[] {
  return [...new Set(model.colour)].sort((left, right) => left - right);
}
