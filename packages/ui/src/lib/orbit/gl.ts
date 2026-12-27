/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
/** The few WebGL2 helpers the film needs. The page is closed after each film, so nothing here has a dispose. */

export interface Texture {
  tex: WebGLTexture;
  w: number;
  h: number;
}

export interface Target {
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
  tex: Texture;
}

export type Uniform = number | readonly number[] | Float32Array | Texture;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;
`;

/** Full-screen triangle without a buffer. `uv` runs 0..1. */
export const SCREEN_VS = `out vec2 uv;
void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;

type Format =
  "r8" | "rg8" | "rgba8" | "srgb8" | "r16f" | "rgba16f" | "r11g11b10f" | "rgb10a2" | "depth";

interface Options {
  data?: ArrayBufferView;
  mips?: boolean;
  repeat?: boolean;
  nearest?: boolean;
  /** Depth textures only: reads come back as lit (1) or in shadow (0). */
  compare?: boolean;
}

export function createGl(gl: WebGL2RenderingContext) {
  // Rendering to float textures is the one hard need: without it there is no high dynamic range.
  if (!gl.getExtension("EXT_color_buffer_float"))
    throw new Error("orbit: float render targets missing");
  gl.getExtension("OES_texture_float_linear");
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const none = gl.createVertexArray();

  const formats: Record<Format, [internal: GLenum, format: GLenum, type: GLenum]> = {
    r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE],
    rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE],
    rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
    srgb8: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE],
    r16f: [gl.R16F, gl.RED, gl.FLOAT],
    rgba16f: [gl.RGBA16F, gl.RGBA, gl.FLOAT],
    r11g11b10f: [gl.R11F_G11F_B10F, gl.RGB, gl.FLOAT],
    rgb10a2: [gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV],
    depth: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT],
  };

  /** Compiles at once; the function it returns binds the program and sets the given uniforms. */
  function program(vs: string, fs: string) {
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
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(
        `orbit shader: ${shaders.map((s) => gl.getShaderInfoLog(s)).join("\n")}${gl.getProgramInfoLog(p)}`,
      );
    const setters = new Map<string, (v: Uniform) => void>();
    let unit = 0;
    const count = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number | null) ?? 0;
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(p, i)!;
      const at = gl.getUniformLocation(p, info.name);
      const t = info.type;
      const own = t === gl.SAMPLER_2D || t === gl.SAMPLER_2D_SHADOW ? unit++ : 0;
      setters.set(info.name.replace("[0]", ""), (v) => {
        if (typeof v === "number") {
          if (t === gl.INT || t === gl.BOOL) gl.uniform1i(at, v);
          else gl.uniform1f(at, v);
        } else if ("tex" in v) {
          gl.activeTexture(gl.TEXTURE0 + own);
          gl.bindTexture(gl.TEXTURE_2D, v.tex);
          gl.uniform1i(at, own);
        } else if (t === gl.FLOAT_VEC2) gl.uniform2fv(at, v);
        else if (t === gl.FLOAT_VEC3) gl.uniform3fv(at, v);
        else if (t === gl.FLOAT_VEC4) gl.uniform4fv(at, v);
        else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, v);
        else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, v);
        else gl.uniform1fv(at, v);
      });
    }
    return (uniforms: Record<string, Uniform> = {}) => {
      gl.useProgram(p);
      for (const name in uniforms) setters.get(name)?.(uniforms[name]!);
    };
  }

  function texture(format: Format, w: number, h: number, options: Options = {}): Texture {
    const tex = gl.createTexture();
    const [internal, f, type] = formats[format];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const levels = options.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
    gl.texStorage2D(gl.TEXTURE_2D, levels, internal, w, h);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (options.data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, f, type, options.data);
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
    if (options.compare)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    if (options.mips && aniso)
      gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 16);
    return { tex, w, h };
  }

  function mips(t: Texture) {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  /** Render target around a colour texture, a depth texture or both. */
  function target(tex: Texture | null, depth?: Texture): Target {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    if (tex)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.tex, 0);
    if (depth)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.tex, 0);
    const first = (tex ?? depth)!;
    return { fbo, w: first.w, h: first.h, tex: first };
  }

  /** Vertex array with interleaved floats; `divisor` 1 makes them per instance. */
  function buffer(data: Float32Array, layout: readonly number[], divisor = 0) {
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

  function bind(t: Target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.viewport(0, 0, t.w, t.h);
  }

  /** Runs a full-screen pass with the program that is in use. */
  function screen() {
    gl.bindVertexArray(none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Waits for the graphics card: Windows resets a card that works on one order for more than two seconds. */
  const [pixel, speck] = [new Uint8Array(4), target(texture("rgba8", 1, 1))];
  const wait = () => {
    bind(speck);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  };

  /** A heavy full-screen pass into `t`, one tile after the other. */
  function tiles(t: Target, use: () => void, side = 8) {
    use();
    gl.enable(gl.SCISSOR_TEST);
    for (let i = 0; i < side * side; i++) {
      const [w, h] = [Math.ceil(t.w / side), Math.ceil(t.h / side)];
      bind(t);
      gl.scissor((i % side) * w, Math.floor(i / side) * h, w, h);
      screen();
      if (i % side === side - 1) wait();
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  return { gl, program, texture, mips, target, buffer, attach, bind, screen, tiles, wait };
}

export type Gl = ReturnType<typeof createGl>;
