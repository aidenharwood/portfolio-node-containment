import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector4, type Material } from 'three';
import { receiveFieldLights } from '../render/surface/fieldLights.ts';
import { ACTOR_FILL, SURFACE_MATERIALS } from '../render/surface/materials.ts';
import { averageColour, paintSprite, spriteRgba, TEXTURE_SIZE, type TextureDefinition } from './textures.ts';

const RELIEF_DEPTH = 0.025;
const SPLAT_HEIGHT = 0.6;
const SPLAT_SOFTNESS = 0.18;
export const ACTOR_GLOW = 0.32;

export interface TextureLibrary {
  readonly texture: DataArrayTexture;
  readonly layers: number;
  readonly scroll: ReadonlyMap<number, readonly [number, number]>;
  readonly repeats: readonly number[];
  readonly averages: readonly number[];
}

export function buildTextureLibrary(definitions: readonly TextureDefinition[]): TextureLibrary {
  const layers = Math.max(1, ...definitions.map((definition) => definition.id + 1));
  const texels = TEXTURE_SIZE * TEXTURE_SIZE * 4;
  const data = new Uint8Array(texels * layers).fill(255);
  const scroll = new Map<number, readonly [number, number]>();
  const repeats = new Array<number>(layers).fill(1);
  const averages = new Array<number>(layers).fill(0xffff);
  for (const definition of definitions) {
    const sprite = paintSprite(definition);
    data.set(spriteRgba(sprite), definition.id * texels);
    if (definition.scroll) scroll.set(definition.id, definition.scroll);
    repeats[definition.id] = 1 / definition.tilesPerRepeat;
    averages[definition.id] = averageColour(sprite);
  }
  const texture = new DataArrayTexture(data, TEXTURE_SIZE, TEXTURE_SIZE, layers);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return { texture, layers, scroll, repeats, averages };
}

const drifts = (scroll: TextureLibrary['scroll']): string => [...scroll].map(([layer, [u, v]]) => `if ( abs( layer - ${layer.toFixed(1)} ) < 0.5 ) return vec2( ${u.toFixed(5)}, ${v.toFixed(5)} ) * fieldTime;`).join('\n\t');

const declarations = (library: TextureLibrary, splat: boolean): string => `${splat ? '#define LOWPOLY_SPLAT' : ''}
uniform highp sampler2DArray lowpolyTextures;
varying vec3 vLowpolyTexel;
#ifdef LOWPOLY_SPLAT
uniform vec4 lowpolyGround;
uniform vec4 lowpolyRepeats;
varying vec4 vLowpolyWeights;
#endif
vec2 lowpolyRise = vec2( 0.0 );
vec2 lowpolyDrift( float layer ) {
	${drifts(library.scroll)}
	return vec2( 0.0 );
}
vec4 lowpolySample( float layer, vec2 uv, vec2 dx, vec2 dy ) {
	if ( layer < 0.0 ) return vec4( 1.0, 1.0, 1.0, 0.5 );
	return textureGrad( lowpolyTextures, vec3( uv + lowpolyDrift( layer ), layer ), dx, dy );
}`;

const SAMPLE = `vec2 lowpolyUv = vLowpolyTexel.xy;
vec2 lowpolyDx = dFdx( lowpolyUv );
vec2 lowpolyDy = dFdy( lowpolyUv );
float lowpolyLayer = floor( vLowpolyTexel.z + 0.5 );
if ( lowpolyLayer >= 0.0 ) {
	vec4 lowpolyHere = lowpolySample( lowpolyLayer, lowpolyUv, lowpolyDx, lowpolyDy );
	float lowpolyRight = lowpolySample( lowpolyLayer, lowpolyUv + lowpolyDx, lowpolyDx, lowpolyDy ).a;
	float lowpolyAbove = lowpolySample( lowpolyLayer, lowpolyUv + lowpolyDy, lowpolyDx, lowpolyDy ).a;
	diffuseColor.rgb *= lowpolyHere.rgb;
	lowpolyRise = vec2( lowpolyRight, lowpolyAbove ) - lowpolyHere.a;
}
#ifdef LOWPOLY_SPLAT
else if ( lowpolyLayer < -1.5 ) {
	vec4 lowpolyWeights = vLowpolyWeights / max( dot( vLowpolyWeights, vec4( 1.0 ) ), 1e-4 );
	vec3 lowpolyColours[ 4 ];
	vec3 lowpolyHeights[ 4 ];
	float lowpolyPeak = -1.0;
	for ( int slot = 0; slot < 4; slot ++ ) {
		lowpolyColours[ slot ] = vec3( 0.0 );
		lowpolyHeights[ slot ] = vec3( 0.0 );
		if ( lowpolyWeights[ slot ] < 1e-3 ) continue;
		float layer = lowpolyGround[ slot ];
		float repeats = lowpolyRepeats[ slot ];
		vec2 uv = lowpolyUv * repeats;
		vec2 dx = lowpolyDx * repeats;
		vec2 dy = lowpolyDy * repeats;
		vec4 here = lowpolySample( layer, uv, dx, dy );
		lowpolyColours[ slot ] = here.rgb;
		lowpolyHeights[ slot ] = vec3( here.a, lowpolySample( layer, uv + dx, dx, dy ).a, lowpolySample( layer, uv + dy, dx, dy ).a );
		lowpolyPeak = max( lowpolyPeak, lowpolyWeights[ slot ] + here.a * ${SPLAT_HEIGHT.toFixed(3)} );
	}
	vec3 lowpolyColour = vec3( 0.0 );
	vec3 lowpolyHeight = vec3( 0.0 );
	float lowpolyTotal = 0.0;
	for ( int slot = 0; slot < 4; slot ++ ) {
		if ( lowpolyWeights[ slot ] < 1e-3 ) continue;
		float share = max( lowpolyWeights[ slot ] + lowpolyHeights[ slot ].x * ${SPLAT_HEIGHT.toFixed(3)} - lowpolyPeak + ${SPLAT_SOFTNESS.toFixed(3)}, 0.0 );
		lowpolyColour += lowpolyColours[ slot ] * share;
		lowpolyHeight += lowpolyHeights[ slot ] * share;
		lowpolyTotal += share;
	}
	lowpolyColour /= max( lowpolyTotal, 1e-4 );
	lowpolyHeight /= max( lowpolyTotal, 1e-4 );
	diffuseColor.rgb *= lowpolyColour;
	lowpolyRise = lowpolyHeight.yz - lowpolyHeight.x;
}
#endif`;

const RELIEF = `vec3 lowpolyAcross = dFdx( - vViewPosition );
vec3 lowpolyUp = dFdy( - vViewPosition );
if ( fieldHd > 0.0 && dot( lowpolyRise, lowpolyRise ) > 0.0 ) normal = fieldRelief( lowpolyAcross, lowpolyUp, normal, lowpolyRise * ${RELIEF_DEPTH.toFixed(4)}, faceDirection );`;

function sampleLibrary<T extends MeshLambertMaterial>(material: T, library: TextureLibrary, ground: Vector4 | null): T {
  const fieldCompile = material.onBeforeCompile;
  const fieldKey = material.customProgramCacheKey;
  const repeatOf = (layer: number): number => library.repeats[layer] ?? 1;
  const uniforms = {
    lowpolyTextures: { value: library.texture },
    ...(ground ? { lowpolyGround: { value: ground }, lowpolyRepeats: { value: new Vector4(repeatOf(ground.x), repeatOf(ground.y), repeatOf(ground.z), repeatOf(ground.w)) } } : {}),
  };
  const splat = ground !== null;
  material.onBeforeCompile = (shader, renderer) => {
    fieldCompile.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 lowpolyTexel;\nvarying vec3 vLowpolyTexel;\n${splat ? 'attribute vec4 lowpolyWeights;\nvarying vec4 vLowpolyWeights;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLowpolyTexel = lowpolyTexel;\n${splat ? 'vLowpolyWeights = lowpolyWeights;' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_pars_fragment>', `${declarations(library, splat)}\n#include <normal_pars_fragment>`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SAMPLE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${RELIEF}`);
  };
  material.customProgramCacheKey = () => `${fieldKey.call(material)}-lowpoly-${library.layers}-${RELIEF_DEPTH}-${splat ? `splat-${SPLAT_HEIGHT}-${SPLAT_SOFTNESS}` : 'plain'}`;
  return material;
}

export function dimmedGlow(source: MeshBasicMaterial, share: number): MeshBasicMaterial {
  const material = source.clone();
  material.color.multiplyScalar(share);
  material.onBeforeCompile = source.onBeforeCompile;
  material.customProgramCacheKey = source.customProgramCacheKey;
  return material;
}

export interface LowpolyMaterials {
  readonly solid: MeshLambertMaterial;
  readonly actor: MeshLambertMaterial;
  readonly glass: MeshLambertMaterial;
  readonly fadedSolid: MeshLambertMaterial;
  readonly fadedGlass: MeshLambertMaterial;
  readonly glow: Material;
  readonly actorGlow: Material;
  readonly terrain: (groundLayers: readonly number[]) => MeshLambertMaterial;
}

export function createLowpolyMaterials(library: TextureLibrary): LowpolyMaterials {
  return {
    solid: sampleLibrary(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true })), library, null),
    actor: sampleLibrary(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true }), ACTOR_FILL), library, null),
    glass: sampleLibrary(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false })), library, null),
    fadedSolid: sampleLibrary(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false })), library, null),
    fadedGlass: sampleLibrary(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.25, depthWrite: false })), library, null),
    glow: SURFACE_MATERIALS.emissive,
    actorGlow: dimmedGlow(SURFACE_MATERIALS.emissive, ACTOR_GLOW),
    terrain: (groundLayers) => sampleLibrary(receiveFieldLights(new MeshLambertMaterial({ vertexColors: true })), library, new Vector4(groundLayers[0] ?? -1, groundLayers[1] ?? -1, groundLayers[2] ?? -1, groundLayers[3] ?? -1)),
  };
}
