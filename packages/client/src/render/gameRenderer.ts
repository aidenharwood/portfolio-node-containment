import { particleDensityFor, weatherDensityFor, type GameSettings } from '../state/gameSettings.ts';
import {
  FLOODLINE, GAME_CONTENT, isPasserBy, sharesStack, storeyIndexOf, streetLevelOf, WEAPON_KIND_INFO,
  ENTITY_MARKS, type EntityCue, type EntityId, type EntityMark, type HazardKind, type Heading, type ItemId, type NpcQuestMarker, type ResolvedLevel, type TileKindId, type TilePoint, type WorldObjectDefinition,
} from '@containment/shared';
import { Color, CylinderGeometry, Frustum, Group, MathUtils, Matrix4, Plane, Raycaster, Scene, Sphere, Vector2, Vector3, MeshBasicMaterial, Mesh, OctahedronGeometry, type BufferGeometry, type Object3D } from 'three';
import type { ActiveZone, ClientEntity, CombatHitEvent, DrawnZone, WorldEffectEvent, WorldState } from '../state/worldState.ts';
import { CameraRig } from './cameraRig.ts';
import { CharacterRig } from './actors/characterRig.ts';
import { CreatureRig } from './actors/creatureRig.ts';
import { crowdReachFor, poseIntervalFor } from './actors/crowdDetail.ts';
import { STEP_PHASE_PER_TILE, type EntityRig } from './actors/entityRig.ts';
import { isConstrained, isInterpreted } from '../state/deviceBudget.ts';
import { attackDurationMs, WORK_CONTACT, WORK_MS } from '../state/attackTiming.ts';
import { DEATH_ANIMATION_MS } from '../state/combatClock.ts';
import { ParticleLayer, type ParticlePreset } from './particleLayer.ts';
import { STYLE_COLOR } from './encounterLayer.ts';
import type { ProjectileKind } from '@containment/shared';
import { createAreaBeacon, createClickMarker, createContactShadow, createContainmentField, createGroundRing, createPlayerRing, createQuestMarker, setContainmentFieldOpacity, type QuestMarkerKind } from './markers.ts';
import { DRAIN_FLIGHT_MS } from '../state/worldState.ts';
import { FORM_PAPER, MARK_LOOKS, PSIONIC_VIOLET, TAPE_RED } from './noticeMarks.ts';
import { GroundItemLayer } from './items/groundItemLayer.ts';
import { ProjectileLayer } from './projectileLayer.ts';
import { AmbientEffects } from './effects/ambientEffects.ts';
import { SpriteBatch } from './effects/spriteBatch.ts';
import { RouteLayer } from './routeLayer.ts';
import { EncounterLayer } from './encounterLayer.ts';
import { objectCoversTile, samePickTarget, type ClickMarker, type PickTarget } from './pickTarget.ts';
import { hex, lighten } from './surface/tint.ts';
import { copyAmbience, createBlendedAmbience, easeAmbience, sampleAmbience, wetnessOf } from './world/ambienceBlend.ts';
import { SceneLook } from './sceneLook.ts';
import { buildBudgetFor, HIDDEN_BUDGET_MS, LevelScene, type LightSource } from './world/levelScene.ts';
import { FLASH_LIGHT_LIMIT } from './effects/flashLights.ts';
import { createShaderWarmup } from './world/shaderWarmup.ts';
import { chunkMesherPool } from './world/chunkMesher.ts';
import type { StageHandover } from './stage/operativeStage.ts';
import { WeatherLayer } from './world/weatherLayer.ts';
import { SkyMask } from './world/skyMask.ts';
import { STREET_PLANE } from './world/storeyCut.ts';
import { Sight } from './world/sight.ts';
import { buildEnclosingRock, cutRockAlong, isEnclosedLevel, type EnclosingRock } from './world/enclosingRock.ts';
import { setFieldSkyMask } from './surface/fieldLights.ts';
import { isDrawn, objectModelOrigin, type ObjectView } from './world/chunkView.ts';
import { groundAt, rayGround } from './world/ground.ts';

export interface RenderOverlay {
  readonly hover: PickTarget | null;
  readonly clickMarker: ClickMarker | null;
  readonly objectiveObjectIds: ReadonlySet<string>;
  readonly npcMarkers: ReadonlyMap<string, NpcQuestMarker>;
  readonly objectiveCreatureIds: ReadonlySet<string>;
  readonly objectiveBeacons: readonly TilePoint[];
  readonly pinned: boolean;
  readonly guidanceRoute: readonly TilePoint[];
}

export interface ScreenAnchor {
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
}

const GROUND_EASE = 14;
const ARRIVAL_HOLD = 1.5;
const SHADER_HOLD = 4;
const FOCUS_HEIGHT = 0.8;
const PERSON_IN_VIEW = 3;
const NEVER = -Infinity;
const PASSERS_BY_PER_FRAME = 6;
const ARRIVALS_MS = 4;
const GROUND_SNAP = 2;

interface EntityView {
  readonly rig: EntityRig;
  readonly character: CharacterRig | null;
  gear: readonly ItemId[];
  yaw: number;
  marker: Group | null;
  markerKind: QuestMarkerKind | null;
  readonly scale: number;
  readonly shadow: Mesh;
  readonly ring: Mesh | null;
  last: { x: number; y: number } | null;
  flashing: boolean;
  shattered: boolean;
  workAt: number;
  ground: number;
  readonly passerBy: boolean;
  posedAt: number;
  readonly marks: Map<EntityMark, { readonly group: Group; readonly since: number }>;
}

interface PendingHit {
  readonly event: CombatHitEvent;
  launched: boolean;
  impacted: boolean;
  lastTip: Vector3 | null;
}

interface PendingChips {
  readonly at: number;
  readonly position: Vector3;
  readonly colors: readonly number[];
}

const FOOTFALL_PHASE = STEP_PHASE_PER_TILE * 0.95;
const FOOTFALL_ASIDE = 0.1;
const SPLASHING_RAIN = 0.25;
const SPLASH_TINT = 0xa9c8dc;
const DAMP_SPLASH = 3;
const PUDDLE_SPLASH = 11;
const LOOSE_GROUND: ReadonlySet<TileKindId> = new Set<TileKindId>(['dirt', 'gravel', 'soil', 'grass', 'concrete']);
const MUZZLE_FLASHES: ReadonlySet<ProjectileKind> = new Set<ProjectileKind>(['dart', 'bolt', 'tracer', 'pellets', 'pulse']);
const HAZARD_RATE = 0.9;
const HAZARD_EFFECT = {
  fire: { preset: 'embers', colors: [0xff8a3a, 0xffb04f] },
  coolant: { preset: 'steam', colors: [0x9fdcf5] },
  static: { preset: 'glimmer', colors: [0x7cf0ff] },
  salt: { preset: 'scuff', colors: [0xe8e2d0] },
} as const satisfies Readonly<Record<HazardKind, { readonly preset: ParticlePreset; readonly colors: readonly number[] }>>;

const FOOTPRINT_MODEL_SCALE: Readonly<Record<number, number>> = { 1: 1, 2: 1.75 };


const CONTAINMENT_FIELD = 'containment-field';
const ENRAGE_MARK = 'enrage-mark';
const HURT_ANIMATION_MS = 300;
const MUZZLE_REACH = 0.5;
const FLASH_MS = 90;

const TRAIL_LEAD_MS = 60;
const TRAIL_TAIL_MS = 25;
const HIT_SPARK = 0xfff1c8;
const MISS_PUFF = 0x9aa0a6;
const LEVEL_GOLD = 0xffd23f;
const HEAL_GREEN = 0x7dff9a;
const REPOSSESSION_FLIGHT_MS = 420;
const FEE_GOLD = 0xffcf4d;

const chargeColor = (itemId: ItemId): number => {
  const item = GAME_CONTENT.items.get(itemId);
  return hex(item?.equipment?.visual.emissive ?? item?.iconColors[0] ?? '#c79bff');
};
const CONTAIN_CYAN = 0x4fd8ff;
const CONTAIN_GOLD = 0xffcf4d;
const DEPLETION_DUST = 0x8a7a6a;
const TELEGRAPH_SPARK_CAP = 60;
const PALETTE_SAMPLES = 8;
const TRAIL_MAX_STEPS = 24;
const TRAIL_SPACING = 0.05;
const SPIRIT_SQUASH_FROM = 1 - 150 / 700;
const AMBIENCE_EASE_PER_SECOND = 3;
const ENTITY_PICK_RADIUS = 0.5;
const ENTITY_PICK_HEADROOM = 0.2;
const PICK_SLOP_PIXELS = 14;
const ENTITY_PICK_GEOMETRY = new CylinderGeometry(ENTITY_PICK_RADIUS, ENTITY_PICK_RADIUS, 1, 12).translate(0, 0.5, 0);
const PICK_PROXY_MATERIAL = new MeshBasicMaterial({ visible: false });

const distanceToSegment = (px: number, py: number, a: ScreenAnchor, b: ScreenAnchor): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / length));
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
};

const animationProgress = (startedAt: number, duration: number, now: number): number | null => {
  const progress = (now - startedAt) / duration;
  return progress >= 0 && progress < 1 ? progress : null;
};

const yawOf = ({ x, y }: Heading): number => Math.atan2(x, y);

const isBackground = (target: PickTarget): boolean => target.kind === 'entity' && target.entity.npcId !== undefined && isPasserBy(GAME_CONTENT.npcs.get(target.entity.npcId));

interface StoreyScene {
  readonly scene: LevelScene;
  readonly storey: number;
}

export class GameRenderer {
  readonly cameraRig = new CameraRig();
  private readonly canvas: HTMLCanvasElement;
  private readonly world: WorldState;
  private readonly look: SceneLook;
  private readonly scene = new Scene();
  private readonly entities = new Map<EntityId, EntityView>();
  private readonly hoverRing = createGroundRing(0xffd23f, 0.34, 0.42);
  private readonly selfRing = createGroundRing(0x52f5ff, 0.32, 0.38, true);
  private readonly click = createClickMarker();
  private readonly beacons: Group[] = [];
  private readonly raycaster = new Raycaster();
  private readonly groundPlane = new Plane(new Vector3(0, 1, 0), 0);
  private readonly inView = new Frustum();
  private readonly viewMatrix = new Matrix4();
  private readonly viewSphere = new Sphere(new Vector3(), PERSON_IN_VIEW);
  private readonly sight = new Sight();
  private readonly crowdReach = crowdReachFor(isConstrained());
  private street: LevelScene | null = null;
  private upper: StoreyScene | null = null;
  private leaving: StoreyScene | null = null;
  private level: ResolvedLevel | null = null;
  private rock: EnclosingRock | null = null;
  private arrival = Infinity;
  private readonly weather: WeatherLayer;
  private readonly skyMask = new SkyMask();
  private weatherDensity = 1;
  private roofsHidden = false;
  private readonly ambience = createBlendedAmbience();
  private readonly ambienceTarget = createBlendedAmbience();
  private ambienceTile: string | null = null;
  private readonly groundItems = new GroundItemLayer();
  private readonly sprites = new SpriteBatch();
  private readonly projectiles = new ProjectileLayer(this.sprites, (kind, at, travel, color) => this.projectileImpact(kind, at, travel, color));
  private readonly particles = new ParticleLayer(this.sprites);
  private readonly ambientEffects = new AmbientEffects(this.particles);
  private readonly pendingHits: PendingHit[] = [];
  private readonly pendingChips: PendingChips[] = [];
  private readonly stopEffectListener: () => void;
  private readonly scratch = new Vector3();
  private readonly sampleColor = new Color();
  private readonly route = new RouteLayer();
  private readonly encounters = new EncounterLayer();
  private readonly stopHitListener: () => void;
  private readonly shaderWarmup = createShaderWarmup();
  private warmed = false;
  private shaderWait = 0;
  private readonly inherited: LevelScene[];
  private lastFrame = performance.now();
  private readonly onContextRestored = (): void => {
    for (const scene of this.scenes) scene.rebuildAfterContextRestored();
  };

  constructor(canvas: HTMLCanvasElement, world: WorldState, handover: StageHandover | null = null) {
    this.canvas = canvas;
    this.world = world;
    this.inherited = [...(handover?.scenes ?? [])];
    this.look = handover?.look ?? new SceneLook(canvas, this.scene, this.cameraRig.camera);
    if (handover) this.look.moveTo(this.scene, this.cameraRig.camera);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
    chunkMesherPool();
    this.stopHitListener = world.onCombatHit((event) => this.pendingHits.push({ event, launched: false, impacted: false, lastTip: null }));
    this.stopEffectListener = world.onEffect((event) => this.worldEffect(event));
    this.weather = new WeatherLayer(this.skyMask);
    this.scene.matrixAutoUpdate = false;
    this.particles.groundAt = this.groundOfTile;
    this.scene.add(this.sprites.mesh, this.particles.root, this.groundItems.root, this.hoverRing, this.selfRing, this.click.group, this.route.mesh, this.encounters.mesh, this.weather.root);
  }

  resize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.look.resize(width, height);
    this.cameraRig.resize(width, height);
  }

  applyGraphics(settings: GameSettings): void {
    this.weatherDensity = weatherDensityFor(settings.weather);
    this.particles.density = particleDensityFor(settings.particles);
    this.roofsHidden = settings.hideRoofs;
    if (this.look.applyGraphics(settings)) this.resize();
  }

  private followAmbience(focus: Vector3, delta: number, snap: boolean): void {
    const level = this.world.zone?.definition;
    if (!level) return;
    const tile = { x: Math.round(focus.x), y: Math.round(focus.z) };
    const key = `${tile.x},${tile.y}`;
    if (key !== this.ambienceTile) {
      this.ambienceTile = key;
      sampleAmbience(level, tile, this.ambienceTarget);
    }
    if (snap) copyAmbience(this.ambience, this.ambienceTarget);
    else easeAmbience(this.ambience, this.ambienceTarget, 1 - Math.exp(-delta * AMBIENCE_EASE_PER_SECOND));
    this.look.applyAmbience(this.ambience);
  }

  get deploying(): boolean {
    return this.arrival < ARRIVAL_HOLD;
  }

  get loading(): boolean {
    return this.street?.loading ?? false;
  }

  private get zone(): LevelScene | null {
    return this.upper?.scene ?? this.street;
  }

  private get scenes(): LevelScene[] {
    return [this.street, this.upper?.scene].filter((scene) => scene != null);
  }

  private openScene(zone: DrawnZone): LevelScene {
    const at = this.inherited.findIndex((scene) => scene.draws(zone));
    const scene = (at < 0 ? undefined : this.inherited.splice(at, 1)[0]) ?? new LevelScene(zone);
    this.scene.add(scene.root);
    return scene;
  }

  private dropInherited(): void {
    for (const scene of this.inherited.splice(0)) {
      scene.root.removeFromParent();
      scene.dispose();
    }
  }

  private drop(storey: StoreyScene | null): void {
    if (!storey) return;
    this.scene.remove(storey.scene.root);
    storey.scene.dispose();
  }

  private climbTo(active: ActiveZone): void {
    this.level = active.definition;
    this.ambienceTile = null;
    const storey = storeyIndexOf(active.definition);
    const from = this.upper;
    if (storey === 0) {
      this.drop(this.leaving);
      this.drop(from);
      this.upper = this.leaving = null;
      return;
    }
    if (this.leaving) this.drop(from);
    else this.leaving = from;
    const scene = this.openScene(active);
    scene.root.visible = false;
    this.upper = { scene, storey };
  }

  private settleStorey(): void {
    const { upper, leaving } = this;
    const arrived = !upper || upper.scene.centreDrawn;
    if (upper) upper.scene.root.visible = arrived;
    if (arrived && leaving) {
      this.drop(leaving);
      this.leaving = null;
    }
    const shown = arrived ? upper : leaving;
    this.street?.standBeneath(shown ? { storey: shown.storey, draws: (chunk) => shown.scene.hasDrawn(chunk) } : STREET_PLANE);
  }

  rebuildZone(): void {
    const active = this.world.zone;
    if (active && this.street && this.level && sharesStack(active.definition, this.level) && active.definition !== this.level) {
      this.climbTo(active);
      return;
    }
    this.drop(this.leaving);
    this.drop(this.upper);
    this.upper = this.leaving = null;
    if (this.street) {
      this.scene.remove(this.street.root);
      this.street.dispose();
      this.street = null;
    }
    this.level = active?.definition ?? null;
    this.rock?.dispose();
    this.rock = null;
    this.arrival = 0;
    for (const view of this.entities.values()) this.dropRig(view);
    this.entities.clear();
    if (!active) return;
    const street = GAME_CONTENT.levels.get(streetLevelOf(active.definition)) ?? active.definition;
    this.street = this.openScene({ definition: street, layout: street.layout });
    this.street.root.visible = true;
    if (street !== active.definition) this.climbTo(active);
    this.dropInherited();
    if (isEnclosedLevel(street)) {
      this.rock = buildEnclosingRock(street);
      this.scene.add(this.rock.mesh);
    }
    this.look.resetLights();

    const start = this.world.selfEntity?.to ?? active.definition.spawn;
    this.cameraRig.frameSiteIntake(street.id === FLOODLINE);
    this.cameraRig.follow(new Vector3(start.x, 0.8 + this.groundOf(start.x, start.y), start.y));
    this.cameraRig.snapToFocus();
    for (const scene of this.scenes) scene.stream(start, HIDDEN_BUDGET_MS);
    this.ambienceTile = null;
    this.followAmbience(new Vector3(start.x, 0, start.y), 0, true);
    if (this.warmed) return;
    this.warmed = true;
    for (const root of [this.shaderWarmup, this.particles.root, this.sprites.mesh, this.weather.root]) this.look.warm(root, this.scene, this.cameraRig.camera);
  }

  render(now: number, overlay: RenderOverlay): void {
    const delta = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const time = now / 1000;
    const { street, zone } = this;
    if (!street || !zone) {
      this.look.renderPlain(this.scene, this.cameraRig.camera);
      return;
    }

    this.world.settle(now);
    this.syncEntities(now, delta, overlay);
    this.groundItems.sync(this.world.groundItems, this.groundOfTile);
    this.resolveHits(now);
    this.resolveChips(now);
    this.particles.setFocus(this.cameraRig.focusPoint);
    if (this.world.zone) this.ambientEffects.update(this.world.zone.definition, this.cameraRig.focusPoint, time, this.world.depletedObjects);
    this.smoulderHazards(delta);
    this.sprites.begin();
    this.projectiles.update(now);
    this.particles.update(delta);
    this.sprites.commit();
    const self = this.world.selfEntity;
    if (self) {
      const position = this.world.renderPosition(self, now);
      const lift = this.entities.get(self.id)?.ground ?? this.groundOf(position.x, position.y);
      this.cameraRig.follow(new Vector3(position.x, 0.8 + lift, position.y));
      this.selfRing.visible = true;
      this.selfRing.position.set(position.x, lift + 0.02, position.y);
    } else {
      this.selfRing.visible = false;
    }
    this.cameraRig.update(delta, this.rock ? this.eyeGroundOfTile : this.groundOfTile);

    const focus = this.cameraRig.focusPoint;
    for (const scene of this.scenes) {
      scene.stream({ x: focus.x, y: focus.z }, this.deploying ? HIDDEN_BUDGET_MS : buildBudgetFor(delta));
      scene.showPlaced(this.world.placedObjectsIn(scene.levelId));
    }
    this.settleStorey();
    if (this.deploying) {
      if (!this.look.shadersReady && this.shaderWait < SHADER_HOLD) {
        this.shaderWait += delta;
        return;
      }
      this.arrival = street.loading ? this.arrival + delta : ARRIVAL_HOLD;
      if (this.deploying) return;
    }
    this.followAmbience(focus, delta, false);
    const viewDistance = this.cameraRig.camera.position.distanceTo(focus);
    this.look.followFocus(viewDistance);
    this.look.aimKeyLight(focus, viewDistance);
    this.look.matchBloomToDistance(viewDistance);
    const standing = this.world.selfEntity?.to ?? null;
    const sight = this.sight.aim(this.cameraRig.camera, this.look.shadowReach);
    for (const scene of this.scenes) {
      scene.cull(sight);
      scene.showRoofs(!this.roofsHidden);
      scene.showStoreysAbove(!this.roofsHidden);
      scene.update(time, overlay.objectiveObjectIds, this.world.depletedObjects, this.world.usedObjects, { open: this.world.openDoors, self: scene === zone ? standing : null }, this.world.self);
      scene.updateCutaway(this.cameraRig.camera.position, focus, standing);
    }
    if (this.rock) cutRockAlong(this.cameraRig.camera.position, focus);
    const lights = this.scenes.flatMap((scene) => scene.lights);
    this.look.updateLights(lights, delta, time, focus, this.flashes);
    if (this.skyMask.follow(this.world.zone?.definition, focus.x, focus.z)) setFieldSkyMask(this.skyMask.texture, this.skyMask.originX, this.skyMask.originZ);
    this.weather.update({
      delta,
      time,
      focus,
      camera: this.cameraRig.camera.position,
      ambience: this.ambience,
      enabled: this.weatherDensity > 0,
      density: this.weatherDensity,
      sources: lights,
      fov: this.cameraRig.camera.fov,
      viewportHeight: this.look.canvasHeight,
      ground: focus.y - FOCUS_HEIGHT,
    });
    this.look.flash = this.weather.flash;
    this.updateHover(overlay.hover, now);
    this.updateClickMarker(overlay.clickMarker, now);
    this.updateBeacons(overlay.objectiveBeacons, time);
    this.route.update(overlay.guidanceRoute, time, this.groundOfTile, overlay.pinned);
    this.encounters.update(this.world.telegraphs.values(), this.world.hazards.values(), now, this.groundOfTile);

    this.look.render(this.cameraRig.camera, delta);
  }

  pick(canvasX: number, canvasY: number): PickTarget | null {
    return this.pickAll(canvasX, canvasY)[0] ?? null;
  }

  pickAll(canvasX: number, canvasY: number): PickTarget[] {
    const targets = this.targetsUnder(canvasX, canvasY);
    return [...targets.filter((target) => !isBackground(target)), ...targets.filter(isBackground)];
  }

  private targetsUnder(canvasX: number, canvasY: number): PickTarget[] {
    if (!this.zone) return [];
    const pointer = new Vector2((canvasX / this.canvas.clientWidth) * 2 - 1, -(canvasY / this.canvas.clientHeight) * 2 + 1);
    this.raycaster.setFromCamera(pointer, this.cameraRig.camera);

    const selfId = this.world.selfEntityId;
    // Three's raycaster also intersects hidden groups. Use the same visible
    // set for mesh hits, touch tolerance and tile-based context menus.
    const objects = [...this.zone.objects.values()].filter(view => isDrawn(view) && view.definition.interactions.length > 0);
    const candidates: Object3D[] = [
      ...[...this.entities.entries()].filter(([id, view]) => id !== selfId && view.rig.root.parent).map(([, view]) => view.rig.root),
      ...objects.map((view) => view.group),
      ...this.groundItems.pickables(),
    ];
    const groundPoint = this.groundHit();
    const groundDistance = groundPoint ? groundPoint.distanceTo(this.raycaster.ray.origin) : Infinity;
    const targets: PickTarget[] = [];
    const add = (target: PickTarget) => {
      if (!targets.some((existing) => samePickTarget(existing, target))) targets.push(target);
    };

    for (const hit of this.raycaster.intersectObjects(candidates, true)) {
      if (hit.distance > groundDistance + 0.01) break;
      const target = this.targetFor(hit.object);
      if (target) add(target);
    }
    if (targets.every(isBackground)) {
      const near = this.nearestOnScreen(canvasX, canvasY, objects);
      if (near) add(near);
    }
    if (!groundPoint) return targets;

    const tile = { x: Math.round(groundPoint.x), y: Math.round(groundPoint.z) };
    for (const item of this.world.groundItems.values()) {
      if (item.position.x === tile.x && item.position.y === tile.y) add({ kind: 'groundItem', item });
    }
    for (const view of objects) {
      if (objectCoversTile(view.placement, view.definition, tile)) add({ kind: 'object', instanceId: view.instanceId, placement: view.placement, definition: view.definition });
    }
    const walkTarget = this.world.walkTargetFor(tile);
    if (walkTarget) add({ kind: 'tile', tile: walkTarget });
    return targets;
  }

  private nearestOnScreen(canvasX: number, canvasY: number, objects: readonly ObjectView[]): PickTarget | null {
    const now = performance.now();
    let best: PickTarget | null = null;
    let bestDistance = PICK_SLOP_PIXELS;
    const consider = (target: PickTarget, foot: Vector3, height: number) => {
      const base = this.project(foot);
      const top = this.project(foot.clone().setY(foot.y + height));
      if (!base.visible || !top.visible) return;
      const distance = distanceToSegment(canvasX, canvasY, base, top);
      if (distance >= bestDistance) return;
      bestDistance = distance;
      best = target;
    };
    for (const [id, view] of this.entities) {
      const entity = this.world.entities.get(id);
      if (!entity || id === this.world.selfEntityId || entity.dyingAt !== null || isBackground({ kind: 'entity', entity })) continue;
      const position = this.world.bodyPosition(entity, now);
      consider({ kind: 'entity', entity }, new Vector3(position.x, view.ground, position.y), view.rig.height * view.scale);
    }
    for (const view of objects) {
      const origin = view.group.getWorldPosition(new Vector3());
      consider({ kind: 'object', instanceId: view.instanceId, placement: view.placement, definition: view.definition }, origin.setY(view.ground), Math.max(0.5, view.height));
    }
    return best;
  }

  objectDefinition(instanceId: string): WorldObjectDefinition | null {
    return this.zone?.objects.get(instanceId)?.definition ?? null;
  }

  objectAnchor(instanceId: string, extraHeight = 0.25): ScreenAnchor | null {
    const view = this.zone?.objects.get(instanceId);
    if (!view) return null;
    const position = view.group.getWorldPosition(new Vector3());
    return this.project(position.setY(view.ground + view.height + extraHeight));
  }

  anchorFor(entityId: EntityId, now: number, extraHeight = 0.25): ScreenAnchor | null {
    const view = this.entities.get(entityId);
    const entity = this.world.entities.get(entityId);
    if (!view || !entity) return null;
    const position = this.world.bodyPosition(entity, now);
    return this.project(new Vector3(position.x, view.ground + view.rig.height * view.scale + extraHeight, position.y));
  }

  isBehindBuilding(entityId: EntityId, now: number): boolean {
    const view = this.entities.get(entityId);
    const entity = this.world.entities.get(entityId);
    if (!view || !entity) return false;
    const position = this.world.bodyPosition(entity, now);
    const head = new Vector3(position.x, view.ground + view.rig.height * view.scale, position.y);
    return this.scenes.some((scene) => scene.hides(this.cameraRig.camera.position, head));
  }

  dispose(): void {
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.stopHitListener();
    this.stopEffectListener();
    this.sprites.dispose();
    this.particles.dispose();
    for (const scene of this.scenes) scene.dispose();
    this.leaving?.scene.dispose();
    this.dropInherited();
    this.look.dispose();
  }

  private project(point: Vector3): ScreenAnchor {
    const projected = point.clone().project(this.cameraRig.camera);
    return {
      x: (projected.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-projected.y * 0.5 + 0.5) * this.canvas.clientHeight,
      visible: projected.z < 1,
    };
  }

  private launchProjectile(event: CombatHitEvent): void {
    if (!event.projectile) return;
    const attacker = this.world.entities.get(event.via ?? event.attackerId);
    const target = this.world.entities.get(event.targetId);
    if (!attacker || !target) return;
    const now = performance.now();
    const muzzle = this.world.bodyPosition(attacker, now);
    const impact = this.world.bodyPosition(target, now);
    const attackerView = this.entities.get(attacker.id);
    const targetView = this.entities.get(target.id);
    const attackerHeight = attackerView ? attackerView.rig.height * attackerView.scale : 1.2;
    const targetHeight = targetView ? targetView.rig.height * targetView.scale : 1.2;
    const attackerGround = attackerView?.ground ?? this.groundOf(muzzle.x, muzzle.y);
    const from = new Vector3(muzzle.x, attackerGround + attackerHeight * 0.55, muzzle.y);
    const to = new Vector3(impact.x, (targetView?.ground ?? this.groundOf(impact.x, impact.y)) + targetHeight * 0.55, impact.y);
    if (!attackerView?.rig.muzzle(from)) {
      from.set(muzzle.x, attackerGround + attackerHeight * 0.55, muzzle.y);
      if (attacker.kind !== 'creature') from.lerp(to, Math.min(0.45, MUZZLE_REACH / Math.max(0.001, from.distanceTo(to))));
    }
    const color = event.charge ? chargeColor(event.charge.itemId) : event.via ? PSIONIC_VIOLET : this.projectileColor(attacker);
    if (MUZZLE_FLASHES.has(event.projectile)) this.particles.emit('muzzle', from, { color, direction: to.clone().sub(from) });
    this.projectiles.launch(event.projectile, from, to, color, now, Math.max(1, event.impactAt - now));
  }

  private projectileColor(attacker: ClientEntity): number {
    if (attacker.kind === 'creature') return this.entities.get(attacker.id)?.rig.accent ?? 0xc8ff7a;
    for (const itemId of attacker.gear) {
      const equipment = GAME_CONTENT.items.get(itemId)?.equipment;
      if (equipment?.slot === 'primary' && equipment.visual.emissive) return hex(equipment.visual.emissive);
    }
    return 0x8fdcf5;
  }

  private targetFor(object: Object3D): PickTarget | null {
    for (let node: Object3D | null = object; node; node = node.parent) {
      const pick = node.userData.pick as { kind: string; entityId?: EntityId; instanceId?: string } | undefined;
      if (!pick) continue;
      if (pick.kind === 'entity' && pick.entityId) {
        const entity = this.world.entities.get(pick.entityId);
        return entity ? { kind: 'entity', entity } : null;
      }
      if (pick.kind === 'groundItem' && pick.instanceId) {
        const item = this.world.groundItems.get(pick.instanceId);
        return item ? { kind: 'groundItem', item } : null;
      }
      if (pick.kind === 'object' && pick.instanceId) {
        const view = this.zone?.objects.get(pick.instanceId);
        return view ? { kind: 'object', instanceId: view.instanceId, placement: view.placement, definition: view.definition } : null;
      }
    }
    return null;
  }

  private syncEntities(now: number, delta: number, overlay: RenderOverlay): void {
    for (const [id, view] of this.entities) {
      if (!this.world.entities.has(id)) {
        this.dropRig(view);
        this.entities.delete(id);
      }
    }
    const { camera } = this.cameraRig;
    camera.updateMatrixWorld();
    this.inView.setFromProjectionMatrix(this.viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const focus = this.cameraRig.focusPoint;
    const time = now / 1000;
    const from = performance.now();
    let arriving = 0;
    let dressing = 0;
    for (const entity of this.world.entities.values()) {
      const position = this.world.bodyPosition(entity, now);
      const known = this.entities.get(entity.id);
      const passerBy = known?.passerBy ?? isBackground({ kind: 'entity', entity });
      const distance = passerBy ? Math.hypot(position.x - focus.x, position.y - focus.z) : 0;
      if (entity.kind === 'npc' && !this.isInSight(position, distance)) {
        if (known) this.scene.remove(known.rig.root);
        continue;
      }
      if (!known && passerBy && (++arriving > PASSERS_BY_PER_FRAME || dressing > ARRIVALS_MS)) continue;
      const view = known ?? this.createEntityView(entity);
      if (!known) dressing = performance.now() - from;
      if (!view.rig.root.parent) this.reappear(view, entity, now);
      if (view.character && entity.appearance && view.gear !== entity.gear) {
        view.character.setLook(entity.appearance, entity.gear);
        view.gear = entity.gear;
      }
      const moving = this.world.isMoving(entity, now);
      const stepsBefore = Math.floor(entity.walkPhase / FOOTFALL_PHASE);
      if (view.last) entity.walkPhase += Math.hypot(position.x - view.last.x, position.y - view.last.y) * STEP_PHASE_PER_TILE;
      const steps = Math.floor(entity.walkPhase / FOOTFALL_PHASE);
      if (moving && steps !== stepsBefore && !view.rig.spirit) this.footfall(view, position, steps);
      view.last = { x: position.x, y: position.y };
      const flashing = now >= entity.hurtAt && now < entity.hurtAt + FLASH_MS;
      if (flashing !== view.flashing) {
        view.flashing = flashing;
        view.rig.flash(flashing);
      }
      const lift = this.groundOf(position.x, position.y);
      view.ground = Number.isNaN(view.ground) || Math.abs(lift - view.ground) > GROUND_SNAP ? lift : view.ground + (lift - view.ground) * Math.min(1, delta * GROUND_EASE);
      view.rig.root.position.set(position.x, view.ground, position.y);

      view.yaw += shortestAngle(view.yaw, yawOf(this.world.headingOf(entity, now))) * Math.min(1, delta * 12);
      view.rig.root.rotation.y = view.yaw;
      const working = now - view.workAt < WORK_MS;
      const attackMotion = working ? 'work' : entity.attackWeapon ? WEAPON_KIND_INFO[entity.attackWeapon].motion : null;
      const dying = entity.dyingAt === null ? 0 : Math.min(1, Math.max(0, (now - entity.dyingAt) / DEATH_ANIMATION_MS));
      if (entity.dyingAt === null && view.shattered) view.shattered = false;
      if (passerBy) view.character?.castShadow(distance <= this.crowdReach.shadowed);
      const due = !passerBy || time - view.posedAt >= poseIntervalFor(distance, isInterpreted());
      if (due) {
        view.posedAt = time;
        view.rig.animate({
          moving,
          walkPhase: entity.walkPhase,
          time: time + entity.id.length,
          attackProgress: working ? (now - view.workAt) / WORK_MS : animationProgress(entity.attackAt, attackDurationMs(attackMotion === 'work' ? null : attackMotion), now),
          attackMotion,
          hurtProgress: animationProgress(entity.hurtAt, HURT_ANIMATION_MS, now),
          dying,
          activity: entity.activity,
        });
      }
      view.shadow.visible = entity.dyingAt === null;
      if (view.ring) view.ring.visible = entity.dyingAt === null;
      if (entity.contained) {
        view.rig.root.rotation.y += dying * dying * 9;
        view.rig.root.scale.setScalar(view.scale * Math.max(0.01, 1 - dying));
        view.rig.root.position.y = view.ground + dying * 0.6;
        this.updateContainmentField(view, dying);
        if (dying < 1) this.containmentMotes(view);
      } else {
        view.rig.root.scale.setScalar(view.shattered ? 0 : view.scale);
      }
      if (view.rig.spirit && !entity.contained && dying > SPIRIT_SQUASH_FROM && !view.shattered) view.rig.root.scale.y = view.scale * Math.max(0.05, 1 - (dying - SPIRIT_SQUASH_FROM) / (1 - SPIRIT_SQUASH_FROM));
      if (dying >= 1 && !view.shattered && entity.kind === 'creature') this.shatter(view, entity.contained);

      this.updateQuestMarker(view, this.markerFor(entity, overlay), now);
      this.updateEnrageMark(view, entity.enraged, now);
      this.updateMarks(view, entity, now);
    }
  }

  private isInSight(position: TilePoint, distance: number): boolean {
    if (distance > this.crowdReach.drawn) return false;
    this.viewSphere.center.set(position.x, this.groundOf(position.x, position.y) + 1, position.y);
    return this.inView.intersectsSphere(this.viewSphere);
  }

  private reappear(view: EntityView, entity: ClientEntity, now: number): void {
    view.last = null;
    view.ground = Number.NaN;
    view.yaw = yawOf(this.world.headingOf(entity, now));
    view.posedAt = NEVER;
    this.scene.add(view.rig.root);
  }

  private dropRig({ rig }: EntityView): void {
    this.scene.remove(rig.root);
    rig.root.traverse((node) => node.dispose());
    rig.dispose();
  }

  private resolveHits(now: number): void {
    for (let index = this.pendingHits.length - 1; index >= 0; index--) {
      const pending = this.pendingHits[index]!;
      const { event } = pending;
      const attackerView = this.entities.get(event.attackerId);
      if (!event.projectile && attackerView?.character && now >= event.releaseAt - TRAIL_LEAD_MS && now <= event.releaseAt + TRAIL_TAIL_MS && attackerView.rig.muzzle(this.scratch)) {
        const color = this.weaponGlow(event.attackerId);
        const from = pending.lastTip ?? this.scratch;
        const steps = Math.min(TRAIL_MAX_STEPS, Math.max(1, Math.ceil(from.distanceTo(this.scratch) / TRAIL_SPACING)));
        for (let step = 1; step <= steps; step++) this.particles.emit('trail', from.clone().lerp(this.scratch, step / steps), { color });
        pending.lastTip = this.scratch.clone();
      }
      if (!pending.launched && now >= event.releaseAt) {
        pending.launched = true;
        this.launchProjectile(event);
      }
      if (!pending.impacted && now >= event.impactAt) {
        pending.impacted = true;
        if (event.charge) this.chargeImpact(event, now);
        else if (!event.projectile) this.meleeImpact(event);
      }
      if ((pending.launched && pending.impacted) || now > event.impactAt + 1000) this.pendingHits.splice(index, 1);
    }
  }

  private chargeImpact(event: CombatHitEvent, now: number): void {
    const target = this.entities.get(event.targetId);
    const { charge } = event;
    if (!target || !charge || event.outcome === 'miss') return;
    const at = target.rig.root.getWorldPosition(new Vector3());
    at.y += target.rig.height * target.scale * 0.55;
    const color = chargeColor(charge.itemId);
    if (charge.kind === 'citation') this.particles.emit('sparks', at, { color, direction: new Vector3(0, 1, 0), count: 12 });
    if (charge.kind === 'contempt') this.particles.emit('motes', at, { colors: [PSIONIC_VIOLET, color], count: 10, spawnBox: new Vector3(0.6, 0.6, 0.6) });
    if (charge.kind === 'fees') this.particles.emit('debris', at, { colors: event.projectile ? [color, FORM_PAPER] : [FEE_GOLD, FORM_PAPER], count: event.projectile ? 8 : 5 });
    const attacker = this.entities.get(event.attackerId);
    if (!event.drained || !attacker) return;
    const to = attacker.rig.root.getWorldPosition(new Vector3());
    to.y += attacker.rig.height * attacker.scale * 0.55;
    this.projectiles.launch('pulse', at, to, HEAL_GREEN, now, DRAIN_FLIGHT_MS);
  }

  private meleeImpact(event: CombatHitEvent): void {
    const target = this.world.entities.get(event.targetId);
    const attacker = this.world.entities.get(event.attackerId);
    const targetView = this.entities.get(event.targetId);
    if (!target || !attacker || !targetView) return;
    const now = performance.now();
    const from = this.world.bodyPosition(attacker, now);
    const to = this.world.bodyPosition(target, now);
    const toward = new Vector3(from.x - to.x, 0, from.y - to.y);
    if (toward.lengthSq() > 1e-6) toward.normalize();
    const at = new Vector3(to.x, targetView.ground + targetView.rig.height * targetView.scale * 0.55, to.y).addScaledVector(toward, 0.25);
    if (event.outcome === 'miss') this.particles.emit('puff', at, { color: MISS_PUFF });
    else this.particles.emit('slash', at, { color: attacker.kind === 'creature' ? HIT_SPARK : this.weaponGlow(attacker.id), direction: toward });
  }

  private projectileImpact(kind: ProjectileKind, at: Vector3, travel: Vector3, color: number): void {
    const back = travel.clone().negate();
    switch (kind) {
      case 'dart':
        this.particles.emit('sparks', at, { color, direction: back, count: 6 });
        return;
      case 'bolt':
        this.particles.emit('sparks', at, { color, direction: back, count: 8 });
        return;
      case 'tracer':
        this.particles.emit('sparks', at, { color, direction: back, count: 10 });
        return;
      case 'pellets':
        this.particles.emit('sparks', at, { color, direction: back, count: 1 });
        return;
      case 'pulse':
        this.particles.emit('ring', at, { color });
        return;
      case 'wave':
        this.particles.emit('ring', at, { color, ringAxis: travel });
        return;
      case 'spit':
        this.particles.emit('droplets', at, { color });
        return;
    }
  }

  private get flashes(): LightSource[] {
    return [...this.projectiles.lights.slice(0, FLASH_LIGHT_LIMIT), ...this.particles.lights];
  }

  private footfall(view: EntityView, position: { readonly x: number; readonly y: number }, step: number): void {
    const aside = step % 2 === 0 ? FOOTFALL_ASIDE : -FOOTFALL_ASIDE;
    const at = new Vector3(position.x + Math.cos(view.yaw) * aside, view.ground + 0.03, position.y - Math.sin(view.yaw) * aside);
    if (this.weatherDensity > 0 && this.ambience.weather.rain > SPLASHING_RAIN && this.skyMask.isOpen(at.x, at.z)) {
      const wading = this.skyMask.landingAt(at.x, at.z, wetnessOf(this.ambience)).on === 'puddle';
      this.particles.emit('splash', at, { color: SPLASH_TINT, count: wading ? PUDDLE_SPLASH : DAMP_SPLASH });
      return;
    }
    const kind = this.world.zone?.layout.tileAt({ x: Math.round(at.x), y: Math.round(at.z) });
    if (kind && LOOSE_GROUND.has(kind)) this.particles.emit('scuff', at);
  }

  private smoulderHazards(delta: number): void {
    for (const { hazard, tiles } of this.world.hazards.values()) {
      const { preset, colors } = HAZARD_EFFECT[hazard];
      for (const tile of tiles) {
        if (Math.random() > HAZARD_RATE * delta * this.particles.density) continue;
        this.particles.emit(preset, new Vector3(tile.x, this.groundOf(tile.x, tile.y) + 0.1, tile.y), { colors, spawnBox: new Vector3(0.9, 0.05, 0.9) });
      }
    }
  }

  private weaponGlow(entityId: EntityId): number {
    const entity = this.world.entities.get(entityId);
    for (const itemId of entity?.gear ?? []) {
      const equipment = GAME_CONTENT.items.get(itemId)?.equipment;
      if (equipment?.slot === 'primary' && equipment.visual.emissive) return hex(equipment.visual.emissive);
    }
    return HIT_SPARK;
  }

  private shatter(view: EntityView, contained: boolean): void {
    view.shattered = true;
    const at = view.rig.root.getWorldPosition(new Vector3());
    at.y += view.rig.height * view.scale * 0.45;
    if (contained) this.particles.emit('sparks', at, { colors: [CONTAIN_CYAN, CONTAIN_GOLD], count: 14 });
    else if (view.rig.spirit) {
      const accent = view.rig.accent ?? HIT_SPARK;
      this.particles.emit('motes', at, { colors: [accent, lighten(accent, 0.4)], count: 28, spawnBox: new Vector3(0.3, view.rig.height * view.scale * 0.9, 0.3) });
    }
    else this.particles.emit('debris', at, { colors: view.rig.palette?.() ?? [MISS_PUFF] });
    view.rig.root.scale.setScalar(0);
  }

  private containmentMotes(view: EntityView): void {
    const centre = view.rig.root.getWorldPosition(new Vector3());
    centre.y += view.rig.height * 0.5;
    for (let n = 0; n < 2; n++) {
      const offset = new Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(0.8);
      this.particles.emit('motes', centre.clone().add(offset), { color: n === 0 ? CONTAIN_CYAN : CONTAIN_GOLD, direction: offset.clone().negate(), count: 1 });
    }
  }

  private worldEffect(event: WorldEffectEvent): void {
    switch (event.kind) {
      case 'telegraphResolved': {
        const color = STYLE_COLOR[event.telegraph.style];
        event.telegraph.tiles.slice(0, TELEGRAPH_SPARK_CAP / 2).forEach((tile) => this.particles.emit('sparks', new Vector3(tile.x, this.groundOf(tile.x, tile.y) + 0.08, tile.y), { color, direction: new Vector3(0, 1, 0), count: 3 }));
        return;
      }
      case 'depleted': {
        const position = this.objectPosition(event.instanceId);
        if (position) this.particles.emit('debris', position, { colors: this.objectPalette(event.instanceId) ?? [DEPLETION_DUST], count: 12 });
        return;
      }
      case 'repossessed':
        this.repossess(event.entityId, event.from);
        return;
      case 'cue':
        this.entityCue(event.entityId, event.cue, event.instanceId);
        return;
    }
  }

  private repossess(entityId: EntityId, tile: TilePoint): void {
    const view = this.entities.get(entityId);
    if (!view) return;
    const from = new Vector3(tile.x, this.groundOf(tile.x, tile.y) + 0.2, tile.y);
    const to = view.rig.root.getWorldPosition(new Vector3());
    to.y += view.rig.height * view.scale * 0.55;
    this.particles.emit('debris', from, { colors: [TAPE_RED, FORM_PAPER], count: 8 });
    this.projectiles.launch('pulse', from, to, PSIONIC_VIOLET, performance.now(), REPOSSESSION_FLIGHT_MS);
  }

  private entityCue(entityId: EntityId, cue: EntityCue, instanceId?: string): void {
    const entity = this.world.entities.get(entityId);
    const view = this.entities.get(entityId);
    if (!entity || !view) return;
    const now = performance.now();
    const feet = view.rig.root.getWorldPosition(new Vector3());
    if (cue === 'levelUp') {
      this.particles.emit('aura', feet.clone().setY(view.ground + 0.06), { colors: [LEVEL_GOLD, lighten(LEVEL_GOLD, 0.45)], spawnBox: new Vector3(0.9, 0.12, 0.9) });
      return;
    }
    if (cue === 'heal') {
      this.particles.emit('motes', feet.clone().setY(view.ground + 0.5), { colors: [HEAL_GREEN, lighten(HEAL_GREEN, 0.4)], count: 16, spawnBox: new Vector3(0.7, 0.8, 0.7) });
      this.particles.emit('ring', feet.clone().setY(view.ground + 0.05), { color: HEAL_GREEN, count: 0.5 });
      return;
    }
    if (cue === 'serve') {
      this.particles.emit('ring', feet.clone().setY(view.ground + 0.05), { color: PSIONIC_VIOLET });
      this.particles.emit('motes', feet.clone().setY(view.ground + 0.6), { colors: [PSIONIC_VIOLET, FORM_PAPER], count: 18, spawnBox: new Vector3(0.7, 0.9, 0.7) });
      return;
    }
    if (this.world.isMoving(entity, now)) return;
    view.workAt = now;
    const position = instanceId ? this.objectPosition(instanceId) : null;
    const colors = (instanceId ? this.objectPalette(instanceId) : null) ?? [DEPLETION_DUST];
    this.pendingChips.push({ at: now + WORK_CONTACT * WORK_MS, position: position ?? feet.clone().setY(view.ground + 0.5), colors });
  }

  private resolveChips(now: number): void {
    for (let index = this.pendingChips.length - 1; index >= 0; index--) {
      const chips = this.pendingChips[index]!;
      if (now < chips.at) continue;
      this.particles.emit('chips', chips.position, { colors: chips.colors });
      this.particles.emit('sparks', chips.position, { colors: chips.colors, count: 2 });
      this.pendingChips.splice(index, 1);
    }
  }

  private objectPalette(instanceId: string): number[] | null {
    const view = this.zone?.objects.get(instanceId);
    let palette: number[] | null = null;
    const sample = (geometry: BufferGeometry): void => {
      const colors = geometry.getAttribute('color');
      if (palette || !colors) return;
      const stride = Math.max(1, Math.floor(colors.count / PALETTE_SAMPLES));
      palette = [];
      for (let index = 0; index < colors.count && palette.length < PALETTE_SAMPLES; index += stride) palette.push(this.sampleColor.setRGB(colors.getX(index), colors.getY(index), colors.getZ(index)).getHex());
    };
    if (view?.paint) sample(view.paint);
    return palette;
  }

  private objectPosition(instanceId: string): Vector3 | null {
    const view = this.zone?.objects.get(instanceId);
    return view ? view.group.getWorldPosition(new Vector3()).setY(view.ground + 0.4) : null;
  }

  private updateContainmentField(view: EntityView, progress: number): void {
    const root = view.rig.root;
    let field = root.getObjectByName(CONTAINMENT_FIELD) as Group | undefined;
    if (!field) {
      field = createContainmentField();
      field.name = CONTAINMENT_FIELD;
      root.add(field);
    }
    const rootScale = Math.max(0.01, root.scale.x);
    const size = Math.max(0.15, Math.max(1, view.rig.height * 0.8) * (1.15 - progress));
    field.scale.setScalar(size / rootScale);
    field.position.y = (view.rig.height * 0.5) / rootScale;
    field.rotation.y = -progress * 6;
    setContainmentFieldOpacity(field, 1 - progress ** 4);
  }

  private createEntityView(entity: ClientEntity): EntityView {
    const creature = entity.creatureId ? GAME_CONTENT.creatures.get(entity.creatureId) : undefined;
    const character = !creature && entity.appearance ? new CharacterRig(entity.appearance, entity.gear) : null;
    const rig: EntityRig = creature ? new CreatureRig(creature.model) : (character as CharacterRig);
    rig.root.userData.pick = { kind: 'entity', entityId: entity.id };
    const pickProxy = new Mesh(ENTITY_PICK_GEOMETRY, PICK_PROXY_MATERIAL);
    pickProxy.name = 'pick-proxy';
    pickProxy.visible = false;
    pickProxy.scale.y = rig.height + ENTITY_PICK_HEADROOM;
    rig.root.add(pickProxy);
    this.scene.add(rig.root);
    const scale = FOOTPRINT_MODEL_SCALE[this.world.bodySize(entity)] ?? 1;
    rig.root.scale.setScalar(scale);
    const shadow = createContactShadow();
    rig.root.add(shadow);
    const ring = entity.kind === 'player' && entity.id !== this.world.selfEntityId ? createPlayerRing() : null;
    if (ring) rig.root.add(ring);
    const view: EntityView = { rig, character, gear: entity.gear, yaw: yawOf(entity.heading), marker: null, markerKind: null, scale, shadow, ring, last: null, flashing: false, shattered: false, workAt: NEVER, ground: Number.NaN, passerBy: isBackground({ kind: 'entity', entity }), posedAt: NEVER, marks: new Map() };
    this.entities.set(entity.id, view);
    return view;
  }

  private updateEnrageMark(view: EntityView, enraged: boolean, now: number): void {
    let mark = view.rig.root.getObjectByName(ENRAGE_MARK);
    if (!enraged) {
      mark?.removeFromParent();
      return;
    }
    if (!mark) {
      mark = new Mesh(new OctahedronGeometry(0.16), new MeshBasicMaterial({ color: 0xff3c28, toneMapped: false, fog: false }));
      mark.name = ENRAGE_MARK;
      view.rig.root.add(mark);
    }
    const time = now / 1000;
    mark.position.y = view.rig.height + 0.2 + Math.sin(time * 6) * 0.04;
    mark.rotation.y = time * 3;
  }

  private updateMarks(view: EntityView, entity: ClientEntity, now: number): void {
    const body = { height: view.rig.height, scale: view.scale };
    for (const mark of ENTITY_MARKS) {
      const look = MARK_LOOKS[mark];
      if (!look) continue;
      const worn = entity.dyingAt === null && entity.marks.has(mark);
      const shown = view.marks.get(mark);
      if (worn && shown) {
        look.pose?.(shown.group, body, now - shown.since);
        continue;
      }
      if (!worn && !shown) continue;
      const at = view.rig.root.getWorldPosition(new Vector3());
      at.y += view.rig.height * view.scale * 0.5;
      this.particles.emit('debris', at, { colors: look.colors, count: 10 });
      if (shown) {
        shown.group.removeFromParent();
        view.marks.delete(mark);
        continue;
      }
      const group = look.create(body);
      view.marks.set(mark, { group, since: now });
      view.rig.root.add(group);
    }
  }

  private markerFor(entity: ClientEntity, overlay: RenderOverlay): QuestMarkerKind | null {
    if (entity.npcId) return overlay.npcMarkers.get(entity.npcId) ?? null;
    const isTarget = entity.creatureId !== undefined && entity.dyingAt === null && overlay.objectiveCreatureIds.has(entity.creatureId);
    return isTarget ? 'target' : null;
  }

  private readonly groundOfTile = (x: number, y: number): number => this.groundOf(x, y);

  private readonly eyeGroundOfTile = (x: number, y: number): number => Math.max(this.groundOf(x, y), this.rock?.topAt(x, y) ?? 0);

  private groundOf(x: number, y: number): number {
    const layout = this.world.zone?.layout;
    return layout ? groundAt(layout, x, y) : 0;
  }

  private groundHit(): Vector3 | null {
    const layout = this.world.zone?.layout;
    if (!layout) return this.raycaster.ray.intersectPlane(this.groundPlane, new Vector3());
    return rayGround(layout, this.raycaster.ray.origin, this.raycaster.ray.direction, new Vector3());
  }

  private updateBeacons(points: readonly TilePoint[], time: number): void {
    while (this.beacons.length < points.length) {
      const beacon = createAreaBeacon();
      this.scene.add(beacon);
      this.beacons.push(beacon);
    }
    this.beacons.forEach((beacon, index) => {
      const point = points[index];
      beacon.visible = point !== undefined;
      if (!point) return;
      beacon.position.set(point.x, this.groundOf(point.x, point.y) + 0.03, point.y);
      const pulse = 1 + Math.sin(time * 2.4 + index) * 0.08;
      beacon.scale.set(pulse, 1, pulse);
      beacon.rotation.y = time * 0.6;
    });
  }

  private updateQuestMarker(view: EntityView, kind: QuestMarkerKind | null, now: number): void {
    if (kind !== view.markerKind) {
      view.marker?.removeFromParent();
      view.marker = kind ? createQuestMarker(kind) : null;
      if (view.marker) view.rig.root.add(view.marker);
      view.markerKind = kind;
    }
    if (view.marker) {
      const time = now / 1000;
      view.marker.position.y = view.rig.height + 0.35 + Math.sin(time * 2.5) * 0.06;
      view.marker.rotation.y = time * 1.6 - view.yaw;
    }
  }

  private updateHover(hover: PickTarget | null, now: number): void {
    const ring = this.hoverRing;
    ring.visible = false;
    if (!hover) return;
    if (hover.kind === 'entity') {
      const position = this.world.bodyPosition(hover.entity, now);
      ring.position.set(position.x, (this.entities.get(hover.entity.id)?.ground ?? this.groundOf(position.x, position.y)) + 0.025, position.y);
      ring.scale.setScalar(this.world.bodySize(hover.entity));
      ring.visible = hover.entity.id !== this.world.selfEntityId;
    } else if (hover.kind === 'groundItem') {
      ring.position.set(hover.item.position.x, this.groundOf(hover.item.position.x, hover.item.position.y) + 0.025, hover.item.position.y);
      ring.scale.setScalar(0.7);
      ring.visible = true;
    } else if (hover.kind === 'object') {
      const origin = objectModelOrigin(hover.placement, hover.definition);
      ring.position.set(origin.x, this.groundOf(hover.placement.position.x, hover.placement.position.y) + 0.025, origin.z);
      ring.scale.setScalar(Math.hypot(hover.definition.footprint?.width ?? 1, hover.definition.footprint?.height ?? 1));
      ring.visible = true;
    } else {
      ring.position.set(hover.tile.x, this.groundOf(hover.tile.x, hover.tile.y) + 0.025, hover.tile.y);
      ring.scale.setScalar(0.8);
      ring.visible = true;
    }
    (ring.material as MeshBasicMaterial).color.setHex(hover.kind === 'tile' ? 0x4fd8ff : 0xffd23f);
  }

  private updateClickMarker(marker: ClickMarker | null, now: number): void {
    const age = marker ? (now - marker.startedAt) / 600 : 1;
    this.click.group.visible = age < 1;
    if (!marker || age >= 1) return;
    this.click.group.position.set(marker.tile.x, this.groundOf(marker.tile.x, marker.tile.y) + 0.04, marker.tile.y);
    this.click.group.scale.setScalar(1 + age * 0.6);
    this.click.material.color.setHex(marker.tone === 'walk' ? 0xffbc55 : 0xff5e3a);
    this.click.material.opacity = 1 - age;
  }
}

function shortestAngle(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;
}
