/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
/** The few WebGL2 helpers the flight needs. Losing the context at the end frees everything, so nothing here has a dispose. */

export interface Texture {
  tex: WebGLTexture;
  /** TEXTURE_2D or TEXTURE_2D_ARRAY */
  dim: GLenum;
  w: number;
  h: number;
}

export interface Target {
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
  tex: Texture;
  depth?: WebGLRenderbuffer;
}

export type Uniform = number | readonly number[] | Float32Array | Texture;

export interface Program {
  /** False while the driver still compiles in the background; using it then would block the frame. */
  ready: () => boolean;
  /** Bind the program and set the given uniforms. Textures take their units in order of first use. */
  use(uniforms?: Record<string, Uniform>): void;
}

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

/** Full-screen triangle without a buffer. `uv` runs 0..1. */
export const SCREEN_VS = `out vec2 uv;
void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;

type Format = "r8" | "rg8" | "rgba8" | "srgb8" | "r16f" | "rg16f" | "rgba16f" | "r11g11b10f";

export function createGl(gl: WebGL2RenderingContext) {
  // Rendering to float textures is the one hard need: without it there is no high dynamic range.
  if (!gl.getExtension("EXT_color_buffer_float"))
    throw new Error("orbit: float render targets missing");
  gl.getExtension("OES_texture_float_linear");
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const none = gl.createVertexArray();

  const formats: Record<Format, [internal: GLenum, format: GLenum, type: GLenum]> = {
    r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE],
    rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE],
    rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
    srgb8: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE],
    r16f: [gl.R16F, gl.RED, gl.FLOAT],
    rg16f: [gl.RG16F, gl.RG, gl.FLOAT],
    rgba16f: [gl.RGBA16F, gl.RGBA, gl.FLOAT],
    r11g11b10f: [gl.R11F_G11F_B10F, gl.RGB, gl.FLOAT],
  };

  function program(vs: string, fs: string): Program {
    const p = gl.createProgram();
    const shaders = (
      [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const
    ).map(([type, source]) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, HEAD + source);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.linkProgram(p);

    let setters: Map<string, (v: Uniform) => void> | null = null;
    const link = () => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
        throw new Error(
          `orbit shader: ${shaders.map((s) => gl.getShaderInfoLog(s)).join("\n")}${gl.getProgramInfoLog(p)}`,
        );
      const map = new Map<string, (v: Uniform) => void>();
      let unit = 0;
      const count = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number | null) ?? 0;
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(p, i)!;
        const at = gl.getUniformLocation(p, info.name);
        const t = info.type;
        const own = t === gl.SAMPLER_2D || t === gl.SAMPLER_2D_ARRAY ? unit++ : 0;
        map.set(info.name.replace("[0]", ""), (v) => {
          if (typeof v === "number") {
            if (t === gl.INT || t === gl.BOOL) gl.uniform1i(at, v);
            else gl.uniform1f(at, v);
          } else if ("tex" in v) {
            gl.activeTexture(gl.TEXTURE0 + own);
            gl.bindTexture(v.dim, v.tex);
            gl.uniform1i(at, own);
          } else if (t === gl.FLOAT_VEC2) gl.uniform2fv(at, v);
          else if (t === gl.FLOAT_VEC3) gl.uniform3fv(at, v);
          else if (t === gl.FLOAT_VEC4) gl.uniform4fv(at, v);
          else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, v);
          else gl.uniform1fv(at, v);
        });
      }
      return map;
    };

    return {
      ready: () =>
        !parallel ||
        setters !== null ||
        (gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR) as boolean),
      use(uniforms) {
        setters ??= link();
        gl.useProgram(p);
        for (const name in uniforms) setters.get(name)?.(uniforms[name]!);
      },
    };
  }

  function texture(
    format: Format,
    w: number,
    h: number,
    options: { data?: ArrayBufferView; mips?: boolean; repeat?: boolean; nearest?: boolean } = {},
  ): Texture {
    const tex = gl.createTexture();
    const [internal, f, type] = formats[format];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const levels = options.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    gl.texStorage2D(gl.TEXTURE_2D, levels, internal, w, h);
    if (options.data) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, f, type, options.data);
    }
    const wrap = options.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    const mag = options.nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      options.mips ? gl.LINEAR_MIPMAP_LINEAR : mag,
    );
    if (options.mips && aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return { tex, dim: gl.TEXTURE_2D, w, h };
  }

  function mips(t: Texture) {
    gl.bindTexture(t.dim, t.tex);
    gl.generateMipmap(t.dim);
  }

  /** Render target around a texture, with depth and stencil if asked for. */
  function target(tex: Texture, depth = false): Target {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.tex, 0);
    let rb: WebGLRenderbuffer | undefined;
    if (depth) {
      rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, tex.w, tex.h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    return { fbo, w: tex.w, h: tex.h, tex, depth: rb };
  }

  /** Vertex array with interleaved floats; `divisor` 1 makes them per instance. */
  function buffer(
    data: Float32Array,
    layout: readonly number[],
    divisor = 0,
  ): WebGLVertexArrayObject {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    attach(data, layout, divisor, 0);
    return vao;
  }

  /** Adds one more interleaved buffer to the bound vertex array, starting at attribute `first`. */
  function attach(data: Float32Array, layout: readonly number[], divisor: number, first: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = layout.reduce((a, b) => a + b, 0) * 4;
    let offset = 0;
    layout.forEach((size, i) => {
      gl.enableVertexAttribArray(first + i);
      gl.vertexAttribPointer(first + i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(first + i, divisor);
      offset += size * 4;
    });
  }

  function bind(
    t: Target | null,
    w = t?.w ?? gl.drawingBufferWidth,
    h = t?.h ?? gl.drawingBufferHeight,
  ) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t?.fbo ?? null);
    gl.viewport(0, 0, w, h);
  }

  /** No vertex buffers: for shaders that make their own corners. */
  const bare = () => gl.bindVertexArray(none);

  /** Runs a full-screen pass with the program that is in use. */
  function screen() {
    bare();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** A full-screen pass in sixteen tiles, one per step, so that no single draw call holds the picture for long. */
  function* tiles(edge: number, setup: () => void): Generator<void> {
    const t = edge / 4;
    for (let i = 0; i < 16; i++) {
      setup();
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor((i % 4) * t, (i >> 2) * t, t, t);
      screen();
      gl.disable(gl.SCISSOR_TEST);
      yield;
    }
  }

  return { gl, program, texture, mips, target, buffer, attach, bind, bare, screen, tiles };
}

export type Gl = ReturnType<typeof createGl>;
