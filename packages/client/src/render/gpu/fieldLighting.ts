import { LightingModel, PhysicalLightingModel, type NodeBuilder } from 'three/webgpu';
import {
  cameraPosition, cameraViewMatrix, cameraWorldMatrix, dFdx, dFdy, diffuseColor, float, If, mix, normalViewGeometry, normalWorldGeometry, positionView, positionViewDirection, positionWorld, vec2, vec3, vec4,
} from 'three/tsl';
import {
  BRINK, DAMP_DARKEN, DAMP_STREAK, DRY_STREAK, FACING_SHADE, HD_STREAK_GAIN, HORIZON_SHEEN, KEY_FACING, LEVEL, MENISCUS, MIRROR_STREAK_WEIGHT, PANE, POOL_DEEP, POOL_GLOSS, PUDDLE_DARKEN, PUDDLE_RISE, PUDDLE_SKY, PUDDLE_STREAK, RIM, RIM_GLINT, SOAK_INDIRECT, STREAK_ACROSS,
  STREAK_ALONG, STREAK_LIMIT, STREAK_WEIGHT, WET_DARKEN, type FieldSurface,
} from '../surface/fieldLights.ts';
import { HD_WATER } from '../world/liquidSurface.ts';
import { air, cellOf, eachLight, field, groundAt, lightsCover } from './fieldNodes.ts';
import { noise2, shoulder } from './noise.ts';
import { glint, shineSurface, type SurfaceState } from './surfaceDetail.ts';
import type { Bool, Float, Vec3, Vec4 } from './nodes.ts';
import { flatToView, poolAt, poolSlope, rainSlope } from './water.ts';

interface Reflected {
  readonly directDiffuse: Vec3;
  readonly directSpecular: Vec3;
  readonly indirectDiffuse: Vec3;
  readonly indirectSpecular: Vec3;
}

type DirectInput = Parameters<LightingModel['direct']>[0];

interface LightingContext {
  readonly reflectedLight: Reflected;
  readonly irradiance: Vec3;
}

const contextOf = (builder: NodeBuilder): LightingContext => builder.context as unknown as LightingContext;

interface Lying {
  readonly level: Vec3;
  readonly along: Vec3;
  readonly normal: Vec3;
  readonly ground: Vec4;
  readonly puddle: Float;
  readonly damp: Float;
  readonly deep: Float;
  readonly rimGlint: Float;
  readonly wet: Bool;
}

const alongOf = (level: Vec3): Vec3 => positionViewDirection.sub(level.mul(positionViewDirection.dot(level))).add(1e-4).normalize();

const smallGrain = (): Float => noise2(positionWorld.xz.mul(9)).sub(0.5);

function openWater(state: SurfaceState): Lying {
  const level = state.normal;
  const along = alongOf(level).toVar();
  const normal = level.add(along.mul(smallGrain()).mul(mix(float(0.16), 0.05, field.hd))).normalize().toVar();
  return { level, along, normal, ground: vec4(0), puddle: float(0), damp: float(0), deep: float(0), rimGlint: float(0), wet: normalWorldGeometry.y.greaterThan(0.9) };
}

function lyingWater(state: SurfaceState): Lying {
  const at = positionWorld.xz;
  const upward = normalWorldGeometry.y;
  const level = normalViewGeometry;
  const along = alongOf(level).toVar();
  const span = vec4(dFdx(at), dFdy(at)).toVar();
  const grain = vec2(span.x.abs().add(span.z.abs()), span.y.abs().add(span.w.abs())).length().toVar();
  const ground = groundAt(at).toVar();
  const [puddle, damp, deep, rimGlint] = [float(0).toVar(), float(0).toVar(), float(0).toVar(), float(0).toVar()];
  const normal = state.normal.toVar();
  const wet = field.wetness.greaterThan(0).and(upward.greaterThan(0.9)).toVar();
  If(wet.and(ground.x.greaterThan(0)), () => {
    const pooled = poolAt(at, ground.zw, field.wetness, span).toVar();
    const lies = positionWorld.y.sub(ground.y).abs().lessThanEqual(PUDDLE_RISE).select(float(1), float(0)).mul(upward.smoothstep(LEVEL.from, LEVEL.to)).toVar();
    const brink = grain.mul(0.5).max(BRINK).toVar();
    puddle.assign(pooled.x.smoothstep(brink.negate(), brink).mul(lies));
    damp.assign(pooled.y.max(puddle));
    deep.assign(pooled.x.smoothstep(0, POOL_DEEP).mul(lies));
    normal.assign(level.add(along.mul(smallGrain()).mul(0.2).mul(puddle.oneMinus())).normalize());
    If(puddle.greaterThan(0.02), () => {
      const bank = poolSlope(at).toVar();
      const toEye = cameraPosition.xz.sub(at).add(1e-4).normalize();
      const rim = pooled.x.sub(RIM_GLINT.width / 2).abs().smoothstep(0, brink.mul(2).max(RIM_GLINT.width)).oneMinus();
      rimGlint.assign(rim.mul(puddle).mul(bank.add(1e-4).normalize().dot(toEye).smoothstep(0.1, 1)).mul(noise2(at.mul(2.3)).smoothstep(0.35, 0.7)));
      const rings = rainSlope(at, field.wetness.min(1), grain).mul(mix(float(0.45), 1, deep)).toVar();
      rings.subAssign(bank.mul(field.hd.mul(pooled.x.sub(MENISCUS.at).abs().smoothstep(0, MENISCUS.reach).oneMinus())).mul(MENISCUS.tilt));
      normal.assign(normal.add(flatToView(rings).mul(puddle)).normalize());
    });
  });
  return { level, along, normal, ground, puddle, damp, deep, rimGlint, wet };
}

interface Caught {
  readonly sheen: Vec3;
  readonly streak: Vec3;
}

function catchLights(surface: FieldSurface, state: SurfaceState, lying: Lying, direct: (toward: Vec3, color: Vec3) => void): Caught {
  const [sheen, streak] = [vec3(0).toVar(), vec3(0).toVar()];
  const eyeRay = positionView.normalize().toVar();
  const across = lying.level.cross(eyeRay).add(1e-5).normalize().toVar();
  const down = eyeRay.cross(across).toVar();
  const cell = cellOf(positionWorld.xz).toVar();
  If(lightsCover(cell), () => {
    eachLight(cell, (light, color) => {
      const toLight = light.xyz.sub(positionView).toVar();
      const away = toLight.length().toVar();
      If(away.lessThan(light.w), () => {
        const toward = toLight.div(away.max(1e-4)).toVar();
        const ratio = away.div(light.w).toVar();
        const falloff = ratio.mul(ratio).oneMinus().toVar();
        const shed = color.mul(falloff).mul(falloff).toVar();
        state.scatter.addAssign(shed);
        If(lying.wet, () => {
          if (surface === 'ground') sheen.addAssign(shed.mul(lying.normal.dot(toward.add(positionViewDirection).normalize()).max(0).pow(36)));
          const height = toLight.dot(lying.normal).toVar();
          If(height.greaterThan(0), () => {
            const mirrored = light.xyz.sub(lying.normal.mul(height).mul(2)).normalize().sub(eyeRay).toVar();
            const aside = mirrored.dot(across).toVar();
            const ahead = mirrored.dot(down).toVar();
            const lobe = (acrossRate: number, alongRate: number): Float => aside.mul(aside).mul(-acrossRate).sub(ahead.mul(ahead).mul(alongRate)).exp();
            const shown = lobe(STREAK_ACROSS, STREAK_ALONG).toVar();
            if (surface === 'ground') shown.addAssign(lying.puddle.mul(POOL_GLOSS.share).mul(lobe(POOL_GLOSS.across, POOL_GLOSS.along)));
            streak.addAssign(color.mul(ratio.oneMinus()).mul(shown));
          });
        });
        direct(toward, shed);
      });
    });
  });
  return { sheen, streak };
}

function shadeByFacing(lit: Reflected): void {
  lit.indirectDiffuse.mulAssign(normalWorldGeometry.dot(vec3(KEY_FACING.x, 0, KEY_FACING.y)).mul(FACING_SHADE).add(1));
}

function fillActor(lit: Reflected, state: SurfaceState, fill: number): void {
  const facing = state.normal.dot(positionViewDirection).toVar();
  lit.indirectDiffuse.addAssign(diffuseColor.rgb.mul(facing.max(0).mul(0.6).add(0.4)).mul(fill));
  lit.directDiffuse.addAssign(state.scatter.mul(RIM.scatter).min(0.6).mul(mix(vec3(0.3), diffuseColor.rgb, RIM.tint)).mul(facing.clamp().oneMinus().pow(RIM.power)));
}

function wetGround(lit: Reflected, state: SurfaceState, { normal, ground, puddle, damp, deep, rimGlint, wet }: Lying, { sheen, streak }: Caught): void {
  If(wet, () => {
    const soaked = field.wetness.mul(ground.x).toVar();
    const soak = soaked.mul(damp.mul(DAMP_DARKEN).add(WET_DARKEN).add(deep.mul(PUDDLE_DARKEN))).min(0.8).toVar();
    const settled = mix(float(1), shoulder(lit.directDiffuse.add(lit.indirectDiffuse)), soaked.min(1)).toVar();
    lit.directDiffuse.mulAssign(settled.mul(soak.oneMinus()));
    lit.indirectDiffuse.mulAssign(settled.mul(soak.mul(SOAK_INDIRECT).oneMinus()));
    const shown = soaked.mul(mix(mix(float(DRY_STREAK), DAMP_STREAK, damp), PUDDLE_STREAK, puddle));
    lit.directDiffuse.addAssign(sheen.min(6).mul(0.035).mul(soaked).mul(mix(damp.mul(0.17).add(0.05), 1, puddle)));
    lit.directDiffuse.addAssign(streak.min(STREAK_LIMIT).mul(STREAK_WEIGHT).mul(shown));
    const turned = normal.dot(positionViewDirection).clamp().oneMinus().toVar();
    const fresnel = soaked.mul(mix(turned.pow(3).mul(HORIZON_SHEEN).mul(damp.mul(0.7).add(0.3)), turned.pow(2.5).mul(PUDDLE_SKY.most).add(PUDDLE_SKY.least), puddle));
    const tilt = cameraWorldMatrix.mul(vec4(normal, 0)).xyz.sub(normalWorldGeometry);
    const mirrored = positionWorld.sub(cameraPosition).normalize().reflect(tilt.add(vec3(0, 1, 0)).normalize()).toVar();
    const cloud = puddle.mul(-PUDDLE_SKY.cloud / 2).add(1).add(puddle.mul(PUDDLE_SKY.cloud).mul(noise2(mirrored.xz.mul(4).div(mirrored.y.max(0.25)).add(positionWorld.xz.mul(0.12)))));
    const overhead = air.haze.mul(mix(float(1), PUDDLE_SKY.gain, puddle)).add(state.scatter.mul(PUDDLE_SKY.scatter).min(0.2).mul(puddle)).mul(cloud);
    lit.directDiffuse.addAssign(overhead.sub(lit.directDiffuse).sub(lit.indirectDiffuse).mul(fresnel.min(0.9)));
    lit.directDiffuse.addAssign(air.haze.add(state.scatter.mul(RIM_GLINT.scatter).min(0.7)).mul(rimGlint).mul(soaked).mul(RIM_GLINT.strength));
  });
}

function settle(lit: Reflected): void {
  const scale = shoulder(lit.directDiffuse.add(lit.indirectDiffuse)).toVar();
  lit.directDiffuse.mulAssign(scale);
  lit.indirectDiffuse.mulAssign(scale);
}

function shinePane(lit: Reflected, state: SurfaceState, glints: Vec3, hasAir: boolean): void {
  const eye = positionViewDirection;
  const sheen = state.normal.dot(eye).clamp().oneMinus().pow(PANE.power).mul(PANE.most).add(PANE.least).toVar();
  const sky = state.scatter.mul(PANE.scatter).min(PANE.brightest).add(hasAir ? air.haze.mul(PANE.sky) : vec3(0));
  const sweep = positionWorld.dot(vec3(PANE.sweep)).add(eye.negate().reflect(state.normal).y.mul(PANE.swing)).toVar();
  const soft = sweep.fwidth().max(0.02).toVar();
  const turn = sweep.fract().toVar();
  const past = (edge: number): Float => turn.smoothstep(edge, soft.add(edge));
  const band = past(0).sub(past(PANE.wide)).add(past(PANE.gap)).sub(past(PANE.thin)).max(0);
  sheen.assign(sheen.add(band.mul(PANE.band)).min(0.9));
  const cover = diffuseColor.a.oneMinus().mul(sheen.oneMinus()).oneMinus().toVar();
  const kept = diffuseColor.a.mul(sheen.oneMinus()).div(cover.max(1e-3)).toVar();
  lit.indirectDiffuse.mulAssign(kept);
  lit.directDiffuse.assign(lit.directDiffuse.mul(kept).add(sky.mul(sheen).add(glints.min(PANE.limit).mul(PANE.glint)).div(cover.max(1e-3))));
  diffuseColor.a.assign(cover);
}

export class GroundLighting extends LightingModel {
  private readonly state: SurfaceState;
  private readonly actorFill: number;
  private readonly pane: boolean;

  constructor(state: SurfaceState, actorFill: number, pane = false) {
    super();
    this.pane = pane;
    this.state = state;
    this.actorFill = actorFill;
  }

  override direct({ lightDirection, lightColor, reflectedLight }: DirectInput): void {
    this.shed(reflectedLight as unknown as Reflected, lightDirection as Vec3, lightColor as unknown as Vec3);
  }

  override indirect(builder: NodeBuilder): void {
    const { irradiance, reflectedLight } = contextOf(builder);
    reflectedLight.indirectDiffuse.addAssign(irradiance.mul(diffuseColor.rgb).div(Math.PI));
  }

  override start(builder: NodeBuilder): void {
    super.start(builder);
    const lit = contextOf(builder).reflectedLight;
    const { state } = this;
    const lying = lyingWater(state);
    const glints = vec3(0).toVar();
    const caught = catchLights('ground', state, lying, (toward, color) => {
      this.shed(lit, toward, color);
      if (this.pane) glints.addAssign(color.mul(state.normal.dot(toward.add(positionViewDirection).normalize()).clamp().pow(PANE.sharpness)));
    });
    shadeByFacing(lit);
    if (this.actorFill > 0) fillActor(lit, state, this.actorFill);
    wetGround(lit, state, lying, caught);
    const reflectedUp = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz.dot(positionViewDirection.negate().reflect(state.normal));
    shineSurface(state, lit.directSpecular, lit.directDiffuse, normalWorldGeometry.y, reflectedUp, lying.ground.x, lying.damp, lying.puddle);
    settle(lit);
    if (this.pane) shinePane(lit, state, glints, (builder as unknown as { readonly fogNode: unknown }).fogNode !== null);
  }

  private shed(lit: Reflected, toward: Vec3, color: Vec3): void {
    const irradiance = color.mul(this.state.normal.dot(toward).clamp()).toVar();
    lit.directDiffuse.addAssign(irradiance.mul(diffuseColor.rgb).div(Math.PI));
    If(field.hd.greaterThan(0), () => {
      lit.directSpecular.addAssign(glint(this.state, toward, irradiance));
    });
  }
}

export class LiquidLighting extends PhysicalLightingModel {
  private readonly state: SurfaceState;

  constructor(state: SurfaceState) {
    super();
    this.state = state;
  }

  override start(builder: NodeBuilder): void {
    super.start(builder);
    const lit = contextOf(builder).reflectedLight;
    const lying = openWater(this.state);
    const caught = catchLights('mirror', this.state, lying, (toward, color) => this.direct({ lightDirection: toward, lightColor: color, reflectedLight: lit } as unknown as DirectInput, builder));
    lit.indirectSpecular.assign(vec3(0));
    lit.directSpecular.assign(lit.directSpecular.mul(mix(float(0.45), 0.3, field.hd)).min(mix(float(0.5), HD_WATER.glint, field.hd)));
    shadeByFacing(lit);
    lit.directDiffuse.addAssign(caught.streak.min(STREAK_LIMIT).mul(MIRROR_STREAK_WEIGHT).mul(mix(float(1), HD_STREAK_GAIN, field.hd)));
    settle(lit);
  }
}
