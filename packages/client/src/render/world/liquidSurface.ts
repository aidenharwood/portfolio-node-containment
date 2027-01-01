import { BufferGeometry, Color, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, OneFactor, ShaderMaterial, ZeroFactor } from 'three';
import type { TileKindId, TileLayout, TileRect } from '@containment/shared';
import { describe } from '../gpu/materialSpecs.ts';
import { AIR_PARS, airUniforms } from '../sky/air.ts';
import { fieldWaterUniforms, receiveFieldLights } from '../surface/fieldLights.ts';
import { WATER_MIRROR } from '../surface/hdSurface.ts';
import { WATER_WAVES, WAVE_COUNT } from '../surface/waterWaves.ts';
import { pointOf, SLOPED, surfaceOf } from './ground.ts';
import { STEP_HEIGHT } from './worldScale.ts';
import { measure } from '../../lowpoly/measure.ts';

export const SHORE_REACH = 8;
const DEEP_AT = 5;
export const OPEN_WATER_REACH = 160;
const LAP_DEPTH = 0.2;
const MIRROR_ORDER = 1.5;
const CORNER_TILES = [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const;
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;
const QUARTERS = [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const;

const VERTEX_DECLARATIONS = `
  attribute float depth;
  uniform float time;
  varying vec2 vWorld;
  varying float vDepth;
`;

const HEAVE = 'transformed.y += sin(position.x * 2.3 + time * 1.4) * 0.006 + cos(position.z * 2.9 + time * 1.1) * 0.006;';

const VERTEX_DISPLACEMENT = `
  #include <begin_vertex>
  vWorld = position.xz;
  vDepth = depth;
  ${HEAVE}
`;

const FACET = 0.62;
const SWELL = 0.034;
const FACET_TAPS = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125]] as const;

const FRAGMENT_DECLARATIONS = `
  uniform float time;
  uniform vec3 deepColor;
  uniform vec3 shallowColor;
  uniform vec3 glowColor;
  uniform vec3 foamColor;
  uniform float bodyGlow;
  uniform float crestGlow;
  varying vec2 vWorld;
  varying float vDepth;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  float swell(vec2 corner) {
    float seed = hash(corner);
    return sin(time * (0.55 + seed * 0.8) + seed * 40.0);
  }

  vec3 facetAt(vec2 p) {
    vec2 skewed = vec2(p.x + p.y * 0.5, p.y) / ${FACET.toFixed(2)};
    vec2 cell = floor(skewed);
    vec2 inside = fract(skewed);
    float upper = step(1.0, inside.x + inside.y);
    float east = swell(cell + vec2(1.0, 0.0));
    float north = swell(cell + vec2(0.0, 1.0));
    float last = swell(cell + vec2(upper));
    vec2 rise = mix(vec2(east - last, north - last), vec2(last - north, last - east), upper);
    return vec3(vec2(rise.x, rise.x * 0.5 + rise.y) * ${(SWELL / FACET).toFixed(4)}, (east + north + last) / 3.0);
  }

  vec3 facetsAt(vec2 p, vec2 across, vec2 up) {
    return (${FACET_TAPS.map(([x, y]) => `facetAt(p + across * ${x.toFixed(3)} + up * ${y.toFixed(3)})`).join(' + ')}) / ${FACET_TAPS.length.toFixed(1)};
  }

  ${WATER_WAVES}

  float ring(float edge, float at, float reach) {
    return 1.0 - smoothstep(reach, reach + 0.025, abs(edge - at));
  }
`;

const MIST_VEIL = 0.3;
const HD_WATER = { murk: 0.85, shallow: 0.7, deep: 0.8, clear: 0.42, bankCalm: 0.6, roughness: 0.2, sky: { least: 0.04, most: 0.8, gain: 1.7, near: 14, far: 56 }, glint: 1.1 } as const;

const FRAGMENT_ROUGHNESS = `
  #include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, ${HD_WATER.roughness.toFixed(2)}, fieldHd);
`;

const FRAGMENT_SURFACE = `
  #include <color_fragment>
  vec2 worldAcross = dFdx(vWorld);
  vec2 worldUp = dFdy(vWorld);
  float footprint = max(length(worldAcross), length(worldUp));
  float deepness = smoothstep(0.0, DEEP_AT, vDepth);
  vec3 facet = vec3(0.0);
  vec3 waves = vec3(0.0);
  vec3 body = vec3(0.0);
  float foam = 0.0;
  if (fieldHd > 0.0) {
    waves = waterWaves(vWorld, fieldTime, footprint, 0, ${WAVE_COUNT});
    waves.xy *= mix(${HD_WATER.bankCalm.toFixed(2)}, 1.0, smoothstep(0.0, 2.5, vDepth));
    float murk = 1.0 - exp(-vDepth * ${HD_WATER.murk.toFixed(2)});
    float silt = noise(vWorld * 0.21 + fieldTime * 0.015) * 0.65 + noise(vWorld * 0.63 - fieldTime * 0.02) * 0.35;
    body = mix(shallowColor * ${HD_WATER.shallow.toFixed(2)}, deepColor * ${HD_WATER.deep.toFixed(2)}, murk) * (0.7 + 0.6 * silt) * (1.0 + waves.z * 0.45);
    vec2 drift = vWorld + waves.xy * 1.4 + vec2(fieldTime * 0.03, -fieldTime * 0.02);
    float strands = 1.0 - abs(noise(drift * 3.1) + noise(drift * 7.3 + 5.0) * 0.5 - 0.75) * 2.2;
    float lap = 0.32 + 0.16 * sin(fieldTime * 0.7 + noise(vWorld * 0.4) * 9.0);
    foam = smoothstep(0.72, 1.0, strands) * (1.0 - smoothstep(lap * 0.4, lap * 2.2, vDepth)) * 0.6 + (1.0 - smoothstep(0.0, 0.045, vDepth * (0.6 + noise(vWorld * 4.0)))) * 0.45;
    foam *= 1.0 - smoothstep(0.05, 0.25, footprint);
    diffuseColor.rgb = mix(body, foamColor * 0.6, foam * 0.4);
    diffuseColor.a = clamp(mix(${HD_WATER.clear.toFixed(2)}, 0.97, murk) + foam * 0.3, 0.0, 1.0);
  } else {
    facet = facetsAt(vWorld, worldAcross, worldUp) * (1.0 - smoothstep(0.25, 0.9, footprint / ${FACET.toFixed(2)}));
    float edge = vDepth * (0.75 + 0.5 * noise(vWorld * 1.3 + 17.0));
    float wash = 0.5 + 0.5 * sin(time * 0.8 + noise(vWorld * 0.35) * 9.0);
    foam = max(ring(edge, 0.0, 0.055), ring(edge, 0.16 + 0.1 * wash, 0.018) * (1.0 - 0.7 * wash)) * (1.0 - smoothstep(0.05, 0.2, footprint));
    body = mix(shallowColor, deepColor, deepness) * (1.0 + dot(facet.xy, vec2(2.1, 1.3)) + facet.z * 0.12);
    diffuseColor.rgb = mix(body, foamColor, foam * 0.6);
    diffuseColor.a = clamp(mix(0.72, 0.9, deepness) + foam * 0.2, 0.0, 1.0);
  }
`;

const FRAGMENT_NORMAL = `
  #include <normal_fragment_begin>
  normal = normalize(normal + (viewMatrix * vec4(-facet.x - waves.x, 0.0, -facet.y - waves.y, 0.0)).xyz);
  if (fieldWetness > 0.0) normal = normalize(normal + fieldRainTilt(vWorld, min(fieldWetness, 1.0), footprint));
`;

const FRAGMENT_SPECULAR_CLAMP = `
  #include <lights_fragment_end>
  reflectedLight.indirectSpecular = vec3(0.0);
  reflectedLight.directSpecular = min(reflectedLight.directSpecular * mix(0.45, 0.3, fieldHd), vec3(mix(0.5, ${HD_WATER.glint.toFixed(2)}, fieldHd)));
`;

const FRAGMENT_GLOW = `
  #include <emissivemap_fragment>
  if (fieldHd > 0.0) {
    vec2 veined = vWorld * 1.3 + waves.xy * 2.0;
    float vein = 1.0 - abs(noise(veined + fieldTime * 0.13) + noise(veined * 2.3 - fieldTime * 0.1) * 0.5 - 0.75) * 1.9;
    totalEmissiveRadiance += glowColor * pow(max(vein, 0.0), 7.0) * crestGlow * 0.7 + foamColor * foam * 0.05 + body * bodyGlow;
  } else {
    totalEmissiveRadiance += glowColor * smoothstep(0.52, 0.6, facet.z) * crestGlow + foamColor * foam * 0.12 + body * bodyGlow;
  }
`;

const FRAGMENT_HORIZON = `
  #ifdef USE_FOG
  float grazing = 1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
  if (fieldHd > 0.0) outgoingLight = mix(outgoingLight, fogColor * mix(${HD_WATER.sky.gain.toFixed(2)}, 1.0, smoothstep(${HD_WATER.sky.near.toFixed(1)}, ${HD_WATER.sky.far.toFixed(1)}, length(vViewPosition))), ${HD_WATER.sky.least.toFixed(2)} + ${HD_WATER.sky.most.toFixed(2)} * pow(grazing, 3.0));
  else outgoingLight = mix(outgoingLight, fogColor, 0.04 + 0.46 * pow(grazing, 3.0));
  #endif
  #include <opaque_fragment>
`;

export interface LiquidPalette {
  readonly deep: number;
  readonly shallow: number;
  readonly glow: number;
  readonly foam: number;
  readonly level: number;
  readonly body: number;
  readonly crests: number;
}

export const COOLANT_PALETTE: LiquidPalette = { deep: 0x041f2a, shallow: 0x13607a, glow: 0x3fa8c0, foam: 0xa8e8f0, level: -0.07, body: 0.9, crests: 0.3 };

export const WATER_PALETTE: LiquidPalette = { deep: 0x1e3a48, shallow: 0x3a6070, glow: 0x3a7080, foam: 0x8aa6aa, level: -0.105, body: 0.3, crests: 0.12 };
export const STILLWATER_WATER: LiquidPalette = { deep: 0x060a1e, shallow: 0x0d2c4a, glow: 0x0a5f86, foam: 0x3a9db6, level: -0.105, body: 0.1, crests: 0.09 };

export function shoreDepths(isOpen: (x: number, y: number) => boolean, region: TileRect, reach = SHORE_REACH): Float32Array {
  const margin = Math.ceil(reach) + 1;
  const width = region.width + margin * 2;
  const height = region.height + margin * 2;
  const field = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) field[y * width + x] = isOpen(region.x - margin + x, region.y - margin + y) ? reach + 0.5 : 0;
  }
  const relax = (at: number, from: number, step: number): void => {
    field[at] = Math.min(field[at] as number, (field[from] as number) + step);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (x > 0) relax(at, at - 1, 1);
      if (y === 0) continue;
      relax(at, at - width, 1);
      if (x > 0) relax(at, at - width - 1, Math.SQRT2);
      if (x < width - 1) relax(at, at - width + 1, Math.SQRT2);
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const at = y * width + x;
      if (x < width - 1) relax(at, at + 1, 1);
      if (y === height - 1) continue;
      relax(at, at + width, 1);
      if (x < width - 1) relax(at, at + width + 1, Math.SQRT2);
      if (x > 0) relax(at, at + width - 1, Math.SQRT2);
    }
  }
  const corners = new Float32Array((region.width + 1) * (region.height + 1));
  for (let cy = 0; cy <= region.height; cy++) {
    for (let cx = 0; cx <= region.width; cx++) {
      const below = (cy + margin) * width + cx + margin;
      const above = below - width;
      const around = (field[above - 1] as number) + (field[above] as number) + (field[below - 1] as number) + (field[below] as number);
      corners[cy * (region.width + 1) + cx] = Math.min(reach, Math.max(0, around / 4 - 0.5));
    }
  }
  return corners;
}

export function liquidMaterial(palette: LiquidPalette = COOLANT_PALETTE, time = { value: 0 }): MeshStandardMaterial {
  const material = receiveFieldLights(new MeshStandardMaterial({ roughness: 0.4, metalness: 0, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true }), 0, 'mirror');
  const fieldCompile = material.onBeforeCompile.bind(material);
  const fieldKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    fieldCompile(shader, renderer);
    shader.uniforms.time = time;
    shader.uniforms.deepColor = { value: new Color(palette.deep) };
    shader.uniforms.shallowColor = { value: new Color(palette.shallow) };
    shader.uniforms.glowColor = { value: new Color(palette.glow) };
    shader.uniforms.foamColor = { value: new Color(palette.foam) };
    shader.uniforms.bodyGlow = { value: palette.body };
    shader.uniforms.crestGlow = { value: palette.crests };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
${VERTEX_DECLARATIONS}`).replace('#include <begin_vertex>', VERTEX_DISPLACEMENT);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${FRAGMENT_DECLARATIONS}`)
      .replace('#include <color_fragment>', FRAGMENT_SURFACE.replaceAll('DEEP_AT', DEEP_AT.toFixed(1)))
      .replace('#include <normal_fragment_begin>', FRAGMENT_NORMAL)
      .replace('#include <roughnessmap_fragment>', FRAGMENT_ROUGHNESS)
      .replace('#include <emissivemap_fragment>', FRAGMENT_GLOW)
      .replace('#include <lights_fragment_end>', FRAGMENT_SPECULAR_CLAMP)
      .replace('#include <opaque_fragment>', FRAGMENT_HORIZON);
  };
  material.customProgramCacheKey = () => `${fieldKey()}:liquid-depth-rings-waves-facets`;
  return describe(material, { kind: 'liquid', palette, time });
}

export function liquidMirrorMaterial(time = { value: 0 }): ShaderMaterial {
  const mark = new ShaderMaterial({
    uniforms: { ...fieldWaterUniforms, ...airUniforms, time },
    vertexShader: `uniform float time;
uniform float fieldMirrorMask;
varying float vAway;
void main() {
  vec3 transformed = position;
  ${HEAVE}
  vec4 view = modelViewMatrix * vec4( transformed, 1.0 );
  vAway = - view.z;
  gl_Position = fieldMirrorMask > 0.0 ? projectionMatrix * view : vec4( 2.0, 2.0, 2.0, 1.0 );
}`,
    fragmentShader: `uniform float fieldGroundFog;
varying float vAway;
${AIR_PARS}
void main() {
  vec2 air = airAmounts( vAway );
  gl_FragColor = vec4( 0.0, 0.0, 0.0, - ${WATER_MIRROR.toFixed(2)} * ( 1.0 - air.x ) * ( 1.0 - air.y ) * ( 1.0 - min( fieldGroundFog * ${MIST_VEIL.toFixed(2)}, 0.5 ) ) );
}`,
    transparent: true,
    depthWrite: true,
    side: DoubleSide,
    forceSinglePass: true,
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: OneFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: ZeroFactor,
  });
  return describe(mark, { kind: 'liquidMark' });
}

const TIDE = { value: 0 };
const MIRROR: { material: ShaderMaterial | null } = { material: null };
const LIQUIDS = new Map<LiquidPalette, MeshStandardMaterial>();

function sharedLiquid(palette: LiquidPalette): MeshStandardMaterial {
  const known = LIQUIDS.get(palette);
  if (known) return known;
  const material = liquidMaterial(palette, TIDE);
  LIQUIDS.set(palette, material);
  return material;
}

export class LiquidSurface {
  readonly mesh: Mesh;
  private readonly mirror: Mesh;

  private constructor(mesh: Mesh, mirror: Mesh) {
    this.mesh = mesh;
    this.mirror = mirror;
  }

  static build(layout: TileLayout, kind: string, bounds: TileRect, palette: LiquidPalette = COOLANT_PALETTE, openSea = false): LiquidSurface | null {
    const rim = DEEP_AT + 1;
    const west = openSea && bounds.x === 0 ? rim : 0;
    const north = openSea && bounds.y === 0 ? rim : 0;
    const east = openSea && bounds.x + bounds.width === layout.width ? rim : 0;
    const south = openSea && bounds.y + bounds.height === layout.height ? rim : 0;
    const region = {
      x: bounds.x-west, y: bounds.y-north,
      width: bounds.width+west+east, height: bounds.height+north+south,
    };
    const outer = (point: number, size: number) => {
      if (!openSea) return point;
      if (point === -rim) return -OPEN_WATER_REACH;
      return point === size+rim ? size+OPEN_WATER_REACH : point;
    };
    const offshore = (x: number, y: number) => openSea && (x < 0 || y < 0 || x >= layout.width || y >= layout.height);
    const positions: number[] = [];
    const depths: number[] = [];
    const indices: number[] = [];
    const isLiquid = (x: number, y: number) => offshore(x,y) || layout.tileAt({ x, y }) === kind;
    const beyondShore = (x: number, y: number): boolean => {
      if (offshore(x,y)) return true;
      const tile: TileKindId = layout.tileAt({ x, y });
      return tile === kind || tile === 'void';
    };
    const shore = shoreDepths(beyondShore, region);
    const depthAt = (x: number, y: number): number => shore[(y - region.y) * (region.width + 1) + x - region.x] as number;
    const laps = (x: number, y: number, step: number): boolean => CORNER_TILES.some(([dx, dy]) => SLOPED.has(layout.tileAt({ x: x + dx, y: y + dy })) && layout.heightAt({ x: x + dx, y: y + dy }) === step);
    for (let y = region.y; y < region.y + region.height; y++) {
      for (let x = region.x; x < region.x + region.width; x++) {
        if (!isLiquid(x, y)) continue;
        const base = positions.length / 3;
        const surfaceY = palette.level + (offshore(x,y) ? 0 : layout.heightAt({ x, y }) * STEP_HEIGHT);
        const corners: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const [u, v] of corners) {
          positions.push(outer(x+u, layout.width)-0.5, surfaceY, outer(y+v, layout.height)-0.5);
          const depth = depthAt(x + u, y + v);
          depths.push(depth < LAP_DEPTH && !offshore(x, y) && laps(x + u, y + v, layout.heightAt({ x, y })) ? LAP_DEPTH : depth);
        }
        indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
      }
    }
    for (let y = bounds.y; y < bounds.y + bounds.height; y++) {
      for (let x = bounds.x; x < bounds.x + bounds.width; x++) {
        if (!SLOPED.has(layout.tileAt({ x, y }))) continue;
        const step = layout.heightAt({ x, y });
        const wets = (tx: number, ty: number): boolean => isLiquid(tx, ty) && !offshore(tx, ty) && layout.heightAt({ x: tx, y: ty }) === step;
        if (!AROUND.some(([dx, dy]) => wets(x + dx, y + dy))) continue;
        const ground = surfaceOf(layout, x, y);
        if (!ground) continue;
        const surfaceY = palette.level + step * STEP_HEIGHT;
        const wet = (dx: number, dy: number): boolean => {
          for (let ny = Math.min(0, dy); ny <= Math.max(0, dy); ny++) for (let nx = Math.min(0, dx); nx <= Math.max(0, dx); nx++) if (wets(x + nx, y + ny)) return true;
          return false;
        };
        for (const [ox, oy] of QUARTERS) {
          const points = [[ox, oy], [ox + 1, oy], [ox + 1, oy + 1], [ox, oy + 1]] as const;
          const soaked = points.map(([dx, dy]) => wet(dx, dy));
          if (!soaked.some((value, index) => value && (ground[pointOf(...(points[index] as readonly [number, number]))] as number) < surfaceY)) continue;
          if (points.some(([dx, dy], index) => !soaked[index] && (ground[pointOf(dx, dy)] as number) < surfaceY)) continue;
          const base = positions.length / 3;
          points.forEach(([dx, dy], index) => {
            positions.push(x + dx / 2, surfaceY, y + dy / 2);
            depths.push(soaked[index] ? LAP_DEPTH : 0);
          });
          indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
        }
      }
    }
    if (indices.length === 0) return null;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('depth', new Float32BufferAttribute(depths, 1));
    geometry.setAttribute('normal', new Float32BufferAttribute(positions.map((_value, index) => (index % 3 === 1 ? 1 : 0)), 3));
    geometry.setIndex(indices);
    measure(geometry);
    const material = sharedLiquid(palette);
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = 1;
    mesh.name = 'liquid';
    const mirror = new Mesh(geometry, (MIRROR.material ??= liquidMirrorMaterial(TIDE)));
    mirror.renderOrder = MIRROR_ORDER;
    mirror.name = 'liquid-mirror';
    mesh.add(mirror);
    return new LiquidSurface(mesh, mirror);
  }

  update(time: number): void {
    TIDE.value = time;
    this.mirror.visible = fieldWaterUniforms.fieldHd.value > 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

export { DEEP_AT, FACET, FACET_TAPS, HD_WATER, MIST_VEIL, SWELL };
