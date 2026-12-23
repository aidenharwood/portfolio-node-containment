import { shade } from './colour.ts';
import { FACE_GLOW, faceCountOf, NO_TEXTURE, OPAQUE, OWN_MAPPING, vertexCountOf, type ModelData } from './model.ts';

const MAX_VERTICES = 0xffff;
const EDGE_STRIDE = 0x10000;

function openVertices(model: ModelData): Uint8Array {
  const uses = new Map<number, number>();
  for (let face = 0; face < faceCountOf(model); face++) {
    const corners = [model.a[face]!, model.b[face]!, model.c[face]!] as const;
    corners.forEach((from, corner) => {
      const to = corners[(corner + 1) % 3]!;
      const edge = Math.min(from, to) * EDGE_STRIDE + Math.max(from, to);
      uses.set(edge, (uses.get(edge) ?? 0) + 1);
    });
  }
  const open = new Uint8Array(vertexCountOf(model));
  for (const [edge, count] of uses) {
    if (count !== 1) continue;
    open[Math.floor(edge / EDGE_STRIDE)] = 1;
    open[edge % EDGE_STRIDE] = 1;
  }
  return open;
}

function weldSeams(models: readonly ModelData[]): { readonly targets: readonly Uint32Array[]; readonly vertices: number } {
  const seams = new Map<string, number>();
  let vertices = 0;
  const targets = models.map((model) => {
    const open = openVertices(model);
    const target = new Uint32Array(vertexCountOf(model));
    const own: (readonly [string, number])[] = [];
    for (let vertex = 0; vertex < target.length; vertex++) {
      const place = open[vertex] ? `${model.x[vertex]},${model.y[vertex]},${model.z[vertex]}` : null;
      const shared = place === null ? undefined : seams.get(place);
      target[vertex] = shared ?? vertices++;
      if (place !== null && shared === undefined) own.push([place, target[vertex]!]);
    }
    for (const [place, vertex] of own) if (!seams.has(place)) seams.set(place, vertex);
    return target;
  });
  return { targets, vertices };
}

export function mergeModels(models: readonly ModelData[]): ModelData {
  const { targets, vertices } = weldSeams(models);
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
  const written = new Uint8Array(vertices);
  let faceBase = 0;
  let mappingBase = 0;
  models.forEach((model, index) => {
    const target = targets[index]!;
    target.forEach((vertex, from) => {
      if (written[vertex]) return;
      written[vertex] = 1;
      merged.x[vertex] = model.x[from]!;
      merged.y[vertex] = model.y[from]!;
      merged.z[vertex] = model.z[from]!;
      merged.group[vertex] = model.group[from]!;
    });
    merged.colour.set(model.colour, faceBase);
    merged.flags.set(model.flags, faceBase);
    merged.priority.set(model.priority, faceBase);
    merged.opacity.set(model.opacity, faceBase);
    merged.texture.set(model.texture, faceBase);
    for (let face = 0; face < faceCountOf(model); face++) {
      merged.a[faceBase + face] = target[model.a[face]!]!;
      merged.b[faceBase + face] = target[model.b[face]!]!;
      merged.c[faceBase + face] = target[model.c[face]!]!;
      const mapping = model.mapping[face]!;
      merged.mapping[faceBase + face] = mapping >= 0 ? mapping + mappingBase : mapping;
    }
    for (let entry = 0; entry < model.mapP.length; entry++) {
      merged.mapP[mappingBase + entry] = target[model.mapP[entry]!]!;
      merged.mapM[mappingBase + entry] = target[model.mapM[entry]!]!;
      merged.mapN[mappingBase + entry] = target[model.mapN[entry]!]!;
    }
    faceBase += faceCountOf(model);
    mappingBase += model.mapP.length;
  });
  return merged;
}

const INSIDE_SHADE = -0.1;
const joined = <Lane extends Int16Array | Uint16Array | Uint8Array>(lane: Lane, extra: ArrayLike<number>): Lane => {
  const whole = new (lane.constructor as new (length: number) => Lane)(lane.length + extra.length);
  whole.set(lane);
  whole.set(extra, lane.length);
  return whole;
};

function openShells(model: ModelData): (face: number) => boolean {
  const places = new Map<string, number>();
  const at = Array.from(model.x, (x, vertex) => {
    const key = `${x},${model.y[vertex]},${model.z[vertex]}`;
    if (!places.has(key)) places.set(key, places.size);
    return places.get(key)!;
  });
  const parents = Array.from(places.values());
  const rootOf = (place: number): number => {
    while (parents[place] !== place) place = parents[place] = parents[parents[place]!]!;
    return place;
  };
  const edges = new Map<number, number>();
  for (let face = 0; face < faceCountOf(model); face++) {
    const corners = [at[model.a[face]!]!, at[model.b[face]!]!, at[model.c[face]!]!] as const;
    corners.forEach((from, corner) => {
      const to = corners[(corner + 1) % 3]!;
      parents[rootOf(from)] = rootOf(to);
      const edge = Math.min(from, to) * EDGE_STRIDE + Math.max(from, to);
      edges.set(edge, (edges.get(edge) ?? 0) + Math.sign(to - from));
    });
  }
  const open = new Set<number>();
  for (const [edge, balance] of edges) if (balance !== 0) open.add(rootOf(edge % EDGE_STRIDE));
  return (face) => open.has(rootOf(at[model.a[face]!]!));
}

export function withInside(model: ModelData): ModelData {
  const isOpen = openShells(model);
  const skin = Array.from({ length: faceCountOf(model) }, (_, face) => face).filter((face) => model.opacity[face] === OPAQUE && model.priority[face] === 0 && isOpen(face));
  const offset = vertexCountOf(model);
  if (offset * 2 > MAX_VERTICES) throw new RangeError(`a model with an inside holds at most ${MAX_VERTICES} vertices, not ${offset * 2}`);
  const filled = (value: number): number[] => skin.map(() => value);
  return {
    ...model,
    x: joined(model.x, model.x),
    y: joined(model.y, model.y),
    z: joined(model.z, model.z),
    group: joined(model.group, model.group),
    a: joined(model.a, skin.map((face) => model.a[face]! + offset)),
    b: joined(model.b, skin.map((face) => model.c[face]! + offset)),
    c: joined(model.c, skin.map((face) => model.b[face]! + offset)),
    colour: joined(model.colour, skin.map((face) => shade(model.colour[face]!, INSIDE_SHADE))),
    flags: joined(model.flags, skin.map((face) => model.flags[face]! & ~FACE_GLOW)),
    priority: joined(model.priority, filled(0)),
    opacity: joined(model.opacity, filled(OPAQUE)),
    texture: joined(model.texture, filled(NO_TEXTURE)),
    mapping: joined(model.mapping, filled(OWN_MAPPING)),
  };
}
