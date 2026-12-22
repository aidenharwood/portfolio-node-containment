import { decodeAnimation, decodeSkeleton, encodeAnimation, encodeSkeleton, type Animation, type Skeleton } from './animation.ts';
import { GEAR_DEFINITIONS, GEAR_MODELS } from './armour.ts';
import { KIT_DEFINITIONS, KIT_MODEL_BASE, KIT_SAMPLES } from './body.ts';
import { APPEARANCES } from './cast.ts';
import { composeAppearance } from './compose.ts';
import {
  CONFIG_APPEARANCES,
  CONFIG_GEAR,
  CONFIG_GROUNDS,
  CONFIG_KITS,
  CONFIG_OBJECTS,
  CONFIG_OVERLAYS,
  decodeAppearances,
  decodeGear,
  decodeKits,
  decodeObjects,
  decodeSurfaces,
  encodeAppearances,
  encodeGear,
  encodeKits,
  encodeObjects,
  encodeSurfaces,
  type AppearanceDefinition,
  type GearDefinition,
  type KitDefinition,
  type ObjectDefinition,
  type SurfaceDefinition,
} from './config.ts';
import { decodeModel, encodeModel } from './codec.ts';
import { recolour, retexture, type ModelData } from './model.ts';
import { INDEX_ANIMATIONS, INDEX_CONFIG, INDEX_MODELS, INDEX_SKELETONS, INDEX_TERRAIN, INDEX_TEXTURES, Pack, PackWriter } from './pack.ts';
import { armouryTerrain, bayTerrain, characterTerrain, lineupTerrain, streetTerrain } from './places.ts';
import { SAMPLE_GROUNDS, SAMPLE_MODELS, SAMPLE_OBJECTS, SAMPLE_OVERLAYS } from './samples.ts';
import { SURFACES } from './surfaces.ts';
import { HUMANOID, SKELETON_HUMANOID } from './figure.ts';
import { ANIMATION_SAMPLES } from './stance.ts';
import { GARMENT_DEFINITIONS, GARMENT_MODELS } from './streetwear.ts';
import { decodeTerrain, encodeTerrain, type TerrainSquare } from './terrain.ts';
import { decodeTexture, encodeTexture, type TextureDefinition } from './textures.ts';

export const TERRAIN_STREET = 0;
export const TERRAIN_LINEUP = 1;
export const TERRAIN_CHARACTERS = 2;
export const TERRAIN_BAY = 3;
export const TERRAIN_ARMOURY = 4;

export interface LoadedModel {
  readonly id: number;
  readonly model: ModelData;
  readonly bytes: number;
}

export interface LoadedContent {
  readonly pack: Pack;
  readonly textures: readonly TextureDefinition[];
  readonly models: ReadonlyMap<number, LoadedModel>;
  readonly grounds: ReadonlyMap<number, SurfaceDefinition>;
  readonly overlays: ReadonlyMap<number, SurfaceDefinition>;
  readonly objects: ReadonlyMap<number, ObjectDefinition>;
  readonly kits: ReadonlyMap<number, KitDefinition>;
  readonly gear: ReadonlyMap<number, GearDefinition>;
  readonly appearances: ReadonlyMap<number, AppearanceDefinition>;
  readonly terrains: ReadonlyMap<number, TerrainSquare>;
  readonly skeletons: ReadonlyMap<number, Skeleton>;
  readonly animations: ReadonlyMap<number, Animation>;
}

export function packSamples(): Promise<Uint8Array> {
  const writer = new PackWriter();
  for (const texture of SURFACES) writer.add(INDEX_TEXTURES, texture.id, texture.name, encodeTexture(texture));
  for (const sample of SAMPLE_MODELS) writer.add(INDEX_MODELS, sample.id, sample.name, encodeModel(sample.build()));
  for (const sample of KIT_SAMPLES) writer.add(INDEX_MODELS, KIT_MODEL_BASE + sample.id, `kit ${sample.name}`, encodeModel(sample.build()));
  for (const sample of [...GEAR_MODELS, ...GARMENT_MODELS]) writer.add(INDEX_MODELS, sample.id, `gear ${sample.name}`, encodeModel(sample.build()));
  writer.add(INDEX_CONFIG, CONFIG_GROUNDS, 'grounds', encodeSurfaces(SAMPLE_GROUNDS));
  writer.add(INDEX_CONFIG, CONFIG_OVERLAYS, 'overlays', encodeSurfaces(SAMPLE_OVERLAYS));
  writer.add(INDEX_CONFIG, CONFIG_OBJECTS, 'objects', encodeObjects(SAMPLE_OBJECTS));
  writer.add(INDEX_CONFIG, CONFIG_KITS, 'kits', encodeKits(KIT_DEFINITIONS));
  writer.add(INDEX_CONFIG, CONFIG_GEAR, 'gear', encodeGear([...GEAR_DEFINITIONS, ...GARMENT_DEFINITIONS]));
  writer.add(INDEX_CONFIG, CONFIG_APPEARANCES, 'appearances', encodeAppearances(APPEARANCES));
  writer.add(INDEX_TERRAIN, TERRAIN_STREET, 'street', encodeTerrain(streetTerrain()));
  writer.add(INDEX_TERRAIN, TERRAIN_LINEUP, 'lineup', encodeTerrain(lineupTerrain()));
  writer.add(INDEX_TERRAIN, TERRAIN_CHARACTERS, 'characters', encodeTerrain(characterTerrain()));
  writer.add(INDEX_TERRAIN, TERRAIN_BAY, 'bay', encodeTerrain(bayTerrain()));
  writer.add(INDEX_TERRAIN, TERRAIN_ARMOURY, 'armoury', encodeTerrain(armouryTerrain()));
  writer.add(INDEX_SKELETONS, SKELETON_HUMANOID, 'humanoid', encodeSkeleton(HUMANOID));
  for (const animation of ANIMATION_SAMPLES) writer.add(INDEX_ANIMATIONS, animation.id, animation.name, encodeAnimation(animation.build()));
  return writer.build();
}

const byId = <T extends { readonly id: number }>(entries: readonly T[]): Map<number, T> => new Map(entries.map((entry) => [entry.id, entry]));

export async function loadPack(bytes: Uint8Array): Promise<LoadedContent> {
  const pack = new Pack(bytes);
  const groups = (kind: number) => pack.indices.get(kind)?.groups ?? [];
  const textures = await Promise.all(groups(INDEX_TEXTURES).map(async (group) => decodeTexture(await pack.read(INDEX_TEXTURES, group.id))));
  const models = await Promise.all(groups(INDEX_MODELS).map(async (group): Promise<LoadedModel> => ({ id: group.id, model: decodeModel(await pack.read(INDEX_MODELS, group.id)), bytes: group.size })));
  const terrains = await Promise.all(groups(INDEX_TERRAIN).map(async (group) => [group.id, decodeTerrain(await pack.read(INDEX_TERRAIN, group.id))] as const));
  const skeletons = await Promise.all(groups(INDEX_SKELETONS).map(async (group) => [group.id, decodeSkeleton(await pack.read(INDEX_SKELETONS, group.id))] as const));
  const animations = await Promise.all(groups(INDEX_ANIMATIONS).map(async (group) => [group.id, decodeAnimation(await pack.read(INDEX_ANIMATIONS, group.id))] as const));
  const config = async (id: number) => (pack.entry(INDEX_CONFIG, id) ? pack.read(INDEX_CONFIG, id) : new Uint8Array([0]));
  return {
    pack,
    textures,
    models: byId(models),
    grounds: byId(decodeSurfaces(await config(CONFIG_GROUNDS))),
    overlays: byId(decodeSurfaces(await config(CONFIG_OVERLAYS))),
    objects: byId(decodeObjects(await config(CONFIG_OBJECTS))),
    kits: byId(decodeKits(await config(CONFIG_KITS))),
    gear: byId(decodeGear(await config(CONFIG_GEAR))),
    appearances: byId(decodeAppearances(await config(CONFIG_APPEARANCES))),
    terrains: new Map(terrains),
    skeletons: new Map(skeletons),
    animations: new Map(animations),
  };
}

export function objectModel(content: LoadedContent, object: ObjectDefinition): ModelData | null {
  const appearance = object.appearance !== undefined ? content.appearances.get(object.appearance) : undefined;
  const source = appearance ? composeAppearance(content, appearance) : object.model !== undefined ? content.models.get(object.model)?.model : undefined;
  if (!source) return null;
  return retexture(recolour(source, new Map(object.recolour ?? [])), new Map(object.retexture ?? []));
}
