import type { IUniform } from 'three';
import { NEON_LEVEL_GLSL, NEON_UNIFORMS } from '../../lowpoly/neonBeat.ts';

export const NEON_ATTRIBUTE = 'neon';

interface NeonShader {
  uniforms: Record<string, IUniform>;
  vertexShader: string;
  fragmentShader: string;
}

const VERTEX_PARS = `#include <common>
attribute float ${NEON_ATTRIBUTE};
uniform float neonTime;
uniform float neonMoves;
varying float vNeonLevel;
${NEON_LEVEL_GLSL}`;

const VERTEX = `#include <color_vertex>
float neonSeed = fract( ${NEON_ATTRIBUTE} ) > 0.001 ? 0.0 : 0.02 + 0.94 * fract( ( modelMatrix[ 3 ].x * 31.0 + modelMatrix[ 3 ].z * 17.0 ) / 97.0 );
vNeonLevel = neonLevel( ${NEON_ATTRIBUTE} + neonSeed, neonTime, neonMoves );`;

export function receiveNeon(shader: NeonShader): void {
  Object.assign(shader.uniforms, NEON_UNIFORMS);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', VERTEX_PARS).replace('#include <color_vertex>', VERTEX);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNeonLevel;').replace('#include <opaque_fragment>', 'outgoingLight *= vNeonLevel;\n#include <opaque_fragment>');
}
