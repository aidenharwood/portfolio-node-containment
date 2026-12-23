import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three';
import type { TileKindId, TileLayout, TileRect } from '@containment/shared';
import { receiveFieldLights } from '../surface/fieldLights.ts';
import { pointOf, SLOPED, surfaceOf } from './ground.ts';
import { STEP_HEIGHT } from './worldScale.ts';

export const SHORE_REACH = 8;
const DEEP_AT = 5;
export const OPEN_WATER_REACH = 160;
const LAP_DEPTH = 0.2;
const CORNER_TILES = [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const;
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;
const QUARTERS = [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const;

const VERTEX_DECLARATIONS = `
  attribute float depth;
  uniform float time;
  varying vec2 vWorld;
  varying float vDepth;
`;

const VERTEX_DISPLACEMENT = `
  #include <begin_vertex>
  vWorld = position.xz;
  vDepth = depth;
  transformed.y += sin(position.x * 2.3 + time * 1.4) * 0.006 + cos(position.z * 2.9 + time * 1.1) * 0.006;
`;

const FACET = 0.62;
const SWELL = 0.034;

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

  float ring(float edge, float at, float reach) {
    return 1.0 - smoothstep(reach, reach + 0.025, abs(edge - at));
  }
`;

const FRAGMENT_SURFACE = `
  #include <color_fragment>
  float footprint = max(length(dFdx(vWorld)), length(dFdy(vWorld)));
  vec3 facet = facetAt(vWorld) * (1.0 - smoothstep(0.25, 0.9, footprint / ${FACET.toFixed(2)}));
  float deepness = smoothstep(0.0, DEEP_AT, vDepth);
  float edge = vDepth * (0.75 + 0.5 * noise(vWorld * 1.3 + 17.0));
  float wash = 0.5 + 0.5 * sin(time * 0.8 + noise(vWorld * 0.35) * 9.0);
  float foam = max(ring(edge, 0.0, 0.055), ring(edge, 0.16 + 0.1 * wash, 0.018) * (1.0 - 0.7 * wash)) * (1.0 - smoothstep(0.05, 0.2, footprint));
  vec3 body = mix(shallowColor, deepColor, deepness) * (1.0 + dot(facet.xy, vec2(2.1, 1.3)) + facet.z * 0.12);
  diffuseColor.rgb = mix(body, foamColor, foam * 0.6);
  diffuseColor.a = clamp(mix(0.72, 0.9, deepness) + foam * 0.2, 0.0, 1.0);
`;

const FRAGMENT_NORMAL = `
  #include <normal_fragment_begin>
  normal = normalize(normal + (viewMatrix * vec4(-facet.x, 0.0, -facet.y, 0.0)).xyz);
  if (fieldWetness > 0.0) normal = normalize(normal + fieldRainTilt(vWorld, min(fieldWetness, 1.0), footprint));
`;

const FRAGMENT_SPECULAR_CLAMP = `
  #include <lights_fragment_end>
  reflectedLight.directSpecular = min(reflectedLight.directSpecular * 0.45, vec3(0.5));
`;

const FRAGMENT_GLOW = `
  #include <emissivemap_fragment>
  totalEmissiveRadiance += glowColor * smoothstep(0.52, 0.6, facet.z) * crestGlow + foamColor * foam * 0.12 + body * bodyGlow;
`;

const FRAGMENT_HORIZON = `
  #ifdef USE_FOG
  float horizon = 0.04 + 0.46 * pow(1.0 - clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), 3.0);
  outgoingLight = mix(outgoingLight, fogColor, horizon);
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
      .replace('#include <emissivemap_fragment>', FRAGMENT_GLOW)
      .replace('#include <lights_fragment_end>', FRAGMENT_SPECULAR_CLAMP)
      .replace('#include <opaque_fragment>', FRAGMENT_HORIZON);
  };
  material.customProgramCacheKey = () => `${fieldKey()}:liquid-depth-rings`;
  return material;
}

export class LiquidSurface {
  readonly mesh: Mesh;
  private readonly material: MeshStandardMaterial;
  private readonly time: { value: number };

  private constructor(mesh: Mesh, material: MeshStandardMaterial, time: { value: number }) {
    this.mesh = mesh;
    this.material = material;
    this.time = time;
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
    geometry.computeBoundingSphere();
    const time = { value: 0 };
    const material = liquidMaterial(palette, time);
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = 1;
    mesh.name = 'liquid';
    return new LiquidSurface(mesh, material, time);
  }

  update(time: number): void {
    this.time.value = time;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
