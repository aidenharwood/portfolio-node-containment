import type { Material, Matrix3, PointsMaterial } from 'three';
import { NodeMaterial } from 'three/webgpu';
import {
  atan, attribute, cameraProjectionMatrix, cameraViewMatrix, cross, Discard, exp, float, Fn, If, instanceIndex, materialReference, mix, modelViewMatrix, modelWorldMatrix, normalLocal, positionGeometry, positionLocal, select, transformNormalToView, vec2, vec3, vec4,
} from 'three/tsl';
import { FLOOR_FADE, SMOKE_CATCH, SPRITE_SHAPE } from '../effects/spriteBatch.ts';
import { ACES_SCALE, DISPLAY_CEILING, INPUT_INVERSE, OUTPUT_INVERSE } from '../sky/toneCurve.ts';
import { SUN, SUN_FLAT } from '../sky/skyDome.ts';
import { WATER_MIRROR } from '../surface/hdSurface.ts';
import { MIST_VEIL } from '../world/liquidSurface.ts';
import { LAMP_CATCH, RING_CATCH, SPLASH_DROPLETS } from '../world/weatherLayer.ts';
import { field, givenColor, givenFloat, givenVec2, givenVec3, glowAt, ownFloat } from './fieldNodes.ts';
import { adopt, alwaysFresh } from './fieldMaterials.ts';
import { airAmounts, hash2, noise2 } from './noise.ts';
import { each, type Float, type Vec2, type Vec3, type Vec4 } from './nodes.ts';

const OFFSTAGE = vec4(2, 2, 2, 1);

const spread = <T>(node: unknown): T => (node as { toVarying(): T }).toVarying();

function drawn(material: Material, vertexNode: Vec4, fragmentNode: Vec4): NodeMaterial {
  const node = adopt(new NodeMaterial(), material);
  node.fog = false;
  node.vertexNode = vertexNode;
  node.fragmentNode = fragmentNode;
  return alwaysFresh(node);
}

export function liquidMarkMaterial(material: Material): NodeMaterial {
  const time = givenFloat('time');
  const heave = positionGeometry.x.mul(2.3).add(time.mul(1.4)).sin().add(positionGeometry.z.mul(2.9).add(time.mul(1.1)).cos()).mul(0.006);
  const view = modelViewMatrix.mul(vec4(positionGeometry.add(vec3(0, heave, 0)), 1));
  const amounts = airAmounts(spread<Float>(view.z.negate())).toVar();
  const kept = amounts.x.oneMinus().mul(amounts.y.oneMinus()).mul(field.groundFog.mul(MIST_VEIL).min(0.5).oneMinus()).mul(-WATER_MIRROR);
  return drawn(material, select(field.mirrorMask.greaterThan(0), cameraProjectionMatrix.mul(view), OFFSTAGE), vec4(vec3(0), kept));
}

export function beamMaterial(material: Material): NodeMaterial {
  const view = modelViewMatrix.mul(vec4(positionGeometry, 1));
  const normal = spread<Vec3>(transformNormalToView(normalLocal)).normalize();
  const eye = spread<Vec3>(view.xyz.negate().normalize()).normalize();
  const depth = spread<Float>(positionGeometry.y.negate()).clamp().toVar();
  const fall = depth.mul(0.6).oneMinus().mul(depth.smoothstep(0.45, 1).oneMinus());
  return drawn(material, cameraProjectionMatrix.mul(view), vec4(givenColor('beamColor'), givenFloat('beamOpacity').mul(normal.dot(eye).pow2()).mul(fall)));
}

const throughMatrix = ({ elements }: Matrix3, color: Vec3): Vec3 =>
  vec3(elements[0]!, elements[1]!, elements[2]!).mul(color.x).add(vec3(elements[3]!, elements[4]!, elements[5]!).mul(color.y)).add(vec3(elements[6]!, elements[7]!, elements[8]!).mul(color.z));

const sceneOfDisplay = Fn(([display, exposure]: [Vec3, Float]) => {
  const c = display.clamp().toVar();
  const channel = (value: Float): Float => value.greaterThanEqual(0.04045).select(value.add(0.055).div(1.055).pow(2.4), value.div(12.92));
  const y = throughMatrix(OUTPUT_INVERSE, vec3(channel(c.x), channel(c.y), channel(c.z))).clamp(0, DISPLAY_CEILING).toVar();
  const a = y.mul(0.983729).sub(1).toVar();
  const b = y.mul(0.432951).sub(0.0245786).toVar();
  const k = y.mul(0.238081).add(0.000090537);
  const v = b.negate().sub(b.mul(b).sub(a.mul(k).mul(4)).sqrt()).div(a.mul(2));
  return throughMatrix(INPUT_INVERSE, v).max(0).mul(float(ACES_SCALE).div(exposure));
}, { display: 'vec3', exposure: 'float', return: 'vec3' });

function breachLight(direction: Vec3, color: Vec3, night: Float, time: Float): void {
  const axis = vec3(-0.42008, 0.10978, -0.90083);
  const east = vec3(0.90631, 0, -0.42262);
  If(night.greaterThan(0).and(direction.dot(axis).greaterThanEqual(0.991)), () => {
    const p = vec2(direction.dot(east), direction.dot(cross(east, axis))).toVar();
    const radius = p.length().toVar();
    const angle = atan(p.y, p.x.add(1e-6)).toVar();
    const gap = hash2(vec2(angle.add(3.14159).mul(24).floor(), 13));
    const offset = radius.sub(0.043).sub(angle.mul(3).add(time.mul(0.35)).sin().mul(0.001)).abs().toVar();
    const glow = offset.mul(-68).exp().mul(0.32).add(offset.mul(-350).exp().mul(0.48));
    const core = offset.smoothstep(0.0005, 0.0018).oneMinus().mul(gap.greaterThanEqual(0.14).select(float(1), float(0)));
    const horizon = color.mul(mix(float(0.28), 1, radius.smoothstep(0.013, 0.05)));
    const flare = vec3(1, 0.055, 0.59).mul(glow).add(vec3(0.66, 0.49, 0.54).mul(core));
    const debris = hash2(p.mul(340).floor()).greaterThanEqual(0.905).select(float(1), float(0)).mul(offset.smoothstep(0.004, 0.023).oneMinus());
    color.assign(mix(color, horizon.add(flare).mul(debris.mul(0.9).oneMinus()), night));
  });
}

export function skyMaterial(material: Material): NodeMaterial {
  const clip = cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(positionGeometry, 0)).xyz, 1));
  const outside = Fn(() => {
    const [horizon, zenith, time, shape] = [givenColor('skyHorizon'), givenColor('skyZenith'), givenFloat('skyTime'), givenVec2('skyShape')];
    const direction = spread<Vec3>(positionGeometry).normalize().toVar();
    const rise = direction.y.clamp().toVar();
    const elevation = rise.asin().toVar();
    const color = mix(horizon, zenith, elevation.negate().div(shape.x).exp().oneMinus()).toVar();
    const facing = direction.dot(vec3(SUN.x, SUN.y, SUN.z)).max(0).toVar();
    const bearing = direction.xz.add(1e-5).normalize().dot(vec2(SUN_FLAT.x, SUN_FLAT.y)).max(0);
    color.addAssign(givenColor('skySun').mul(facing.pow(12).mul(0.6).add(bearing.pow(3).mul(elevation.div(-0.15).exp()).mul(0.25)).add(facing.smoothstep(0.99945, 0.9997).mul(2))));
    breachLight(direction, color, givenFloat('skyNight'), time);
    const plane = direction.xz.div(rise.add(0.1)).toVar();
    const drift = vec2(0.004, 0.0025).mul(time).toVar();
    const billow = noise2(plane.mul(0.9).add(drift)).mul(0.65).add(noise2(plane.mul(2.3).sub(drift.mul(1.7))).mul(0.35)).toVar();
    const cover = billow.smoothstep(0.5, 0.78).mul(direction.y.smoothstep(-0.01, 0.025)).mul(elevation.smoothstep(0.12, 0.3).oneMinus()).mul(shape.y);
    const cloud = mix(mix(givenColor('skyCloudShade'), givenColor('skyCloudLit'), billow.smoothstep(0.55, 0.85)), horizon, elevation.smoothstep(0, 0.06).oneMinus());
    color.assign(mix(color, cloud, cover.mul(0.85)));
    return vec4(sceneOfDisplay(color, givenFloat('skyExposure')), 1);
  });
  return drawn(material, clip.xyww, outside());
}

const cameraTurn = (direction: Vec3): Vec3 => cameraViewMatrix.mul(vec4(direction, 0)).xyz;

export function spriteMaterial(material: Material): NodeMaterial {
  const at = attribute<'vec3'>('spriteAt', 'vec3');
  const axis = attribute<'vec3'>('spriteAxis', 'vec3');
  const look = attribute<'vec4'>('spriteLook', 'vec4');
  const colour = attribute<'vec4'>('spriteColour', 'vec4');
  const size = look.x;
  const shape = look.y.add(0.5).floor();
  const is = (name: keyof typeof SPRITE_SHAPE, value: Float) => value.sub(SPRITE_SHAPE[name]).abs().lessThan(0.5);
  const offset = Fn(() => {
    const moved = vec3(0).toVar();
    If(is('wave', shape), () => {
      const facing = axis.dot(axis).greaterThan(1e-8).select(axis.add(vec3(0, 1e-9, 0)).normalize(), vec3(0, 1, 0)).toVar();
      const across = facing.y.abs().greaterThan(0.9).select(vec3(1, 0, 0), vec3(0, 1, 0)).cross(facing).normalize().toVar();
      moved.assign(cameraTurn(across.mul(positionGeometry.x).add(facing.cross(across).mul(positionGeometry.y)).mul(size)));
    }).Else(() => {
      const turned = cameraTurn(axis).toVar();
      const reach = turned.xy.length().toVar();
      const along = reach.greaterThan(1e-4).select(turned.xy.div(reach.max(1e-4)), vec2(look.z.cos(), look.z.sin())).toVar();
      const flat = along.mul(positionGeometry.x).mul(size.add(reach)).add(vec2(along.y.negate(), along.x).mul(positionGeometry.y).mul(size));
      moved.assign(vec3(flat, turned.z.mul(positionGeometry.x)));
    });
    return moved;
  })().toVar();
  const centre = cameraViewMatrix.mul(vec4(at, 1)).xyz.toVar();
  const worldUp = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
  const caught = field.ambientGlow.add(glowAt(at, centre).mul(SMOKE_CATCH));
  const tint = spread<Vec4>(vec4(colour.rgb.mul(is('smoke', shape).select(caught, vec3(1))), colour.a));
  const above = spread<Float>(at.y.add(worldUp.dot(offset)).sub(look.w).div(size.mul(FLOOR_FADE).max(1e-3)));
  const corner = spread<Vec2>(positionGeometry.xy.mul(2));
  const kind = spread<Float>(shape);
  const seed = spread<Float>(look.z);
  const shaded = Fn(() => {
    const radius = corner.length().toVar();
    const square = radius.mul(radius).toVar();
    const rim = radius.smoothstep(0.7, 1).oneMinus().toVar();
    const [shown, cover, hot] = [float(0).toVar(), float(0).toVar(), float(0).toVar()];
    If(is('soft', kind), () => {
      shown.assign(square.mul(-4.5).exp().mul(rim));
      hot.assign(square.mul(-22).exp());
    }).ElseIf(is('spark', kind), () => {
      const body = corner.y.mul(corner.y).mul(-7).exp().mul(corner.y.abs().smoothstep(0.8, 1).oneMinus());
      shown.assign(body.mul(corner.x.smoothstep(-1, 0.7)).mul(corner.x.smoothstep(0.7, 1).oneMinus()));
      hot.assign(shown.mul(corner.x.smoothstep(0, 0.7)));
    }).ElseIf(is('smoke', kind), () => {
      const billow = corner.mul(1.6).add(vec2(seed.mul(7.3), seed.mul(3.1))).toVar();
      const cloud = noise2(billow).mul(0.65).add(noise2(billow.mul(2.3)).mul(0.35));
      shown.assign(radius.oneMinus().sub(cloud.sub(0.45).mul(0.9)).smoothstep(0, 0.85).mul(rim).mul(above.clamp()));
      cover.assign(1);
    }).ElseIf(is('flare', kind), () => {
      const rays = corner.x.mul(corner.y).abs().mul(26).oneMinus().max(0).mul(radius.smoothstep(0, 1).oneMinus()).toVar();
      shown.assign(square.mul(-9).exp().add(rays.mul(rays).mul(0.7)).mul(rim));
      hot.assign(square.mul(-26).exp());
    }).ElseIf(is('wave', kind), () => {
      shown.assign(radius.smoothstep(0.45, 0.84).mul(radius.smoothstep(0.86, 1).oneMinus()));
    }).Else(() => {
      shown.assign(radius.smoothstep(0.35, 1).oneMinus());
      hot.assign(corner.sub(vec2(-0.2, 0.25)).length().smoothstep(0, 0.5).oneMinus());
    });
    shown.mulAssign(tint.a);
    Discard(shown.lessThan(0.002));
    const peak = tint.r.max(tint.g).max(tint.b);
    return vec4(mix(tint.rgb, vec3(peak), hot.mul(0.7)).mul(shown), cover.mul(shown));
  });
  return drawn(material, cameraProjectionMatrix.mul(vec4(centre.add(offset), 1)), shaded());
}

export function streakMaterial(material: Material): NodeMaterial {
  const [width, opacity, lean] = [givenFloat('width'), givenFloat('opacity'), givenVec3('lean')];
  const foot = modelWorldMatrix.mul(vec4(attribute<'vec3'>('dropAt', 'vec3'), 1)).xyz.toVar();
  const low = cameraViewMatrix.mul(vec4(foot, 1)).xyz.toVar();
  const own = float(instanceIndex).mul(12.9898).sin().mul(43758.5453).fract().toVar();
  const high = cameraViewMatrix.mul(vec4(foot.add(lean.mul(mix(float(0.55), 1.35, own))), 1)).xyz.toVar();
  const side = high.sub(low).cross(low).add(vec3(1e-6, 0, 0)).normalize();
  const thick = width.max(low.z.negate().max(0.1).mul(givenFloat('pixelSpan'))).toVar();
  const light = glowAt(foot, low).mul(LAMP_CATCH).toVar();
  const alpha = opacity.mul(mix(float(1.25), 0.6, own)).mul(width).div(thick).mul(light.dot(vec3(0.7)).min(1.6).add(1));
  const streak = spread<Vec4>(vec4(givenColor('color').add(light), alpha));
  const across = spread<Vec2>(vec2(positionGeometry.x.mul(2), positionGeometry.y));
  const shown = streak.a.mul(across.x.mul(across.x).mul(0.7).oneMinus()).mul(across.y.smoothstep(0, 0.12)).mul(across.y.oneMinus()).mul(1.7).toVar();
  const placed = mix(low, high, positionGeometry.y).add(side.mul(thick).mul(positionGeometry.x));
  return drawn(material, cameraProjectionMatrix.mul(vec4(placed, 1)), vec4(streak.rgb.mul(shown), shown.mul(0.55)));
}

const splashRoll = Fn(([n]: [Float]) => n.mul(91.345).add(4.7).sin().mul(47453.5453).fract(), { n: 'float', return: 'float' });

export function splashMaterial(material: Material): NodeMaterial {
  const facts = attribute<'vec4'>('splash', 'vec4');
  const ringHere = attribute<'float'>('ring', 'float');
  const lifeHere = facts.x.div(facts.y).toVar();
  const reach = facts.z;
  const world = modelWorldMatrix.mul(vec4(attribute<'vec3'>('splashAt', 'vec3'), 1)).toVar();
  const view = cameraViewMatrix.mul(world).toVar();
  const lying = cameraViewMatrix.mul(world.add(vec4(positionGeometry.x.mul(reach), 0, positionGeometry.y.mul(reach), 0)));
  const jet = reach.mul(ringHere.greaterThan(0).select(float(0.5), float(1))).toVar();
  const lift = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
  const raised = view.add(vec4(vec3(positionGeometry.x.mul(jet), 0, 0).add(lift.mul(positionGeometry.y.add(1)).mul(jet)), 0));
  const standing = positionGeometry.z.lessThanEqual(0.5);
  const hidden = lifeHere.greaterThanEqual(1).or(standing.not().and(ringHere.lessThanEqual(0)));
  const across = spread<Vec2>(positionGeometry.xy);
  const life = spread<Float>(lifeHere);
  const upright = spread<Float>(standing.select(float(1), float(0)));
  const seed = spread<Float>(facts.w);
  const ring = spread<Float>(ringHere);
  const pixel = spread<Float>(view.z.negate().max(0.1).mul(givenFloat('pixelSpan')).div(reach.max(1e-3)).min(1));
  const caught = spread<Vec3>(glowAt(world.xyz, view.xyz).mul(LAMP_CATCH));
  const color = givenColor('color');
  const opacity = givenFloat('opacity');
  const shaded = Fn(() => {
    const shown = float(0).toVar();
    const light = caught.toVar();
    If(upright.lessThan(0.5), () => {
      const away = across.length().toVar();
      const rest = life.oneMinus().toVar();
      const extent = rest.mul(rest).oneMinus().toVar();
      const fine = mix(float(0.045), 0.024, life).toVar();
      const thick = fine.max(pixel.mul(0.7)).toVar();
      const parted = thick.smoothstep(0.05, 0.1).oneMinus().toVar();
      const hoop = (share: number): Float => exp(away.sub(extent.mul(share)).div(thick).pow2().negate());
      const past = (moment: number): Float => life.greaterThanEqual(moment).select(float(1), float(0));
      const wobble = atan(across.y, across.x).mul(2).add(seed.mul(40)).sin().mul(0.45).add(0.55);
      shown.assign(hoop(0.92).mul(wobble).add(parted.mul(0.55).mul(hoop(0.62)).mul(past(0.12))).add(parted.mul(0.3).mul(hoop(0.36)).mul(past(0.25))));
      shown.mulAssign(rest.mul(rest).mul(ring).mul(fine).div(thick));
      light.mulAssign(RING_CATCH);
    }).Else(() => {
      const quick = life.mul(ring.greaterThan(0).select(float(2.6), float(1))).min(1).toVar();
      const at = vec2(across.x, across.y.add(1)).toVar();
      each(SPLASH_DROPLETS, 'droplet', (droplet) => {
        const own = seed.mul(37).add(float(droplet).mul(3.17)).toVar();
        const aside = splashRoll(own).mul(2).sub(1).mul(0.9).toVar();
        const up = splashRoll(own.add(1.3)).mul(2.2).add(1.2).toVar();
        const drop = vec2(aside.mul(quick), up.mul(quick).sub(quick.mul(quick).mul(3.3))).toVar();
        const travel = vec2(aside, up.sub(quick.mul(6.6))).add(1e-4).normalize().toVar();
        const off = at.sub(drop).toVar();
        off.subAssign(travel.mul(off.dot(travel).clamp(-0.05, 0.05)));
        const bead = splashRoll(own.add(2.1)).mul(0.04).add(0.035).toVar();
        const wide = bead.max(pixel.mul(0.8)).toVar();
        const landed = drop.y.greaterThanEqual(0).select(float(1), float(0));
        shown.addAssign(off.length().smoothstep(wide.mul(0.4), wide).oneMinus().mul(landed).mul(bead).mul(bead).div(wide.mul(wide)));
      });
      shown.assign(shown.min(1).mul(quick.mul(quick).oneMinus()).mul(0.75));
    });
    Discard(shown.lessThan(0.004));
    return vec4(color.add(light), shown.mul(opacity));
  });
  return drawn(material, select(hidden, OFFSTAGE, cameraProjectionMatrix.mul(select(standing, raised, lying))), shaded());
}

export function moteMaterial(material: Material): NodeMaterial {
  const node = adopt(new NodeMaterial(), material);
  const size = ownFloat((source) => (source as PointsMaterial).size);
  const centre = modelViewMatrix.mul(vec4(attribute<'vec3'>('moteAt', 'vec3'), 1));
  const reach = size.div(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y);
  const corner = positionLocal.xy;
  node.fog = (material as PointsMaterial).fog;
  node.vertexNode = cameraProjectionMatrix.mul(centre.add(vec4(corner.mul(reach), 0, 0)));
  const picture = materialReference('map', 'texture') as unknown as { sample(at: Vec2): Vec4 };
  const tint = materialReference('color', 'color') as unknown as Vec3;
  node.colorNode = vec4(tint.mul(spread<Vec3>(attribute<'vec3'>('moteColor', 'vec3'))), 1).mul(picture.sample(spread<Vec2>(corner.add(0.5))));
  node.vertexColors = false;
  return alwaysFresh(node);
}
