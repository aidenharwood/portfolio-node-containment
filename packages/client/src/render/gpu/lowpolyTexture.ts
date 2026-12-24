import { attribute, dFdx, dFdy, diffuseColor, float, Fn, If, int, texture, vec2, vec3, vec4 } from 'three/tsl';
import { RELIEF_FADE, RELIEF_SPREAD, RELIEF_TEXELS, SPLAT_HEIGHT, SPLAT_SOFTNESS, type TextureLibrary } from '../../lowpoly/materials.ts';
import { TEXTURE_SIZE } from '../../lowpoly/textureIds.ts';
import { field, ownVec4 } from './fieldNodes.ts';
import { specOf, type FieldSpec } from './materialSpecs.ts';
import type { Float, Vec2, Vec3, Vec4 } from './nodes.ts';
import { tintSurface } from './surfaceDetail.ts';

const FAINT = 1e-3;
const CHANNELS = ['x', 'y', 'z', 'w'] as const;

type Sampler = (layer: Float, uv: Vec2, dx: Vec2, dy: Vec2) => Vec4;
type Slope = (layer: Float, uv: Vec2, dx: Vec2, dy: Vec2) => Vec2;

interface LibraryNodes {
  readonly sample: Sampler;
  readonly slope: Slope;
}

const LIBRARIES = new WeakMap<TextureLibrary, LibraryNodes>();

function createLibraryNodes({ texture: images, scroll }: TextureLibrary): LibraryNodes {
  const source = texture(images);
  const driftOf = Fn(([layer]: [Float]) => {
    const drift = vec2(0).toVar();
    for (const [index, [u, v]] of scroll) {
      If(layer.sub(index).abs().lessThan(0.5), () => {
        drift.assign(vec2(u, v).mul(field.time));
      });
    }
    return drift;
  }, { layer: 'float', return: 'vec2' });
  const sample = Fn(([layer, uv, dx, dy]: [Float, Vec2, Vec2, Vec2]) => {
    const texel = vec4(1, 1, 1, 0.5).toVar();
    If(layer.greaterThanEqual(0), () => {
      texel.assign(source.sample(uv.add(driftOf(layer))).depth(int(layer)).grad(dx, dy));
    });
    return texel;
  }, { layer: 'float', uv: 'vec2', dx: 'vec2', dy: 'vec2', return: 'vec4' });
  const heightAt = (layer: Float, uv: Vec2, level: Float): Float => source.sample(uv).depth(int(layer)).level(level).a;
  const slope = Fn(([layer, uv, dx, dy]: [Float, Vec2, Vec2, Vec2]) => {
    const rise = vec2(0).toVar();
    If(field.hd.greaterThan(0).and(layer.greaterThanEqual(0)), () => {
      const texels = vec2(dx.length(), dy.length()).mul(TEXTURE_SIZE).toVar();
      const shown = texels.x.max(texels.y).smoothstep(RELIEF_FADE.from, RELIEF_FADE.to).oneMinus().toVar();
      If(shown.greaterThan(0), () => {
        const spread = vec2(RELIEF_TEXELS).div(texels.max(vec2(1e-3))).max(vec2(RELIEF_SPREAD)).toVar();
        const across = dx.mul(spread.x).toVar();
        const up = dy.mul(spread.y).toVar();
        const level = texels.x.mul(spread.x).max(texels.y.mul(spread.y)).log2().max(0).toVar();
        const at = uv.add(driftOf(layer)).toVar();
        rise.assign(vec2(heightAt(layer, at.add(across), level).sub(heightAt(layer, at.sub(across), level)), heightAt(layer, at.add(up), level).sub(heightAt(layer, at.sub(up), level))).mul(shown.mul(0.5)).div(spread));
      });
    });
    return rise;
  }, { layer: 'float', uv: 'vec2', dx: 'vec2', dy: 'vec2', return: 'vec2' });
  return { sample, slope };
}

function nodesOf(library: TextureLibrary): LibraryNodes {
  const known = LIBRARIES.get(library);
  if (known) return known;
  const made = createLibraryNodes(library);
  LIBRARIES.set(library, made);
  return made;
}

const groundOf = (part: 'layers' | 'repeats'): Vec4 => ownVec4((material) => (specOf(material) as FieldSpec).ground![part]);

export function paintTexture(library: TextureLibrary, splat: boolean): Vec2 {
  const { sample, slope } = nodesOf(library);
  const texel = attribute<'vec3'>('lowpolyTexel', 'vec3');
  const uv = texel.xy.toVar();
  const dx = dFdx(uv).toVar();
  const dy = dFdy(uv).toVar();
  const layer = texel.z.add(0.5).floor().toVar();
  const rise = vec2(0).toVar();
  If(layer.greaterThanEqual(0), () => {
    tintSurface(sample(layer, uv, dx, dy).rgb);
    rise.assign(slope(layer, uv, dx, dy));
  });
  if (!splat) return rise;
  const weightsHere = attribute<'vec4'>('lowpolyWeights', 'vec4').toVar();
  const layers = groundOf('layers');
  const repeats = groundOf('repeats');
  If(layer.lessThan(-1.5), () => {
    const weights = weightsHere.div(weightsHere.dot(vec4(1)).max(1e-4)).toVar();
    const peak = float(-1).toVar();
    const slots = CHANNELS.map((channel) => {
      const weight = weights[channel];
      const color = vec3(0).toVar();
      const height = vec3(0).toVar();
      If(weight.greaterThanEqual(FAINT), () => {
        const own = layers[channel];
        const [at, across, up] = [uv.mul(repeats[channel]), dx.mul(repeats[channel]), dy.mul(repeats[channel])];
        const here = sample(own, at, across, up).toVar();
        color.assign(here.rgb);
        height.assign(vec3(here.a, slope(own, at, across, up)));
        peak.assign(peak.max(weight.add(here.a.mul(SPLAT_HEIGHT))));
      });
      return { weight, color, height };
    });
    const mixed: { color: Vec3; height: Vec3; total: Float } = { color: vec3(0), height: vec3(0), total: float(0) };
    for (const { weight, color, height } of slots) {
      const share = weight.greaterThanEqual(FAINT).select(weight.add(height.x.mul(SPLAT_HEIGHT)).sub(peak).add(SPLAT_SOFTNESS).max(0), float(0)).toVar();
      mixed.color = mixed.color.add(color.mul(share));
      mixed.height = mixed.height.add(height.mul(share));
      mixed.total = mixed.total.add(share);
    }
    const total = mixed.total.max(1e-4).toVar();
    tintSurface(mixed.color.div(total));
    rise.assign(mixed.height.yz.div(total));
  });
  return rise;
}
