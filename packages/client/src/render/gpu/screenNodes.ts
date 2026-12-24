import { Matrix4, Vector2, type Texture } from 'three';
import type { TextureNode } from 'three/webgpu';
import {
  acesFilmicToneMapping, Break, float, Fn, fract, getScreenPosition, getViewPosition, If, int, ivec2, max, min, mix, screenCoordinate, sRGBTransferOETF, texture, uniform, uv, vec2, vec3, vec4,
} from 'three/tsl';
import { BLOOM_KNEE, BLOOM_PEAK, BLOOM_THRESHOLD, EDGE_CONTRAST, EDGE_DETAIL, EDGE_FLOOR, EDGE_SPANS, HOT_FROM, HOT_TO, type FrameLook } from '../framePipeline.ts';
import {
  ACTOR_SHARE, BEVEL_MAX_PIXELS, BEVEL_NOTICE, BEVEL_SHARE, BEVEL_TURN, BLUR_DEPTH_TOLERANCE, EXPOSED, GLOW_FROM, GLOW_TO, MIRROR_BACKFACE, MIRROR_BLUR, MIRROR_BLUR_MAX_PIXELS, MIRROR_BLUR_MIN_PIXELS, MIRROR_BRIGHTEST, MIRROR_DRY_REACH, MIRROR_EDGE, MIRROR_FAR_FADE,
  MIRROR_MAX_PIXELS, MIRROR_MINIMUM, MIRROR_REACH, MIRROR_REFINE, MIRROR_RESPONSE, MIRROR_SMEAR, MIRROR_SMEAR_PIXELS, MIRROR_START_PIXELS, MIRROR_STEPS, MIRROR_THICKNESS, MIRROR_WET, OCCLUSION_BIAS, OCCLUSION_FADE, OCCLUSION_MAX_PIXELS, OCCLUSION_MIN_PIXELS, OCCLUSION_RADIUS,
  OCCLUSION_SAMPLES, OCCLUSION_STRENGTH, POOLED, RIDGE_GAIN, RIDGE_PIXELS, RIDGE_SILHOUETTE, RIPPLE_CALM, RIPPLE_REACH, RIPPLE_SHIFT, RIPPLE_TAPS, VALLEY_GAIN, WATER_COVER, WATER_MAX_PIXELS, WATER_REACH, WATER_RESPONSE,
} from '../hdPass.ts';
import { LONG_WAVES, WAVE_COUNT } from '../surface/waterWaves.ts';
import { CELL } from '../world/worldScale.ts';
import { field } from './fieldNodes.ts';
import { isBroken } from './noise.ts';
import { each, type Bool, type Float, type Vec2, type Vec3, type Vec4 } from './nodes.ts';
import { rainSlope, waterWaves } from './water.ts';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const GOLDEN_TURN = 2.3999632;
const SOFTEN_TAPS = 4;

const taken = (source: TextureNode, at: Vec2): Vec4 => source.sample(at) as unknown as Vec4;

export interface ScreenSources {
  readonly color: Texture;
  readonly depth: Texture | null;
  readonly occlusion: Texture;
  readonly mirror: Texture;
}

const healedAt = (source: TextureNode, at: Vec2, texel: Vec2): Vec4 => Fn(() => {
  const here = taken(source, at).toVar();
  If(isBroken(here.rgb), () => {
    const sum = vec3(0).toVar();
    const found = float(0).toVar();
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const near = taken(source, at.add(texel.mul(vec2(x, y)))).rgb.toVar();
      If(isBroken(near).not(), () => {
        sum.addAssign(near);
        found.addAssign(1);
      });
    }
    here.assign(vec4(sum.div(found.max(1)), 1));
  });
  return here;
})() as unknown as Vec4;

export function createHdNodes(sources: { readonly color: Texture; readonly depth: Texture; readonly occlusion: Texture; readonly mirror: Texture; readonly smear: Texture }) {
  const color = texture(sources.color);
  const depth = texture(sources.depth);
  const occlusion = texture(sources.occlusion);
  const mirror = texture(sources.mirror);
  const smear = texture(sources.smear);
  const size = uniform(new Vector2(1, 1));
  const texel = uniform(new Vector2(1, 1));
  const projection = uniform(new Matrix4());
  const projectionInverse = uniform(new Matrix4());
  const viewInverse = uniform(new Matrix4());
  const pixelsPerUnit = uniform(1);
  const near = uniform(0.1);
  const bevelled = uniform(1);

  const depthAt = (at: Vec2): Float => depth.load(ivec2(at.mul(size).clamp(vec2(0), size.sub(1)))).x;
  const isSky = (at: Vec2): Bool => depthAt(at).greaterThanEqual(1);
  const viewAt = Fn(([at]: [Vec2]) => getViewPosition(at, depthAt(at), projectionInverse), { at: 'vec2', return: 'vec3' });
  const normalAt = Fn(([at, centre]: [Vec2, Vec3]) => {
    const left = viewAt(at.sub(vec2(texel.x, 0))).toVar();
    const right = viewAt(at.add(vec2(texel.x, 0))).toVar();
    const below = viewAt(at.add(vec2(0, texel.y))).toVar();
    const above = viewAt(at.sub(vec2(0, texel.y))).toVar();
    const across = left.z.sub(centre.z).abs().lessThan(right.z.sub(centre.z).abs()).select(centre.sub(left), right.sub(centre));
    const up = below.z.sub(centre.z).abs().lessThan(above.z.sub(centre.z).abs()).select(centre.sub(below), above.sub(centre));
    return across.cross(up).normalize();
  }, { at: 'vec2', centre: 'vec3', return: 'vec3' });
  const bayer = Fn(([pixel]: [Vec2]) => {
    const cell = ivec2(pixel).toVar();
    const index = cell.x.bitAnd(3).add(cell.y.bitAnd(3).mul(4)).toVar();
    const rank = float(0).toVar();
    BAYER.forEach((value, at) => {
      If(index.equal(int(at)), () => {
        rank.assign(value);
      });
    });
    return rank.add(0.5).div(16);
  }, { pixel: 'vec2', return: 'float' });
  const mirrorShare = (mask: Float): Float => mask.lessThan(0).select(mask.negate().min(1), mask.oneMinus().clamp());
  const worldAt = (view: Vec3): Vec3 => viewInverse.mul(vec4(view, 1)).xyz;
  const turnedToView = Fn(([direction]: [Vec3]) => vec3(direction.dot(viewInverse.mul(vec4(1, 0, 0, 0)).xyz), direction.dot(viewInverse.mul(vec4(0, 1, 0, 0)).xyz), direction.dot(viewInverse.mul(vec4(0, 0, 1, 0)).xyz)), { direction: 'vec3', return: 'vec3' });
  const here = uv();

  const occluded = Fn(() => {
    const open = float(1).toVar();
    If(isSky(here).not(), () => {
      const centre = viewAt(here).toVar();
      const normal = normalAt(here, centre).toVar();
      const distance = centre.z.negate().toVar();
      const reach = pixelsPerUnit.mul(OCCLUSION_RADIUS).div(distance.max(1e-3)).clamp(OCCLUSION_MIN_PIXELS, OCCLUSION_MAX_PIXELS).toVar();
      const pixel = vec2(screenCoordinate.x, size.y.sub(screenCoordinate.y)).toVar();
      const spin = bayer(pixel).mul(Math.PI * 2).toVar();
      const stride = bayer(pixel.yx.add(2)).toVar();
      const sum = float(0).toVar();
      each(OCCLUSION_SAMPLES, 'tap', (tap) => {
        const along = float(tap).add(stride).div(OCCLUSION_SAMPLES).toVar();
        const angle = spin.add(float(tap).mul(GOLDEN_TURN)).toVar();
        const offset = vec2(angle.cos(), angle.sin().negate()).mul(along.mul(along)).mul(reach);
        const toward = viewAt(here.add(offset.mul(texel))).sub(centre).toVar();
        const span = toward.dot(toward).toVar();
        const rise = toward.dot(normal).mul(span.add(1e-6).inverseSqrt());
        sum.addAssign(rise.sub(OCCLUSION_BIAS).max(0).mul(span.div(OCCLUSION_RADIUS * OCCLUSION_RADIUS).smoothstep(0.25, 1).oneMinus()));
      });
      const fade = distance.smoothstep(OCCLUSION_FADE.from, OCCLUSION_FADE.to).oneMinus();
      open.assign(sum.div(OCCLUSION_SAMPLES).mul(OCCLUSION_STRENGTH * 2).min(1).mul(fade).oneMinus());
    });
    return vec4(open, 0, 0, 1);
  });

  const mirrorHit = Fn(([centre, normal, footprint, range, most]: [Vec3, Vec3, Float, Float, Float]) => {
    const found = vec4(0).toVar();
    const ray = centre.normalize().reflect(normal).toVar();
    const origin = centre.add(ray.mul(footprint).mul(MIRROR_START_PIXELS)).toVar();
    const reach = ray.z.greaterThan(0).select(range.min(origin.z.negate().sub(near.mul(1.05)).div(ray.z.max(1e-6))), range).toVar();
    If(reach.greaterThan(0), () => {
      const end = origin.add(ray.mul(reach)).toVar();
      const scaleFrom = float(1).div(projection.mul(vec4(origin, 1)).w).toVar();
      const scaleTo = float(1).div(projection.mul(vec4(end, 1)).w).toVar();
      const screenFrom = getScreenPosition(origin, projection).toVar();
      const screenTo = getScreenPosition(end, projection).toVar();
      const limit = most.div(screenTo.sub(screenFrom).div(texel).length().max(1)).min(1).toVar();
      const depthFrom = origin.z.mul(scaleFrom).toVar();
      const depthTo = end.z.mul(scaleTo).toVar();
      const rayDepthAt = (along: Float): Float => mix(depthFrom, depthTo, along).div(mix(scaleFrom, scaleTo, along));
      const last = float(0).toVar();
      const lastZ = origin.z.toVar();
      each(MIRROR_STEPS, 'march', (march) => {
        const along = limit.mul(float(march).add(1)).div(MIRROR_STEPS).toVar();
        const at = mix(screenFrom, screenTo, along).toVar();
        If(min(at.x, at.y).lessThan(0).or(max(at.x, at.y).greaterThan(1)), () => {
          Break();
        });
        const rayZ = rayDepthAt(along).toVar();
        const sceneZ = viewAt(at).z.toVar();
        const thickness = rayZ.sub(lastZ).abs().mul(2).max(MIRROR_THICKNESS);
        If(rayZ.lessThan(sceneZ).and(rayZ.greaterThan(sceneZ.sub(thickness))), () => {
          const before = last.toVar();
          const after = along.toVar();
          for (let halving = 0; halving < MIRROR_REFINE; halving++) {
            const middle = before.add(after).mul(0.5).toVar();
            If(rayDepthAt(middle).lessThan(viewAt(mix(screenFrom, screenTo, middle)).z), () => {
              after.assign(middle);
            }).Else(() => {
              before.assign(middle);
            });
          }
          const hit = mix(screenFrom, screenTo, after).toVar();
          If(normalAt(hit, viewAt(hit)).dot(ray).lessThanEqual(MIRROR_BACKFACE), () => {
            const edge = hit.x.min(hit.x.oneMinus()).min(hit.y.min(hit.y.oneMinus())).smoothstep(0, MIRROR_EDGE);
            const fade = after.mul(reach).div(range).smoothstep(MIRROR_FAR_FADE, 1).oneMinus();
            found.assign(vec4(hit, edge.mul(fade), 1));
          });
          Break();
        });
        last.assign(along);
        lastZ.assign(rayZ);
      });
    });
    return found;
  }, { centre: 'vec3', normal: 'vec3', footprint: 'float', range: 'float', most: 'float', return: 'vec4' });

  const longWaves = waterWaves(0, LONG_WAVES);
  const shortWaves = waterWaves(LONG_WAVES, WAVE_COUNT);

  const mirrored = Fn(() => {
    const seen = vec4(0).toVar();
    const mask = taken(color, here).a.toVar();
    const share = mirrorShare(mask).toVar();
    If(isSky(here).not().and(share.greaterThan(MIRROR_MINIMUM)), () => {
      const centre = viewAt(here).toVar();
      const footprint = centre.z.negate().div(pixelsPerUnit).toVar();
      const normal = normalAt(here, centre).toVar();
      const range = mix(float(MIRROR_DRY_REACH), MIRROR_REACH, share.smoothstep(MIRROR_WET.from, MIRROR_WET.to)).toVar();
      const most = float(MIRROR_MAX_PIXELS).toVar();
      If(mask.lessThan(0), () => {
        const slope = longWaves(worldAt(centre).xz, field.time, footprint).xy.toVar();
        normal.assign(turnedToView(vec3(slope.x.negate(), 1, slope.y.negate()).normalize()));
        range.assign(WATER_REACH);
        most.assign(WATER_MAX_PIXELS);
      });
      const hit = mirrorHit(centre, normal, footprint, range, most).toVar();
      If(hit.w.greaterThan(0), () => {
        const blur = texel.mul(hit.xy.sub(here).div(texel).length().mul(MIRROR_BLUR).clamp(MIRROR_BLUR_MIN_PIXELS, MIRROR_BLUR_MAX_PIXELS)).toVar();
        const sum = taken(color, hit.xy).rgb.mul(2).toVar();
        for (const [x, y] of [[1, 1], [-1, -1], [1, -1], [-1, 1]] as const) sum.addAssign(taken(color, hit.xy.add(blur.mul(vec2(x, y)))).rgb);
        const light = sum.div(6).toVar();
        If(isBroken(light).not(), () => {
          seen.assign(vec4(light.min(MIRROR_BRIGHTEST).mul(hit.z), hit.z));
        });
      });
    });
    return seen;
  });

  const softened = (source: TextureNode, along: readonly [number, number]) => Fn(() => {
    const reach = pixelsPerUnit.mul(MIRROR_SMEAR).div(viewAt(here).z.negate().max(1e-3)).clamp(MIRROR_SMEAR_PIXELS.from, MIRROR_SMEAR_PIXELS.to).toVar();
    const sum = vec4(0).toVar();
    let total = 0;
    for (let tap = -SOFTEN_TAPS; tap <= SOFTEN_TAPS; tap++) {
      const at = tap / SOFTEN_TAPS;
      const share = Math.exp(-3 * at * at);
      total += share;
      sum.addAssign(taken(source, here.add(vec2(...along).mul(texel).mul(reach).mul(at))).mul(share));
    }
    return sum.div(total);
  });

  const edgeLift = (along: Vec2, centre: Vec3, normal: Vec3, span: Float, exposed: Float): Float => {
    const lifted = float(0).toVar();
    const close = here.add(along).toVar();
    const far = close.add(along).toVar();
    If(isSky(close).or(isSky(far)), () => {
      exposed.assign(0);
    }).Else(() => {
      const beside = viewAt(close).toVar();
      const lift = beside.sub(centre).dot(normal).div(span).toVar();
      const further = viewAt(far).sub(centre).dot(normal).div(span.mul(2)).toVar();
      const height = lift.abs().toVar();
      exposed.mulAssign(height.max(further.abs()).smoothstep(EXPOSED.from, EXPOSED.to).oneMinus());
      If(height.greaterThanEqual(BEVEL_NOTICE).and(lift.mul(further).greaterThan(0)), () => {
        const turn = normal.dot(normalAt(close, beside)).oneMinus().smoothstep(BEVEL_TURN.from, BEVEL_TURN.to);
        lifted.assign(lift.sign().mul(height.min(further.abs())).mul(turn).mul(height.smoothstep(RIDGE_SILHOUETTE.from, RIDGE_SILHOUETTE.to).oneMinus()));
      });
    });
    return lifted;
  };

  const composite = Fn(() => {
    const base = healedAt(color, here, texel).toVar();
    const result = vec4(base.rgb, 1).toVar();
    If(isSky(here).not(), () => {
      const centre = viewAt(here).toVar();
      const distance = centre.z.negate().toVar();
      const [total, weight] = [float(0).toVar(), float(0).toVar()];
      for (let y = -2; y < 2; y++) {
        for (let x = -2; x < 2; x++) {
          const at = here.add(texel.mul(vec2(x + 0.5, y + 0.5))).toVar();
          const tap = viewAt(at).z.sub(centre.z).abs().div(distance.max(1e-3)).div(-BLUR_DEPTH_TOLERANCE).exp().toVar();
          total.addAssign(taken(occlusion, at).r.mul(tap));
          weight.addAssign(tap);
        }
      }
      const shadeHere = weight.greaterThan(0).select(total.div(weight.max(1e-6)), float(1)).toVar();
      const normal = normalAt(here, centre).toVar();
      const footprint = distance.div(pixelsPerUnit).toVar();
      const cellPixels = float(CELL).div(footprint).toVar();
      const bevel = cellPixels.mul(BEVEL_SHARE).clamp(1, BEVEL_MAX_PIXELS).toVar();
      const reach = texel.mul(bevel).toVar();
      const exposed = float(1).toVar();
      const curvature = float(0).toVar();
      for (const along of [vec2(reach.x, 0), vec2(0, reach.y)]) {
        const ahead = edgeLift(along, centre, normal, footprint.mul(bevel), exposed);
        const behind = edgeLift(along.negate(), centre, normal, footprint.mul(bevel), exposed);
        curvature.addAssign(ahead.mul(behind).lessThanEqual(0).select(ahead.add(behind), float(0)));
      }
      curvature.mulAssign(exposed);
      const crisp = cellPixels.smoothstep(RIDGE_PIXELS.from, RIDGE_PIXELS.to).mul(base.a.smoothstep(ACTOR_SHARE.from, ACTOR_SHARE.to).oneMinus()).mul(bevelled).toVar();
      const ridge = curvature.mul(-0.5).clamp().mul(crisp);
      const valley = curvature.mul(0.5).clamp().mul(crisp);
      const lit = base.r.max(base.g).max(base.b).smoothstep(GLOW_FROM, GLOW_TO).oneMinus();
      const shade = shadeHere.mul(ridge.mul(RIDGE_GAIN).add(1)).mul(valley.mul(VALLEY_GAIN).oneMinus());
      const shaded = base.rgb.mul(mix(float(1), shade, lit)).toVar();
      const share = mirrorShare(base.a).toVar();
      If(share.greaterThan(MIRROR_MINIMUM), () => {
        const water = base.a.lessThan(0).toVar();
        const facing = centre.normalize().negate().dot(normal).clamp().oneMinus().toVar();
        const response = facing.pow(5).mul(1 - MIRROR_RESPONSE).add(MIRROR_RESPONSE).toVar();
        const pooled = field.wetness.greaterThan(0).select(share.smoothstep(POOLED.from, POOLED.to), float(0)).toVar();
        const seen = vec4(0).toVar();
        If(water.or(pooled.greaterThan(0)), () => {
          const at = worldAt(centre).xz.toVar();
          const slope = rainSlope(at, field.wetness.min(1), footprint.mul(1.4)).mul(water.select(float(1), pooled)).toVar();
          If(water, () => {
            slope.addAssign(shortWaves(at, field.time, footprint.mul(RIPPLE_CALM)).xy);
          });
          const moved = turnedToView(vec3(slope.x, 0, slope.y)).mul(water.select(float(RIPPLE_REACH.water), float(RIPPLE_REACH.puddle))).toVar();
          const shift = vec2(moved.x, moved.y.negate()).div(footprint).mul(texel).toVar();
          shift.mulAssign(float(RIPPLE_SHIFT).div(shift.length().max(1e-5)).min(1));
          for (const [along, weight] of RIPPLE_TAPS) seen.addAssign(taken(mirror, here.add(shift.mul(along))).mul(weight));
        }).Else(() => {
          seen.assign(taken(mirror, here));
        });
        If(water, () => {
          response.assign(facing.pow(WATER_RESPONSE.power).mul(1 - WATER_RESPONSE.least).add(WATER_RESPONSE.least));
          shaded.mulAssign(seen.a.mul(share).mul(response).mul(WATER_COVER).oneMinus());
        });
        shaded.addAssign(seen.rgb.mul(share).mul(response));
      });
      result.assign(vec4(isBroken(shaded).select(base.rgb, shaded), 1));
    });
    return result;
  });

  return {
    uniforms: { size, texel, projection, projectionInverse, viewInverse, pixelsPerUnit, near, bevelled },
    passes: { occlusion: occluded(), mirror: mirrored(), smearAcross: softened(mirror, [1, 0])(), smearDown: softened(smear, [0, 1])(), composite: composite() },
  };
}

const liveOf = (look: FrameLook, name: keyof FrameLook): Float => uniform(0).onRenderUpdate(() => Number(look[name]));

export function createBrightPass(texel: Vec2) {
  return ({ input }: { readonly input: TextureNode }): Vec4 => Fn(() => {
    const brightAt = (x: number, y: number): Vec3 => {
      const color = taken(input, uv().add(texel.mul(vec2(x, y)))).rgb.toVar();
      const kept = vec3(0).toVar();
      If(isBroken(color).not(), () => {
        const peak = color.r.max(color.g).max(color.b).toVar();
        const soft = peak.sub(BLOOM_THRESHOLD).add(BLOOM_KNEE).clamp(0, 2 * BLOOM_KNEE).toVar();
        const excess = soft.mul(soft).div(4 * BLOOM_KNEE + 1e-5).max(peak.sub(BLOOM_THRESHOLD)).min(BLOOM_PEAK);
        kept.assign(color.mul(excess.div(peak.max(1e-4))));
      });
      return kept;
    };
    return vec4(brightAt(-1, -1).add(brightAt(1, -1)).add(brightAt(-1, 1)).add(brightAt(1, 1)).mul(0.25), 1);
  })() as unknown as Vec4;
}

export function gradedNode(source: Texture, glow: Vec4 | null, texel: Vec2, look: FrameLook): Vec4 {
  return Fn(() => {
    const base = healedAt(texture(source), uv(), texel).rgb.toVar();
    if (glow) base.addAssign(glow.rgb);
    const peak = base.r.max(base.g).max(base.b).toVar();
    const cored = mix(base, vec3(peak), peak.smoothstep(HOT_FROM, HOT_TO).mul(liveOf(look, 'hotCore')));
    const mapped = acesFilmicToneMapping(cored, liveOf(look, 'exposure')) as unknown as Vec3;
    return vec4(sRGBTransferOETF(mapped) as unknown as Vec3, 1);
  })() as unknown as Vec4;
}

const grainHash = Fn(([at]: [Vec2]) => at.dot(vec2(12.9898, 78.233)).sin().mul(43758.5453).fract(), { at: 'vec2', return: 'float' });

export function finishedNode(source: Texture, texel: Vec2, look: FrameLook): Vec4 {
  const shown = texture(source);
  const colorAt = (at: Vec2): Vec3 => taken(shown, at).rgb;
  const lumaAt = (at: Vec2): Float => colorAt(at).dot(vec3(0.299, 0.587, 0.114));
  const endOf = (from: Vec2, along: Vec2, level: Float, slope: Float): Vec2 => {
    const end = vec2(0).toVar();
    for (const span of EDGE_SPANS) {
      If(end.y.abs().lessThan(slope), () => {
        const gone = end.x.add(span).toVar();
        end.assign(vec2(gone, lumaAt(from.add(along.mul(gone))).sub(level)));
      });
    }
    return end;
  };
  const smoothed = (at: Vec2, color: Vec3): void => {
    const [right, up] = [vec2(texel.x, 0), vec2(0, texel.y.negate())];
    const middle = lumaAt(at).toVar();
    const beside = (step: Vec2): Float => lumaAt(at.add(step)).toVar();
    const [north, south, east, west] = [beside(up), beside(up.negate()), beside(right), beside(right.negate())];
    const high = middle.max(north.max(south)).max(east.max(west)).toVar();
    const contrast = high.sub(middle.min(north.min(south)).min(east.min(west))).toVar();
    If(contrast.greaterThanEqual(high.mul(EDGE_CONTRAST).max(EDGE_FLOOR)), () => {
      const [northEast, northWest, southEast, southWest] = [beside(up.add(right)), beside(up.sub(right)), beside(right.sub(up)), beside(up.add(right).negate())];
      const bend = (one: Float, other: Float, centre: Float): Float => one.add(other).sub(centre.mul(2)).abs();
      const lying = bend(north, south, middle).mul(2).add(bend(northEast, southEast, east)).add(bend(northWest, southWest, west));
      const standing = bend(east, west, middle).mul(2).add(bend(northEast, northWest, north)).add(bend(southEast, southWest, south));
      const isLying = lying.greaterThanEqual(standing).toVar();
      const ahead = isLying.select(north, east).toVar();
      const behind = isLying.select(south, west).toVar();
      const rise = ahead.sub(middle).abs().max(behind.sub(middle).abs()).toVar();
      const turned = behind.sub(middle).abs().greaterThan(ahead.sub(middle).abs()).toVar();
      const across = isLying.select(up, right).mul(turned.select(float(-1), float(1))).toVar();
      const along = isLying.select(right, up).toVar();
      const level = middle.add(turned.select(behind, ahead)).mul(0.5).toVar();
      const from = at.add(across.mul(0.5)).toVar();
      const one = endOf(from, along, level, rise.mul(0.25));
      const other = endOf(from, along.negate(), level, rise.mul(0.25));
      const near = one.x.lessThan(other.x).select(one, other).toVar();
      const shift = near.y.mul(middle.sub(level)).greaterThanEqual(0).select(float(0), float(0.5).sub(near.x.div(one.x.add(other.x)))).toVar();
      const around = north.add(south).add(east).add(west).mul(2).add(northEast).add(northWest).add(southEast).add(southWest).div(12);
      const detail = around.sub(middle).abs().div(contrast).smoothstep(0, 1).toVar();
      shift.assign(shift.max(detail.mul(detail).mul(EDGE_DETAIL)));
      color.assign(colorAt(at.add(across.mul(shift))));
    });
  };
  return Fn(() => {
    const at = uv();
    const color = colorAt(at).toVar();
    const around = colorAt(at.add(vec2(texel.x, 0))).add(colorAt(at.sub(vec2(texel.x, 0)))).add(colorAt(at.add(vec2(0, texel.y)))).add(colorAt(at.sub(vec2(0, texel.y))));
    color.assign(color.add(color.mul(4).sub(around).mul(liveOf(look, 'sharpen'))).max(0));
    If(liveOf(look, 'smoothing').greaterThan(0), () => smoothed(at, color));
    const level = color.dot(vec3(0.2126, 0.7152, 0.0722)).toVar();
    const graded = mix(vec3(level), color, liveOf(look, 'saturation')).toVar();
    graded.assign(mix(graded, graded.mul(graded).mul(graded.mul(-2).add(3)), liveOf(look, 'curve')));
    graded.addAssign(vec3(-0.012, 0.004, 0.014).mul(level.smoothstep(0, 0.45).oneMinus()));
    graded.addAssign(vec3(0.012, -0.004, 0.01).mul(level.smoothstep(0.55, 1)));
    graded.addAssign(liveOf(look, 'toe').mul(level.smoothstep(0, 0.5).oneMinus()));
    color.assign(mix(color, graded, liveOf(look, 'grade')));
    const off = at.sub(0.5).toVar();
    color.mulAssign(off.dot(off).mul(2).smoothstep(0.35, 0.95).mul(liveOf(look, 'vignette')).oneMinus());
    const moment = fract(liveOf(look, 'time')).toVar();
    const grain = grainHash(screenCoordinate.add(moment.mul(61))).add(grainHash(screenCoordinate.mul(1.7).add(moment.mul(37).add(19)))).sub(1);
    return vec4(color.add(grain.mul(mix(float(0.5), 1, liveOf(look, 'grain'))).div(255)), 1);
  })() as unknown as Vec4;
}
