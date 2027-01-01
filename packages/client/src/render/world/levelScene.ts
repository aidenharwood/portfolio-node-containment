import {
  CLINIC,
  SOMEBODY_ELSES_DREAM,
  type SelfState,
  assemblyInstanceOf,
  CHUNK_SIZE,
  chunkKey,
  doorKeyOf,
  chunkKeyOf,
  chunkOf,
  type ChunkCoord,
  type ChunkKey,
  type InstanceId,
  type LevelId,
  type ObjectPlacement,
  type TilePoint,
  type GameContent,
  GAME_CONTENT,
} from '@containment/shared';
import { AdditiveBlending, Group, MathUtils, Mesh, MeshBasicMaterial, type Vector3 } from 'three';
import type { DrawnZone } from '../../state/worldState.ts';
import { chunkSignature, objectChanges, type ChunkSignature } from './chunkSignature.ts';
import { planWallLighting, type FillLight, type SconceSpot, type WallLighting } from './wallLights.ts';
import { FloodlineHarbour } from './floodlineHarbour.ts';
import { createPropPool } from '../gpu/backend.ts';
import { PROP_DEPLETED, PROP_HIDDEN, PROP_USED } from './propPool.ts';
import { freezeMatrices } from './frozenMatrices.ts';
import { buildChunkPlaceholder } from './chunkPlaceholder.ts';
import { ownedLayoutOf } from './chunkStructure.ts';
import type { OwnedLayout } from './ownedLayout.ts';
import { WIDE_FOOTPRINT } from './objectMeshes.ts';
import type { Sight } from './sight.ts';
import { areaAround, areasMeet, roofPlanOf, segmentHitsBox, widenArea, type Point3 } from './roofs.ts';
import { STREET_PLANE, StoreyCut, type ActivePlane, type ShelledChunk } from './storeyCut.ts';
import { chunkMesherPool, type ChunkMesherPool } from './chunkMesher.ts';
import { ChunkView, chunkRegion, isDrawn, type ChunkContents, type IndexedPlacement, type LightSource, type ObjectView, type WallPiece } from './chunkView.ts';
import { isConstrained, isInterpreted, isShortOnMemory } from '../../state/deviceBudget.ts';
import { WINDOW_EDGE } from '../sky/air.ts';
import { playPart } from '../../lowpoly/partMotion.ts';

export type { LightSource, ObjectView, WallPiece } from './chunkView.ts';

export interface DoorView {
  readonly open: ReadonlySet<string>;
  readonly self: TilePoint | null;
}

const DOOR_OPEN_RANGE = 2.6;

const REST = 1e-3;

const eased = (from: number, to: number, share: number): number => (Math.abs(to - from) < REST ? to : from + (to - from) * share);

const doorGroupOf = (view: ObjectView): string => assemblyInstanceOf(view.instanceId) ?? view.instanceId;
const FADE_RADIUS = 1.4;
const FADE_REACH = 7;
const FADE_LINGER = 0.35;
const ROOF_FEET = 0.7;
const CUT_MARGIN = FADE_REACH + FADE_RADIUS + 2 * FADE_LINGER;
const EYE_MARGIN = 1;
const STILL_SIGHT = 1e-6;
const DEPLETED_HEIGHT = 0.35;
export const BUILD_RADIUS = 1;
const RETAIN_RADIUS = 2;
const BUILD_BUDGET_MS = 5;
const BUILD_BUDGET_SHARE = 0.3;
export const HIDDEN_BUDGET_MS = 40;
const SETTLE_DELAY_MS = 300;
const CENTRE_BUDGET_SCALE = 3;
const PLACEHOLDERS_PER_FRAME = 2;
const STAND_IN_RADIUS = Math.ceil(WINDOW_EDGE / CHUNK_SIZE) + 1;
const NO_REGION = { x: 0, y: 0, width: 0, height: 0 };
const NO_CONTENTS: ChunkContents = { objects: [], sconces: [], fills: [] };

export const PREFETCH_RADIUS = 1;
const HEADING_EASE = 0.2;
const HEADING_MIN = 0.3;
const AHEAD_ALIGNMENT = 0.45;
const AHEAD_WEIGHT = 1.5;

interface CutState {
  readonly inside: number | null;
  readonly beneath: boolean;
  readonly roofsShown: boolean;
}

interface LastSight {
  readonly camera: Vector3;
  readonly focus: Vector3;
  readonly self: string;
  readonly cut: CutState;
  readonly storeysShown: boolean;
  readonly plane: ActivePlane;
  readonly views: readonly ChunkView[];
}

export interface StreamReach {
  readonly build: number;
  readonly retain: number;
  readonly ahead?: number;
  readonly keep?: number;
  readonly standIn?: number;
}

export interface DeviceReach {
  readonly workers: boolean;
  readonly constrained: boolean;
  readonly shortOnMemory: boolean;
}

const DEFAULT_REACH: StreamReach = { build: BUILD_RADIUS, retain: RETAIN_RADIUS, ahead: PREFETCH_RADIUS, standIn: STAND_IN_RADIUS };
const WORKER_REACH: StreamReach = { build: 3, retain: 4, ahead: 1, standIn: STAND_IN_RADIUS };
const CONSTRAINED_REACH: StreamReach = { build: 2, retain: 3, ahead: 0, keep: 28, standIn: STAND_IN_RADIUS };
const SMALL_REACH: StreamReach = { build: BUILD_RADIUS, retain: RETAIN_RADIUS, ahead: 0, keep: 12, standIn: STAND_IN_RADIUS };

export function streamReachFor({ workers, constrained, shortOnMemory }: DeviceReach): StreamReach {
  if (constrained) return workers && !shortOnMemory ? CONSTRAINED_REACH : SMALL_REACH;
  return workers ? WORKER_REACH : DEFAULT_REACH;
}

export const buildBudgetFor = (frameSeconds: number): number => MathUtils.clamp(frameSeconds * 1000 * BUILD_BUDGET_SHARE, BUILD_BUDGET_MS, HIDDEN_BUDGET_MS);

function groupByChunk<T>(entries: readonly T[], positionOf: (entry: T) => TilePoint): Map<ChunkKey, T[]> {
  const grouped = new Map<ChunkKey, T[]>();
  for (const entry of entries) {
    const key = chunkKeyOf(positionOf(entry));
    const bucket = grouped.get(key) ?? [];
    bucket.push(entry);
    grouped.set(key, bucket);
  }
  return grouped;
}

const chunkDistance = (a: ChunkCoord, b: ChunkCoord): number => Math.max(Math.abs(a.cx - b.cx), Math.abs(a.cy - b.cy));

const shipped = (zone: DrawnZone): boolean => GAME_CONTENT.levels.get(zone.definition.id) === zone.definition;

export class LevelScene {
  readonly root = new Group();
  readonly objects = new Map<InstanceId, ObjectView>();
  private zone: DrawnZone;
  private readonly chunks = new Map<ChunkKey, { readonly coord: ChunkCoord; readonly view: ChunkView }>();
  private objectsByChunk: Map<ChunkKey, IndexedPlacement[]>;
  private sconcesByChunk: Map<ChunkKey, SconceSpot[]>;
  private fillsByChunk: Map<ChunkKey, FillLight[]>;
  private lighting: WallLighting;
  private readonly signatures = new Map<ChunkKey, ChunkSignature>();
  private readonly shown = new Map<ChunkKey, ChunkSignature>();
  private readonly retiring = new Map<ChunkKey, ChunkView>();
  private settleAfter = 0;
  private readonly editable: boolean;
  private readonly releaseArrays: boolean;
  private readonly content: GameContent | undefined;
  private deferredCentre: ChunkKey | null = null;
  private roofsShown = true;
  private storeysShown = true;
  private plane = STREET_PLANE;
  private storeyCut: StoreyCut | null = null;
  private awaitingPaint = false;
  private pendingNearby = true;
  private readonly placeholders = new Map<ChunkKey, { readonly coord: ChunkCoord; readonly group: Group }>();
  private readonly standIns = new Map<ChunkKey, { readonly coord: ChunkCoord; readonly group: Group }>();
  private lastFocus: TilePoint | null = null;
  private heading = { x: 0, y: 0 };
  private centre: ChunkCoord | null = null;
  private mesher: ChunkMesherPool | null;
  private streamed: StreamReach = DEFAULT_REACH;
  private readonly harbour?: FloodlineHarbour;
  private readonly pool = createPropPool();
  private placed: readonly ObjectPlacement[] = [];
  private placedView: ChunkView | null = null;
  private joined: readonly ChunkView[] | null = null;
  private shining: readonly LightSource[] | null = null;
  private cut: CutState = { inside: null, beneath: false, roofsShown: true };
  private lastSight: LastSight | null = null;
  private readonly ringMaterial = new MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });

  constructor(zone: DrawnZone, options: { readonly editable?: boolean; readonly content?: GameContent; readonly workers?: boolean; readonly releaseArrays?: boolean } = {}) {
    this.root.matrixAutoUpdate = false;
    if (this.pool) this.root.add(this.pool.root);
    this.zone = zone;
    this.content = options.content;
    if (zone.definition.id === 'floodline') {
      this.harbour = new FloodlineHarbour(zone.layout);
      this.root.add(this.harbour.root);
    }
    this.editable = options.editable ?? false;
    this.releaseArrays = options.releaseArrays ?? (!this.editable && isConstrained());
    this.mesher = (!this.editable || options.workers === true) && shipped(zone) ? chunkMesherPool() : null;
    this.lighting = planWallLighting(zone);
    this.objectsByChunk = groupByChunk(zone.definition.objects.map((placement, index) => ({ placement, index })), ({ placement }) => placement.position);
    this.sconcesByChunk = groupByChunk(this.lighting.sconces, (spot) => spot.floor);
    this.fillsByChunk = groupByChunk(this.lighting.fills, (fill) => fill.position);
  }

  private get owned(): OwnedLayout {
    return ownedLayoutOf(this.zone.definition, this.zone.layout, this.content);
  }

  get levelId(): LevelId {
    return this.zone.definition.id;
  }

  draws({ definition, layout }: DrawnZone): boolean {
    return this.zone.definition === definition && this.zone.layout === layout;
  }

  showPlaced(placements: readonly ObjectPlacement[]): void {
    if (placements === this.placed) return;
    const before = new Set(this.placed.map(({ instanceId }) => instanceId));
    const after = new Set(placements.map(({ instanceId }) => instanceId));
    this.placed = placements;
    this.rejoin();
    const view = this.placedView ?? this.createPlacedView();
    for (const instanceId of before) {
      if (after.has(instanceId)) continue;
      view.removeObject(instanceId);
      this.objects.delete(instanceId);
    }
    placements.forEach((placement, index) => {
      if (before.has(placement.instanceId)) return;
      const object = view.placeObject(placement, index);
      if (object) this.objects.set(object.instanceId, object);
    });
  }

  private rejoin(): void {
    this.joined = null;
    this.shining = null;
  }

  private createPlacedView(): ChunkView {
    const view = new ChunkView(this.zone, NO_REGION, NO_CONTENTS, this.ringMaterial, { separateObjects: true, pool: this.pool, ...(this.content ? { content: this.content } : {}) });
    view.build(Infinity);
    this.root.add(view.root);
    this.placedView = view;
    return view;
  }

  standBeneath(plane: ActivePlane): void {
    this.plane = plane;
  }

  hasDrawn(key: ChunkKey): boolean {
    return this.displayed(key) !== null;
  }

  get centreDrawn(): boolean {
    return this.centre !== null && this.hasDrawn(chunkKey(this.centre));
  }

  canPatch(zone: DrawnZone): boolean {
    return this.editable && zone.layout.width === this.zone.layout.width && zone.layout.height === this.zone.layout.height && zone.definition.id === this.zone.definition.id;
  }

  patch(zone: DrawnZone): { readonly rebuilt: number; readonly patched: number; readonly settling: number } {
    this.rejoin();
    const lighting = planWallLighting(zone);
    type Plan = { readonly key: ChunkKey; readonly coord: ChunkCoord; readonly mode: 'rebuild' | 'objects' | 'settle'; readonly next: ChunkSignature };
    const plans: Plan[] = [];
    for (const key of new Set([...this.chunks.keys(), ...this.retiring.keys()])) {
      const entry = this.chunks.get(key);
      const displayed = this.displayed(key);
      if (!displayed || !entry) {
        if (entry && !displayed) {
          entry.view.dispose();
          this.chunks.delete(key);
          this.signatures.delete(key);
        }
        continue;
      }
      const before = this.shown.get(key);
      const next = chunkSignature(zone, entry.coord, lighting);
      if (!before || before.tiles !== next.tiles) plans.push({ key, coord: entry.coord, mode: 'rebuild', next });
      else {
        const changes = objectChanges(before, next);
        if (changes.added.length > 0 || changes.removed.length > 0) plans.push({ key, coord: entry.coord, mode: 'objects', next });
        else if (before.settle !== next.settle || !entry.view.ready) plans.push({ key, coord: entry.coord, mode: 'settle', next });
      }
    }
    this.zone = zone;
    this.storeyCut = null;
    if (!shipped(zone)) this.mesher = null;
    this.lighting = lighting;
    this.objectsByChunk = groupByChunk(zone.definition.objects.map((placement, index) => ({ placement, index })), ({ placement }) => placement.position);
    this.sconcesByChunk = groupByChunk(lighting.sconces, (spot) => spot.floor);
    this.fillsByChunk = groupByChunk(lighting.fills, (fill) => fill.position);
    for (const plan of plans) {
      const displayed = this.displayed(plan.key);
      const before = this.shown.get(plan.key);
      if (plan.mode === 'objects' && displayed && before) {
        const { removed, added } = objectChanges(before, plan.next);
        for (const placement of removed) {
          const view = displayed.removeObject(placement.instanceId);
          if (view && this.objects.get(view.instanceId) === view) this.objects.delete(view.instanceId);
        }
        for (const { placement, index } of added) {
          const view = displayed.placeObject(placement, index);
          if (view) this.objects.set(view.instanceId, view);
        }
        this.shown.set(plan.key, { ...before, objects: plan.next.objects });
      }
      const building = this.chunks.get(plan.key)?.view;
      if (building && building === displayed) this.retiring.set(plan.key, building);
      else building?.dispose();
      this.chunks.delete(plan.key);
      this.signatures.delete(plan.key);
      const fresh = this.ensureChunk(plan.coord);
      if (!fresh) this.retire(plan.key);
      else if (plan.mode === 'rebuild') this.buildChunk(fresh, Infinity);
    }
    this.settleAfter = performance.now() + SETTLE_DELAY_MS;
    const count = (mode: Plan['mode']): number => plans.filter((plan) => plan.mode === mode).length;
    return { rebuilt: count('rebuild'), patched: count('objects'), settling: count('objects') + count('settle') };
  }

  private displayed(key: ChunkKey): ChunkView | null {
    const retiring = this.retiring.get(key);
    if (retiring) return retiring;
    const view = this.chunks.get(key)?.view;
    return view?.ready ? view : null;
  }

  private retire(key: ChunkKey): void {
    const old = this.retiring.get(key);
    if (!old) return;
    this.retiring.delete(key);
    this.rejoin();
    if (!this.chunks.has(key)) this.shown.delete(key);
    for (const object of old.objects) if (this.objects.get(object.instanceId) === object) this.objects.delete(object.instanceId);
    old.dispose();
  }

  get loading(): boolean {
    return this.pendingNearby;
  }

  get pendingChunks(): number {
    const centre = this.centre;
    if (!centre) return 0;
    const radius = this.streamed.build;
    let pending = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const coord = { cx: centre.cx + dx, cy: centre.cy + dy };
        const entry = this.chunks.get(chunkKey(coord));
        if (entry ? !entry.view.ready : chunkRegion(coord, this.zone) !== null) pending++;
      }
    }
    return pending;
  }

  get drawnChunks(): ChunkCoord[] {
    const drawn = new Map<ChunkKey, ChunkCoord>();
    for (const [key, { coord }] of this.placeholders) drawn.set(key, coord);
    for (const [key, { coord, view }] of this.chunks) if (view.ready) drawn.set(key, coord);
    for (const [key, view] of this.retiring) drawn.set(key, chunkOf({ x: view.region.x, y: view.region.y }));
    return [...drawn.values()];
  }

  get builtChunks(): readonly ChunkKey[] {
    return [...this.chunks].filter(([, { view }]) => view.ready).map(([key]) => key);
  }

  private darkWards = 0;

  private blackedOut(x:number,z:number): boolean {
    if (!this.darkWards || z>=31) return false;
    if (z<=12) return this.darkWards>=2;
    return x<17 || (x>28 && this.darkWards>=3);
  }

  get lights(): readonly LightSource[] {
    const lights = (this.shining ??= this.joinedViews().flatMap((view) => view.lights));
    return this.darkWards ? lights.filter(l=>!this.blackedOut(l.position.x,l.position.z)) : lights;
  }

  stream(focus: TilePoint, budgetMs = BUILD_BUDGET_MS, reachOverride?: StreamReach): void {
    const reach = reachOverride ?? streamReachFor({ workers: this.mesher !== null, constrained: isConstrained(), shortOnMemory: isShortOnMemory() });
    const centre = chunkOf({ x: Math.round(focus.x), y: Math.round(focus.y) });
    this.centre = centre;
    this.streamed = reach;
    this.followHeading(focus);
    const centreView = this.ensureChunk(centre);
    if (this.mesher && this.root.visible && centreView && !centreView.ready && !this.displayed(chunkKey(centre))) this.placeholderFor(centre);
    if (!this.mesher && centreView && !centreView.ready && !this.retiring.has(chunkKey(centre)) && !this.placeholders.has(chunkKey(centre))) {
      const key = chunkKey(centre);
      if (this.deferredCentre !== key) {
        this.deferredCentre = key;
        this.awaitingPaint = true;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          this.awaitingPaint = false;
        }));
      }
      if (this.awaitingPaint) {
        this.pendingNearby = true;
        return;
      }
      this.buildChunk(centreView, Infinity);
    }
    this.deferredCentre = null;
    const neighbours: ChunkCoord[] = [];
    for (let dy = -reach.build; dy <= reach.build; dy++) {
      for (let dx = -reach.build; dx <= reach.build; dx++) neighbours.push({ cx: centre.cx + dx, cy: centre.cy + dy });
    }
    const centreWaiting = centreView !== null && !centreView.ready && !this.retiring.has(chunkKey(centre));
    const deadline = performance.now() + budgetMs * (centreWaiting ? CENTRE_BUDGET_SCALE : 1);
    const settling = performance.now() >= this.settleAfter;
    const queue = [...neighbours, ...this.aheadOf(centre, reach)];
    queue.sort((a, b) => this.priorityOf(a) - this.priorityOf(b));
    if (this.mesher) for (const coord of queue) this.ensureChunk(coord);
    for (const coord of queue) {
      if (performance.now() >= deadline) break;
      if (!settling && this.retiring.has(chunkKey(coord))) continue;
      const view = this.ensureChunk(coord);
      if (view && !view.ready) this.buildChunk(view, deadline);
    }
    this.pendingNearby = neighbours.some((coord) => {
      if (chunkDistance(coord, centre) > BUILD_RADIUS) return false;
      const entry = this.chunks.get(chunkKey(coord));
      return entry ? !entry.view.ready : chunkRegion(coord, this.zone) !== null;
    });
    for (const [key, { coord, view }] of this.chunks) {
      if (chunkDistance(coord, centre) > reach.retain) this.drop(key, view);
    }
    if (reach.keep !== undefined && this.chunks.size > reach.keep) this.dropSpare(reach.keep, queue);
    if (this.root.visible || !this.pendingNearby) this.showPlaceholders(queue, reach.standIn === undefined ? [] : this.distantOf(centre, reach.standIn, queue), deadline);
  }

  rebuildAfterContextRestored(): void {
    if (!this.releaseArrays) return;
    for (const [key, { view }] of this.chunks) this.drop(key, view);
  }

  private dropSpare(keep: number, wanted: readonly ChunkCoord[]): void {
    const kept = new Set(wanted.map(chunkKey));
    const spare = [...this.chunks].filter(([key]) => !kept.has(key)).sort((a, b) => this.priorityOf(b[1].coord) - this.priorityOf(a[1].coord));
    for (const [key, { view }] of spare.slice(0, this.chunks.size - keep)) this.drop(key, view);
  }

  private drop(key: ChunkKey, view: ChunkView): void {
    for (const object of view.objects) this.objects.delete(object.instanceId);
    view.dispose();
    this.chunks.delete(key);
    this.rejoin();
    this.signatures.delete(key);
    this.shown.delete(key);
    this.retire(key);
  }

  private aheadOf(centre: ChunkCoord, reach: StreamReach): ChunkCoord[] {
    const ahead = Math.min(reach.ahead ?? 0, reach.retain - reach.build);
    const strength = Math.hypot(this.heading.x, this.heading.y);
    if (ahead <= 0 || strength < HEADING_MIN) return [];
    const out: ChunkCoord[] = [];
    const outer = reach.build + ahead;
    for (let dy = -outer; dy <= outer; dy++) {
      for (let dx = -outer; dx <= outer; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= reach.build) continue;
        if ((dx * this.heading.x + dy * this.heading.y) / (Math.hypot(dx, dy) * strength) < AHEAD_ALIGNMENT) continue;
        out.push({ cx: centre.cx + dx, cy: centre.cy + dy });
      }
    }
    return out;
  }

  private priorityOf(coord: ChunkCoord): number {
    const centre = this.centre;
    if (!centre) return 0;
    const dx = coord.cx - centre.cx;
    const dy = coord.cy - centre.cy;
    if (dx === 0 && dy === 0) return -Infinity;
    return Math.hypot(dx, dy) - AHEAD_WEIGHT * (dx * this.heading.x + dy * this.heading.y);
  }

  private followHeading(focus: TilePoint): void {
    const last = this.lastFocus;
    this.lastFocus = { x: focus.x, y: focus.y };
    if (!last) return;
    const dx = focus.x - last.x;
    const dy = focus.y - last.y;
    const length = Math.hypot(dx, dy);
    if (length < 1e-3) return;
    if (length > 2 * CHUNK_SIZE) {
      this.heading = { x: 0, y: 0 };
      return;
    }
    this.heading = { x: this.heading.x + (dx / length - this.heading.x) * HEADING_EASE, y: this.heading.y + (dy / length - this.heading.y) * HEADING_EASE };
  }

  private distantOf(centre: ChunkCoord, radius: number, near: readonly ChunkCoord[]): ChunkCoord[] {
    const nearby = new Set(near.map(chunkKey));
    const out: ChunkCoord[] = [];
    const first = chunkOf({ x: 0, y: 0 });
    const last = chunkOf({ x: this.zone.layout.width - 1, y: this.zone.layout.height - 1 });
    for (let cy = Math.max(first.cy, centre.cy - radius); cy <= Math.min(last.cy, centre.cy + radius); cy++) {
      for (let cx = Math.max(first.cx, centre.cx - radius); cx <= Math.min(last.cx, centre.cx + radius); cx++) {
        if (!nearby.has(chunkKey({ cx, cy }))) out.push({ cx, cy });
      }
    }
    return out.sort((a, b) => this.priorityOf(a) - this.priorityOf(b));
  }

  private showPlaceholders(near: readonly ChunkCoord[], distant: readonly ChunkCoord[], deadline: number): void {
    const keep = new Set([...near, ...distant].map(chunkKey));
    for (const key of [...this.placeholders.keys()]) {
      if (keep.has(key) && !this.displayed(key)) continue;
      this.dropPlaceholder(key);
    }
    for (const [key, { group }] of this.standIns) if (!keep.has(key)) this.forgetStandIn(key, group);
    let allowance = this.placeholders.size === 0 ? Infinity : PLACEHOLDERS_PER_FRAME;
    for (const coord of near) {
      if (allowance <= 0) return;
      const key = chunkKey(coord);
      if (this.placeholders.has(key) || this.displayed(key)) continue;
      allowance--;
      this.placeholderFor(coord);
    }
    for (const coord of distant) {
      const key = chunkKey(coord);
      if (this.placeholders.has(key) || this.displayed(key)) continue;
      if (!this.standIns.has(key) && performance.now() >= deadline) return;
      this.placeholderFor(coord);
    }
  }

  private placeholderFor(coord: ChunkCoord): void {
    const key = chunkKey(coord);
    if (this.placeholders.has(key)) return;
    const standIn = this.standIns.get(key) ?? this.buildStandIn(coord);
    if (!standIn) return;
    this.placeholders.set(key, standIn);
    this.root.add(standIn.group);
  }

  private buildStandIn(coord: ChunkCoord): { readonly coord: ChunkCoord; readonly group: Group } | null {
    const region = chunkRegion(coord, this.zone);
    const layout = this.owned;
    if (!region || layout.aloft) return null;
    const group = buildChunkPlaceholder(layout, region);
    if (!group) return null;
    freezeMatrices(group);
    const standIn = { coord, group };
    if (!this.editable) this.standIns.set(chunkKey(coord), standIn);
    return standIn;
  }

  private dropPlaceholder(key: ChunkKey): void {
    const placeholder = this.placeholders.get(key);
    if (!placeholder) return;
    placeholder.group.removeFromParent();
    this.placeholders.delete(key);
    if (!this.standIns.has(key)) this.disposeStandIn(placeholder.group);
  }

  private forgetStandIn(key: ChunkKey, group: Group): void {
    this.standIns.delete(key);
    this.disposeStandIn(group);
  }

  private disposeStandIn(group: Group): void {
    group.traverse((child) => {
      if (child instanceof Mesh) child.geometry.dispose();
    });
  }

  get placeholderChunks(): readonly ChunkKey[] {
    return [...this.placeholders.keys()];
  }

  private joinedViews(): readonly ChunkView[] {
    if (this.joined) return this.joined;
    const built = [...this.chunks.values()].filter(({ view }) => view.ready).map(({ view }) => view);
    return (this.joined = [...built, ...(this.placedView ? [this.placedView] : []), ...this.retiring.values()]);
  }

  private buildChunk(view: ChunkView, deadline: number): void {
    if (!view.build(deadline)) return;
    this.rejoin();
    const key = chunkKeyOf({ x: view.region.x, y: view.region.y });
    this.retire(key);
    const signature = this.signatures.get(key);
    if (signature) this.shown.set(key, signature);
    this.root.add(view.root);
    view.show();
    this.dropPlaceholder(key);
    for (const object of view.objects) this.objects.set(object.instanceId, object);
  }

  update(time: number, objectiveObjectIds: ReadonlySet<string>, depletedObjects: ReadonlySet<string>, usedObjects: ReadonlySet<string>, doors: DoorView, self?: SelfState | null): void {
    if (this.zone.definition.id === CLINIC) {
      const step = self?.quests[SOMEBODY_ELSES_DREAM]?.stepId;
      this.darkWards = step === 'blink' || step === 'bed' ? 3 : self?.relay?.next ?? 0;
    }
    this.harbour?.update(time);
    const nearDoors = new Set<string>();
    if (doors.self) {
      for (const view of this.objects.values()) {
        if (!view.definition.door) continue;
        if (Math.hypot(doors.self.x - view.placement.position.x, doors.self.y - view.placement.position.y) <= DOOR_OPEN_RANGE) nearDoors.add(doorGroupOf(view));
      }
    }
    for (const view of this.objects.values()) {
      if (view.definition.door) this.slideDoor(view, doors, nearDoors);
      const depleted = depletedObjects.has(view.instanceId);
      const used = usedObjects.has(view.instanceId) || this.blackedOut(view.placement.position.x,view.placement.position.y);
      if (view.animated.length > 0 && isDrawn(view)) for (const { shape, part } of view.animated) {
        playPart(part, shape, time, view.seed, used);
        if (depleted) shape.visible = false;
        if (!shape.visible) continue;
        shape.updateMatrix();
        shape.updateMatrixWorld(true);
      }
      const baseScale = view.definition.modelScale ?? 1;
      const targetHeight = baseScale * (depleted ? DEPLETED_HEIGHT : 1);
      if (view.group.scale.y !== targetHeight) {
        view.group.scale.y = eased(view.group.scale.y, targetHeight, 0.12);
        this.moved(view);
      }
      if (view.prop !== null) this.pool?.setState(view.prop, (view.group.visible ? 0 : PROP_HIDDEN) | (depleted ? PROP_DEPLETED : 0) | (used ? PROP_USED : 0), time);
      const isObjective = !depleted && !used && objectiveObjectIds.has(view.definition.id) && !(view.definition.countsAs && assemblyInstanceOf(view.instanceId));
      if (view.prop !== null && isObjective !== view.objectiveRing.visible) {
        if (isObjective) this.root.add(view.objectiveRing);
        else view.objectiveRing.removeFromParent();
      }
      view.objectiveRing.visible = isObjective;
      if (isObjective) {
        const pulse = 1 + Math.sin(time * 3 + view.seed) * 0.08;
        view.objectiveRing.scale.set(pulse, pulse, 1);
        view.objectiveRing.updateMatrix();
        view.objectiveRing.updateMatrixWorld(true);
      }
    }
    for (const view of this.joinedViews()) view.update(time);
    this.pool?.tick(time);
    this.ringMaterial.opacity = 0.55 + Math.sin(time * 3) * 0.3;
  }

  private slideDoor(view: ObjectView, doors: DoorView, nearDoors: ReadonlySet<string>): void {
    const target = nearDoors.has(doorGroupOf(view)) && doors.open.has(doorKeyOf(view.definition)) ? view.ground - view.height - 0.05 : view.ground;
    if (view.group.position.y === target) return;
    view.group.position.y = eased(view.group.position.y, target, 0.14);
    this.moved(view);
  }

  private moved({ group, prop }: ObjectView): void {
    group.updateMatrix();
    group.updateMatrixWorld(true);
    if (prop === null) return;
    this.pool?.place(prop, group.matrix);
  }

  showRoofs(on: boolean): void {
    this.roofsShown = on;
  }

  showStoreysAbove(on: boolean): void {
    this.storeysShown = on;
  }

  private cutStateFor(inside: number | null, beneath: boolean): CutState {
    const { cut, roofsShown } = this;
    if (cut.inside === inside && cut.beneath === beneath && cut.roofsShown === roofsShown) return cut;
    return (this.cut = { inside, beneath, roofsShown });
  }

  private sawThis(camera: Vector3, focus: Vector3, self: string, cut: CutState, views: readonly ChunkView[]): boolean {
    const { lastSight: last, plane, storeysShown } = this;
    const same = last !== null && plane.storey === 0 && last.self === self && last.cut === cut && last.plane === plane && last.storeysShown === storeysShown && last.views === views
      && last.camera.distanceToSquared(camera) < STILL_SIGHT && last.focus.distanceToSquared(focus) < STILL_SIGHT;
    if (!same) this.lastSight = { camera: camera.clone(), focus: focus.clone(), self, cut, storeysShown, plane, views };
    return same;
  }

  updateCutaway(camera: Vector3, focus: Vector3, self: TilePoint | null = { x: Math.round(focus.x), y: Math.round(focus.z) }): void {
    const views = this.joinedViews();
    const beneath = this.plane.storey > 0;
    const inside = self && !beneath ? (roofPlanOf(this.owned).buildingAt(self)?.id ?? null) : null;
    const cut = this.cutStateFor(inside, beneath);
    if (this.sawThis(camera, focus, self ? `${self.x},${self.y}` : '', cut, views)) return;
    const feet = { x: focus.x, y: focus.y - ROOF_FEET, z: focus.z };
    const reached = areaAround([camera], EYE_MARGIN);
    widenArea(reached, [focus.x - CUT_MARGIN, 0, focus.z - CUT_MARGIN, focus.x + CUT_MARGIN, 0, focus.z + CUT_MARGIN]);
    const shelled: ShelledChunk[] = [];
    for (const view of views) {
      view.hideLitterFrom(camera);
      const far = !areasMeet(reached, view.area);
      if (view.shells.length > 0) shelled.push({ key: chunkKeyOf(view.region), shells: view.shells, far });
      if (far && view.cutFor === cut) continue;
      view.cutFor = far ? cut : null;
      this.cutView(view, camera, focus, feet, cut);
    }
    if (shelled.length > 0) (this.storeyCut ??= new StoreyCut(this.owned)).update(shelled, this.plane, camera, focus, feet.y, self, this.storeysShown);
    for (const view of views) view.applyFades();
  }

  private cutView(view: ChunkView, camera: Vector3, focus: Vector3, feet: Point3, { inside, beneath, roofsShown }: CutState): void {
    const toCameraX = camera.x - focus.x;
    const toCameraZ = camera.z - focus.z;
    const length = Math.sqrt(toCameraX * toCameraX + toCameraZ * toCameraZ) || 1;
    const fadeWhatBlocks = (pieces: readonly WallPiece[]): void => {
      for (const piece of pieces) {
        const linger = piece.faded ? FADE_LINGER : 0;
        const offsetX = piece.tile.x - focus.x;
        const offsetZ = piece.tile.y - focus.z;
        const along = (offsetX * toCameraX + offsetZ * toCameraZ) / length;
        const shouldFade = !beneath && along > -linger && along < FADE_REACH + linger
          && Math.abs(offsetX * toCameraZ - offsetZ * toCameraX) / length < FADE_RADIUS + linger + Math.max(0, along) * 0.12;
        if (shouldFade === piece.faded) continue;
        piece.faded = shouldFade;
        piece.batch.setFaded(piece.index, shouldFade);
      }
    };
    if (this.cutsWideObjects) for (const block of view.objects) {
      const footprint = block.definition.footprint;
      if (!footprint || footprint.width < WIDE_FOOTPRINT) continue;
      const { x, z } = block.group.position;
      const dx = footprint.width / 2 + 0.1, dz = footprint.height / 2 + 0.1;
      block.group.visible = beneath || !segmentHitsBox(camera, feet, [x - dx, block.ground, z - dz, x + dx, block.ground + block.height, z + dz], block.group.visible ? 0 : FADE_LINGER);
    }
    fadeWhatBlocks(view.walls);
    fadeWhatBlocks(view.fixtures);
    for (const roof of view.roofs) {
      const hidden = !roofsShown || (!beneath && roof.building === inside);
      const linger = roof.faded ? FADE_LINGER : 0;
      const faded = !hidden && !beneath && (segmentHitsBox(camera, focus, roof.box, linger) || segmentHitsBox(camera, feet, roof.box, linger));
      if (hidden !== roof.hidden) {
        roof.hidden = hidden;
        roof.batch.setHidden(roof.index, hidden);
      }
      if (faded !== roof.faded) {
        roof.faded = faded;
        roof.batch.setFaded(roof.index, faded);
      }
    }
  }

  private get cutsWideObjects(): boolean {
    return this.zone.definition.id === 'floodline' || this.zone.definition.id === CLINIC;
  }

  cull(sight: Sight): void {
    for (const view of this.joinedViews()) view.cull(sight);
  }

  hides(camera: Vector3, point: Vector3): boolean {
    return this.joinedViews().some(({ roofs, shells }) =>
      roofs.some((roof) => !roof.hidden && !roof.faded && segmentHitsBox(camera, point, roof.box))
      || shells.some((shell) => !shell.hidden && segmentHitsBox(camera, point, shell.box)));
  }

  dispose(): void {
    for (const key of [...this.placeholders.keys()]) this.dropPlaceholder(key);
    for (const [key, { group }] of [...this.standIns]) this.forgetStandIn(key, group);
    for (const { view } of this.chunks.values()) view.dispose();
    for (const view of this.retiring.values()) view.dispose();
    this.placedView?.dispose();
    this.placedView = null;
    this.rejoin();
    this.retiring.clear();
    this.shown.clear();
    this.signatures.clear();
    this.chunks.clear();
    this.objects.clear();
    this.harbour?.dispose();
    this.pool?.dispose();
    this.ringMaterial.dispose();
  }

  private ensureChunk(coord: ChunkCoord): ChunkView | null {
    const key = chunkKey(coord);
    const existing = this.chunks.get(key);
    if (existing) return existing.view;
    const region = chunkRegion(coord, this.zone);
    if (!region) return null;
    const contents: ChunkContents = {
      objects: this.objectsByChunk.get(key) ?? [],
      sconces: this.sconcesByChunk.get(key) ?? [],
      fills: this.fillsByChunk.get(key) ?? [],
    };
    const mesher = this.mesher;
    const levelId = this.zone.definition.id;
    const mergeBases = isInterpreted() && !this.editable && !this.pool;
    const requestStructure = mesher ? (area: typeof region) => mesher.request(levelId, area, () => this.priorityOf(coord)) : undefined;
    const requestObjects = mesher ? (area: typeof region) => mesher.requestObjects(levelId, area, () => this.priorityOf(coord), mergeBases) : undefined;
    const view = new ChunkView(this.zone, region, contents, this.ringMaterial, { separateObjects: this.editable, releaseArrays: this.releaseArrays, mergeBases, pool: this.pool, ...(this.content ? { content: this.content } : {}), ...(requestStructure ? { requestStructure } : {}), ...(requestObjects ? { requestObjects } : {}) });
    this.chunks.set(key, { coord, view });
    if (this.editable) this.signatures.set(key, chunkSignature(this.zone, coord, this.lighting));
    return view;
  }
}
