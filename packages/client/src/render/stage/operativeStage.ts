import { GAME_CONTENT, storeyIndexOf, streetLevelOf, type CharacterAppearance, type ItemId, type TilePoint, type WorldLocation } from '@containment/shared';
import { FIXED_COLOUR, GEAR_COLOUR } from '../../lowpoly/gearColours.ts';
import { Group, Mesh, PerspectiveCamera, Scene, Vector3, type Object3D } from 'three';
import { library } from '../../cache/library.ts';
import { colourOf } from '../../lowpoly/colour.ts';
import { recolour } from '../../lowpoly/model.ts';
import { PIECE } from '../../lowpoly/wallSet.ts';
import { frameIntervalFor, gameSettings, weatherDensityFor, type GameSettings } from '../../state/gameSettings.ts';
import { zoneOfLevel } from '../../state/levelZone.ts';
import type { ActiveZone } from '../../state/worldState.ts';
import { CharacterRig } from '../actors/characterRig.ts';
import { nearPlaneFor } from '../cameraRig.ts';
import { plainModel } from '../plainModel.ts';
import { SceneLook } from '../sceneLook.ts';
import { setFieldSkyMask } from '../surface/fieldLights.ts';
import { createBlendedAmbience, sampleAmbience } from '../world/ambienceBlend.ts';
import { buildEnclosingRock, cutRockAlong, isEnclosedLevel, type EnclosingRock } from '../world/enclosingRock.ts';
import { groundAt } from '../world/ground.ts';
import { buildBudgetFor, HIDDEN_BUDGET_MS, LevelScene, type LightSource } from '../world/levelScene.ts';
import { createShaderWarmup } from '../world/shaderWarmup.ts';
import { Sight } from '../world/sight.ts';
import { SkyMask } from '../world/skyMask.ts';
import { WeatherLayer } from '../world/weatherLayer.ts';
import { frameSubject, type FreeArea, type StageShot } from './framing.ts';
import { viewpointFor, type Viewpoint } from './viewpoint.ts';

export interface StageSubject {
  readonly appearance: CharacterAppearance;
  readonly gear: readonly ItemId[];
  readonly location: WorldLocation;
}

export interface StageHandover {
  readonly canvas: HTMLCanvasElement;
  readonly look: SceneLook;
  readonly scenes: readonly LevelScene[];
}

interface Placing {
  readonly zone: ActiveZone;
  readonly street: LevelScene;
  readonly upper: LevelScene | null;
  readonly rock: EnclosingRock | null;
}

interface CameraPose {
  yaw: number;
  distance: number;
  fov: number;
  aim: number;
  rise: number;
  shiftX: number;
  shiftY: number;
}

const NOTHING: ReadonlySet<string> = new Set();
const PAD_HEIGHT = 0.05;
const PAD_LIGHT = '#13d4e8';
const PAD_REAR = '#ff237d';
const PAD_SPIN = 0.12;
const RESTING_TURN = 0.38;
const DRAG_SENSITIVITY = 0.011;
const TURN_STEP = Math.PI / 4;
const TURN_EASE = 9;
const CAMERA_EASE = 4.2;
const STROLL_PHASE = 5.6;
const EYE_RISE = { figure: 0.42, head: 0.1 } as const;
const ENTRANCE = { distance: 1.32, yaw: 0.34, rise: 0.5 } as const;
const DEPARTURE = { distance: 0.62, fov: 1.5 } as const;
const DRIFT = { yaw: 0.035, rise: 0.05, pace: 0.21 } as const;
const PARALLAX = { yaw: 0.09, rise: 0.12 } as const;
const EYE_CLEARANCE = 0.6;
const LARGEST_STEP = 0.1;

const STAGE_LIGHTS = [
  { ahead: 1.5, aside: 1.2, up: 2.3, color: 0xffe3c4, intensity: 0.7, radius: 3.4 },
  { ahead: -1.3, aside: -1.2, up: 1.9, color: 0x27e3ff, intensity: 1.1, radius: 2.6 },
  { ahead: -1.2, aside: 1.3, up: 1.5, color: 0xff2385, intensity: 1.1, radius: 2.6 },
] as const;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function freeGeometry(root: Object3D): void {
  root.traverse((child) => {
    if (child instanceof Mesh) child.geometry.dispose();
  });
}

const buildPad = (): Group =>
  plainModel(recolour(library().piece(PIECE.pedestal), new Map([[GEAR_COLOUR.glow, colourOf(PAD_LIGHT)], [FIXED_COLOUR.signal, colourOf(PAD_REAR)]])), { castShadow: false, receiveShadow: true });

const scenesOf = ({ street, upper }: Pick<Placing, 'street' | 'upper'>): LevelScene[] => (upper ? [street, upper] : [street]);

const sameTile = (left: TilePoint, right: TilePoint): boolean => left.x === right.x && left.y === right.y;

export class OperativeStage {
  readonly element = document.createElement('div');
  walking = false;
  private readonly canvas = document.createElement('canvas');
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.3, 900);
  private readonly look: SceneLook;
  private readonly sight = new Sight();
  private readonly skyMask = new SkyMask();
  private readonly weather = new WeatherLayer(this.skyMask);
  private readonly pad = buildPad();
  private readonly performer = new Group();
  private readonly lights: LightSource[] = STAGE_LIGHTS.map(({ color, intensity, radius }, seed) => ({ position: new Vector3(), color, intensity, radius, flicker: false, seed }));
  private readonly ambience = createBlendedAmbience();
  private readonly pose: CameraPose = { yaw: 0, distance: 4, fov: 30, aim: 0.9, rise: 0, shiftX: 0, shiftY: 0 };
  private readonly pointer = { x: 0, y: 0 };
  private readonly feet = new Vector3();
  private readonly focus = new Vector3();
  private readonly resizeObserver = new ResizeObserver(() => this.resize());
  private readonly listening = new AbortController();
  private readonly stopSettings: () => void;
  private settings: GameSettings = gameSettings.current;
  private rig: CharacterRig | null = null;
  private location: WorldLocation | null = null;
  private viewpoint: Viewpoint | null = null;
  private placing: Placing | null = null;
  private free: () => FreeArea = () => ({ left: 0, top: 0, right: this.element.clientWidth, bottom: this.element.clientHeight });
  private shot: StageShot = 'figure';
  private turned = RESTING_TURN;
  private turnTo = RESTING_TURN;
  private walkPhase = 0;
  private revealed = false;
  private entering = false;
  private departing = false;
  private frame = 0;
  private lastFrame = performance.now();

  constructor() {
    this.element.className = 'operative-stage';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.element.append(this.canvas);
    this.look = new SceneLook(this.canvas, this.scene, this.camera);
    this.scene.add(this.pad, this.performer, this.weather.root);
    this.stopSettings = gameSettings.subscribe((settings) => this.applySettings(settings));
    this.resizeObserver.observe(this.element);
    this.listenForTurning();
    window.addEventListener('pointermove', this.onPointer, { signal: this.listening.signal });
    this.look.warm(createShaderWarmup(), this.scene, this.camera);
    this.frame = requestAnimationFrame(this.tick);
  }

  present(subject: StageSubject): void {
    this.dress(subject.appearance, subject.gear);
    this.departing = false;
    const before = this.location;
    this.location = subject.location;
    if (before && before.levelId === subject.location.levelId && sameTile(before.position, subject.location.position)) return;
    this.turned = this.turnTo = RESTING_TURN;
    this.place(subject.location);
  }

  dress(appearance: CharacterAppearance, gear: readonly ItemId[]): void {
    if (this.rig) {
      this.rig.setLook(appearance, gear);
      return;
    }
    this.rig = new CharacterRig(appearance, gear);
    this.performer.add(this.rig.root);
  }

  within(free: () => FreeArea): void {
    this.free = free;
  }

  frameShot(shot: StageShot): void {
    this.shot = shot;
    if (shot === 'head') this.turnTo = Math.round((this.turnTo - RESTING_TURN) / (Math.PI * 2)) * Math.PI * 2 + RESTING_TURN;
  }

  turn(direction: 1 | -1): void {
    this.turnTo += direction * TURN_STEP;
  }

  depart(leaving: boolean): void {
    this.departing = leaving;
  }

  dispose(): void {
    this.close();
    this.strike();
    this.look.dispose();
    this.look.release();
  }

  handOver(): StageHandover {
    const { canvas, look, placing } = this;
    this.close();
    for (const own of [this.pad, this.weather.root]) freeGeometry(own);
    this.skyMask.texture.dispose();
    placing?.rock?.dispose();
    this.placing = null;
    canvas.removeAttribute('aria-hidden');
    return { canvas, look, scenes: placing ? scenesOf(placing) : [] };
  }

  private close(): void {
    cancelAnimationFrame(this.frame);
    this.listening.abort();
    this.resizeObserver.disconnect();
    this.stopSettings();
    this.rig?.dispose();
    this.element.remove();
  }

  private place(location: WorldLocation): void {
    const definition = GAME_CONTENT.levels.get(location.levelId);
    if (!definition) return;
    if (this.placing?.zone.definition.id !== definition.id) {
      this.strike();
      this.placing = this.build(zoneOfLevel(GAME_CONTENT, definition));
    }
    const { zone } = this.placing!;
    this.viewpoint = viewpointFor(zone, GAME_CONTENT, location.position);
    const { tile } = this.viewpoint;
    this.feet.set(tile.x, groundAt(zone.layout, tile.x, tile.y), tile.y);
    for (const scene of scenesOf(this.placing!)) {
      scene.root.visible = false;
      scene.stream(tile, HIDDEN_BUDGET_MS);
    }
    sampleAmbience(definition, tile, this.ambience);
    this.look.applyAmbience(this.ambience);
    this.look.resetLights();
    this.revealed = false;
    this.entering = true;
    this.element.classList.remove('arrived');
  }

  private build(zone: ActiveZone): Placing {
    const { definition } = zone;
    const below = GAME_CONTENT.levels.get(streetLevelOf(definition)) ?? definition;
    const street = new LevelScene({ definition: below, layout: below.layout });
    const upper = below === definition ? null : new LevelScene(zone);
    if (upper) street.standBeneath({ storey: storeyIndexOf(definition), draws: (chunk) => upper.hasDrawn(chunk) });
    const rock = isEnclosedLevel(below) ? buildEnclosingRock(below) : null;
    const placing = { zone, street, upper, rock };
    this.scene.add(...scenesOf(placing).map(({ root }) => root));
    if (rock) this.scene.add(rock.mesh);
    return placing;
  }

  private strike(): void {
    if (!this.placing) return;
    for (const scene of scenesOf(this.placing)) {
      scene.root.removeFromParent();
      scene.dispose();
    }
    this.placing.rock?.dispose();
    this.placing = null;
  }

  private applySettings(settings: GameSettings): void {
    this.settings = settings;
    if (this.look.applyGraphics(settings)) this.resize();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.element;
    if (width === 0 || height === 0) return;
    this.camera.aspect = width / height;
    this.look.resize(width, height);
    if (this.viewpoint) this.moveCamera(1, true);
  }

  private readonly onPointer = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };

  private listenForTurning(): void {
    let lastX: number | null = null;
    const { signal } = this.listening;
    this.canvas.addEventListener('pointerdown', (event) => {
      lastX = event.clientX;
      this.canvas.setPointerCapture(event.pointerId);
    }, { signal });
    this.canvas.addEventListener('pointermove', (event) => {
      if (lastX === null) return;
      this.turnTo += (event.clientX - lastX) * DRAG_SENSITIVITY;
      this.turned = this.turnTo;
      lastX = event.clientX;
    }, { signal });
    const release = (): void => {
      lastX = null;
    };
    this.canvas.addEventListener('pointerup', release, { signal });
    this.canvas.addEventListener('pointercancel', release, { signal });
  }

  private moveCamera(delta: number, snap: boolean): void {
    const viewpoint = this.viewpoint;
    if (!viewpoint) return;
    const view = { width: this.element.clientWidth, height: this.element.clientHeight };
    const target = frameSubject(view, this.free(), this.rig?.height ?? 1.8, viewpoint.distance, this.shot);
    const pose = this.pose;
    const share = snap || reducedMotion.matches ? 1 : 1 - Math.exp(-delta * CAMERA_EASE);
    const ease = (from: number, to: number): number => from + (to - from) * share;
    if (this.entering) {
      this.entering = false;
      const still = reducedMotion.matches;
      Object.assign(pose, target, {
        yaw: viewpoint.yaw + (still ? 0 : ENTRANCE.yaw),
        distance: target.distance * (still ? 1 : ENTRANCE.distance),
        rise: EYE_RISE[this.shot] + (still ? 0 : ENTRANCE.rise),
      });
      return;
    }
    pose.yaw = ease(pose.yaw, viewpoint.yaw);
    pose.distance = ease(pose.distance, target.distance * (this.departing ? DEPARTURE.distance : 1));
    pose.fov = ease(pose.fov, Math.min(90, target.fov * (this.departing ? DEPARTURE.fov : 1)));
    pose.aim = ease(pose.aim, target.aim);
    pose.rise = ease(pose.rise, EYE_RISE[this.shot]);
    pose.shiftX = ease(pose.shiftX, target.shiftX);
    pose.shiftY = ease(pose.shiftY, target.shiftY);
  }

  private aimCamera(time: number): void {
    const { pose, camera, feet, focus } = this;
    const { clientWidth: width, clientHeight: height } = this.element;
    const alive = reducedMotion.matches ? 0 : 1;
    const yaw = pose.yaw + (Math.sin(time * DRIFT.pace) * DRIFT.yaw - this.pointer.x * PARALLAX.yaw) * alive;
    const rise = pose.rise + (Math.cos(time * DRIFT.pace * 1.3) * DRIFT.rise + this.pointer.y * PARALLAX.rise) * alive;
    focus.set(feet.x, feet.y + PAD_HEIGHT + pose.aim, feet.z);
    camera.position.set(focus.x + Math.sin(yaw) * pose.distance, focus.y + rise, focus.z + Math.cos(yaw) * pose.distance);
    const zone = this.placing?.zone;
    if (zone) camera.position.y = Math.max(camera.position.y, groundAt(zone.layout, camera.position.x, camera.position.z) + EYE_CLEARANCE);
    camera.lookAt(focus);
    camera.fov = pose.fov;
    camera.near = nearPlaneFor(pose.distance);
    camera.setViewOffset(width, height, pose.shiftX, pose.shiftY, width, height);
  }

  private lightSubject(): void {
    const { feet, pose } = this;
    const [forwardX, forwardZ] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
    STAGE_LIGHTS.forEach(({ ahead, aside, up }, index) => {
      this.lights[index]!.position.set(feet.x + forwardX * ahead + forwardZ * aside, feet.y + up, feet.z + forwardZ * ahead - forwardX * aside);
    });
  }

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    const interval = frameIntervalFor(this.settings.frameCap);
    if (interval > 0 && now - this.lastFrame < interval) return;
    const delta = Math.min(LARGEST_STEP, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.rig || !this.placing || !this.viewpoint || this.element.clientWidth === 0) return;
    this.draw(this.rig, this.placing, this.viewpoint, now / 1000, delta);
  };

  private draw(rig: CharacterRig, placing: Placing, { tile }: Viewpoint, time: number, delta: number): void {
    const { camera, feet, focus, look } = this;
    const { zone, rock } = placing;
    const scenes = scenesOf(placing);
    for (const scene of scenes) scene.stream(tile, this.revealed ? buildBudgetFor(delta) : HIDDEN_BUDGET_MS);
    if (!this.revealed && look.shadersReady && scenes.every((scene) => !scene.loading)) {
      this.revealed = true;
      for (const scene of scenes) scene.root.visible = true;
      this.element.classList.add('arrived');
    }
    if (!look.shadersReady) return;
    this.moveCamera(delta, false);
    this.aimCamera(time);
    this.lightSubject();

    this.turned += (this.turnTo - this.turned) * Math.min(1, delta * TURN_EASE);
    if (this.walking) this.walkPhase += delta * STROLL_PHASE;
    rig.animate({ moving: this.walking, walkPhase: this.walkPhase, time });
    this.performer.position.set(feet.x, feet.y + PAD_HEIGHT, feet.z);
    this.performer.rotation.y = this.pose.yaw + this.turned;
    this.pad.position.copy(this.performer.position);
    if (!reducedMotion.matches) this.pad.rotation.y += delta * PAD_SPIN;

    const viewDistance = camera.position.distanceTo(focus);
    const placeLights = scenes.flatMap((scene) => scene.lights);
    const lights = this.revealed ? [...placeLights, ...this.lights] : this.lights;
    look.followFocus(viewDistance);
    look.aimKeyLight(focus, viewDistance);
    look.matchBloomToDistance(viewDistance);
    const sight = this.sight.aim(camera, look.shadowReach);
    for (const scene of scenes) {
      scene.cull(sight);
      scene.update(time, NOTHING, NOTHING, NOTHING, { open: NOTHING, self: null });
      scene.updateCutaway(camera.position, focus, tile);
    }
    if (rock) cutRockAlong(camera.position, focus);
    look.updateLights(lights, delta, time, focus);
    if (this.skyMask.follow(zone.definition, focus.x, focus.z)) setFieldSkyMask(this.skyMask.texture, this.skyMask.originX, this.skyMask.originZ);
    const density = reducedMotion.matches ? 0 : weatherDensityFor(this.settings.weather);
    this.weather.update({ delta, time, focus, camera: camera.position, ambience: this.ambience, enabled: density > 0, density, sources: placeLights, viewportHeight: look.canvasHeight, fov: camera.fov, ground: feet.y });
    look.flash = this.weather.flash;
    look.render(camera, delta);
  }
}
