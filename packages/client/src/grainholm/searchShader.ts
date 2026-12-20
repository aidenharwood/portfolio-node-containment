import { MASK_BITS, MATERIAL_SHIFT, RELATIVE, RELATIVE_UNIT } from './voxelDag.ts';
import { MATERIALS } from './shapes.ts';
import { GROUND_COLOURS } from './terrainCaps.ts';

const SAND = GROUND_COLOURS.sand.map((channel) => (channel / 255).toFixed(4)).join(', ');

export const VERTEX_SOURCE = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

export interface SearchLimits {
  readonly maxDepth: number;
  readonly primarySteps: number;
  readonly shadowSteps: number;
}

export function fragmentSource(limits: SearchLimits): string {
  return `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;

#define MAX_DEPTH ${limits.maxDepth}
#define PRIMARY_STEPS ${limits.primarySteps}
#define SHADOW_STEPS ${limits.shadowSteps}
#define MASK_BITS ${MASK_BITS}u
#define RELATIVE_FLAG ${RELATIVE}u
#define MATERIAL_SHIFT ${MATERIAL_SHIFT}u
#define RELATIVE_SCALE ${(1 / RELATIVE_UNIT).toFixed(8)}
#define MATERIAL_GRASS ${MATERIALS.grass}u
#define MATERIAL_MEADOW ${MATERIALS.meadow}u
#define MATERIAL_LEAF ${MATERIALS.leaf}u
#define MATERIAL_PETAL ${MATERIALS.petal}u
#define MATERIAL_MOSS ${MATERIALS.moss}u
#define SEABED_ALBEDO vec3(${SAND})

uniform usampler2D uNodes;
uniform uint uWidthBits;
uniform uint uRoot;
uniform float uRootSize;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uTanHalfFov;
uniform vec2 uResolution;
uniform float uLodScale;
uniform vec3 uSun;
uniform float uTime;
uniform float uWater;
uniform float uSeaFloor;
uniform int uShadows;

out vec4 outColour;

uvec4 fetchTexel(uint index) {
  uint widthMask = (1u << uWidthBits) - 1u;
  return texelFetch(uNodes, ivec2(int(index & widthMask), int(index >> uWidthBits)), 0);
}

uint popcount8(uint bits) {
  uint v = bits - ((bits >> 1u) & 0x55u);
  v = (v & 0x33u) + ((v >> 2u) & 0x33u);
  return (v + (v >> 4u)) & 0x0fu;
}

uint childOf(uvec4 head, uint octant) {
  uint rank = popcount8((head.x & MASK_BITS) & ((1u << octant) - 1u));
  uvec4 block = fetchTexel(head.w + (rank >> 2u));
  uint lane = rank & 3u;
  return lane == 0u ? block.x : lane == 1u ? block.y : lane == 2u ? block.z : block.w;
}

vec3 colourOf(uint word) {
  return vec3(float(word & 255u), float((word >> 8u) & 255u), float((word >> 16u) & 255u));
}

vec3 normalOf(uint word) {
  vec2 f = vec2(float(word & 65535u), float(word >> 16u)) / 65535.0 * 2.0 - 1.0;
  vec3 n = vec3(f, 1.0 - abs(f.x) - abs(f.y));
  float fold = max(-n.z, 0.0);
  n.x += n.x >= 0.0 ? -fold : fold;
  n.y += n.y >= 0.0 ? -fold : fold;
  return normalize(n);
}

struct Hit {
  float distance;
  vec3 position;
  float cell;
  uvec4 head;
  uvec4 tint;
};

bool search(vec3 origin, vec3 direction, float maxDistance, float lodPerDistance, int maxSteps, out Hit hit) {
  vec3 dir = vec3(
    abs(direction.x) < 1e-7 ? (direction.x < 0.0 ? -1e-7 : 1e-7) : direction.x,
    abs(direction.y) < 1e-7 ? (direction.y < 0.0 ? -1e-7 : 1e-7) : direction.y,
    abs(direction.z) < 1e-7 ? (direction.z < 0.0 ? -1e-7 : 1e-7) : direction.z);
  vec3 inverse = 1.0 / dir;
  vec3 t0 = (vec3(0.0) - origin) * inverse;
  vec3 t1 = (vec3(uRootSize) - origin) * inverse;
  vec3 near = min(t0, t1);
  vec3 far = max(t0, t1);
  float enter = max(max(near.x, near.y), max(near.z, 0.0));
  float exit = min(min(min(far.x, far.y), far.z), maxDistance);
  hit.distance = 0.0;
  hit.position = vec3(0.0);
  hit.cell = 0.0;
  hit.head = uvec4(0u);
  hit.tint = uvec4(0u);
  if (enter >= exit) return false;
  float nudge = uRootSize * exp2(-float(MAX_DEPTH)) * 0.25;
  float t = enter;
  vec3 p = clamp(origin + dir * t, vec3(0.0), vec3(uRootSize - nudge));
  uint stack[MAX_DEPTH + 1];
  stack[0] = uRoot;
  int depth = 0;
  float size = uRootSize;
  vec3 cellMin = vec3(0.0);
  uvec4 tint = uvec4(0u);
  for (int iteration = 0; iteration < maxSteps; iteration++) {
    uvec4 head = fetchTexel(stack[depth]);
    vec3 emptyMin = vec3(0.0);
    float emptySize = 0.0;
    for (int level = 0; level <= MAX_DEPTH; level++) {
      if ((head.x & RELATIVE_FLAG) == 0u) tint = head;
      uint mask = head.x & MASK_BITS;
      if (mask == 0u || depth >= MAX_DEPTH || size < t * lodPerDistance) {
        hit.distance = t;
        hit.position = p;
        hit.cell = size;
        hit.head = head;
        hit.tint = tint;
        return true;
      }
      float halfSize = size * 0.5;
      uvec3 side = uvec3(greaterThanEqual(p, cellMin + halfSize));
      uint octant = side.x | (side.y << 1u) | (side.z << 2u);
      vec3 childMin = cellMin + vec3(side) * halfSize;
      if ((mask & (1u << octant)) == 0u) {
        emptyMin = childMin;
        emptySize = halfSize;
        break;
      }
      uint child = childOf(head, octant);
      depth++;
      stack[depth] = child;
      size = halfSize;
      cellMin = childMin;
      head = fetchTexel(child);
    }
    vec3 wall = emptyMin + step(0.0, dir) * emptySize;
    vec3 across = (wall - origin) * inverse;
    float leave = min(min(across.x, across.y), across.z);
    t = max(t, leave);
    if (t >= exit) return false;
    p = origin + dir * t;
    if (across.x == leave) p.x = wall.x + (dir.x > 0.0 ? nudge : -nudge);
    if (across.y == leave) p.y = wall.y + (dir.y > 0.0 ? nudge : -nudge);
    if (across.z == leave) p.z = wall.z + (dir.z > 0.0 ? nudge : -nudge);
    if (any(lessThan(p, vec3(0.0))) || any(greaterThanEqual(p, vec3(uRootSize)))) return false;
    for (int up = 0; up < MAX_DEPTH; up++) {
      if (depth == 0 || (all(greaterThanEqual(p, cellMin)) && all(lessThan(p, cellMin + size)))) break;
      depth--;
      size *= 2.0;
      cellMin = floor(cellMin / size) * size;
    }
  }
  return false;
}

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float valueNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x), mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x), mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

vec3 toLinear(vec3 srgb) {
  return pow(max(srgb, vec3(0.0)), vec3(2.2));
}

vec3 skyColour(vec3 d) {
  float lift = max(d.y, 0.0);
  vec3 horizon = vec3(0.62, 0.74, 0.86);
  vec3 zenith = vec3(0.16, 0.34, 0.68);
  vec3 colour = mix(horizon, zenith, pow(lift, 0.5));
  colour = mix(colour, vec3(0.42, 0.5, 0.56), smoothstep(0.0, -0.3, d.y));
  float sun = max(dot(d, uSun), 0.0);
  colour += vec3(1.0, 0.82, 0.55) * (pow(sun, 1200.0) * 40.0 + pow(sun, 40.0) * 0.35 + pow(sun, 6.0) * 0.12);
  if (d.y > 0.0) {
    vec2 drift = d.xz / (d.y + 0.08) * 1.6 + vec2(uTime * 0.012, uTime * 0.004);
    float cloud = valueNoise(vec3(drift, 1.0)) * 0.6 + valueNoise(vec3(drift * 2.7, 4.0)) * 0.3 + valueNoise(vec3(drift * 6.1, 7.0)) * 0.1;
    float cover = smoothstep(0.52, 0.78, cloud) * smoothstep(0.0, 0.18, d.y);
    colour = mix(colour, vec3(1.02, 0.98, 0.94) + vec3(0.3, 0.2, 0.1) * pow(sun, 8.0), cover * 0.75);
  }
  return colour;
}

vec3 airColour(vec3 d) {
  return skyColour(vec3(d.x, max(d.y, 0.02) * 0.4, d.z));
}

bool isFoliage(uint material) {
  return material == MATERIAL_LEAF || material == MATERIAL_GRASS || material == MATERIAL_MEADOW || material == MATERIAL_PETAL || material == MATERIAL_MOSS;
}

vec3 shadeHit(Hit hit, vec3 direction, float lodPerDistance) {
  bool relative = (hit.head.x & RELATIVE_FLAG) != 0u;
  vec3 tintColour = colourOf(hit.tint.y) / 255.0;
  vec3 ownColour = colourOf(hit.head.y) / 255.0;
  vec3 albedo = relative ? tintColour * ownColour * (255.0 * RELATIVE_SCALE) : ownColour;
  vec3 tintNormal = normalOf(hit.tint.z);
  vec3 normal = relative ? normalize(tintNormal + 0.75 * normalOf(hit.head.z)) : normalOf(hit.head.z);
  float occlusion = float(hit.head.y >> 24u) / 255.0;
  if (relative) occlusion *= float(hit.tint.y >> 24u) / 255.0;
  uint material = hit.tint.x >> MATERIAL_SHIFT;
  albedo *= 0.86 + 0.28 * valueNoise(hit.position * 0.09);
  albedo = toLinear(albedo);
  if (dot(normal, direction) > 0.0) normal = normalize(normal - direction * dot(normal, direction) * 1.2);
  float facing = dot(normal, uSun);
  float light = 1.0;
  if (uShadows == 1 && facing > 0.0) {
    Hit blocker;
    vec3 start = hit.position + normal * hit.cell * 1.5 + uSun * hit.cell;
    if (search(start, uSun, 400.0, lodPerDistance * 3.0, SHADOW_STEPS, blocker)) light = 0.0;
  }
  vec3 sunLight = vec3(1.0, 0.9, 0.76) * 2.6;
  vec3 skyLight = mix(vec3(0.32, 0.28, 0.22), vec3(0.46, 0.6, 0.86), normal.y * 0.5 + 0.5);
  vec3 colour = albedo * (sunLight * max(facing, 0.0) * light + skyLight * (0.35 + 0.65 * occlusion));
  if (isFoliage(material)) colour += albedo * sunLight * 0.35 * max(-facing, 0.0) * light;
  return colour;
}

vec3 seabed() {
  vec3 albedo = toLinear(SEABED_ALBEDO * 0.9);
  return albedo * (vec3(1.0, 0.9, 0.76) * 2.6 * max(uSun.y, 0.0) + vec3(0.46, 0.6, 0.86));
}

vec3 waterNormal(vec2 p) {
  float t = uTime;
  float dx = 0.0;
  float dz = 0.0;
  dx += cos(p.x * 0.9 + t * 1.1) * 0.05 + cos(p.x * 2.3 - p.y * 1.1 + t * 1.7) * 0.03;
  dz += cos(p.y * 0.8 - t * 0.9) * 0.05 + cos(p.y * 2.1 + p.x * 1.3 + t * 1.5) * 0.03;
  float ripple = valueNoise(vec3(p * 1.7, t * 0.6)) - 0.5;
  return normalize(vec3(dx + ripple * 0.06, 1.0, dz - ripple * 0.06));
}

vec3 toneMap(vec3 x) {
  x *= 0.75;
  vec3 mapped = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  return pow(mapped, vec3(1.0 / 2.2));
}

void main() {
  vec2 ndc = (gl_FragCoord.xy / uResolution) * 2.0 - 1.0;
  float aspect = uResolution.x / uResolution.y;
  vec3 direction = normalize(uForward + uRight * ndc.x * uTanHalfFov * aspect + uUp * ndc.y * uTanHalfFov);
  float lodPerDistance = 2.0 * uTanHalfFov / uResolution.y * uLodScale;
  Hit hit;
  bool found = search(uEye, direction, 3000.0, lodPerDistance, PRIMARY_STEPS, hit);
  vec3 colour = found ? shadeHit(hit, direction, lodPerDistance) : toLinear(skyColour(direction));
  float distance = found ? hit.distance : 1e5;
  bool underwater = uEye.y < uWater;
  float waterDistance = (uWater - uEye.y) / direction.y;
  if (!underwater && direction.y < 0.0 && waterDistance < distance) {
    vec3 surface = uEye + direction * waterDistance;
    vec3 normal = waterNormal(surface.xz);
    float cosine = max(dot(-direction, normal), 0.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - cosine, 5.0);
    vec3 reflected = toLinear(skyColour(reflect(direction, normal)));
    float floorDistance = (uSeaFloor - uEye.y) / direction.y;
    float depth = (found ? distance : floorDistance) - waterDistance;
    vec3 absorbed = exp(-depth * vec3(0.42, 0.19, 0.14));
    vec3 deep = toLinear(vec3(0.05, 0.22, 0.3));
    vec3 below = (found ? colour : seabed()) * absorbed + deep * (1.0 - absorbed);
    float glint = pow(max(dot(reflect(direction, normal), uSun), 0.0), 400.0) * 8.0;
    colour = mix(below, reflected, fresnel) + vec3(1.0, 0.9, 0.7) * glint;
    distance = waterDistance;
    found = true;
  }
  if (underwater) {
    float murk = 1.0 - exp(-distance * 0.09);
    colour = mix(colour, toLinear(vec3(0.04, 0.2, 0.26)), murk);
  } else if (found) {
    float haze = 1.0 - exp(-distance * 0.0022);
    colour = mix(colour, toLinear(airColour(direction)), haze);
  }
  outColour = vec4(toneMap(colour), 1.0);
}
`;
}
