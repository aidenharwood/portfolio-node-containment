import { Color, Vector3 } from 'three';
import type { ParticleLayer } from '../particleLayer.ts';
import type { SpriteBatch } from './spriteBatch.ts';

export interface StudyScan {
  readonly probe: Vector3;
  readonly feet: Vector3;
  readonly height: number;
  readonly radius: number;
  readonly seconds: number;
}

export const STUDY_BLUE = 0x6fc8ff;

const SWEEP_SECONDS = 1.6;
const SWEEP_MARGIN = 0.06;
const WARM_UP_SECONDS = 0.35;
const RING_ECHOES = 3;
const ECHO_SECONDS = 0.07;
const RING_GAIN = 0.8;
const RING_OPACITY = 0.55;
const BEAM_WIDTH = 0.07;
const BEAM_GAIN = 1.2;
const BEAM_OPACITY = 0.5;
const PROBE_SIZE = 0.26;
const PROBE_GAIN = 1.5;
const SHIMMER_RATE = 31;
const READINGS_PER_SECOND = 14;
const FINDINGS = 16;
const BEAM_ENDS = [-1, 0, 1] as const;
const UP = new Vector3(0, 1, 0);

export const sweepAt = (seconds: number): number => 0.5 - 0.5 * Math.cos((seconds / SWEEP_SECONDS) * Math.PI * 2);

export class StudyScanLayer {
  private readonly sprites: SpriteBatch;
  private readonly particles: ParticleLayer;
  private readonly color = new Color(STUDY_BLUE);
  private readonly ring = new Vector3();
  private readonly across = new Vector3();
  private readonly end = new Vector3();
  private readonly axis = new Vector3();

  constructor(sprites: SpriteBatch, particles: ParticleLayer) {
    this.sprites = sprites;
    this.particles = particles;
  }

  update(scans: readonly StudyScan[], delta: number): void {
    for (const scan of scans) {
      this.drawRings(scan);
      this.drawBeams(scan);
      if (Math.random() < READINGS_PER_SECOND * this.particles.density * delta) this.read(scan, 1);
    }
  }

  finish(scan: StudyScan): void {
    this.particles.emit('ring', this.middleOf(scan), { color: STUDY_BLUE });
    this.read(scan, FINDINGS);
  }

  private ringAt({ feet, height }: StudyScan, seconds: number): Vector3 {
    return this.ring.set(feet.x, feet.y + height * (SWEEP_MARGIN + (1 - 2 * SWEEP_MARGIN) * sweepAt(seconds)), feet.z);
  }

  private middleOf({ feet, height }: StudyScan): Vector3 {
    return new Vector3(feet.x, feet.y + height * 0.5, feet.z);
  }

  private strengthOf({ seconds }: StudyScan): number {
    return Math.min(1, seconds / WARM_UP_SECONDS) * (0.88 + 0.12 * Math.sin(seconds * SHIMMER_RATE));
  }

  private drawRings(scan: StudyScan): void {
    const strength = this.strengthOf(scan);
    for (let echo = 0; echo < RING_ECHOES; echo++) {
      const at = this.ringAt(scan, Math.max(0, scan.seconds - echo * ECHO_SECONDS));
      this.sprites.add({ shape: 'wave', at, axis: UP, size: scan.radius * 2, color: this.color, gain: RING_GAIN, opacity: strength * RING_OPACITY * (1 - echo / RING_ECHOES) ** 2 });
    }
  }

  private drawBeams(scan: StudyScan): void {
    const { probe, radius } = scan;
    const strength = this.strengthOf(scan);
    const centre = this.ringAt(scan, scan.seconds);
    this.across.set(probe.z - centre.z, 0, centre.x - probe.x).normalize();
    for (const side of BEAM_ENDS) {
      this.end.copy(centre).addScaledVector(this.across, side * radius * 0.9);
      this.axis.subVectors(this.end, probe);
      this.sprites.add({ shape: 'spark', at: this.end.add(probe).multiplyScalar(0.5), axis: this.axis, size: BEAM_WIDTH, color: this.color, gain: BEAM_GAIN, opacity: strength * BEAM_OPACITY });
    }
    this.sprites.add({ shape: 'flare', at: probe, size: PROBE_SIZE, color: this.color, gain: PROBE_GAIN, opacity: strength });
  }

  private read(scan: StudyScan, count: number): void {
    const at = this.middleOf(scan);
    const span = scan.radius * 1.3;
    this.particles.emit('reading', at, { color: STUDY_BLUE, direction: scan.probe.clone().sub(at), count, spawnBox: new Vector3(span, scan.height * 0.8, span) });
  }
}
