import { Color, Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3, type BufferGeometry, type Matrix4 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SceneLook } from '../render/sceneLook.ts';
import { setFieldSkyMask } from '../render/voxel/fieldLights.ts';
import { createBlendedAmbience, type BlendedAmbience } from '../render/world/ambienceBlend.ts';
import type { LightSource } from '../render/world/chunkView.ts';
import { WeatherLayer } from '../render/world/weatherLayer.ts';
import { h } from '../ui/dom.ts';
import { posesByGroup, sampleAnimation, type Animation, type Skeleton } from './animation.ts';
import { FINISHES, formSwaps, GEAR_DEFINITIONS, type FinishName } from './armour.ts';
import { DISPLAYS } from './armoury.ts';
import { APPEARANCE } from './cast.ts';
import { outfitOf } from './compose.ts';
import { loadPack, objectModel, packSamples, TERRAIN_ARMOURY, TERRAIN_BAY, TERRAIN_CHARACTERS, TERRAIN_LINEUP, TERRAIN_STREET, type LoadedContent } from './content.ts';
import type { ObjectDefinition } from './config.ts';
import { buildTextureLibrary, createLowpolyMaterials, type LowpolyMaterials, type TextureLibrary } from './materials.ts';
import { bakeFormShade, meshModel, poseMesh, type ModelMesh } from './meshing.ts';
import { faceCountOf, type ModelData } from './model.ts';
import { INDEX_ANIMATIONS, INDEX_CONFIG, INDEX_MODELS, INDEX_SKELETONS, INDEX_TERRAIN, INDEX_TEXTURES } from './pack.ts';
import { ARMOURY, CHARACTER_ROW, PATROL, STREET_ROOFS } from './places.ts';
import { characterObject, OBJECT } from './samples.ts';
import { createCanopy } from './canopy.ts';
import { heightAt, meshTerrain, type TerrainObject, type TerrainSquare } from './terrain.ts';
import { encodeTexture, paintSprite, spriteRgba, TEXTURE_SIZE } from './textures.ts';

type View = 'street' | 'bay' | 'armoury' | 'lineup' | 'characters' | 'textures';
type Mood = 'night' | 'dusk' | 'day';

const VIEWS: readonly View[] = ['street', 'bay', 'armoury', 'lineup', 'characters', 'textures'];
const params = new URLSearchParams(location.hash.length > 1 ? location.hash.slice(1) : location.search);
const view: View = VIEWS.find((entry) => entry === params.get('view')) ?? 'street';
const mood: Mood = params.get('mood') === 'day' ? 'day' : params.get('mood') === 'dusk' ? 'dusk' : 'night';
const textured = params.get('textures') !== '0';
const wire = params.get('wire') === '1';
const still = params.get('still') === '1';
const hdOn = params.get('hd') !== '0';
const walking = params.get('anim') === 'walk';
const FINISH_NAMES = Object.keys(FINISHES) as FinishName[];
const finish = FINISH_NAMES.find((entry) => entry === params.get('finish')) ?? null;
const raining = view === 'street' && params.get('rain') !== '0';
const indoors = (view === 'bay' || view === 'armoury') && mood === 'night';

const MOODS: Readonly<Record<Mood, { darkness: number; tint: string; fog: string; sky: string; haze: number }>> = {
  night: { darkness: 0.5, tint: '#4a3a6e', fog: '#3a2c5c', sky: '#4a2e66', haze: 1.2 },
  dusk: { darkness: 0.39, tint: '#987594', fog: '#9b7079', sky: '#ffad73', haze: 0.9 },
  day: { darkness: 0.18, tint: '#dfe8f0', fog: '#b8c6d4', sky: '#9ab8d4', haze: 1 },
};
const INDOORS = { darkness: 0.46, tint: '#5f7288', fog: '#010203', sky: '#010203', haze: 0.4 };

const CAMERAS: Readonly<Record<Exclude<View, 'textures'>, { focus: readonly [number, number, number]; yaw: number; pitch: number; distance: number }>> = {
  street: { focus: [17.2, 1.5, 10.2], yaw: 34, pitch: 28, distance: 19.5 },
  bay: { focus: [11.6, 1.2, 9.6], yaw: 32, pitch: 32, distance: 18.5 },
  armoury: { focus: [ARMOURY.x, 1.56, ARMOURY.z], yaw: 0, pitch: 3, distance: 4.7 },
  lineup: { focus: [8.3, 0.9, 11.6], yaw: 0, pitch: 24, distance: 13.6 },
  characters: { focus: [CHARACTER_ROW.centre, 0.95, CHARACTER_ROW.z], yaw: 0, pitch: 8, distance: 10.4 },
};

const TERRAINS: Readonly<Record<Exclude<View, 'textures'>, number>> = { street: TERRAIN_STREET, bay: TERRAIN_BAY, armoury: TERRAIN_ARMOURY, lineup: TERRAIN_LINEUP, characters: TERRAIN_CHARACTERS };
const INDEX_NAMES: Readonly<Record<number, string>> = { [INDEX_MODELS]: 'models', [INDEX_TEXTURES]: 'textures', [INDEX_TERRAIN]: 'terrain', [INDEX_CONFIG]: 'config', [INDEX_SKELETONS]: 'skeletons', [INDEX_ANIMATIONS]: 'animations' };
const STILL_TIME = Number(params.get('t') ?? 1.35);

const kilobytes = (bytes: number): string => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

function ambienceFor(choice: Mood): BlendedAmbience {
  const preset = indoors ? INDOORS : MOODS[choice];
  const ambience = createBlendedAmbience();
  ambience.darkness = preset.darkness;
  ambience.daylight = 1;
  ambience.haze = preset.haze;
  ambience.exposure = 1;
  ambience.tint.set(preset.tint);
  ambience.fog.set(preset.fog);
  ambience.sky.set(preset.sky);
  if (raining) ambience.weather.rain = 1;
  return ambience;
}

interface Actor {
  readonly root: Group;
  readonly mesh: ModelMesh;
  readonly model: ModelData;
  readonly skeleton: Skeleton;
  readonly animation: Animation;
  readonly joints: Matrix4[];
  readonly phase: number;
  readonly walker: boolean;
}

interface Built {
  readonly root: Group;
  readonly lights: LightSource[];
  readonly actors: Actor[];
  readonly labels: { readonly element: HTMLElement; readonly at: Vector3 }[];
  readonly triangles: number;
}

function meshesOf(mesh: ModelMesh, materials: LowpolyMaterials, actor: boolean): Mesh[] {
  const meshes: Mesh[] = [];
  if (mesh.solid) {
    const solid = new Mesh(mesh.solid.geometry, actor ? materials.actor : materials.solid);
    solid.castShadow = true;
    solid.receiveShadow = true;
    meshes.push(solid);
  }
  if (mesh.glow) meshes.push(new Mesh(mesh.glow.geometry, actor ? materials.actorGlow : materials.glow));
  if (mesh.glass) {
    const glass = new Mesh(mesh.glass.geometry, materials.glass);
    glass.renderOrder = 1;
    meshes.push(glass);
  }
  return meshes;
}

const wireMaterial = new MeshBasicMaterial({ color: new Color(0.35, 0.9, 1), wireframe: true, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false });
const withWire = (geometry: BufferGeometry): Mesh => new Mesh(geometry, wireMaterial);

function build(content: LoadedContent, library: TextureLibrary, materials: LowpolyMaterials, square: TerrainSquare, labelled: boolean): Built {
  const root = new Group();
  const lights: LightSource[] = [];
  const actors: Actor[] = [];
  const labels: Built['labels'] = [];
  const look = { grounds: content.grounds, overlays: content.overlays, textured, textureColour: (texture: number) => library.averages[texture], repeatsPerTile: (texture: number) => library.repeats[texture] ?? 1 };
  const terrain = meshTerrain(square, look);
  const ground = new Mesh(terrain.geometry, materials.terrain(terrain.groundLayers));
  ground.receiveShadow = true;
  root.add(ground);
  if (wire) root.add(withWire(terrain.geometry));
  let triangles = terrain.triangles;
  const shared = new Map<number, { mesh: ModelMesh; model: ModelData }>();
  const meshFor = (object: ObjectDefinition, animated: boolean) => {
    const known = animated ? undefined : shared.get(object.id);
    if (known) return known;
    const model = objectModel(content, object);
    if (!model) return null;
    const made = { mesh: meshModel(model, { textured, textureColour: (texture) => library.averages[texture] }), model };
    if (!animated) shared.set(object.id, made);
    return made;
  };
  square.objects.forEach((placement: TerrainObject, index) => {
    const object = content.objects.get(placement.id);
    if (!object) return;
    const appearance = object.appearance !== undefined ? content.appearances.get(object.appearance) : undefined;
    const made = meshFor(object, appearance !== undefined);
    if (!made) return;
    const holder = new Group();
    for (const mesh of meshesOf(made.mesh, materials, appearance !== undefined)) holder.add(mesh);
    if (wire) for (const part of [made.mesh.solid, made.mesh.glass]) if (part) holder.add(withWire(part.geometry));
    const x = placement.x / 128;
    const z = placement.z / 128;
    holder.position.set(x, heightAt(square, x, z), z);
    holder.rotation.y = (placement.facing / 256) * Math.PI * 2;
    holder.scale.setScalar(object.scale ?? 1);
    holder.updateMatrixWorld(true);
    root.add(holder);
    triangles += made.mesh.triangles;
    for (const light of object.lights ?? []) {
      const position = new Vector3(...light.offset).applyMatrix4(holder.matrixWorld);
      lights.push({ position, color: light.colour, intensity: light.intensity, radius: light.radius, flicker: light.flicker ?? false, seed: index * 17 + 3 });
    }
    let detail = '';
    if (appearance) {
      const walker = view === 'street' && placement.id === characterObject(APPEARANCE.courier);
      const animation = content.animations.get(walker || walking ? appearance.walk : appearance.idle);
      const skeleton = animation ? content.skeletons.get(animation.skeleton) : undefined;
      const stance = content.animations.get(appearance.idle);
      if (stance && skeleton) {
        const joints: Matrix4[] = [];
        sampleAnimation(stance, skeleton, 0, joints);
        bakeFormShade(made.mesh, made.model, posesByGroup(skeleton, joints));
      }
      if (animation && skeleton) actors.push({ root: holder, mesh: made.mesh, model: made.model, skeleton, animation, joints: [], phase: index * 1700, walker });
      const outfit = outfitOf(content, appearance);
      const worn = [outfit.kits.length > 0 ? `${outfit.kits.length} ${outfit.kits.length === 1 ? 'kit' : 'kits'}` : '', outfit.gear.length > 0 ? `${outfit.gear.length} gear` : ''].filter(Boolean).join(' + ');
      detail = `${made.mesh.triangles.toLocaleString()} tris\n${worn}`;
    } else {
      const loaded = object.model !== undefined ? content.models.get(object.model) : undefined;
      detail = object.recolour?.length ? 'recolour, +0 B' : loaded ? `${faceCountOf(loaded.model)} faces · ${kilobytes(loaded.bytes)}` : '';
    }
    if (labelled) {
      const element = h('span', { className: 'label' }, ...object.name.split(' · ').map((line) => h('strong', {}, line)), ...detail.split('\n').map((line) => h('em', {}, line)));
      const lift = view === 'characters' ? new Vector3(0, 0, 0.7) : new Vector3(0, 0, placement.z < 12 * 128 ? 0.95 : 0.7);
      labels.push({ element, at: holder.position.clone().add(lift) });
    }
  });
  return { root, lights, actors, labels, triangles };
}

function poseActor(actor: Actor, seconds: number): void {
  sampleAnimation(actor.animation, actor.skeleton, seconds * 1000 + actor.phase, actor.joints);
  poseMesh(actor.mesh, actor.model, posesByGroup(actor.skeleton, actor.joints));
}

function walk(actor: Actor, square: TerrainSquare, time: number): void {
  const reach = Math.hypot(PATROL.to[0] - PATROL.from[0], PATROL.to[1] - PATROL.from[1]);
  const lap = ((time * PATROL.speed) / reach) % 2;
  const share = lap < 1 ? lap : 2 - lap;
  const x = MathUtils.lerp(PATROL.from[0], PATROL.to[0], share);
  const z = MathUtils.lerp(PATROL.from[1], PATROL.to[1], share);
  const way = lap < 1 ? 1 : -1;
  actor.root.position.set(x, heightAt(square, x, z), z);
  actor.root.rotation.y = Math.atan2((PATROL.to[0] - PATROL.from[0]) * way, (PATROL.to[1] - PATROL.from[1]) * way);
}

function statsPanel(content: LoadedContent, bytes: Uint8Array, scene: Built | null, extra: readonly HTMLElement[], flow = false): HTMLElement {
  const rows = [...content.pack.indices.values()].map((index) => {
    const raw = index.groups.reduce((sum, group) => sum + group.size, 0);
    const stored = index.groups.reduce((sum, group) => sum + group.length, 0);
    return h('tr', {}, h('td', {}, INDEX_NAMES[index.kind] ?? `index ${index.kind}`), h('td', {}, String(index.groups.length)), h('td', {}, kilobytes(raw)), h('td', {}, kilobytes(stored)));
  });
  const body = [
    h('p', { className: 'muted' }, `${kilobytes(bytes.length)} on the wire · every model, texture, terrain square and config record below is decoded from it`),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'index'), h('th', {}, 'groups'), h('th', {}, 'raw'), h('th', {}, 'stored'))), h('tbody', {}, ...rows)),
    scene ? h('p', {}, `${scene.triangles.toLocaleString()} triangles · ${scene.lights.length} lights · ${content.objects.size} object definitions`) : null,
    ...extra,
  ];
  if (view === 'lineup' || view === 'characters') {
    const summary = `Low-poly content pack · ${kilobytes(bytes.length)}${scene ? ` · ${scene.triangles.toLocaleString()} triangles` : ''}`;
    return h('details', { className: 'stats compact' }, h('summary', {}, summary), ...body);
  }
  return h('section', { className: `stats${flow ? ' flow' : ''}` }, h('h1', {}, 'Low-poly content pack'), ...body);
}

function controlsBar(sceneLook: SceneLook | null): HTMLElement {
  const link = (label: string, changes: Record<string, string | null>, active: boolean) => {
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    return h('a', { className: active ? 'active' : '', href: `?${next.toString()}` }, label);
  };
  const hdButton = h('button', { className: hdOn ? 'active' : '', type: 'button' }, 'HD');
  hdButton.addEventListener('click', () => {
    if (!sceneLook) return;
    const on = !sceneLook.hdActive;
    sceneLook.setHd(on);
    hdButton.classList.toggle('active', on);
    const next = new URLSearchParams(location.search);
    if (on) next.delete('hd');
    else next.set('hd', '0');
    history.replaceState(null, '', `?${next.toString()}`);
  });
  return h(
    'nav',
    { className: 'bar' },
    link('Street', { view: null }, view === 'street'),
    link('Bay', { view: 'bay' }, view === 'bay'),
    link('Armoury', { view: 'armoury' }, view === 'armoury'),
    link('Lineup', { view: 'lineup' }, view === 'lineup'),
    link('Characters', { view: 'characters' }, view === 'characters'),
    link('Textures', { view: 'textures' }, view === 'textures'),
    h('span', { className: 'gap' }),
    ...(view === 'textures'
      ? []
      : [
          link('Night', { mood: null }, mood === 'night'),
          link('Dusk', { mood: 'dusk' }, mood === 'dusk'),
          link('Day', { mood: 'day' }, mood === 'day'),
          h('span', { className: 'gap' }),
          hdButton,
          link('Textured', { textures: textured ? '0' : null }, textured),
          link('Wireframe', { wire: wire ? null : '1' }, wire),
        ]),
    ...(view === 'characters' || view === 'armoury' ? [h('span', { className: 'gap' }), link('Tier colours', { finish: null }, finish === null), ...FINISH_NAMES.map((name) => link(`${name[0]!.toUpperCase()}${name.slice(1)}`, { finish: name }, finish === name))] : []),
  );
}

function textureSheet(content: LoadedContent): HTMLElement {
  const cards = content.textures.map((definition) => {
    const sprite = paintSprite(definition);
    const rgba = spriteRgba(sprite);
    const colour = document.createElement('canvas');
    const height = document.createElement('canvas');
    for (const canvas of [colour, height]) {
      canvas.width = TEXTURE_SIZE;
      canvas.height = TEXTURE_SIZE;
    }
    const opaque = new Uint8ClampedArray(rgba.length);
    const relief = new Uint8ClampedArray(rgba.length);
    for (let index = 0; index < rgba.length; index += 4) {
      opaque.set([rgba[index]!, rgba[index + 1]!, rgba[index + 2]!, 255], index);
      relief.set([rgba[index + 3]!, rgba[index + 3]!, rgba[index + 3]!, 255], index);
    }
    colour.getContext('2d')!.putImageData(new ImageData(opaque, TEXTURE_SIZE, TEXTURE_SIZE), 0, 0);
    height.getContext('2d')!.putImageData(new ImageData(relief, TEXTURE_SIZE, TEXTURE_SIZE), 0, 0);
    const ramp = h('div', { className: 'ramp' }, ...sprite.ramp.map(([r, g, b]) => h('span', { style: { background: `rgb(${r}, ${g}, ${b})` } })));
    return h(
      'figure',
      { className: 'texture' },
      h('div', { className: 'pair' }, colour, height),
      ramp,
      h('figcaption', {}, h('strong', {}, `${definition.id} · ${definition.name}`), h('span', {}, `${encodeTexture(definition).length} B recipe → ${kilobytes(TEXTURE_SIZE * TEXTURE_SIZE * 4)} texels`)),
    );
  });
  return h('section', { className: 'sheet' }, ...cards);
}

function refinished(content: LoadedContent): LoadedContent {
  if (!finish) return content;
  const recolour = formSwaps(FINISHES[finish]);
  const issued = new Set(GEAR_DEFINITIONS.map(({ id }) => id));
  const gear = new Map([...content.gear].map(([id, piece]) => [id, issued.has(id) ? { ...piece, recolour } : piece] as const));
  const objects = new Map([...content.objects].map(([id, object]) => [id, id >= OBJECT.armouryDisplay && id < OBJECT.armouryDisplay + DISPLAYS.length ? { ...object, recolour } : object] as const));
  return { ...content, gear, objects };
}

async function main(): Promise<void> {
  const app = document.getElementById('lowpoly')!;
  const started = performance.now();
  const bytes = await packSamples();
  const content = refinished(await loadPack(bytes));
  const loadedIn = performance.now() - started;
  if (view === 'textures') {
    app.append(controlsBar(null), statsPanel(content, bytes, null, [h('p', { className: 'muted' }, `painted ${content.textures.length} textures on load from their recipes · left colour, right height (used for HD relief and splat blending)`)], true), textureSheet(content));
    document.body.dataset.lowpolyReady = 'true';
    return;
  }
  const square = content.terrains.get(TERRAINS[view])!;
  const library = buildTextureLibrary(content.textures);
  const materials = createLowpolyMaterials(library);
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 400);
  const canvas = h('canvas', { className: 'view' });
  const labelLayer = h('div', { className: 'labels' });
  app.append(canvas, labelLayer);
  const sceneLook = new SceneLook(canvas, scene, camera);
  const built = build(content, library, materials, square, (view === 'lineup' || view === 'characters') && params.get('labels') !== '0');
  scene.add(built.root);
  for (const label of built.labels) labelLayer.append(label.element);
  const extras: HTMLElement[] = [h('p', { className: 'muted' }, `packed, loaded and decoded in ${loadedIn.toFixed(0)} ms`)];
  if (params.get('bar') !== '0') app.append(controlsBar(sceneLook));
  if (params.get('panel') !== '0') app.append(statsPanel(content, bytes, built, extras));
  sceneLook.setBevel(false);
  const dome = scene.getObjectByName('skyDome');
  if (dome) dome.visible = !indoors;
  const ambience = ambienceFor(mood);
  const canopy = createCanopy(raining ? STREET_ROOFS : null);
  setFieldSkyMask(canopy.texture, canopy.originX, canopy.originZ);
  const weather = new WeatherLayer(canopy);
  scene.add(weather.root);
  sceneLook.applyAmbience(ambience);
  sceneLook.setHd(hdOn);
  const preset = CAMERAS[view];
  const yaw = MathUtils.degToRad(Number(params.get('yaw') ?? preset.yaw));
  const pitch = MathUtils.degToRad(Number(params.get('pitch') ?? preset.pitch));
  const distance = Number(params.get('distance') ?? preset.distance);
  const focusParam = params.get('focus')?.split(',').map(Number);
  const focus = focusParam?.length === 3 && focusParam.every(Number.isFinite) ? new Vector3(focusParam[0], focusParam[1], focusParam[2]) : new Vector3(...preset.focus);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(focus);
  controls.enableDamping = true;
  controls.maxPolarAngle = MathUtils.degToRad(88);
  camera.position.copy(focus).add(new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance));
  controls.update();
  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    sceneLook.resize(width, height);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  const moveActors = (time: number) => {
    for (const actor of built.actors) {
      if (actor.walker) walk(actor, square, time);
      poseActor(actor, time);
    }
  };
  moveActors(STILL_TIME);
  await sceneLook.prepare(scene, scene, camera);
  let last = performance.now();
  let frames = 0;
  const projected = new Vector3();
  const tick = (now: number) => {
    requestAnimationFrame(tick);
    const delta = Math.min(0.1, (now - last) / 1000);
    last = now;
    const time = still ? STILL_TIME : now / 1000;
    if (!still) moveActors(time);
    controls.update();
    const span = camera.position.distanceTo(controls.target);
    sceneLook.followFocus(span);
    sceneLook.aimKeyLight(controls.target, span);
    sceneLook.matchBloomToDistance(span);
    sceneLook.updateLights(built.lights, delta, time, controls.target);
    weather.update({ delta, time, focus: controls.target, camera: camera.position, ambience, enabled: raining, density: 1, sources: built.lights, pixelRatio: sceneLook.renderer.getPixelRatio(), viewportHeight: canvas.height, ground: 0 });
    sceneLook.render(camera, delta);
    for (const label of built.labels) {
      projected.copy(label.at).project(camera);
      label.element.style.transform = `translate(${((projected.x + 1) / 2) * canvas.clientWidth}px, ${((1 - projected.y) / 2) * canvas.clientHeight}px) translate(-50%, 0)`;
      label.element.hidden = projected.z > 1;
    }
    frames++;
    if (frames === 12) document.body.dataset.lowpolyReady = 'true';
  };
  requestAnimationFrame(tick);
}

main().catch((error: unknown) => {
  document.body.dataset.lowpolyReady = 'error';
  document.body.append(h('pre', { className: 'error' }, error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)));
});
