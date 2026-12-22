import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  HemisphereLight,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import type { CharacterRig } from './actors/characterRig.ts';
import { colourOf } from '../lowpoly/colour.ts';
import { recolour } from '../lowpoly/model.ts';
import { pedestalModel } from '../lowpoly/pedestal.ts';
import { FIXED_COLOUR, GEAR_COLOUR } from '../lowpoly/plating.ts';
import { plainModel } from './plainModel.ts';

export interface PortraitSubject {
  readonly canvas: HTMLCanvasElement;
  readonly rig: CharacterRig;
  readonly zoom: number;
  readonly pedestal: boolean;
  yaw(): number;
  pose(time: number, delta: number): void;
}

class PortraitStudio {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 0.1, 50);
  private readonly stage = new Group();
  private readonly pedestal = buildPedestal();
  private readonly rimLight = new PointLight(0x27e3ff, 6, 6, 2);
  private readonly subjects = new Set<PortraitSubject>();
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
    if (this.subjects.size === 1) this.frame = requestAnimationFrame(this.tick);
  }

  unregister(subject: PortraitSubject): void {
    this.subjects.delete(subject);
    if (this.subjects.size === 0) cancelAnimationFrame(this.frame);
  }

  private ensureRenderer(): WebGLRenderer {
    if (!this.renderer) {
      this.renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
      this.renderer.outputColorSpace = SRGBColorSpace;
      this.renderer.toneMapping = ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.2;
      this.renderer.setClearColor(0x000000, 0);
    }
    return this.renderer;
  }

  private readonly tick = (now: number): void => {
    const renderer = this.ensureRenderer();
    const delta = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const time = now / 1000;
    const neededWidth = Math.max(...[...this.subjects].map((subject) => subject.canvas.width), 1);
    const neededHeight = Math.max(...[...this.subjects].map((subject) => subject.canvas.height), 1);
    if (renderer.domElement.width < neededWidth || renderer.domElement.height < neededHeight) {
      renderer.setPixelRatio(1);
      renderer.setSize(Math.max(neededWidth, renderer.domElement.width), Math.max(neededHeight, renderer.domElement.height), false);
    }
    const canvasHeight = renderer.domElement.height;

    for (const subject of this.subjects) {
      const { canvas } = subject;
      const context = canvas.getContext('2d');
      if (!context) continue;
      subject.pose(time, delta);
      this.stage.add(subject.rig.root);
      subject.rig.root.rotation.y = subject.yaw();
      this.pedestal.visible = subject.pedestal;
      this.pedestal.rotation.y = subject.yaw();
      this.rimLight.intensity = 5 + Math.sin(time * 2) * 0.35;

      const height = subject.rig.height;
      this.camera.aspect = canvas.width / canvas.height;
      this.camera.position.set(0, height * 0.62, (height * 2.6) / subject.zoom);
      this.camera.lookAt(0, height * 0.5, 0);
      this.camera.updateProjectionMatrix();

      renderer.setViewport(0, canvasHeight - canvas.height, canvas.width, canvas.height);
      renderer.setScissor(0, canvasHeight - canvas.height, canvas.width, canvas.height);
      renderer.setScissorTest(true);
      renderer.clear();
      renderer.render(this.scene, this.camera);
      this.stage.remove(subject.rig.root);

      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    }
    this.frame = requestAnimationFrame(this.tick);
  };
}

const PEDESTAL_LIGHT = '#13d4e8';
const PEDESTAL_REAR = '#ff237d';

const buildPedestal = (): Group =>
  plainModel(recolour(pedestalModel(), new Map([[GEAR_COLOUR.glow, colourOf(PEDESTAL_LIGHT)], [FIXED_COLOUR.signal, colourOf(PEDESTAL_REAR)]])), { castShadow: false, receiveShadow: false });

export const portraitStudio = new PortraitStudio();
