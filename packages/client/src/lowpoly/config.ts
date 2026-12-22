import { EQUIPMENT_SLOTS, type EquipmentSlot } from '@containment/shared';
import { ByteReader, ByteWriter } from '../cache/bytes.ts';
import { UNITS_PER_TILE } from './model.ts';

export const CONFIG_GROUNDS = 0;
export const CONFIG_OVERLAYS = 1;
export const CONFIG_OBJECTS = 2;
export const CONFIG_KITS = 3;
export const CONFIG_GEAR = 4;
export const CONFIG_APPEARANCES = 5;

export const KIT_SLOTS = ['head', 'hair', 'jaw', 'torso', 'arms', 'hands', 'legs', 'feet'] as const;

export type KitSlot = (typeof KIT_SLOTS)[number];

export type ColourSwaps = readonly (readonly [number, number])[];

export interface SurfaceDefinition {
  readonly id: number;
  readonly name: string;
  readonly colour: number;
  readonly texture: number;
}

export interface ObjectLight {
  readonly colour: number;
  readonly intensity: number;
  readonly radius: number;
  readonly offset: readonly [number, number, number];
  readonly flicker?: boolean;
}

export interface ObjectDefinition {
  readonly id: number;
  readonly name: string;
  readonly model?: number;
  readonly appearance?: number;
  readonly recolour?: ColourSwaps;
  readonly retexture?: ColourSwaps;
  readonly scale?: number;
  readonly lights?: readonly ObjectLight[];
}

export interface KitDefinition {
  readonly id: number;
  readonly name: string;
  readonly slot: KitSlot;
  readonly model: number;
}

export interface GearDefinition {
  readonly id: number;
  readonly name: string;
  readonly slot: EquipmentSlot;
  readonly model: number;
  readonly femaleModel?: number;
  readonly hides: readonly KitSlot[];
  readonly recolour?: ColourSwaps;
}

export interface AppearanceDefinition {
  readonly id: number;
  readonly name: string;
  readonly female: boolean;
  readonly kits: readonly number[];
  readonly colours: ColourSwaps;
  readonly gear: readonly number[];
  readonly idle: number;
  readonly walk: number;
}

const SCALE_STEPS = 128;
const INTENSITY_STEPS = 100;
const RADIUS_STEPS = 16;

function writeName(writer: ByteWriter, name: string): void {
  const bytes = new TextEncoder().encode(name);
  writer.varint(bytes.length);
  writer.append(bytes);
}

const readName = (reader: ByteReader): string => new TextDecoder().decode(reader.take(reader.varint()));

function finished<T>(reader: ByteReader, value: T): T {
  if (reader.remaining !== 0) throw new Error(`config has ${reader.remaining} unread bytes`);
  return value;
}

export function encodeSurfaces(surfaces: readonly SurfaceDefinition[]): Uint8Array {
  const writer = new ByteWriter();
  writer.varint(surfaces.length);
  for (const surface of surfaces) {
    writer.varint(surface.id);
    writeName(writer, surface.name);
    writer.u16(surface.colour);
    writer.varint(surface.texture + 1);
  }
  return writer.finish();
}

export function decodeSurfaces(bytes: Uint8Array): SurfaceDefinition[] {
  const reader = new ByteReader(bytes);
  const surfaces = Array.from({ length: reader.varint() }, (): SurfaceDefinition => ({ id: reader.varint(), name: readName(reader), colour: reader.u16(), texture: reader.varint() - 1 }));
  return finished(reader, surfaces);
}

const OBJECT_RECOLOUR = 1;
const OBJECT_RETEXTURE = 2;
const OBJECT_SCALE = 4;
const OBJECT_LIGHTS = 8;
const OBJECT_APPEARANCE = 16;

function writePairs(writer: ByteWriter, pairs: ColourSwaps, wide: boolean): void {
  writer.byte(pairs.length);
  for (const [from, to] of pairs) {
    if (wide) {
      writer.u16(from);
      writer.u16(to);
    } else {
      writer.varint(from + 1);
      writer.varint(to + 1);
    }
  }
}

function readPairs(reader: ByteReader, wide: boolean): [number, number][] {
  return Array.from({ length: reader.byte() }, (): [number, number] => (wide ? [reader.u16(), reader.u16()] : [reader.varint() - 1, reader.varint() - 1]));
}

function writeLight(writer: ByteWriter, light: ObjectLight): void {
  writer.u32(light.colour);
  writer.varint(Math.round(light.intensity * INTENSITY_STEPS));
  writer.varint(Math.round(light.radius * RADIUS_STEPS));
  for (const axis of light.offset) writer.signed(Math.round(axis * UNITS_PER_TILE));
  writer.byte(light.flicker ? 1 : 0);
}

function readLight(reader: ByteReader): ObjectLight {
  const light = { colour: reader.u32(), intensity: reader.varint() / INTENSITY_STEPS, radius: reader.varint() / RADIUS_STEPS };
  const offset = [reader.signed() / UNITS_PER_TILE, reader.signed() / UNITS_PER_TILE, reader.signed() / UNITS_PER_TILE] as const;
  return { ...light, offset, ...(reader.byte() === 1 ? { flicker: true } : {}) };
}

export function encodeObjects(objects: readonly ObjectDefinition[]): Uint8Array {
  const writer = new ByteWriter();
  writer.varint(objects.length);
  for (const object of objects) {
    writer.varint(object.id);
    writeName(writer, object.name);
    writer.varint((object.model ?? -1) + 1);
    const flags = (object.recolour?.length ? OBJECT_RECOLOUR : 0) | (object.retexture?.length ? OBJECT_RETEXTURE : 0) | (object.scale !== undefined && object.scale !== 1 ? OBJECT_SCALE : 0) | (object.lights?.length ? OBJECT_LIGHTS : 0) | (object.appearance !== undefined ? OBJECT_APPEARANCE : 0);
    writer.byte(flags);
    if (flags & OBJECT_RECOLOUR) writePairs(writer, object.recolour!, true);
    if (flags & OBJECT_RETEXTURE) writePairs(writer, object.retexture!, false);
    if (flags & OBJECT_SCALE) writer.varint(Math.round(object.scale! * SCALE_STEPS));
    if (flags & OBJECT_LIGHTS) {
      writer.byte(object.lights!.length);
      for (const light of object.lights!) writeLight(writer, light);
    }
    if (flags & OBJECT_APPEARANCE) writer.varint(object.appearance!);
  }
  return writer.finish();
}

export function decodeObjects(bytes: Uint8Array): ObjectDefinition[] {
  const reader = new ByteReader(bytes);
  const objects = Array.from({ length: reader.varint() }, (): ObjectDefinition => {
    const id = reader.varint();
    const name = readName(reader);
    const model = reader.varint() - 1;
    const flags = reader.byte();
    const recolour = flags & OBJECT_RECOLOUR ? readPairs(reader, true) : undefined;
    const retexture = flags & OBJECT_RETEXTURE ? readPairs(reader, false) : undefined;
    const scale = flags & OBJECT_SCALE ? reader.varint() / SCALE_STEPS : undefined;
    const lights = flags & OBJECT_LIGHTS ? Array.from({ length: reader.byte() }, () => readLight(reader)) : undefined;
    const appearance = flags & OBJECT_APPEARANCE ? reader.varint() : undefined;
    return { id, name, ...(model >= 0 ? { model } : {}), ...(appearance !== undefined ? { appearance } : {}), ...(recolour ? { recolour } : {}), ...(retexture ? { retexture } : {}), ...(scale !== undefined ? { scale } : {}), ...(lights ? { lights } : {}) };
  });
  return finished(reader, objects);
}

const maskOf = <T extends string>(values: readonly T[], all: readonly T[]): number => values.reduce((mask, value) => mask | (1 << all.indexOf(value)), 0);
const fromMask = <T extends string>(mask: number, all: readonly T[]): T[] => all.filter((_, index) => (mask >> index) & 1);

function slotIndex<T extends string>(value: T, all: readonly T[]): number {
  const index = all.indexOf(value);
  if (index < 0) throw new Error(`unknown slot ${value}`);
  return index;
}

function slotAt<T extends string>(index: number, all: readonly T[]): T {
  const value = all[index];
  if (value === undefined) throw new Error(`unknown slot index ${index}`);
  return value;
}

function writeIds(writer: ByteWriter, ids: readonly number[]): void {
  writer.varint(ids.length);
  for (const id of ids) writer.varint(id);
}

const readIds = (reader: ByteReader): number[] => Array.from({ length: reader.varint() }, () => reader.varint());

export function encodeKits(kits: readonly KitDefinition[]): Uint8Array {
  const writer = new ByteWriter();
  writer.varint(kits.length);
  for (const kit of kits) {
    writer.varint(kit.id);
    writeName(writer, kit.name);
    writer.byte(slotIndex(kit.slot, KIT_SLOTS));
    writer.varint(kit.model);
  }
  return writer.finish();
}

export function decodeKits(bytes: Uint8Array): KitDefinition[] {
  const reader = new ByteReader(bytes);
  const kits = Array.from({ length: reader.varint() }, (): KitDefinition => ({ id: reader.varint(), name: readName(reader), slot: slotAt(reader.byte(), KIT_SLOTS), model: reader.varint() }));
  return finished(reader, kits);
}

export function encodeGear(gear: readonly GearDefinition[]): Uint8Array {
  const writer = new ByteWriter();
  writer.varint(gear.length);
  for (const piece of gear) {
    writer.varint(piece.id);
    writeName(writer, piece.name);
    writer.byte(slotIndex(piece.slot, EQUIPMENT_SLOTS));
    writer.varint(piece.model);
    writer.varint((piece.femaleModel ?? -1) + 1);
    writer.byte(maskOf(piece.hides, KIT_SLOTS));
    writePairs(writer, piece.recolour ?? [], true);
  }
  return writer.finish();
}

export function decodeGear(bytes: Uint8Array): GearDefinition[] {
  const reader = new ByteReader(bytes);
  const gear = Array.from({ length: reader.varint() }, (): GearDefinition => {
    const id = reader.varint();
    const name = readName(reader);
    const slot = slotAt(reader.byte(), EQUIPMENT_SLOTS);
    const model = reader.varint();
    const femaleModel = reader.varint() - 1;
    const hides = fromMask(reader.byte(), KIT_SLOTS);
    const recolour = readPairs(reader, true);
    return { id, name, slot, model, ...(femaleModel >= 0 ? { femaleModel } : {}), hides, ...(recolour.length ? { recolour } : {}) };
  });
  return finished(reader, gear);
}

export function encodeAppearances(appearances: readonly AppearanceDefinition[]): Uint8Array {
  const writer = new ByteWriter();
  writer.varint(appearances.length);
  for (const appearance of appearances) {
    writer.varint(appearance.id);
    writeName(writer, appearance.name);
    writer.byte(appearance.female ? 1 : 0);
    writeIds(writer, appearance.kits);
    writePairs(writer, appearance.colours, true);
    writeIds(writer, appearance.gear);
    writer.varint(appearance.idle);
    writer.varint(appearance.walk);
  }
  return writer.finish();
}

export function decodeAppearances(bytes: Uint8Array): AppearanceDefinition[] {
  const reader = new ByteReader(bytes);
  const appearances = Array.from({ length: reader.varint() }, (): AppearanceDefinition => ({
    id: reader.varint(),
    name: readName(reader),
    female: reader.byte() === 1,
    kits: readIds(reader),
    colours: readPairs(reader, true),
    gear: readIds(reader),
    idle: reader.varint(),
    walk: reader.varint(),
  }));
  return finished(reader, appearances);
}

