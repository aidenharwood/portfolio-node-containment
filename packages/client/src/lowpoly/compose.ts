import type { AppearanceDefinition, GearDefinition, KitDefinition, KitSlot } from './config.ts';
import { faceCountOf, recolour, vertexCountOf, type ModelData } from './model.ts';

const MAX_VERTICES = 0xffff;

export function mergeModels(models: readonly ModelData[]): ModelData {
  const vertices = models.reduce((sum, model) => sum + vertexCountOf(model), 0);
  if (vertices > MAX_VERTICES) throw new RangeError(`a merged model holds at most ${MAX_VERTICES} vertices, not ${vertices}`);
  const faces = models.reduce((sum, model) => sum + faceCountOf(model), 0);
  const mappings = models.reduce((sum, model) => sum + model.mapP.length, 0);
  const merged: ModelData = {
    x: new Int16Array(vertices),
    y: new Int16Array(vertices),
    z: new Int16Array(vertices),
    group: new Uint8Array(vertices),
    a: new Uint16Array(faces),
    b: new Uint16Array(faces),
    c: new Uint16Array(faces),
    colour: new Uint16Array(faces),
    flags: new Uint8Array(faces),
    priority: new Uint8Array(faces),
    opacity: new Uint8Array(faces),
    texture: new Int16Array(faces),
    mapping: new Int16Array(faces),
    mapP: new Uint16Array(mappings),
    mapM: new Uint16Array(mappings),
    mapN: new Uint16Array(mappings),
  };
  let vertexBase = 0;
  let faceBase = 0;
  let mappingBase = 0;
  for (const model of models) {
    merged.x.set(model.x, vertexBase);
    merged.y.set(model.y, vertexBase);
    merged.z.set(model.z, vertexBase);
    merged.group.set(model.group, vertexBase);
    merged.colour.set(model.colour, faceBase);
    merged.flags.set(model.flags, faceBase);
    merged.priority.set(model.priority, faceBase);
    merged.opacity.set(model.opacity, faceBase);
    merged.texture.set(model.texture, faceBase);
    for (let face = 0; face < faceCountOf(model); face++) {
      merged.a[faceBase + face] = model.a[face]! + vertexBase;
      merged.b[faceBase + face] = model.b[face]! + vertexBase;
      merged.c[faceBase + face] = model.c[face]! + vertexBase;
      const mapping = model.mapping[face]!;
      merged.mapping[faceBase + face] = mapping >= 0 ? mapping + mappingBase : mapping;
    }
    for (let entry = 0; entry < model.mapP.length; entry++) {
      merged.mapP[mappingBase + entry] = model.mapP[entry]! + vertexBase;
      merged.mapM[mappingBase + entry] = model.mapM[entry]! + vertexBase;
      merged.mapN[mappingBase + entry] = model.mapN[entry]! + vertexBase;
    }
    vertexBase += vertexCountOf(model);
    faceBase += faceCountOf(model);
    mappingBase += model.mapP.length;
  }
  return merged;
}

export interface Wardrobe {
  readonly models: ReadonlyMap<number, { readonly model: ModelData }>;
  readonly kits: ReadonlyMap<number, KitDefinition>;
  readonly gear: ReadonlyMap<number, GearDefinition>;
}

export interface Outfit {
  readonly hidden: ReadonlySet<KitSlot>;
  readonly kits: readonly KitDefinition[];
  readonly gear: readonly GearDefinition[];
}

export function outfitOf(wardrobe: Wardrobe, appearance: AppearanceDefinition): Outfit {
  const gear = appearance.gear.map((id) => wardrobe.gear.get(id)).filter((piece): piece is GearDefinition => piece !== undefined);
  const hidden = new Set(gear.flatMap((piece) => piece.hides));
  const kits = appearance.kits.map((id) => wardrobe.kits.get(id)).filter((kit): kit is KitDefinition => kit !== undefined && !hidden.has(kit.slot));
  return { hidden, kits, gear };
}

export function composeAppearance(wardrobe: Wardrobe, appearance: AppearanceDefinition): ModelData {
  const outfit = outfitOf(wardrobe, appearance);
  const parts: ModelData[] = [];
  for (const kit of outfit.kits) {
    const model = wardrobe.models.get(kit.model)?.model;
    if (model) parts.push(model);
  }
  for (const piece of outfit.gear) {
    const model = wardrobe.models.get(appearance.female ? (piece.femaleModel ?? piece.model) : piece.model)?.model;
    if (model) parts.push(recolour(model, new Map(piece.recolour ?? [])));
  }
  return recolour(mergeModels(parts), new Map(appearance.colours));
}
