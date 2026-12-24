import { BufferAttribute, BufferGeometry, Frustum, Group, Matrix4, Mesh, Vector4, type Camera, type DirectionalLight, type Material, type Object3D, type Scene } from 'three';
import { IndirectStorageBufferAttribute, StorageBufferAttribute, type Node, type WebGPURenderer } from 'three/webgpu';
import { atomicAdd, atomicStore, float, Fn, If, instanceIndex, int, Loop, normalLocal, positionLocal, storage, uint, uniform, uniformArray, vec3, vec4 } from 'three/tsl';
import type { Part } from '../../lowpoly/partMotion.ts';
import type { SurfaceLayer } from '../surface/materials.ts';
import { worldMaterials } from '../world/objectMaterials.ts';
import { PROP_DEPLETED, PROP_HIDDEN, PROP_USED, type PropPool, type PropShape } from '../world/propPool.ts';
import { copySpec } from './materialSpecs.ts';
import type { Bool, Float, Int, Vec3, Vec4 } from './nodes.ts';
import { MOVE_FLOATS, packMove, playMove, shownCode } from './propMotion.ts';

export const SHADOW_ONLY_LAYER = 1;
const LAYERS = ['solid', 'emissive', 'glass'] as const satisfies readonly SurfaceLayer[];
const CHANNELS: Readonly<Record<SurfaceLayer, Readonly<Record<string, number>>>> = {
  solid: { position: 3, normal: 3, color: 3, lowpolyTexel: 3 },
  emissive: { position: 3, normal: 3, color: 3, neon: 1 },
  glass: { position: 3, normal: 3, color: 4, lowpolyTexel: 3 },
};
const UNTEXTURED = -1;
const ARGS = 5;
const PROP_VECTORS = 4;
const SHAPE_VECTORS = 2;
const WORLD_VECTORS = 4;
const WORKGROUP = 64;
const LONG_AGO = -1e6;
const START = { vertices: 1 << 17, indices: 1 << 18, props: 1024, shapes: 2048, draws: 4096, slots: 1024, moves: 1024 } as const;

type Capacity = { -readonly [K in keyof typeof START]: number };

interface Slot {
  readonly index: number;
  readonly layer: SurfaceLayer;
  readonly firstIndex: number;
  readonly indexCount: number;
  readonly baseVertex: number;
  readonly sphere: Vector4;
}

interface Prop {
  readonly set: PropSet;
  readonly matrix: Matrix4;
  readonly shapes: readonly PropShape[];
  readonly seed: number;
  flags: number;
  usedAt: number;
  row: number;
}

const grown = (needed: number, from: number): number => {
  let size = from;
  while (size < needed) size *= 2;
  return size;
};

const release = (attribute: BufferAttribute | null | undefined): void => (attribute as unknown as { dispose?(): void } | null | undefined)?.dispose?.();

class LayerStore {
  readonly geometry = new BufferGeometry();
  private readonly channels: Readonly<Record<string, number>>;
  private vertices = 0;
  private indices = 0;

  constructor(layer: SurfaceLayer) {
    this.channels = CHANNELS[layer];
    this.reserve(START.vertices, START.indices);
  }

  append(source: BufferGeometry): Pick<Slot, 'firstIndex' | 'indexCount' | 'baseVertex'> {
    const count = source.getAttribute('position').count;
    const order = source.index;
    const indexCount = order ? order.count : count;
    const capacity = this.geometry.getAttribute('position').count;
    if (this.vertices + count > capacity || this.indices + indexCount > this.geometry.index!.count) this.reserve(grown(this.vertices + count, capacity), grown(this.indices + indexCount, this.geometry.index!.count));
    for (const [name, size] of Object.entries(this.channels)) {
      const into = this.geometry.getAttribute(name) as BufferAttribute;
      const from = source.getAttribute(name) as BufferAttribute | undefined;
      const at = this.vertices * size;
      if (from && from.itemSize === size) into.array.set(from.array, at);
      else if (from) for (let vertex = 0; vertex < count; vertex++) for (let channel = 0; channel < size; channel++) into.array[at + vertex * size + channel] = channel < from.itemSize ? from.getComponent(vertex, channel) : 1;
      else if (name === 'lowpolyTexel') for (let vertex = 0; vertex < count; vertex++) into.array[at + vertex * size + 2] = UNTEXTURED;
      into.addUpdateRange(at, count * size);
      into.needsUpdate = true;
    }
    const index = this.geometry.index!;
    for (let at = 0; at < indexCount; at++) index.array[this.indices + at] = order ? order.getX(at) : at;
    index.addUpdateRange(this.indices, indexCount);
    index.needsUpdate = true;
    const placed = { firstIndex: this.indices, indexCount, baseVertex: this.vertices };
    this.vertices += count;
    this.indices += indexCount;
    return placed;
  }

  private reserve(vertices: number, indices: number): void {
    const { geometry } = this;
    const [before, order] = [{ ...geometry.attributes }, geometry.index];
    for (const [name, size] of Object.entries(this.channels)) {
      const array = new Float32Array(vertices * size);
      const old = before[name] as BufferAttribute | undefined;
      if (old) array.set(old.array);
      release(old);
      geometry.setAttribute(name, new BufferAttribute(array, size));
    }
    const wider = new Uint32Array(indices);
    if (order) wider.set(order.array);
    release(order);
    geometry.setIndex(new BufferAttribute(wider, 1));
  }
}

const vectors = (count: number): StorageBufferAttribute => new StorageBufferAttribute(count, 4);

class PoolBuffers {
  readonly capacity: Capacity;
  readonly props: StorageBufferAttribute;
  readonly shapes: StorageBufferAttribute;
  readonly moves: StorageBufferAttribute;
  readonly world: StorageBufferAttribute;
  readonly spheres: StorageBufferAttribute;
  readonly draws: StorageBufferAttribute;
  readonly seen: StorageBufferAttribute;
  readonly args: IndirectStorageBufferAttribute;

  constructor(capacity: Capacity) {
    this.capacity = capacity;
    this.props = vectors(capacity.props * PROP_VECTORS);
    this.shapes = vectors(capacity.shapes * SHAPE_VECTORS);
    this.moves = vectors((capacity.moves * MOVE_FLOATS) / 4);
    this.world = vectors(capacity.shapes * WORLD_VECTORS);
    this.spheres = vectors(capacity.slots);
    this.draws = new StorageBufferAttribute(new Uint32Array(capacity.draws * 4), 4);
    this.seen = new StorageBufferAttribute(new Uint32Array(capacity.draws * 2), 1);
    this.args = new IndirectStorageBufferAttribute(new Uint32Array(capacity.slots * 2 * ARGS), ARGS);
  }

  release(): void {
    for (const attribute of [this.props, this.shapes, this.moves, this.world, this.spheres, this.draws, this.seen, this.args]) release(attribute);
  }
}

const turned = Fn(([vector, angles]: [Vec3, Vec3]) => {
  const c = angles.cos().toVar();
  const s = angles.sin().toVar();
  const v = vector.toVar();
  v.assign(vec3(v.x.mul(c.z).sub(v.y.mul(s.z)), v.x.mul(s.z).add(v.y.mul(c.z)), v.z));
  v.assign(vec3(v.x.mul(c.y).add(v.z.mul(s.y)), v.y, v.z.mul(c.y).sub(v.x.mul(s.y))));
  return vec3(v.x, v.y.mul(c.x).sub(v.z.mul(s.x)), v.y.mul(s.x).add(v.z.mul(c.x)));
}, { vector: 'vec3', angles: 'vec3', return: 'vec3' });

type Reader = { element(index: Int | number): Vec4 };

class GpuPropPool {
  readonly root = new Group();
  private readonly stores: Readonly<Record<SurfaceLayer, LayerStore>> = { solid: new LayerStore('solid'), emissive: new LayerStore('emissive'), glass: new LayerStore('glass') };
  private readonly slots: Slot[] = [];
  private readonly slotOf = new Map<BufferGeometry, Slot>();
  private readonly props = new Map<number, Prop>();
  private buffers = new PoolBuffers({ ...START });
  private kernels: { readonly steps: readonly { readonly node: unknown; readonly count: () => number }[] } | null = null;
  private meshes: Mesh[] = [];
  private readonly planes = Array.from({ length: 12 }, () => new Vector4());
  private readonly counts = { shapes: 0, draws: 0, slots: 0 };
  private readonly limits = { shapes: uniform(0, 'uint'), draws: uniform(0, 'uint'), slots: uniform(0, 'uint') };
  private readonly clock = uniform(0);
  private readonly frustum = new Frustum();
  private readonly projected = new Matrix4();
  private readonly touched = new Set<Prop>();
  private nextId = 1;
  private stale = true;

  constructor() {
    this.root.name = 'prop-pool';
    this.root.matrixAutoUpdate = false;
  }

  add(set: PropSet, matrix: Matrix4, shapes: readonly PropShape[], seed: number): number {
    const id = this.nextId++;
    this.props.set(id, { set, matrix: matrix.clone(), shapes, seed, flags: PROP_HIDDEN, usedAt: LONG_AGO, row: -1 });
    this.stale = true;
    return id;
  }

  place(prop: number, matrix: Matrix4): void {
    const known = this.props.get(prop);
    if (!known) return;
    known.matrix.copy(matrix);
    this.touched.add(known);
  }

  setState(prop: number, flags: number, time: number): void {
    const known = this.props.get(prop);
    if (!known || known.flags === flags) return;
    if ((flags & PROP_USED) !== 0 && (known.flags & PROP_USED) === 0) known.usedAt = (known.flags & PROP_HIDDEN) !== 0 ? LONG_AGO : time;
    known.flags = flags;
    this.touched.add(known);
  }

  remove(prop: number): void {
    if (this.props.delete(prop)) this.stale = true;
  }

  tick(time: number): void {
    this.clock.value = time;
  }

  setShown(set: PropSet, shown: boolean): void {
    if (set.shown === shown) return;
    set.shown = shown;
    for (const prop of this.props.values()) if (prop.set === set) this.touched.add(prop);
  }

  removeAll(set: PropSet): void {
    for (const [id, prop] of this.props) if (prop.set === set) this.remove(id);
  }

  prepare(renderer: WebGPURenderer, scene: Scene, camera: Camera, light: DirectionalLight | null): void {
    if (this.root.parent !== scene) scene.add(this.root);
    for (const set of PropSet.live) this.setShown(set, set.drawnIn(scene));
    if (this.stale) this.lay();
    else if (this.touched.size > 0) for (const prop of this.touched) this.writeProp(prop);
    this.touched.clear();
    if (this.counts.draws === 0) return;
    this.view(camera, 0);
    if (light?.castShadow) {
      light.updateMatrixWorld();
      light.target.updateMatrixWorld();
      light.shadow.camera.coordinateSystem = camera.coordinateSystem;
      light.shadow.updateMatrices(light);
      this.view(light.shadow.camera, 6);
    }
    for (const { node, count } of this.kernels!.steps) renderer.compute(node as never, [Math.ceil(count() / WORKGROUP), 1, 1] as never);
  }

  private view(camera: Camera, from: number): void {
    this.projected.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projected, camera.coordinateSystem);
    this.frustum.planes.forEach(({ normal, constant }, index) => this.planes[from + index]!.set(normal.x, normal.y, normal.z, constant));
  }

  private slotFor(layer: SurfaceLayer, geometry: BufferGeometry): Slot {
    const known = this.slotOf.get(geometry);
    if (known) return known;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const { center, radius } = geometry.boundingSphere!;
    const slot: Slot = { index: this.slots.length, layer, ...this.stores[layer].append(geometry), sphere: new Vector4(center.x, center.y, center.z, radius) };
    this.slots.push(slot);
    this.slotOf.set(geometry, slot);
    return slot;
  }

  private writeProp(prop: Prop): void {
    if (prop.row < 0) return;
    const { elements } = prop.matrix;
    const at = prop.row * PROP_VECTORS * 4;
    const array = this.buffers.props.array;
    for (let row = 0; row < 3; row++) for (let column = 0; column < 4; column++) array[at + row * 4 + column] = elements[column * 4 + row]!;
    array.set([prop.seed, (prop.flags & PROP_USED) !== 0 ? 1 : 0, prop.usedAt, (prop.flags & (PROP_HIDDEN | PROP_DEPLETED)) | (prop.set.shown ? 0 : PROP_HIDDEN)], at + 12);
    if (this.stale) return;
    this.buffers.props.addUpdateRange(at, PROP_VECTORS * 4);
    this.buffers.props.needsUpdate = true;
  }

  private lay(): void {
    const drawn: { readonly shape: number; readonly slot: Slot }[] = [];
    const placed: { readonly prop: Prop; readonly part: Part | null }[] = [];
    for (const prop of this.props.values()) {
      for (const { meshes, part } of prop.shapes) {
        const shape = placed.push({ prop, part }) - 1;
        for (const layer of LAYERS) if (meshes[layer]) drawn.push({ shape, slot: this.slotFor(layer, meshes[layer]) });
      }
    }
    const moves = placed.reduce((total, { part }) => total + (part?.motion.moves.length ?? 0), 0);
    const { capacity } = this.buffers;
    const needed: Capacity = { vertices: 0, indices: 0, props: this.props.size, shapes: placed.length, draws: drawn.length, slots: this.slots.length, moves };
    const roomy = (['props', 'shapes', 'draws', 'slots', 'moves'] as const).every((name) => needed[name] <= capacity[name]);
    if (!roomy) {
      const wider = { ...capacity };
      for (const name of ['props', 'shapes', 'draws', 'slots', 'moves'] as const) wider[name] = grown(needed[name], capacity[name]);
      this.buffers.release();
      this.buffers = new PoolBuffers(wider);
      this.kernels = null;
    }
    const { buffers } = this;
    let row = 0;
    for (const prop of this.props.values()) {
      prop.row = row++;
      this.writeProp(prop);
    }
    let move = 0;
    placed.forEach(({ prop, part }, shape) => {
      const own = part?.motion.moves ?? [];
      buffers.shapes.array.set([prop.row, move, own.length, part ? shownCode(part.motion) : 0, ...(part?.at ?? [0, 0, 0]), part ? 1 : 0], shape * SHAPE_VECTORS * 4);
      for (const each of own) buffers.moves.array.set(packMove(each), move++ * MOVE_FLOATS);
    });
    const users = new Uint32Array(this.slots.length);
    for (const { slot } of drawn) users[slot.index]!++;
    const firsts = new Uint32Array(this.slots.length);
    for (let index = 1; index < firsts.length; index++) firsts[index] = firsts[index - 1]! + users[index - 1]!;
    drawn.forEach(({ shape, slot }, index) => buffers.draws.array.set([shape, slot.index, firsts[slot.index]!, 0], index * 4));
    const slots = this.slots.length;
    for (const slot of this.slots) {
      buffers.spheres.array.set(slot.sphere.toArray(), slot.index * 4);
      for (const [view, base] of [[0, 0], [1, drawn.length]] as const) buffers.args.array.set([slot.indexCount, 0, slot.firstIndex, slot.baseVertex, base + firsts[slot.index]!], (view * slots + slot.index) * ARGS);
    }
    for (const attribute of [buffers.props, buffers.shapes, buffers.moves, buffers.draws, buffers.spheres, buffers.args]) {
      attribute.clearUpdateRanges();
      attribute.needsUpdate = true;
    }
    Object.assign(this.counts, { shapes: placed.length, draws: drawn.length, slots });
    this.limits.shapes.value = placed.length;
    this.limits.draws.value = drawn.length;
    this.limits.slots.value = slots;
    if (!this.kernels) this.build();
    this.aim(users);
    this.stale = false;
  }

  private aim(users: Uint32Array): void {
    for (const mesh of this.meshes) {
      const { layer, view } = mesh.userData as { readonly layer: SurfaceLayer; readonly view: number };
      const store = this.stores[layer].geometry;
      const { geometry } = mesh;
      for (const [name, attribute] of Object.entries(store.attributes)) geometry.setAttribute(name, attribute);
      geometry.setIndex(store.index);
      const offsets = this.slots.filter((slot) => slot.layer === layer && users[slot.index]! > 0).map((slot) => (view * this.slots.length + slot.index) * ARGS * 4);
      geometry.setIndirect(this.buffers.args, offsets);
      mesh.visible = offsets.length > 0;
    }
  }

  private build(): void {
    const { buffers, limits } = this;
    const readable = (attribute: StorageBufferAttribute): Reader => storage(attribute, 'vec4').toReadOnly() as unknown as Reader;
    const [props, shapes, moves, spheres] = [buffers.props, buffers.shapes, buffers.moves, buffers.spheres].map(readable) as [Reader, Reader, Reader, Reader];
    const world = storage(buffers.world, 'vec4') as unknown as Reader;
    const draws = storage(buffers.draws, 'uvec4').toReadOnly() as unknown as { element(index: unknown): Node<'uvec4'> };
    const seen = storage(buffers.seen, 'uint');
    const args = storage(buffers.args, 'uint').toAtomic();
    const planes = uniformArray<'vec4'>(this.planes, 'vec4');
    const clock = this.clock as unknown as Float;
    const at = int(instanceIndex) as unknown as Int;

    const animate = Fn(() => {
      If(instanceIndex.lessThan(limits.shapes), () => {
        const [first, second] = [shapes.element(at.mul(SHAPE_VECTORS)), shapes.element(at.mul(SHAPE_VECTORS).add(1))].map((value) => value.toVar()) as unknown as [Vec4, Vec4];
        const prop = int(first.x).mul(PROP_VECTORS).toVar();
        const [r0, r1, r2, facts] = [0, 1, 2, 3].map((row) => props.element(prop.add(row)).toVar()) as unknown as [Vec4, Vec4, Vec4, Vec4];
        const [seed, used] = [facts.x, facts.y.greaterThan(0.5).toVar() as unknown as Bool];
        const flags = int(facts.w).toVar();
        const isPart = second.w.greaterThan(0.5);
        const shown = flags.bitAnd(PROP_HIDDEN).equal(0).select(float(1), float(0)).toVar();
        const wanted = first.w.lessThan(0.5).or(first.w.greaterThan(1.5).and(used)).or(first.w.lessThan(1.5).and(used.not()));
        shown.assign(isPart.and(wanted.not().or(flags.bitAnd(PROP_DEPLETED).notEqual(0))).select(float(0), shown));
        const pose = { position: second.xyz.toVar(), rotation: vec3(0).toVar(), scale: vec3(1).toVar(), shown };
        const since = clock.sub(facts.z).toVar();
        Loop({ start: int(0), end: int(first.z), type: 'int', condition: '<' }, ({ i }) => {
          const move = int(first.y).add(i as unknown as Int).mul(MOVE_FLOATS / 4).toVar();
          playMove(pose, moves.element(move).toVar(), moves.element(move.add(1)).toVar(), clock, seed, used, since);
        });
        const across = (axis: Vec3, stretch: Float): Vec3 => turned(axis, pose.rotation).mul(stretch).toVar();
        const [x, y, z] = [across(vec3(1, 0, 0), pose.scale.x), across(vec3(0, 1, 0), pose.scale.y), across(vec3(0, 0, 1), pose.scale.z)];
        const out = at.mul(WORLD_VECTORS).toVar();
        [r0, r1, r2].forEach((row, index) => {
          world.element(out.add(index)).assign(vec4(row.xyz.dot(x), row.xyz.dot(y), row.xyz.dot(z), row.xyz.dot(pose.position).add(row.w)));
        });
        const size = (axis: Vec3): Float => vec3(r0.xyz.dot(axis), r1.xyz.dot(axis), r2.xyz.dot(axis)).length();
        world.element(out.add(3)).assign(vec4(shown, size(x).max(size(y)).max(size(z)), 0, 0));
      });
    })().computeKernel([WORKGROUP]);

    const clear = Fn(() => {
      If(instanceIndex.lessThan(limits.slots.mul(uint(2))), () => {
        atomicStore(args.element(instanceIndex.mul(uint(ARGS)).add(uint(1))) as never, uint(0));
      });
    })().computeKernel([WORKGROUP]);

    const cull = Fn(() => {
      If(instanceIndex.lessThan(limits.draws), () => {
        const draw = draws.element(instanceIndex).toVar();
        const from = int(draw.x).mul(WORLD_VECTORS).toVar();
        const [r0, r1, r2, facts] = [0, 1, 2, 3].map((row) => world.element(from.add(row)).toVar()) as unknown as [Vec4, Vec4, Vec4, Vec4];
        If(facts.x.greaterThan(0.5), () => {
          const sphere = spheres.element(int(draw.y)).toVar();
          const centre = vec4(sphere.xyz, 1).toVar();
          const middle = vec4(r0.dot(centre), r1.dot(centre), r2.dot(centre), 1).toVar();
          const reach = sphere.w.mul(facts.y).negate().toVar();
          for (const view of [0, 1]) {
            const inside = [0, 1, 2, 3, 4, 5].map((plane) => (planes.element(view * 6 + plane) as unknown as Vec4).dot(middle).greaterThanEqual(reach) as unknown as Bool).reduce((all, one) => all.and(one) as unknown as Bool);
            If(inside, () => {
              const entry = draw.y.add(limits.slots.mul(uint(view))).mul(uint(ARGS)).toVar();
              const place = atomicAdd(args.element(entry.add(uint(1))) as never, uint(1)) as unknown as Node<'uint'>;
              (seen.element(draw.z.add(limits.draws.mul(uint(view))).add(place)) as unknown as Node<'uint'>).assign(draw.x);
            });
          }
        });
      });
    })().computeKernel([WORKGROUP]);

    this.kernels = { steps: [{ node: animate, count: () => this.counts.shapes }, { node: clear, count: () => this.counts.slots * 2 }, { node: cull, count: () => this.counts.draws }] };
    this.dress();
  }

  private placement(): { readonly positionNode: Vec3; readonly originNode: Vec3 } {
    const world = storage(this.buffers.world, 'vec4').toReadOnly() as unknown as Reader;
    const seen = storage(this.buffers.seen, 'uint').toReadOnly();
    const rows = (): readonly [Vec4, Vec4, Vec4] => {
      const from = int(seen.element(instanceIndex) as never).mul(WORLD_VECTORS).toVar() as unknown as Int;
      return [0, 1, 2].map((row) => world.element(from.add(row)).toVar()) as unknown as [Vec4, Vec4, Vec4];
    };
    const originNode = Fn(() => {
      const [r0, r1, r2] = rows();
      return vec3(r0.w, r1.w, r2.w);
    })() as unknown as Vec3;
    const positionNode = Fn(() => {
      const [r0, r1, r2] = rows();
      const here = vec4(positionLocal, 1).toVar();
      const facing = normalLocal.toVar();
      normalLocal.assign(vec3(r0.xyz.dot(facing), r1.xyz.dot(facing), r2.xyz.dot(facing)).normalize());
      return vec3(r0.dot(here), r1.dot(here), r2.dot(here));
    })() as unknown as Vec3;
    return { positionNode, originNode };
  }

  private dress(): void {
    const placement = this.placement();
    for (const mesh of this.meshes) {
      mesh.removeFromParent();
      (mesh.material as Material).dispose();
    }
    const { objects } = worldMaterials();
    const drawnAs = (layer: SurfaceLayer, view: number): Mesh => {
      const source = objects[layer] as Material;
      const material = copySpec(source, source.clone());
      material.onBeforeCompile = source.onBeforeCompile;
      const key = source.customProgramCacheKey.call(source);
      material.customProgramCacheKey = () => `${key}:pooled`;
      Object.assign(material, placement);
      const mesh = new Mesh(new BufferGeometry(), material);
      Object.assign(mesh.userData, { layer, view });
      mesh.name = view === 0 ? `props-${layer}` : 'props-shadow';
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      mesh.raycast = () => undefined;
      mesh.castShadow = view === 1;
      mesh.receiveShadow = view === 0 && layer !== 'emissive';
      if (view === 1) mesh.layers.set(SHADOW_ONLY_LAYER);
      return mesh;
    };
    this.meshes = [...LAYERS.map((layer) => drawnAs(layer, 0)), drawnAs('solid', 1)];
    this.root.add(...this.meshes);
  }
}

const pool = new GpuPropPool();

export const preparePropPool = (...given: Parameters<GpuPropPool['prepare']>): void => pool.prepare(...given);

export class PropSet implements PropPool {
  static readonly live = new Set<PropSet>();
  readonly root = new Group();
  shown = false;

  constructor() {
    this.root.name = 'prop-set';
    this.root.matrixAutoUpdate = false;
    PropSet.live.add(this);
  }

  add(matrix: Matrix4, shapes: readonly PropShape[], seed: number): number {
    return pool.add(this, matrix, shapes, seed);
  }

  place(prop: number, matrix: Matrix4): void {
    pool.place(prop, matrix);
  }

  setState(prop: number, flags: number, time: number): void {
    pool.setState(prop, flags, time);
  }

  remove(prop: number): void {
    pool.remove(prop);
  }

  tick(time: number): void {
    pool.tick(time);
  }

  dispose(): void {
    pool.removeAll(this);
    PropSet.live.delete(this);
    this.root.removeFromParent();
  }

  drawnIn(scene: Scene): boolean {
    for (let node: Object3D | null = this.root; node; node = node.parent) {
      if (!node.visible) return false;
      if (node === scene) return true;
    }
    return false;
  }
}
