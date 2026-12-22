import { ByteReader, ByteWriter, packCrumbs, packNibbles, readRuns, unpackCrumbs, unpackNibbles, writeRuns } from '../cache/bytes.ts';
import { NO_TEXTURE, OPAQUE, OWN_MAPPING, faceCountOf, vertexCountOf, type ModelData } from './model.ts';

const MAGIC = [0x4c, 0x50] as const;
const VERSION = 1;

const HAS_GROUPS = 1;
const HAS_FLAGS = 2;
const HAS_PRIORITY = 4;
const HAS_OPACITY = 8;
const HAS_TEXTURES = 16;

const NEW = 0;
const FAN = 1;
const STRIP = 2;
const TURN = 3;

const uniform = (values: ArrayLike<number>): boolean => {
  for (let index = 1; index < values.length; index++) if (values[index] !== values[0]) return false;
  return true;
};

function stripOp(previous: readonly [number, number, number] | null, a: number, b: number): number {
  if (!previous) return NEW;
  const [pa, pb, pc] = previous;
  if (a === pa && b === pc) return FAN;
  if (a === pc && b === pb) return STRIP;
  if (a === pb && b === pa) return TURN;
  return NEW;
}

export function encodeModel(model: ModelData): Uint8Array {
  const vertices = vertexCountOf(model);
  const faces = faceCountOf(model);
  const mappings = model.mapP.length;
  const textured = model.texture.some((value) => value !== NO_TEXTURE);
  const flags = (uniform(model.group) ? 0 : HAS_GROUPS) | (uniform(model.flags) ? 0 : HAS_FLAGS) | (uniform(model.priority) ? 0 : HAS_PRIORITY) | (uniform(model.opacity) ? 0 : HAS_OPACITY) | (textured ? HAS_TEXTURES : 0);
  const writer = new ByteWriter();
  writer.byte(MAGIC[0]);
  writer.byte(MAGIC[1]);
  writer.byte(VERSION);
  writer.byte(flags);
  writer.varint(vertices);
  writer.varint(faces);
  writer.varint(textured ? mappings : 0);
  writer.byte(model.group[0] ?? 0);
  writer.byte(model.flags[0] ?? 0);
  writer.byte(model.priority[0] ?? 0);
  writer.byte(model.opacity[0] ?? OPAQUE);

  const axes = new Uint8Array(vertices);
  const deltas = new ByteWriter();
  let lastX = 0;
  let lastY = 0;
  let lastZ = 0;
  for (let index = 0; index < vertices; index++) {
    const dx = model.x[index]! - lastX;
    const dy = model.y[index]! - lastY;
    const dz = model.z[index]! - lastZ;
    axes[index] = (dx !== 0 ? 1 : 0) | (dy !== 0 ? 2 : 0) | (dz !== 0 ? 4 : 0);
    if (dx !== 0) deltas.signed(dx);
    if (dy !== 0) deltas.signed(dy);
    if (dz !== 0) deltas.signed(dz);
    lastX = model.x[index]!;
    lastY = model.y[index]!;
    lastZ = model.z[index]!;
  }
  writer.append(packNibbles(axes));
  writer.append(deltas.finish());
  if (flags & HAS_GROUPS) writeRuns(writer, model.group);

  const ops = new Uint8Array(faces);
  const indices = new ByteWriter();
  let previous: readonly [number, number, number] | null = null;
  let last = 0;
  for (let face = 0; face < faces; face++) {
    const a = model.a[face]!;
    const b = model.b[face]!;
    const c = model.c[face]!;
    const op = stripOp(previous, a, b);
    ops[face] = op;
    if (op === NEW) {
      indices.signed(a - last);
      indices.signed(b - a);
      indices.signed(c - b);
    } else {
      indices.signed(c - last);
    }
    last = c;
    previous = [a, b, c];
  }
  writer.append(packCrumbs(ops));
  writer.append(indices.finish());

  const palette = [...new Set(model.colour)];
  const slot = new Map(palette.map((colour, index) => [colour, index]));
  writer.varint(palette.length);
  for (const colour of palette) writer.u16(colour);
  const slots = Array.from(model.colour, (colour) => slot.get(colour)!);
  if (palette.length > 256) for (const value of slots) writer.u16(value);
  else if (palette.length > 16) for (const value of slots) writer.byte(value);
  else if (palette.length > 1) writer.append(packNibbles(slots));

  if (flags & HAS_FLAGS) writer.append(model.flags);
  if (flags & HAS_PRIORITY) writer.append(packNibbles(model.priority));
  if (flags & HAS_OPACITY) writer.append(model.opacity);
  if (flags & HAS_TEXTURES) {
    writeRuns(writer, Array.from(model.texture, (value) => value + 1));
    writeRuns(writer, Array.from(model.mapping, (value) => value + 1));
    for (let index = 0; index < mappings; index++) {
      writer.varint(model.mapP[index]!);
      writer.signed(model.mapM[index]! - model.mapP[index]!);
      writer.signed(model.mapN[index]! - model.mapP[index]!);
    }
  }
  return writer.finish();
}

export function decodeModel(bytes: Uint8Array): ModelData {
  const reader = new ByteReader(bytes);
  if (reader.byte() !== MAGIC[0] || reader.byte() !== MAGIC[1]) throw new Error('not a low-poly model');
  const version = reader.byte();
  if (version !== VERSION) throw new Error(`unsupported model version ${version}`);
  const flags = reader.byte();
  const vertices = reader.varint();
  const faces = reader.varint();
  const mappings = reader.varint();
  const groupDefault = reader.byte();
  const flagDefault = reader.byte();
  const priorityDefault = reader.byte();
  const opacityDefault = reader.byte();

  const x = new Int16Array(vertices);
  const y = new Int16Array(vertices);
  const z = new Int16Array(vertices);
  const axes = unpackNibbles(reader.take(Math.ceil(vertices / 2)), vertices);
  let lastX = 0;
  let lastY = 0;
  let lastZ = 0;
  for (let index = 0; index < vertices; index++) {
    const mask = axes[index]!;
    if (mask & 1) lastX += reader.signed();
    if (mask & 2) lastY += reader.signed();
    if (mask & 4) lastZ += reader.signed();
    x[index] = lastX;
    y[index] = lastY;
    z[index] = lastZ;
  }
  const group = new Uint8Array(vertices).fill(groupDefault);
  if (flags & HAS_GROUPS) readRuns(reader, group);

  const a = new Uint16Array(faces);
  const b = new Uint16Array(faces);
  const c = new Uint16Array(faces);
  const ops = unpackCrumbs(reader.take(Math.ceil(faces / 4)), faces);
  let last = 0;
  for (let face = 0; face < faces; face++) {
    const op = ops[face]!;
    let first: number;
    let second: number;
    if (op === NEW) {
      first = last + reader.signed();
      second = first + reader.signed();
      last = second + reader.signed();
    } else {
      const pa = a[face - 1]!;
      const pb = b[face - 1]!;
      const pc = c[face - 1]!;
      first = op === FAN ? pa : op === STRIP ? pc : pb;
      second = op === FAN ? pc : op === STRIP ? pb : pa;
      last += reader.signed();
    }
    a[face] = first;
    b[face] = second;
    c[face] = last;
  }

  const paletteSize = reader.varint();
  const palette = Array.from({ length: paletteSize }, () => reader.u16());
  const colour = new Uint16Array(faces);
  if (paletteSize > 256) for (let face = 0; face < faces; face++) colour[face] = palette[reader.u16()]!;
  else if (paletteSize > 16) for (let face = 0; face < faces; face++) colour[face] = palette[reader.byte()]!;
  else if (paletteSize > 1) unpackNibbles(reader.take(Math.ceil(faces / 2)), faces).forEach((value, face) => (colour[face] = palette[value]!));
  else colour.fill(palette[0] ?? 0);

  const faceFlags = flags & HAS_FLAGS ? reader.take(faces).slice() : new Uint8Array(faces).fill(flagDefault);
  const priority = flags & HAS_PRIORITY ? unpackNibbles(reader.take(Math.ceil(faces / 2)), faces) : new Uint8Array(faces).fill(priorityDefault);
  const opacity = flags & HAS_OPACITY ? reader.take(faces).slice() : new Uint8Array(faces).fill(opacityDefault);
  const texture = new Int16Array(faces).fill(NO_TEXTURE);
  const mapping = new Int16Array(faces).fill(OWN_MAPPING);
  const mapP = new Uint16Array(mappings);
  const mapM = new Uint16Array(mappings);
  const mapN = new Uint16Array(mappings);
  if (flags & HAS_TEXTURES) {
    const shiftedTexture = new Int32Array(faces);
    const shiftedMapping = new Int32Array(faces);
    readRuns(reader, shiftedTexture);
    readRuns(reader, shiftedMapping);
    for (let face = 0; face < faces; face++) {
      texture[face] = shiftedTexture[face]! - 1;
      mapping[face] = shiftedMapping[face]! - 1;
    }
    for (let index = 0; index < mappings; index++) {
      mapP[index] = reader.varint();
      mapM[index] = mapP[index]! + reader.signed();
      mapN[index] = mapP[index]! + reader.signed();
    }
  }
  if (reader.remaining !== 0) throw new Error(`model has ${reader.remaining} unread bytes`);
  return { x, y, z, group, a, b, c, colour, flags: faceFlags, priority, opacity, texture, mapping, mapP, mapM, mapN };
}
