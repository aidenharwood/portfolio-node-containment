import { DirectionalLight, Group, HemisphereLight, PerspectiveCamera, PointLight, Scene } from 'three';
import { FIXED_COLOUR, GEAR_COLOUR } from '../lowpoly/gearColours.ts';
import type { CharacterAppearance, ItemId } from '@containment/shared';
import { CharacterRig } from './actors/characterRig.ts';
import { library } from '../cache/library.ts';
import { colourOf } from '../lowpoly/colour.ts';
import { recolour } from '../lowpoly/model.ts';
import { PIECE } from '../lowpoly/wallSet.ts';
import { createPreview } from './gpu/backend.ts';
import { plainModel } from './plainModel.ts';
import { copyOnto, type PreviewRenderer } from './previewRenderer.ts';

export interface PortraitSubject {
  readonly canvas: HTMLCanvasElement;
  readonly rig: CharacterRig;
  readonly zoom: number;
  readonly pedestal: boolean;
  yaw(): number;
  pose(time: number, delta: number): void;
}

export interface HeadShot {
  readonly appearance: CharacterAppearance;
  readonly gear: readonly ItemId[];
}

const HEAD_SHOT = { aim: 0.895, rise: 0.02, distance: 0.47, yaw: 0.42 } as const;
const HEAD_SHOTS_PER_FRAME = 2;
const EXPOSURE = 1.2;

class PortraitStudio {
  private preview: PreviewRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 0.1, 50);
  private readonly stage = new Group();
  private readonly pedestal = buildPedestal();
  private readonly rimLight = new PointLight(0x27e3ff, 6, 6, 2);
  private readonly subjects = new Set<PortraitSubject>();
  private readonly onShow = new Set<Element>();
  private readonly watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) this.onShow.add(target);
      else this.onShow.delete(target);
    }
    if (this.onShow.size > 0) this.wake();
  });
  private readonly headShots = new Map<HTMLCanvasElement, HeadShot>();
  private sitter: CharacterRig | null = null;
  private linked = false;
  private frame = 0;
  private lastFrame = performance.now();

  constructor() {
    const key = new DirectionalLight(0xfff4eb, 2.1);
    key.position.set(2, 3, 5);
    const fill = new HemisphereLight(0xbfdcff, 0x101820, 1.1);
    const edge = new PointLight(0xff2385, 7, 4, 2);
    edge.position.set(1.3, 1.4, -0.8);
    this.rimLight.position.set(-1.3, 1.6, 0.3);
    this.scene.add(key, fill, edge, this.rimLight, this.stage, this.pedestal);
  }

  register(subject: PortraitSubject): void {
    this.subjects.add(subject);
    this.watcher.observe(subject.canvas);
  }

  unregister(subject: PortraitSubject): void {
    this.subjects.delete(subject);
    this.watcher.unobserve(subject.canvas);
    this.onShow.delete(subject.canvas);
    this.preview?.forget(subject.canvas);
  }

  headShot(canvas: HTMLCanvasElement, shot: HeadShot): void {
    this.headShots.delete(canvas);
    this.headShots.set(canvas, shot);
    this.wake();
  }

  private wake(): void {
    if (this.frame === 0) this.frame = requestAnimationFrame(this.tick);
  }

  private ensurePreview(): PreviewRenderer {
    return (this.preview ??= createPreview(EXPOSURE));
  }

  private readonly tick = (now: number): void => {
    this.frame = 0;
    const delta = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const time = now / 1000;
    this.rimLight.intensity = 5 + Math.sin(time * 2) * 0.35;
    for (const subject of this.subjects) {
      if (!this.onShow.has(subject.canvas)) continue;
      subject.pose(time, delta);
      const height = subject.rig.height;
      this.camera.position.set(0, height * 0.62, (height * 2.6) / subject.zoom);
      this.camera.lookAt(0, height * 0.5, 0);
      this.pedestal.visible = subject.pedestal;
      this.pedestal.rotation.y = subject.yaw();
      this.photograph(subject.canvas, subject.rig, subject.yaw(), true);
    }
    this.takeHeadShots();
    if (this.onShow.size > 0 || this.headShots.size > 0) this.wake();
  };

  private takeHeadShots(): void {
    const due = [...this.headShots].slice(0, HEAD_SHOTS_PER_FRAME);
    if (due.length === 0) return;
    this.pedestal.visible = false;
    if (!this.linked) this.linked = this.linkFor(due[0]![1]);
    if (!this.linked) return;
    for (const [canvas, { appearance, gear }] of due) {
      this.headShots.delete(canvas);
      const sitter = (this.sitter ??= new CharacterRig(appearance, gear));
      sitter.setLook(appearance, gear);
      const height = sitter.height;
      this.camera.position.set(0, height * (HEAD_SHOT.aim + HEAD_SHOT.rise), height * HEAD_SHOT.distance);
      this.camera.lookAt(0, height * HEAD_SHOT.aim, 0);
      this.photograph(canvas, sitter, HEAD_SHOT.yaw, false);
    }
  }

  private linkFor({ appearance, gear }: HeadShot): boolean {
    const preview = this.ensurePreview();
    if (!this.sitter) {
      this.sitter = new CharacterRig(appearance, gear);
      this.stage.add(this.sitter.root);
      preview.warm(this.scene, this.camera);
      this.stage.remove(this.sitter.root);
    }
    return preview.ready;
  }

  private photograph(canvas: HTMLCanvasElement, rig: CharacterRig, yaw: number, live: boolean): void {
    const preview = this.ensurePreview();
    this.stage.add(rig.root);
    rig.root.rotation.y = yaw;
    this.camera.aspect = canvas.width / canvas.height;
    this.camera.updateProjectionMatrix();
    if (live) preview.drawOnto(canvas, this.scene, this.camera);
    else {
      preview.draw(this.scene, this.camera, canvas);
      copyOnto(canvas, preview);
    }
    this.stage.remove(rig.root);
  }
}

const PEDESTAL_LIGHT = '#13d4e8';
const PEDESTAL_REAR = '#ff237d';

const buildPedestal = (): Group =>
  plainModel(recolour(library().piece(PIECE.pedestal), new Map([[GEAR_COLOUR.glow, colourOf(PEDESTAL_LIGHT)], [FIXED_COLOUR.signal, colourOf(PEDESTAL_REAR)]])), { castShadow: false, receiveShadow: false });

let studio: PortraitStudio | null = null;

export const portraitStudio = (): PortraitStudio => (studio ??= new PortraitStudio());
