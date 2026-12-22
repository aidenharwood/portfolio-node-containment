import { randomAppearance, type Uniform } from '@containment/shared';
import { ACESFilmicToneMapping, Box3, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, PointLight, RepeatWrapping, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Object3D } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { library } from '../cache/library.ts';
import type { Skeleton } from '../lowpoly/animation.ts';
import { faceCountOf } from '../lowpoly/model.ts';
import { playPart } from '../lowpoly/partMotion.ts';
import { jointMatrices, layPose, Pose, sampleClip, type Clip } from '../lowpoly/pose.ts';
import { TEXTURE_HEIGHTS, TEXTURE_SIZE } from '../lowpoly/textureIds.ts';
import { attireFor } from '../lowpoly/wardrobe.ts';
import { JointSkeleton, skinLayers, SkinnedModel } from '../render/actors/skinnedModel.ts';
import { layeredObject } from '../render/surface/materials.ts';
import { worldMaterials } from '../render/world/objectMaterials.ts';
import { propMeshes } from '../render/world/objectMeshes.ts';
import type { Exhibit } from './exhibits.ts';

interface Shown {
  readonly object: Object3D;
  readonly faces: number;
  readonly bytes: number;
  readonly actions: readonly string[];
  readonly update?: (time: number, action: string | null) => void;
}

const VARIANTS = 8;
const GAP = 0.6;
const LAYERED: ReadonlySet<string> = new Set(['walk', 'strike', 'hurt', 'death']);
const SIDE = new Vector3(0.55, 0.42, 1).normalize();
const AHEAD = new Vector3(0, 0, 1);

const sizeOf = (id: number): number => library().archive.groups('models')[id]!.size;
const drawn = (id: number): Group => layeredObject(propMeshes(library().model(id)), { materials: worldMaterials().objects });

function propShown(name: string): Shown {
  const looks = [...new Set(Array.from({ length: VARIANTS }, (_, variant) => library().prop(name, variant)))];
  const row = new Group();
  const moving: { readonly shape: Object3D; readonly part: (typeof looks)[number]['parts'][number] }[] = [];
  let edge = 0;
  for (const look of looks) {
    const group = new Group();
    group.add(drawn(look.base));
    for (const part of look.parts) {
      const shape = drawn(part.model);
      group.add(shape);
      moving.push({ shape, part });
    }
    const box = new Box3().setFromObject(group);
    group.position.x = edge - box.min.x;
    edge += box.max.x - box.min.x + GAP;
    row.add(group);
  }
  const ids = looks.flatMap(({ base, parts }) => [base, ...parts.map(({ model }) => model)]);
  return {
    object: row,
    faces: ids.reduce((sum, id) => sum + faceCountOf(library().model(id)), 0) / looks.length,
    bytes: [...new Set(ids)].reduce((sum, id) => sum + sizeOf(id), 0),
    actions: moving.length > 0 ? ['as found', 'used'] : [],
    update: (time, action) => moving.forEach(({ shape, part }) => playPart(part, shape, time, 0, action === 'used')),
  };
}

function animated(skeleton: JointSkeleton, bones: Skeleton, clips: { readonly base: Clip; readonly layer: Clip | null }): (time: number) => void {
  const [pose, layer] = [new Pose(bones.joints.length), new Pose(bones.joints.length)];
  const matrices: Matrix4[] = [];
  return (time) => {
    sampleClip(clips.base, time * 1000, pose);
    if (clips.layer) layPose(pose, sampleClip(clips.layer, (time * 1000) % clips.layer.length, layer));
    skeleton.place(jointMatrices(bones, pose, matrices));
  };
}

function clipNames(owner: string): string[] {
  return library().archive.groups('animations').filter(({ name }) => name.startsWith(`${owner}/`)).map(({ name }) => name.slice(owner.length + 1));
}

function creatureShown(name: string, action: string): Shown {
  const { model: id } = library().creature(name);
  const bones = library().skeleton(name);
  const skeleton = new JointSkeleton(bones.joints.length);
  const rest = jointMatrices(bones, sampleClip(library().clip(name, 'idle'), 0, new Pose(bones.joints.length)), []);
  const body = new SkinnedModel(skinLayers(library().model(id), rest), skeleton);
  const layer = LAYERED.has(action) ? library().clip(name, action) : null;
  return {
    object: body.root,
    faces: faceCountOf(library().model(id)),
    bytes: sizeOf(id),
    actions: clipNames(name),
    update: animated(skeleton, bones, { base: library().clip(name, 'idle'), layer }),
  };
}

function personShown(uniform: string, action: string): Shown {
  const appearance = { ...randomAppearance(() => 0.5), uniform: uniform as Uniform };
  const bones = library().skeleton('humanoid');
  const skeleton = new JointSkeleton(bones.joints.length);
  const base = library().clip('humanoid', action);
  const model = attireFor(appearance, []).body;
  const body = new SkinnedModel(skinLayers(model, jointMatrices(bones, sampleClip(base, 0, new Pose(bones.joints.length)), [])), skeleton);
  return { object: body.root, faces: faceCountOf(model), bytes: 0, actions: clipNames('humanoid'), update: animated(skeleton, bones, { base, layer: null }) };
}

function modelShown(name: string): Shown {
  const { id, size } = library().archive.find('models', name)!;
  return { object: drawn(id), faces: faceCountOf(library().model(id)), bytes: size, actions: [] };
}

function textureShown(name: string): Shown {
  const { id, size } = library().archive.find('textures', name)!;
  const { ramp, levels, heights } = library().textures[id]!;
  const sheet = (ink: (texel: number) => readonly [number, number, number]): Mesh => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = TEXTURE_SIZE;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
    levels.forEach((_, texel) => image.data.set([...ink(texel), 255], texel * 4));
    context.putImageData(image, 0, 0);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(2, 2);
    return new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  };
  const group = new Group();
  const [colour, relief] = [sheet((texel) => ramp[levels[texel]!]!), sheet((texel) => {
    const height = (heights[texel]! * 255) / TEXTURE_HEIGHTS;
    return [height, height, height];
  })];
  colour.position.set(-1.1, 1, 0);
  relief.position.set(1.1, 1, 0);
  group.add(colour, relief);
  return { object: group, faces: 0, bytes: size, actions: [] };
}

export class Stage {
  readonly element = document.createElement('div');
  action: string | null = null;
  private readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.05, 200);
  private readonly controls: OrbitControls;
  private shown: Shown | null = null;
  private flat = false;

  constructor() {
    this.element.className = 'stage';
    this.element.append(this.canvas);
    this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.scene.background = new Color(0x0a1220);
    const key = new DirectionalLight(0xfff4eb, 2.4);
    key.position.set(2, 3.4, 4);
    const rim = new PointLight(0x27e3ff, 9, 14, 1.6);
    rim.position.set(-3, 2.6, -2);
    this.scene.add(key, new HemisphereLight(0xbfdcff, 0x141a28, 1.3), rim);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    new ResizeObserver(() => this.resize()).observe(this.element);
    this.renderer.setAnimationLoop((now) => this.draw(now / 1000));
  }

  show(exhibit: Exhibit, action?: string): { readonly faces: number; readonly bytes: number; readonly actions: readonly string[] } {
    if (this.shown) this.scene.remove(this.shown.object);
    const { kind, name } = exhibit;
    this.shown =
      kind === 'prop' ? propShown(name)
      : kind === 'creature' ? creatureShown(name, action ?? 'idle')
      : kind === 'person' ? personShown(name, action ?? 'idle none')
      : kind === 'texture' ? textureShown(name)
      : modelShown(name);
    this.action = this.shown.actions.length === 0 ? null : action ?? (kind === 'prop' ? 'as found' : kind === 'person' ? 'idle none' : 'idle');
    this.scene.add(this.shown.object);
    this.shown.update?.(0, this.action);
    this.flat = kind === 'texture';
    if (action === undefined || this.element.dataset.subject !== name) this.frame();
    this.element.dataset.subject = name;
    const { faces, bytes, actions } = this.shown;
    return { faces: Math.round(faces), bytes, actions };
  }

  private frame(): void {
    const box = new Box3().setFromObject(this.shown!.object);
    const [centre, size] = [box.getCenter(new Vector3()), box.getSize(new Vector3())];
    const reach = Math.max(size.y, size.x / Math.max(1, this.camera.aspect), size.z, 0.3) * 0.62;
    const distance = reach / Math.tan((this.camera.fov * Math.PI) / 360) + size.z / 2;
    this.controls.target.copy(centre);
    this.camera.position.copy(centre).addScaledVector(this.flat ? AHEAD : SIDE, distance);
    this.controls.update();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.element;
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.shown) this.frame();
  }

  private draw(time: number): void {
    this.shown?.update?.(time, this.action);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
