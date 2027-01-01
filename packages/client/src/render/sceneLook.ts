import { Color, DirectionalLight, FogExp2, HemisphereLight, LinearSRGBColorSpace, MathUtils, SRGBColorSpace, Vector3, type Camera, type Object3D, type Scene } from 'three';
import type { FramePipeline } from './framePipeline.ts';
import { ResolutionPace } from './resolutionPace.ts';
import { createFrame } from './gpu/backend.ts';
import { assignLights, type LightAssignment } from './lightAssignment.ts';
import { neonNow, setNeonMoves, setNeonTime } from '../lowpoly/neonBeat.ts';
import { buildFieldLightGrid, clearFieldLights, FIELD_LIGHT_LIMIT, fieldLightFade, fieldSkylight, KEY_LIGHT_OFFSET, setFieldAmbientGlow, setFieldAtmosphere, setFieldHd, setFieldLights, setFieldMirrorMask, setFieldTime, type FieldLight } from './surface/fieldLights.ts';
import { lighten } from './surface/tint.ts';
import { isConstrained } from '../state/deviceBudget.ts';
import { SkyDome } from './sky/skyDome.ts';
import { createSkyLook, skyLookFor } from './sky/skyLook.ts';
import { airDensityFor, setAir, setAirFocus } from './sky/air.ts';
import { sceneColorOf } from './sky/toneCurve.ts';
import { wetnessOf, type BlendedAmbience } from './world/ambienceBlend.ts';
import { setBeamWeather } from './world/lightBeams.ts';
import type { LightSource } from './world/levelScene.ts';
import type { ShadowReach } from './world/sight.ts';
import { DEFAULT_SETTINGS, frameIntervalFor, glowStrengthFor, lightLimitFor, pixelRatioFor, samplesFor, shadowMapSizeFor, type GameSettings } from '../state/gameSettings.ts';

const LIGHT_INTENSITY_SCALE = 14;
const LIGHT_REACH = 1.4;
const AMBIENT_BASE = 2.9;
const AMBIENT_DARKNESS_WEIGHT = 2.3;
const AMBIENT_FLOOR = 0.6;
const AMBIENT_SKY_LIFT = 0.74;
const AMBIENT_SKY_LIFT_PER_DARKNESS = 0.3;
const AMBIENT_GROUND_LIFT = 0.32;
const NIGHT_FILL_CUT = 0.23;
const NIGHT_KEY_CUT = 0.25;
const NIGHT_MIST_CUT = 0.45;
const AMBIENT_CATCH = 2;
const NIGHT_HOT_CORE = 0.75;
const KEY_BASE = 1;
const KEY_DARKNESS_WEIGHT = 0.7;
const KEY_FLOOR = 0.35;
const LIGHT_REASSIGN_SECONDS = 0.25;
const BASE_EXPOSURE = 1.4;
const SHARPEN_AMOUNT = 0.15;
const SHARPEN_MAX_PIXEL_RATIO = 1.5;
const LEGACY_FOG_SHARE = 0.5;
const SURVEY_AMBIENT = 4.2;
const SURVEY_KEY = 1.4;
const SUN_COLOR = 0xf6f2ff;
const SHADE_COLOR = 0xcfe8ff;
const SUN_BOOST = 1.6;
const SKY_BRIGHTNESS_GAIN = 1.2;
const DUSK_AMBIENT_CUT = 0.72;
const DUSK_KEY_CUT = 0.55;
const SKY_SUN_TINT = 0.4;
const LUMINANCE = { r: 0.2126, g: 0.7152, b: 0.0722 } as const;
const NIGHT_FROM = 0.3;
const NIGHT_TO = 0.5;
const GRADE_SATURATION = 0.12;
const DAYLIGHT_SATURATION_CUT = 0.5;
const GRADE_CURVE = 0.22;
const NIGHT_TOE = 0.025;
const DAY_VIGNETTE = 0.3;
const NIGHT_VIGNETTE = 0.18;
const NO_LIGHTS: LightAssignment<LightSource> = { lights: [], edge: Infinity };

const LIGHT_DIRECTION = new Vector3(...KEY_LIGHT_OFFSET).normalize();
const LIGHT_RIGHT = new Vector3().crossVectors(LIGHT_DIRECTION, new Vector3(0, 1, 0)).normalize();
const LIGHT_UP = new Vector3().crossVectors(LIGHT_RIGHT, LIGHT_DIRECTION).normalize();
const SHADOW_AXES = [LIGHT_RIGHT, LIGHT_UP, LIGHT_DIRECTION] as const;
const SHADOW_REACH_PER_DISTANCE = 0.9;
const SHADOW_REACH_MIN = 8;
const SHADOW_REACH_MAX = 20;
const SHADOW_REACH_STEP = 0.5;
const LIGHT_SLANT = Math.hypot(KEY_LIGHT_OFFSET[0], KEY_LIGHT_OFFSET[2]) / KEY_LIGHT_OFFSET[1];
const SHADOW_CASTER_REACH = 20;
const SHADOW_DEPTH_BIAS = 0.032;
const CONSTRAINED_SHADOW_FRAMES = 2;
const SMOOTH_FRAME_MS = 1000 / 60;
const LEAST_PACED_RATIO = 1;
const GROUND_FOG_PER_HAZE = 1.6;
const GROUND_FOG_PER_MIST = 0.18;
const GROUND_FOG_LIMIT = 0.4;
const MIST_GAIN = 2.4;
const MIST_WHITE = 0.04;
const FLASH_AMBIENT = 2.2;
const FLASH_KEY = 1.5;
const FLASH_SKY = 0x8fa6c8;
const FLASH_SKY_MIX = 0.6;
const BLOOM_STRENGTH = 0.6;
const BLOOM_RADIUS = 0.35;
const NIGHT_BLOOM_RADIUS = 0.5;
const BLOOM_REFERENCE_DISTANCE = 11;
const BLOOM_DISTANCE_RESPONSE = 0.4;
const BLOOM_STRENGTH_RANGE = { minimum: 0.4, maximum: 0.8 } as const;
const NIGHT_BLOOM_LIFT = 0.47;

export interface AmbienceLight {
  readonly sky: Color;
  readonly ground: Color;
  readonly key: Color;
  fill: number;
  sun: number;
  skyBrightness: number;
}

export interface FinishLook {
  saturation: number;
  curve: number;
  toe: number;
  vignette: number;
}

export interface NightLook {
  mistGain: number;
  hotCore: number;
}

export interface ShadowFrame {
  readonly standoff: number;
  readonly far: number;
}

export const createAmbienceLight = (): AmbienceLight => ({ sky: new Color(), ground: new Color(), key: new Color(), fill: 0, sun: 0, skyBrightness: 0 });

export const luminanceOf = (color: Color): number => color.r * LUMINANCE.r + color.g * LUMINANCE.g + color.b * LUMINANCE.b;

const skyChannels = { r: 0, g: 0, b: 0 };
const skyHue = new Color();
const sunTint = new Color();

export function lightAmbience(ambience: BlendedAmbience, into: AmbienceLight = createAmbienceLight()): AmbienceLight {
  const { r, g, b } = ambience.sky.getRGB(skyChannels, SRGBColorSpace);
  const skyBrightness = Math.min(1, Math.max(r, g, b) * SKY_BRIGHTNESS_GAIN);
  const dusk = ambience.daylight * (1 - skyBrightness);
  const tint = ambience.tint.getHex();
  into.sky.setHex(lighten(tint, AMBIENT_SKY_LIFT - ambience.darkness * AMBIENT_SKY_LIFT_PER_DARKNESS));
  into.ground.setHex(lighten(tint, AMBIENT_GROUND_LIFT));
  const night = nightOf(ambience.darkness);
  into.fill = Math.max((AMBIENT_BASE - ambience.darkness * AMBIENT_DARKNESS_WEIGHT) * (1 - dusk * DUSK_AMBIENT_CUT), AMBIENT_FLOOR / luminanceOf(into.sky)) * (1 - NIGHT_FILL_CUT * night);
  into.sun = Math.max(KEY_FLOOR, (KEY_BASE - ambience.darkness * KEY_DARKNESS_WEIGHT) * (1 + ambience.daylight * SUN_BOOST * skyBrightness) * (1 - dusk * DUSK_KEY_CUT) * (1 - NIGHT_KEY_CUT * night));
  const peak = Math.max(ambience.sky.r, ambience.sky.g, ambience.sky.b);
  if (peak > 0) skyHue.copy(ambience.sky).multiplyScalar(1 / peak);
  else skyHue.setRGB(1, 1, 1);
  sunTint.setHex(SUN_COLOR).lerp(skyHue, SKY_SUN_TINT * (1 - skyBrightness));
  into.key.setHex(SHADE_COLOR).lerp(sunTint, ambience.daylight);
  into.skyBrightness = skyBrightness;
  return into;
}

export const nightOf = (darkness: number): number => MathUtils.smoothstep(darkness, NIGHT_FROM, NIGHT_TO);

export function finishFor(darkness: number, daylight: number, into: FinishLook = { saturation: 1, curve: 0, toe: 0, vignette: 0 }): FinishLook {
  const night = nightOf(darkness);
  into.saturation = 1 + GRADE_SATURATION * (1 - DAYLIGHT_SATURATION_CUT * daylight * (1 - darkness));
  into.curve = GRADE_CURVE * (1 - night);
  into.toe = NIGHT_TOE * night;
  into.vignette = MathUtils.lerp(DAY_VIGNETTE, NIGHT_VIGNETTE, night);
  return into;
}

export function nightLookFor(darkness: number, into: NightLook = { mistGain: 1, hotCore: 0 }): NightLook {
  const night = nightOf(darkness);
  into.mistGain = 1 - NIGHT_MIST_CUT * night;
  into.hotCore = NIGHT_HOT_CORE * night;
  return into;
}

export function shadowFrameFor(half: number): ShadowFrame {
  const standoff = half * LIGHT_SLANT + SHADOW_CASTER_REACH;
  return { standoff, far: 2 * standoff };
}

export class SceneLook {
  private readonly frame: FramePipeline;
  private graphics: GameSettings = DEFAULT_SETTINGS;
  private pixelRatio = 1;
  private size: { readonly width: number; readonly height: number } | null = null;
  private readonly pace = isConstrained() ? new ResolutionPace() : null;
  private glowStrength = 1;
  private lightLimit = FIELD_LIGHT_LIMIT;
  private readonly hemisphere = new HemisphereLight(0x9fc6d6, 0x05080a, 0.6);
  private readonly keyLight = new DirectionalLight(0xcfe8ff, 0.7);
  private readonly fog = new FogExp2(0x000000, 0);
  private readonly background = new Color();
  private readonly light = createAmbienceLight();
  private readonly finishLook = finishFor(0, 0);
  private readonly nightLook = nightLookFor(0);
  private wantedSize: { readonly width: number; readonly height: number } | null = null;
  private shadowHalf = 0;
  private shadowStandoff = 0;
  private readonly shadowFrames = isConstrained() ? CONSTRAINED_SHADOW_FRAMES : 1;
  private shadowFrame = 0;
  private assignedLights: LightAssignment<LightSource> = NO_LIGHTS;
  private readonly fieldLights: FieldLight[] = Array.from({ length: FIELD_LIGHT_LIMIT }, () => ({ position: new Vector3(), color: new Color(), reach: 0 }));
  private lightTimer = 0;
  private activeFieldLights: FieldLight[] = [];
  private survey = false;
  private lastAmbience: BlendedAmbience | null = null;
  private readonly hazeColor = new Color();
  private readonly mistColor = new Color();
  private readonly ambientGlow = new Color();
  private flashesLit = false;
  private readonly snappedFocus = new Vector3();
  private readonly flashColor = new Color(FLASH_SKY);
  private readonly flashShown = new Color();
  private readonly sky = new SkyDome();
  private readonly skyLook = createSkyLook();
  flash = 0;

  constructor(canvas: HTMLCanvasElement, scene: Scene, camera: Camera) {
    this.frame = createFrame(canvas, scene, camera, BASE_EXPOSURE);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.normalBias = 0.02;
    this.keyLight.shadow.autoUpdate = false;
    this.fitShadow(SHADOW_REACH_MIN);
    this.frame.prepareLight(this.keyLight);
    this.moveTo(scene, camera);
  }

  moveTo(scene: Scene, camera: Camera): void {
    scene.fog = this.fog;
    scene.background = this.background;
    scene.add(this.hemisphere, this.keyLight, this.keyLight.target, this.sky.mesh);
    this.frame.moveTo(scene, camera);
  }

  warm(root: Object3D, scene: Scene, camera: Camera): void {
    this.fitCanvas();
    this.frame.warm(root, scene, camera);
  }

  get shadersReady(): boolean {
    return this.frame.ready;
  }

  get canvasHeight(): number {
    return this.frame.height;
  }

  resize(width: number, height: number): void {
    this.wantedSize = { width, height };
  }

  private fitCanvas(): void {
    if (!this.wantedSize) return;
    const { width, height } = (this.size = this.wantedSize);
    this.wantedSize = null;
    const chosen = pixelRatioFor(this.graphics.renderScale, window.devicePixelRatio);
    this.pixelRatio = chosen * (this.pace?.share ?? 1);
    this.frame.setSize(width, height, this.pixelRatio);
    this.frame.setSamples(samplesFor(this.graphics.antialiasing, chosen, isConstrained()));
    this.applyFinish();
  }

  private applyFinish(): void {
    const { grading, vignette, grain, sharpen } = this.graphics;
    Object.assign(this.frame.look, {
      sharpen: sharpen && this.pixelRatio < SHARPEN_MAX_PIXEL_RATIO ? SHARPEN_AMOUNT : 0,
      grade: grading ? 1 : 0,
      saturation: this.finishLook.saturation,
      curve: this.finishLook.curve,
      toe: this.finishLook.toe,
      vignette: vignette ? this.finishLook.vignette : 0,
      grain: grain ? 1 : 0,
      smoothing: this.graphics.antialiasing === 'off' ? 0 : 1,
    });
  }

  applyGraphics(settings: GameSettings): boolean {
    const needsResize = settings.renderScale !== this.graphics.renderScale || settings.antialiasing !== this.graphics.antialiasing;
    if (this.pace && (needsResize || settings.frameCap !== this.graphics.frameCap)) {
      this.pace.reset();
      this.wantedSize ??= this.size;
    }
    this.graphics = settings;
    this.glowStrength = glowStrengthFor(settings.glow);
    this.frame.look.glow = this.glowStrength > 0;
    this.frame.look.exposure = BASE_EXPOSURE * settings.brightness;
    const lightLimit = lightLimitFor(settings.lights);
    if (lightLimit !== this.lightLimit) {
      this.lightLimit = lightLimit;
      this.lightTimer = 0;
    }
    this.applyFinish();
    const mapSize = shadowMapSizeFor(settings.shadows);
    if (this.keyLight.shadow.mapSize.x !== mapSize) {
      this.keyLight.shadow.mapSize.set(mapSize, mapSize);
      this.frame.resetShadow(this.keyLight);
    }
    this.keyLight.castShadow = settings.shadows !== 'off';
    setNeonMoves(settings.neon);
    this.setHd(settings.hd);
    return needsResize;
  }

  get hdActive(): boolean {
    return this.frame.hd;
  }

  setBevel(on: boolean): void {
    this.frame.setBevel(on);
  }

  setHd(on: boolean): void {
    if (on === this.frame.hd) return;
    this.frame.setHd(on);
    setFieldHd(on);
  }

  setSurvey(on: boolean): void {
    this.survey = on;
    if (this.lastAmbience) this.applyAmbience(this.lastAmbience);
  }

  applyAmbience(ambience: BlendedAmbience): void {
    this.lastAmbience = ambience;
    skyLookFor(ambience, nightOf(ambience.darkness), this.skyLook);
    const light = lightAmbience(ambience, this.light);
    this.hemisphere.color.copy(light.sky);
    this.hemisphere.groundColor.copy(light.ground);
    this.hemisphere.intensity = light.fill;
    this.keyLight.color.copy(light.key);
    this.keyLight.intensity = light.sun;
    const airDensity = airDensityFor(ambience, nightOf(ambience.darkness));
    this.fog.density = this.survey ? 0 : airDensity * LEGACY_FOG_SHARE;
    const groundFog = this.survey ? 0 : Math.min(GROUND_FOG_LIMIT, Math.max(0, (ambience.haze - 1) * GROUND_FOG_PER_HAZE + ambience.weather.mist * GROUND_FOG_PER_MIST));
    nightLookFor(this.survey ? 0 : ambience.darkness, this.nightLook);
    this.frame.look.hotCore = this.nightLook.hotCore;
    this.mistColor.copy(ambience.fog).multiplyScalar(MIST_GAIN * this.nightLook.mistGain).lerp(this.flashColor.setRGB(1, 1, 1), MIST_WHITE);
    setBeamWeather(this.survey ? 0 : ambience.haze, ambience.weather.mist, ambience.weather.rain);
    setFieldAtmosphere({ groundFog, mistColor: this.mistColor, wetness: wetnessOf(ambience) });
    if (this.flash > 0 && !this.survey) {
      this.hemisphere.intensity += this.flash * FLASH_AMBIENT;
      this.keyLight.intensity += this.flash * FLASH_KEY;
      this.flashShown.setHex(FLASH_SKY, LinearSRGBColorSpace);
      this.skyLook.horizon.lerp(this.flashShown, this.flash * FLASH_SKY_MIX);
      this.skyLook.zenith.lerp(this.flashShown, this.flash * FLASH_SKY_MIX);
    }
    this.sky.apply(this.skyLook, BASE_EXPOSURE);
    sceneColorOf(this.skyLook.horizon, BASE_EXPOSURE, this.background);
    sceneColorOf(this.skyLook.haze, BASE_EXPOSURE, this.hazeColor);
    this.fog.color.copy(this.hazeColor);
    setAir(airDensity, this.hazeColor, this.background, this.survey ? 0 : 1);
    if (this.survey) {
      this.hemisphere.intensity = SURVEY_AMBIENT;
      this.keyLight.intensity = SURVEY_KEY;
    }
    fieldSkylight.sky.value.copy(this.hemisphere.color).multiplyScalar(this.hemisphere.intensity);
    fieldSkylight.ground.value.copy(this.hemisphere.groundColor).multiplyScalar(this.hemisphere.intensity);
    setFieldAmbientGlow(this.ambientGlow.copy(this.hemisphere.color).multiplyScalar((this.hemisphere.intensity * AMBIENT_CATCH) / Math.PI));
    const darkness = this.survey ? 0 : ambience.darkness;
    finishFor(darkness, ambience.daylight, this.finishLook);
    this.frame.look.bloomRadius = MathUtils.lerp(BLOOM_RADIUS, NIGHT_BLOOM_RADIUS, nightOf(darkness));
    this.applyFinish();
  }

  followFocus(distance: number): void {
    setAirFocus(distance);
  }

  aimKeyLight(focus: Vector3, distance: number): void {
    const half = MathUtils.clamp(distance * SHADOW_REACH_PER_DISTANCE, SHADOW_REACH_MIN, SHADOW_REACH_MAX);
    if (Math.abs(this.shadowHalf - half) > SHADOW_REACH_STEP) this.fitShadow(half);
    const shadow = this.keyLight.shadow.camera;
    const texel = (shadow.right - shadow.left) / this.keyLight.shadow.mapSize.x;
    const along = Math.round(focus.dot(LIGHT_RIGHT) / texel) * texel;
    const across = Math.round(focus.dot(LIGHT_UP) / texel) * texel;
    const depth = focus.dot(LIGHT_DIRECTION);
    this.snappedFocus.copy(LIGHT_RIGHT).multiplyScalar(along).addScaledVector(LIGHT_UP, across).addScaledVector(LIGHT_DIRECTION, depth);
    this.keyLight.position.copy(this.snappedFocus).addScaledVector(LIGHT_DIRECTION, this.shadowStandoff);
    this.keyLight.target.position.copy(this.snappedFocus);
  }

  get shadowReach(): ShadowReach | null {
    return this.keyLight.castShadow ? { centre: this.snappedFocus, axes: SHADOW_AXES, across: this.shadowHalf, along: this.shadowStandoff } : null;
  }

  private fitShadow(half: number): void {
    const { standoff, far } = shadowFrameFor(half);
    const shadow = this.keyLight.shadow;
    this.shadowHalf = half;
    this.shadowStandoff = standoff;
    shadow.camera.left = -half;
    shadow.camera.right = half;
    shadow.camera.top = half;
    shadow.camera.bottom = -half;
    shadow.camera.far = far;
    shadow.bias = -SHADOW_DEPTH_BIAS / (far - shadow.camera.near);
    shadow.camera.updateProjectionMatrix();
  }

  matchBloomToDistance(distance: number): void {
    const scale = Math.pow(Math.max(0, distance) / BLOOM_REFERENCE_DISTANCE, BLOOM_DISTANCE_RESPONSE);
    const darkness = this.survey ? 0 : (this.lastAmbience?.darkness ?? 0);
    const night = 1 + darkness * nightOf(darkness) * NIGHT_BLOOM_LIFT;
    this.frame.look.bloomStrength = MathUtils.clamp(BLOOM_STRENGTH * scale, BLOOM_STRENGTH_RANGE.minimum, BLOOM_STRENGTH_RANGE.maximum) * night * this.glowStrength;
  }

  resetLights(): void {
    this.assignedLights = NO_LIGHTS;
    this.lightTimer = 0;
  }

  updateLights(sources: readonly LightSource[], delta: number, time: number, focus: Vector3, flashes: readonly LightSource[] = []): void {
    this.lightTimer -= delta;
    const reassigned = this.lightTimer <= 0;
    if (reassigned) {
      this.lightTimer = LIGHT_REASSIGN_SECONDS;
      this.assignedLights = assignLights(sources, focus, this.lightLimit);
    }
    const { lights: settled, edge } = this.assignedLights;
    const shining = this.lightLimit > 0 ? flashes : [];
    const field = shining.length > 0 ? [...settled.slice(0, FIELD_LIGHT_LIMIT - shining.length), ...shining] : settled;
    const strength = (source: LightSource, index: number) => {
      const flicker = source.flicker ? 0.78 + 0.22 * (Math.sin(time * 7.3 + source.seed) * 0.5 + Math.sin(time * 17.1 + source.seed * 3) * 0.5) : 1;
      return source.intensity * LIGHT_INTENSITY_SCALE * flicker * (source.neon ? neonNow(source.neon) : 1) * (index >= field.length - shining.length ? 1 : fieldLightFade(Math.sqrt(source.position.distanceToSquared(focus)), edge));
    };
    if (field.length !== this.activeFieldLights.length) this.activeFieldLights = this.fieldLights.slice(0, field.length);
    field.forEach((source, index) => {
      const target = this.fieldLights[index]!;
      target.position.copy(source.position);
      target.color.setHex(source.color).multiplyScalar(strength(source, index));
      target.reach = source.radius * LIGHT_REACH;
    });
    if (reassigned || shining.length > 0 || this.flashesLit) buildFieldLightGrid(this.activeFieldLights, focus);
    this.flashesLit = shining.length > 0;
  }

  private keepPace(delta: number): void {
    if (!this.pace || this.graphics.renderScale !== 'sharp') return;
    const chosen = pixelRatioFor(this.graphics.renderScale, window.devicePixelRatio);
    const target = Math.max(SMOOTH_FRAME_MS, frameIntervalFor(this.graphics.frameCap));
    if (this.pace.sample(delta * 1000, target, LEAST_PACED_RATIO / chosen)) this.wantedSize ??= this.size;
  }

  render(camera: Camera, delta: number): void {
    this.keepPace(delta);
    this.fitCanvas();
    const time = (this.frame.look.time += delta);
    this.sky.setTime(time);
    setFieldTime(time);
    setNeonTime(time);
    camera.updateMatrixWorld();
    setFieldLights(this.activeFieldLights, camera.matrixWorldInverse);
    setFieldMirrorMask(this.frame.hd);
    this.refreshShadow();
    this.frame.render(delta);
    setFieldMirrorMask(false);
    clearFieldLights();
  }

  private refreshShadow(): void {
    const { shadow } = this.keyLight;
    this.shadowFrame = (this.shadowFrame + 1) % this.shadowFrames;
    shadow.needsUpdate ||= this.shadowFrame === 0 || !shadow.map;
  }

  renderPlain(scene: Scene, camera: Camera): void {
    this.fitCanvas();
    this.keyLight.shadow.needsUpdate = true;
    this.frame.renderPlain(scene, camera);
  }

  dispose(): void {
    this.sky.dispose();
    this.frame.dispose();
  }

  release(): void {
    this.frame.release();
  }
}
