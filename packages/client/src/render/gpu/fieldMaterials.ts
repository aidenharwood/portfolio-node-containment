import type { BufferGeometry, Material } from 'three';
import { MeshLambertNodeMaterial, MeshStandardNodeMaterial, NodeMaterial, type LightingModel, type Node, type NodeBuilder } from 'three/webgpu';
import {
  attribute, cameraPosition, dFdx, dFdy, diffuseColor, Discard, faceDirection, float, Fn, fract, If, materialRoughness, mix, modelWorldMatrix, normalViewGeometry, positionGeometry, positionView, positionViewDirection, positionWorld, property, screenCoordinate, vec2, vec3, vec4,
} from 'three/tsl';
import {
  BEAT, CHASE, FILL, FILL_HOLD, FILL_SPAN, QUICK, RATE, SLOW, STEPS, THREE, UNLIT,
} from '../../lowpoly/neonBeat.ts';
import { GLOW_SHARE } from '../sky/air.ts';
import { FOG_CEILING, FOG_DETAIL, FOG_JITTER, FOG_OPACITY, FOG_REACH, FOG_STEPS, FOG_THICKNESS, MIST_SCATTER, UNBROKEN_SHADE } from '../surface/fieldLights.ts';
import { ACTOR_MASK } from '../surface/hdSurface.ts';
import { NEON_ATTRIBUTE } from '../surface/neon.ts';
import { WAVE_COUNT } from '../surface/waterWaves.ts';
import { DEEP_AT, FACET, FACET_TAPS, HD_WATER, SWELL } from '../world/liquidSurface.ts';
import { GroundLighting, LiquidLighting } from './fieldLighting.ts';
import { air, field, liveVec3, ownColor, ownFloat } from './fieldNodes.ts';
import { paintTexture } from './lowpolyTexture.ts';
import { specOf, type FieldSpec, type GlowSpec, type LiquidSpec } from './materialSpecs.ts';
import { airAmounts, fogDensityAt, hash2, isBroken, noise2, throughAir } from './noise.ts';
import { each, type Float, type Vec2, type Vec3, type Vec4 } from './nodes.ts';
import { beginSurface, createSurfaceState, detailSurface, raiseTexture, type SurfaceState } from './surfaceDetail.ts';
import { flatToView, rainSlope, waterWaves } from './water.ts';

const hasAir = (builder: NodeBuilder): boolean => (builder as unknown as { readonly fogNode: Node | null }).fogNode !== null;

const viewDepth = (): Float => positionView.z.negate();

function throughMist(shown: Vec4, scatter: Vec3): Float {
  const mist = float(0).toVar();
  If(field.groundFog.greaterThan(0).and(positionWorld.y.lessThan(FOG_CEILING)), () => {
    const toEye = cameraPosition.sub(positionWorld).toVar();
    const away = toEye.length().toVar();
    const eye = toEye.div(away.max(1e-4)).toVar();
    const rising = eye.y.greaterThan(1e-3).select(float(FOG_CEILING).sub(positionWorld.y).div(eye.y.max(1e-3)), float(FOG_REACH));
    const step = away.min(FOG_REACH).min(rising).div(FOG_STEPS).toVar();
    const jitter = fract(fract(screenCoordinate.dot(vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5).mul(FOG_JITTER).add(0.5).toVar();
    const detail = step.smoothstep(FOG_DETAIL.until, FOG_DETAIL.gone).oneMinus().toVar();
    const depth = float(0).toVar();
    each(FOG_STEPS, 'march', (march) => {
      depth.addAssign(fogDensityAt(positionWorld.add(eye.mul(step).mul(float(march).add(jitter))), detail));
    });
    mist.assign(depth.mul(step).mul(field.groundFog).mul(-FOG_THICKNESS).exp().oneMinus().mul(FOG_OPACITY));
    shown.assign(vec4(mix(shown.rgb, field.mist.add(scatter.mul(MIST_SCATTER)), mist), shown.a));
  });
  return mist;
}

function healed(shown: Vec4): Vec4 {
  const fallback = isBroken(diffuseColor.rgb).select(vec3(0), diffuseColor.rgb.mul(UNBROKEN_SHADE));
  return isBroken(shown.rgb).select(vec4(fallback, 1), shown);
}

function adopt<T extends NodeMaterial>(node: T, material: Material): T {
  const { side, transparent, opacity, depthWrite, depthTest, vertexColors, premultipliedAlpha, blending } = material;
  Object.assign(node, { side, transparent, opacity, depthWrite, depthTest, vertexColors, premultipliedAlpha, blending });
  const { positionNode } = material as Material & { readonly positionNode?: Node };
  if (positionNode) node.positionNode = positionNode;
  return node;
}

function alwaysFresh<T extends NodeMaterial>(node: T): T {
  const observe = node.setupObserver.bind(node);
  node.setupObserver = (builder) => {
    const observer = observe(builder);
    (observer as { hasNode: boolean }).hasNode = true;
    return observer;
  };
  return node;
}

const carries = (builder: NodeBuilder, attributeName: string): boolean => (builder as unknown as { geometry: BufferGeometry }).geometry.hasAttribute(attributeName);

class FieldNodeMaterial extends NodeMaterial {
  private readonly field: { readonly spec: FieldSpec; readonly state: SurfaceState };

  constructor(spec: FieldSpec) {
    super();
    this.lights = true;
    this.field = { spec, state: createSurfaceState() };
  }

  override setupDiffuseColor(builder: NodeBuilder): void {
    const { spec, state } = this.field;
    this.cutAway(spec);
    super.setupDiffuseColor(builder);
    beginSurface(state);
    if (spec.library && carries(builder, 'lowpolyTexel')) raiseTexture(state, paintTexture(spec.library, spec.ground !== undefined));
    detailSurface(state, spec.actorFill === 0);
  }

  override setupNormal(): Node {
    return this.field.state.normal;
  }

  override setupLightingModel(): LightingModel {
    const { state, spec } = this.field;
    return new GroundLighting(state, spec.actorFill, spec.pane ?? false);
  }

  override setupOutput(builder: NodeBuilder, outputNode: Node): Node {
    const { spec, state } = this.field;
    const shown = vec4(outputNode as Vec4).toVar();
    if (!hasAir(builder)) return healed(shown);
    const mist = throughMist(shown, state.scatter);
    shown.assign(vec4(throughAir(shown.rgb, viewDepth(), 1), shown.a));
    if (!this.transparent) {
      If(field.hd.greaterThan(0).and(field.mirrorMask.greaterThan(0)), () => {
        if (spec.actorFill > 0) {
          shown.assign(vec4(shown.rgb, ACTOR_MASK));
          return;
        }
        const amounts = airAmounts(viewDepth()).toVar();
        const clear = mist.oneMinus().mul(amounts.x.oneMinus()).mul(amounts.y.oneMinus());
        shown.assign(vec4(shown.rgb, state.reflectivity.mul(clear).oneMinus()));
      });
    }
    return healed(shown);
  }

  private cutAway({ scatterFade, cut }: FieldSpec): void {
    if (scatterFade) Discard(positionWorld.distance(cameraPosition).smoothstep(scatterFade.from, scatterFade.to).greaterThan(hash2(screenCoordinate.floor())));
    if (!cut) return;
    const [from, to] = [liveVec3(cut.from), liveVec3(cut.to)];
    const span = to.sub(from).toVar();
    const along = positionWorld.sub(from).dot(span).div(span.dot(span).max(1e-4)).clamp().toVar();
    Discard(along.lessThan(cut.near).and(positionWorld.distance(to).lessThan(cut.reach)).and(positionWorld.distance(from.add(span.mul(along))).lessThan(cut.radius)));
  }
}

const swellAt = Fn(([corner, time]: [Vec2, Float]) => {
  const seed = hash2(corner).toVar();
  return time.mul(seed.mul(0.8).add(0.55)).add(seed.mul(40)).sin();
}, { corner: 'vec2', time: 'float', return: 'float' });

const facetAt = Fn(([at, time]: [Vec2, Float]) => {
  const skewed = vec2(at.x.add(at.y.mul(0.5)), at.y).div(FACET).toVar();
  const cell = skewed.floor().toVar();
  const inside = skewed.fract().toVar();
  const upper = inside.x.add(inside.y).greaterThanEqual(1).select(float(1), float(0)).toVar();
  const east = swellAt(cell.add(vec2(1, 0)), time).toVar();
  const north = swellAt(cell.add(vec2(0, 1)), time).toVar();
  const last = swellAt(cell.add(vec2(upper)), time).toVar();
  const rise = mix(vec2(east.sub(last), north.sub(last)), vec2(last.sub(north), last.sub(east)), upper).toVar();
  return vec3(vec2(rise.x, rise.x.mul(0.5).add(rise.y)).mul(SWELL / FACET), east.add(north).add(last).div(3));
}, { at: 'vec2', time: 'float', return: 'vec3' });

const allWaves = waterWaves(0, WAVE_COUNT);

const heaveOf = (time: Float): Float => positionGeometry.x.mul(2.3).add(time.mul(1.4)).sin().add(positionGeometry.z.mul(2.9).add(time.mul(1.1)).cos()).mul(0.006);

const liquid = <Value>(material: Material, read: (spec: LiquidSpec) => Value): Value => read(specOf(material) as LiquidSpec);

class LiquidNodeMaterial extends MeshStandardNodeMaterial {
  private readonly field: { readonly state: SurfaceState; readonly time: Float; readonly glow: Vec3 };

  constructor(material: Material) {
    super();
    const time = ownFloat((source) => liquid(source, (spec) => spec.time.value));
    this.field = { state: createSurfaceState(), time, glow: property('vec3', 'liquidGlow') as Vec3 };
    this.positionNode = positionGeometry.add(vec3(0, heaveOf(time), 0));
    this.roughnessNode = mix(materialRoughness, float(HD_WATER.roughness), field.hd);
    this.emissiveNode = this.field.glow;
    adopt(this, material);
  }

  override setupDiffuseColor(): void {
    const { state, time, glow } = this.field;
    const [deepColor, shallowColor, glowColor, foamColor] = (['deep', 'shallow', 'glow', 'foam'] as const).map((name) => paletteColor(name)) as [Vec3, Vec3, Vec3, Vec3];
    const bodyGlow = ownFloat((source) => liquid(source, ({ palette }) => palette.body));
    const crestGlow = ownFloat((source) => liquid(source, ({ palette }) => palette.crests));
    const at = positionGeometry.xz.toVar();
    const depth = attribute<'float'>('depth', 'float').toVar();
    const [across, up] = [dFdx(at).toVar(), dFdy(at).toVar()];
    const footprint = across.length().max(up.length()).toVar();
    const [slope, body, foam] = [vec2(0).toVar(), vec3(0).toVar(), float(0).toVar()];
    beginSurface(state);
    If(field.hd.greaterThan(0), () => {
      const waves = allWaves(at, field.time, footprint).toVar();
      const tilt = waves.xy.mul(mix(float(HD_WATER.bankCalm), 1, depth.smoothstep(0, 2.5))).toVar();
      slope.assign(tilt);
      const murk = depth.mul(-HD_WATER.murk).exp().oneMinus().toVar();
      const silt = noise2(at.mul(0.21).add(field.time.mul(0.015))).mul(0.65).add(noise2(at.mul(0.63).sub(field.time.mul(0.02))).mul(0.35));
      body.assign(mix(shallowColor.mul(HD_WATER.shallow), deepColor.mul(HD_WATER.deep), murk).mul(silt.mul(0.6).add(0.7)).mul(waves.z.mul(0.45).add(1)));
      const drift = at.add(tilt.mul(1.4)).add(vec2(field.time.mul(0.03), field.time.mul(-0.02))).toVar();
      const strands = noise2(drift.mul(3.1)).add(noise2(drift.mul(7.3).add(5)).mul(0.5)).sub(0.75).abs().mul(2.2).oneMinus();
      const lap = field.time.mul(0.7).add(noise2(at.mul(0.4)).mul(9)).sin().mul(0.16).add(0.32).toVar();
      const washed = strands.smoothstep(0.72, 1).mul(depth.smoothstep(lap.mul(0.4), lap.mul(2.2)).oneMinus()).mul(0.6);
      const edge = depth.mul(noise2(at.mul(4)).add(0.6)).smoothstep(0, 0.045).oneMinus().mul(0.45);
      foam.assign(washed.add(edge).mul(footprint.smoothstep(0.05, 0.25).oneMinus()));
      diffuseColor.assign(vec4(mix(body, foamColor.mul(0.6), foam.mul(0.4)), mix(float(HD_WATER.clear), 0.97, murk).add(foam.mul(0.3)).clamp()));
      const veined = at.mul(1.3).add(tilt.mul(2)).toVar();
      const vein = noise2(veined.add(field.time.mul(0.13))).add(noise2(veined.mul(2.3).sub(field.time.mul(0.1))).mul(0.5)).sub(0.75).abs().mul(1.9).oneMinus();
      glow.assign(glowColor.mul(vein.max(0).pow(7)).mul(crestGlow).mul(0.7).add(foamColor.mul(foam).mul(0.05)).add(body.mul(bodyGlow)));
    }).Else(() => {
      const facet = FACET_TAPS.map(([x, y]) => facetAt(at.add(across.mul(x)).add(up.mul(y)), time) as unknown as Vec3).reduce((sum, one) => sum.add(one)).div(FACET_TAPS.length).mul(footprint.div(FACET).smoothstep(0.25, 0.9).oneMinus()).toVar();
      slope.assign(facet.xy);
      const deepness = depth.smoothstep(0, DEEP_AT).toVar();
      const edge = depth.mul(noise2(at.mul(1.3).add(17)).mul(0.5).add(0.75)).toVar();
      const wash = time.mul(0.8).add(noise2(at.mul(0.35)).mul(9)).sin().mul(0.5).add(0.5).toVar();
      const ring = (where: Float | number, reach: number): Float => edge.sub(where).abs().smoothstep(reach, reach + 0.025).oneMinus();
      foam.assign(ring(0, 0.055).max(ring(wash.mul(0.1).add(0.16), 0.018).mul(wash.mul(-0.7).add(1))).mul(footprint.smoothstep(0.05, 0.2).oneMinus()));
      body.assign(mix(shallowColor, deepColor, deepness).mul(facet.xy.dot(vec2(2.1, 1.3)).add(1).add(facet.z.mul(0.12))));
      diffuseColor.assign(vec4(mix(body, foamColor, foam.mul(0.6)), mix(float(0.72), 0.9, deepness).add(foam.mul(0.2)).clamp()));
      glow.assign(glowColor.mul(facet.z.smoothstep(0.52, 0.6)).mul(crestGlow).add(foamColor.mul(foam).mul(0.12)).add(body.mul(bodyGlow)));
    });
    state.normal.assign(normalViewGeometry.mul(faceDirection).sub(flatToView(slope)).normalize());
    If(field.wetness.greaterThan(0), () => {
      state.normal.assign(state.normal.add(flatToView(rainSlope(at, field.wetness.min(1), footprint))).normalize());
    });
  }

  override setupNormal(): Node {
    return this.field.state.normal;
  }

  override setupLightingModel(): LiquidLighting {
    return new LiquidLighting(this.field.state);
  }

  override setupOutput(_builder: NodeBuilder, outputNode: Node): Node {
    const { state } = this.field;
    const { sky } = HD_WATER;
    const shown = vec4(outputNode as Vec4).toVar();
    const grazing = state.normal.dot(positionViewDirection).clamp().oneMinus().pow(3).toVar();
    const near = air.haze.mul(mix(float(sky.gain), 1, positionView.length().smoothstep(sky.near, sky.far)));
    const horizon = mix(air.haze, near, field.hd);
    const share = mix(grazing.mul(0.46).add(0.04), grazing.mul(sky.most).add(sky.least), field.hd);
    shown.assign(vec4(mix(shown.rgb, horizon, share), shown.a));
    throughMist(shown, state.scatter);
    shown.assign(vec4(throughAir(shown.rgb, viewDepth(), 1), shown.a));
    return healed(shown);
  }
}

const PALETTE_COLORS = new Map<number, Material['blendColor']>();

function paletteColor(name: 'deep' | 'shallow' | 'glow' | 'foam'): Vec3 {
  return ownColor((source) => {
    const hex = liquid(source, ({ palette }) => palette[name]);
    const known = PALETTE_COLORS.get(hex) ?? source.blendColor.clone().set(hex);
    PALETTE_COLORS.set(hex, known);
    return known;
  });
}

const neonLevel = Fn(([beat, time, moves]: [Float, Float, Float]) => {
  const code = beat.floor().toVar();
  const seed = beat.sub(code).toVar();
  const level = float(1).toVar();
  const lit = (when: ReturnType<Float['equal']>): Float => when.select(float(1), float(UNLIT));
  const failing = time.mul(0.61).add(seed.mul(43)).sin().mul(time.mul(0.37).add(seed.mul(17)).sin()).toVar();
  const caught = time.mul(13).add(seed.mul(9)).sin().add(time.mul(7.7).add(seed.mul(31)).sin().mul(0.6)).greaterThan(0).toVar();
  const start = seed.mul(STEPS).toVar();
  const frame = (rate: number, count: number): Float => {
    const turn = time.mul(rate).add(start).floor();
    return turn.sub(turn.div(count).floor().mul(count));
  };
  const flicks = (rate: number, count: number, first: number) => (): void => {
    level.assign(lit(frame(rate, count).sub(code.sub(first)).abs().lessThan(0.5)));
  };
  If(code.lessThan(0.5), () => {
    level.assign(1);
  }).ElseIf(moves.lessThan(0.5), () => {
    const still = [QUICK + 1, THREE + 1, THREE + 2, SLOW + 1].map((unlit) => code.equal(unlit));
    level.assign(lit(still.reduce((either, one) => either.or(one) as typeof one).not()));
  }).ElseIf(code.lessThan(BEAT.hum + 0.5), () => {
    level.assign(time.mul(5.3).add(seed.mul(40)).sin().mul(0.05).add(0.95));
  }).ElseIf(code.lessThan(BEAT.faulty + 0.5), () => {
    level.assign(failing.greaterThan(0.5).and(caught.not()).select(float(0.18), float(1)));
  }).ElseIf(code.lessThan(BEAT.tired + 0.5), () => {
    level.assign(failing.greaterThan(0.25).and(caught).select(float(1), float(0.2)));
  }).ElseIf(code.lessThan(BEAT.breathe + 0.5), () => {
    level.assign(time.mul(1.5).add(seed.mul(6.28)).sin().mul(0.36).add(0.64));
  }).ElseIf(code.lessThan(BEAT.blink + 0.5), () => {
    level.assign(lit(time.mul(3.1).add(seed.mul(6.28)).sin().greaterThan(-0.2)));
  }).ElseIf(code.lessThan(QUICK), () => {
    level.assign(1);
  }).ElseIf(code.lessThan(THREE), flicks(RATE.quick, 2, QUICK)).ElseIf(code.lessThan(SLOW), flicks(RATE.three, 3, THREE)).ElseIf(code.lessThan(CHASE), flicks(RATE.slow, 2, SLOW)).ElseIf(code.lessThan(FILL), () => {
    const behind = time.mul(RATE.chase).add(seed).fract().mul(STEPS).sub(code).add(CHASE + STEPS).toVar();
    level.assign(behind.sub(behind.div(STEPS).floor().mul(STEPS)).mul(0.3).oneMinus().max(0.28));
  }).Else(() => {
    const reached = time.mul(RATE.fill).add(seed).fract().mul(FILL_SPAN).toVar();
    level.assign(lit(reached.greaterThanEqual(code.sub(FILL)).and(reached.lessThan(FILL_HOLD))));
  });
  return level;
}, { beat: 'float', time: 'float', moves: 'float', return: 'float' });

function neonHere(builder: NodeBuilder): Float {
  if (!carries(builder, NEON_ATTRIBUTE)) return float(1);
  const beat = attribute<'float'>(NEON_ATTRIBUTE, 'float');
  const { originNode } = (builder as unknown as { readonly material: { readonly originNode?: Vec3 } }).material;
  const place = originNode ?? modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz;
  const own = place.x.mul(31).add(place.z.mul(17)).div(97).fract().mul(0.94).add(0.02);
  const seed = beat.fract().greaterThan(0.001).select(float(0), own);
  return neonLevel(beat.add(seed), field.neonTime, field.neonMoves).toVarying('vNeonLevel') as unknown as Float;
}

class GlowNodeMaterial extends NodeMaterial {
  private readonly look: GlowSpec;

  constructor(spec: GlowSpec) {
    super();
    this.look = spec;
  }

  override setupDiffuseColor(builder: NodeBuilder): void {
    super.setupDiffuseColor(builder);
    const { chroma } = this.look;
    const gained = diffuseColor.rgb.toVar();
    if (chroma > 0) {
      const peak = gained.r.max(gained.g).max(gained.b).toVar();
      const vivid = peak.greaterThan(0).select(gained.r.min(gained.g).min(gained.b).div(peak.max(1e-6)).oneMinus(), float(0)).toVar();
      gained.mulAssign(vivid.mul(vivid).mul(chroma).add(1));
    }
    diffuseColor.assign(vec4(gained.mul(neonHere(builder)), diffuseColor.a));
  }

  override setupOutput(builder: NodeBuilder, outputNode: Node): Node {
    const shown = vec4(outputNode as Vec4);
    return hasAir(builder) ? vec4(throughAir(shown.rgb, viewDepth(), GLOW_SHARE), shown.a) : shown;
  }
}

class HazyNodeMaterial extends MeshLambertNodeMaterial {
  private readonly share: number;

  constructor(share: number) {
    super();
    this.share = share;
  }

  override setupOutput(_builder: NodeBuilder, outputNode: Node): Node {
    const shown = vec4(outputNode as Vec4);
    return vec4(throughAir(shown.rgb, viewDepth(), this.share), shown.a);
  }
}

export const fieldMaterial = (spec: FieldSpec, material: Material): NodeMaterial => adopt(new FieldNodeMaterial(spec), material);
export const liquidMaterial = (material: Material): NodeMaterial => alwaysFresh(new LiquidNodeMaterial(material));
export const glowMaterial = (spec: GlowSpec, material: Material): NodeMaterial => adopt(new GlowNodeMaterial(spec), material);
export const hazyMaterial = (share: number, material: Material): NodeMaterial => adopt(new HazyNodeMaterial(share), material);
export { adopt, alwaysFresh };
