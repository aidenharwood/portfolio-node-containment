import type { ResolvedLevel, WorldObjectModel } from '@containment/shared';
import { GAME_CONTENT, streetLevelOf } from '@containment/shared';
import { Vector3 } from 'three';
import type { ParticleLayer, ParticlePreset } from '../particleLayer.ts';
import { noise3 } from '../surface/tint.ts';
import { objectGround, objectModelOrigin } from '../world/chunkObjects.ts';
import { hatchAt } from '../world/cityGround.ts';
import { ownedLayoutOf } from '../world/chunkStructure.ts';
import { groundAt } from '../world/ground.ts';

interface Plume {
  readonly preset: ParticlePreset;
  readonly above: number;
  readonly every: number;
  readonly colors?: readonly number[];
}

const FIRE = [0xff8a3a, 0xffb04f, 0xff5a2a] as const;
const ARC = [0xcfe8ff, 0x9fd8ff, 0xfff1c8] as const;

export const MODEL_PLUMES: Readonly<Partial<Record<WorldObjectModel, readonly Plume[]>>> = {
  steamVent: [{ preset: 'steam', above: 0.1, every: 0.28 }],
  boiler: [{ preset: 'steam', above: 1.7, every: 0.5 }],
  cupBar: [{ preset: 'steam', above: 1.35, every: 0.5 }],
  eelBar: [{ preset: 'smoulder', above: 1.35, every: 0.6 }],
  foodStall: [{ preset: 'steam', above: 1.2, every: 0.55 }],
  stillwaterOven: [{ preset: 'steam', above: 1.3, every: 0.9 }],
  stillwaterFurnace: [{ preset: 'embers', above: 1.1, every: 0.22, colors: FIRE }, { preset: 'smoulder', above: 1.6, every: 0.7 }],
  burnBarrel: [{ preset: 'embers', above: 0.95, every: 0.09, colors: FIRE }, { preset: 'smoulder', above: 1.25, every: 0.45 }],
  effluent: [{ preset: 'steam', above: 0.12, every: 1.1 }],
  wreckedPanel: [{ preset: 'arc', above: 0.9, every: 4.5, colors: ARC }],
  sprungDoor: [{ preset: 'arc', above: 1.2, every: 5.5, colors: ARC }],
  rivetSeam: [{ preset: 'arc', above: 0.8, every: 6, colors: ARC }],
  anomalyTrace: [{ preset: 'glimmer', above: 0.25, every: 0.35, colors: [0x4fd8ff] }],
  greenTrace: [{ preset: 'glimmer', above: 0.25, every: 0.35, colors: [0x59f08a] }],
  amberTrace: [{ preset: 'glimmer', above: 0.25, every: 0.35, colors: [0xffb84a] }],
  violetTrace: [{ preset: 'glimmer', above: 0.25, every: 0.35, colors: [0xb47cff] }],
  redTrace: [{ preset: 'glimmer', above: 0.25, every: 0.35, colors: [0xff5a4a] }],
};

const REACH = 18;
const RESCAN_DISTANCE = 3;
const HATCH_STEAM_SHARE = 0.2;
const HATCH_SALT = 911;
const HATCH_EVERY = 0.3;
const HATCH_PLUME: Plume = { preset: 'steam', above: 0.06, every: HATCH_EVERY };
const JITTER = 0.6;

export interface PlumeSource {
  readonly key: string;
  readonly instanceId: string | null;
  readonly at: Vector3;
  readonly plume: Plume;
}

export const hatchSteams = (x: number, y: number): boolean => noise3(x, 0, y, HATCH_SALT) < HATCH_STEAM_SHARE;

export function plumesNear(level: ResolvedLevel, focus: { readonly x: number; readonly z: number }, reach = REACH): PlumeSource[] {
  const found: PlumeSource[] = [];
  const near = (x: number, z: number): boolean => (x - focus.x) ** 2 + (z - focus.z) ** 2 <= reach * reach;
  for (const placement of level.objects) {
    if (!near(placement.position.x, placement.position.y)) continue;
    const definition = GAME_CONTENT.worldObjects.get(placement.objectId);
    const plumes = definition && MODEL_PLUMES[definition.model];
    if (!plumes) continue;
    const { x, z } = objectModelOrigin(placement, definition);
    const ground = objectGround(level.layout, placement);
    const lift = definition.modelScale ?? 1;
    plumes.forEach((plume, index) => found.push({ key: `${placement.instanceId}/${index}`, instanceId: placement.instanceId, at: new Vector3(x, ground + plume.above * lift, z), plume }));
  }
  if (streetLevelOf(level) !== level.id) return found;
  const layout = ownedLayoutOf(level, level.layout);
  for (let y = Math.ceil(focus.z - reach); y <= focus.z + reach; y++) {
    for (let x = Math.ceil(focus.x - reach); x <= focus.x + reach; x++) {
      if (!near(x, y) || !hatchSteams(x, y) || !hatchAt(layout, x, y)) continue;
      found.push({ key: `hatch/${x},${y}`, instanceId: null, at: new Vector3(x, groundAt(level.layout, x, y) + HATCH_PLUME.above, y), plume: HATCH_PLUME });
    }
  }
  return found;
}

export class AmbientEffects {
  private readonly particles: ParticleLayer;
  private sources: readonly PlumeSource[] = [];
  private readonly due = new Map<string, number>();
  private level: ResolvedLevel | null = null;
  private readonly scanned = new Vector3();

  constructor(particles: ParticleLayer) {
    this.particles = particles;
  }

  update(level: ResolvedLevel, focus: Vector3, time: number, spent: ReadonlySet<string>): void {
    if (level !== this.level || focus.distanceToSquared(this.scanned) > RESCAN_DISTANCE * RESCAN_DISTANCE) {
      this.level = level;
      this.scanned.copy(focus);
      this.sources = plumesNear(level, focus);
      const kept = new Set(this.sources.map(({ key }) => key));
      for (const key of [...this.due.keys()]) if (!kept.has(key)) this.due.delete(key);
    }
    for (const { key, instanceId, at, plume } of this.sources) {
      const wait = (plume.every / Math.max(0.1, this.particles.density)) * (1 - JITTER / 2 + Math.random() * JITTER);
      const due = this.due.get(key);
      if (due === undefined) this.due.set(key, time + Math.random() * plume.every);
      else if (time >= due) {
        this.due.set(key, time + wait);
        if (!instanceId || !spent.has(instanceId)) this.particles.emit(plume.preset, at, plume.colors ? { colors: [plume.colors[Math.floor(Math.random() * plume.colors.length)]!] } : {});
      }
    }
  }
}
