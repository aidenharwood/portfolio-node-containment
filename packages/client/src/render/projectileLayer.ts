import type { ProjectileKind } from '@containment/shared';
import { Color, Vector3 } from 'three';
import type { SpriteBatch } from './effects/spriteBatch.ts';
import type { LightSource } from './world/chunkView.ts';

interface ProjectileLook {
  readonly length: number;
  readonly width: number;
  readonly halo: number;
  readonly tail: number;
  readonly beads: number;
  readonly arcHeight: number;
  readonly count: number;
  readonly spread: number;
  readonly light: number;
}

const LOOKS: Readonly<Record<ProjectileKind, ProjectileLook>> = {
  dart: { length: 0.34, width: 0.07, halo: 0.3, tail: 0.5, beads: 0, arcHeight: 0, count: 1, spread: 0, light: 0.35 },
  bolt: { length: 0.6, width: 0.13, halo: 0.62, tail: 1.1, beads: 0, arcHeight: 0.03, count: 1, spread: 0, light: 0.7 },
  tracer: { length: 1.5, width: 0.075, halo: 0.36, tail: 2.6, beads: 0, arcHeight: 0, count: 1, spread: 0, light: 0.6 },
  pellets: { length: 0.24, width: 0.07, halo: 0.16, tail: 0.42, beads: 0, arcHeight: 0.04, count: 6, spread: 0.34, light: 0.12 },
  spit: { length: 0.1, width: 0.24, halo: 0.55, tail: 0, beads: 7, arcHeight: 0.35, count: 1, spread: 0, light: 0.4 },
  pulse: { length: 0, width: 0.42, halo: 1.1, tail: 0, beads: 5, arcHeight: 0, count: 1, spread: 0, light: 0.9 },
  wave: { length: 0, width: 0.7, halo: 0.8, tail: 0, beads: 0, arcHeight: 0.05, count: 3, spread: 0.16, light: 0.4 },
};

export type ImpactListener = (kind: ProjectileKind, at: Vector3, travel: Vector3, color: number) => void;

interface Flight {
  readonly kind: ProjectileKind;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly look: ProjectileLook;
  readonly hex: number;
  readonly color: Color;
  readonly startedAt: number;
  readonly duration: number;
  readonly at: Vector3;
}

const PELLET_SPEED_SPREAD = 0.12;
const PELLET_LIFT = 0.08;
const CORE_GAIN = 2.4;
const TAIL_GAIN = 1.15;
const HALO_GAIN = 0.5;
const BEAD_SPACING = 0.1;
const WAVE_GROWTH = 1.5;
const LIGHT_RADIUS = 2.8;
const WHITE = new Color(0xffffff);

export class ProjectileLayer {
  private readonly flights: Flight[] = [];
  private readonly sprites: SpriteBatch;
  private readonly tail = new Vector3();
  private readonly middle = new Vector3();
  private readonly axis = new Vector3();
  private readonly across = new Vector3();
  private readonly travel = new Vector3();
  private readonly onImpact: ImpactListener | null;

  constructor(sprites: SpriteBatch, onImpact: ImpactListener | null = null) {
    this.sprites = sprites;
    this.onImpact = onImpact;
  }

  get lights(): LightSource[] {
    return this.flights.map(({ at, hex, look }) => ({ position: at, color: hex, intensity: look.light, radius: LIGHT_RADIUS, flicker: false, seed: 0 }));
  }

  launch(kind: ProjectileKind, from: Vector3, to: Vector3, color: number, now: number, duration: number): void {
    const look = LOOKS[kind];
    this.across.set(-(to.z - from.z), 0, to.x - from.x);
    if (this.across.lengthSq() > 1e-8) this.across.normalize();
    for (let index = 0; index < look.count; index++) {
      const fan = look.count > 1 ? index / (look.count - 1) - 0.5 : 0;
      const target = to.clone().addScaledVector(this.across, fan * 2 * look.spread);
      target.y += look.count > 1 ? ((index % 3) - 1) * PELLET_LIFT : 0;
      const pace = look.count > 1 ? 1 - Math.random() * PELLET_SPEED_SPREAD : 1;
      this.flights.push({ kind, from: from.clone(), to: target, look, hex: color, color: new Color(color), startedAt: now, duration: duration * pace, at: from.clone() });
    }
  }

  update(now: number): void {
    for (let index = this.flights.length - 1; index >= 0; index--) {
      const flight = this.flights[index]!;
      const progress = (now - flight.startedAt) / flight.duration;
      if (progress >= 1) {
        this.flights.splice(index, 1);
        this.onImpact?.(flight.kind, flight.to, this.travel.subVectors(flight.to, flight.from).normalize(), flight.hex);
        continue;
      }
      this.draw(flight, Math.max(0, progress), now / 1000);
    }
  }

  private draw(flight: Flight, progress: number, time: number): void {
    const { look, color, at, kind } = flight;
    const length = Math.max(0.001, flight.from.distanceTo(flight.to));
    this.pointAt(flight, progress, at);
    this.sprites.add({ shape: 'soft', at, size: look.halo, color, gain: HALO_GAIN, opacity: 0.8 });
    if (look.length > 0) {
      this.streak(flight, progress, look.length / length, look.width, color, CORE_GAIN);
      if (look.tail > 0) this.streak(flight, progress, look.tail / length, look.width * 1.7, color, TAIL_GAIN);
    }
    if (kind === 'wave') {
      this.travel.subVectors(flight.to, flight.from).normalize();
      this.sprites.add({ shape: 'wave', at, axis: this.travel, size: look.width * (0.6 + progress * WAVE_GROWTH), color, gain: TAIL_GAIN, opacity: 1 - progress * 0.4 });
    }
    if (kind === 'pulse') {
      this.sprites.add({ shape: 'flare', at, size: look.width * (1.7 + 0.25 * Math.sin(time * 40)), turn: time * 9, color, gain: TAIL_GAIN, opacity: 0.9 });
      this.sprites.add({ shape: 'soft', at, size: look.width, color: WHITE, gain: CORE_GAIN / 2, opacity: 0.9 });
    }
    if (kind === 'spit') this.sprites.add({ shape: 'drop', at, size: look.width, color, gain: TAIL_GAIN, opacity: 0.95 });
    for (let bead = 1; bead <= look.beads; bead++) {
      const share = 1 - bead / (look.beads + 1);
      this.pointAt(flight, Math.max(0, progress - (bead * BEAD_SPACING) / length), this.middle);
      this.sprites.add({ shape: kind === 'spit' ? 'drop' : 'soft', at: this.middle, size: look.width * (0.35 + 0.65 * share), color, gain: TAIL_GAIN * share, opacity: 0.75 * share });
    }
  }

  private streak(flight: Flight, progress: number, share: number, width: number, color: Color, gain: number): void {
    this.pointAt(flight, Math.max(0, progress - share), this.tail);
    this.axis.subVectors(flight.at, this.tail);
    this.middle.addVectors(flight.at, this.tail).multiplyScalar(0.5);
    this.sprites.add({ shape: 'spark', at: this.middle, axis: this.axis, size: width, color, gain, opacity: 1 });
  }

  private pointAt(flight: Flight, progress: number, target: Vector3): void {
    target.lerpVectors(flight.from, flight.to, progress);
    target.y += Math.sin(progress * Math.PI) * flight.look.arcHeight;
  }
}
