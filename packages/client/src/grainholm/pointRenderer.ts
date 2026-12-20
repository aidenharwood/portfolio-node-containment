import { TEXTURE_WIDTH, type Island } from './island.ts';
import { fragmentSource, VERTEX_SOURCE, type SearchLimits } from './searchShader.ts';

export interface CameraView {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly fov: number;
}

export interface FrameOptions {
  readonly resolution: number;
  readonly shadows: boolean;
  readonly time: number;
}

export type Basis = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];

export function cameraBasis(yaw: number, pitch: number): Basis {
  const forward = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.cos(yaw)] as const;
  const right = [Math.cos(yaw), 0, Math.sin(yaw)] as const;
  const up = [
    right[1] * forward[2] - right[2] * forward[1],
    right[2] * forward[0] - right[0] * forward[2],
    right[0] * forward[1] - right[1] * forward[0],
  ] as const;
  return [right, up, forward];
}

export const SUN_DIRECTION = (() => {
  const elevation = 0.62;
  const azimuth = 2.35;
  return [Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), -Math.cos(elevation) * Math.cos(azimuth)] as const;
})();

const SEARCH_LIMITS: SearchLimits = { maxDepth: 20, primarySteps: 192, shadowSteps: 80 };

type UniformName =
  | 'uNodes'
  | 'uWidthBits'
  | 'uRoot'
  | 'uRootSize'
  | 'uEye'
  | 'uRight'
  | 'uUp'
  | 'uForward'
  | 'uTanHalfFov'
  | 'uResolution'
  | 'uLodScale'
  | 'uSun'
  | 'uTime'
  | 'uWater'
  | 'uSeaFloor'
  | 'uShadows';

const UNIFORMS: readonly UniformName[] = ['uNodes', 'uWidthBits', 'uRoot', 'uRootSize', 'uEye', 'uRight', 'uUp', 'uForward', 'uTanHalfFov', 'uResolution', 'uLodScale', 'uSun', 'uTime', 'uWater', 'uSeaFloor', 'uShadows'];

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not create a shader.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed to compile.');
  return shader;
}

export class PointRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly island: Island;
  private readonly gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private vertexArray: WebGLVertexArrayObject | null = null;
  private uniforms = new Map<UniformName, WebGLUniformLocation | null>();
  private lost = false;
  private readonly onLost = (event: Event) => {
    event.preventDefault();
    this.lost = true;
  };
  private readonly onRestored = () => {
    this.lost = false;
    this.setUp();
  };

  constructor(canvas: HTMLCanvasElement, island: Island) {
    this.canvas = canvas;
    this.island = island;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser has no WebGL2, which Grainholm needs.');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);
    this.setUp();
  }

  get drawingSize(): { readonly width: number; readonly height: number } {
    return { width: this.canvas.width, height: this.canvas.height };
  }

  render(view: CameraView, options: FrameOptions): void {
    if (this.lost || !this.program) return;
    const gl = this.gl;
    const width = Math.max(64, Math.round(this.canvas.clientWidth * options.resolution));
    const height = Math.max(48, Math.round(this.canvas.clientHeight * options.resolution));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    const [right, up, forward] = cameraBasis(view.yaw, view.pitch);
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vertexArray);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    const at = (name: UniformName) => this.uniforms.get(name) ?? null;
    gl.uniform1i(at('uNodes'), 0);
    gl.uniform1ui(at('uWidthBits'), Math.log2(TEXTURE_WIDTH));
    gl.uniform1ui(at('uRoot'), this.island.root);
    gl.uniform1f(at('uRootSize'), this.island.rootSize);
    gl.uniform3f(at('uEye'), view.x, view.y, view.z);
    gl.uniform3f(at('uRight'), right[0], right[1], right[2]);
    gl.uniform3f(at('uUp'), up[0], up[1], up[2]);
    gl.uniform3f(at('uForward'), forward[0], forward[1], forward[2]);
    gl.uniform1f(at('uTanHalfFov'), Math.tan(view.fov / 2));
    gl.uniform2f(at('uResolution'), width, height);
    gl.uniform1f(at('uLodScale'), 1);
    gl.uniform3f(at('uSun'), SUN_DIRECTION[0], SUN_DIRECTION[1], SUN_DIRECTION[2]);
    gl.uniform1f(at('uTime'), options.time);
    gl.uniform1f(at('uWater'), this.island.water);
    gl.uniform1f(at('uSeaFloor'), this.island.seaFloor);
    gl.uniform1i(at('uShadows'), options.shadows ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void {
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    const gl = this.gl;
    gl.deleteProgram(this.program);
    gl.deleteTexture(this.texture);
    gl.deleteVertexArray(this.vertexArray);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private setUp(): void {
    const gl = this.gl;
    const rows = this.island.words.length / 4 / TEXTURE_WIDTH;
    const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    if (rows > limit) throw new Error(`Grainholm needs a ${TEXTURE_WIDTH}×${rows} texture; this GPU allows ${limit}.`);
    const program = gl.createProgram();
    if (!program) throw new Error('Could not create a shader program.');
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SOURCE));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource(SEARCH_LIMITS)));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? 'Shader program failed to link.');
    this.program = program;
    this.uniforms = new Map(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));
    this.vertexArray = gl.createVertexArray();
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, TEXTURE_WIDTH, rows, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, this.island.words);
  }
}
