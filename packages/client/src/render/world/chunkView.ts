import { CHUNK_SIZE, GAME_CONTENT, type ChunkCoord, type Facing, type GameContent, type InstanceId, type ObjectPlacement, type TilePoint, type TileRect, type WorldObjectDefinition } from '@containment/shared';
import { LAMP_HEIGHT, PIECE } from '../../lowpoly/wallSet.ts';
import { Box3, BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, RingGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from 'three';
import type { DrawnZone } from '../../state/worldState.ts';
import { hex } from '../surface/tint.ts';
import type { MeshLayers } from '../surface/meshLayers.ts';
import { extendField } from '../gpu/materialSpecs.ts';
import { receiveFieldLights } from '../surface/fieldLights.ts';
import { layeredObject } from '../surface/materials.ts';
import { FadeBatch, type BatchParts } from './fadeBatch.ts';
import { createFootprintShadows, type Footprint } from './footprintShadows.ts';
import { FACING_STEP, type FillLight, type SconceSpot } from './wallLights.ts';
import { LiquidSurface, STILLWATER_WATER, WATER_PALETTE } from './liquidSurface.ts';
import { decalsForLevel } from './floorDecals.ts';
import { BEAM_GEOMETRY, createLightBeam } from './lightBeams.ts';
import { DecorMerger, OBJECT_FACING_YAW, objectGround, objectModelOrigin, occupiedTiles, scatterMeshes, type ChunkObjects, type IndexedPlacement } from './chunkObjects.ts';
import { worldMaterials } from './objectMaterials.ts';
import { paintOf, type Casting, type PoolLayers, type PropPool } from './propPool.ts';
import { isStaticDecor, keepsItsBase, OBJECT_LIBRARY, objectSeed, objectVariant, type ObjectFacts } from './objectMeshes.ts';
import { freezeMatrices } from './frozenMatrices.ts';
import { releaseArraysOnUpload } from './releasedArrays.ts';
import { groundAt } from './ground.ts';
import { widenArea, type GroundArea } from './roofs.ts';
import { reachAbout, scaleOf, widenByBall, widenByTree } from './bounds.ts';
import { SettledGroup } from './settledGroup.ts';
import type { Sight } from './sight.ts';
import { bandsOf, hasStructure, ownedLayoutOf, planChunkStructure, type ChunkStructure } from './chunkStructure.ts';
import { BatchSheet, type PieceBox, type Turn } from './batchSheet.ts';
import type { ObjectsJob, StructureJob } from './chunkMesher.ts';
import { SIDES, type Side } from './wallFaces.ts';
import { stampOf } from './stamps.ts';
import { leewayOf, type Part } from '../../lowpoly/partMotion.ts';
import { FACE_OUT } from './buildingWalls.ts';

export interface LightSource {
  readonly position: Vector3;
  readonly color: number;
  readonly intensity: number;
  readonly radius: number;
  readonly flicker: boolean;
  readonly seed: number;
  readonly neon?: number;
}

export interface WallPiece {
  readonly tile: TilePoint;
  readonly batch: FadeBatch;
  readonly index: number;
  faded: boolean;
}

export interface RoofView {
  readonly building: number;
  readonly box: PieceBox;
  readonly batch: FadeBatch;
  readonly index: number;
  faded: boolean;
  hidden: boolean;
}

export interface ShellView {
  readonly group: number;
  readonly storey: number;
  readonly hung?: boolean;
  readonly box: PieceBox;
  readonly batch: FadeBatch;
  readonly index: number;
  hidden: boolean;
}

export interface ObjectView {
  readonly instanceId: InstanceId;
  readonly placement: ObjectPlacement;
  readonly definition: WorldObjectDefinition;
  readonly group: Group;
  readonly objectiveRing: Mesh;
  readonly height: number;
  readonly ground: number;
  readonly animated: readonly { readonly shape: Object3D; readonly part: Part }[];
  readonly seed: number;
  readonly prop: number | null;
  readonly paint: BufferGeometry | null;
  readonly cell: ObjectCell | null;
}

export interface ObjectCell {
  readonly chunk: Group;
  readonly group: Group;
  readonly box: Box3;
}

export const isDrawn = ({ group, cell }: ObjectView): boolean => group.visible && (!cell || (cell.group.visible && cell.chunk.visible));

export type { IndexedPlacement } from './chunkObjects.ts';

export interface ChunkContents {
  readonly objects: readonly IndexedPlacement[];
  readonly sconces: readonly SconceSpot[];
  readonly fills: readonly FillLight[];
}

const SCONCE_LIGHT_COLOR = 0xffe2b8;
const FAILING_LIGHT_COLOR = 0xff8a6a;
const SCONCE_LIGHT_OFFSET = 0.4;
const FILL_LIGHT_HEIGHT = 1.6;
const SCATTER_FADE = { from: 26, to: 38 } as const;
export const SCATTER_MATERIAL = fadeScatterWithDistance(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true })));

function fadeScatterWithDistance(material: MeshLambertMaterial): MeshLambertMaterial {
  const fieldCompile = material.onBeforeCompile.bind(material);
  const fieldKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    fieldCompile(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `if ( smoothstep( ${SCATTER_FADE.from.toFixed(1)}, ${SCATTER_FADE.to.toFixed(1)}, distance( vFieldWorld, cameraPosition ) ) > fieldHash( floor( gl_FragCoord.xy ) ) ) discard;\n#include <clipping_planes_fragment>`);
  };
  material.customProgramCacheKey = () => `${fieldKey()}:scatter-fade-${SCATTER_FADE.from}-${SCATTER_FADE.to}`;
  return extendField(material, { scatterFade: SCATTER_FADE });
}
const GLOW_INTENSITY = 0.45;
const GLOW_MIN_RADIUS = 1.6;
const GLOW_MAX_RADIUS = 3.2;
const AWAY_FROM_WALL: Readonly<Record<Facing, Side>> = { north: 'south', south: 'north', west: 'east', east: 'west' };

export { objectModelOrigin } from './chunkObjects.ts';

export function chunkRegion(chunk: ChunkCoord, zone: DrawnZone): TileRect | null {
  const x = Math.max(chunk.cx * CHUNK_SIZE, 0);
  const y = Math.max(chunk.cy * CHUNK_SIZE, 0);
  const width = Math.min((chunk.cx + 1) * CHUNK_SIZE, zone.layout.width) - x;
  const height = Math.min((chunk.cy + 1) * CHUNK_SIZE, zone.layout.height) - y;
  if (width <= 0 || height <= 0) return null;
  return { x, y, width, height };
}

const SHARED_GEOMETRY = new WeakSet<BufferGeometry>();
const OBJECTIVE_RING_GEOMETRY = new RingGeometry(0.52, 0.62, 32);
SHARED_GEOMETRY.add(OBJECTIVE_RING_GEOMETRY);
SHARED_GEOMETRY.add(BEAM_GEOMETRY);
const PICK_PROXY_GEOMETRY = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
SHARED_GEOMETRY.add(PICK_PROXY_GEOMETRY);
const PICK_PROXY_MATERIAL = new MeshBasicMaterial({ visible: false });
const PICK_PROXY_MIN_HEIGHT = 0.9;
const PICK_PROXY_PAD = 0.15;
const UP = new Vector3(0, 1, 0);
const SHADOW_MIN_HEIGHT = 0.18;
const CELL_TILES = 8;
const RING_MARGIN = 0.2;
const ORIGIN = new Vector3();

export class ChunkView {
  readonly root = new SettledGroup();
  readonly walls: WallPiece[] = [];
  readonly fixtures: WallPiece[] = [];
  readonly roofs: RoofView[] = [];
  readonly shells: ShellView[] = [];
  readonly objects: ObjectView[] = [];
  readonly lights: LightSource[] = [];
  private coolant: LiquidSurface | null = null;
  private water: LiquidSurface | null = null;
  private readonly ringMaterial: Material;
  readonly region: TileRect;
  private readonly content: GameContent;
  private readonly decor: DecorMerger;
  private objectsJob: ObjectsJob | null = null;
  private received: ChunkObjects | null = null;
  private litter: Mesh | null = null;
  private readonly fixtureSheet = new BatchSheet();
  private readonly fixtureTiles: TilePoint[] = [];
  private readonly batches: FadeBatch[] = [];
  private readonly steps: (((deadline: number) => boolean | void) | undefined)[] = [];
  private structure: ChunkStructure | null = null;
  private job: StructureJob | null = null;
  private nextStep = 0;
  private readonly separateObjects: boolean;
  private readonly mergeBases: boolean;
  private readonly objectLights = new Map<InstanceId, LightSource[]>();
  private readonly objectBeams = new Map<InstanceId, Mesh>();
  private readonly footprints: Footprint[] = [];
  private readonly layout: DrawnZone['layout'];
  private readonly pool: PropPool | null;
  private readonly still: number[] = [];
  private readonly cells = new Map<number, ObjectCell>();
  private readonly box = new Box3();
  private measured = false;
  readonly area: GroundArea;
  cutFor: object | null = null;

  constructor(zone: DrawnZone, region: TileRect, contents: ChunkContents, ringMaterial: Material, options: { readonly separateObjects?: boolean; readonly content?: GameContent; readonly requestStructure?: (region: TileRect) => StructureJob; readonly requestObjects?: (region: TileRect) => ObjectsJob; readonly releaseArrays?: boolean; readonly mergeBases?: boolean; readonly pool?: PropPool | null } = {}) {
    this.pool = options.pool ?? null;
    this.content = options.content ?? GAME_CONTENT;
    this.layout = zone.layout;
    this.ringMaterial = ringMaterial;
    this.region = region;
    this.area = { west: region.x - 1, north: region.y - 1, east: region.x + region.width, south: region.y + region.height };
    this.separateObjects = options.separateObjects ?? false;
    this.mergeBases = (options.mergeBases ?? false) && !this.separateObjects && !this.pool;
    this.decor = new DecorMerger(region, zone.layout);
    const structured = hasStructure(zone.layout, region);
    if (options.requestObjects && !this.separateObjects && (structured || contents.objects.length > 0)) this.awaitObjects(options.requestObjects(region));
    contents.objects.forEach(({ placement, index }) => this.steps.push(() => this.addObject(placement, index)));
    bandsOf(region).forEach((band) => this.steps.push(() => this.buildDecor(band)));
    contents.sconces.forEach((spot) => this.steps.push(() => this.addSconce(spot)));
    this.steps.push(() => {
      this.buildFixtures();
      const shadows = createFootprintShadows(this.footprints);
      if (shadows) {
        SHARED_GEOMETRY.add(shadows.geometry);
        this.root.add(shadows);
      }
      contents.fills.forEach(({ position, light, neon = 0, height = FILL_LIGHT_HEIGHT }, index) => {
        this.lights.push({
          position: new Vector3(position.x, height + groundAt(this.layout, position.x, position.y), position.y),
          color: hex(light.color),
          intensity: light.intensity,
          radius: light.radius,
          flicker: false,
          seed: position.x * 13 + position.y + index,
          neon,
        });
      });
    });
    if (structured) this.planStructure(zone, region, contents.objects, options.requestStructure);
    this.steps.push(() => freezeMatrices(this.root));
    if (!this.separateObjects && !this.pool) this.steps.push(() => this.measure());
    if (options.releaseArrays) this.steps.push(() => this.releaseArrays());
  }

  private releaseArrays(): void {
    const objectGroups = new Set<Object3D>(this.objects.map((view) => view.group));
    releaseArraysOnUpload(this.root, {
      keepsSubtree: (object) => objectGroups.has(object),
      keepsGeometry: (geometry) => SHARED_GEOMETRY.has(geometry) || OBJECT_LIBRARY.shares(geometry),
    });
  }

  get ready(): boolean {
    return this.nextStep >= this.steps.length;
  }

  build(deadline: number): boolean {
    while (this.nextStep < this.steps.length) {
      const step = this.steps[this.nextStep];
      if (step && step(deadline) === false) break;
      this.steps[this.nextStep] = undefined;
      this.nextStep++;
      if (performance.now() >= deadline) break;
    }
    return this.ready;
  }

  update(time: number): void {
    this.coolant?.update(time);
    this.water?.update(time);
  }

  private measure(): void {
    this.root.updateMatrixWorld();
    for (const view of this.objects) {
      if (!view.cell) continue;
      const shapes = new Set(view.animated.map(({ shape }) => shape));
      widenByTree(view.cell.box, view.group, (object) => shapes.has(object));
      const scale = scaleOf(view.group.matrixWorld);
      for (const { shape, part } of view.animated) {
        const { travel, growth } = leewayOf(part.motion);
        const centre = new Vector3(...part.at).applyMatrix4(view.group.matrixWorld);
        widenByBall(view.cell.box, centre, (reachAbout(ORIGIN, shape) * growth + travel) * scale);
      }
    }
    const cells = new Set<Object3D>();
    for (const { group, box } of this.cells.values()) {
      cells.add(group);
      this.box.union(box.expandByScalar(RING_MARGIN));
    }
    widenByTree(this.box, this.root, (object) => cells.has(object));
    this.measured = true;
  }

  cull(sight: Sight): void {
    if (!this.measured) return;
    this.root.visible = sight.holds(this.box);
    if (!this.root.visible) return;
    for (const { group, box } of this.cells.values()) group.visible = sight.holds(box);
  }

  private cellFor({ x, y }: TilePoint): ObjectCell | null {
    if (this.separateObjects || this.pool) return null;
    const across = Math.floor((x - this.region.x) / CELL_TILES);
    const key = Math.floor((y - this.region.y) / CELL_TILES) * CHUNK_SIZE + across;
    const known = this.cells.get(key);
    if (known) return known;
    const cell = { chunk: this.root, group: new Group(), box: new Box3() };
    cell.group.name = 'cell';
    this.root.add(cell.group);
    this.cells.set(key, cell);
    return cell;
  }

  applyFades(): void {
    for (const batch of this.batches) batch.flush();
  }

  hideLitterFrom(camera: Vector3): void {
    if (!this.litter) return;
    const sphere = this.litter.geometry.boundingSphere;
    this.litter.visible = !sphere || sphere.distanceToPoint(camera) < SCATTER_FADE.to;
  }

  private addBatch(name: string, tiles: readonly TilePoint[], batch: FadeBatch, into: WallPiece[]): void {
    batch.root.name = name;
    this.root.add(batch.root);
    this.batches.push(batch);
    tiles.forEach((tile, index) => into.push({ tile, batch, index, faded: false }));
  }

  dispose(): void {
    for (const prop of this.still) this.pool?.remove(prop);
    for (const batch of this.batches) batch.withdraw();
    for (const { prop, objectiveRing } of this.objects) {
      if (prop === null) continue;
      this.pool?.remove(prop);
      objectiveRing.removeFromParent();
    }
    this.root.removeFromParent();
    this.root.traverse((child) => {
      if (child instanceof Mesh && !SHARED_GEOMETRY.has(child.geometry) && !OBJECT_LIBRARY.shares(child.geometry)) child.geometry.dispose();
    });
    this.coolant?.dispose();
    this.water?.dispose();
    this.job?.cancel();
    this.objectsJob?.cancel();
  }

  private awaitObjects(job: ObjectsJob): void {
    this.objectsJob = job;
    this.steps.push((deadline) => {
      this.received = job.objects;
      if (job.objects) return true;
      if (!job.failed && deadline !== Infinity) return false;
      job.cancel();
      return true;
    });
  }

  private planStructure(zone: DrawnZone, region: TileRect, objects: readonly IndexedPlacement[], request: ((region: TileRect) => StructureJob) | undefined): void {
    const layout = ownedLayoutOf(zone.definition, zone.layout, this.content);
    const decals = decalsForLevel(zone.definition);
    this.steps.push(() => this.addLitter(this.received?.scatter ?? scatterMeshes(layout, region, occupiedTiles(objects, this.content), decals)));
    const local = (): void => {
      const plan = planChunkStructure(layout, decals, region);
      this.steps.splice(this.nextStep + 1, 0, ...plan.steps, () => {
        this.structure = plan.result();
      });
    };
    const job = request?.(region) ?? null;
    this.job = job;
    if (job) {
      this.steps.push((deadline) => {
        if (job.structure) {
          this.structure = job.structure;
          return true;
        }
        if (!job.failed && deadline !== Infinity) return false;
        job.cancel();
        local();
        return true;
      });
    } else {
      this.steps.push(local);
    }
    this.steps.push(() => this.addFloors());
    bandsOf(region).forEach((_, band) => this.steps.push(() => this.addWallBand(band)));
    this.steps.push(() => this.addRoofs());
    this.steps.push(() => this.addShells());
    this.steps.push(() => {
      this.structure = null;
      this.coolant = LiquidSurface.build(layout, 'coolant', region);
      if (this.coolant) this.root.add(this.coolant.mesh);
      this.water = LiquidSurface.build(layout, 'water', region, layout.stillwater || layout.floodline ? STILLWATER_WATER : WATER_PALETTE, layout.floodline);
      if (this.water) this.root.add(this.water.mesh);
    });
  }

  private addLitter(meshes: MeshLayers): void {
    if (!meshes.solid) return;
    this.litter = new Mesh(meshes.solid, SCATTER_MATERIAL);
    this.litter.name = 'floorScatter';
    this.litter.receiveShadow = true;
    this.root.add(this.litter);
  }

  private addFloors(): void {
    const structure = this.structure;
    if (!structure) return;
    if (this.pool) {
      const { solid, emissive, glass } = structure.floor;
      this.stand({ ground: solid, solid: null, emissive, glass }, 'seen');
      return;
    }
    const floor = layeredObject(structure.floor, { castShadow: false, materials: worldMaterials().ground });
    floor.name = 'floor';
    this.root.add(floor);
  }

  private addWallBand(band: number): void {
    const buildings = this.structure?.buildings[band];
    if (buildings && buildings.parts.count > 0) this.addBatch('buildings', buildings.tiles, new FadeBatch(buildings.parts, worldMaterials().walls, this.pool), this.walls);
  }

  private addPieces(name: string, parts: BatchParts): FadeBatch {
    const batch = new FadeBatch(parts, worldMaterials().walls, this.pool);
    batch.root.name = name;
    this.root.add(batch.root);
    this.batches.push(batch);
    return batch;
  }

  private addRoofs(): void {
    const roofs = this.structure?.roofs;
    if (!roofs || roofs.parts.count === 0) return;
    const batch = this.addPieces('roofs', roofs.parts);
    roofs.pieces.forEach(({ building, box }, index) => {
      widenArea(this.area, box);
      this.roofs.push({ building, box, batch, index, faded: false, hidden: false });
    });
  }

  private addShells(): void {
    const shells = this.structure?.shells;
    if (!shells || shells.parts.count === 0) return;
    const batch = this.addPieces('shells', shells.parts);
    shells.pieces.forEach((piece, index) => {
      widenArea(this.area, piece.box);
      this.shells.push({ ...piece, batch, index, hidden: false });
    });
  }

  placeObject(placement: ObjectPlacement, index: number): ObjectView | null {
    const before = this.objects.length;
    this.addObject(placement, index);
    freezeMatrices(this.root);
    this.root.stir();
    return this.objects.length > before ? (this.objects[this.objects.length - 1] ?? null) : null;
  }

  removeObject(instanceId: InstanceId): ObjectView | null {
    const at = this.objects.findIndex((view) => view.instanceId === instanceId);
    const view = this.objects[at];
    if (!view) return null;
    this.objects.splice(at, 1);
    view.group.removeFromParent();
    view.objectiveRing.removeFromParent();
    if (view.prop !== null) this.pool?.remove(view.prop);
    for (const light of this.objectLights.get(instanceId) ?? []) {
      const lightAt = this.lights.indexOf(light);
      if (lightAt >= 0) this.lights.splice(lightAt, 1);
    }
    this.objectLights.delete(instanceId);
    this.objectBeams.get(instanceId)?.removeFromParent();
    this.objectBeams.delete(instanceId);
    return view;
  }

  private addObject(placement: ObjectPlacement, index: number): void {
    const definition = this.content.worldObjects.get(placement.objectId);
    if (!definition) return;
    const seed = objectSeed(placement, index);
    const variant = objectVariant(seed);
    const { model } = definition;
    const facts = OBJECT_LIBRARY.factsOf(model, variant);
    const scale = definition.modelScale ?? 1;
    const origin = objectModelOrigin(placement, definition);
    const ground = objectGround(this.layout, placement);
    const lightsBefore = this.lights.length;
    this.addObjectLight(definition, placement, origin, ground, facts, scale, seed);
    if (this.lights.length > lightsBefore) this.objectLights.set(placement.instanceId, this.lights.slice(lightsBefore));
    this.addFootprint(definition, facts, placement, origin, ground, scale);
    const decor = !this.separateObjects && isStaticDecor(definition, facts);
    const merged = decor || (this.mergeBases && keepsItsBase(definition));
    if (merged && !this.received) this.decor.add(OBJECT_LIBRARY.meshesOf(model, variant).base, placement, definition);
    if (decor) return;

    const parts = OBJECT_LIBRARY.meshesOf(model, variant);
    const moving = OBJECT_LIBRARY.partsOf(model, variant);
    const group = new Group();
    group.position.set(origin.x, ground, origin.z);
    group.scale.setScalar(scale);
    group.rotation.y = OBJECT_FACING_YAW[placement.facing ?? 'south'];
    const { pool } = this;
    if (!pool && !merged) group.add(layeredObject(parts.base, { materials: worldMaterials().objects }));
    const animated = (pool ? [] : moving).map((part, index) => {
      const shape = layeredObject(parts.animated[index]!, { castShadow: false, materials: worldMaterials().objects });
      group.add(shape);
      return { shape, part };
    });
    group.userData.pick = { kind: 'object', instanceId: placement.instanceId };
    const height = facts.height * scale;
    if (definition.interactions.length > 0) group.add(this.pickProxy(definition, height, scale));

    const objectiveRing = new Mesh(OBJECTIVE_RING_GEOMETRY, this.ringMaterial);
    objectiveRing.rotation.x = -Math.PI / 2;
    objectiveRing.position.set(origin.x, ground + 0.02, origin.z);
    objectiveRing.visible = false;

    const { width, height: depth } = definition.footprint ?? { width: 1, height: 1 };
    widenArea(this.area, [origin.x - width / 2, 0, origin.z - depth / 2, origin.x + width / 2, 0, origin.z + depth / 2]);
    const cell = this.cellFor(placement.position);
    if (pool) {
      freezeMatrices(group);
      group.updateMatrixWorld(true);
    } else (cell?.group ?? this.root).add(group, objectiveRing);
    const prop = pool?.add(group.matrix, [{ meshes: parts.base, part: null, casting: 'both' }, ...moving.map((part, index) => ({ meshes: parts.animated[index]!, part, casting: 'seen' as const }))], seed) ?? null;
    this.objects.push({ instanceId: placement.instanceId, placement, definition, group, objectiveRing, height, ground, animated, seed, prop, paint: paintOf(parts.base), cell });
  }

  private pickProxy(definition: WorldObjectDefinition, height: number, scale: number): Mesh {
    const { width, height: depth } = definition.footprint ?? { width: 1, height: 1 };
    const proxy = new Mesh(PICK_PROXY_GEOMETRY, PICK_PROXY_MATERIAL);
    proxy.name = 'pick-proxy';
    proxy.visible = false;
    proxy.scale.set((width + PICK_PROXY_PAD) / scale, Math.max(PICK_PROXY_MIN_HEIGHT, height + PICK_PROXY_PAD) / scale, (depth + PICK_PROXY_PAD) / scale);
    return proxy;
  }

  private addFootprint(definition: WorldObjectDefinition, facts: ObjectFacts, placement: ObjectPlacement, origin: { x: number; z: number }, ground: number, scale: number): void {
    const box = facts.footing;
    if (!box || definition.door || facts.height < SHADOW_MIN_HEIGHT) return;
    const yaw = OBJECT_FACING_YAW[placement.facing ?? 'south'];
    const centre = new Vector3((box.min[0] + box.max[0]) / 2, 0, (box.min[1] + box.max[1]) / 2).multiplyScalar(scale).applyAxisAngle(UP, yaw);
    const across = (box.max[0] - box.min[0]) * scale;
    const along = (box.max[1] - box.min[1]) * scale;
    const turned = Math.abs(Math.sin(yaw)) > 0.5;
    this.footprints.push({ x: origin.x + centre.x, y: ground, z: origin.z + centre.z, width: turned ? along : across, depth: turned ? across : along });
  }

  private addObjectLight(definition: WorldObjectDefinition, placement: ObjectPlacement, origin: { x: number; z: number }, ground: number, facts: ObjectFacts, scale: number, seed: number): void {
    const { glow } = facts;
    if (!definition.light && !glow) return;
    const local = glow ? new Vector3(...glow.centre) : new Vector3(0, facts.height + 0.2, 0);
    const position = local.multiplyScalar(scale).applyAxisAngle(UP, OBJECT_FACING_YAW[placement.facing ?? 'south']).add(new Vector3(origin.x, ground, origin.z));
    if (definition.light) {
      this.lights.push({ position, color: hex(definition.light.color), intensity: definition.light.intensity, radius: definition.light.radius, flicker: definition.light.flicker ?? false, seed });
      if (definition.light.beam) {
        const beam = createLightBeam(position, hex(definition.light.color), definition.light.beam, ground);
        this.objectBeams.set(placement.instanceId, beam);
        this.root.add(beam);
      }
    } else if (glow) {
      this.lights.push({ position, color: glow.color, intensity: GLOW_INTENSITY, radius: Math.min(GLOW_MAX_RADIUS, GLOW_MIN_RADIUS + glow.size * scale * 1.5), flicker: false, seed });
    }
  }

  private buildDecor(band: number): void {
    const merged = this.received ? this.received.decor.find((entry) => entry.band === band)?.meshes : this.decor.take(band);
    if (!merged) return;
    if (this.pool) {
      this.stand(merged, 'both');
      return;
    }
    const decor = layeredObject(merged, { materials: worldMaterials().objects });
    decor.name = 'decor';
    this.root.add(decor);
  }

  private stand(meshes: PoolLayers, casting: Casting): void {
    this.still.push(this.pool!.add(new Matrix4(), [{ meshes, part: null, casting, owned: true }], 0));
  }

  show(): void {
    for (const prop of this.still) this.pool?.setState(prop, 0, 0);
    for (const batch of this.batches) batch.show();
  }

  private buildFixtures(): void {
    if (this.fixtureTiles.length > 0) this.addBatch('wallFixtures', this.fixtureTiles, new FadeBatch(this.fixtureSheet.parts(), worldMaterials().walls, this.pool), this.fixtures);
  }

  private addSconce(spot: SconceSpot): void {
    const ground = groundAt(this.layout, spot.floor.x, spot.floor.y);
    this.fixtureSheet.stamp(stampOf(PIECE.lamp(spot.failing)), { x: spot.wall.x, y: ground, z: spot.wall.y, turn: SIDES.indexOf(AWAY_FROM_WALL[spot.facing]) as Turn, out: FACE_OUT });
    this.fixtureSheet.close();
    this.fixtureTiles.push(spot.wall);
    const step = FACING_STEP[spot.facing];
    const reach = 0.5 - SCONCE_LIGHT_OFFSET;
    this.lights.push({
      position: new Vector3(spot.floor.x + step.x * reach, LAMP_HEIGHT + ground, spot.floor.y + step.y * reach),
      color: spot.color ?? (spot.failing ? FAILING_LIGHT_COLOR : SCONCE_LIGHT_COLOR),
      intensity: spot.intensity,
      radius: spot.radius,
      flicker: spot.flicker,
      seed: spot.seed,
    });
  }
}
